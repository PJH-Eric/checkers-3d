import { chromium } from "playwright";
import { preview } from "vite";
import { boardFrame } from "./framing.ts";
import { cells } from "./shared/game.ts";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("screens", { recursive: true });
const server = await preview({ preview: { port: 3116 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const sizes = [
  [320, 480],
  [360, 800],
  [480, 320],
  [720, 480],
  [800, 600],
  [600, 600],
  [912, 1368],
  [1368, 912],
  [1920, 1080],
  [320, 568],
  [568, 320],
  [375, 667],
  [667, 375],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1440, 900],
];
try {
  const page = await browser.newPage({ hasTouch: true });
  page.setDefaultTimeout(7000);
  const errors = new Set();
  page.on("pageerror", (e) => errors.add(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  let checks = 0;
  async function inspect(screen, lang) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(60);
      // Every space must stay clear of the controls while playing.
      const rect = await page.locator("#stage canvas").boundingBox();
      const frame = boardFrame(rect.width, rect.height);
      const spaces = ["play", "deck", "aim"].includes(screen)
        ? cells.map(({ x, z }) => [
            rect.x + rect.width / 2 + x * frame.scale,
            rect.y +
              rect.height / 2 +
              (frame.centerY + z * Math.sin(frame.pitch)) * frame.scale,
          ])
        : [];
      const issues = await page.evaluate((spaces) => {
        const problems = [];
        const el = (s) => document.querySelector(s);
        const bounds = (node) => node.getBoundingClientRect();
        for (const node of document.querySelectorAll(
          "main>article,main>nav,main>header,aside,.hand,.shade article,main button,.lobby,input,.art span",
        )) {
          const b = bounds(node);
          if (!b.width || !b.height) continue;
          if (node.scrollWidth > node.clientWidth + 2)
            problems.push(
              (node.id || node.className || node.tagName) +
                " width " +
                node.scrollWidth +
                "/" +
                node.clientWidth,
            );
          if (b.left < -1 || b.right > innerWidth + 1)
            problems.push(
              (node.id || node.className || node.tagName) + " horizontal",
            );
          if (
            !node.closest("article") &&
            node.tagName !== "BUTTON" &&
            (b.bottom > innerHeight + 1 || b.top < -1)
          )
            problems.push(
              (node.id || node.className || node.tagName) + " vertical",
            );
        }
        for (const node of document.querySelectorAll(
          "main>article>button,.hand button,.shade button,.turn,.hand small,.home h1, .hand [aria-live],.bots button",
        )) {
          if (!node.clientWidth) continue;
          if (node.scrollWidth > node.clientWidth + 2)
            problems.push("truncated " + node.id + " " + node.textContent);
          if (
            node.closest(".home") &&
            node.tagName === "H1" &&
            node.offsetHeight >
              parseFloat(getComputedStyle(node).lineHeight) * 2 + 2
          )
            problems.push("title exceeds two lines");
        }
        for (const [x, y] of spaces)
          if (document.elementFromPoint(x, y)?.tagName !== "CANVAS") {
            problems.push("board covered");
            break;
          }
        if (
          el("main>header") &&
          bounds(el("main>header")).right > bounds(el("main>nav")).left &&
          bounds(el("main>header")).top < bounds(el("main>nav")).bottom
        )
          problems.push("header");
        return problems;
      }, spaces);
      for (const problem of issues)
        errors.add(screen + " " + lang + " " + width + " " + problem);
      if (
        ((lang === 2 && width === 320) ||
          (lang === 0 && [390, 844, 1024, 1440].includes(width))) &&
        ["setup", "aim", "settings", "home", "play"].includes(screen)
      )
        await page.screenshot({
          path: "screens/" + screen + "-" + width + ".png",
        });
      checks++;
    }
  }
  for (const lang of [0, 1, 2]) {
    await page.tap("#lang");
    await page.tap("#lang" + lang);
    await inspect("home", lang);
    for (const key of ["help", "settings", "records"]) {
      await page.tap("#" + key);
      await inspect(key, lang);
      await page.tap("#close");
    }
    await page.tap("#solo");
    if (lang === 0) {
      await page.tap("#num");
      await page.tap('[id="choice:num:3"]');
    }
    await inspect("setup", lang);
    await page.tap("#start");
    await page.waitForSelector("strong", { state: "hidden" });
    await inspect("play", lang);
    await page.tap(".hand summary");
    await inspect("deck", lang);
    await page.tap("#rabbit");
    for (const key of ["ArrowRight", "Enter", "ArrowRight", "Enter"])
      await page.keyboard.press(key);
    await page.waitForSelector("#cast");
    await inspect("aim", lang);
    await page.tap("#cancelCard");
    await page.tap("#exit");
  }
  console.log(checks, "checks", [...errors].slice(0, 35));
  assert.equal(errors.size, 0);
} finally {
  await browser.close();
  await server.close();
}
