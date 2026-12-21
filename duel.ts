import { start, play } from "./shared/game.ts";
import { choose } from "./shared/ai.ts";
import assert from "node:assert/strict";
let wins = 0,
  cap = 0,
  max = 0;
const n = Number(process.argv[2] || 100);
for (let i = 0; i < n; i++) {
  let seed = 73 + Math.floor(i / 2),
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let g = start();
  while (g.turn >= 0) {
    let level = g.turn === i % 2 ? 4 : 3;
    let time = performance.now(),
      p = choose(g, level, random);
    max = Math.max(max, performance.now() - time);
    assert(play(g, p[0], p.at(-1)));
  }
  if (g.rank[0] === i % 2) wins++;
  if (g.count === 400) cap++;
}
console.log({ wins, n, cap, max });
