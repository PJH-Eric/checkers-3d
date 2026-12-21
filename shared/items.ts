import {
  type Game,
  type Card,
  cardSources,
  cardTargets,
  goal,
  dist,
  remaining,
  cells,
} from "./game.ts";
import { choose } from "./ai.ts";
export type Action = { i: number; j: number; card?: Card };
export function decide(g: Game, level: number, random = Math.random): Action {
  const t = g.turn;
  if (!g.spent[t] && g.stats[t].steps >= [5, 7, 9, 11, 12][level]) {
    let best: Action,
      score = 0;
    for (const card of ["rabbit", "turtle"] as const) {
      for (const i of cardSources(g, card)) {
        const owner = g.b[i],
          c = goal(g, owner),
          urgency = remaining(g, owner) <= 4 ? 4 : 0;
        for (const j of cardTargets(g, card, i).keys()) {
          const gain = (dist(i, c) - dist(j, c)) * (card === "rabbit" ? 1 : -1);
          const value =
            gain +
            urgency +
            (card === "rabbit" && cells[j].camp === c ? 3 : 0) +
            random() * (4 - level + 0.01);
          if (value > score) {
            best = { card, i, j };
            score = value;
          }
        }
      }
    }
    if (best && (score >= 11 || g.stats[t].steps >= 26)) return best;
  }
  const p = choose(g, level, random);
  return { i: p[0], j: p.at(-1) };
}
