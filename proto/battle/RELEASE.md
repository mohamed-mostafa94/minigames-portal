# Saladin battle prototype: web build for /proto/battle (tag b10dec-k)

Replace the contents of /proto/battle/ with these files. Page: /proto/battle/battle.

**Deploy as-is.** The tag `b10dec-k` is the same in the script tag in battle.html, the
`window.__PAGE_BUILD` line, and the `?v=b10dec-k` on every import inside battle-app.js, units.js
and citadel.js (including each file's import of three.module.js). The asset step rewrites the
local script URL to a sha1 of the bytes, which is expected; the build is proved by
`window.__PAGE_BUILD`, the four module imports carrying the tag, and that fingerprint.

## New in this build: one order he gives

A single Charge button, bottom left, one use a battle, with a small `1` pip on it so the
once-only reads before he presses rather than after.

What it does: every man still standing on his side sprints for 2.6 s at 1.9x. The first blow a
man lands inside that window is the impact, at 4x damage - **but only for men who were already at
grips with an enemy when the order was given**. When the window closes his men are winded for 4 s:
they take 25% more, deal 20% less and move slower.

That single rule is what makes the timing a decision rather than a bonus. Give the order while the
lines are apart and the sprint buys a winded line and nothing else. Give it as the ranks meet, when
18 to 25 of his men are engaged, and they land the impact into a line that cannot answer.

The battlefield is the signal, not the button: the two front ranks meeting and stopping, weapons
coming up, the first men going down and the clash starting are the same fact as "men are engaged".
The button never changes appearance for the right moment; it carries the once-only pip and nothing
else.

`LEAD_EDGE` in battle-app.js is 0.75: the commanded line fights 25% under itself, which is what
makes the order matter. Measured, Ayyubid side, six runs each, at 0.75:

- never press: 1 win of 6
- press the instant the battle starts: 0 wins of 6, and the engaged count at the press was 0 in
  every run
- press as the ranks meet (t 7.4-11.7 s, 18-25 engaged): 6 wins of 6, leaving him 3 to 22 standing
- press late, when the enemy is already down to 15 of 29 (t 17-23 s, only 5-8 of his own men still
  engaged): 3 wins of 6

For reference at 0.80 the same three ways gave never 4 of 6, start 1 of 6, contact 6 of 6 - the
order was optional there, which is why the number is 0.75 and not 0.80.

## Layout fixes on top of h (nothing about the fight changed)

- The end panel is capped at 340px and at most `100vw - 24px`, and its detail and record lines wrap
  inside the card, so a long summary line cannot run past the panel edge on a narrow phone.
- The camera hint along the bottom is a small soft pill with dark text at 92% instead of 55% brown
  over sand: "drag to turn · pinch to zoom" reads over the ground, over grass and over men.
- The Speed button hides while the verdict is up, because it had nothing to control and it sat on
  top of the panel's last line.
- The survivor line reads "0 of your 31 men still standing" instead of "0 of 31 of your men".
No change to the simulation, the charge, the timing or LEAD_EDGE (0.75).

## Carried over from b10dec-g

The start card holds the fight until he taps Begin (the tap is also the sound unlock); the end
panel with Victory or Defeat, the date, survivors, time, speed, the record for that side and the
Again and Swap sides buttons; records kept per side in localStorage; the swap that turns the camera
behind the other line and reads "You changed the outcome" if he wins from the Crusader side, never
claiming the Crusaders won at Hattin; the record line naming which record fell; and everything from
f and before - six looks a side, shared geometry, disposal on restart, the camera that stays where
his finger leaves it, the spear in the fist, the drum lead-in, the engagement fix, the death pose.

## Measured on the page (headless Chrome, 390x844, device pixel ratio 2)

- b10dec-g was verified live at boxgames.online: start card holds (counts static, sim time 0), tap
  begins, victory in 22.5 s with 24 of 31 standing, swap works, no console errors, no
  "Multiple instances of Three.js".
- The charge builds were measured with the same harness at the edge noted above.
- Not measured: frame rate on a real phone. Do not quote a software-rasteriser number.
