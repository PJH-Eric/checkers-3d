import { chromium } from "playwright";
import { preview } from "vite";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
mkdirSync("screens", { recursive: true });
let backend = spawn(process.execPath, ["server.ts"], {
  env: { ...process.env, PORT: "3111" },
  stdio: ["ignore", "pipe", "inherit"],
});
const server = await preview({ preview: { port: 3113 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  p.on("pageerror", console.error);
  p.setDefaultTimeout(6000);
  await p.goto(server.resolvedUrls.local[0]);
  await p.tap("#online");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "screens/lobby.png" });
  await p.tap("#quick");
  await p.tap('[id="botSelect:1"]');
  await p.tap('[id="bot:1:4"]');
  await p.waitForSelector('.seat span:text("神話")');
  await p.tap("#toggleChat");
  await p.fill("#msg", "Hi");
  await p.tap("#say");
  await p.waitForSelector('section:text("Hi")');
  await p.tap("#toggleChat");
  const roomBounds = await p.locator(".waiting").boundingBox();
  const chatBounds = await p.locator("#toggleChat").boundingBox();
  if (roomBounds.y + roomBounds.height > chatBounds.y)
    throw Error("Room overlaps chat");
  await p.screenshot({ path: "screens/room.png" });
  await p.tap("#ready");
  await p.waitForSelector("strong");
  await p.reload();
  await p.waitForSelector("#clock");
  await p.waitForTimeout(3200);
  await p.screenshot({ path: "screens/online.png" });
  await p.tap("#exit");
  await p.waitForSelector("#solo");
  console.log("room UI OK");
} finally {
  backend.kill();
  await browser.close();
  await server.close();
}
