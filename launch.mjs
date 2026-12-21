import { createServer } from "vite";
import { spawn } from "node:child_process";
const backend = spawn(process.execPath, ["server.ts"], {
  stdio: ["ignore", "pipe", "inherit"],
});
backend.stdout.once("data", async () => {
  try {
    const app = await createServer({
      server: { port: 3110, strictPort: true, open: true },
    });
    await app.listen();
    app.printUrls();
  } catch (e) {
    console.error(e);
    backend.kill();
  }
});
backend.once("exit", (code) => process.exit(code || 0));
process.on("SIGINT", () => backend.kill());
