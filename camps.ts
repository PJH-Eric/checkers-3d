import * as T from "three";
import { cells, goal, near, type Game } from "./shared/game";
export const palettes = [
  ["#008486", "#df4232", "#7244c9"],
  ["#00aac9", "#f22b83", "#843be2"],
  ["#28cce9", "#ff538e", "#ffbd29"],
  ["#d88908", "#6485a8", "#ac4125"],
];
export function createCamps(scene: T.Scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const ink = canvas.getContext("2d");
  const decal = new T.CanvasTexture(canvas);
  decal.colorSpace = T.SRGBColorSpace;
  const camps = new T.Mesh(
    new T.PlaneGeometry(20, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: decal,
      transparent: true,
      depthWrite: false,
    }),
  );
  camps.position.y = -0.032;
  scene.add(camps);
  let layoutKey = "";
  const rim: string[] = [],
    wells: string[] = [];
  function line(width, col) {
    ink.strokeStyle = col;
    ink.lineWidth = width;
    ink.stroke();
  }
  function update(g: Game, th: number) {
    const key = th + ":" + g.seats.join();
    if (key === layoutKey) return;
    layoutKey = key;
    const colors = palettes[th];
    ink.setTransform(102.4, 0, 0, 102.4, 1024, 1024);
    ink.clearRect(-10, -10, 20, 20);
    const neutral = ["#593623", "#c26791", "#0a1136", "#777371"][th];
    const edge = ["#efba80", "#fff0fc", "#668cf2", "#d2b788"][th];
    cells.forEach((_, j) => {
      rim[j] = edge;
      wells[j] = neutral;
    });
    for (let c = 0; c < 6; c++) {
      const start = g.seats.indexOf(c),
        finish = g.seats.findIndex((_, k) => goal(g, k) === c);
      if (start < 0 && finish < 0) continue;
      const color = colors[start >= 0 ? start : finish];
      const tint = new T.Color(color);
      const dark =
        "#" +
        tint
          .clone()
          .multiplyScalar(th === 2 ? 0.12 : 0.24)
          .getHexString();
      const pale =
        "#" + tint.clone().lerp(new T.Color("white"), 0.55).getHexString();
      cells.forEach(({ camp }, j) => {
        if (camp === c) {
          rim[j] = pale;
          wells[j] = dark;
        }
      });
      ink.save();
      ink.rotate((-c * Math.PI) / 3);
      ink.lineJoin = "round";
      ink.beginPath();
      ink.moveTo(-2, 3 * Math.sqrt(3));
      ink.lineTo(2, 3 * Math.sqrt(3));
      ink.lineTo(0, 5 * Math.sqrt(3));
      ink.closePath();
      line(1.105, "#231c2b");
      line(1.028, "#fff8dc");
      ink.fillStyle = color;
      ink.fill();
      line(0.92, color);
      // Badges beside the tip remain visible even with a full camp.
      function badge(x, seat, flag) {
        ink.save();
        ink.translate(x, 7.75);
        ink.scale(0.8, 0.8);
        ink.beginPath();
        ink.arc(0, 0, 0.634, 0, Math.PI * 2);
        ink.fillStyle = colors[seat];
        ink.fill();
        line(0.126, "#241a2d");
        line(0.058, "#fff9de");
        ink.rotate((c * Math.PI) / 3);
        ink.scale(1.18, 1.18);
        ink.fillStyle = "#fff";
        ink.beginPath();
        if (flag) {
          ink.rect(-0.23, -0.31, 0.075, 0.66);
          ink.moveTo(-0.17, -0.31);
          ink.lineTo(0.35, -0.13);
          ink.lineTo(-0.17, 0.09);
          ink.closePath();
        } else if (seat === 0) ink.arc(0, 0, 0.24, 0, Math.PI * 2);
        else if (seat === 1) {
          ink.moveTo(0, -0.31);
          ink.lineTo(0.3, 0.23);
          ink.lineTo(-0.3, 0.23);
          ink.closePath();
        } else ink.rect(-0.225, -0.225, 0.45, 0.45);
        line(0.05, "#332537");
        ink.fill();
        ink.restore();
      }
      if (start >= 0) badge(-2.04, start, false);
      if (finish >= 0) badge(2.04, finish, true);
      ink.restore();
    }
    // Follow the gaps between staggered rows without crossing the wells.
    ink.save();
    ink.lineCap = "round";
    ink.beginPath();
    cells.forEach(({ camp, x, z }, i) => {
      if (camp !== -1) return;
      near[i].forEach((neighbor, direction) => {
        if (cells[neighbor]?.camp === -1) return;
        const angle = (direction * Math.PI) / 3;
        const dx = Math.cos(angle) / 2;
        const dz = Math.sin(angle) / 2;
        ink.moveTo(x + dx - dz / Math.sqrt(3), z + dz + dx / Math.sqrt(3));
        ink.lineTo(x + dx + dz / Math.sqrt(3), z + dz - dx / Math.sqrt(3));
      });
    });
    line(0.116, "#352439");
    line(0.062, "#fff2b9");
    ink.restore();
    decal.needsUpdate = true;
  }
  return { update, wells, rim };
}
