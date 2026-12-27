import { createEngine } from "./engine.ts";
export default {
  fetch(request, env) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      // Edge health: never wake the DO for a probe.
      if (new URL(request.url).pathname === "/health")
        return Response.json({ ok: true, service: "checkers-3d" });
      return new Response("OK");
    }
    return env.LOBBY.get(env.LOBBY.idFromName("checkers")).fetch(request);
  },
};
const IDLE_TIMEOUT_MS = 10 * 60 * 1000;
export class GameLobby {
  engine = createEngine();
  timer;
  activity = new Map();
  fetch(request) {
    const pair = new (globalThis as any).WebSocketPair();
    const server = pair[1];
    server.accept();
    const handlers = new Map();
    const markActivity = () => this.activity.set(client, Date.now());
    const client = {
      readyState: 1,
      send(data) {
        let isPong = false;
        try { const m = JSON.parse(data); isPong = m.pong !== undefined || m.type === "pong"; } catch {}
        // activity map is set after client creation; guard via closure below
        if (!isPong) markActivity();
        server.send(data);
      },
      on(event, handler) {
        handlers.set(event, handler);
      },
      terminate() {
        server.close(1011, "Disconnected");
      },
    };
    this.activity.set(client, Date.now());
    server.addEventListener("message", (e) => {
      if (typeof e.data === "string" && e.data.length <= 4096) {
        // Heartbeat ping does not count as real game traffic.
        let type;
        try { type = JSON.parse(e.data).type ?? JSON.parse(e.data).t; } catch {}
        const a = (() => { try { return JSON.parse(e.data).a; } catch { return undefined; } })();
        if (a !== "ping" && type !== "ping" && type !== "pong" && type !== "heartbeat")
          this.activity.set(client, Date.now());
        handlers.get("message")?.(e.data);
      }
      else server.close(1009, "Too large");
    });
    server.addEventListener("close", () => {
      this.activity.delete(client);
      client.readyState = 3;
      handlers.get("close")?.();
      if (!this.engine.clients.size) {
        clearInterval(this.timer);
        this.timer = undefined;
      }
    });
    server.addEventListener("error", () => handlers.get("error")?.());
    this.engine.connect(client);
    this.timer ??= setInterval(() => {
      this.engine.tick();
      const cutoff = Date.now() - IDLE_TIMEOUT_MS;
      for (const [c, at] of this.activity) if (at <= cutoff) c.terminate();
    }, 100);
    return new Response(null, {
      status: 101,
      webSocket: pair[0],
    } as ResponseInit);
  }
}
