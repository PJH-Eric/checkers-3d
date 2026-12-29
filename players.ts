import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { palettes } from "./camps";
import type { Game } from "./shared/game";

// Local +Z faces the board. Bake the small details into one draw call per player.
function sculpt(id: number) {
  const parts: T.BufferGeometry[] = [];
  const skin = ["#ffcfaa", "#d58c61", "#ffe0bd"][id];
  const hair = ["#302239", "#462325", "#804127"][id];
  const cloth = "#ffffff",
    ink = "#261b31",
    cream = "#fff2cc",
    gold = "#ffbe47";
  const tint: number[] = [];
  let vertices = 0;
  function piece(
    geo: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    rx = 0,
    rz = 0,
  ) {
    geo.rotateX(rx).rotateZ(rz).translate(x, y, z);
    const count = geo.attributes.position.count;
    const rgb = new T.Color(color);
    const colors = new T.BufferAttribute(new Float32Array(count * 3), 3);
    for (let i = 0; i < count; i++) {
      colors.setXYZ(i, rgb.r, rgb.g, rgb.b);
      if (color === cloth) tint.push(vertices + i);
    }
    vertices += count;
    geo.setAttribute("color", colors);
    parts.push(geo);
  }
  function oval(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
  ) {
    piece(
      new T.SphereGeometry(1, 16, 12).scale(w, h, d),
      color,
      x,
      y,
      z,
      rx,
      rz,
    );
  }
  function bar(
    color: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    piece(new T.CylinderGeometry(r, r, h, 32), color, x, y, z);
  }
  // Upholstered stool and feet tucked beneath bent knees.
  bar("#633735", 0, -1.69, 0, 0.78, 0.17);
  bar(gold, 0, -1.58, 0, 0.75, 0.065);
  oval(cloth, 0, -1.47, 0, 0.79, 0.19, 0.79);
  oval(cloth, 0, -0.79, 0, 0.49, 0.65, 0.4, -0.1);
  oval(cream, 0, -0.37, 0.09, 0.5, 0.13, 0.42);
  for (const side of [-1, 1]) {
    const x = side * 0.27;
    oval("#344059", x, -1.17, 0.34, 0.225, 0.23, 0.47);
    oval("#344059", x, -1.39, 0.65, 0.19, 0.34, 0.18);
    oval(cream, x, -1.68, 0.76, 0.21, 0.145, 0.29);
    oval(cloth, x, -1.64, 0.8, 0.215, 0.12, 0.265);
    oval(
      cloth,
      side * 0.48,
      -0.68,
      0.23,
      0.205,
      0.385,
      0.2,
      -0.68,
      side * 0.15,
    );
    oval(cream, side * 0.51, -0.9, 0.49, 0.187, 0.135, 0.16);
    oval(skin, side * 0.5, -0.94, 0.63, 0.176, 0.16, 0.185);
    oval(skin, side * 0.69, 0.32, 0.05, 0.15, 0.2, 0.14);
  }
  oval(hair, 0, 0.41, -0.09, 0.81, 0.79, 0.746);
  oval(skin, 0, 0.31, 0.103, 0.735, 0.68, 0.709);
  for (const side of [-1, 1]) {
    oval(ink, side * 0.27, 0.36, 0.76, 0.067, 0.101, 0.042);
    oval("#fffef8", side * 0.27 - 0.016, 0.395, 0.797, 0.022, 0.024, 0.014);
    oval("#f38e80", side * 0.434, 0.207, 0.657, 0.109, 0.048, 0.032);
    oval(hair, side * 0.6, 0.687, 0.4, 0.16, 0.33, 0.19, 0, side * 0.39);
  }
  piece(
    new T.TorusGeometry(0.096, 0.019, 6, 14, Math.PI).rotateZ(Math.PI),
    ink,
    0,
    0.181,
    0.804,
  );
  for (let i = -2; i <= 2; i++)
    oval(
      hair,
      i * 0.222,
      0.88 + 0.027 * i,
      0.507 - 0.04 * i * i,
      0.212,
      0.247,
      0.18,
      0,
      -0.38,
    );
  if (id === 0) {
    oval(cloth, 0, 0.965, -0.075, 0.829, 0.47, 0.783);
    oval(cloth, 0, 0.955, 0.595, 0.694, 0.08, 0.48);
    oval(gold, 0, 1.436, -0.08, 0.105, 0.068, 0.105);
    oval(cream, 0, 1.164, 0.655, 0.146, 0.14, 0.04);
  } else if (id === 1) {
    for (let i = -2; i <= 2; i++)
      oval(hair, i * 0.298, 1.09 - 0.063 * i * i, -0.035, 0.317, 0.326, 0.46);
    piece(
      new T.TorusGeometry(0.747, 0.073, 8, 32),
      cloth,
      0,
      0.81,
      -0.089,
      Math.PI / 2,
    );
  } else {
    for (const side of [-1, 1]) {
      oval(cloth, side * 0.58, 0.909, -0.18, 0.264, 0.246, 0.24);
      oval(hair, side * 0.701, 1.06, -0.247, 0.341, 0.362, 0.358);
    }
  }
  const geometry = mergeGeometries(parts);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 }),
  );
  let last = "";
  return {
    mesh,
    paint(color: string) {
      if (last === color) return;
      last = color;
      const rgb = new T.Color(color);
      for (const i of tint)
        geometry.attributes.color.setXYZ(i, rgb.r, rgb.g, rgb.b);
      geometry.attributes.color.needsUpdate = true;
    },
  };
}
export function createPlayers(scene: T.Scene) {
  const players = [0, 1, 2].map(sculpt);
  players.forEach((p) => scene.add(p.mesh));
  let seated = 0;
  function update(g: Game, theme: number) {
    seated = g.seats.length;
    players.forEach(({ mesh, paint }, id) => {
      if (id >= seated) return;
      const angle = (g.seats[id] * Math.PI) / 3;
      mesh.position.set(11.58 * Math.sin(angle), 0, 11.58 * Math.cos(angle));
      mesh.rotation.y = angle + Math.PI;
      paint(palettes[theme][id]);
    });
  }
  // Show a player only when the whole figure fits, never cut off at the edge.
  function fit(cam: T.Camera) {
    players.forEach(({ mesh }, id) => {
      mesh.visible =
        id < seated &&
        [-1.8, 1.5].every((y) =>
          [-1, 1].every((side) => {
            const p = mesh.position
              .clone()
              .setY(y)
              .applyMatrix4(cam.matrixWorldInverse);
            p.x += side;
            p.applyMatrix4(cam.projectionMatrix);
            return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
          }),
        );
    });
  }
  return { update, fit };
}
