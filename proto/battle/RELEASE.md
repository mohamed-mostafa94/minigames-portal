# Saladin battle prototype: web build for /proto/battle (tag b10dec-c)

Replace the contents of /proto/battle/ with these files. Page: /proto/battle/battle.

**Deploy as-is. Do not recompute the cache-buster.** The tag `b10dec-c` must stay identical in
all of these places: the script tag in battle.html, the `window.__PAGE_BUILD` line in
battle.html, and the `?v=b10dec-c` on every import inside battle-app.js, units.js and
citadel.js (including each file's import of three.module.js). If any one of them is changed
alone, a phone can pair a new file with a cached old one, which is what produced the earlier
"snd.bedStart is not a function".

## New in this build: thirty a side, three looks per side, thrown stones

* **Thirty a side.** Ayyubid 30 (16 spears, 9 swords, 3 bows, 2 slingers) plus the mounted
  standard bearer; Crusader 28 (10 spears, 13 swords, 3 bows, 2 slingers) plus the mounted
  leader. The Ayyubid line keeps the small edge it had before.
* **Ranks, not one long line.** A row of thirty men is wider than the field and nobody in the
  middle of it reaches an enemy, so the line stands in ranks of up to twelve, 2.25 m apart,
  archers and slingers behind. Every man in a rank can now come to blows.
* **Three looks per side, mixed down the rank.** Ayyubid: cream, ochre or green robe, with the
  head cloth to match, and a buckler in ochre, leather or steel. Crusader: mail and white
  surcoat, dark mail and a red surcoat, or a padded linen coat with a white head cloth and a
  plain ochre shield. Neighbours never wear the same look, so a rank reads as men rather than
  one man copied along the line.
* **Stones.** Two stone throwers a side. They hold at bowshot like the archers, throw on a
  slower clock, hit harder (14 a stone), are easier to catch on a shield, and the stone
  tumbles in flight and drops where it lands instead of standing in the ground.

## The frame rate work that made it possible

The Ayyubid lamellar harness is 253 separate iron plates on every man. At sixty men that is
about fifteen thousand meshes, and the plates never move relative to the torso, so each man's
harness is now one instanced draw instead of 253 meshes. Same armour, same picture.

Measured on the page at 390 x 844, everything in view, by `renderer.info`:

| build | men | draw calls | triangles |
| --- | --- | --- | --- |
| b10dec-b | 19 | 4,487 | 1,045,868 |
| b10dec-c | 60 | 5,045 | 2,742,120 |

Three times the men for about one eighth more draw calls per man than before. Triangles are
2.6x because there are 3.2x the men. Draw calls, not triangles, are what a phone runs out of
first, which is why this is the number that mattered.

## Still in the build from before

* battle speed pill, 0.5x / 1x / 2x / 3x, remembered between visits, key S
* spear held in the fist, grip at the shaft, thrust along the shaft
* every death drops the weapon, including arrow kills; the fallen finish their fall
* death pose with weight: body tips, limbs follow, legs arrive late, lands and settles
* archers close after a six-arrow quiver; the stone throwers carry twice that
* battle cap 240 s
* drum lead-in bed, stopped at the first strike, started on the first tap
* startup error line, 8-second stage line, and an audio guard so a device that refuses audio
  still plays the battle

## Verification

On the running page at 390 x 844: the head reads "Ayyubid 31 . 29 Crusader"; the roster hook
reports 60 men with all three looks present on every type on both sides; the shot counter shows
arrows and stones from both sides; a frame was captured with a stone in the air; the battle
resolves to a win in about 25 s of battle time; no console errors beyond a missing favicon; and
the "Multiple instances of Three.js" warning is absent.

The camera keeps the men at the size they had at eight a side and lets the outer ranks run past
the edge of a portrait screen, because a thirty-a-side line does not fit a phone held upright at
a size where a man still reads. Pinch still pulls back to the whole field.

## Known, not fixed

* A restart rebuilds every man and the old geometries are not disposed, so repeated restarts
  grow GPU memory. Measured: a second build took the geometry count from 1,278 to 1,334 in the
  same session. Worth fixing with the instancing pass.
* The frame rate on the user's own phone is unmeasured from here.
