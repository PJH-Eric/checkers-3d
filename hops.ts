import { cells } from "./shared/game.ts";
export function moveTiming(path: number[]) {
  const a = cells[path[0]],
    b = cells[path[1]];
  return hopTiming(path.length - 1, Math.hypot(a.x - b.x, a.z - b.z) > 1.5);
}
export function hopTiming(steps: number, jumping: boolean) {
  let landing = 0;
  const hops = Array.from({ length: steps }, (_, i) => {
    const start = i ? landing + 42 : 0;
    const flight = jumping
      ? Math.max(190, 320 - 18 * (steps - 1) - 22 * i)
      : 214;
    landing = start + flight;
    return { start, flight };
  });
  return { hops, landing, duration: landing + 174, jumping };
}
export function hopPose(ms: number, timing: ReturnType<typeof hopTiming>) {
  const { hops, landing, duration, jumping } = timing;
  let k = 0;
  while (k + 1 < hops.length && ms >= hops[k + 1].start) k++;
  const { start, flight } = hops[k];
  const phase = ms - start;
  const t = Math.min(1, phase / flight);
  const arc = 4 * t * (1 - t);
  const settle = Math.min(1, Math.max(0, (ms - landing) / 112));
  const lift =
    (jumping ? 1.87 : 0.41) * arc + 0.062 * 4 * settle * (1 - settle);
  const progress = t * t * (3 - 2 * t);
  const lean = 0.135 * arc * (1 - 2 * t) * 2;
  const landed = phase >= flight ? k : k - 1;
  const ripple =
    landed < 0 ? 1 : (ms - hops[landed].start - hops[landed].flight) / 174;
  return { k, progress, lift, lean, landed, ripple, done: ms >= duration };
}
