import { chromium } from "playwright";
import { preview } from "vite";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("screens", { recursive: true });
const server = await preview({ preview: { port: 3113 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const backend = spawn(process.execPath, ["server.ts"], {
  env: { ...process.env, PORT: "3111" },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  const errors = [];
  const clients = await Promise.all(
    [
      [320, 568],
      [844, 390],
      [768, 1024],
    ].map(async ([width, height], index) => {
      const p = await browser.newPage({
        hasTouch: true,
        viewport: { width, height },
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(12000);
      await p.goto(server.resolvedUrls.local[0]);
      await p.tap("#lang");
      await p.tap("#lang" + [2, 0, 1][index]);
      await p.tap("#online");
      await p.waitForTimeout(750);
      await p.fill("#nick", "WWWWWWWWWWWWWWWW");
      return p;
    }),
  );
  const [host, rival, watch] = clients;
  await host.fill("#title", "長房間名稱測試WWW01234567890123");
  await host.tap("#create");
  await host.waitForSelector("#ready");
  await host.screenshot({ path: "screens/room-320.png" });
  await rival.tap('[id^="join:"]');
  await rival.waitForSelector("#ready");
  await watch.tap('[id^="watch:"]');
  await watch.waitForSelector("#leave");
  await host.tap("#ready");
  await rival.tap("#ready");
  await host.waitForSelector("details.hand:has(#rabbit:enabled)");
  assert.equal(await watch.locator(".hand").count(), 0);
  assert(await rival.isDisabled("#rabbit"));
  for (const [p, card] of [
    [host, "rabbit"],
    [rival, "turtle"],
  ]) {
    await p.tap(".hand summary");
    await p.tap("#" + card);
    for (const key of ["ArrowRight", "Enter", "ArrowRight", "Enter"])
      await p.keyboard.press(key);
    await p.waitForSelector("#cast");
    await p.screenshot({ path: "screens/online-" + card + ".png" });
    await p.tap("#cast");
    await Promise.all(clients.map((x) => x.waitForSelector("#spell." + card)));
    await Promise.all(
      clients.map((x) => x.waitForSelector("#spell", { state: "hidden" })),
    );
    const boards = await Promise.all(
      clients.map((x) => x.getAttribute("#stage", "data-board")),
    );
    assert.equal(new Set(boards).size, 1);
  }
  await host.reload();
  await host.waitForSelector(".spent");
  await host.tap("#toggleChat");
  await host.fill("#msg", "Z".repeat(70));
  await host.tap("#say");
  await host.waitForSelector('section:text("ZZZZ")');
  await host.screenshot({ path: "screens/chat-320.png" });
  assert.deepEqual(errors, []);
  console.log("Online effects, 3 languages, watcher, reconnect OK");
} finally {
  backend.kill();
  await browser.close();
  await server.close();
}
