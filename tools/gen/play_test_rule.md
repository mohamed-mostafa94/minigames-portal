# Before a game gets a page: four tests

Written 13 Dec 2026, after `rocket-balance` and `bolts-and-nuts` were both judged from mouse
clicks alone. One of them does not start at all; the other works, but only with a drag. A page
built on the wrong reading either calls a working game broken or describes a broken one as if
it played.

Every new game passes all four before anything is written:

1. **Click.** Real mouse events on the game's own frame, at the points the screen shows.
2. **Keyboard.** Arrows, then the usual letter keys, after a click inside the frame to give it
   focus. A balance or flight game may listen only to the keyboard.
3. **Drag.** Press, move, release. Several games in this catalogue are drag games, and a click
   on them looks like a dead screen.
4. **Input counter.** Install listeners inside the game's own frame and count what arrives. If
   pointerdown and keydown reach the frame, "the game ignores me" and "the game is broken" are
   different claims, and only the counter tells them apart. A control that responds - a pause
   button, a menu - proves the input path is alive even when the level will not start.

Then, before any claim that a game does not work, run the same game on the publisher's own site
in a separate tab. Same behaviour there and here means the game, not our frame.

A game that fails all four does not get a page. It goes to the owner as a decision: hide it
(`noindex` + `tools/gen/noindex_hold.json`) or remove it from the catalogue. Removal is the
owner's call; hiding is ours.
