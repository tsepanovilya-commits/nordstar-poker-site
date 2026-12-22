import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { assertImportedContentSafe } from "./src/lib/content-policy.mjs";
import { getEventView, sortEventsByStart } from "./src/lib/event-state.mjs";
import { notifyAdmin } from "./notify.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "src", "data", "schedule.json");
const RAW_FILE = path.join(__dirname, "src", "data", "pokersystem-raw.json");
const SOURCE_SITE = "https://nord-star-poker.pokersystem.ru/site";
const SOURCE_API =
  process.env.POKERSYSTEM_API ||
  "https://nord-star-poker.pokersystem.ru/php.php";
const API_ACTION = "tournaments.list";

const TITLE_MAP = new Map([
  ["ФРИРОЛЛ БОМБПОТ", "Фриролл Бомбпот"],
  ["ТУРБО", "Турбо"],
  ["ПАРНЫЙ ПОКЕР", "Парный покер"],
  ["НОВОГОДНИЙ ФРИРОЛЛ MYSTERY BOUNTY", "Новогодний фриролл Mystery Bounty"],
  ["КЛАССИКА", "Классика"],
  ["ФРИЗАУТ ДИПСТЕК", "Фризаут Дипстек"],
]);

function normalizeTitle(raw) {
  const key = String(raw || "").trim().toUpperCase();
  if (TITLE_MAP.has(key)) return TITLE_MAP.get(key);
  const lower = String(raw || "").trim().toLocaleLowerCase("ru-RU");
  if (!lower) return "Турнир";
  return (
    lower.charAt(0).toUpperCase() +
    lower
      .slice(1)
      .replace(/\bmystery bounty\b/gi, "Mystery Bounty")
      .replace(/\bbounty\b/gi, "Bounty")
  );
}

function normalizeTag(tournament, title, entryPrice) {
  const text = `${title} ${tournament.promo_text || ""} ${tournament.mode || ""}`.toLowerCase();
  if (text.includes("бомбпот")) return "Фриролл";
  if (text.includes("турбо")) return "Турбо";
  if (text.includes("парный")) return "Для компании";
  if (text.includes("дипстек")) return "Дипстек";
  if (text.includes("mystery bounty")) return entryPrice === 0 ? "Фриролл" : "Bounty";
  if (text.includes("bounty")) return "Bounty";
  if (text.includes("классика")) return "Классика";
  if (entryPrice === 0 || text.includes("фриролл")) return "Фриролл";
  return String(tournament.promo_text || tournament.mode || "Турнир").trim();
}

function toMoscowIso(localDateString) {
  const value = String(localDateString || "").trim();
  const match = value.match(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::\d{2})?$/,
  );
  if (!match) throw new Error(`PokerSystem: не удалось разобрать дату «${value}»`);
  return `${match[1]}T${match[2]}:${match[3]}:00+03:00`;
}

function subtractMinutesMoscow(iso, minutes) {
  const shifted = new Date(new Date(iso).getTime() - minutes * 60_000);
  const moscowWallClock = new Date(shifted.getTime() + 3 * 60 * 60_000);
  return `${moscowWallClock.toISOString().slice(0, 16)}:00+03:00`;
}

function toMoscowIsoFromInstant(date) {
  const moscowWallClock = new Date(date.getTime() + 3 * 60 * 60_000);
  return `${moscowWallClock.toISOString().slice(0, 19)}+03:00`;
}

function registrationClosesAt(t, startIso) {
  const lateTs = Number(t.late_ts);
  if (Number.isFinite(lateTs) && lateTs > 0) {
    return toMoscowIsoFromInstant(new Date(lateTs * 1000));
  }
  if (t.late_reg_until) {
    const match = String(t.late_reg_until).match(/^(\d{1,2}):(\d{2})/);
    if (match) {
      const datePart = startIso.slice(0, 10);
      const startTime = startIso.slice(11, 16);
      const lateTime = `${match[1].padStart(2, "0")}:${match[2]}`;
      let candidate = new Date(`${datePart}T${lateTime}:00+03:00`);
      // Поздняя регистрация может заканчиваться уже после полуночи.
      if (lateTime < startTime) {
        candidate = new Date(candidate.getTime() + 24 * 60 * 60_000);
      }
      if (!Number.isNaN(candidate.getTime())) {
        return toMoscowIsoFromInstant(candidate);
      }
    }
  }
  return null;
}

function trainingIso(rawDescription, startIso) {
  const match = String(rawDescription || "").match(
    /Обучение\s+в\s+(\d{1,2}):(\d{2})/i,
  );
  if (match) {
    const date = startIso.slice(0, 10);
    return `${date}T${match[1].padStart(2, "0")}:${match[2]}:00+03:00`;
  }
  // По утверждённому факт-листу обучение обычно начинается за 30 минут до старта.
  return subtractMinutesMoscow(startIso, 30);
}

function summarizeOfficialDescription(raw) {
  const paragraphs = String(raw || "")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const narrative = paragraphs.find((p) => {
    if (/ТЕХАССКИЙ ХОЛДЕМ/i.test(p)) return false;
    if (/^Аренда места и инвентаря/i.test(p)) return false;
    if (/^Ребай доступен/i.test(p)) return false;
    if (/^До закрытия поздней регистрации/i.test(p)) return false;
    if (/^Игра без денежных ставок/i.test(p)) return false;
    return true;
  });

  if (!narrative) return "";

  const sentences = narrative
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    // Не выводим в короткую карточку длинные правила начислений и юридические
    // оговорки: для сайта достаточно названия, формата и цены из PokerSystem.
    .filter((s) => !/рейтингов|балл|выбивани|денеж|выигрыш|приз|ставк|спорт/i.test(s))
    .filter((s) => !/^Первый вход бесплатный/i.test(s));

  let summary = sentences.slice(0, 2).join(" ");
  if (summary.length > 190) {
    summary = `${summary.slice(0, 187).replace(/\s+\S*$/, "")}…`;
  }
  return summary;
}

function plainDescription(title, tag, entryPrice) {
  const text = `${title} ${tag}`.toLowerCase();
  if (text.includes("бомбпот")) {
    return `Особый ритм первой раздачи каждого уровня.${entryPrice === 0 ? " Вход бесплатный." : ""}`;
  }
  if (text.includes("турбо")) {
    return "Более быстрый темп игры: уровни короче, чем в классике.";
  }
  if (text.includes("парн")) {
    return "Игра для двоих: часть вечера отдельно, затем пара объединяет фишки.";
  }
  if (text.includes("дипстек")) {
    return "Больше фишек на старте и длинная дистанция для вдумчивой игры.";
  }
  if (text.includes("mystery bounty")) {
    return "Турнир с дополнительными рейтинговыми баллами за выбивания.";
  }
  if (text.includes("bounty") || text.includes("баунти")) {
    return "Турнир с дополнительными рейтинговыми баллами за выбивания.";
  }
  if (text.includes("классика")) {
    return "Размеренный техасский холдем для вдумчивой игры.";
  }
  if (entryPrice === 0) {
    return "Турнир по техасскому холдему с бесплатным входом.";
  }
  return "";
}

function audienceFor(title, tag) {
  const text = `${title} ${tag}`.toLowerCase();
  if (text.includes("бомбпот")) {
    return "Тем, кто хочет попробовать живой стол в необычном формате.";
  }
  if (text.includes("турбо")) {
    return "Тем, кому нравится более быстрый темп игры.";
  }
  if (text.includes("парн")) {
    return "Парам и друзьям, которые хотят играть вместе.";
  }
  if (text.includes("дипстек")) {
    return "Тем, кто любит длинные турниры с большим запасом фишек.";
  }
  if (text.includes("bounty") || text.includes("баунти")) {
    return "Тем, кому интересны турниры с дополнительными рейтинговыми баллами за выбивания.";
  }
  if (text.includes("классика")) {
    return "Тем, кто предпочитает спокойный, размеренный техасский холдем.";
  }
  return "Гостям, которые хотят сыграть живой турнир по техасскому холдему.";
}

/**
 * Преобразует ответ публичного API PokerSystem в формат расписания сайта.
 * Экспортируется отдельно, чтобы можно было проверить логику без сети.
 */
export function mapTournaments(payload, now = new Date()) {
  if (!payload || payload.ok !== true || !Array.isArray(payload.tournaments)) {
    throw new Error("PokerSystem: неожиданный ответ tournaments.list");
  }

  const events = payload.tournaments
    .filter((t) => t && Number(t.is_hidden) === 0 && Number(t.invite_only) === 0)
    .map((t) => {
      const rawTitle = String(t.title || "").trim();
      const startsAt = toMoscowIso(t.date);
      const entryPrice = Number(t.price_entry) || 0;
      const title = normalizeTitle(rawTitle);
      const tag = normalizeTag(t, rawTitle, entryPrice);
      const maxParticipants = Number(t.max_participants) || 0;
      const seatsFreeRaw = Number(t.seats_free);
      const seatsTaken = Number(t.current_participants) || 0;
      const seatsFree = Number.isFinite(seatsFreeRaw)
        ? Math.max(0, seatsFreeRaw)
        : Math.max(0, maxParticipants - seatsTaken);
      const isFull = Boolean(Number(t.is_full)) || (maxParticipants > 0 && seatsFree === 0);
      const registrationOpen =
        !Number(t.reg_closed) &&
        !isFull &&
        (t.seats_open === undefined || Number(t.seats_open) !== 0);
      const isPair = /парн/i.test(rawTitle);
      const description =
        plainDescription(title, tag, entryPrice) ||
        summarizeOfficialDescription(t.description) ||
        (entryPrice === 0
          ? "Турнир по техасскому холдему с бесплатным входом."
          : "Турнир по техасскому холдему в NORD STAR POKER.");
      const status = String(t.status || "");

      return {
        id: `ps-${t.id}`,
        sourceId: Number(t.id),
        startsAt,
        trainingAt: trainingIso(t.description, startsAt),
        registrationClosesAt: registrationClosesAt(t, startsAt),
        lateRegUntil: t.late_reg_until
          ? String(t.late_reg_until).slice(0, 5)
          : null,
        name: title,
        tag,
        audience: audienceFor(title, tag),
        entryPrice,
        priceSuffix: isPair && entryPrice > 0 ? "за пару" : "",
        priceReentry: Number(t.price_reentry) || 0,
        priceAddon: Number(t.price_addon) || 0,
        description,
        seatsTaken,
        seatsTotal: maxParticipants,
        seatsFree,
        isFull,
        registrationOpen,
        regClosed: Boolean(Number(t.reg_closed)),
        isLive: Boolean(Number(t.is_live)) || ["live", "running"].includes(status.toLowerCase()),
        status: "upcoming",
        sourceStatus: status,
        lastSyncedAt: now.toISOString(),
        inLatestFeed: true,
      };
    })
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));

  return {
    updatedAt: now.toISOString(),
    source: "PokerSystem",
    sourceSite: SOURCE_SITE,
    sourceApi: SOURCE_API,
    sourceAction: API_ACTION,
    timezone: "Europe/Moscow",
    events,
  };
}

async function fetchFromPokerSystem() {
  const form = new FormData();
  form.append("action", API_ACTION);

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25_000);
      const response = await fetch(SOURCE_API, {
        method: "POST",
        body: form,
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "NORD-STAR-site-sync/1.0 (+https://nord-star-poker.pokersystem.ru/site)",
          Origin: "https://nord-star-poker.pokersystem.ru",
          Referer: "https://nord-star-poker.pokersystem.ru/",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      clearTimeout(timeout);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const payload = await response.json();
      return payload;
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1_500));
      }
    }
  }
  throw new Error(`PokerSystem API недоступен: ${lastError?.message || lastError}`);
}

async function main() {
  const payload = await fetchFromPokerSystem();
  const now = new Date();

  // Исходный ответ PokerSystem сохраняем отдельно от публикуемых данных:
  // это позволяет разобрать спорную карточку, не откатывая рабочий сайт.
  const rawTemp = `${RAW_FILE}.tmp`;
  fs.writeFileSync(
    rawTemp,
    `${JSON.stringify({ receivedAt: now.toISOString(), sourceApi: SOURCE_API, payload }, null, 2)}\n`,
    "utf8",
  );
  fs.renameSync(rawTemp, RAW_FILE);

  const next = mapTournaments(payload, now);
  let previous = { events: [] };
  try {
    previous = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {}

  // Турниры, которые уже были на сайте, но пропали из свежей ленты API,
  // сохраняем для постоянных страниц и помечаем inLatestFeed=false.
  // Их остатки мест и статус записи не считаются свежими.
  const freshIds = new Set(next.events.map((event) => event.id));
  const archived = (Array.isArray(previous.events) ? previous.events : [])
    .filter((event) => event && !freshIds.has(event.id))
    .map((event) => ({ ...event, inLatestFeed: false }));
  next.events = sortEventsByStart([...next.events, ...archived]);

  assertImportedContentSafe(next.events);
  const serialized = `${JSON.stringify(next, null, 2)}\n`;

  // Пишем только после успешного ответа и валидации. При сбое остаётся
  // последнее удачное расписание, и сайт продолжает работать.
  const tempFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempFile, serialized, "utf8");
  fs.renameSync(tempFile, DATA_FILE);

  console.log(
    `PokerSystem sync OK: ${next.events.length} in archive, updated ${next.updatedAt}`,
  );
  for (const event of next.events.filter((event) => event.inLatestFeed !== false)) {
    const view = getEventView(event, now);
    console.log(
      `  #${event.sourceId} ${event.name} — ${event.startsAt} — ${event.entryPrice} ₽ — ${view.availability}${view.showSeats ? `, ${event.seatsFree}/${event.seatsTotal}` : ""}`,
    );
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main().catch(async (error) => {
    console.error(error.message);
    if (!process.env.NORDSTAR_ORCHESTRATED) {
      await notifyAdmin(
        "Сбой синхронизации расписания",
        "Последний проверенный schedule.json сохранён. Новые данные из PokerSystem не опубликованы.",
        { error: error.message, code: error.code || null },
      );
    }
    process.exitCode = 1;
  });
}
