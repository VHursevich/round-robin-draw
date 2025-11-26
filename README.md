# Round-robin draw

Five entrants need five rounds, two matches per round, and one bye apiece.

```js
import { rounds } from "./fixtures.mjs";
for (const day of rounds(["Ada", "Bo", "Cai", "Dee", "Eli"])) {
  console.log(day.games, "resting", day.bye);
}
```

Entrants are unique nonempty strings. A stationary first position and a rotating ring generate every unordered pair once. The result gives pairings only. Home and away assignments are outside the model.

Run `node --test test.mjs` to check all field sizes from 2 through 40.
