#!/usr/bin/env node
/**
 * Alerting for the GitHub Actions production loop without extra accounts.
 *
 * `fail` opens (or comments on) a GitHub issue labelled `nordstar-alert`,
 * assigned to the repository owner, so GitHub notifies the administrator.
 * `recover` comments and closes open alert issues after the next good run.
 * If ALERT_WEBHOOK_URL or TELEGRAM_BOT_TOKEN + ADMIN_CHAT_ID are configured
 * as secrets, the same notification is also sent through notify.mjs.
 */
import { notifyAdmin } from "../notify.mjs";

const mode = process.argv[2];
const subject = process.argv[3] || "Сбой автообновления сайта NORD STAR";
const message =
  process.argv[4] ||
  "Автоматическая проверка или публикация завершилась с ошибкой. Предыдущая версия сайта на хостинге сохранена; устаревшие остатки мест скрываются в браузере.";

if (!["fail", "recover"].includes(mode)) {
  console.error("Usage: node scripts/github-alert.mjs <fail|recover> [subject] [message]");
  process.exit(2);
}

const token = process.env.GITHUB_TOKEN;
const repo = process.env.GITHUB_REPOSITORY;
const apiBase = process.env.GITHUB_API_URL || "https://api.github.com";
const label = "nordstar-alert";
const runUrl =
  process.env.GITHUB_SERVER_URL && repo && process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : null;
const time = new Date().toISOString();

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "nordstar-site-automation",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(`GitHub API ${options.method || "GET"} ${path}: HTTP ${response.status} ${text.slice(0, 200)}`);
  }
  return data;
}

async function ensureLabel() {
  try {
    await request(`/repos/${repo}/labels/${label}`);
  } catch (error) {
    if (!String(error.message).includes("HTTP 404")) throw error;
    await request(`/repos/${repo}/labels`, {
      method: "POST",
      body: JSON.stringify({
        name: label,
        color: "d73a4a",
        description: "Автоматические уведомления о сбоях сайта NORD STAR",
      }),
    });
  }
}

if (!token || !repo) {
  console.error("GITHUB_TOKEN и GITHUB_REPOSITORY нужны для GitHub Issue-уведомления.");
  if (mode === "fail") {
    await notifyAdmin(subject, message, { runUrl, time });
    process.exit(1);
  }
  process.exit(1);
}

await ensureLabel();
const openIssues = await request(`/repos/${repo}/issues?state=open&labels=${label}&per_page=20`);

if (mode === "fail") {
  const body = [
    message,
    "",
    `- Время (UTC): ${time}`,
    runUrl ? `- [Журнал запуска](${runUrl})` : null,
    "- Что проверить: PokerSystem API, журнал шагов этого запуска, секреты FTP и доступность хостинга.",
    "",
    "_Это автоматическое уведомление. Следующий успешный запуск закроет его._",
  ]
    .filter(Boolean)
    .join("\n");
  if (openIssues.length) {
    await request(`/repos/${repo}/issues/${openIssues[0].number}/comments`, {
      method: "POST",
      body: JSON.stringify({ body }),
    });
    console.log(`Повторный сбой добавлен в открытый Issue #${openIssues[0].number}`);
  } else {
    const issue = await request(`/repos/${repo}/issues`, {
      method: "POST",
      body: JSON.stringify({
        title: `⚠️ ${subject}`,
        body,
        labels: [label],
        assignees: [repo.split("/")[0]],
      }),
    });
    console.log(`Открыто уведомление Issue #${issue.number}`);
  }
  await notifyAdmin(subject, message, { runUrl, time });
  // Deliberately do not mask the failed check: the workflow job itself stays red.
  process.exitCode = 0;
} else {
  for (const issue of openIssues) {
    await request(`/repos/${repo}/issues/${issue.number}/comments`, {
      method: "POST",
      body: JSON.stringify({
        body: `Автообновление восстановлено. Проверка и публикация прошли успешно ${time}.${runUrl ? `\n\n[Журнал запуска](${runUrl})` : ""}`,
      }),
    });
    await request(`/repos/${repo}/issues/${issue.number}`, {
      method: "PATCH",
      body: JSON.stringify({ state: "closed", state_reason: "completed" }),
    });
    console.log(`Уведомление Issue #${issue.number} закрыто после восстановления.`);
  }
  await notifyAdmin("Автообновление сайта NORD STAR восстановлено", "Проверка и публикация прошли успешно.", {
    runUrl,
    time,
  });
}
