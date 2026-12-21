import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { choose } from "./shared/ai.ts";
import { setTimeout as sleep } from "node:timers/promises";
let server = spawn(process.execPath, ["server.ts"], {
  env: { ...process.env, PORT: "0" },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  let port = String((await once(server.stdout, "data"))[0]).trim();
  async function client() {
    let c = new WebSocket("ws://127.0.0.1:" + port);
    c.onmessage = (e) => Object.assign(c, JSON.parse(e.data));
    await once(c, "open");
    c.go = (a, m = {}) => c.send(JSON.stringify({ a, ...m }));
    return c;
  }
  async function wait(fn, ms = 3000) {
    let end = Date.now() + ms;
    while (!fn()) {
      if (Date.now() > end) throw Error(String(fn));
      await sleep(5);
    }
  }
  let a = await client(),
    b = await client(),
    c = await client();
  a.go("create", { limit: 15 });
  await wait(() => a.room);
  let { id, tokens } = a.room;
  a.go("revoke");
  await wait(() => a.room.tokens.join !== tokens.join);
  b.go("join", { id, token: tokens.join });
  await wait(() => b.error === "expired");
  b.go("join", { id });
  c.go("watch", { id });
  await wait(() => b.room && c.room);
  assert.equal(c.room.me, -1);
  let key = b.key;
  b.close();
  await wait(() => a.room.seats[1].offline);
  b = await client();
  b.go("resume", { key });
  await wait(() => b.room);
  assert.equal(b.room.me, 1);
  a.go("ready");
  b.go("ready");
  await wait(() => c.room.g);
  c.go("move");
  a.go("move", { i: 0, j: 1, count: 0 });
  await wait(() => a.error && c.error);
  await wait(() => c.room.auto, 20000);
  const snapshot = c.room.g;
  assert.deepEqual(snapshot.spent, [null, null]);
  const first = {
    count: 1,
    i: snapshot.b.indexOf(1),
    j: snapshot.b.indexOf(-1),
    card: "rabbit",
  };
  c.error = a.error = null;
  c.go("move", first);
  a.go("move", first);
  await wait(() => c.error && a.error);
  assert.equal(c.room.g.count, 1);
  b.go("move", first);
  await wait(() => c.room.g.count === 2);
  assert.equal(c.room.g.effect.card, "rabbit");
  const second = { count: 2, i: first.j, j: first.i, card: "turtle" };
  a.error = null;
  a.go("move", second);
  await wait(() => a.error);
  await sleep(2250);
  a.go("move", second);
  await wait(() => c.room.g.count === 3);
  assert.deepEqual(c.room.g.spent, ["turtle", "rabbit"]);
  assert.equal(c.room.g.b[first.i], 1);
  await sleep(2250);
  b.error = null;
  b.go("move", { ...first, count: 3 });
  await wait(() => b.error);
  assert.equal(c.room.g.count, 3);
  while (c.room.g.turn >= 0) {
    let g = c.room.g,
      p = choose(g, 3);
    [a, b][g.turn].go("move", { i: p[0], j: p.at(-1), count: g.count });
    await wait(() => c.room.g.count > g.count);
  }
  await wait(() => a.room.g.turn < 0 && b.room.g.turn < 0);
  assert.deepEqual(a.room.g, b.room.g);
  assert.deepEqual(a.room.g, c.room.g);
  console.log("sync", c.room.g.count);
  a.go("again");
  await wait(() => !b.room.g);
  a.go("leave");
  b.go("leave");
  await wait(() => c.error === "closed");
  console.log("closed");
  if (process.argv.includes("--grace")) {
    a.room = b.room = c.room = null;
    a.go("create", { limit: 0 });
    await wait(() => a.room);
    b.go("join", { id: a.room.id });
    c.go("watch", { id: a.room.id });
    await wait(() => b.room && c.room);
    a.go("ready");
    b.go("ready");
    await wait(() => b.room.g);
    let saved = a.key;
    a.close();
    await wait(() => b.room.seats[0].offline);
    await wait(() => b.room.g.count === 1, 65000);
    assert.equal(b.room.seats[0].level, 2);
    let resumed = await client();
    resumed.go("resume", { key: saved });
    await wait(() => resumed.room);
    assert.equal(resumed.room.me, 0);
    assert.equal(resumed.room.seats[0].offline, false);
    resumed.go("leave");
    b.go("leave");
    await wait(() => c.rooms.length === 0);
    console.log("takeover and reclaim OK");
  }
} finally {
  server.kill();
}
