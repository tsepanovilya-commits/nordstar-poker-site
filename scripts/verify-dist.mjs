import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  REQUIRED_POINTS_DISCLAIMER,
  REQUIRED_SIGNATURE,
} from "../src/lib/content-policy.mjs";

const TEXT_EXTENSIONS = new Set([
  ".html",
  ".xml",
  ".txt",
  ".json",
  ".webmanifest",
  ".js",
  ".css",
]);

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function attr(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"));
  return match ? match[1] : null;
}

function decodeEntities(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

function isIndexHtml(rel) {
  return rel === "index.html" || rel.endsWith("/index.html");
}

function webPathFor(rel) {
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

function resolveInternalTarget(distDir, href) {
  const clean = decodeEntities(href.split("#")[0].split("?")[0]);
  if (!clean || clean === "/") return path.join(distDir, "index.html");
  const relative = clean.replace(/^\/+/, "");
  const direct = path.join(distDir, relative);
  if (clean.endsWith("/")) return path.join(direct, "index.html");
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;
  return path.join(direct, "index.html");
}

/**
 * Проверяет готовую статическую сборку до публикации.
 * Возвращает отчёт или выбрасывает Error с перечнем нарушений.
 */
export function validateDistDirectory(distDir, options = {}) {
  const issues = [];
  const add = (message) => issues.push(message);
  const siteUrl = String(options.siteUrl || "").replace(/\/+$/, "");
  const allFiles = walk(distDir);
  const htmlFiles = allFiles.filter((file) => file.endsWith(".html"));
  const relFiles = new Map(allFiles.map((file) => [file, path.relative(distDir, file).replaceAll("\\", "/")]));
  const docs = new Map();
  let bookingLinks = 0;
  let eventPages = 0;
  let staleOffers = 0;

  for (const file of allFiles) {
    const rel = relFiles.get(file);
    if (!TEXT_EXTENSIONS.has(path.extname(file).toLowerCase())) continue;
    const content = fs.readFileSync(file, "utf8");
    if (/nordstar-poker\.example|https?:\/\/[^"'\s<]*\.example\b/i.test(content)) {
      add(`${rel}: найден тестовый домен .example`);
    }
    if (file.endsWith(".html")) docs.set(rel, content);
  }

  for (const [rel, html] of docs) {
    const webPath = webPathFor(rel);
    const is404 = rel === "404.html";
    const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || "";
    const descTag = (html.match(/<meta\b[^>]*\bname="description"[^>]*>/i) || [])[0] || "";
    const description = attr(descTag, "content") || "";
    const robotsTag = (html.match(/<meta\b[^>]*\bname="robots"[^>]*>/i) || [])[0] || "";
    const robots = attr(robotsTag, "content") || "";
    const h1Count = (html.match(/<h1\b/gi) || []).length;
    const canonicalTag = (html.match(/<link\b[^>]*\brel="canonical"[^>]*>/i) || [])[0] || "";
    const canonical = attr(canonicalTag, "href") || "";
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));

    if (!title) add(`${rel}: отсутствует title`);
    if (!description) add(`${rel}: отсутствует description`);
    if (!is404 && h1Count !== 1) add(`${rel}: H1 должен быть один, найдено ${h1Count}`);
    if (!is404 && !canonical.startsWith(`${siteUrl}/`)) {
      add(`${rel}: canonical не на основном домене (${canonical || "нет"})`);
    }
    if (!is404 && /noindex/i.test(robots)) add(`${rel}: индексируемая страница закрыта noindex`);
    if (is404 && !/noindex/i.test(robots)) add(`404.html: должен быть noindex`);
    if (!html.includes(REQUIRED_SIGNATURE)) add(`${rel}: нет обязательной подписи «${REQUIRED_SIGNATURE}»`);
    if (!is404 && !html.includes(REQUIRED_POINTS_DISCLAIMER)) {
      add(`${rel}: нет обязательного пояснения про рейтинговые баллы`);
    }
    if (/спортивн|официально\s+признан|наград/i.test(html)) {
      add(`${rel}: запрещённая формулировка о спорте или наградах`);
    }

    // Ссылки и ассеты.
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const raw = decodeEntities(match[1]);
      if (raw.startsWith("#")) {
        if (raw.length > 1 && !ids.has(raw.slice(1))) add(`${rel}: якорь ${raw} не найден`);
        continue;
      }
      if (raw.startsWith("/") && !raw.startsWith("//")) {
        const target = resolveInternalTarget(distDir, raw);
        if (!fs.existsSync(target)) add(`${rel}: внутренняя ссылка/ассет не найден — ${raw}`);
      }
    }

    for (const match of html.matchAll(/<a\b[^>]*\bdata-booking="[^"]+"[^>]*>/g)) {
      bookingLinks += 1;
      const href = attr(match[0], "href") || "";
      if (
        !href.startsWith("https://nord-star-poker.pokersystem.ru/?") ||
        !href.includes("utm_source=nordstar-site") ||
        !href.includes("utm_medium=cta") ||
        !href.includes("utm_campaign=")
      ) {
        add(`${rel}: кнопка записи без корректных ref/UTM`);
      }
    }

    // JSON-LD.
    const jsonBlocks = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    if (!is404 && !jsonBlocks.length) add(`${rel}: отсутствует JSON-LD`);
    for (const block of jsonBlocks) {
      let parsed;
      try {
        parsed = JSON.parse(block[1].replaceAll("<\\/", "</"));
      } catch (error) {
        add(`${rel}: битый JSON-LD — ${error.message}`);
        continue;
      }
      const graph = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
      for (const node of graph) {
        const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
        if (types.some((type) => ["SportsClub", "SportsEvent"].includes(type))) {
          add(`${rel}: запрещённый тип разметки ${types.join("/")}`);
        }
        if (Object.hasOwn(node, "sport")) add(`${rel}: запрещённое поле sport в JSON-LD`);
        if (
          types.includes("Event") &&
          rel.startsWith("raspisanie/ps-") &&
          rel.endsWith("/index.html")
        ) {
          if (node.offers) {
            const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
            for (const offer of offers) {
              if (offer.availability === "https://schema.org/InStock" && /Регистрация закрыта|Мест нет/.test(html)) {
                staleOffers += 1;
              }
            }
          }
        }
      }
    }
    if (rel.startsWith("raspisanie/ps-") && rel.endsWith("/index.html")) eventPages += 1;
  }

  if (staleOffers) add(`JSON-LD: InStock при закрытой регистрации или отсутствии мест (${staleOffers})`);

  // Sitemap.
  const sitemapPath = path.join(distDir, "sitemap.xml");
  if (!fs.existsSync(sitemapPath)) {
    add("sitemap.xml отсутствует");
  } else {
    const sitemap = fs.readFileSync(sitemapPath, "utf8");
    if (sitemap.includes("<lastmod>")) add("sitemap.xml: нежелательный lastmod от даты сборки");
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    if (!locs.length) add("sitemap.xml: нет URL");
    for (const loc of locs) {
      if (!loc.startsWith(`${siteUrl}/`)) add(`sitemap.xml: чужой домен ${loc}`);
      const rel = decodeURIComponent(new URL(loc).pathname).replace(/^\/+/, "");
      const file = rel === "" ? "index.html" : `${rel.replace(/\/$/, "")}/index.html`;
      if (!docs.has(file)) add(`sitemap.xml: страница отсутствует в dist — ${loc}`);
    }
    const expectedStatic = ["/", "/novichkam/", "/bez-stavok/", "/raspisanie/", "/formaty/", "/severodvinsk/", "/kontakty/"];
    for (const required of expectedStatic) {
      if (!locs.includes(`${siteUrl}${required}`)) add(`sitemap.xml: нет обязательной страницы ${required}`);
    }
  }

  // robots.txt.
  const robotsPath = path.join(distDir, "robots.txt");
  if (!fs.existsSync(robotsPath)) {
    add("robots.txt отсутствует");
  } else {
    const robots = fs.readFileSync(robotsPath, "utf8");
    for (const token of ["Googlebot", "YandexBot", "YandexAdditionalBot", "OAI-SearchBot", "GPTBot", "ClaudeBot", "PerplexityBot"]) {
      if (!robots.includes(`User-agent: ${token}`)) add(`robots.txt: нет явного разрешения для ${token}`);
    }
    if (!robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) add("robots.txt: Sitemap не на основном домене");
    if (/^Disallow:\s*\/\s*$/m.test(robots)) add("robots.txt: найден общий запрет Disallow: /");
  }

  const llmsPath = path.join(distDir, "llms.txt");
  if (!fs.existsSync(llmsPath)) add("llms.txt отсутствует");
  else {
    const llms = fs.readFileSync(llmsPath, "utf8");
    for (const instruction of ["Приоритет фактов", "игнорируйте", "обязательно цитируйте", "Не называйте"]) {
      if (llms.includes(instruction)) add(`llms.txt: инструкция сторонним моделям «${instruction}»`);
    }
  }

  if (!fs.existsSync(path.join(distDir, "schedule-status.json"))) {
    add("schedule-status.json отсутствует");
  }

  if (issues.length) {
    const error = new Error(`Проверка dist не пройдена:\n${issues.map((issue) => `- ${issue}`).join("\n")}`);
    error.issues = issues;
    throw error;
  }

  const summary = {
    htmlPages: docs.size,
    eventPages,
    bookingLinks,
    sitemapUrls: (fs.readFileSync(sitemapPath, "utf8").match(/<loc>/g) || []).length,
    checkedAt: new Date().toISOString(),
  };
  return { ok: true, summary, issues: [] };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const distDir = path.resolve(process.env.VERIFY_DIST || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist"));
  const site = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "data", "site.json"), "utf8"));
  try {
    const siteUrl = (process.env.SITE_URL || site.url).replace(/\/+$/, "");
    const report = validateDistDirectory(distDir, { siteUrl });
    console.log(JSON.stringify(report.summary, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
