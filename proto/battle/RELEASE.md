# Saladin battle prototype: web build for /proto/battle (tag b10dec-d)

Replace the contents of /proto/battle/ with these files. Page: /proto/battle/battle.

**Deploy as-is. Do not recompute the cache-buster.** The tag `b10dec-d` must stay identical in
all of these places: the script tag in battle.html, the `window.__PAGE_BUILD` line in
battle.html, and the `?v=b10dec-d` on every import inside battle-app.js, units.js and
citadel.js (including each file's import of three.module.js). If any one of them is changed
alone, a phone can pair a new file with a cached old one, which is what produced the earlier
"snd.bedStart is not a function".

## New in this build: thirty a side, three looks per side, thrown stones, and the frame cost down

* **Thirty a side.** Ayyubid 30 (16 spears, 9 swords, 3 bows, 2 slingers) plus the mounted
  standard bearer; Crusader 28 (10 spears, 13 swords, 3 bows, 2 slingers) plus the mounted
  leader, so the head reads 31 v 29.
* **Ranks of up to twelve**, 2.25 m apart, archers and slingers behind, so every man in a rank
  can come to blows.
* **Three looks per side, mixed down the rank.** Ayyubid cream / ochre / green robe with the head
  cloth to match and a buckler in ochre, leather or steel. Crusader mail-and-white,
  dark mail-and-red, or padded linen with a white head cloth and a plain ochre shield.
* **Stones.** Two stone throwers a side, holding at bowshot, slower clock, 14 a stone, easier to
  catch on a shield, tumbling in flight and dropping where they land.

## The frame cost, measured on the page

`renderer.info`, 390 x 844, everything in view:

| build | men | draw calls | triangles |
| --- | --- | --- | --- |
| b10dec-b | 19 | 4,487 | 1,045,868 |
| b10dec-c (lamellar instanced) | 60 | 5,045 | 2,742,120 |
| b10dec-d (lamellar + merged bodies) | 60 | 2,330 | 2,659,776 |

Two changes got there. The Ayyubid lamellar harness is 253 separate iron plates on every man,
and those plates never move relative to the torso, so each man's harness is now one instanced
draw. Then each man's torso, skirt, belts, head and shield, which also never move relative to
each other, are folded into one mesh per material; only the arms, legs, weapons, horse and the
instanced plates stay separate, because those animate.

Sixty men now cost about half the draw calls of the nineteen-man build he has been playing.

## Rebuilds give the memory back

Every restart now disposes the old men's geometry, each man's contact-shadow canvas texture and
its material before the new ones are built. Measured in one session: three rebuilds took the
geometry count from 1,945 to 116 and the texture count from 75 to 20, instead of growing.

## Still in the build from before

* battle speed pill, 0.5x / 1x / 2x / 3x, remembered between visits, key S
* spear held in the fist, grip at the shaft, thrust along the shaft
* every death drops the weapon, including arrow kills; the fallen finish their fall
* death pose with weight: body tips, limbs follow, legs arrive late, lands and settles
* archers close after a six-arrow quiver; stone throwers carry twice that
* battle cap 240 s
* drum lead-in bed, stopped at the first strike, started on the first tap
* startup error line, 8-second stage line, and an audio guard so a device that refuses audio
  still plays the battle

## Verification

On the running page at 390 x 844: head reads "Ayyubid 31 . 29 Crusader"; the roster hook reports
60 men with all three looks on every type on both sides; arrows and stones both in the air; a
frame caught a stone mid-flight; the battle resolves to a win in about 25 s of battle time; a
close-up of a front-rank man shows the merged body and head rendering exactly as before the
merge (compared side by side against the same camera on the previous units.js); three rebuilds
in one session leave the geometry and texture counts flat; no console errors beyond the missing
favicon, and no "Multiple instances of Three.js" warning.

The camera keeps the men at the size they had at eight a side and lets the outer ranks run past
the edge of a portrait screen; pinch still pulls back to the whole field.

## Known, not fixed

* The frame rate on the user's own phone is unmeasured from here. Draw calls say it should be
  better than the build he plays today; his eyes are the check.
* Geometry is still built per man rather than shared per kind, so sixty men hold sixty copies of
  the same body geometry in GPU memory. That is the next instancing step, not a correctness
  problem.
