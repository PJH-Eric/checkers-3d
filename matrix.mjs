import { chromium } from "playwright";
import { preview } from "vite";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
mkdirSync("screens", { recursive: true });
const server = await preview({ preview: { port: 3110 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let p = await browser.newPage({ hasTouch: true }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e));
  await p.goto(server.resolvedUrls.local[0]);
  let sizes = [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ];
  for (let l = 0; l < 3; l++) {
    await p.tap("#lang");
    await p.tap("#lang" + l);
    for (let i = 0; i < 4; i++) {
      for (let [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(80);
        if (
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          throw Error("overflow");
        await p.screenshot({
          path:
            (l === i && i === 0 ? "screens/" : "qa/") +
            l +
            "-" +
            i +
            "-" +
            width +
            ".jpg",
          quality: 80,
        });
      }
      await p.tap("#settings");
      await p.tap("#theme");
      await p.tap('[id="choice:theme:' + ((i + 1) % 4) + '"]');
      await p.tap("#close");
    }
  }
  await p.tap("#solo");
  await p.tap("#num");
  await p.tap('[id="choice:num:3"]');
  await p.tap("#start");
  await p.waitForSelector("strong", { state: "hidden" });
  for (let l = 0; l < 3; l++) {
    await p.tap("#lang");
    await p.tap("#lang" + l);
    for (let i = 0; i < 4; i++) {
      for (let [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(100);
        if (
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          throw Error("overflow");
        await p.screenshot({
          path:
            ((l === 0 && i === 0) || (width === 1024 && l === 2)
              ? "screens/"
              : "qa/") +
            "match-" +
            l +
            "-" +
            i +
            "-" +
            width +
            ".jpg",
          quality: 87,
        });
      }
      await p.tap("#settings");
      if (i === 2 && l === 2) {
        await p.tap("#quality");
        await p.tap('[id="choice:quality:2"]');
      }
      await p.tap("#theme");
      await p.tap('[id="choice:theme:' + ((i + 1) % 4) + '"]');
      await p.tap("#close");
    }
  }
  if (errors.length) throw errors[0];
  console.log("120 frames OK");
} finally {
  await browser.close();
  await server.close();
}
