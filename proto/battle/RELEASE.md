# b10dec-l — the blows are struck, not waved

Same fight, same rules, same charge, same balance point (LEAD_EDGE 0.75). What changed is how a
blow is drawn: what the arm and the body do from the moment a man decides to strike until he is
back on his guard.

## What was wrong

The swing ran off one sine curve, out and back from the carried pose. Two consequences:

- The arm rotated the same way at the start and the end, so the blade was never further back than
  it was forward. On this rig the old curve only ever **raised** the blade (the sign of the arm
  rotation put it up at the middle of every swing), so a man appeared to lift his sword and lower
  it again rather than strike with it.
- The body never moved. The arm swung on a stationary trunk, and the man who was hit showed no
  reaction at all: his hit points dropped and nothing else.

## What it does now

- **Three beats.** Wind-up (blade back and up over the shoulder), strike (down and across, contact
  at 56% of the swing), then a short hold on the man and a recovery. Measured on the served build
  with the weapon's own bounding box, a sword blow now:
  - pulls the blade back to 0.60 m in front of the man and up to 2.19 m at the top of the wind-up,
  - arrives 1.47 m in front of him with the blade between 0.96 and 1.46 m, i.e. on the other man's
    body, not in the air in front of his own feet (the old curve had the blade down at 0.34 m and
    only 0.77 m forward at the moment of contact).
- **The body goes with it.** The shoulders and hips turn through the blow (up to 0.34 rad) and his
  weight comes onto the front foot (8 cm), inside the unit, so distance and reach are untouched.
- **The man who is hit reacts.** He rocks back off the blow (up to 0.26 rad) and turns off the line
  of it, with the rock settling over 0.3 s. An arrow hit does the same, smaller.
- **Contact is visible.** Two dust puffs and a bright tick where the steel lands, at chest height on
  the man taking it. Without something thrown off the point of impact the blow itself is invisible.
- **No two men swing on one clock.** Each blow runs 0.88–1.14× the base duration, so a rank stops
  moving as one machine.
- Spear thrusts keep the shaft running forward through the fist (0.74 m of travel) and now draw it
  back 0.30 m first, so the point has somewhere to come from.

## Numbers from the served build

- Two full fights at 0.75, unforced Ayyubid: 41.3 s (0 v 6) and 39.9 s (0 v 8); 498 and 473 melee
  blows; 42 and 35 broken wind-ups; 228 and 215 rank strikes.
- Charge pressed at contact: fired, 31 men charging, 25 engaged.
- No console errors. Body group found on 58 of 60 units (the two mounted kinds carry the rider in
  their own group, so they keep the arm and weapon animation and skip the body turn).
