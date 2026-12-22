export const endpoints: string[] = import.meta.env.GAME_SERVER_URL
  ? [import.meta.env.GAME_SERVER_URL]
  : location.hostname === "pjh-eric.github.io"
    ? [
        "wss://checkers-3d.onrender.com",
        "wss://checkers-3d-backup.eric-games.workers.dev",
      ]
    : [
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.hostname +
          ":3111",
      ];
