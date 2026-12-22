import { createEngine } from "./engine.ts";
export default {
  fetch(request, env) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response("OK");
    return env.LOBBY.get(env.LOBBY.idFromName("checkers")).fetch(request);
  },
};
export class GameLobby {
  engine = createEngine();
  timer;
  fetch(request) {
    const pair = new (globalThis as any).WebSocketPair();
    const server = pair[1];
    server.accept();
    const handlers = new Map();
    const client = {
      readyState: 1,
      send(data) {
        server.send(data);
      },
      on(event, handler) {
        handlers.set(event, handler);
      },
      terminate() {
        server.close(1011, "Disconnected");
      },
    };
    server.addEventListener("message", (e) => {
      if (typeof e.data === "string" && e.data.length <= 4096)
        handlers.get("message")?.(e.data);
      else server.close(1009, "Too large");
    });
    server.addEventListener("close", () => {
      client.readyState = 3;
      handlers.get("close")?.();
      if (!this.engine.clients.size) {
        clearInterval(this.timer);
        this.timer = undefined;
      }
    });
    server.addEventListener("error", () => handlers.get("error")?.());
    this.engine.connect(client);
    this.timer ??= setInterval(this.engine.tick, 100);
    return new Response(null, {
      status: 101,
      webSocket: pair[0],
    } as ResponseInit);
  }
}
