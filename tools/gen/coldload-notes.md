# Cold-load notes

How a game frame is judged on our own pages.

1. A black or empty frame straight after Play is usually the pre-roll ad layer. Wait it out or press SKIP (it counts down), then judge.
2. Taps go into the game's own frame, found with `list-frames`, not into the `/play-ext/` wrapper. Aim in the game frame's own coordinate space, fractions of the canvas rect.
3. A GamePix game that shows a blank or error frame gets one re-navigate before it counts as a defect; gamepix served its 500 page twice on 7 Dec and recovered on a re-navigate both times.
4. Input is only confirmed by a real move that changes the board, the score or the counter. A menu that advances is not a move.
