import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { notifyAdmin } from "./notify.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCK_FILE = path.join(__dirname, ".update.lock");
const DIST = path.join(__dirname, "dist");

let lockFd;
let stage = "init";

function log(message) {
  console.log(`[${new Date().toISOString()}] ${message}`);
}

function runStep(label, args, env = {}) {
  stage = label;
  log(`START ${label}`);
  const result = spawnSync(process.execPath, args, {
    cwd: __dirname,
    env: {
      ...process.env,
      NORDSTAR_ORCHESTRATED: "1",
      ...env,
    },
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Шаг «${label}» завершился с кодом ${result.status}`);
  }
  log(`OK ${label}`);
}

function publish() {
  stage = "publish";
  if (process.env.DEPLOY_COMMAND) {
    log("START publish via DEPLOY_COMMAND");
    const result = spawnSync(process.env.DEPLOY_COMMAND, {
      cwd: __dirname,
      env: process.env,
      shell: true,
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`DEPLOY_COMMAND завершился с кодом ${result.status}`);
    }
    log("OK publish via DEPLOY_COMMAND");
    return;
  }

  if (process.env.DEPLOY_DIR) {
    const target = path.resolve(process.env.DEPLOY_DIR);
    const parent = path.dirname(target);
    const staging = path.join(parent, `.${path.basename(target)}-new-${process.pid}`);
    const backup = path.join(parent, `.${path.basename(target)}-old-${process.pid}`);
    log(`START publish to DEPLOY_DIR=${target}`);
    fs.rmSync(staging, { recursive: true, force: true });
    fs.rmSync(backup, { recursive: true, force: true });
    fs.cpSync(DIST, staging, { recursive: true });
    if (fs.existsSync(target)) fs.renameSync(target, backup);
    fs.renameSync(staging, target);
    fs.rmSync(backup, { recursive: true, force: true });
    log("OK publish to DEPLOY_DIR");
    return;
  }

  log("PUBLISH SKIPPED: задайте DEPLOY_COMMAND или DEPLOY_DIR. Проверенный dist обновлён локально.");
}

async function main() {
  try {
    lockFd = fs.openSync(LOCK_FILE, "wx");
    fs.writeFileSync(lockFd, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
  } catch (error) {
    if (error.code === "EEXIST") {
      log("Предыдущее обновление ещё выполняется — этот запуск пропущен.");
      return;
    }
    throw error;
  }

  try {
    runStep("sync", ["sync-schedule.mjs"]);
    runStep("build", ["build.mjs"]);
    runStep("verify", ["scripts/verify-dist.mjs"]);
    publish();
    log("UPDATE COMPLETE");
  } catch (error) {
    console.error(`UPDATE FAILED at ${stage}: ${error.message}`);
    console.error("Предыдущая проверенная версия сайта сохранена. Новый dist не опубликован.");
    await notifyAdmin(
      "Сбой обновления сайта",
      "Последняя проверенная версия сохранена и не заменена. Проверьте журнал планировщика.",
      { stage, error: error.message },
    );
    process.exitCode = 1;
  } finally {
    try {
      fs.closeSync(lockFd);
    } catch {}
    try {
      fs.rmSync(LOCK_FILE, { force: true });
    } catch {}
  }
}

await main();
