import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const site = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src", "data", "site.json"), "utf8"));
const siteUrl = String(process.env.SITE_URL || site.url).replace(/\/+$/, "");
const base = new URL(siteUrl);
const issues = [];
const add = (message) => issues.push(message);

const pages = [
  "/",
  "/novichkam/",
  "/bez-stavok/",
  "/raspisanie/",
  "/formaty/",
  "/severodvinsk/",
  "/kontakty/",
];

async function fetchText(url, options = {}) {
  const response = await fetch(url, { redirect: "follow", ...options });
  return { response, text: await response.text() };
}

for (const pagePath of pages) {
  try {
    const { response, text } = await fetchText(`${siteUrl}${pagePath}`);
    if (response.status !== 200) add(`${pagePath}: HTTP ${response.status}`);
    if (!/text\/html/.test(response.headers.get("content-type") || "")) add(`${pagePath}: не HTML`);
    if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(text)) add(`${pagePath}: noindex`);
    const canonical = (text.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i) || [])[1];
    if (canonical !== `${siteUrl}${pagePath}`) add(`${pagePath}: canonical=${canonical || "нет"}`);
    if (!text.includes("Игра без денежных ставок")) add(`${pagePath}: нет обязательной подписи`);
    console.log(`OK page ${pagePath} ${response.status} ${text.length} bytes`);
  } catch (error) {
    add(`${pagePath}: ${error.message}`);
  }
}

for (const [label, suffix, marker] of [
  ["robots", "/robots.txt", `Sitemap: ${siteUrl}/sitemap.xml`],
  ["sitemap", "/sitemap.xml", "<urlset"],
  ["llms", "/llms.txt", "# NORD STAR POKER"],
  ["schedule-status", "/schedule-status.json", '"updatedAt"'],
]) {
  try {
    const { response, text } = await fetchText(`${siteUrl}${suffix}`);
    if (response.status !== 200) add(`${label}: HTTP ${response.status}`);
    if (!text.includes(marker)) add(`${label}: нет ожидаемого маркера`);
    console.log(`OK ${label} ${response.status} ${text.length} bytes`);
  } catch (error) {
    add(`${label}: ${error.message}`);
  }
}

try {
  const random = `/net-takoy-stranicy-${Date.now()}/`;
  const { response } = await fetchText(`${siteUrl}${random}`);
  if (response.status !== 404) add(`404-проверка: получен HTTP ${response.status}`);
  else console.log("OK 404 status");
} catch (error) {
  add(`404: ${error.message}`);
}

// Проверка редиректов http → https и www → apex без цепочек.
for (const candidate of [`http://${base.hostname}/`, `http://www.${base.hostname}/`, `https://www.${base.hostname}/`]) {
  try {
    const response = await fetch(candidate, { redirect: "manual" });
    const expected = /^https:\/\//.test(candidate) && !/www\./.test(candidate);
    const location = response.headers.get("location") || "";
    const redirectOk = [301, 308].includes(response.status) && location === `${siteUrl}/`;
    if (!expected && !redirectOk) add(`${candidate}: ожидался 301 на ${siteUrl}/, получено ${response.status} ${location}`);
    else console.log(`OK redirect ${candidate} → ${location}`);
  } catch (error) {
    add(`${candidate}: ${error.message}`);
  }
}

try {
  const { response, text } = await fetchText(`${siteUrl}/schedule-status.json`, { cache: "no-store" });
  if (response.status === 200) {
    const status = JSON.parse(text);
    const age = (Date.now() - Date.parse(status.updatedAt)) / 60_000;
    if (!Number.isFinite(age) || age > status.maxAvailabilityAgeMinutes) {
      add(`schedule-status: данные старше ${status.maxAvailabilityAgeMinutes} мин (возраст ${age.toFixed(1)} мин)`);
    } else {
      console.log(`OK schedule freshness: ${age.toFixed(1)} мин`);
    }
  }
} catch (error) {
  add(`schedule freshness: ${error.message}`);
}

if (issues.length) {
  console.error(`\nПроверка опубликованного сайта не пройдена:\n- ${issues.join("\n- ")}`);
  process.exitCode = 1;
} else {
  console.log("\nLIVE CHECK OK");
}
