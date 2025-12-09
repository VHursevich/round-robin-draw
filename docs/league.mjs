import { rounds } from "./fixtures.mjs";

const validScore = n => Number.isInteger(n) && n >= 0 && n <= 999;

function roster(input) {
  if (!Array.isArray(input) || input.length < 2 || input.length > 32) {
    throw new RangeError("Enter 2 to 32 teams.");
  }
  const names = input.map(name => {
    if (typeof name !== "string" || /[\u0000-\u001f\u007f]/u.test(name)) {
      throw new TypeError("Each team needs a plain text name.");
    }
    const clean = name.normalize("NFC").trim().replace(/\s+/gu, " ");
    if (!clean || Array.from(clean).length > 40) {
      throw new RangeError("Names must be 1 to 40 characters.");
    }
    return clean;
  });
  const distinct = new Set(names.map(s => s.toLowerCase()));
  if (distinct.size !== names.length) throw new RangeError("Each team needs a distinct name.");
  return names;
}

function calendar(names, twice) {
  const count = names.length;
  const seed = new Map(names.map((name, i) => [name, i]));
  // Direct the edges of a cyclic tournament. Opposite pairs on an even
  // ring tie, so give the lower seed the extra home fixture.
  function sides([a, b]) {
    const diff = (seed.get(b) - seed.get(a) + count) % count;
    if (diff * 2 < count || (diff * 2 === count && seed.get(a) < seed.get(b))) return [a, b];
    return [b, a];
  }
  const first = Array.from(rounds(names), ({ games, bye }) => ({ games: games.map(sides), bye }));
  const days = twice ? first.concat(first.map(({ games, bye }) => ({
    games: games.map(([a, b]) => [b, a]), bye
  }))) : first;
  return days.map(({ games, bye }, r) => ({
    bye, games: games.map(([home, away], i) => ({ id: (r+1) + "-" + (i+1), home, away }))
  }));
}

export class League {
  constructor(input, twice = false) {
    if (typeof twice !== "boolean") throw new TypeError("Invalid return leg flag.");
    this.names = roster(input);
    this.twice = twice;
    this.days = calendar(this.names, twice);
    this.games = new Map(this.days.flatMap(day => day.games.map(g => [g.id, g])));
    this.results = new Map();
    this.history = [];
  }

  update(id, score) {
    if (!this.games.has(id)) throw new RangeError("Unknown fixture.");
    if (score !== null && (!Array.isArray(score) || score.length !== 2 ||
        !validScore(score[0]) || !validScore(score[1]))) {
      throw new RangeError("Enter two whole numbers from 0 to 999.");
    }
    const previous = this.results.get(id) ?? null;
    if (previous === null && score === null) return false;
    if (previous && score && previous[0] === score[0] && previous[1] === score[1]) return false;
    this.history.push([id, previous]);
    if (score === null) this.results.delete(id);
    else this.results.set(id, [...score]);
    return true;
  }

  undo() {
    const change = this.history.pop();
    if (!change) return null;
    const [id, old] = change;
    if (old === null) this.results.delete(id);
    else this.results.set(id, old);
    return id;
  }

  table() {
    const rows = new Map(this.names.map(name => [name, {
      name, played: 0, wins: 0, draws: 0, losses: 0, scored: 0, conceded: 0,
      diff: 0, points: 0
    }]));
    function add(row, scored, conceded) {
      row.played++;
      row.scored += scored;
      row.conceded += conceded;
      row.diff += scored - conceded;
      if (scored > conceded) { row.wins++; row.points += 3; }
      else if (scored === conceded) { row.draws++; row.points++; }
      else row.losses++;
    }
    for (const [id, [a, b]] of this.results) {
      const match = this.games.get(id);
      add(rows.get(match.home), a, b);
      add(rows.get(match.away), b, a);
    }
    const compare = (a,b) => b.points-a.points || b.diff-a.diff || b.scored-a.scored;
    const table = [...rows.values()].sort(compare);
    for (const [i,row] of table.entries()) {
      row.rank = i && compare(row, table[i-1]) === 0 ? table[i-1].rank : i+1;
    }
    return table;
  }

  save() {
    return JSON.stringify({
      version: 1, names: this.names, twice: this.twice, results: [...this.results]
    }, null, 2);
  }

  static restore(text) {
    if (typeof text !== "string" || text.length > 200000) throw new RangeError("Invalid backup size.");
    const obj = JSON.parse(text);
    if (obj?.version !== 1 || typeof obj.twice !== "boolean" || !Array.isArray(obj.results)) {
      throw new TypeError("This file is not a version 1 league.");
    }
    const league = new League(obj.names, obj.twice);
    for (const result of obj.results) {
      if (!Array.isArray(result) || result.length !== 2 || result[1] === null ||
          league.results.has(result[0])) throw new TypeError("Malformed or duplicate result.");
      league.update(...result);
    }
    league.history.length = 0;
    return league;
  }

  csv() {
    const quote = value => {
      const text = String(value);
      const safe = /^[=+@-]/.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const rows = [["round", "home", "away", "home_score", "away_score", "bye"]];
    for (const [i, day] of this.days.entries()) {
      for (const game of day.games) {
        rows.push([i+1,game.home,game.away,...(this.results.get(game.id) ?? ["",""]),day.bye ?? ""]);
      }
    }
    return rows.map(row => row.map(quote).join(",")).join("\r\n") + "\r\n";
  }
}
