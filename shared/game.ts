export const cells = [];
for (let q = -10; q <= 10; q++)
  for (let r = -10; r <= 10; r++) {
    let s = -q - r,
      a = [r, -s, q, -r, s, -q];
    if (a.filter((x) => x > 5).length <= 1)
      cells.push({
        q,
        r,
        s,
        x: q + r / 2,
        z: r * Math.sqrt(0.75),
        camp: a.findIndex((x) => x > 5),
      });
  }
const dirs = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];
export const near = cells.map((c) =>
  dirs.map(([x, y]) =>
    cells.findIndex((d) => d.q === c.q + x && d.r === c.r + y),
  ),
);
export function start(n = 2) {
  let seats = n === 2 ? [0, 2] : [0, 2, 4];
  return {
    seats,
    b: cells.map((c) => seats.indexOf(c.camp)),
    turn: 0,
    count: 0,
    spent: seats.map(() => null as Card | null),
    effect: null as { card: Card; by: number; owner: number } | null,
    recent: seats.map(() => [] as number[]),
    rank: [] as number[],
    stats: seats.map(() => ({ steps: 0, jumps: 0, long: 0, time: 0 })),
    last: [] as number[],
  };
}
export type Game = ReturnType<typeof start>;
export function paths(b: number[], i: number) {
  let jumps = new Map<number, number[]>([[i, [i]]]);
  for (let [j, p] of jumps)
    near[j].forEach((k, d) => {
      if (b[k] >= 0 && k !== i) {
        let l = near[k][d];
        if (b[l] === -1 && !jumps.has(l)) jumps.set(l, [...p, l]);
      }
    });
  jumps.delete(i);
  for (let j of near[i]) if (b[j] === -1) jumps.set(j, [i, j]);
  return jumps;
}
export function moves(g: Game, t = g.turn) {
  let out: number[][] = [];
  g.b.forEach((v, i) => {
    if (v === t) out.push(...paths(g.b, i).values());
  });
  return out;
}
export const goal = (g: Game, t: number) => (g.seats[t] + 3) % 6;
export const dist = (i: number, c: number) => {
  let a = cells[i],
    b = tips[c];
  return Math.max(
    Math.abs(a.q - b.q),
    Math.abs(a.r - b.r),
    Math.abs(a.s - b.s),
  );
};
const tips = dirs.map((_, c) =>
  cells.find(
    (x) =>
      x.camp === c &&
      Math.max(Math.abs(x.q), Math.abs(x.r), Math.abs(x.s)) === 10,
  ),
);
export function remaining(g: Game, t: number) {
  return g.b.reduce(
    (n, v, i) => n + Number(v === t && cells[i].camp !== goal(g, t)),
    0,
  );
}
export const CARD_MS = 2200;
export type Card = "rabbit" | "turtle";
export function cardSources(g: Game, card: Card) {
  if (
    g.turn < 0 ||
    g.spent[g.turn] ||
    !(card === "rabbit" || card === "turtle")
  )
    return [];
  return g.b.flatMap((owner, i) =>
    owner >= 0 &&
    !g.rank.includes(owner) &&
    (card === "rabbit" ? owner === g.turn : owner !== g.turn)
      ? [i]
      : [],
  );
}
export function cardTargets(g: Game, card: Card, i: number) {
  const out = new Map<number, number[]>();
  if (!cardSources(g, card).includes(i)) return out;
  cells.forEach(({ camp }, j) => {
    const owner = g.seats.findIndex(
      (seat, player) => seat === camp || goal(g, player) === camp,
    );
    if (g.b[j] === -1 && (owner < 0 || owner === g.b[i])) out.set(j, [i, j]);
  });
  return out;
}
export function useCard(g: Game, card: Card, i: number, j: number, ms = 0) {
  if (!cardTargets(g, card, i).has(j)) return false;
  g.spent[g.turn] = card;
  g.effect = { card, by: g.turn, owner: g.b[i] };
  return finish(g, i, j, [i, j], 0, ms);
}
export function play(g: Game, i: number, j: number, ms = 0) {
  if (g.turn < 0 || g.b[i] !== g.turn) return false;
  let p = paths(g.b, i).get(j);
  if (!p) return false;
  g.effect = null;
  return finish(g, i, j, p, near[i].includes(j) ? 0 : p.length - 1, ms);
}
function finish(
  g: Game,
  i: number,
  j: number,
  p: number[],
  h: number,
  ms: number,
) {
  const t = g.turn,
    a = g.stats[t],
    owner = g.b[i];
  g.recent[t] = [i, ...g.recent[t].slice(0, 7)];
  g.b[i] = -1;
  g.b[j] = owner;
  g.last = p;
  a.steps++;
  a.time += ms;
  a.jumps += h;
  a.long = Math.max(h, a.long);
  if (!remaining(g, owner)) g.rank.push(owner);
  let active = g.stats.map((_, k) => k).filter((k) => !g.rank.includes(k));
  if (++g.count < 400 && active.length > 1)
    for (let _ of g.stats) {
      g.turn = (g.turn + 1) % g.stats.length;
      if (
        active.includes(g.turn) &&
        g.b.some(
          (v, k) =>
            v === g.turn &&
            near[k].some(
              (l) =>
                g.b[l] === -1 ||
                (g.b[l] >= 0 && g.b[near[l][near[k].indexOf(l)]] === -1),
            ),
        )
      )
        return true;
    }
  let score = (k) =>
    g.b.reduce((s, v, i) => s + (v === k ? dist(i, goal(g, k)) : 0), 0);
  g.rank.push(...active.sort((a, b) => score(a) - score(b)));
  g.turn = -1;
  return true;
}
