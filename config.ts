export const endpoint =
  import.meta.env.GAME_SERVER_URL ||
  (location.protocol === "https:" ? "wss://" : "ws://") +
    location.hostname +
    ":3111";
