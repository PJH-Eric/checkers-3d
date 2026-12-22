import { boardFrame, fitPitch } from "./framing.ts";
import { chromium } from "playwright";
import { preview } from "vite";
import { cells, start, paths } from "./shared/game.ts";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("screens", { recursive: true });
const app = await preview({ preview: { port: 3114 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ hasTouch: true });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e));
  await p.goto(app.resolvedUrls.local[0]);
  await p.tap("#solo");
  await p.tap("#start");
  await p.waitForSelector("strong", { state: "hidden" });
  const canvas = p.locator("#stage canvas"),
    g = start(),
    ids = g.b.flatMap((v, i) => (v === 0 ? [i] : []));
  const selected = async () =>
    Number(await canvas.getAttribute("data-selected"));
  for (let [width, height] of [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(150);
    const rect = await canvas.boundingBox();
    function at(i, h = 0.4) {
      const { x, z } = cells[i],
        a = fitPitch(rect.width, rect.height);
      const { distance, offsetY } = boardFrame(rect.width, rect.height, a);
      const d = distance - z * Math.cos(a) - h * Math.sin(a);
      const k = rect.height / 2 / Math.tan((16 * Math.PI) / 180) / d;
      return [
        Math.round(rect.x + rect.width / 2 + x * k),
        Math.round(
          rect.y +
            rect.height / 2 -
            offsetY +
            (z * Math.sin(a) - h * Math.cos(a)) * k,
        ),
      ];
    }
    for (let i of ids) {
      await p.touchscreen.tap(...at(i, 1.09));
      assert.equal(await selected(), i, "head " + i + " width " + width);
    }
    await p.keyboard.press("Escape");
    for (let i of ids) {
      await p.touchscreen.tap(...at(i));
      assert.equal(await selected(), i, "seat " + i + " width " + width);
    }
    await p.keyboard.press("Escape");
    const i = ids.find((i) => paths(g.b, i).size),
      j = paths(g.b, i).keys().next().value;
    const [x, y] = at(i);
    await p.touchscreen.tap(x + 3, y - 3);
    assert.equal(await selected(), i);
    await p.touchscreen.tap(...at(j, 0));
    assert.equal(
      JSON.parse(await p.getAttribute("#stage", "data-board"))[j],
      0,
    );
    await p.tap("#undo");
    console.log(width, "15 pieces and move OK");
    if (width === 390) {
      const session = await p.context().newCDPSession(p);
      const touch = (type, ...coords) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: coords.map(([x, y], id) => ({ x, y, id })),
        });
      for (let theme = 0; theme < 4; theme++) {
        await touch("touchStart", at(i));
        await p.waitForTimeout(440);
        assert(await p.locator("body>canvas").isVisible());
        await touch("touchMove", at(ids[5]));
        await touch("touchEnd");
        await p.waitForTimeout(70);
        assert.equal(await selected(), ids[5]);
        await p.keyboard.press("Escape");
        await p.tap("#settings");
        await p.tap("#theme");
        await p.tap('[id="choice:theme:' + ((theme + 1) % 4) + '"]');
        await p.tap("#close");
      }
      await touch("touchStart", at(i), at(ids[5]));
      await touch("touchEnd");
      assert.equal(await selected(), -1);
      console.log("4 touch hold and slide checks + multi-touch OK");
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.waitForTimeout(430);
      await p.screenshot({ path: "screens/lens.png" });
      await p.mouse.move(...at(ids[5]));
      await p.mouse.up();
      assert.equal(await selected(), ids[5]);
      await p.keyboard.press("Escape");
    }
  }
  await p.setViewportSize({ width: 1024, height: 768 });
  await p.mouse.move(500, 400);
  await p.mouse.wheel(0, -480);
  await p.waitForTimeout(300);
  for (let th = 0; th < 4; th++) {
    await p.screenshot({
      clip: { x: 570, y: 195, width: 260, height: 190 },
      path: "screens/detail-" + th + ".png",
    });
    await p.screenshot({ path: "screens/piece-" + th + ".png" });
    await p.tap("#settings");
    await p.tap("#theme");
    await p.tap('[id="choice:theme:' + ((th + 1) % 4) + '"]');
    await p.tap("#close");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await app.close();
}
