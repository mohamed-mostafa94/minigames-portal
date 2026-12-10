# Saladin battle prototype: web build for /proto/battle (tag b10dec-f)

Replace the contents of /proto/battle/ with these files. Page: /proto/battle/battle.

**Deploy as-is.** The tag `b10dec-f` is the same in the script tag in battle.html, the
`window.__PAGE_BUILD` line, and the `?v=b10dec-f` on every import inside battle-app.js, units.js
and citadel.js (including each file's import of three.module.js). The asset step rewrites the
local script URL to a sha1 of the bytes, which is expected; the build is proved by
`window.__PAGE_BUILD`, the four module imports carrying the tag, and that fingerprint.

## New in this build: six looks a side instead of three

Sixty men in three repeated looks read as three men copied along the line. Every man now gets one
of six looks, and the six are made by recombining parts that were already in the file. No new art,
no new material, no new pipeline.

Ayyubid six: cream, ochre and green robes with the head cloth to match and a buckler in ochre,
leather or steel; a fourth in a green cloak; a fifth in a steel nasal helm with a leather buckler;
a sixth in a leather cloak with a long kite shield, ochre and plain, no cross.

Crusader six: mail and white surcoat with a nasal helm; dark mail and a red surcoat bare-headed;
padded linen with a white head cloth and a plain ochre shield; a **great helm**, a flat-topped
barrel with a dark eye slit built from the same cylinders and boxes as the nasal helm; a sergeant
with a round buckler instead of the kite; and a red cloak over mail.

Two things this fixed on the way:
* A man can no longer wear a helm and a head cloth at once. The cloth is a turban over the whole
  skull, so it was swallowing the helm and the steel never showed. A helmeted man now goes
  bare-headed under the helm, and a man with a cloth has no helm.
* The Ayyubid kite shield carries no cross. The cross is the Crusader side's identity; an
  Ayyubid carrying one is simply wrong.

## Carried over from b10dec-e

* the camera stays where the finger leaves it: drag latches manual, one finger always orbits,
  nothing re-centres, light damping on the drawn angle only
* thirty a side in ranks of twelve, two stone throwers a side
* 60 men draw 2,330 calls and 2,659,776 triangles with everything in view, against 4,487 calls
  for the nineteen-man build before
* bodies, heads and shields merged to one mesh per material; the lamellar harness is one
  instanced draw per man; rebuilds dispose what they replace
* speed pill, death pose with weight, dropped weapons, drum lead-in stopped at the clash

## Verification

On the running page at 390 x 844: the roster hook reports 60 men with all six looks present on
both sides; frames were captured of a front-rank rank (variety reads at play distance), an
Ayyubid in the steel nasal helm, a Crusader in the great helm, and a cloak from behind. The
battle resolves to a win in about 25 s of battle time, no console errors beyond the missing
favicon, and no "Multiple instances of Three.js" warning.

## Known, not fixed

* The frame rate on his phone is still unmeasured from here. The builder is adding a frame-time
  readout behind ?fps=1 for exactly that.
* Geometry is still built per man rather than shared per kind: sixty men hold sixty copies of the
  same body geometry in GPU memory. Memory, not frame time.
* The Crusader sergeant's round buckler is the same shape as the Ayyubid's, which slightly blurs
  the two sides at a glance. It is one man in six and it buys a shield silhouette the line did
  not have.
