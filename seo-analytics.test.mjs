import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const canonical = "https://pjh-eric.github.io/checkers-3d/";
const measurement = "G-PG79WZK8QY";
const live = process.argv.includes("--live");
const html = live
  ? await (await fetch(canonical)).text()
  : readFileSync("index.html", "utf8");
assert(html.includes(canonical));
assert(html.includes("og:image"));
assert(html.includes("twitter:card"));
assert(html.includes(measurement));
const schema = JSON.parse(
  html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
);
assert.equal(schema.url, canonical);
assert.equal(schema.applicationCategory, "GameApplication");
const config = vm.runInNewContext(
  "(" +
    html.match(/window.GAME_ANALYTICS_CONFIG\s*=\s*(\{[\s\S]*?\})\s*;/)[1] +
    ")",
);
assert.equal(config.game_id, "checkers-3d");
assert.equal(config.measurement_id, measurement);
assert.equal(config.page_location, canonical);
const source = readFileSync("public/js/analytics.js", "utf8");
for (const hostname of ["localhost", "pjh-eric.github.io"]) {
  const scripts = [];
  const window = {
    location: { hostname },
    document: {
      referrer: "https://example.com/?token=secret",
      title: "3D Jump",
      createElement: () => ({}),
      head: { appendChild: (s) => scripts.push(s) },
      addEventListener() {},
    },
    GAME_ANALYTICS_CONFIG: config,
  };
  vm.runInNewContext(source, { window, URL, Date, Number });
  const api = window.GameAnalytics;
  api.start({ mode: "ai", players: 3 }, 1);
  api.end({ result: "win" }, 1);
  api.roomRequest({ type: "create" });
  api.roomResponse("room", "private-room");
  if (hostname === "localhost") {
    assert.equal(scripts.length, 0);
    assert.equal(window.dataLayer, undefined);
  } else {
    assert.equal(scripts.length, 1);
    assert(scripts[0].src.includes(measurement));
    const entries = Array.from(window.dataLayer, (x) => Array.from(x));
    assert.equal(entries.filter((x) => x[0] === "config").length, 1);
    assert.deepEqual(
      entries.filter((x) => x[0] === "event").map((x) => x[1]),
      ["game_start", "game_end", "room_create"],
    );
    assert(!JSON.stringify(entries).includes("secret"));
    assert(!JSON.stringify(entries).includes("private-room"));
    assert(
      entries
        .filter((x) => x[0] === "event")
        .every((x) => x[2].game_id === "checkers-3d"),
    );
  }
}
if (live)
  for (const file of [
    "favicon-96.png",
    "apple-touch-icon.png",
    "assets/images/cover.webp",
    "sitemap.xml",
    "robots.txt",
  ]) {
    const response = await fetch(canonical + file);
    assert(response.ok, file);
  }
console.log("checkers-3d SEO, favicon, GA4 OK");
