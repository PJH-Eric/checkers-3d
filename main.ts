import "./style.css";
import { names } from "./shared/ai";
import { start, play, remaining, paths } from "./shared/game";
import { palettes } from "./camps";
import { moveTiming } from "./hops";
import { paint, input, reset, motionEnabled } from "./scene";
import {
  cardSources,
  cardTargets,
  useCard,
  CARD_MS,
  type Card,
} from "./shared/game";
import { decide, type Action } from "./shared/items";
import { hand, showEffect, clearEffect } from "./cards";
let card: Card | null = null,
  target = -1,
  casting = false;
function resetHand() {
  card = null;
  sel = cursor = target = -1;
}
function mySeat() {
  return online ? (room?.me ?? -1) : 0;
}
function canUse() {
  return (
    mode === "play" &&
    !casting &&
    !count &&
    g.turn >= 0 &&
    mySeat() === g.turn &&
    !g.spent[g.turn]
  );
}
function reveal(duration: number) {
  casting = true;
  resetHand();
  showEffect(g.effect.card, name(g.effect.by), duration, () => {
    casting = false;
    if (online) render();
    else turn();
  });
}
let g = start(),
  sel = -1,
  mode = "home",
  since = 0,
  n = 2,
  levels = [0, 1, 2],
  stack = [],
  worker: Worker,
  count = 0,
  cursor = -1;
const ui = document.querySelector("main");
import { pref, defaults, t, read, save, sound } from "./prefs";
const languageKey = "game-island-lang";
const languages = ["zh-Hant", "zh-Hans", "en"];
function languageIndex(code: string | null) {
  const tag = code?.toLowerCase().replaceAll("_", "-") || "";
  if (/^en(-|$)/.test(tag)) return 2;
  if (/^zh-(hans|cn|sg)(-|$)/.test(tag)) return 1;
  return /^zh(-|$)/.test(tag) ? 0 : -1;
}
function setLanguage(index: number, publish = true) {
  pref.lang = index;
  save("prefs", pref);
  if (publish) {
    try {
      localStorage.setItem(languageKey, languages[index]);
    } catch {}
  }
  const url = new URL(location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.set("lang", languages[index]);
    history.replaceState(history.state, "", url);
  }
}
function syncLanguage() {
  let index = -1;
  try {
    index = languageIndex(localStorage.getItem(languageKey));
  } catch {}
  if (index >= 0 && index !== pref.lang) {
    closeChoices();
    setLanguage(index, false);
    render();
  }
}
const requestedLanguage = languageIndex(
  new URLSearchParams(location.search).get("lang"),
);
if (requestedLanguage >= 0) setLanguage(requestedLanguage);
else {
  try {
    const shared = languageIndex(localStorage.getItem(languageKey));
    if (shared >= 0) pref.lang = shared;
  } catch {}
}
window.addEventListener("storage", (e) => {
  if (e.key === languageKey) syncLanguage();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) syncLanguage();
});
const roomy = matchMedia("(min-width:1100px) and (min-aspect-ratio: 3/2)");
roomy.addEventListener("change", () => {
  panel = roomy.matches;
  const summary = ui.querySelector("aside");
  if (summary) summary.hidden = !panel;
});
let panel = roomy.matches,
  popup = "",
  records = read("records", []);
if (!Array.isArray(records)) records = [];
records = records.filter(
  (x) => x && [x.steps, x.rank, x.long].every(Number.isFinite),
);
const analytics = (window as any).GameAnalytics;
function record(k, key) {
  if (k >= 0) analytics?.end({ result: g.rank[0] === k ? "win" : "lose" });
  if (k < 0 || records.some((r) => r.key === key)) return;
  records.unshift({
    ...g.stats[k],
    rank: g.rank.indexOf(k) + 1,
    key,
    players: g.seats.length,
    online,
  });
  save("records", records);
  sound(880);
}
function medals() {
  return (
    "<p>" +
    [
      records.some((x) => x.rank === 1) ? "★ " + t("首勝") : "",
      records.some((x) => x.long >= 4) ? "★ " + t("四連跳") : "",
    ].join(" ") +
    "</p>"
  );
}
const themes = ["胡桃木", "糖果", "星空", "大理石"];
const theme = () => selector("theme", t(themes[pref.theme]));
function selector(id: string, label: string) {
  return (
    '<button class="selectTrigger" id="' +
    id +
    '" aria-haspopup="listbox" aria-expanded="false">' +
    label +
    "</button>"
  );
}
function choices(id: string): [string, string][] {
  if (id === "lang")
    return ["繁體中文", "简体中文", "English"].map((label, i) => [
      "lang" + i,
      label,
    ]);
  if (id === "theme")
    return themes.map((label, i) => ["choice:theme:" + i, t(label)]);
  if (id === "num")
    return [2, 3].map((value) => ["choice:num:" + value, value + " P"]);
  if (id === "limit")
    return [0, 15, 30, 60].map((value) => [
      "choice:limit:" + value,
      value ? value + "s" : "∞",
    ]);
  if (id.startsWith("botSelect:"))
    return [
      ["bot:" + id.split(":")[1] + ":-1", "×"],
      ...names.map(
        (label, i) =>
          ["bot:" + id.split(":")[1] + ":" + i, t(label)] as [string, string],
      ),
    ];
  if (id.startsWith("level"))
    return names.map((label, i) => ["choice:" + id + ":" + i, t(label)]);
  return Array.from({ length: id === "quality" ? 3 : 6 }, (_, i) => [
    "choice:" + id + ":" + i,
    String(i + (id === "quality" ? 1 : 0)),
  ]);
}
let choiceMenu: HTMLElement;
function closeChoices() {
  if (!choiceMenu) return;
  const trigger = document.getElementById(choiceMenu.dataset.trigger);
  trigger?.setAttribute("aria-expanded", "false");
  choiceMenu.remove();
  choiceMenu = null;
  trigger?.focus({ preventScroll: true });
}
function openChoices(id: string) {
  if (choiceMenu?.dataset.trigger === id) {
    closeChoices();
    return;
  }
  closeChoices();
  const trigger = document.getElementById(id);
  if (!trigger) return;
  const menu = document.createElement("div");
  menu.className = "choiceMenu";
  menu.dataset.trigger = id;
  menu.setAttribute("role", "listbox");
  const current =
    id === "num"
      ? n
      : id === "limit"
        ? limit
        : id.startsWith("level")
          ? levels[+id.at(-1)]
          : id.startsWith("botSelect:")
            ? (room.seats[+id.split(":")[1]]?.level ?? -1)
            : pref[id];
  for (const [key, label] of choices(id)) {
    const option = document.createElement("button");
    option.id = key;
    option.type = "button";
    option.role = "option";
    option.textContent = label;
    const value = key.startsWith("lang") ? +key.at(-1) : +key.split(":").at(-1);
    option.setAttribute("aria-selected", String(current === value));
    option.onclick = () => {
      closeChoices();
      action(key);
    };
    menu.append(option);
  }
  document.body.append(menu);
  choiceMenu = menu;
  trigger.setAttribute("aria-expanded", "true");
  const r = trigger.getBoundingClientRect();
  const width = Math.min(innerWidth - 16, Math.max(150, r.width));
  menu.style.width = width + "px";
  menu.style.left =
    Math.max(8, Math.min(r.left, innerWidth - width - 8)) + "px";
  const below = innerHeight - r.bottom - 8,
    above = r.top - 8;
  menu.style.maxHeight = Math.max(48, Math.max(below, above) - 4) + "px";
  menu.style.top =
    (below >= menu.offsetHeight || below >= above
      ? r.bottom + 4
      : Math.max(8, r.top - menu.offsetHeight - 4)) + "px";
  (
    menu.querySelector<HTMLElement>('[aria-selected="true"]') ||
    menu.querySelector<HTMLElement>("button")
  )?.focus({ preventScroll: true });
}
document.addEventListener("pointerdown", (e) => {
  if (
    choiceMenu &&
    e.target instanceof Element &&
    !choiceMenu.contains(e.target) &&
    e.target.id !== choiceMenu.dataset.trigger
  )
    closeChoices();
});
window.addEventListener("resize", closeChoices);
const labels = {
  quality: "畫質",
  hints: "落子提示",
  assist: "色彩輔助",
  quiet: "減少動態",
  rotate: "自動轉向",
  vibrate: "震動",
  music: "背景音樂",
  mvol: "音樂音量",
  fx: "音效",
  vol: "音效音量",
  chat: "大廳聊天",
};
let previousPopup = "";
function modal() {
  if (popup) previousPopup = popup;
  if (!popup) return "";
  let content =
    popup === "settings"
      ? selector(
          "theme",
          "<span>" +
            t("主題") +
            "</span><span>" +
            t(themes[pref.theme]) +
            "</span>",
        ) +
        Object.entries(labels)
          .map(([k, v]) =>
            typeof pref[k] === "boolean"
              ? '<button id="' +
                k +
                '" role="switch" aria-checked="' +
                pref[k] +
                '">' +
                t(v) +
                '<i aria-hidden="true"></i></button>'
              : selector(
                  k,
                  "<span>" +
                    t(v) +
                    "</span><span>" +
                    (pref[k] + (k === "quality" ? 1 : 0)) +
                    "</span>",
                ),
          )
          .join("") +
        btn("defaults", "恢復預設")
      : popup === "lang"
        ? ["繁體中文", "简体中文", "English"]
            .map((v, i) => btn("lang" + i, v, pref.lang === i ? "primary" : ""))
            .join("")
        : popup === "records"
          ? !records.length
            ? t("還沒有對局紀錄")
            : medals() +
              records.filter((x) => x.rank === 1).length +
              t("勝") +
              " · " +
              t("最長") +
              " " +
              Math.max(0, ...records.map((x) => x.long)) +
              records
                .slice(0, 20)
                .map(
                  (x) =>
                    "<p>#" +
                    x.rank +
                    " · " +
                    x.steps +
                    t("步") +
                    " · " +
                    x.long +
                    t("跳") +
                    "</p>",
                )
                .join("") +
              btn("clear", "清除")
          : "<p>" +
            t("選自己的棋子，將全部 15 顆送到對面。") +
            '</p><div class="diagram">● → ◌　　● ↷ ● ◌</div><p>' +
            t("走到相鄰空格，或跳過一顆棋。選綠色終點可連跳。") +
            "</p><p>" +
            t("每局只能用一張卡，出卡後立即換手，不能悔回出卡前。") +
            "</p><p>" +
            t(
              "兔子移動自己的棋子，烏龜移動未完賽對手的棋子。只能移到該棋子的起始營、目標營或中立區域空格。",
            ) +
            "</p><p>" +
            t("起點有圓、三角或方形標記，目標是對面的同色旗幟。") +
            "</p><p>" +
            t(
              "亮黃圈的棋子可以走。長按放大，滑動選棋，放開確認。雙指或滾輪縮放，放大後拖曳移動，雙擊重置。",
            ) +
            "</p>";
  return (
    '<div class=shade><article role="dialog" aria-labelledby="dialog-title" aria-modal="true" class="' +
    popup +
    '">' +
    '<div class="modalTop"><h2 id="dialog-title">' +
    t(
      { settings: "設定", help: "怎麼玩", lang: "語言", records: "戰績" }[
        popup
      ],
    ) +
    "</h2>" +
    icon("close") +
    '</div><div class="modalBody">' +
    content +
    "</div></article></div>"
  );
}
const icons = {
  exit: ["首頁", "M14.5 5 7.5 12l7 7"],
  close: ["關閉", "M6 6l12 12M18 6 6 18"],
  settings: [
    "設定",
    "M9 4l1-2h4l1 2 2 1 2-.3 2.3 3.8-1.6 2V13l1.6 2.4-2.3 3.8-2.4-.4-1.6 1.1-1 2.1h-4l-1-2.1-1.7-1.1-2.3.4-2.3-3.8L4.2 13v-2.5l-1.5-2L5 4.7 7.4 5Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  ],
  reset: [
    "鏡頭回正",
    "M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  ],
  panel: ["對局資訊", "M3 4h18v16H3zM10 4v16M6 8h1m-1 4h1m-1 4h1"],
  toggleChat: [
    "聊天",
    "M4 4h16q2 0 2 2v10q0 2-2 2H9l-5 4v-4q-2 0-2-2V6q0-2 2-2zM7 9h10M7 13h6",
  ],
};
function icon(id: keyof typeof icons) {
  const [key, path] = icons[id];
  return (
    '<button class="icon" id="' +
    id +
    '" title="' +
    t(key) +
    '" aria-label="' +
    t(key) +
    '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
    path +
    '"/></svg></button>'
  );
}
const btn = (id, label, cls = "") =>
  '<button id="' + id + '" class="' + cls + '">' + t(label) + "</button>";

function name(i) {
  if (online && room) return esc(room.seats[i]?.name) + " P" + (i + 1);
  return i ? "CPU " + i + " · " + t(names[levels[i]]) : t("你");
}
function clockText() {
  if (!room.limit) return "∞";
  const elapsed = Math.max(0, Date.now() + offset - room.at);
  return Math.max(0, Math.ceil(room.limit - elapsed / 1000)) + "s";
}
function render() {
  if (mode !== "play") {
    resetHand();
    clearEffect();
    casting = false;
  }
  const colors = palettes[pref.theme];
  const scrollTarget = popup ? ".shade ." + popup + " .modalBody" : ".lobby";
  let scroll = ui.querySelector(scrollTarget)?.scrollTop || 0;
  let home = mode === "home",
    setup = mode === "setup";
  document.body.classList.toggle("home", home || setup);
  document.body.dataset.screen = mode;
  let view =
    mode === "lobby"
      ? networkView()
      : home
        ? "<article><small>✦　CHINESE CHECKERS</small><h1>" +
          (pref.lang === 2 ? "3D Chinese <br>Checkers" : t("3D 跳棋")) +
          "</h1>" +
          btn("solo", "一個人玩", "primary") +
          btn("online", "跟別人玩") +
          btn("help", "怎麼玩") +
          btn("records", "戰績") +
          '<div class="links"><a href="https://pjh-eric.github.io/game-lobby/">‹ ' +
          t("遊戲大廳") +
          '</a><a href="https://portaly.cc/pjh-eric/support" target="_blank" rel="noopener noreferrer">♥ ' +
          t("贊助") +
          "</a></div>" +
          "</article>"
        : setup
          ? "<article><h2>" +
            t("單機設定") +
            "</h2>" +
            theme() +
            selector("num", n + " P") +
            levels
              .slice(1, n)
              .map((l, k) =>
                selector(
                  "level" + (k + 1),
                  "CPU " + (k + 1) + " · " + t(names[l]),
                ),
              )
              .join("") +
            btn("start", "開始", "primary") +
            btn("exit", "首頁") +
            "</article>"
          : g.turn < 0
            ? "<article data-result-image><h2>" +
              t("對局結果") +
              "</h2>" +
              g.rank
                .map(
                  (k, i) =>
                    "<p>#" +
                    (i + 1) +
                    "　" +
                    name(k) +
                    "</p><p class=metrics>" +
                    "<span>" +
                    g.stats[k].steps +
                    t("步") +
                    "</span><span>" +
                    g.stats[k].jumps +
                    t("跳") +
                    "</span><span>" +
                    t("最長") +
                    " " +
                    g.stats[k].long +
                    "</span><span>" +
                    Math.round(g.stats[k].time / 1000) +
                    "s</span></p>",
                )
                .join("") +
              (online
                ? (room.me >= 0 ? btn("again", "回到房間") : "") +
                  btn("leave", "離開房間")
                : btn("start", "再來一局", "primary") +
                  btn("solo", "回到房間")) +
              btn("exit", "首頁") +
              "<div data-result-share></div></article>"
            : "<header>" +
              icon("exit") +
              '<b style="color:' +
              colors[g.turn] +
              '">◉</b><span class="turn">' +
              t("輪到") +
              " " +
              name(g.turn) +
              "</span>" +
              (online
                ? "<span id=clock>" +
                  clockText() +
                  "</span>" +
                  (room.auto
                    ? "<span class=timeout>" + t("逾時代走") + "</span>"
                    : "")
                : btn("undo", "悔棋")) +
              icon("reset") +
              icon("panel") +
              "</header><aside " +
              (panel ? "" : "hidden") +
              ">" +
              g.seats
                .map(
                  (_, i) =>
                    '<p style="color:' +
                    colors[i] +
                    '">' +
                    ["● ", "▲ ", "■ "][i] +
                    "<span>" +
                    name(i) +
                    "</span>" +
                    (g.rank.includes(i)
                      ? "#" + (g.rank.indexOf(i) + 1)
                      : remaining(g, i)) +
                    "</p>",
                )
                .join("") +
              "</aside>" +
              (count ? "<strong>" + count + "</strong>" : "");
  document.documentElement.lang = languages[pref.lang];
  document.title = t("3D 跳棋");
  document.body.dataset.theme = String(pref.theme);
  let focus = document.activeElement as HTMLInputElement,
    draft = focus?.value,
    pos = focus?.selectionStart;
  const hasHand =
    mode === "play" &&
    g.turn >= 0 &&
    mySeat() >= 0 &&
    !g.rank.includes(mySeat());
  document.body.classList.toggle("has-hand", hasHand);
  ui.innerHTML =
    view +
    (hasHand ? hand(card, sel, target, g.spent[mySeat()], canUse()) : "") +
    (online && room ? roomChat() : "") +
    "<nav>" +
    (online && mode === "play" ? "<small id=lag>" + lag + " ms</small>" : "") +
    selector("lang", ["繁", "简", "EN"][pref.lang]) +
    icon("settings") +
    "</nav>" +
    modal();
  if (!popup && focus?.tagName === "INPUT") {
    let el = document.getElementById(focus.id) as HTMLInputElement;
    if (el) {
      el.focus();
      el.value = draft;
      el.setSelectionRange(pos, pos);
    }
  }
  let box = ui.querySelector(scrollTarget);
  if (box) box.scrollTop = scroll;
  if (popup) {
    for (const child of ui.children)
      if (child instanceof HTMLElement && !child.classList.contains("shade"))
        child.inert = true;
    const next =
      (focus?.closest(".modalBody")
        ? document.getElementById(focus.id)
        : null) || ui.querySelector<HTMLElement>("#close");
    next?.focus({ preventScroll: true });
  }
  if (!popup && focus?.id === "close")
    document.getElementById(previousPopup)?.focus({ preventScroll: true });
  if (chat.isEnabled() !== pref.chat) chat.setEnabled(pref.chat);
  chat.refresh();
  document
    .querySelector("#stage")
    .setAttribute("data-board", JSON.stringify(g.b));
  paint(
    g,
    sel,
    pref.hints,
    home || setup,
    cursor,
    card,
    target,
    mode === "play" && !count && !casting && mySeat() === g.turn,
  );
  if (mode === "play" && !online && ui.querySelector("#undo"))
    (ui.querySelector("#undo") as HTMLButtonElement).disabled =
      casting || !stack.length;
}
function turn() {
  if (g.turn === -1) {
    record(0, "local" + Date.now());
  }
  if (!g.turn) {
    sound(550);
    if (pref.vibrate) navigator.vibrate?.(30);
  }
  since = Date.now();
  sel = cursor = -1;
  render();
  if (g.turn > 0) {
    let old = g;
    worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    const finishMove = (p: Action) => {
      if (old !== g) return;
      worker.terminate();
      setTimeout(
        () => {
          if (old === g) move(p.i, p.j, p.card);
        },
        Math.max(
          0,
          Math.max(
            470,
            motionEnabled() && !g.effect && g.last.length > 1
              ? moveTiming(g.last).duration
              : 0,
          ) -
            Date.now() +
            since,
        ),
      );
    };
    worker.onmessage = ({ data }) => finishMove(data);
    worker.onerror = (event) => {
      event.preventDefault();
      if (old === g) finishMove(decide(g, levels[g.turn]));
    };
    worker.postMessage({ g, level: levels[g.turn] });
  }
}
function action(id) {
  if (casting && id !== "exit") return;
  if (
    id === "lang" ||
    id === "theme" ||
    id === "num" ||
    id === "limit" ||
    id === "quality" ||
    id === "mvol" ||
    id === "vol" ||
    id.startsWith("level") ||
    id.startsWith("botSelect:")
  ) {
    openChoices(id);
    return;
  }
  if (id.startsWith("choice:")) {
    const [, key, raw] = id.split(":");
    const value = Number(raw);
    if (key === "num") n = value;
    else if (key === "limit") limit = value;
    else if (key.startsWith("level")) levels[+key.at(-1)] = value;
    else pref[key] = value;
    save("prefs", pref);
    render();
    return;
  }
  if (["exit", "solo", "start", "leave", "again"].includes(id)) {
    clearEffect();
    casting = false;
    resetHand();
  }
  if (id === "rabbit" || id === "turtle") {
    opened = false;
    if (!roomy.matches) panel = false;
    if (!canUse()) return;
    resetHand();
    card = id;
    sound(620);
    render();
    return;
  }
  if (id === "cancelCard") {
    resetHand();
    render();
    return;
  }
  if (id === "cast") {
    if (canUse() && card && cardTargets(g, card, sel).has(target))
      move(sel, target, card);
    return;
  }
  if (id === "panel") {
    panel = !panel;
    if (panel) opened = false;
  }
  if (id === "toggleChat") panel = false;
  if (net(id)) return;
  if (["settings", "lang", "records", "help"].includes(id)) popup = id;
  if (id === "close") popup = "";
  if (id === "clear") {
    records = [];
    save("records", []);
  }
  if (/^lang\d/.test(id)) {
    setLanguage(+id.at(-1));
    popup = "";
  }
  if (id === "defaults") Object.assign(pref, defaults, { lang: pref.lang });
  if (Object.hasOwn(labels, id) && typeof pref[id] === "boolean")
    pref[id] = !pref[id];
  save("prefs", pref);
  if (id === "reset") return reset(online ? g.seats[room?.me] || 0 : 0);
  if (!online && id === "undo" && stack.length && !count && g.turn >= 0) {
    worker?.terminate();
    resetHand();
    g = stack.pop();
    return turn();
  }
  if (["exit", "solo", "start"].includes(id)) {
    worker?.terminate();
    analytics?.reset();
    mode = id === "exit" ? "home" : id === "solo" ? "setup" : "play";
    g = start(mode === "home" ? 2 : n);
    stack = [];
    sel = cursor = -1;
    count = 0;
    reset();
    if (mode === "play") {
      analytics?.start({
        mode: "ai",
        players: n,
        difficulty: String(levels[1]),
      });
      count = 3;
      let old = g;
      let timer = setInterval(() => {
        if (old !== g) return clearInterval(timer);
        sound(330);
        if (--count) render();
        else {
          clearInterval(timer);
          turn();
        }
      }, 1000);
    }
  }
  render();
}
ui.onclick = (e) => {
  let id = (e.target as HTMLElement).id;
  if (id) action(id);
};
function move(i, j, item?: Card) {
  if (online) {
    send({ a: "move", i, j, card: item, count: g.count });
    return;
  }
  const before = !g.turn && !item ? structuredClone(g) : null;
  if (item) {
    if (!useCard(g, item, i, j, Date.now() - since)) return;
    stack = [];
    reveal(CARD_MS);
    render();
  } else if (play(g, i, j, Date.now() - since)) {
    if (before) stack.push(before);
    turn();
  }
}
function pick(j) {
  if (
    mode !== "play" ||
    g.turn !== (online ? room?.me : 0) ||
    g.turn < 0 ||
    count
  )
    return;
  if (casting || popup) return;
  if (!roomy.matches) panel = false;
  if (card) {
    if (!canUse()) return;
    if (sel >= 0 && cardTargets(g, card, sel).has(j)) target = j;
    else {
      target = -1;
      sel = sel !== j && cardSources(g, card).includes(j) ? j : -1;
    }
    cursor = -1;
    sound(target < 0 ? 420 : 650);
    render();
    return;
  }
  if (sel >= 0 && paths(g.b, sel).has(j)) move(sel, j);
  else {
    sound();
    sel = j !== sel && g.b[j] === g.turn ? j : -1;
    render();
  }
}
input(pick);
document.ondblclick = (e) => {
  if ((e.target as HTMLElement).tagName === "CANVAS") action("reset");
};
document.onkeydown = (e) => {
  if (choiceMenu) {
    if (e.key === "Escape" || e.key === "Tab") {
      closeChoices();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const options = Array.from(choiceMenu.querySelectorAll("button"));
      const i = options.indexOf(document.activeElement as HTMLButtonElement);
      options[
        (i + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length
      ]?.focus();
    }
    return;
  }
  if ((e.target as HTMLElement)?.tagName === "INPUT") {
    if (e.key === "Enter" && (e.target as HTMLElement).id === "msg") net("say");
    return;
  }
  if (popup) {
    if (e.key === "Tab") {
      const buttons = Array.from(
        ui.querySelectorAll<HTMLButtonElement>(".shade button"),
      );
      const current = buttons.indexOf(
        document.activeElement as HTMLButtonElement,
      );
      if (
        (current === 0 && e.shiftKey) ||
        (current === buttons.length - 1 && !e.shiftKey)
      ) {
        e.preventDefault();
        buttons[e.shiftKey ? buttons.length - 1 : 0].focus();
      }
    }
    if (e.key === "Escape") action("close");
    return;
  }
  if (opened && online && room) {
    if (e.key === "Escape") action("toggleChat");
    return;
  }
  if (mode !== "play" || count || g.turn < 0 || casting) return;
  const deck = ui.querySelector<HTMLDetailsElement>("details.hand");
  if (deck?.open && e.key === "Escape") {
    deck.open = false;
    deck.querySelector("summary").focus();
    return;
  }
  if (
    e.target instanceof Element &&
    e.target.closest("details.hand") &&
    (e.key === "Enter" || e.key === " ")
  )
    return;
  if (card && e.key === "Escape") {
    action("cancelCard");
    return;
  }
  if (
    card &&
    e.key === "Enter" &&
    target >= 0 &&
    cursor < 0 &&
    (e.target as HTMLElement).tagName !== "BUTTON"
  ) {
    action("cast");
    return;
  }
  if (e.key === "Escape") pick(-1);
  if (e.key === "u") action("undo");
  if (e.key === "r") action("reset");
  if (e.key.startsWith("Arrow")) {
    let a = card
      ? sel < 0
        ? cardSources(g, card)
        : [...cardTargets(g, card, sel).keys()]
      : sel < 0
        ? g.b.flatMap((v, i) => (v === g.turn ? [i] : []))
        : [...paths(g.b, sel).keys()];
    if (!a.length) return;
    cursor =
      a[
        (a.indexOf(cursor) + (/Left|Up/.test(e.key) ? -1 : 1) + a.length) %
          a.length
      ];
    render();
  }
  if (e.key === "Enter" && cursor >= 0) {
    e.preventDefault();
    pick(cursor);
    cursor = -1;
  }
};
import { endpoints } from "./config";
let online = false,
  ws: WebSocket,
  room,
  rooms = [],
  nick = read("nick", "Guest"),
  title = "",
  limit = 30,
  offset = 0,
  lag = 0,
  notice = "",
  opened = false,
  invite = location.hash.slice(1).split("/"),
  session = "";
let backend = 0,
  failures = 0;
function pinnedBackend() {
  if (invite[3] === "backup" && endpoints.length > 1) return 1;
  if (invite[3] === "primary") return 0;
  if (session && !invite[0]) {
    try {
      return sessionStorage.starBackend === "1" && endpoints.length > 1 ? 1 : 0;
    } catch {}
  }
  return undefined;
}

try {
  session = sessionStorage.starKey || "";
} catch {}
function remember(key) {
  session = key;
  try {
    sessionStorage.starKey = key;
    sessionStorage.starBackend = String(backend);
  } catch {}
}
function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}
function send(m) {
  if (ws?.readyState === 1) {
    if (["create", "join", "quick", "leave"].includes(m.a))
      analytics?.roomRequest({ ...m, type: m.a === "quick" ? "join" : m.a });
    ws.send(JSON.stringify(m));
  }
}
const chat = (window as any).LobbyChat.create({
  game: "star",
  active: () => online && !room,
  lang: () => ["zh-TW", "zh-CN", "en"][pref.lang],
  getName: () => nick,
  setName: (v) => (nick = v),
  join: (name) => send({ type: "lobbychat", op: "join", name }),
  leave: () => send({ type: "lobbychat", op: "leave" }),
  send: (text, name) => send({ type: "lobbychat", op: "send", name, text }),
  joinRoom: (id) => net("join:" + id),
});
function connect() {
  online = true;
  mode = "lobby";
  notice = "連線中";
  render();
  backend = pinnedBackend() ?? backend;
  let socket = (ws = new WebSocket(endpoints[backend]));
  let openedSocket = false;
  const timeout = setTimeout(
    () => {
      if (socket.readyState === WebSocket.CONNECTING) socket.close();
    },
    backend === 0 ? 15000 : 6000,
  );
  socket.onopen = () => {
    if (socket !== ws) return;
    clearTimeout(timeout);
    openedSocket = true;
    failures = 0;
    notice = "";
    if (session && !invite[0]) send({ a: "resume", key: session });
    chat.setConnected(true);
    render();
  };
  socket.onclose = () => {
    clearTimeout(timeout);
    if (socket !== ws) return;
    chat.setConnected(false);
    if (online) {
      if (
        !openedSocket &&
        ++failures >= 1 &&
        endpoints.length > 1 &&
        !invite[0]
      ) {
        if (session) remember("");
        backend = (backend + 1) % endpoints.length;
        failures = 0;
      }
      notice = "重新連線中";
      rooms = [];
      room = null;
      mode = "lobby";
      count = 0;
      render();
      setTimeout(() => {
        if (online && ws === socket) connect();
      }, 2200);
    }
  };
  socket.onmessage = (e) => {
    if (socket !== ws || !online) return;
    let m = JSON.parse(e.data);
    if (m.type === "lobbychat") {
      if (m.op === "msg") chat.add(m.msg);
      else if (m.op === "history") chat.history(m.history, m.online);
      else if (m.op === "online") chat.online(m.online);
      else chat.error(m.code);
      return;
    }
    if (m.pong) {
      lag = Date.now() - m.pong;
      let el = document.querySelector("#lag");
      if (el) el.textContent = lag + " ms";
      return;
    }
    if (m.key) {
      remember(m.key);
      return;
    }
    if (m.error) {
      analytics?.roomResponse("error", false);
      if (m.error === "illegal") resetHand();
      notice = { closed: "房間已關閉", expired: "已失效", illegal: "無效操作" }[
        m.error
      ];
      if (m.error !== "illegal") {
        remember("");
        room = null;
        mode = "lobby";
        count = 0;
      }
    }
    if (m.rooms) {
      rooms = m.rooms;
      if (room) {
        mode = "lobby";
        room = null;
        remember("");
        count = 0;
        g = start();
        sel = -1;
      }
    }
    if (m.room) {
      let old = room;
      room = m.room;
      analytics?.roomResponse("room", room.id);
      if (room.g?.count === 0 && room.me >= 0)
        analytics?.start(
          { mode: "online", players: room.g.seats.length },
          room.id + room.at,
        );
      notice = "";
      offset = room.now - Date.now();
      if (!old) {
        opened = false;
        pref.theme = room.theme;
        invite = [];
        history.replaceState(null, "", location.pathname);
      }
      if (room.g) {
        const changed = !old?.g || room.g.count !== g.count;
        if (changed) {
          resetHand();
          sel = cursor = -1;
          sound(510);
          if (pref.vibrate && room.g.turn === room.me && room.me >= 0)
            navigator.vibrate?.(30);
        }
        g = room.g;
        if (g.turn === -1) record(room.me, room.id + room.at);
        mode = "play";
        count =
          g.count === 0
            ? Math.max(0, Math.ceil((room.at - room.now) / 1000))
            : 0;
        if (changed && g.effect && room.at > room.now)
          reveal(room.at - room.now);
        if (!old?.g && pref.rotate) reset(g.seats[room.me] || 0);
      } else {
        mode = "lobby";
        count = 0;
      }
    }
    render();
  };
}
setInterval(() => {
  if (online) send({ a: "ping", time: Date.now() });
}, 5000);
setInterval(() => {
  if (!online || !room?.g || g.turn < 0 || casting) return;
  let left = (room.at - Date.now() - offset) / 1000,
    c = g.count === 0 ? Math.max(0, Math.ceil(left)) : 0;
  if (count !== c) {
    count = c;
    sound();
    render();
  }
  let clock = document.querySelector("#clock");
  if (clock) {
    const value = clockText();
    if (room.limit && parseInt(value) <= 10 && clock.textContent !== value)
      sound(280);
    clock.textContent = value;
  }
}, 150);
function net(id) {
  let [a, k, level] = id.split(":");
  if (id === "online") {
    g = start();
    connect();
    return true;
  }
  if (!online) return false;
  if (a === "exit") {
    send({ a: "leave" });
    online = false;
    ws.close();
    chat.setConnected(false);
    room = null;
    opened = false;
    remember("");
    notice = "";
    invite = [];
    history.replaceState(null, "", location.pathname);
    return false;
  }
  if (a === "leave") {
    send({ a });
    remember("");
    return true;
  }
  if (a === "limit") limit = { 0: 15, 15: 30, 30: 60, 60: 0 }[limit];
  if (a === "copy") {
    if (!navigator.clipboard) {
      notice = "複製失敗";
      render();
      return true;
    }
    navigator.clipboard
      .writeText(
        location.href.split("#")[0] +
          "#" +
          room.id +
          "/" +
          k +
          "/" +
          room.tokens[k] +
          "/" +
          (backend === 1 ? "backup" : "primary"),
      )
      .then(() => {
        notice = "已複製";
        render();
      })
      .catch(() => {
        notice = "複製失敗";
        render();
      });
  }
  if (a === "toggleChat") opened = !opened;
  if (a === "say" || a === "gg") {
    let el = ui.querySelector("input#msg") as HTMLInputElement;
    send({ a: "say", text: a === "gg" ? t("好棋") : el.value });
    el.value = "";
    return true;
  }
  if (
    [
      "quick",
      "join",
      "watch",
      "create",
      "ready",
      "again",
      "bot",
      "revoke",
      "accept",
    ].includes(a)
  ) {
    save("nick", nick);
    send({
      a: a === "accept" ? invite[1] : a,
      id: a === "accept" ? invite[0] : k,
      token: a === "accept" ? invite[2] : undefined,
      k: +k,
      level: +level,
      name: nick,
      n,
      limit,
      title,
      theme: pref.theme,
    });
    return true;
  }
  return false;
}
function networkView() {
  let top =
    "<header>" +
    icon("exit") +
    " <span id=lag>" +
    lag +
    " ms</span> " +
    t(notice) +
    "</header>";
  if (!room)
    return (
      top +
      '<article class="lobby"><h2>' +
      t("跟別人玩") +
      '</h2><input id=nick maxlength=16 value="' +
      esc(nick) +
      '">' +
      (invite[0]
        ? btn(
            "accept",
            t(invite[1] === "watch" ? "觀戰" : "加入") + " " + esc(invite[0]),
            "primary",
          )
        : "") +
      btn("quick", "快速加入", "primary") +
      '<input id=title maxlength=24 placeholder="' +
      t("房名") +
      '" value="' +
      esc(title) +
      '">' +
      selector("num", n + " P") +
      selector("limit", limit ? limit + "s" : "∞") +
      theme() +
      btn("create", "開房") +
      "<h3 class=roomListTitle>" +
      t("房間列表") +
      "</h3>" +
      (rooms.length
        ? ""
        : "<p class=roomEmpty>" +
          t(
            ws?.readyState === WebSocket.OPEN
              ? "目前沒有房間，開房邀請好友吧"
              : "連線中",
          ) +
          "</p>") +
      rooms
        .map(
          (r) =>
            '<p class="seat"><span>' +
            esc(r.title) +
            "</span>" +
            r.taken +
            "/" +
            r.n +
            " " +
            t(r.active ? "對局中" : "等待中") +
            "</p>" +
            (r.taken < r.n && !r.active ? btn("join:" + r.id, "加入") : "") +
            btn(
              "watch:" + r.id,
              "觀戰",
              r.taken < r.n && !r.active ? "" : "wide",
            ),
        )
        .join("") +
      "</article>"
    );
  return (
    top +
    '<article class="lobby waiting"><h2>' +
    esc(room.title) +
    "</h2>" +
    room.seats
      .map(
        (s, i) =>
          "<p class=seat><b>P" +
          (i + 1) +
          "</b><span>" +
          (s
            ? esc(s.name) +
              (s.ready ? " ✓" : "") +
              (s.offline ? " ○" : "") +
              (s.level != null ? " " + t(names[s.level]) : "")
            : "—") +
          "</span></p>" +
          (room.me === room.host && (!s || s.level != null)
            ? "<div class=bots>" +
              selector(
                "botSelect:" + i,
                s?.level != null ? t(names[s.level]) : "CPU",
              ) +
              "</div>"
            : ""),
      )
      .join("") +
    (room.me >= 0 ? btn("ready", "準備好", "primary") : t("觀戰")) +
    (room.tokens
      ? btn("copy:join", "邀請") +
        btn("copy:watch", "觀戰連結") +
        btn("revoke", "撤銷重發", "wide")
      : "") +
    btn("leave", "離開房間") +
    "</article>"
  );
}
function roomChat() {
  return (
    "<footer>" +
    (opened
      ? "<section>" +
        room.chat.map(esc).join("<br>") +
        "</section><input id=msg maxlength=80>" +
        btn("say", "送出") +
        btn("gg", "好棋")
      : "") +
    icon("toggleChat") +
    "</footer>"
  );
}
ui.oninput = (e) => {
  let el = e.target as HTMLInputElement;
  if (el.id === "nick") nick = el.value;
  if (el.id === "title") title = el.value;
};
if (invite[0] || session) connect();
else {
  history.pushState({ home: true }, "", location.href);
  window.onpopstate = () => {
    if (popup || mode !== "home") {
      history.pushState({ home: true }, "", location.href);
      action(popup ? "close" : "exit");
    } else location.assign("https://pjh-eric.github.io/game-lobby/");
  };
}

render();
