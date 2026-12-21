import { start, play } from "./shared/game.ts";
import { choose, names } from "./shared/ai.ts";
let seed = 42,
  r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let wins = names.map(() => 0),
  games = wins.slice(),
  max = 0,
  caps = 0;
for (let n = 0; n < 100; n++) {
  let a = n % names.length,
    b =
      (a + 1 + (Math.floor(n / names.length) % (names.length - 1))) %
      names.length,
    levels = [a, b],
    g = start();
  games[a]++;
  games[b]++;
  while (g.turn >= 0) {
    let now = performance.now(),
      p = choose(g, levels[g.turn], r);
    max = Math.max(max, performance.now() - now);
    play(g, p[0], p.at(-1));
  }
  wins[levels[g.rank[0]]]++;
  if (g.count === 400) caps++;
}
console.log({ wins, games, max, caps });
