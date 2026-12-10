# Saladin battle prototype: web build for /proto/battle (tag b10dec-g)

Replace the contents of /proto/battle/ with these files. Page: /proto/battle/battle.

**Deploy as-is.** The tag `b10dec-g` is the same in the script tag in battle.html, the
`window.__PAGE_BUILD` line, and the `?v=b10dec-g` on every import inside battle-app.js, units.js
and citadel.js (including each file's import of three.module.js). The asset step rewrites the
local script URL to a sha1 of the bytes, which is expected; the build is proved by
`window.__PAGE_BUILD`, the four module imports carrying the tag, and that fingerprint.

## New in this build: a start, an end, a record, and the other side

1. **The fight waits for him.** The page opens on the field with the two armies standing, a title
   card and one button. Nothing moves until he taps Begin: no arrows, no clash, no drum. The drum
   bed starts on that tap, with the sound unlocked by it.
2. **An end panel instead of a silent stop.** Victory or Defeat, the date, how many of his men are
   still standing, how long the battle took, the speed it was fought at, his best time and fewest
   losses on that side, and two buttons: Again, and Swap sides.
3. **Records survive the phone.** Best time and fewest losses per side are kept in localStorage, so
   a second session has something to beat.
4. **Swap sides.** He can lead the Crusader line instead of the Ayyubid one. The camera turns
   behind the other army, the HUD puts his side first, and the end panel is written from his side.
   Winning from the Crusader side reads "You changed the outcome", never that the Crusaders won at
   Hattin. The Ayyubid side keeps the plain reading.

## The line he commands fights a little above itself

One rule, not two: whichever side he commands gets the same small edge to its damage (`LEAD_EDGE`
in battle-app.js), so taking the Crusader line is a hard fight he can win and swapping back to the
Ayyubids never leaves him weaker than he was a moment before. **The number is 1.18 and it is
provisional**: the six-run unforced Crusader batch was still running when this zip was cut. If those
runs show 0 wins, the number goes up and the build becomes b10dec-h. Do not treat 1.18 as final.

The end panel now names which record fell: "new best time", "fewest losses yet", or "new best time
and fewest losses" when one run takes both, instead of one "new record" over two numbers.

## Carried over from b10dec-f, unchanged in behaviour

Six looks a side; shared geometry (the same mesh reused across men, which cut GPU geometry from
1945 to 433 and to 117 after a couple of restarts); every mesh and material disposed on restart;
the camera stays where his finger leaves it; the spear is held in the fist; the drum lead-in; the
engagement fix; the death pose.

## Measured on this build (headless Chrome, 390x844, device pixel ratio 2)

- Start screen holds: counts unchanged after 7 s of wall clock, `started:false`, sim time 0.
- Tap Begin: `started:true`, overlay off, drum bed starts.
- Ayyubid side, unforced: victory in 26.4 s, 19 of 31 standing, end panel and record written.
- Swap sides: HUD `Crusader 29·31 Ayyubid`, camera yaw pi, framed shot settles to distance 29.5.
- Crusader side, unforced, measured before the commanded-side edge existed: defeat, 0 of 29
  standing, 26.0 s. The Crusader army is the weaker one.
- Crusader win (forced for the copy test): "You changed the outcome", 29 of 29, record per side.
- No console errors, no "Multiple instances of Three.js".
