import { chromium } from "playwright";
import { preview } from "vite";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
const server = await preview({ preview: { port: 3110 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let p = await browser.newPage({ viewport: { width: 800, height: 540 } });
  p.on("pageerror", console.error);
  await p.goto(server.resolvedUrls.local[0]);
  await p.click("#solo", { timeout: 4000 });
  await p.click("#start");
  await p.waitForTimeout(3300);
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Enter");
  await p.screenshot({ path: "qa/play.png" });
} finally {
  await browser.close();
  await server.close();
}
