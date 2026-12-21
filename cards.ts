import { type Card, CARD_MS } from "./shared/game";
import { pref, t, sound } from "./prefs";
import "./cards.css";
const title = (card: Card) => t(card === "rabbit" ? "兔子卡" : "烏龜卡");
const art = (card: Card) =>
  '<i role="img" aria-label="' +
  title(card) +
  '" class="art ' +
  card +
  '">' +
  (pref.lang ? "<span>" + title(card) + "</span>" : "") +
  "</i>";
export function hand(
  card: Card | null,
  sel: number,
  target: number,
  spent: Card | null,
  enabled: boolean,
) {
  if (spent)
    return '<div class="hand spent">' + art(spent) + t("已使用") + "</div>";
  if (!card)
    return (
      '<details class="hand"><summary>' +
      t("道具卡") +
      '</summary><div class="choices">' +
      (["rabbit", "turtle"] as Card[])
        .map(
          (key) =>
            '<button id="' +
            key +
            '" ' +
            (enabled ? "" : "disabled") +
            ">" +
            art(key) +
            "</button>",
        )
        .join("") +
      "<small>" +
      t("每局二選一") +
      "</small></div></details>"
    );
  const instruction =
    sel < 0
      ? t(card === "rabbit" ? "選自己的棋子" : "選對手的棋子")
      : target < 0
        ? t("選亮起的空格")
        : t("出卡即換手，不可悔棋");
  return (
    '<div class="hand aim">' +
    art(card) +
    '<div aria-live="polite"><div>' +
    instruction +
    "</div></div><div>" +
    (target < 0
      ? ""
      : '<button class="primary" id="cast">' + t("確認出卡") + "</button>") +
    '<button id="cancelCard">' +
    t("取消") +
    "</button></div></div>"
  );
}
let timer: number;
export function clearEffect() {
  clearTimeout(timer);
  document.getElementById("spell")?.remove();
}
export function showEffect(
  card: Card,
  actor: string,
  duration: number,
  done: () => void,
) {
  clearEffect();
  const layer = document.createElement("div");
  layer.id = "spell";
  layer.setAttribute("role", "status");
  layer.className =
    card +
    (pref.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches
      ? " still"
      : "");
  layer.style.setProperty("--duration", Math.min(CARD_MS, duration) + "ms");
  layer.innerHTML =
    '<div class="orbit"></div>' +
    Array.from(
      { length: 26 },
      (_, i) =>
        '<i class="spark" style="--angle:' +
        i * 137.5 +
        "deg;--reach:" +
        (24 + (i % 6) * 7) +
        'vmax"></i>',
    ).join("") +
    '<div class="reveal">' +
    art(card) +
    "<div>" +
    actor +
    "</div></div>";
  document.body.append(layer);
  sound(card === "rabbit" ? 740 : 247);
  timer = window.setTimeout(() => {
    clearEffect();
    done();
  }, duration);
}
