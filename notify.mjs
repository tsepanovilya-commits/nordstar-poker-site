function formatMessage(subject, message, details) {
  const lines = [`[NORD STAR site] ${subject}`, message];
  if (details && Object.keys(details).length) {
    lines.push(JSON.stringify(details, null, 2));
  }
  return lines.join("\n");
}

/**
 * Уведомление администратора без встроенных секретов.
 * Поддерживает:
 *   - ALERT_WEBHOOK_URL — POST JSON {text, subject, ...details};
 *   - TELEGRAM_BOT_TOKEN + ADMIN_CHAT_ID — сообщение через Telegram Bot API.
 * Если каналы не настроены, сообщение остаётся в stderr/журнале запуска.
 */
export async function notifyAdmin(subject, message, details = {}) {
  const text = formatMessage(subject, message, details);
  const results = [];

  if (process.env.ALERT_WEBHOOK_URL) {
    try {
      const response = await fetch(process.env.ALERT_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, subject, message, details }),
      });
      results.push(`webhook:${response.status}`);
      if (!response.ok) {
        console.error(`[notify] webhook ответил HTTP ${response.status}`);
      }
    } catch (error) {
      console.error(`[notify] webhook недоступен: ${error.message}`);
      results.push("webhook:error");
    }
  }

  if (process.env.TELEGRAM_BOT_TOKEN && process.env.ADMIN_CHAT_ID) {
    try {
      const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: process.env.ADMIN_CHAT_ID,
          text,
          disable_web_page_preview: true,
        }),
      });
      results.push(`telegram:${response.status}`);
      if (!response.ok) {
        console.error(`[notify] Telegram ответил HTTP ${response.status}`);
      }
    } catch (error) {
      console.error(`[notify] Telegram недоступен: ${error.message}`);
      results.push("telegram:error");
    }
  }

  if (!results.length) {
    // В журнале планировщика это увидят администратор/разработчик.
    console.error(text);
    results.push("log-only");
  }
  return results;
}
