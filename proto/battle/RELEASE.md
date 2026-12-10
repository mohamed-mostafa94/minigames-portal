# Saladin battle prototype: web build for /proto/battle (tag b10dec-b)

Replace the contents of /proto/battle/ with these files. Page: /proto/battle/battle.

**Deploy as-is. Do not recompute the cache-buster.** The tag `b10dec-b` must stay identical in
all of these places: the script tag in battle.html, the `window.__PAGE_BUILD` line in
battle.html, and the `?v=b10dec-b` on every import inside battle-app.js, units.js and
citadel.js. If any one of them is changed alone, a phone can pair a new file with a cached old
one, which is what produced the earlier "snd.bedStart is not a function".

## New in this build: battle speed control

A visible pill at the bottom right of the battle, "Speed 1x". Tapping it cycles 0.5x, 1x, 2x,
3x; the keyboard S does the same. The choice is remembered between visits. The simulation runs
on a fixed step, so the multiplier only changes how many steps a frame is worth; no rule, no
damage, no cooldown changes. There is a cap of 24 steps per frame so a slow device at 3x cannot
spiral into a frozen page.

Measured on the page: six rendered frames advanced the battle 0.30 s at 1x and 0.89 s at 3x,
a ratio of 2.97. The label and the colour change with the setting (green when faster, red when
slower).

## Still in the build from before

* spear held in the fist, grip at the shaft, new thrust along the shaft
* every death drops the weapon, including arrow kills
* the fallen finish their fall after the battle is decided
* death pose with weight: body tips, limbs follow, legs arrive late, lands and settles
* archers close after a six-arrow quiver
* battle cap 240 s
* drum lead-in bed, stopped at the first strike, started on the first tap
* startup error line, 8-second stage line, and an audio guard so a device that refuses audio
  still plays the battle

## Verification

On the running page at 390 x 844: the control renders bottom right clear of the hint and the
sound pill, the taps cycle 1x to 2x to 3x to 0.5x with the label following, and the simulation
advance was measured across a fixed number of frames at two speeds. No console errors beyond a
missing favicon.
