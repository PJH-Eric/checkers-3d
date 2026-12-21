import { chromium } from "playwright";
import { preview } from "vite";
import { mkdirSync } from "node:fs";
import { start, paths } from "./shared/game.ts";
import { choose } from "./shared/ai.ts";
mkdirSync("screens", { recursive: true });
const server = await preview({ preview: { port: 3112 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let p = await browser.newPage({ viewport: { width: 900, height: 660 } });
  p.setDefaultTimeout(15000);
  p.on("pageerror", console.error);
  await p.goto(server.resolvedUrls.local[0]);
  await p.route("**/worker-*.js", (route) => route.abort(), { times: 1 });
  await p.click("#settings");
  await p.click("#quiet");
  await p.click("#close");
  await p.click("#solo");
  await p.click("#level1");
  await p.click("#level1");
  await p.click("#level1");
  await p.waitForSelector('#level1:text("神話")');
  await p.screenshot({ path: "screens/mythic.png" });
  await p.click("#start");
  await p.waitForSelector("strong", { state: "hidden" });
  let game = start(),
    undo = true;
  for (let round = 0; round < 205; round++) {
    await p.waitForFunction(
      () =>
        !document.querySelector("#spell") &&
        (document.querySelector("[data-result-image]") ||
          document.querySelector("header")?.textContent.includes("你")),
    );
    if (await p.locator("[data-result-image]").count()) break;
    game.b = JSON.parse(await p.getAttribute("#stage", "data-board"));
    let path = choose(game, 3),
      i = path[0],
      j = path.at(-1);
    game.recent[0] = [i, ...game.recent[0].slice(0, 7)];
    let a = game.b.flatMap((v, k) => (v === 0 ? [k] : [])).indexOf(i),
      b = [...paths(game.b, i).keys()].indexOf(j);
    for (let k of [a, b]) {
      await p.evaluate((k) => {
        for (let i = 0; i <= k; i++)
          document.dispatchEvent(
            new KeyboardEvent("keydown", { key: "ArrowRight" }),
          );
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      }, k);
      if (undo && k === a) await p.screenshot({ path: "screens/play.png" });
    }
    if (undo) {
      await p.click("#undo");
      undo = false;
    }
  }
  await p.waitForSelector("[data-result-image]");
  await p.screenshot({ path: "screens/result.png" });
  await p.click(".result-share-trigger");
  await p.waitForTimeout(800);
  await p.screenshot({ path: "screens/share.png" });
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p.locator(".result-share-dialog-actions button").last().click(),
  ]);
  if (await dl.failure()) throw Error("download failed");
  await p.keyboard.press("Escape");
  await p.click("#start");
  await p.waitForSelector("strong");
  console.log("rematch OK");
} finally {
  await browser.close();
  await server.close();
}
