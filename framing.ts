// Project the rim and the tallest back-row piece, leaving room for the bevel.
export function boardFrame(
  width: number,
  height: number,
  pitch: number,
  zoom = 1,
) {
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  const focal = height / (2 * Math.tan((16 * Math.PI) / 180));
  const margin = Math.max(4, Math.min(width, height) * 0.012);
  const top = (d: number) =>
    Math.max(
      (10 * sin) / (d + 10 * cos),
      (9 * sin + 1.6 * cos) / (d + 9 * cos - 1.6 * sin),
    );
  const bottom = (d: number) =>
    (10 * sin + 0.71 * cos) / (d - 10 * cos + 0.71 * sin);
  const limit = (height - 2 * margin) / focal;
  let low = 11,
    high = 40;
  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2;
    if (top(mid) + bottom(mid) > limit) low = mid;
    else high = mid;
  }
  const horizontal = Math.hypot(10 * cos, (10 * focal) / (width / 2 - margin));
  const fit = Math.max(horizontal, high);
  return {
    distance: fit / zoom,
    offsetY: (focal * (bottom(fit) - top(fit))) / 2,
  };
}
