export function fitPitch(width: number, height: number) {
  return Math.asin(Math.min(0.945, Math.max(0.53, height / width - 0.11)));
}
// Frame the playable board in a match. Only the lobby needs room for seated players.
export function boardFrame(
  width: number,
  height: number,
  pitch: number,
  zoom = 1,
  playing = true,
  angle = 0,
) {
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  const focal = height / (2 * Math.tan((16 * Math.PI) / 180));
  const margin = playing ? 1.5 : 4;
  const radius = playing ? 9.44 : 12.65;
  const bevel = playing ? 0.49 : 1.8;
  const raised = playing ? 9 : radius;
  const heightAbove = playing ? 1.6 : 1.55;
  const top = (d: number) =>
    Math.max(
      (radius * sin) / (d + radius * cos),
      (raised * sin + heightAbove * cos) /
        (d + raised * cos - heightAbove * sin),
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
  let horizontal = Math.hypot(
    radius * cos,
    (radius * focal) / (width / 2 - margin),
  );
  if (playing) {
    // Perspective makes the nearest pair of tips wider on screen.
    const scale = focal / (width / 2 - margin);
    horizontal = 0;
    for (let i = 0; i < 6; i++) {
      const a = angle + (i * Math.PI) / 3;
      const tip =
        5 * Math.sqrt(3) * (Math.abs(Math.sin(a)) * scale + Math.cos(a) * cos);
      horizontal = Math.max(
        horizontal,
        tip +
          Math.max(
            0.78 * Math.hypot(scale, cos),
            0.46 * scale + heightAbove * sin,
          ),
      );
    }
  }
  const fit = Math.max(horizontal + (playing ? 0 : 1.5 * sin), high);
  return {
    distance: fit / zoom,
    offsetY: (focal * (bottom(fit) - top(fit))) / 2,
  };
}
