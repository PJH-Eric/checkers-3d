import { boardFrame, fitPitch } from "./framing.ts";
import { chromium } from "playwright";
import { preview } from "vite";
import { cells, start } from "./shared/game.ts";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("screens", { recursive: true });
const app = await preview({ preview: { port: 3115 } });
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
  p.on("pageerror", (e) => errors.push(e));
  await p.goto(app.resolvedUrls.local[0]);
  for (const card of ["rabbit", "turtle"]) {
    await p.tap("#solo");
    await p.tap("#start");
    await p.waitForSelector("strong", { state: "hidden" });
    await p.waitForTimeout(200);
    await p.screenshot({ path: "screens/cards-" + card + ".png" });
    const g = start(),
      owner = card === "rabbit" ? 0 : 1;
    const i = g.b.indexOf(owner),
      j = cells.findIndex((x) => !x.q && !x.r);
    assert(!(await p.isVisible("#rabbit")));
    await p.tap(".hand summary");
    await p.keyboard.press("Escape");
    assert(!(await p.isVisible("#rabbit")));
    await p.tap(".hand summary");
    await p.evaluate(async () => {
      const img = new Image();
      img.src = "/cards-tw.png";
      await img.decode();
    });
    await p.screenshot({ path: "screens/deck-" + card + ".png" });
    await p.tap("#" + card);
    await p.tap("#cancelCard");
    await p.tap(".hand summary");
    await p.tap("#" + card);
    const rect = await p.locator("#stage canvas").boundingBox();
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
    await p.touchscreen.tap(...at(i));
    assert.equal(
      await p.getAttribute("#stage canvas", "data-selected"),
      String(i),
    );
    await p.touchscreen.tap(...at(j, 0));
    await p.waitForSelector("#cast");
    await p.screenshot({ path: "screens/aim-" + card + ".png" });
    await p.tap("#cast");
    await p.waitForTimeout(1040);
    await p.waitForSelector("#spell." + card);
    await p.screenshot({ path: "screens/spell-" + card + ".png" });
    assert.equal(
      JSON.parse(await p.getAttribute("#stage", "data-board"))[j],
      owner,
    );
    await p.waitForSelector("#spell", { state: "hidden" });
    await p.waitForFunction(() =>
      document.querySelector("header")?.textContent.includes("你"),
    );
    assert(await p.isDisabled("#undo"));
    assert(await p.isVisible(".spent"));
    assert(!(await p.isVisible("#rabbit")));
    await p.tap("#exit");
    await p.setViewportSize({ width: 1024, height: 768 });
    console.log(card, "OK");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await app.close();
}
