# Round-robin draw

[Open the match desk](https://vhursevich.github.io/round-robin-draw/) and try scoring the second round. The sample league already has three results. Enter **0–0** in the first match and save it. Each team gets one point. Clear the result and both points disappear.

## Run a tournament

1. Choose **New draw**. Paste 2–32 team names, one per line. Choose a return leg to play each opponent twice.
2. Enter both scores, then press Enter or Save. Scores are whole numbers from 0 to 999. To correct a result, edit it and save again. **Undo last** returns to the round you edited.
3. Use **Fixtures CSV** for a spreadsheet or printed fixture list. **Backup** saves a JSON file with the roster, format and results. Use **Open file** to restore it.

One league is saved in browser storage on that device. A new draw replaces it. Back it up before switching devices or clearing browser data. Unsaved fields and undo history are temporary. If storage is unavailable or another tab changes the league, the page displays a warning. A CSV file is a report and cannot be restored as a backup.

## Pairings and points

The first position stays still while the others rotate. With five teams, each plays four games over five rounds and sits out once. With six teams everyone plays each round. The order of names determines the draw.

Home sides follow the team's position around a circle. With an odd number of teams everyone plays the same number of home matches. With an even number the difference is one. A return leg reverses home and away for every game.

A win earns three points, a draw one. The table breaks ties by goal difference and then goals scored. Teams still tied share a rank and retain roster order. Matches with no result contribute nothing to any column.

## Local setup

Serve the static files over HTTP so the browser can load the JavaScript modules.

    python3 -m http.server 8080 --bind 127.0.0.1 --directory docs

Open [localhost](http://127.0.0.1:8080/). The browser uses no external scripts or services. For a pairing generator without the match desk, the original entry point still works.

```js
import { rounds } from "./fixtures.mjs";
for (const day of rounds(["Ada", "Bo", "Cai", "Dee", "Eli"])) {
  console.log(day.games, "resting", day.bye);
}
```

Run `node --test test.mjs league.test.mjs` to check pair coverage, home balance, mirrored games, rankings, score corrections and backup validation.
