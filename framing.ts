export function fitPitch(width: number, height: number) {
  return Math.asin(Math.min(0.945, Math.max(0.72, height / width - 0.065)));
}
// Frame the playable board in a match. Only the lobby needs room for seated players.
export function boardFrame(
  width: number,
  height: number,
  pitch: number,
  zoom = 1,
  playing = true,
) {
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  const focal = height / (2 * Math.tan((16 * Math.PI) / 180));
  const margin = playing ? 1.5 : 4;
  const radius = playing ? 9.42 : 12.65;
  const bevel = playing ? 0 : 1.8;
  const raised = playing ? 9 : radius;
  const heightAbove = playing ? 1.6 : 1.55;
  const top = (d: number) =>
    Math.max(
      (radius * sin) / (d + radius * cos),
      (raised * sin + heightAbove * cos) / (d + raised * cos - heightAbove * sin),
    );
  const bottom = (d: number) =>
    (radius * sin + bevel * cos) / (d - radius * cos + bevel * sin);
  const limit = (height - 2 * margin) / focal;
  let low = 11,
    high = 56;
  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2;
    if (top(mid) + bottom(mid) > limit) low = mid;
    else high = mid;
  }
  const horizontal = Math.hypot(
    radius * cos,
    (radius * focal) / (width / 2 - margin),
  );
  const fit = Math.max(horizontal + (playing ? 0 : 1.5 * sin), high);
  return {
    distance: fit / zoom,
    offsetY: (focal * (bottom(fit) - top(fit))) / 2,
  };
}
