import * as T from "three";
import { cells, paths } from "./shared/game";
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
  balls = batch(
    new T.SphereGeometry(0.437, 32, 20),
    new T.MeshPhongMaterial({ shininess: 62, specular: 0xffffff }),
  ),
  rings = batch(
    new T.TorusGeometry(0.406, 0.035, 8, 32).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial(),
  );
export const colors = ["#008486", "#df4232", "#7244c9"];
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
slab.receiveShadow = holes.receiveShadow = balls.castShadow = true;
const studio = new T.CubeTexture([stone, stone, wood, stone, wood, stone]);
studio.colorSpace = T.SRGBColorSpace;
studio.needsUpdate = true;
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
    balls.setMatrixAt(j, pos);
    halos.setMatrixAt(
      j,
      pref.theme === 2 ? pos : new T.Matrix4().makeTranslation(0, -300, 0),
    );
    halos.instanceMatrix.needsUpdate = true;
    balls.instanceMatrix.needsUpdate = true;
    draw();
    if (f < 1) requestAnimationFrame(tick);
    else sound(460 + k * 65);
  }
  requestAnimationFrame(tick);
}
const marks = [3, 4, 32]
  .reverse()
  .map((n, i) =>
    batch(
      new T.CircleGeometry(0.105, [32, 3, 4][i]).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial(),
    ),
  );
const halos = batch(
  new T.TorusGeometry(0.52, 0.025, 6, 32).rotateX(-1.22),
  new T.MeshBasicMaterial({ color: 0xffebac }),
);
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
export function paint(g, i = -1, hints = true, menu = false, cursor = -1) {
  home = menu && !pref.quiet;
  let th = pref.theme;
  if (lastQuality !== pref.quality) {
    lastQuality = pref.quality;
    r.shadowMap.enabled = lastQuality === 2;
    balls.material.envMap = lastQuality === 2 ? studio : null;
    balls.material.combine = T.MixOperation;
    balls.material.needsUpdate = true;
    slab.material.needsUpdate = holes.material.needsUpdate = true;
  }
  if (lastTheme !== th) {
    lastTheme = th;
    slab.material.map = th === 0 ? tex : th === 3 ? marble : null;
    light.intensity = [2.5, 2, 2.1, 3][th];
    balls.material.specular.set(th === 3 ? "#ffffff" : "#aaa297");
    balls.material.reflectivity = th === 3 ? 0.38 : 0.16;
    slab.material.color.set(["#ffffff", "#ffb6cc", "#253362", "#eeeae4"][th]);
    slab.material.needsUpdate = true;
    balls.material.shininess = [72, 25, 100, 140][th];
    colors.splice(
      0,
      3,
      ...[
        ["#008486", "#df4232", "#7244c9"],
        ["#00aac9", "#f22b83", "#843be2"],
        ["#28cce9", "#ff538e", "#ffbd29"],
        ["#b47913", "#68869c", "#b34821"],
      ][th],
    );
  }
  if (r.getPixelRatio() !== Math.min(pref.quality + 1, devicePixelRatio))
    r.setPixelRatio(Math.min(pref.quality + 1, devicePixelRatio));
  selected = i;
  let opts = i >= 0 && hints ? paths(g.b, i) : new Map();
  options = opts;
  let moving = g.count > 0 && g.count !== lastCount && !pref.quiet;
  lastCount = g.count;
  frame++;
  if (moving) animate(g.last, frame);
  points = cells.map(({ x, z, camp }, j) => {
    let v = g.b[j],
      y = v < 0 ? 0 : i === j && !pref.quiet ? 0.92 : 0.4;
    let pos = new T.Vector3(x, y, z);
    halos.setMatrixAt(
      j,
      new T.Matrix4().makeTranslation(x, th === 2 && v >= 0 ? y : -300, z),
    );
    halos.instanceMatrix.needsUpdate = true;
    marks.forEach((m, k) => {
      let scale = pref.assist ? 2.2 : 1;
      m.setMatrixAt(
        j,
        new T.Matrix4()
          .makeScale(scale, scale, scale)
          .setPosition(x, v === k ? y + (th === 1 ? 0.35 : 0.44) : -300, z),
      );
      m.instanceMatrix.needsUpdate = true;
    });
    for (let m of [holes, balls, rings]) {
      m.setMatrixAt(
        j,
        new T.Matrix4()
          .makeScale(1, m === balls && th === 1 ? 0.78 : 1, 1)
          .setPosition(
            x,
            m === balls ? (v < 0 ? -300 : y) : m === rings ? 0.014 : -0.05,
            z,
          ),
      );
      m.setColorAt(
        j,
        new T.Color(
          m === balls
            ? colors[v] || 0
            : m === holes
              ? opts.has(j)
                ? opts.get(j).length > 2
                  ? "#82ffaf"
                  : "#ffdc57"
                : ["#593623", "#c26791", "#0a1136", "#777371"][th]
              : cursor === j || i === j
                ? "white"
                : g.last.includes(j)
                  ? "#ffdc57"
                  : ["#efba80", "#fff0fc", "#668cf2", "#d2b788"][th],
        ),
      );
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
    return pos;
  });
  draw();
}
let drag,
  dist = 0,
  touches = new Map(),
  pinch = 0;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, e);
  drag = e;
  dist = 0;
  pinch = 0;
};
canvas.onpointermove = (e) => {
  if (!drag) {
    if (selected >= 0 && options.size) {
      let p = options.get(hit(e)) || [];
      cells.forEach((_, j) =>
        rings.setColorAt(j, new T.Color(p.includes(j) ? "#fff458" : "#e6b977")),
      );
      rings.instanceColor.needsUpdate = true;
      draw();
    }
    return;
  }
  touches.set(e.pointerId, e);
  let dx = e.clientX - drag.clientX,
    dy = e.clientY - drag.clientY;
  dist += Math.abs(dx) + Math.abs(dy);
  if (touches.size === 2) {
    let [a, b] = [...touches.values()],
      d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (pinch) scale(d / pinch);
    pinch = d;
    dist = 50;
  } else if (dist > 6) {
    angle -= dx * 0.007;
    pitch = T.MathUtils.clamp(pitch + dy * 0.006, 0.524, 1.48);
    draw();
  }
  drag = e;
};
function scale(k) {
  zoom = T.MathUtils.clamp(zoom * k, 0.7, 2.6);
  draw();
}
canvas.onwheel = (e) => scale(Math.exp(-e.deltaY * 0.001));
canvas.onpointercancel = () => {
  drag = null;
  touches.clear();
};
function hit(e) {
  let ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      (e.offsetX / canvas.clientWidth) * 2 - 1,
      1 - (e.offsetY / canvas.clientHeight) * 2,
    ),
    cam,
  );
  let hits = ray.intersectObjects([balls, holes], false);
  if (hits.length && hits[0].point.y > -0.15) return hits[0].instanceId;
  let best = 22,
    id = -1;
  points.forEach((p, i) => {
    let a = p.clone().project(cam),
      d = Math.hypot(
        ((1 + a.x) * canvas.clientWidth) / 2 - e.offsetX,
        ((1 - a.y) * canvas.clientHeight) / 2 - e.offsetY,
      );
    if (d < best) {
      best = d;
      id = i;
    }
  });
  return id;
}
export function input(fn) {
  canvas.onpointerup = (e) => {
    touches.delete(e.pointerId);
    if (drag && dist < 7) {
      fn(hit(e));
    }
    drag = null;
  };
}
setInterval(() => {
  if (home && !drag) {
    angle += 0.002;
    draw();
  }
}, 50);
