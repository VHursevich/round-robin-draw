import assert from "node:assert/strict";
import test from "node:test";
import { rounds } from "./fixtures.mjs";

test("each pair meets exactly once", () => {
  for (let n = 2; n <= 40; n++) {
    const names = Array.from({ length: n }, (_, i) => String(i));
    const seen = new Set(), rests = new Set();
    for (const { games, bye } of rounds(names)) {
      const present = games.flat();
      if (bye !== null) {
        rests.add(bye);
        present.push(bye);
      }
      assert.equal(new Set(present).size, n);
      for (const pair of games) {
        const key = pair.sort().join("/");
        assert(!seen.has(key));
        seen.add(key);
      }
    }
    assert.equal(seen.size, n * (n - 1) / 2);
    assert.equal(rests.size, n % 2 ? n : 0);
  }
});
test("reject duplicates", () => assert.throws(() => [...rounds(["Jo","Jo"])]));
