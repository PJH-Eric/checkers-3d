import { boardFrame } from "./framing.ts";
import { chromium } from "playwright";
import { preview } from "vite";
import { cells, start, paths } from "./shared/game.ts";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
// Zooming, panning and imprecise taps on the fixed 2.5D board.
mkdirSync("screens", { recursive: true });
const app = await preview({ preview: { port: 3118 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(app.resolvedUrls.local[0]);
  await p.tap("#solo");
  await p.tap("#start");
  await p.waitForSelector("strong");
  await p.waitForSelector("strong", { state: "hidden" });
  const canvas = p.locator("#stage canvas"),
    g = start(),
    rect = await canvas.boundingBox(),
    { pitch, scale, centerY, halfWidth, halfHeight } = boardFrame(
      rect.width,
      rect.height,
    );
  // Zooming holds the point under the pointer until the board edge stops it.
  const bound = (value, limit) =>
    Math.max(-Math.max(0, limit), Math.min(Math.max(0, limit), value));
  function at(i, zoom = 1, [px, py] = [0, 0]) {
    const k = scale * zoom,
      dx = px - rect.x - rect.width / 2,
      dy = py - rect.y - rect.height / 2;
    const panX = bound(
        dx * (1 / scale - 1 / k),
        halfWidth - rect.width / 2 / k,
      ),
      panY = bound(-dy * (1 / scale - 1 / k), halfHeight - rect.height / 2 / k);
    return [
      rect.x + rect.width / 2 + (cells[i].x - panX) * k,
      rect.y +
        rect.height / 2 +
        (centerY +
          panY +
          cells[i].z * Math.sin(pitch) -
          0.27 * Math.cos(pitch)) *
          k,
    ];
  }
  const selected = async () =>
    Number(await canvas.getAttribute("data-selected"));
  const session = await p.context().newCDPSession(p);
  const touch = (type, ...points) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  const shot = () => canvas.screenshot().then((b) => b.toString("base64"));
  const piece = g.b.findIndex((v, i) => v === 0 && paths(g.b, i).size);
  const [x, y] = at(piece);
  await p.screenshot({ path: "screens/view-movable.png" });
  const rested = await shot();

  await touch("touchStart", [x, y]);
  await touch("touchMove", [x + 12, y + 10]);
  await touch("touchEnd");
  assert.equal(await selected(), piece, "a tap that slides still selects");
  await p.keyboard.press("Escape");

  await touch("touchStart", [100, 400]);
  await touch("touchMove", [200, 450]);
  await touch("touchEnd");
  assert.equal(await shot(), rested, "dragging does not disturb the board");

  await p.mouse.move(x, y);
  await p.mouse.wheel(0, -700);
  await p.waitForTimeout(150);
  const near = at(piece, Math.exp(0.7), [x, y]);
  await p.touchscreen.tap(...near);
  assert.equal(await selected(), piece, "zoomed pieces are where expected");
  await p.keyboard.press("Escape");
  await p.screenshot({ path: "screens/view-zoom.png" });
  // Pan sideways: the board is shorter than a portrait phone, even zoomed.
  await touch("touchStart", near);
  await touch("touchMove", [near[0] + 20, near[1]]);
  await touch("touchMove", [near[0] + 40, near[1]]);
  await touch("touchEnd");
  assert.equal(await selected(), -1, "a pan does not select");
  await p.touchscreen.tap(near[0] + 40, near[1]);
  assert.equal(await selected(), piece, "the board follows the finger");
  await p.keyboard.press("Escape");
  await p.tap("#reset");
  await p.mouse.move(2, 2);
  assert.equal(await shot(), rested, "reset restores the view");

  await touch("touchStart", [x - 30, y], [x + 30, y]);
  await touch("touchMove", [x - 40, y], [x + 40, y]);
  await touch("touchMove", [x - 60, y], [x + 60, y]);
  await touch("touchEnd");
  assert.notEqual(await shot(), rested, "pinch zooms");
  assert.deepEqual(errors, []);
  console.log("2.5D zoom, pan and sloppy taps OK");
} finally {
  await browser.close();
  await app.close();
}
