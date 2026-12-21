import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { hopPose, hopTiming } from "./hops.ts";
for (const n of [1, 2, 3, 8]) {
  const timing = hopTiming(n, true);
  for (let k = 0; k < n; k++) {
    const { start, flight } = timing.hops[k];
    const peak = hopPose(start + flight / 2, timing);
    assert.equal(peak.k, k);
    assert.equal(peak.progress, 0.5);
    assert(peak.lift > 1.4);
    const hit = hopPose(start + flight, timing);
    assert.equal(hit.landed, k);
    assert.equal(hit.lift, 0);
    assert.equal(hit.progress, 1);
  }
  assert(hopPose(timing.duration, timing).done);
}
mkdirSync("screens", { recursive: true });
const app = await createServer({
  server: { host: "127.0.0.1", port: 3124 },
  cacheDir: "qa/hop-vite",
});
await app.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/jump-preview.html", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<body data-screen="play" style="margin:0"><div style="width:100vw;height:100vh" id="stage"></div></body>',
    }),
  );
  await page.goto(app.resolvedUrls.local[0] + "jump-preview.html");
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await page.evaluate(async () => {
    const { paint } = await import("/scene.ts");
    const { start, play, cells } = await import("/shared/game.ts");
    const { pref } = await import("/prefs.ts");
    window.jump = (quiet) => {
      const g = start();
      pref.quiet = quiet;
      const at = (q) => cells.findIndex((c) => !c.r && c.q === q);
      for (const q of [-3, -2, 0, 2]) g.b[at(q)] = q === -3 ? 0 : 1;
      paint(g, at(-3));
      if (!play(g, at(-3), at(3)) || g.last.length !== 4)
        throw Error("expected three jumps");
      paint(g);
    };
  });
  await page.clock.runFor(50);
  const capture = () =>
    page.screenshot({ clip: { x: 264, y: 125, width: 472, height: 322 } });
  await page.evaluate(() => window.jump(false));
  const frames = [];
  for (let t = 0; t < 1200; t += 40) {
    if (t) await page.clock.fastForward(40);
    const frame = await capture();
    if (t === 480) writeFileSync("screens/jump.png", frame);
    frames.push(frame.toString("base64"));
  }
  assert.notEqual(frames[0], frames[11]);
  assert.equal(frames.at(-1), frames.at(-2));
  await page.evaluate(() => window.jump(true));
  assert.equal((await capture()).toString("base64"), frames.at(-1));
  assert.deepEqual(errors, []);
  writeFileSync(
    "screens/jump.html",
    '<meta charset=utf-8><title>三連跳預覽</title><body style="margin:0;background:#281b19;display:grid;place-items:center"><img style="width:min(94vw,708px);border-radius:20px" alt="三連跳"><script>const frames=' +
      JSON.stringify(frames) +
      ';let k=0;function draw(){document.images[0].src="data:image/png;base64,"+frames[k];k=(k+1)%frames.length;setTimeout(draw,k?40:700)}draw()</script>',
  );
  console.log("Triple jump and reduced motion OK");
} finally {
  await browser.close();
  await app.close();
}
