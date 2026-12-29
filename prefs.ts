export function read(k, d) {
  try {
    return JSON.parse(localStorage.getItem("star1:" + k)) ?? d;
  } catch {
    return d;
  }
}
export function save(k, v) {
  try {
    localStorage.setItem("star1:" + k, JSON.stringify(v));
  } catch {}
}
export const defaults = {
  lang: 0,
  theme: 0,
  quality: 1,
  hints: true,
  assist: false,
  quiet: false,
  rotate: true,
  vibrate: true,
  music: false,
  fx: true,
  mvol: 2,
  vol: 3,
  chat: true,
};
export const pref = { ...defaults };
const stored = read("prefs", {});
for (const field of Object.keys(defaults)) {
  const value = stored?.[field];
  if (typeof defaults[field] === "boolean") {
    if (typeof value === "boolean") pref[field] = value;
  } else if (
    Number.isInteger(value) &&
    value >= 0 &&
    value <= ({ lang: 2, theme: 3, quality: 2 }[field] ?? 5)
  )
    pref[field] = value;
}
const dict = `3D 跳棋|3D 跳棋|3D Chinese Checkers
幼幼班|幼幼班|Junior
簡單|简单|Easy
普通|普通|Normal
困難|困难|Hard
神話|神话|Mythic
兔子卡|兔子卡|Rabbit
烏龜卡|乌龟卡|Turtle
房間列表|房间列表|Rooms
目前沒有房間，開房邀請好友吧|目前没有房间，开房邀请好友吧|No rooms yet. Create one!
道具卡|道具卡|Cards
每局二選一|每局二选一|One card per game
已使用|已使用|Used
選自己的棋子|选自己的棋子|Pick your piece
選對手的棋子|选对手的棋子|Pick a rival piece
選亮起的空格|选亮起的空格|Pick a lit space
出卡即換手，不可悔棋|出卡即换手，不可悔棋|Ends turn. No undo.
確認出卡|确认出卡|Play card
取消|取消|Cancel
每局只能用一張卡，出卡後立即換手，不能悔回出卡前。|每局只能用一张卡，出卡后立即换手，不能悔回出卡前。|Play one card per game. It ends your turn and cannot be undone.
兔子移動自己的棋子，烏龜移動未完賽對手的棋子。只能移到該棋子的起始營、目標營或中立區域空格。|兔子移动自己的棋子，乌龟移动未完赛对手的棋子。只能移到该棋子的起始营、目标营或中立区域空格。|Rabbit moves your piece. Turtle moves an unfinished rival piece. Pick an empty space in the starting camp, goal camp or neutral area of the moved piece.
你|你|You
一個人玩|一个人玩|Solo game
跟別人玩|跟别人玩|Play online
怎麼玩|怎么玩|How to play
單機設定|单机设置|Solo setup
開始|开始|Start
首頁|首页|Home
對局結果|对局结果|Results
步|步| moves
跳|跳| jumps
最長|最长|Longest
再來一局|再来一局|Play again
回到房間|回到房间|Room
輪到|轮到|Turn
悔棋|悔棋|Undo
遊戲大廳|游戏大厅|Arcade
贊助|赞助|Sponsor
設定|设置|Settings
語言|语言|Language
關閉|关闭|Close
鏡頭回正|镜头回正|Reset view
對局資訊|对局信息|Match details
主題|主题|Theme
聊天|聊天|Chat
還沒有對局紀錄|还没有对局记录|No games yet
胡桃木|胡桃木|Walnut
糖果|糖果|Candy
星空|星空|Cosmos
大理石|大理石|Marble
畫質|画质|Quality
落子提示|落子提示|Hints
色彩輔助|色彩辅助|Symbols
減少動態|减少动态|Reduce motion
自動轉向|自动转向|Face my camp
震動|振动|Vibration
背景音樂|背景音乐|Music
音效|音效|Effects
音樂音量|音乐音量|Music volume
音效音量|音效音量|Effects volume
大廳聊天|大厅聊天|Lobby chat
恢復預設|恢复默认|Reset settings
選自己的棋子，將全部 15 顆送到對面。|选自己的棋子，将全部 15 颗送到对面。|Move all 15 of your pieces to the opposite camp.
走到相鄰空格，或跳過一顆棋。選綠色終點可連跳。|走到相邻空格，或跳过一颗棋。选绿色终点可连跳。|Step one space or hop over one piece. Green targets chain hops.
起點有圓、三角或方形標記，目標是對面的同色旗幟。|起点有圆、三角或方形标记，目标是对面的同色旗帜。|Find your circle, triangle or square. Aim for the matching flag opposite.
亮黃圈的棋子可以走。長按放大，滑動選棋，放開確認。雙指或滾輪縮放，放大後拖曳移動，雙擊重置。|亮黄圈的棋子可以走。长按放大，滑动选棋，松开确认。双指或滚轮缩放，放大后拖动移动，双击重置。|Pieces with a yellow ring can move. Hold to magnify, slide to aim and release to select. Pinch or scroll to zoom, drag to pan when zoomed in, double tap to reset.
戰績|战绩|Records
首勝|首胜|First win
四連跳|四连跳|Four hops
勝|胜| wins
清除|清除|Clear
加入|加入|Join
連線中|连接中|Connecting
重新連線中|重新连接中|Reconnecting
等待中|等待中|Waiting
對局中|对局中|Playing
觀戰|观战|Watch
房名|房名|Room name
開房|开房|Create
快速加入|快速加入|Quick join
邀請|邀请|Invite
觀戰連結|观战链接|Spectator link
撤銷重發|撤销重发|Renew links
準備好|准备好|Ready
離開房間|离开房间|Leave room
好棋|好棋|Nice move
送出|发送|Send
逾時代走|超时代走|Auto move
已複製|已复制|Copied
複製失敗|复制失败|Copy failed
房間已關閉|房间关闭|Room closed
已失效|已过期|Expired
無效操作|无效操作|Invalid move`;
export function t(s) {
  return (
    dict
      .split("\n")
      .find((x) => x.startsWith(s + "|"))
      ?.split("|")[pref.lang] || s
  );
}
let audio,
  beat = 0;
document.addEventListener("pointerdown", () => {
  audio ??= new AudioContext();
  audio.resume();
});
export function sound(f = 400, bgm = false) {
  if (!audio || !(bgm ? pref.music : pref.fx)) return;
  let o = audio.createOscillator(),
    a = audio.createGain(),
    now = audio.currentTime;
  o.type = ["sine", "triangle", "sine", "triangle"][pref.theme];
  o.frequency.value = f;
  a.gain.value = (bgm ? pref.mvol : pref.vol) * 0.025;
  a.gain.exponentialRampToValueAtTime(0.0001, now + (bgm ? 1.4 : 0.19));
  o.connect(a).connect(audio.destination);
  o.start();
  o.stop(now + 1.5);
}
setInterval(
  () =>
    sound(
      [
        [220, 330, 392, 494, 440, 330, 294, 247],
        [523, 659, 784, 880, 784, 659, 587, 392],
        [147, 220, 277, 330, 440, 330, 277, 220],
        [196, 294, 392, 494, 587, 494, 440, 294],
      ][pref.theme][beat++ % 8],
      true,
    ),
  480,
);
