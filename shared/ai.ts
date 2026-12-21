import { moves, goal, dist, cells, near, type Game } from "./game.ts";
import { myth } from "./myth.ts";
export const names = ["幼幼班", "簡單", "普通", "困難", "神話"];
export function choose(g: Game, level = 1, random = Math.random) {
  if (level === 4) return myth(g, random);
  function options(t: number, l: number) {
    let c = goal(g, t);
    function cost(i) {
      let { q, r, s, camp } = cells[i],
        d = dist(i, c),
        axis = [r, -s, q, -r, s, -q][c];
      return l < 2
        ? d
        : d * 0.55 - axis * 0.5 + d * d * 0.029 + (camp === c ? -1.2 : 0);
    }
    return moves(g, t)
      .map((p) => {
        let i = p[0],
          j = p.at(-1),
          gain = cost(i) - cost(j);
        let score = gain + random() * 0.001;
        if (l >= 2 && g.recent[t].includes(j)) score -= 2.8;
        if (l >= 2)
          score +=
            0.12 *
            (near[j].filter((k) => g.b[k] === t).length -
              near[i].filter((k) => g.b[k] === t).length);
        return { p, i, j, gain, score };
      })
      .sort((a, b) => b.score - a.score);
  }
  let t = g.turn,
    list = options(t, level);
  if (level === 0) {
    let a = list.filter((x) => x.gain > 0);
    if (!a.length) a = list;
    if (a.length > 1 && random() < 0.3) a = a.slice(1);
    return a[Math.floor(random() * a.length)].p;
  }
  if (level < 2) return list[0].p;
  let finish = list.find(
    (m) =>
      cells[m.j].camp === goal(g, t) &&
      cells[m.i].camp !== goal(g, t) &&
      !g.b.some((v, k) => v === t && k !== m.i && cells[k].camp !== goal(g, t)),
  );
  if (finish) return finish.p;
  let best = -Infinity,
    path = list[0].p;
  for (let m of list.slice(0, level === 2 ? 3 : 9)) {
    g.b[m.i] = -1;
    g.b[m.j] = t;
    let danger = 0;
    if (level === 3)
      for (let k of g.seats.keys())
        if (k !== t && !g.rank.includes(k))
          danger = Math.max(danger, options(k, 2)[0]?.score || 0);
    let next = options(t, 2)[0]?.score || 0;
    let score =
      m.score +
      (level === 2 ? 0.35 : 0.62) * next -
      0.34 * danger +
      (cells[m.j].camp === goal(g, t) && cells[m.i].camp !== goal(g, t)
        ? 1
        : 0);
    g.b[m.j] = -1;
    g.b[m.i] = t;
    if (score > best) {
      path = m.p;
      best = score;
    }
  }
  return path;
}
