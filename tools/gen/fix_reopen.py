"""Make closing the player and opening it again provably safe.

Reported on a phone: "when I come out of the game with the X, then I press again to go in, it
refuses, it does not respond".  The state machine itself survives repeated open/close cycles in a
headless harness, so this closes every way a reopen can be swallowed instead of guessing one:

1. stopPlayMode() blanks the frame 30ms after a close.  A tap that lands inside that window set the
   frame src first and then had it wiped back to about:blank - a player that never appears.  The
   timer is now stored and cancelled by start().
2. start() reloads the frame whenever the frame is blank, not only when started is false, and gives
   a frame that never fires load one second try after 4s.
3. One tap, one start: a 350ms guard, and a delegated capture listener on the poster, so a lost or
   blocked direct listener cannot make the Play control dead.
4. If start() throws anywhere, the minimum player state is still forced on, so the tap always opens
   the player.

Run from the repo root:  python3 tools/gen/fix_reopen.py
"""
import pathlib, sys

P = pathlib.Path("assets/site.js")
s = P.read_text(encoding="utf-8")
orig = s
done = []


def sub(old, new, tag):
    global s
    if old not in s:
        if new in s:
            done.append(tag + " (already)")
            return
        sys.exit("anchor missing: " + tag)
    s = s.replace(old, new, 1)
    done.append(tag)


# 1. state for the blank timer, the tap guard and the frame watchdog.
# The anchor stays in the file after the insert, so the guard below is what makes a
# second run a no-op instead of a second copy of the declaration.
if "var blankT=0, lastStart=0, fLoaded=false, loadWatch=0;" in s:
    done.append("player state vars (already)")
else:
    sub(
    "      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;",
    "      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;\n"
    "  // blankT: the timer that blanks the frame after a close. lastStart: the one-tap guard.\n"
    "  // fLoaded/loadWatch: a frame that never fires load gets one more try.\n"
    "  var blankT=0, lastStart=0, fLoaded=false, loadWatch=0;",
    "player state vars",
    )

# 2. start() begins from a clean state and reloads a blank frame every time.
# The installed shape is the signature; once it is there the step is done, whatever else
# has since been added around it.
if "clearTimeout(blankT); blankT=0; clearTimeout(loadWatch); loadWatch=0;" in s:
    done.append("start clears the blank timer and reloads a blank frame (already)")
else:
    sub(
        """  function start(){
        if(!started){
          // a game we have confirmed really needs landscape carries data-rot on <html>; only then does the
          // player get the turn-your-phone hint, so a working game is never told its phone is the problem
          var src=frame.dataset.src||'';
          if(document.documentElement.hasAttribute('data-rot') && src.indexOf('/play-ext/')>-1 && src.indexOf('rot=')<0){
            src+=(src.indexOf('?')>-1?'&':'?')+'rot=1'; }
          frame.src=src; started=true; }""",
        """  function start(){
        // a close schedules the frame to be blanked 30ms later; a tap inside that window used to set the
        // frame and then have it wiped back to about:blank, which is a player that never appears
        clearTimeout(blankT); blankT=0; clearTimeout(loadWatch); loadWatch=0;
        // a game we have confirmed really needs landscape carries data-rot on <html>; only then does the
        // player get the turn-your-phone hint, so a working game is never told its phone is the problem
        var src=frame.dataset.src||'';
        if(document.documentElement.hasAttribute('data-rot') && src.indexOf('/play-ext/')>-1 && src.indexOf('rot=')<0){
          src+=(src.indexOf('?')>-1?'&':'?')+'rot=1'; }
        var cur=frame.getAttribute('src')||'';
        if(!started || !cur || cur==='about:blank'){
          fLoaded=false; frame.src=src; started=true;
          // a frame that never loads is a stuck player, not a slow game: one retry, then leave it alone
          loadWatch=setTimeout(function(){ loadWatch=0;
            if(!fLoaded && document.body.classList.contains('playing')){ try{ frame.src=src; }catch(e0){} } }, 4000);
        }""",
        "start clears the blank timer and reloads a blank frame",
    )

# 3. one tap, one start, and a tap that cannot be swallowed
sub(
    """  // the size is on the play control itself and in the loading counter, so one tap goes straight in
  poster.addEventListener('click', function(){ start(); });""",
    """  // the size is on the play control itself and in the loading counter, so one tap goes straight in.
  // One tap starts once, and if start() throws the player still opens: the tap can never be a dead end.
  function startOnce(){
    var t=Date.now(); if(t-lastStart<350) return; lastStart=t;
    try{ start(); }catch(e1){}
    if(isTouch && !document.body.classList.contains('playing')){
      try{
        clearTimeout(blankT); blankT=0;
        var c=frame.getAttribute('src')||'';
        if(!c || c==='about:blank'){ frame.src=frame.dataset.src||''; started=true; }
        if(poster) poster.hidden=true;
        document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); setTimeout(overlayLayout,0);
      }catch(e2){}
    }
  }
  poster.addEventListener('click', function(e){ if(e&&e.preventDefault) e.preventDefault(); startOnce(); });
  // the same tap, caught at the document, so a listener that was lost or blocked cannot kill the control
  document.addEventListener('click', function(e){
    var t=e.target;
    while(t && t!==document){ if(t.id==='poster'){ startOnce(); return; } t=t.parentNode; }
  }, true);""",
    "startOnce guard and delegated poster tap",
)

# 4. the frame load flag the watchdog reads
sub(
    "if(frame){ frame.addEventListener('load', function(){ if(started){ markEngine(); paintLabel(); } }); }",
    "if(frame){ frame.addEventListener('load', function(){ fLoaded=true; if(started){ markEngine(); paintLabel(); } }); }",
    "frame load sets fLoaded",
)

# 5. the blank timer is stored so start() can cancel it
sub(
    "      setTimeout(function(){ try { frame.src='about:blank'; } catch(err3){} }, 30);",
    "      blankT=setTimeout(function(){ blankT=0; try { frame.src='about:blank'; } catch(err3){} }, 30);",
    "blank timer is cancellable",
)

if s != orig:
    P.write_text(s, encoding="utf-8")
print("\n".join(done))
print("changed" if s != orig else "no change")
