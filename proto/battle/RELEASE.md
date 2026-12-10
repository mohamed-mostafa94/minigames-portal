# Saladin battle prototype: web build for /proto/battle (tag b10dec-e)

Replace the contents of /proto/battle/ with these files. Page: /proto/battle/battle.

**Deploy as-is.** The tag `b10dec-e` is the same in the script tag in battle.html, the
`window.__PAGE_BUILD` line, and the `?v=b10dec-e` on every import inside battle-app.js, units.js
and citadel.js (including each file's import of three.module.js). The asset step rewrites the
local script URL to a sha1 of the bytes, which is expected; the build is proved by
`window.__PAGE_BUILD`, the four module imports carrying the tag, and that fingerprint.

## New in this build: the camera stays where he leaves it

The drag used to fight itself. One finger turned the view, but the render loop was still
re-centring the aim on the middle of the field every frame, so the camera came back on its own
and never tracked the finger properly. Now:

* **A drag takes the camera off automatic.** The first touch of the field ends the automatic
  framing for the rest of the battle. Nothing re-centres it: not a timer, not the render loop,
  not the end of a drag. Only a new battle frames itself again.
* **One finger turns, and only turns.** A single-finger drag always orbits the view now. It no
  longer switches to panning once the view counts as manual, which is what made the second drag
  behave differently from the first.
* **The turn is tied to the finger.** 0.008 rad per horizontal pixel, so a full swipe across a
  390-pixel phone turns the view about a half turn; 0.006 rad per vertical pixel, pitch clamped
  between 0.18 and 1.15 rad so it cannot roll over the top or under the ground.
* **Light damping on the drawn angle only.** The applied angle follows the target at 22/s, which
  takes the jitter out of an uneven finger. It follows the drag and stops where the drag stops;
  it never eases toward a default.
* Pinch zoom is unchanged, and still re-aims at the point pinched.

## Measured on the running page, 390 x 844, synthetic touch events

| gesture | yaw | pitch |
| --- | --- | --- |
| start | 0 | 0.50 |
| drag right 100 px | -0.800 | 0.50 |
| 6 s after release, idle | -0.800 | 0.50 |
| drag left 120 px | +0.160 | 0.50 |
| 6 s after release, idle | +0.160 | 0.50 |
| drag up 80 px | +0.160 | 0.180 (clamped) |
| 6 s after release, idle | +0.160 | 0.180 |
| drag down 60 px | +0.160 | 0.540 |
| 6 s after release, idle | +0.160 | 0.540 |

The aim point did not move at all across any of it (x -0.04, z 0.57 from the first drag to the
last), which is the number that shows the old re-centring is gone. Manual mode latched on the
first drag and stayed on.

## Carried over from b10dec-d

* thirty a side, ranks of up to twelve, three looks per side, two stone throwers a side
* 60 men draw 2,330 calls and 2,659,776 triangles with everything in view, against 4,487 calls
  for the nineteen-man build before
* each man's torso, head and shield merged into one mesh per material; the lamellar harness is
  one instanced draw per man
* rebuilds dispose the old geometry, contact shadows and materials instead of leaking them
* battle speed pill, death pose with weight, dropped weapons, drum lead-in stopped at the clash,
  startup error and stage lines

## Known, not fixed

* The frame rate on his phone is still unmeasured from here. The only number this rig can give
  is a software-rendered one (median 7.6 s per frame with sixty men and the whole field in
  view, on SwiftShader), which says nothing about a phone GPU and should not be quoted as if it
  did.
* Geometry is still built per man rather than shared per kind: sixty men hold sixty copies of
  the same body geometry in GPU memory. Memory, not frame time.
