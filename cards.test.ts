import assert from "node:assert/strict";
import {
  start,
  cells,
  cardSources,
  cardTargets,
  useCard,
  play,
  near,
  goal,
} from "./shared/game.ts";
import { decide } from "./shared/items.ts";
for (const n of [2, 3]) {
  for (let t = 0; t < n; t++)
    for (const card of ["rabbit", "turtle"] as const) {
      const g = start(n);
      g.turn = t;
      const owner = card === "rabbit" ? t : (t + 1) % n;
      const i = g.b.indexOf(owner);
      const middle = cells.findIndex((x) => !x.q && !x.r);
      assert.equal(
        cardSources(g, card).length,
        15 * (card === "rabbit" ? 1 : n - 1),
      );
      const copy = structuredClone(g);
      assert(
        !useCard(
          g,
          card,
          g.b.indexOf(card === "rabbit" ? (t + 1) % n : t),
          middle,
        ),
      );
      assert(!useCard(g, card, i, i));
      assert.deepEqual(g, copy);
      for (let c = 0; c < 6; c++) {
        const j = cells.findIndex((x, k) => x.camp === c && k !== i),
          k = g.b[j];
        g.b[j] = -1;
        const campOwner = g.seats.findIndex(
          (seat, player) => seat === c || goal(g, player) === c,
        );
        assert.equal(
          cardTargets(g, card, i).has(j),
          campOwner < 0 || campOwner === owner,
        );
        g.b[j] = k;
      }
      assert(useCard(g, card, i, middle));
      assert.equal(g.turn, (t + 1) % n);
      assert.equal(g.b[middle], owner);
      assert.equal(g.stats[t].jumps, 0);
      assert.equal(g.count, 1);
      g.turn = t;
      assert(!useCard(g, "rabbit", g.b.indexOf(t), i));
      assert(!useCard(g, "turtle", g.b.indexOf((t + 1) % n), i));
    }
  const g = start(n);
  let seed = 18;
  while (g.turn >= 0) {
    const a = decide(
      g,
      2,
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    );
    assert(a.card ? useCard(g, a.card, a.i, a.j) : play(g, a.i, a.j));
  }
  assert(g.spent.every(Boolean));
}
const duo = start(2);
assert.deepEqual(duo.seats, [0, 2]);
for (const seat of [0, 1]) {
  duo.turn = seat;
  assert.equal(goal(duo, seat), seat === 0 ? 3 : 5);
  const src = duo.b.indexOf(seat);
  const dest = cells.flatMap((x, i) => (x.camp === goal(duo, seat) ? [i] : []));
  assert.equal(dest.length, 15);
  assert(
    dest.every(
      (i) => duo.b[i] === -1 && cardTargets(duo, "rabbit", src).has(i),
    ),
  );
}
let g = start(3);
g.rank.push(1);
assert(!useCard(g, "turtle", g.b.indexOf(1), g.b.indexOf(-1)));
g = start(3);
const dest = cells.flatMap((c, i) => (c.camp === goal(g, 0) ? [i] : []));
for (let i of dest.slice(1)) {
  g.b[g.b.indexOf(0)] = -1;
  g.b[i] = 0;
}
assert(
  useCard(
    g,
    "rabbit",
    g.b.findIndex((v, i) => v === 0 && cells[i].camp === 0),
    dest[0],
  ),
);
assert.deepEqual(g.rank, [0]);
assert.equal(g.turn, 1);
console.log("cards OK");
