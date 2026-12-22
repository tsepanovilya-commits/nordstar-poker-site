import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { notifyAdmin } from "./notify.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const site = JSON.parse(fs.readFileSync(path.join(__dirname, "src", "data", "site.json"), "utf8"));
const localSchedule = path.join(__dirname, "src", "data", "schedule.json");
const thresholdMinutes = Number(
  process.env.FRESHNESS_ALERT_MINUTES || site.schedule?.freshnessAlertMinutes || 45,
);

let source = "local";
let updatedAt;
let meta = {};

if (process.env.LIVE_URL) {
  source = `live:${process.env.LIVE_URL}`;
  const base = process.env.LIVE_URL.replace(/\/+$/, "");
  const response = await fetch(`${base}/schedule-status.json`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Live schedule-status.json: HTTP ${response.status}`);
  meta = await response.json();
  updatedAt = meta.updatedAt;
} else {
  const schedule = JSON.parse(fs.readFileSync(localSchedule, "utf8"));
  updatedAt = schedule.updatedAt;
}

const timestamp = Date.parse(updatedAt);
const ageMinutes = (Date.now() - timestamp) / 60_000;
const healthy = Number.isFinite(timestamp) && ageMinutes <= thresholdMinutes;
const summary = {
  healthy,
  source,
  updatedAt,
  ageMinutes: Number.isFinite(ageMinutes) ? Number(ageMinutes.toFixed(1)) : null,
  thresholdMinutes,
};
console.log(JSON.stringify(summary, null, 2));

if (!healthy) {
  await notifyAdmin(
    "Данные расписания устарели",
    "Независимая проверка обнаружила, что расписание давно не синхронизировалось. Устаревшие остатки мест уже скрываются в браузере; проверьте планировщик и PokerSystem.",
    summary,
  );
  process.exitCode = 1;
}
