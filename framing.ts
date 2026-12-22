export function fitPitch(width: number, height: number) {
  return Math.asin(Math.min(0.945, Math.max(0.72, height / width - 0.065)));
}
// Keep every badge and raised pawn inside the frame, cropping only the decorative rim.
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
  const radius = 12.65;
  const bevel = 1.8;
  const top = (d: number) =>
    Math.max(
      (radius * sin) / (d + radius * cos),
      (radius * sin + 1.55 * cos) / (d + radius * cos - 1.55 * sin),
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
  const fit = Math.max(horizontal + 1.5 * sin, high);
  return {
    distance: fit / zoom,
    offsetY: (focal * (bottom(fit) - top(fit))) / 2,
  };
}
