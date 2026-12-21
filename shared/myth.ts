import { cells, moves, near, goal, remaining, type Game } from "./game.ts";

// Per-camp progress along the long axis, with a mild cost for drifting sideways.
const weights = Array.from({ length: 6 }, (_, c) =>
  cells.map(({ q, r, s, camp }) => {
    const axis = [r, -s, q, -r, s, -q][c];
    const side = [q - s, r - q, s - r][c % 3];
    return (
      axis -
      0.017 * (10 - axis) ** 2 -
      0.012 * side ** 2 +
      (camp === c ? 1.4 : 0)
    );
  }),
);
export function myth(g: Game, random: () => number) {
  const t = g.turn;
  const left = g.seats.map((_, k) => remaining(g, k));
  // Aim stragglers at actual vacancies rather than the tip once the camp fills.
  function vacancyCost(k: number) {
    const camp = goal(g, k);
    if (left[k] > 5) return null;
    const empty = cells.filter((a, i) => a.camp === camp && g.b[i] !== k);
    return cells.map((a) =>
      a.camp === camp
        ? 0
        : Math.min(
            ...empty.map((b) =>
              Math.max(
                Math.abs(a.q - b.q),
                Math.abs(a.r - b.r),
                Math.abs(a.s - b.s),
              ),
            ),
          ),
    );
  }
  const gaps = g.seats.map((_, k) => vacancyCost(k));
  function options(k: number) {
    const target = goal(g, k),
      w = weights[target];
    return moves(g, k)
      .map((path) => {
        const i = path[0],
          j = path.at(-1);
        const enter =
          Number(cells[j].camp === target) - Number(cells[i].camp === target);
        const adj = (id: number) =>
          near[id].reduce((n, x) => n + Number(g.b[x] === k), 0);
        const score =
          w[j] -
          w[i] +
          0.12 * (adj(j) - adj(i)) +
          (left[k] === 1 && enter === 1 ? 100 : 0) -
          (g.recent[k].includes(j) ? 1.8 : 0) +
          random() * (left[k] <= 5 ? 0.42 : 0.002) +
          (gaps[k] ? 1.25 * (gaps[k][i] - gaps[k][j]) : 0);
        return { i, j, path, score, enter };
      })
      .sort((a, b) => b.score - a.score);
  }
  const choices = options(t);
  if (choices[0].score > 80) return choices[0].path;
  let best = -Infinity,
    pick = choices[0].path;
  // Simulate the strongest immediate reply of each unfinished rival before counting jump chains.
  for (const m of choices.slice(0, 12)) {
    const undo = [m];
    g.b[m.i] = -1;
    g.b[m.j] = t;
    let danger = 0;
    for (let d = 1; d < g.seats.length; d++) {
      const k = (t + d) % g.seats.length;
      if (g.rank.includes(k)) continue;
      const reply = options(k)[0];
      if (!reply) continue;
      danger = Math.max(danger, reply.score);
      undo.push(reply);
      g.b[reply.i] = -1;
      g.b[reply.j] = k;
    }
    left[t] -= m.enter;
    let next = options(t).filter(
      (x) => x.j !== m.i && !(m.enter === 1 && x.i === m.j && x.enter < 0),
    );
    left[t] += m.enter;
    const value =
      m.score +
      0.68 * (next[0]?.score ?? 0) +
      0.22 * (next[1]?.score ?? 0) -
      0.44 * danger;
    for (const action of undo.reverse()) {
      g.b[action.i] = g.b[action.j];
      g.b[action.j] = -1;
    }
    if (value > best) {
      best = value;
      pick = m.path;
    }
  }
  return pick;
}
