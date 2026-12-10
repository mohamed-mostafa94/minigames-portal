# Saladin battle prototype: web build for /proto/battle (tag b10dec-a)

Replace the contents of `/proto/battle/` with these files. Page: `/proto/battle/battle`.

**Deploy as-is. Do not recompute the cache-buster.** The tag `b10dec-a` appears in three
places that must agree: the script tag in battle.html, the `window.__PAGE_BUILD` line in
battle.html, and the query string on every import inside the JavaScript modules. If you
rebuild the files, bump all of them together.

## Why the page showed "snd.bedStart is not a function"

That was a stale-cache mismatch, not a bad package. battle-app.js imported ./sound.js with no
version on it, so when the new app loaded the phone reused its cached copy of the sound module
from the previous build. That older copy predates the drum bed and has no bedStart. New app
plus old sound module equals that error.

This build removes the possibility:

* every import carries ?v=b10dec-a, so a cached submodule from an earlier build can never be
  paired with this one;
* the page and the script carry the same build tag, and if they ever disagree the HUD says
  "error: stale cache, page <x> script <y>, reload with cache cleared" instead of failing deep
  inside the code;
* startup errors print on the HUD line as "error: <message> @ <file>:<line>";
* if nothing throws but nothing draws, after 8 seconds the HUD says
  "still loading after 8s (stage: ...)" naming the last stage reached: module, sound, built,
  frame;
* audio can no longer block the battle. If a device refuses to build the audio graph the game
  runs silently. Tested by forcing the audio constructor to throw.

## What else is in this build

1. Spear held in the fist at every point of the attack: origin at the grip, attached directly
   to the hand, no offset. Measured on the page: fist 0.00 m off the shaft at rest and
   mid-thrust; spear 1.99 m (mounted 2.45 m).

2. New thrust: arm lifts 0.20 rad, spear drives 0.46 m along its own shaft.

3. Every death drops the weapon: it leaves the hand and lands flat on the sand beside the body,
   splayed away. Covers all death paths including arrow kills.

4. The fallen keep falling after the battle is decided (they used to freeze upright on the
   victory screen with a spear in hand).

5. Death pose with weight: the body tips with the fall accelerating, the limbs follow it down,
   the legs come down a beat behind the torso, and he lands, rocks and settles with a small roll
   to one side. Measured on the page, top of a fallen man above the sand: 0.39 to 0.56 m, against
   1.3 to 1.8 m when a limb was left up.

6. Archers carry six arrows and close when the quiver is empty.

7. Battle time cap raised from 90 s to 240 s.

8. Drum lead-in bed sfx/drums_horde.ogg: plays before the clash, stops at the first strike,
   starts on the first tap. The drum file is one constant: sound.js line ~198,
   const BED_FILE = 'drums_horde.ogg'; The pick is still the user's.

## Verification

Checked on the running page at 390 x 844: page renders and fights, snd.bedStart is a function,
build tags match, grip offsets and spear length measured in the page, drum bed level read from
the live audio graph across the clash, fall height measured, drop and pose checked in captured
frames. Not verified: the user's own phone, which is what the HUD line is for.
