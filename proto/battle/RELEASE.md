# Saladin battle prototype: web build for /proto/battle

Drop these files onto the site so they replace the current contents of `/proto/battle/`
(the page is `/proto/battle/battle`, served from `battle.html`).

Nothing here changes the Android shell. This is the web page only.

## What is in this build

1. Spear held in the fist, at every point of the attack.
   The spear's origin is now the grip point, and the spear is attached directly to the
   hand bone with no offset. The shaft passes through the fist at rest and through the
   whole thrust. Measured on the live page: the fist sits 0.00 m off the shaft at rest and
   mid-thrust, and the spear measures 1.99 m overall (mounted: 2.45 m).

2. New thrust animation.
   The arm lifts 0.20 rad and the spear drives 0.46 m along its own shaft, so the point
   leads instead of the whole weapon swinging like a club. Sword swing unchanged.

3. Every death drops the weapon.
   On death the spear (or sword) leaves the hand and lands flat on the sand beside the
   body, splayed away from it. This covers all death paths, including arrow kills, which
   previously skipped the drop. This is the "spear hanging in mid-air" defect.

4. The fallen keep falling after the battle is decided.
   The simulation used to stop the moment the battle resolved, so men who died in the last
   second froze upright on the victory screen with their spear still in hand. They now
   complete the fall. This was a second, independent way to see a spear held in the air by
   nobody.

5. Archers no longer stand off.
   Each archer carries a six-arrow quiver. While he has arrows he holds at bowshot; when
   the quiver is empty he closes and fights. Before this, archers with nothing to shoot
   stood at range and the fight stalled.

6. Battle time cap raised from 90 s to 240 s.
   The 90 s cap was resolving fights on a timer rather than on the fighting.

7. Drum lead-in bed, and the bug that silenced it.
   `sfx/drums_horde.ogg` plays as a lead-in before the clash and stops at the first
   strike (measured: bed level 0.5 before the clash, 0.000 at the first strike, and it
   stays at 0). The bed also starts on the first tap, because browsers will not start
   audio without one. Fixed a race where the bed was requested before its file had
   decoded and was then silently dropped, so no drums played at all.

## The drum file is one constant

`sound.js`, line ~198: `const BED_FILE = 'drums_horde.ogg';`
The pick is still the user's. To swap it, drop the chosen file into `sfx/` and change that
one line. Nothing else refers to the drum file.

## Deploy note

`battle.html` loads `./battle-app.js?v=08fce21388`. Bump that query string on deploy,
otherwise phones keep serving the cached old `battle-app.js` and none of this shows up.

## Verification

Everything above was checked on the running page at a 390 x 844 phone viewport, not read
off the source: grip offsets and spear length measured in the page, drum bed level read
from the live audio graph across the clash, and the drop and the fall checked in captured
frames. The fight itself was stepped in-page, so the timings quoted are simulation
seconds.

Not verified here: real-phone audio start after a tap (this browser was launched with the
autoplay restriction lifted, so it cannot prove the gesture path), and frame rate on a
real device.
