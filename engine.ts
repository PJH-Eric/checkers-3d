import { decide } from "./shared/items.ts";
import { start, play, useCard, CARD_MS, type Card } from "./shared/game.ts";
import { choose, names } from "./shared/ai.ts";
import lobby from "./lobby.cjs";
export function createEngine() {
  const rooms = new Map(),
    clients = new Set<any>();
  function send(c, m) {
    if (c.readyState === 1) c.send(JSON.stringify(m));
  }
  const hub = lobby.createHub({ send });
  function human(s) {
    return s?.key && !s.takeover;
  }
  function sync() {
    for (let r of rooms.values()) {
      if (!r.seats.some(human)) {
        rooms.delete(r.id);
        for (let c of clients)
          if (c.r === r) {
            c.r = null;
            send(c, { error: "closed" });
          }
        continue;
      }
      if (!human(r.seats[r.host])) r.host = r.seats.findIndex(human);
    }
    for (let c of clients) {
      let r = c.r;
      if (!r) {
        send(c, {
          rooms: Array.from(rooms.values(), (a) => ({
            id: a.id,
            title: a.title,
            n: a.seats.length,
            taken: a.seats.filter(Boolean).length,
            active: !!a.g,
          })),
        });
        continue;
      }
      let me = r.seats.findIndex((s) => s?.socket === c);
      send(c, {
        room: {
          id: r.id,
          title: r.title,
          me,
          host: r.host,
          seats: r.seats.map(
            (s) =>
              s && {
                name: s.name,
                level: s.level,
                ready: s.ready,
                offline: !!s.key && !s.socket,
              },
          ),
          tokens: me === r.host ? r.tokens : null,
          g: r.g,
          at: r.at,
          now: Date.now(),
          limit: r.limit,
          theme: r.theme,
          auto: r.auto,
          chat: r.chat,
        },
      });
    }
  }
  function leave(c, disconnect = false) {
    let r = c.r;
    c.r = null;
    hub.drop(c);
    if (!r) return;
    let i = r.seats.findIndex((s) => s?.socket === c);
    if (i < 0) return;
    let s = r.seats[i];
    s.socket = null;
    if (disconnect) {
      s.until = Date.now() + 60000;
      return;
    }
    r.seats[i] = r.g ? bot(2) : null;
  }
  const bot = (level) => ({ level, name: "CPU", ready: true });
  function issue() {
    return {
      join: crypto.randomUUID(),
      watch: crypto.randomUUID(),
      expires: Date.now() + 3600000,
    };
  }
  function advance(r, i, j, auto = false, card?: Card) {
    if (
      !Number.isInteger(i) ||
      !Number.isInteger(j) ||
      !(card === undefined
        ? play(r.g, i, j, Date.now() - r.at)
        : useCard(r.g, card, i, j, Date.now() - r.at))
    )
      return false;
    r.auto = auto;
    r.at = Date.now() + (card ? CARD_MS : 0);
    return true;
  }
  function handle(c, m) {
    let r = c.r,
      a = m.a;
    if (a === "ping") return send(c, { pong: m.time });
    if (!r && hub.handle(c, m)) return;
    if (a === "leave") {
      leave(c);
      return sync();
    }
    if (!r) {
      if (a === "resume") {
        for (let room of rooms.values())
          for (let s of room.seats)
            if (s?.key && s.key === m.key && !s.socket) {
              s.socket = c;
              c.nick = s.name;
              c.r = room;
              delete s.takeover;
              delete s.level;
              delete s.until;
              return sync();
            }
        return send(c, { error: "expired" });
      }
      let name = String(m.name || "Guest").slice(0, 16);
      if (a === "quick") {
        r = [...rooms.values()].find((r) => !r.g && r.seats.includes(null));
        a = r ? "join" : "create";
      } else r = rooms.get(m.id);
      if (a === "create") {
        r = {
          id: crypto.randomUUID().slice(0, 8),
          title: String(m.title || name).slice(0, 24),
          host: 0,
          seats: Array(m.n === 3 ? 3 : 2).fill(null),
          limit: [0, 15, 30, 60].includes(m.limit) ? m.limit : 30,
          theme: [0, 1, 2, 3].includes(m.theme) ? m.theme : 0,
          tokens: issue(),
          chat: [],
        };
        rooms.set(r.id, r);
        hub.roomOpened({ code: r.id, roomName: r.title, host: name });
      }
      if (
        !r ||
        !["create", "join", "watch"].includes(a) ||
        (m.token &&
          (a === "create" ||
            m.token !== r.tokens[a] ||
            Date.now() > r.tokens.expires))
      )
        return send(c, { error: "expired" });
      hub.drop(c);
      c.r = r;
      c.nick = name;
      let k = r.seats.indexOf(null);
      if (a !== "watch" && k >= 0 && !r.g) {
        let key = crypto.randomUUID();
        r.seats[k] = { socket: c, name, key, ready: false };
        send(c, { key });
      }
      return sync();
    }
    let i = r.seats.findIndex((s) => s?.socket === c);
    if (a === "say" && typeof m.text === "string" && m.text.trim()) {
      r.chat.push(c.nick + ": " + m.text.slice(0, 80));
      r.chat = r.chat.slice(-40);
      return sync();
    }
    if (i < 0) return send(c, { error: "illegal" });
    if (a === "revoke" && i === r.host) r.tokens = issue();
    else if (a === "again" && r.g?.turn === -1) {
      r.g = null;
      r.auto = false;
      r.seats = r.seats.map((s) => (s?.takeover ? bot(2) : s));
      for (let s of r.seats) if (human(s)) s.ready = false;
    } else if (!r.g) {
      if (
        a === "bot" &&
        i === r.host &&
        Number.isInteger(m.k) &&
        m.k >= 0 &&
        m.k < r.seats.length &&
        !human(r.seats[m.k]) &&
        Number.isInteger(m.level) &&
        m.level >= -1 &&
        m.level < names.length
      )
        r.seats[m.k] = m.level < 0 ? null : bot(m.level);
      if (a === "ready") r.seats[i].ready = !r.seats[i].ready;
      if (r.seats.every((s) => s?.ready)) {
        r.g = start(r.seats.length);
        r.at = Date.now() + 3000;
      }
    } else if (
      a !== "move" ||
      r.g.turn !== i ||
      Date.now() < r.at ||
      (r.limit > 0 && Date.now() >= r.at + r.limit * 1000) ||
      m.count !== r.g.count ||
      !advance(r, m.i, m.j, false, m.card)
    )
      return send(c, { error: "illegal" });
    sync();
  }
  function connect(c: any) {
    clients.add(c);
    c.alive = true;
    c.on("pong", () => (c.alive = true));
    c.on("error", () => c.terminate());
    c.on("message", (data) => {
      try {
        let m = JSON.parse(data.toString());
        if (m && typeof m === "object") handle(c, m);
      } catch {
        send(c, { error: "illegal" });
      }
    });
    c.on("close", () => {
      clients.delete(c);
      leave(c, true);
      sync();
    });
    sync();
  }
  function tick() {
    let dirty = false;
    for (let r of rooms.values()) {
      for (let [i, s] of r.seats.entries())
        if (s?.until && s.until < Date.now() && !s.takeover) {
          if (!r.g) r.seats[i] = null;
          else {
            s.takeover = true;
            s.level = 2;
          }
          dirty = true;
        }
      let g = r.g;
      if (!g || g.turn < 0) continue;
      let s = r.seats[g.turn],
        cpu = !human(s) || (s.takeover && !s.socket);
      if (
        Date.now() - r.at >=
        (cpu ? 630 : r.limit ? r.limit * 1000 : Infinity)
      ) {
        if (cpu && !s.takeover) {
          const a = decide(g, s.level);
          advance(r, a.i, a.j, false, a.card);
        } else {
          let p = choose(g, cpu ? s.level : 1);
          advance(r, p[0], p.at(-1), !cpu);
        }
        dirty = true;
      }
    }
    if (dirty) sync();
  }
  return { connect, tick, clients };
}
