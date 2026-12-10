# Saladin battle prototype: web build for /proto/battle

Drop these files onto the site so they replace the current contents of `/proto/battle/`
(the page is `/proto/battle/battle`, served from `battle.html`).

Nothing here changes the Android shell. This is the web page only.

## Read this first: the page that sits on "loading"

The deployed build was serving correctly (every module and all twenty sfx files returned 200),
so the page hanging on "loading" was not a missing file. This build makes that visible instead
of silent:

* If anything throws while the page starts, the HUD line now prints the error and the file and
  line it came from, instead of staying on "loading".
* If nothing throws but the page still has not drawn after 8 seconds, the HUD says
  "still loading after 8s (stage: ...)" and names the last stage it reached: module, sound,
  built, or frame. That single word says where it stopped.
* Audio can no longer stop the battle. If the browser refuses to build the audio graph on a
  device, the game runs silently and the HUD does not change; the reason is kept in
  `window.__audioError`. Tested by forcing the audio constructor to throw: the page still
  builds and fights.

So if it still hangs on a phone, the HUD will say why. Send that line back.

## What else is in this build

1. Spear held in the fist at every point of the attack. The spear's origin is the grip point
   and it is attached directly to the hand, no offset. Measured on the page: the fist sits
   0.00 m off the shaft at rest and mid-thrust; spear 1.99 m (mounted 2.45 m).

2. New thrust: the arm lifts 0.20 rad and the spear drives 0.46 m along its own shaft.

3. Every death drops the weapon. The spear or sword leaves the hand and lands flat on the sand
   beside the body, splayed away from it. Covers all death paths including arrow kills.

4. The fallen keep falling after the battle is decided. Men who died in the last second used to
   freeze upright on the victory screen with a spear in hand.

5. Death pose with weight. A man now tips over with the fall accelerating, his limbs follow the
   body to the sand instead of staying where the last stride left them, the legs come down a
   beat behind the torso, and the body lands, rocks and settles with a small roll to one side.
   The defect this fixes: the leg that was swinging forward when he was hit used to end up
   pointing at the sky, which is what made the fallen read as dolls. Measured on the page, top
   of the fallen body above the sand: 0.39 to 0.48 m (a lying man), against 1.3 to 1.8 m when a
   limb was left up.

6. Archers carry six arrows and close when the quiver is empty, instead of standing off.

7. Battle time cap raised from 90 s to 240 s.

8. Drum lead-in bed `sfx/drums_horde.ogg`: plays before the clash, stops at the first strike
   (measured 0.5 before, 0.000 at the first strike and after), starts on the first tap because
   browsers will not start audio without one. Fixed the race where the bed was requested before
   the file decoded and was silently dropped.

## The drum file is one constant

`sound.js` line ~198: `const BED_FILE = 'drums_horde.ogg';`
The pick is still the user's. Swap the file in `sfx/` and change that one line.

## Deploy note

`battle.html` loads `./battle-app.js?v=<hash>`. The query string is set from the current
`battle-app.js` md5. Bump it if you rebuild, or phones keep the cached old file.

## Verification

Checked on the running page at a 390 x 844 phone viewport in a desktop browser, not read off
the source: grip offsets and spear length measured in the page, drum bed level read from the
live audio graph across the clash, the fall measured as the height of the fallen body above the
sand, and the drop and the pose checked in captured frames.

Not verified here: this browser is not the user's phone, so real-device audio start after a tap
and the device's frame rate are still his to confirm. If the page fails to start on his phone,
the new HUD line is the report we need.
