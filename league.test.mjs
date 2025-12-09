import assert from "node:assert/strict";
import test from "node:test";
import { League } from "./docs/league.mjs";

test("balanced home counts for the first leg and a mirrored second leg", () => {
  for (let n=2; n<=32; n++) {
    const teams = Array.from({length:n}, (_,i)=>"Team " + i);
    const league = new League(teams, true);
    assert.equal(league.games.size, n*(n-1));
    const first = league.days.slice(0,league.days.length/2);
    const games = first.flatMap(d => d.games);
    for (const team of teams) {
      const home = games.filter(g=>g.home===team).length;
      assert.ok(Math.abs(home-(n-1)/2)<=0.5);
    }
    for (const [i,day] of first.entries()) {
      const mirror = league.days[first.length+i];
      assert.equal(day.bye, mirror.bye);
      assert.deepEqual(day.games.map(g=>[g.home,g.away]),mirror.games.map(g=>[g.away,g.home]));
    }
  }
});

test("blank and 0-0 are different outcomes", () => {
  const l = new League(["A","B"]);
  assert.equal(l.table()[0].played,0);
  l.update("1-1",[0,0]);
  assert.deepEqual(l.table().map(t=>[t.played,t.points,t.rank]),[[1,1,1],[1,1,1]]);
  assert.equal(l.update("1-1",[0,0]),false);
  l.update("1-1",[2,0]);
  assert.deepEqual(l.table().map(t=>[t.points,t.diff]),[[3,2],[0,-2]]);
  l.update("1-1", null);
  assert.equal(l.results.size,0);
  assert.equal(l.undo(),"1-1");
  assert.deepEqual(l.results.get("1-1"),[2,0]);
  l.undo();
  assert.deepEqual(l.results.get("1-1"),[0,0]);
  l.undo();
  assert.equal(l.results.size,0);
  assert.equal(l.undo(),null);
});

test("ties use goals scored then share a rank", () => {
  const l = new League(["A","B","C","D"]);
  l.update("1-1",[1,1]);
  l.update("1-2",[2,2]);
  assert.deepEqual(l.table().map(t=>t.rank),[1,1,3,3]);
  assert.equal(l.table()[0].scored,2);
});

test("a backup reproduces results without mouse history", () => {
  const l = new League(["A","B","C"], true);
  l.update("3-1",[1,4]);
  const restored = League.restore(l.save());
  assert.deepEqual(restored.table(),l.table());
  assert.equal(restored.undo(),null);
  assert.equal(restored.save(),l.save());
});

test("malformed scores, fixtures and backups are rejected", () => {
  const l = new League(["A","B"]);
  for (const score of [[-1,2],[1,1.3],[1],[2,3,4],["3",0],[0,1000],[],{}]) {
    assert.throws(()=>l.update("1-1",score));
  }
  for (const results of [[["2-1",[0,0]]],[["1-1",null]],[["1-1",[1,0]],["1-1",[0,0]]]]) {
    assert.throws(()=>League.restore(JSON.stringify({...JSON.parse(l.save()),results})));
  }
  assert.throws(()=>League.restore("null"));
  assert.equal(l.results.size,0);
});

test("normalize names and escape spreadsheet fields", () => {
  assert.throws(()=>new League(["Café"," cafe\u0301 "]));
  const l = new League(['A, "B"', '=1+2']);
  assert.ok(l.csv().includes('"A, ""B"""'));
  assert.ok(l.csv().includes('"\u0027=1+2"'));
});
