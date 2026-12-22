import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const site = JSON.parse(fs.readFileSync(path.join(__dirname, "src", "data", "site.json"), "utf8"));
const minutes = Number(process.env.SYNC_INTERVAL_MINUTES || site.schedule?.syncIntervalMinutes || 15);
if (!Number.isFinite(minutes) || minutes < 1) {
  throw new Error("SYNC_INTERVAL_MINUTES должен быть положительным числом");
}

function tick() {
  console.log(`[${new Date().toISOString()}] scheduler tick`);
  const result = spawnSync(process.execPath, ["update.mjs"], {
    cwd: __dirname,
    env: process.env,
    stdio: "inherit",
  });
  if (result.error) console.error(result.error.message);
}

tick();
const timer = setInterval(tick, minutes * 60_000);
const stop = (signal) => {
  console.log(`[${new Date().toISOString()}] scheduler received ${signal}, stopping`);
  clearInterval(timer);
  process.exit(0);
};
process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
