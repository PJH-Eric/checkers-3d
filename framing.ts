// Fixed 2.5D view: a parallel projection, so every space has the same size on screen.
// Extents are in view units (one unit is one grid interval), relative to the board center.
export function boardFrame(width: number, height: number, playing = true) {
  const margin = playing ? 2 : 6;
  // Only the lobby reserves room for the seated players.
  const halfWidth = playing ? 8.34 : 11.1;
  const widest = (width / 2 - margin) / halfWidth;
  // A tall phone has height to spare, so look down a little more to spread the rows.
  const sin = playing
    ? Math.min(0.927, Math.max(0.866, (height - 2 * margin) / (19.3 * widest)))
    : 0.866;
  const pitch = Math.asin(sin),
    cos = Math.cos(pitch);
  const top = 9.5 * sin;
  const bottom = playing ? 9.5 * sin + 0.49 * cos : 12.5 * sin + 1.8 * cos;
  return {
    pitch,
    scale: Math.min(widest, (height - 2 * margin) / (top + bottom)),
    centerY: (top - bottom) / 2,
    halfWidth,
    halfHeight: (top + bottom) / 2,
  };
}
