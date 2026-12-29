import { createPlayers } from "./players";
import { hopPose, moveTiming } from "./hops";
import { boardFrame } from "./framing";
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
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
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
// Round each tip around its outermost well.
const outline = new T.Shape();
const step = Math.PI / 3;
for (let i = 0; i < 6; i++) {
  const a = Math.PI / 2 + i * step;
  const inner = 5 + 0.72 / Math.cos(step / 2);
  const x = inner * Math.cos(a + step / 2);
  const y = inner * Math.sin(a + step / 2);
  outline.absarc(
    5 * Math.sqrt(3) * Math.cos(a),
    5 * Math.sqrt(3) * Math.sin(a),
    0.72,
    a - step,
    a + step,
    false,
  );
  outline.lineTo(x, y);
}
outline.closePath();
const surface = new T.ExtrudeGeometry(outline, {
  depth: 0.32,
  bevelThickness: 0.055,
  bevelSize: 0.055,
  bevelSegments: 3,
});
const uv = surface.attributes.uv;
for (let i = 0; i < uv.count; i++)
  uv.setXY(i, uv.getX(i) / 20 + 0.5, uv.getY(i) / 20 + 0.5);
const slab = new T.Mesh(
  surface.rotateX(-Math.PI / 2),
  new T.MeshStandardMaterial({ map: tex }),
);
slab.position.y = -0.43;
s.add(slab);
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
const updatePlayers = createPlayers(s);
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
import { forms, finish, headHeight } from "./sculpts";
const ring = (radius: number, tube: number) =>
  new T.TorusGeometry(radius, tube, 10, 64).rotateX(-Math.PI / 2);
const balls = batch(forms[0], finish);
balls.castShadow = true;
const trim = batch(
  ring(0.28, 0.014),
  new T.MeshPhongMaterial({ shininess: 90, specular: 0xffffff }),
);
const orbit = ring(0.349, 0.022).rotateX(-0.44).rotateZ(-0.43),
  collar = ring(0.23, 0.013);
const crown = batch(
  collar,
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
  new T.CircleGeometry(0.373, 32).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    color: 0x171127,
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
  }),
);
const glow = new T.Mesh(
  ring(0.475, 0.049),
  new T.MeshBasicMaterial({ color: "#fff667" }),
);
s.add(glow);
let board: number[] = [];
// Shorter pawns leave the row behind them visible and easy to tap.
const squash = 0.68,
  rest = 0.4 * squash,
  head = headHeight * squash;
function layoutPiece(
  j: number,
  x: number,
  y: number,
  z: number,
  tilt?: T.Matrix4,
) {
  const th = pref.theme,
    v = board[j],
    slot = slots[j];
  if (slot === undefined) return;
  function place(m, index, dy, scale = 1) {
    const pose = new T.Matrix4()
      .makeScale(scale, scale * squash, scale)
      .setPosition(0, dy * squash, 0);
    if (tilt) pose.premultiply(tilt);
    pose.elements[12] += x;
    pose.elements[13] += y;
    pose.elements[14] += z;
    m.setMatrixAt(index, pose);
    m.instanceMatrix.needsUpdate = true;
  }
  place(balls, slot, 0);
  place(trim, slot, -0.06);
  place(crown, slot, th === 2 ? headHeight : 0.39);
  place(marks[v], markSlots[j], headHeight + 0.25, 1.28);
  const size = 1 / (1 + 0.45 * Math.max(0, y - rest));
  shadow.setMatrixAt(
    slot,
    new T.Matrix4().makeScale(size, 1, size).setPosition(x, 0.012, z),
  );
  shadow.instanceMatrix.needsUpdate = true;
}
let slots: number[] = [],
  markSlots: number[] = [];
let lastQuality = -1;
let lastTheme = -1,
  lastCount = 0,
  running: ReturnType<typeof animate> | null = null,
  options = new Map();
import { sound } from "./prefs";
const landingRing = new T.Mesh(
  new T.RingGeometry(0.42, 0.48, 56).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
);
landingRing.visible = false;
const trail = new T.InstancedMesh(
  new T.SphereGeometry(1, 8, 6),
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.83,
    depthWrite: false,
  }),
  8,
);
trail.frustumCulled = false;
trail.visible = false;
s.add(landingRing, trail);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
export function motionEnabled() {
  return !pref.quiet && !reducedMotion.matches;
}
function animate(path: number[], raised: boolean) {
  const start = performance.now(),
    timing = moveTiming(path),
    j = path.at(-1);
  let sounded = -1;
  const pose = (now: number) => {
    const ms = Math.max(0, now - start);
    const { k, progress, lift, lean, landed, ripple, done } = hopPose(
      ms,
      timing,
    );
    const a = cells[path[k]],
      b = cells[path[k + 1]];
    const axis = new T.Vector3(b.z - a.z, 0, a.x - b.x).normalize();
    const initial = raised ? 0.26 * Math.max(0, 1 - ms / 100) : 0;
    layoutPiece(
      j,
      a.x + (b.x - a.x) * progress,
      rest + lift + initial,
      a.z + (b.z - a.z) * progress,
      new T.Matrix4().makeRotationAxis(axis, lean),
    );
    const lightColor = ["#ffe19b", "#fff2fa", "#9cffff", "#ffdc83"][pref.theme];
    trail.visible =
      timing.jumping && pref.quality > 0 && ms < timing.landing + 100;
    if (trail.visible) {
      trail.material.color.set(lightColor);
      const dot = new T.Matrix4();
      trail.count = 0;
      for (let n = 1; n <= 8; n++) {
        const time = ms - n * 13;
        if (time < 0) break;
        const last = hopPose(time, timing);
        if (last.lift < 0.14) continue;
        const from = cells[path[last.k]],
          to = cells[path[last.k + 1]];
        const radius = 0.09 * (1 - n / 10);
        dot
          .makeScale(radius, radius, radius)
          .setPosition(
            from.x + (to.x - from.x) * last.progress,
            last.lift + 0.08,
            from.z + (to.z - from.z) * last.progress,
          );
        trail.setMatrixAt(trail.count++, dot);
      }
      trail.instanceMatrix.needsUpdate = true;
    }
    landingRing.visible = landed >= 0 && ripple < 1;
    if (landingRing.visible) {
      const hit = cells[path[landed + 1]];
      landingRing.position.set(hit.x, 0.048, hit.z);
      landingRing.scale.setScalar(1 + 0.86 * ripple * (2 - ripple));
      landingRing.material.color.set(lightColor);
      landingRing.material.opacity = 0.95 * (1 - ripple) ** 2;
    }
    if (landed > sounded) {
      sounded = landed;
      sound(392 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, landed)] / 12));
    }
    if (done) running = null;
  };
  function tick(now: number) {
    if (running !== pose) return;
    pose(now);
    draw();
    if (running) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return pose;
}
let angle = 0,
  zoom = 1,
  panX = 0,
  panY = 0,
  scale = 1,
  home = false,
  points = [],
  selected = -1;
export function reset(seat = 0) {
  angle = (seat * Math.PI) / 3;
  zoom = 1;
  draw();
}
function draw() {
  const w = el.clientWidth,
    h = el.clientHeight;
  if (!w || !h) return;
  const frame = boardFrame(w, h, document.body.dataset.screen === "play");
  scale = frame.scale * zoom;
  const halfW = w / 2 / scale,
    halfH = h / 2 / scale;
  // Panning stops at the board edge, and has no effect until zoomed in.
  const limitX = Math.max(0, frame.halfWidth - halfW),
    limitY = Math.max(0, frame.halfHeight - halfH);
  panX = T.MathUtils.clamp(panX, -limitX, limitX);
  panY = T.MathUtils.clamp(panY, -limitY, limitY);
  const y = frame.centerY + panY;
  cam.left = panX - halfW;
  cam.right = panX + halfW;
  cam.top = y + halfH;
  cam.bottom = y - halfH;
  cam.updateProjectionMatrix();
  cam.position
    .set(
      Math.sin(angle) * Math.cos(frame.pitch),
      Math.sin(frame.pitch),
      Math.cos(angle) * Math.cos(frame.pitch),
    )
    .multiplyScalar(40);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  updatePlayers.fit(cam);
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
  mine = false,
) {
  home = menu;
  let th = pref.theme;
  const colors = palettes[th];
  zones.update(g, th);
  updatePlayers.update(g, th);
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
    balls.geometry = forms[th];
    trim.visible = crown.visible = th !== 0;
    crown.geometry = th === 2 ? orbit : collar;
    trim.material.color.set(["#e49d42", "#fff1cd", "#ffcf70", "#fff2ba"][th]);
    crown.material.color.set(["#ffdb8b", "#fff3ad", "#ffeab8", "#ffdb83"][th]);
    marks.forEach((m) =>
      m.material.color.set(th === 3 || th === 1 ? "#352338" : "#ffffff"),
    );
    slab.material.color.set(["#ffffff", "#ffb6cc", "#253362", "#eeeae4"][th]);
    slab.material.needsUpdate = true;
    finish.uniforms.theme.value = th;
  }
  if (r.getPixelRatio() !== Math.min(pref.quality + 1, devicePixelRatio))
    r.setPixelRatio(Math.min(pref.quality + 1, devicePixelRatio));
  marks.forEach((m) => (m.visible = pref.assist));
  const raised = selected >= 0 && selected === g.last[0];
  selected = i;
  turn = g.turn;
  sources = card ? new Set(cardSources(g, card)) : null;
  legal = i < 0 ? new Map() : card ? cardTargets(g, card, i) : paths(g.b, i);
  canvas.dataset.selected = String(i);
  if (home || turn < 0) cancelGesture();
  let opts = hints || card ? legal : new Map();
  options = opts;
  if (menu || g.effect || !motionEnabled() || g.count !== lastCount) {
    landingRing.visible = trail.visible = false;
    running =
      !menu &&
      !g.effect &&
      motionEnabled() &&
      g.count === lastCount + 1 &&
      g.last.length > 1
        ? animate(g.last, raised)
        : null;
  }
  lastCount = g.count;
  board = g.b;
  slots = [];
  markSlots = [];
  balls.count = 0;
  marks.forEach((m) => (m.count = 0));
  glow.visible = i >= 0;
  if (i >= 0) glow.position.set(cells[i].x, 0.046, cells[i].z);
  // Before a piece is picked, ring the ones that have somewhere to go.
  const movable = (j: number) =>
    mine && hints && !card && i < 0 && g.b[j] === turn && paths(g.b, j).size;
  points = cells.map(({ x, z }, j) => {
    let v = g.b[j],
      y = v < 0 ? 0 : i === j && motionEnabled() ? rest + 0.26 : rest;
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
        : sources?.has(j) || movable(j)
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
  running?.(performance.now());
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
      const base = project(new T.Vector3(p.x, rest, p.z));
      d = Math.min(d, Math.hypot(base.x - x, base.y - y));
    }
    if (j === exact && board[j] >= 0) {
      const top = project(new T.Vector3(p.x, p.y + head, p.z));
      d = Math.min(d, Math.hypot(top.x - x, top.y - y));
    }
    if (j === exact) d *= 0.78;
    else if (d > Math.max(22, scale * 0.75)) return;
    // Only fall back to a nearby destination when the tap missed a surface.
    if (legal.has(j) && exact !== undefined && exact !== j && d > scale * 0.6)
      return;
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
    size = Math.max(62, scale * 2.7);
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
    id < 0 ? 35 : Math.min(63, (scale * 0.49 * 296) / size),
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
  pinch: { x: number; y: number; d: number } | null = null,
  hold: number;
const touches = new Map<number, PointerEvent>();
function cancelGesture() {
  window.clearTimeout(hold);
  lens.hidden = true;
  touches.clear();
  prev = origin = null;
  multi = dragging = false;
  pinch = null;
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
        box = canvas.getBoundingClientRect(),
        next = {
          x: (a.clientX + b.clientX) / 2 - box.x,
          y: (a.clientY + b.clientY) / 2 - box.y,
          d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        };
      if (pinch && !home) {
        pan(next.x - pinch.x, next.y - pinch.y);
        zoomAt(next.d / Math.max(1, pinch.d), next.x, next.y);
      }
      pinch = next;
    }
    return;
  }
  if (!lens.hidden) {
    inspect(e);
    return;
  }
  if (
    Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) >
    // Nothing to pan at normal size, so forgive a tap that slides a little.
    (zoom === 1 ? 24 : e.pointerType === "touch" ? 11 : 6)
  )
    dragging = true;
  if (dragging) {
    window.clearTimeout(hold);
    pan(e.clientX - prev.clientX, e.clientY - prev.clientY);
  }
  prev = e;
};
function pan(dx: number, dy: number) {
  panX -= dx / scale;
  panY += dy / scale;
  draw();
}
// Keep the point under the pointer in place while zooming.
function zoomAt(k: number, x: number, y: number) {
  const next = T.MathUtils.clamp(zoom * k, 1, 3),
    shift = (1 - zoom / next) / scale;
  panX += (x - canvas.clientWidth / 2) * shift;
  panY -= (y - canvas.clientHeight / 2) * shift;
  zoom = next;
  draw();
}
canvas.onwheel = (e) => {
  if (!home) zoomAt(Math.exp(-e.deltaY * 0.001), e.offsetX, e.offsetY);
};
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
