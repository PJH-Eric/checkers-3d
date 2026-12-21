import * as T from "three";
import {
  cells,
  paths,
  cardSources,
  cardTargets,
  type Card,
} from "./shared/game";
const el = document.querySelector("#stage") as HTMLElement,
  r = new T.WebGLRenderer({ alpha: true, antialias: true }),
  canvas = r.domElement,
  s = new T.Scene(),
  cam = new T.PerspectiveCamera(32, 1, 0.1, 150);
el.append(canvas);
const light = new T.DirectionalLight(0xfff4df, 3);
light.position.set(-6, 15, 8);
s.add(light, new T.HemisphereLight(0xffffff, 0xad9388, 1.65));
const wood = document.createElement("canvas");
wood.width = wood.height = 1024;
const ctx = wood.getContext("2d");
for (let i = 0; i < 1024; i++) {
  ctx.fillStyle =
    "hsl(29 50% " + (51 + Math.sin(i * 0.05) * 3 + Math.random() * 8) + "%)";
  ctx.fillRect(0, i, 1024, 1);
}
const stone = wood.cloneNode() as HTMLCanvasElement;
let sc = stone.getContext("2d");
sc.fillStyle = "#f8f7f2";
sc.fillRect(0, 0, 1024, 1024);
for (let i = 0; i < 180; i++) {
  sc.beginPath();
  let y = Math.random() * 1600 - 650;
  for (let x = 0; x < 1024; x += 4) {
    y += Math.random() * 9 - 2;
    sc.lineTo(x, y + 24 * Math.sin(x / 85));
  }
  sc.strokeStyle = "#675e5312";
  sc.lineWidth = i % 5;
  sc.stroke();
}
let marble = new T.CanvasTexture(stone);
marble.colorSpace = T.SRGBColorSpace;
let tex = new T.CanvasTexture(wood);
tex.colorSpace = T.SRGBColorSpace;
const slab = new T.Mesh(
  new T.CylinderGeometry(10, 9.9, 0.65, 128),
  new T.MeshStandardMaterial({ map: tex }),
);
slab.position.y = -0.38;
s.add(slab);
for (let radius of [9.48, 9.61, 9.92]) {
  let m = new T.Mesh(
    new T.TorusGeometry(radius, 0.036, 6, 150),
    new T.MeshStandardMaterial({ color: 0xffdf91 }),
  );
  m.rotation.x = Math.PI / 2;
  m.position.y = -0.05;
  s.add(m);
}
function batch(geo, mat) {
  let m = new T.InstancedMesh(geo, mat, 181);
  m.frustumCulled = false;
  s.add(m);
  return m;
}
let holes = batch(
    new T.CylinderGeometry(0.397, 0.4, 0.09, 32),
    new T.MeshStandardMaterial(),
  ),
  rings = batch(
    new T.TorusGeometry(0.406, 0.035, 8, 32).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial(),
  );
import { createCamps, palettes } from "./camps";
const zones = createCamps(s);
const resting: string[] = [];
import { pref } from "./prefs";
light.castShadow = true;
Object.assign(light.shadow.camera, {
  left: -12,
  right: 12,
  top: 12,
  bottom: -12,
  near: 0.5,
  far: 40,
});
light.shadow.camera.updateProjectionMatrix();
light.shadow.mapSize.set(1024, 1024);
light.shadow.bias = -0.0005;
r.shadowMap.type = T.PCFShadowMap;
slab.receiveShadow = holes.receiveShadow = true;
// Build highlights from a studio light box, independent of external textures.
const studio = new T.CubeTexture(
  Array.from({ length: 6 }, (_, i) => {
    const face = document.createElement("canvas");
    face.width = face.height = 256;
    const c = face.getContext("2d"),
      gradient = c.createLinearGradient(0, 0, 0, 256);
    for (const [y, col] of [
      [0, "#b7cee7"],
      [0.35, "#fffaf0"],
      [0.54, "#263349"],
      [0.64, "#192439"],
      [1, "#d7b695"],
    ] as const)
      gradient.addColorStop(y, col);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = i === 2 ? "#fff" : "#fcf7ed";
    c.fillRect(34, 18, 54, 90);
    c.fillRect(99, 18, 20, 90);
    return face;
  }),
);
studio.colorSpace = T.SRGBColorSpace;
studio.needsUpdate = true;
function turned(profile: number[][]) {
  return new T.LatheGeometry(
    profile.map(([radius, y]) => new T.Vector2(radius, y)),
    48,
  );
}
function banded(planet: boolean) {
  const geo = new T.SphereGeometry(planet ? 0.393 : 0.448, 56, 40);
  const p = geo.attributes.position,
    values = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const phase = planet
      ? y * 40 + x * 12 + Math.sin(z * 14) * 0.72
      : Math.atan2(z, x) * 4 + y * 9;
    const stripe = planet
      ? 0.76 + 0.18 * Math.sin(phase) + 0.12 * Math.cos(phase * 2.4)
      : 0.56 + 0.44 * Math.pow(0.5 + 0.5 * Math.cos(phase), 2);
    values.push(stripe, stripe, stripe);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(values, 3));
  return geo;
}
const forms = [
  banded(false),
  turned([
    [0, -0.34],
    [0.31, -0.34],
    [0.392, -0.31],
    [0.435, -0.24],
    [0.44, -0.13],
    [0.402, -0.075],
    [0.4, 0.014],
    [0.454, 0.073],
    [0.452, 0.16],
    [0.401, 0.261],
    [0.31, 0.314],
    [0.21, 0.335],
    [0, 0.34],
  ]),
  banded(true),
  turned([
    [0, -0.38],
    [0.36, -0.38],
    [0.445, -0.331],
    [0.45, -0.253],
    [0.4, -0.218],
    [0.38, -0.16],
    [0.29, -0.08],
    [0.272, 0.026],
    [0.335, 0.095],
    [0.391, 0.148],
    [0.39, 0.24],
    [0.346, 0.301],
    [0.29, 0.333],
    [0, 0.333],
  ]),
];
const torus = (radius, tube, angle = -Math.PI / 2) =>
  new T.TorusGeometry(radius, tube, 10, 48).rotateX(angle);
const trims = [
  torus(0.435, 0.011),
  torus(0.395, 0.043),
  torus(0.505, 0.032, 0.22).rotateY(-0.38),
  torus(0.405, 0.029),
];
const crowns = [
  torus(0.159, 0.012),
  torus(0.19, 0.022),
  torus(0.561, 0.009, 0.22).rotateY(-0.38),
  torus(0.294, 0.025),
];
const balls = batch(
  forms[0],
  new T.MeshPhongMaterial({ envMap: studio, combine: T.MixOperation }),
);
balls.castShadow = true;
const trim = batch(
  trims[0],
  new T.MeshPhongMaterial({ shininess: 90, specular: 0xffffff }),
);
const crown = batch(
  crowns[0],
  new T.MeshPhongMaterial({ shininess: 80, specular: 0xffffff }),
);
const marks = [32, 3, 4].map((n) =>
  batch(
    new T.CircleGeometry(0.115, n, n === 4 ? Math.PI / 4 : Math.PI / 2).rotateX(
      -Math.PI / 2,
    ),
    new T.MeshBasicMaterial(),
  ),
);
const shadow = batch(
  new T.CircleGeometry(0.465, 32).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: 0x171127,
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
  }),
);
const glow = new T.Mesh(
  torus(0.475, 0.049),
  new T.MeshBasicMaterial({ color: "#fff667" }),
);
s.add(glow);
let board: number[] = [];
function layoutPiece(j: number, x: number, y: number, z: number) {
  const th = pref.theme,
    v = board[j],
    slot = slots[j];
  if (slot === undefined) return;
  function place(m, index, dy, scale = 1) {
    m.setMatrixAt(
      index,
      new T.Matrix4().makeScale(scale, scale, scale).setPosition(x, y + dy, z),
    );
    m.instanceMatrix.needsUpdate = true;
  }
  place(balls, slot, 0);
  place(trim, slot, [-0.106, -0.03, 0, -0.222][th]);
  place(crown, slot, [0.412, 0.322, 0, 0.33][th]);
  place(
    marks[v],
    markSlots[j],
    [0.452, 0.345, 0.396, 0.337][th],
    pref.assist ? 1.8 : 1,
  );
  shadow.setMatrixAt(slot, new T.Matrix4().makeTranslation(x, 0.012, z));
  shadow.instanceMatrix.needsUpdate = true;
}
let slots: number[] = [],
  markSlots: number[] = [];
let lastQuality = -1;
let lastTheme = -1,
  lastCount = 0,
  frame = 0,
  options = new Map();
import { sound } from "./prefs";
function animate(path, token) {
  let start = performance.now(),
    step = -1;
  function tick(now) {
    if (token !== frame) return;
    let progress = Math.max(0, (now - start) / 220),
      k = Math.min(path.length - 2, Math.floor(progress)),
      f = Math.min(1, progress - k),
      j = path.at(-1);
    if (step !== k) {
      if (k) sound(420 + k * 65);
      step = k;
    }
    let a = cells[path[k]],
      b = cells[path[k + 1]];
    let pos = new T.Matrix4().makeTranslation(
      a.x + (b.x - a.x) * f,
      0.4 + Math.sin(Math.PI * f) * 0.88,
      a.z + (b.z - a.z) * f,
    );
    const { x, y, z } = new T.Vector3().setFromMatrixPosition(pos);
    layoutPiece(j, x, y, z);
    draw();
    if (f < 1) requestAnimationFrame(tick);
    else sound(460 + k * 65);
  }
  requestAnimationFrame(tick);
}
let angle = 0,
  pitch = 0.96,
  zoom = 1,
  home = false,
  points = [],
  selected = -1;
export function reset(seat = 0) {
  angle = (seat * Math.PI) / 3;
  pitch = 0.96;
  zoom = 1;
  draw();
}
function draw() {
  let w = el.clientWidth,
    h = el.clientHeight;
  if (!w || !h) return;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  cam.position
    .set(
      Math.sin(angle) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(angle) * Math.cos(pitch),
    )
    .multiplyScalar((38 * Math.max(1, h / w)) / zoom);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  r.render(s, cam);
}
new ResizeObserver(() => {
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.setSize(el.clientWidth, el.clientHeight);
  draw();
}).observe(el);
export function paint(
  g,
  i = -1,
  hints = true,
  menu = false,
  cursor = -1,
  card: Card | null = null,
  target = -1,
) {
  home = menu && !pref.quiet;
  let th = pref.theme;
  const colors = palettes[th];
  zones.update(g, th);
  if (lastQuality !== pref.quality) {
    lastQuality = pref.quality;
    r.shadowMap.enabled = lastQuality === 2;

    balls.material.needsUpdate = true;
    slab.material.needsUpdate = holes.material.needsUpdate = true;
  }
  if (lastTheme !== th) {
    lastTheme = th;
    slab.material.map = th === 0 ? tex : th === 3 ? marble : null;
    light.intensity = [2.5, 2, 2.1, 3][th];
    balls.material.specular.set(th === 3 ? "#ffffff" : "#aaa297");
    balls.geometry = forms[th];
    trim.geometry = trims[th];
    crown.geometry = crowns[th];
    balls.material.vertexColors = th === 0 || th === 2;
    balls.material.reflectivity = [0.16, 0.042, 0.055, 0.32][th];
    balls.material.needsUpdate = true;
    trim.material.color.set(["#91dbdf", "#fff1cd", "#ffcf70", "#fff2ba"][th]);
    crown.material.color.set(["#b9e8de", "#fff6ee", "#ffeab8", "#ffdb83"][th]);
    marks.forEach((m) =>
      m.material.color.set(th === 3 ? "#352338" : "#ffffff"),
    );
    slab.material.color.set(["#ffffff", "#ffb6cc", "#253362", "#eeeae4"][th]);
    slab.material.needsUpdate = true;
    balls.material.shininess = [72, 25, 100, 140][th];
  }
  if (r.getPixelRatio() !== Math.min(pref.quality + 1, devicePixelRatio))
    r.setPixelRatio(Math.min(pref.quality + 1, devicePixelRatio));
  selected = i;
  turn = g.turn;
  sources = card ? new Set(cardSources(g, card)) : null;
  legal = i < 0 ? new Map() : card ? cardTargets(g, card, i) : paths(g.b, i);
  canvas.dataset.selected = String(i);
  if (home || turn < 0) cancelGesture();
  let opts = hints || card ? legal : new Map();
  options = opts;
  let moving = !g.effect && g.count > 0 && g.count !== lastCount && !pref.quiet;
  lastCount = g.count;
  frame++;
  if (moving) animate(g.last, frame);
  board = g.b;
  slots = [];
  markSlots = [];
  balls.count = 0;
  marks.forEach((m) => (m.count = 0));
  glow.visible = i >= 0;
  if (i >= 0) glow.position.set(cells[i].x, 0.046, cells[i].z);
  points = cells.map(({ x, z }, j) => {
    let v = g.b[j],
      y = v < 0 ? 0 : i === j && !pref.quiet ? 0.66 : 0.4;
    let pos = new T.Vector3(x, y, z);
    if (v >= 0) {
      slots[j] = balls.count++;
      markSlots[j] = marks[v].count++;
      balls.setColorAt(slots[j], new T.Color(colors[v]));
      layoutPiece(j, x, y, z);
    }
    resting[j] =
      target === j || cursor === j || i === j
        ? "white"
        : sources?.has(j)
          ? "#fff984"
          : g.last.includes(j)
            ? "#ffdc57"
            : zones.rim[j];
    for (let m of [holes, rings]) {
      m.setMatrixAt(
        j,
        new T.Matrix4().makeTranslation(x, m === rings ? 0.014 : -0.05, z),
      );
      m.setColorAt(
        j,
        new T.Color(
          m === holes
            ? target === j
              ? "#ff4770"
              : card && opts.has(j)
                ? "#68f6c8"
                : opts.has(j)
                  ? opts.get(j).length > 2
                    ? "#82ffaf"
                    : "#ffdc57"
                  : zones.wells[j]
            : resting[j],
        ),
      );
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
    return pos;
  });
  trim.count = crown.count = shadow.count = balls.count;
  if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
  balls.boundingSphere = null;
  draw();
}

// Screen-space targets keep the same minimum size across zoom levels.
let sources: Set<number> | null = null;
let turn = -1,
  legal = new Map();
function project(p: T.Vector3) {
  const v = p.clone().project(cam);
  return {
    x: ((v.x + 1) * canvas.clientWidth) / 2,
    y: ((1 - v.y) * canvas.clientHeight) / 2,
  };
}
function hit(e: PointerEvent) {
  const { offsetX: x, offsetY: y } = e;
  if (x < 0 || y < 0 || x > canvas.clientWidth || y > canvas.clientHeight)
    return -1;
  let best = Infinity,
    id = -1;
  const ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      (2 * x) / canvas.clientWidth - 1,
      1 - (2 * y) / canvas.clientHeight,
    ),
    cam,
  );
  const direct = ray.intersectObjects([balls, holes], false)[0];
  const exact =
    direct?.object === balls
      ? slots.indexOf(direct.instanceId)
      : direct?.instanceId;
  points.forEach((p, j) => {
    if ((sources ? !sources.has(j) : board[j] !== turn) && !legal.has(j))
      return;
    const center = project(p);
    let d = Math.hypot(center.x - x, center.y - y);
    if (j === selected) {
      const base = project(new T.Vector3(p.x, 0.4, p.z));
      d = Math.min(d, Math.hypot(base.x - x, base.y - y));
    }
    if (j === exact) d *= 0.78;
    else if (d > 22) return;
    // Only fall back to a nearby destination when the tap missed a surface.
    if (legal.has(j) && exact !== undefined && exact !== j && d > 9) return;
    if (d < best) {
      best = d;
      id = j;
    }
  });
  return id;
}
const lens = document.createElement("canvas");
lens.width = lens.height = 296;
lens.style.cssText =
  "position:fixed;width:148px;height:148px;z-index:1000;pointer-events:none;border-radius:50%;border:3px solid white;box-shadow:0 5px 24px #17172c66;background:#31253a";
lens.hidden = true;
document.body.append(lens);
const glass = lens.getContext("2d");
function inspect(e: PointerEvent) {
  const id = hit(e),
    anchor = id >= 0 ? points[id] : new T.Vector3(),
    pixels =
      canvas.clientHeight /
      (2 *
        Math.tan((cam.fov * Math.PI) / 360) *
        -anchor.clone().applyMatrix4(cam.matrixWorldInverse).z),
    size = Math.max(62, pixels * 2.7);
  lens.hidden = false;
  lens.style.left =
    T.MathUtils.clamp(e.clientX - 74, 4, innerWidth - 152) + "px";
  lens.style.top =
    (e.clientY > 185
      ? e.clientY - 180
      : Math.min(innerHeight - 152, e.clientY + 38)) + "px";
  // Re-render the lens at native resolution instead of stretching the board pixels.
  const side = Math.min(canvas.height, canvas.width, lens.width);
  const viewport = r.getViewport(new T.Vector4());
  cam.setViewOffset(
    canvas.clientWidth,
    canvas.clientHeight,
    e.offsetX - size / 2,
    e.offsetY - size / 2,
    size,
    size,
  );
  r.setViewport(0, 0, side / r.getPixelRatio(), side / r.getPixelRatio());
  r.render(s, cam);
  glass.clearRect(0, 0, 296, 296);
  glass.drawImage(canvas, 0, canvas.height - side, side, side, 0, 0, 296, 296);
  r.setViewport(viewport);
  cam.clearViewOffset();
  draw();
  const c = id >= 0 ? project(points[id]) : { x: e.offsetX, y: e.offsetY };
  glass.beginPath();
  glass.arc(
    148 + ((c.x - e.offsetX) * 296) / size,
    148 + ((c.y - e.offsetY) * 296) / size,
    id < 0 ? 35 : Math.min(63, (pixels * 0.49 * 296) / size),
    0,
    Math.PI * 2,
  );
  glass.strokeStyle = "#17152e";
  glass.lineWidth = 9;
  glass.stroke();
  glass.strokeStyle = id < 0 ? "#fff" : "#fff765";
  glass.lineWidth = 5;
  glass.stroke();
}
let origin: PointerEvent,
  prev: PointerEvent,
  dragging = false,
  multi = false,
  pinch = 0,
  hold: number;
const touches = new Map<number, PointerEvent>();
function cancelGesture() {
  window.clearTimeout(hold);
  lens.hidden = true;
  touches.clear();
  prev = origin = null;
  multi = dragging = false;
  pinch = 0;
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, e);
  if (touches.size > 1) {
    multi = true;
    window.clearTimeout(hold);
    lens.hidden = true;
    return;
  }
  origin = prev = e;
  if (!home && turn >= 0)
    hold = window.setTimeout(() => {
      if (prev && !dragging && !multi) inspect(prev);
    }, 310);
};
canvas.onpointermove = (e) => {
  if (!touches.has(e.pointerId)) {
    if (!origin && selected >= 0 && options.size) {
      const path = options.get(hit(e)) || [];
      cells.forEach((_, j) =>
        rings.setColorAt(
          j,
          new T.Color(path.includes(j) ? "#fff458" : resting[j]),
        ),
      );
      rings.instanceColor.needsUpdate = true;
      draw();
    }
    return;
  }
  touches.set(e.pointerId, e);
  if (multi) {
    if (touches.size === 2) {
      const [a, b] = [...touches.values()],
        d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch) scale(d / pinch);
      pinch = d;
    }
    return;
  }
  if (!lens.hidden) {
    inspect(e);
    return;
  }
  if (
    Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) >
    (e.pointerType === "touch" ? 11 : 6)
  )
    dragging = true;
  if (dragging) {
    window.clearTimeout(hold);
    angle -= (e.clientX - prev.clientX) * 0.007;
    pitch = T.MathUtils.clamp(
      pitch + (e.clientY - prev.clientY) * 0.006,
      0.524,
      1.48,
    );
    draw();
  }
  prev = e;
};
function scale(k) {
  zoom = T.MathUtils.clamp(zoom * k, 0.7, 2.6);
  draw();
}
canvas.onwheel = (e) => scale(Math.exp(-e.deltaY * 0.001));
canvas.onpointercancel = cancelGesture;
canvas.onlostpointercapture = (e) => {
  if (touches.has(e.pointerId)) cancelGesture();
};
window.addEventListener("blur", cancelGesture);
export function input(fn) {
  canvas.onpointerup = (e) => {
    if (!touches.delete(e.pointerId) || touches.size) return;
    const tap = !multi && !dragging && origin;
    const target = tap ? hit(lens.hidden ? origin : e) : -1;
    cancelGesture();
    if (tap) fn(target);
  };
}
setInterval(() => {
  if (home && !origin) {
    angle += 0.002;
    draw();
  }
}, 50);
