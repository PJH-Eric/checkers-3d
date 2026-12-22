import { WebSocketServer } from "ws";
import { createServer } from "node:http";
import { createEngine } from "./engine.ts";
const engine = createEngine();
const http = createServer((req, res) => res.end("OK"));
const wss = new WebSocketServer({ server: http, maxPayload: 4096 });
wss.on("connection", engine.connect);
setInterval(() => {
  for (const c of engine.clients) {
    if (!c.alive) c.terminate();
    else {
      c.alive = false;
      c.ping();
    }
  }
}, 15000);
setInterval(engine.tick, 100);
http.listen(Number(process.env.PORT || 3111), () =>
  console.log(http.address()["port"]),
);
