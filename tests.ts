import assert from "node:assert/strict";
import { cells, start, play, paths, near } from "./shared/game.ts";
import { choose, names } from "./shared/ai.ts";
assert.equal(cells.length, 181);
for (let c = 0; c < 6; c++)
  assert.equal(cells.filter((x) => x.camp === c).length, 15);
let b = cells.map(() => -1),
  i = cells.findIndex((x) => !x.q && !x.r),
  j = i;
for (let n = 0; n < 4; n++) {
  b[j] = n % 2 ? 1 : -1;
  j = near[j][0];
}
assert.equal(paths(b, i).get(j).length, 3);
for (let n of [2, 3]) {
  let g = start(n);
  assert(!play(g, 0, 0));
  while (g.turn >= 0) {
    let p = choose(g);
    assert(play(g, p[0], p.at(-1)));
  }
  assert.equal(new Set(g.rank).size, n);
  console.log(n, g.count);
}

assert(!paths(b, i).has(i));
assert(paths(b, i).has(near[i][1]));
for (let n of [2, 3]) {
  let g = start(n);
  g.b = cells.map((c) => (c.camp === 3 ? 0 : -1));
  let end = g.b.findIndex(
    (v, k) => v === 0 && near[k].some((l) => g.b[l] === -1),
  );
  let from = near[end].find((k) => g.b[k] === -1);
  g.b[end] = -1;
  g.b[from] = 0;
  assert(play(g, from, end));
  assert.equal(g.rank[0], 0);
  assert.equal(g.turn, -1);
}
let cap = start();
cap.count = 399;
let p = choose(cap);
assert(play(cap, p[0], p.at(-1)));
assert.equal(cap.turn, -1);
let skip = start(3);
skip.b = skip.b.map((v) => (v === 1 ? -1 : v));
p = choose(skip);
assert(play(skip, p[0], p.at(-1)));
assert.equal(skip.turn, 2);

assert.equal(names[4], "神話");
for (const n of [2, 3]) {
  const g = start(n);
  let seed = 95,
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while (g.turn >= 0) {
    const original = structuredClone(g);
    const path = choose(g, 4, random);
    assert.deepEqual(g, original);
    assert(play(g, path[0], path.at(-1)));
  }
  assert.equal(new Set(g.rank).size, n);
  console.log("Mythic", n, g.count);
}
