import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { homePage } from "./src/pages/home.mjs";
import { novichkamPage } from "./src/pages/novichkam.mjs";
import { bezStavokPage } from "./src/pages/bez-stavok.mjs";
import { raspisaniePage } from "./src/pages/raspisanie.mjs";
import { formatyPage } from "./src/pages/formaty.mjs";
import { severodvinskPage } from "./src/pages/severodvinsk.mjs";
import { kontaktyPage } from "./src/pages/kontakty.mjs";
import { notFoundPage } from "./src/pages/not-found.mjs";
import { eventPage } from "./src/pages/event.mjs";
import { priceLabel, timeOnly } from "./src/lib/ui.mjs";
import { getEventView, sortEventsByStart } from "./src/lib/event-state.mjs";
import { assertImportedContentSafe } from "./src/lib/content-policy.mjs";
import { validateDistDirectory } from "./scripts/verify-dist.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, "src");
const DIST = path.join(__dirname, "dist");

const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(SRC, relativePath), "utf8"));

const site = readJson("data/site.json");
const schedule = readJson("data/schedule.json");
const formats = readJson("data/formats.json");

const requestedSiteUrl = String(process.env.SITE_URL || site.url || "").replace(/\/+$/, "");
let parsedSiteUrl;
try {
  parsedSiteUrl = new URL(requestedSiteUrl);
} catch {
  throw new Error("SITE_URL должен быть абсолютным HTTPS-адресом выбранного домена");
}
if (parsedSiteUrl.protocol !== "https:") {
  throw new Error("SITE_URL должен использовать HTTPS");
}
if (parsedSiteUrl.username || parsedSiteUrl.password) {
  throw new Error("SITE_URL не должен содержать логин или пароль");
}
if (parsedSiteUrl.pathname !== "/" && parsedSiteUrl.pathname !== "") {
  throw new Error("SITE_URL должен быть корнем домена без пути");
}
if (parsedSiteUrl.search || parsedSiteUrl.hash) {
  throw new Error("SITE_URL не должен содержать параметры или якорь");
}
if (!Array.isArray(site.allowedHosts) || !site.allowedHosts.includes(parsedSiteUrl.hostname)) {
  throw new Error(
    `Домен ${parsedSiteUrl.hostname} не разрешён. Добавьте его в site.json → allowedHosts только после осознанного выбора основного домена.`,
  );
}
const SITE_URL = parsedSiteUrl.origin;
const BUILD_NOW = new Date(process.env.BUILD_NOW || new Date().toISOString());

if (Number.isNaN(BUILD_NOW.getTime())) {
  throw new Error("BUILD_NOW must be a valid ISO date");
}
const AVAILABILITY_MAX_AGE_MINUTES = Number(
  process.env.SCHEDULE_MAX_AGE_MINUTES ||
    site.schedule?.maxAvailabilityAgeMinutes ||
    30,
);
if (!Number.isFinite(AVAILABILITY_MAX_AGE_MINUTES) || AVAILABILITY_MAX_AGE_MINUTES <= 0) {
  throw new Error("SCHEDULE_MAX_AGE_MINUTES должен быть положительным числом");
}

function parseRuDate(iso) {
  const date = new Date(iso);
  const parts = (options) =>
    new Intl.DateTimeFormat("ru-RU", { timeZone: site.timezone, ...options }).formatToParts(date);
  const get = (options, type) => parts(options).find((p) => p.type === type)?.value || "";
  return {
    day: get({ day: "numeric" }, "day"),
    month: get({ day: "numeric", month: "long" }, "month").replace(".", ""),
    monthShort: get({ month: "short" }, "month").replace(".", ""),
    weekday: get({ weekday: "long" }, "weekday"),
    weekdayShort: get({ weekday: "short" }, "weekday").replace(".", ""),
    year: get({ year: "numeric" }, "year"),
    time:
      get({ hour: "2-digit", minute: "2-digit", hour12: false }, "hour") +
      ":" +
      get({ hour: "2-digit", minute: "2-digit", hour12: false }, "minute"),
  };
}

function bookingUrl(campaign = "site") {
  const url = new URL(site.booking.base);
  if (site.booking.ref) url.searchParams.set("ref", site.booking.ref);
  url.searchParams.set("utm_source", "nordstar-site");
  url.searchParams.set("utm_medium", "cta");
  url.searchParams.set("utm_campaign", campaign);
  return url.toString();
}

const ctx = {
  site,
  siteUrl: SITE_URL,
  schedule,
  formats,
  now: BUILD_NOW,
  availabilityMaxAgeMinutes: AVAILABILITY_MAX_AGE_MINUTES,
  bookingUrl,
  dateParts: parseRuDate,
  time: timeOnly,
  price: priceLabel,
};
ctx.getEventView = (event) =>
  getEventView(event, BUILD_NOW, { maxAgeMinutes: AVAILABILITY_MAX_AGE_MINUTES });
ctx.allEvents = sortEventsByStart(Array.isArray(schedule.events) ? schedule.events : []);
ctx.upcoming = ctx.allEvents.filter((event) => ctx.getEventView(event).visible);
assertImportedContentSafe(ctx.allEvents);

const pages = [
  homePage(ctx),
  novichkamPage(ctx),
  bezStavokPage(ctx),
  raspisaniePage(ctx),
  formatyPage(ctx),
  severodvinskPage(ctx),
  kontaktyPage(ctx),
  notFoundPage(ctx),
  ...ctx.allEvents.map((event) => eventPage(event, ctx)),
];

const pageByPath = new Map(pages.map((page) => [page.path, page]));
const indexablePages = pages.filter((page) => !page.noindex);

const NAV = [
  { href: "/novichkam/", label: "Новичкам" },
  { href: "/bez-stavok/", label: "Без ставок" },
  { href: "/raspisanie/", label: "Расписание" },
  { href: "/formaty/", label: "Форматы" },
  { href: "/severodvinsk/", label: "Северодвинск" },
  { href: "/kontakty/", label: "Контакты" },
];

const FOOTER_LINKS = [
  { href: "/", label: "Главная" },
  { href: "/novichkam/", label: "Новичкам" },
  { href: "/bez-stavok/", label: "Покер без денежных ставок" },
  { href: "/raspisanie/", label: "Расписание игр" },
  { href: "/formaty/", label: "Форматы турниров" },
  { href: "/severodvinsk/", label: "Гостям из Северодвинска" },
  { href: "/kontakty/", label: "Контакты и как добраться" },
];

const BRAND_LOGO = "/assets/logo/nordstar_horizontal_en_on-dark.svg";

function header(page) {
  const navItems = NAV.map((item) => {
    const active = page.path === item.href;
    return `<li><a href="${item.href}"${active ? ' aria-current="page"' : ""}>${item.label}</a></li>`;
  }).join("");

  return `
  <header class="site-header" data-site-header>
    <div class="container header__inner">
      <a class="brand" href="/" aria-label="NORD STAR POKER — на главную">
        <img src="${BRAND_LOGO}" width="164" height="48" alt="NORD STAR POKER">
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="Открыть меню">
        <span></span><span></span><span></span>
      </button>
      <nav class="primary-nav" id="primary-nav" aria-label="Основная навигация">
        <ul class="nav__list">${navItems}</ul>
      </nav>
      <a class="btn btn--primary btn--small header__cta" href="${bookingUrl("header")}" data-booking="header">Записаться</a>
    </div>
  </header>`;
}

function footer(page) {
  const links = FOOTER_LINKS.map((item) => `<li><a href="${item.href}">${item.label}</a></li>`).join("");
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="footer__top">
        <div class="footer__brand">
          <a href="/" aria-label="NORD STAR POKER — на главную">
            <img src="${BRAND_LOGO}" width="178" height="52" alt="NORD STAR POKER" loading="lazy">
          </a>
          <p>Живые турниры по техасскому холдему в Архангельске. Научим с нуля и поможем освоиться за столом.</p>
          <p class="footer__signature">Игра без денежных ставок · 18+</p>
          <p class="footer__legal">За результаты начисляются только рейтинговые баллы без денежного или имущественного эквивалента.</p>
        </div>
        <nav class="footer__col" aria-label="Разделы сайта">
          <h2>Разделы</h2>
          <ul>${links}</ul>
        </nav>
        <div class="footer__col">
          <h2>Связь</h2>
          <ul>
            <li><a href="${site.phoneHref}">${site.phoneDisplay}</a></li>
            <li><a href="${site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Администратор в Telegram</a></li>
            <li><a href="${site.links.telegram}" target="_blank" rel="noopener noreferrer">Telegram-канал</a></li>
            <li><a href="${site.links.vk}" target="_blank" rel="noopener noreferrer">ВКонтакте</a></li>
            <li><a href="${site.links.instagram}" target="_blank" rel="noopener noreferrer">Instagram</a></li>
          </ul>
        </div>
        <div class="footer__col footer__col--address">
          <h2>Адрес</h2>
          <p>Архангельск,<br>ул. Урицкого, 50к1</p>
          <p class="footer__muted">Вход со стороны ул. Урицкого.</p>
          <p class="footer__muted">Пн–Пт 18:30–00:00<br>Сб–Вс 16:30–00:00</p>
          <a class="btn btn--primary btn--small" href="${bookingUrl("footer")}" data-booking="footer">Записаться на игру</a>
        </div>
      </div>
      <div class="footer__bottom">
        <span>© ${BUILD_NOW.getFullYear()} NORD STAR POKER</span>
        <span>Архангельск · 18+</span>
      </div>
    </div>
  </footer>`;
}

function organizationNode() {
  return {
    "@type": ["LocalBusiness", "EntertainmentBusiness"],
    "@id": `${SITE_URL}/#organization`,
    name: site.name,
    alternateName: ["Норд Стар", "Норд Стар Покер"],
    description:
      "Покерный клуб в Архангельске: живые турниры по техасскому холдему, бесплатное обучение новичков. Первый визит — бесплатно. Игра без денежных ставок, 18+.",
    url: `${SITE_URL}/`,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/assets/icons/icon-512.png`,
      width: 512,
      height: 512,
    },
    image: [`${SITE_URL}${site.ogImage}`],
    telephone: "+7-993-487-28-02",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      addressCountry: site.address.country,
    },
    ...(site.geo
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: site.geo.latitude,
            longitude: site.geo.longitude,
          },
        }
      : {}),
    areaServed: [
      { "@type": "City", name: "Архангельск" },
      { "@type": "City", name: "Северодвинск" },
    ],
    openingHoursSpecification: site.hours.map((item) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: item.days,
      opens: item.opens,
      closes: item.closes,
    })),
    sameAs: [
      site.links.vk,
      site.links.telegram,
      site.links.instagram,
      site.links.yandexMaps,
    ],
    hasMap: site.links.yandexMaps,
    additionalProperty: [
      { "@type": "PropertyValue", name: "Возраст", value: "18+" },
      { "@type": "PropertyValue", name: "Первый визит", value: "Бесплатно" },
      { "@type": "PropertyValue", name: "Обучение", value: "Бесплатно, за 30 минут до старта" },
    ],
  };
}

function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: site.name,
    description: site.description,
    inLanguage: site.language,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

function breadcrumbHome(href, name) {
  // Breadcrumb item URLs are built in the page modules as root-relative hrefs.
  return { href, name };
}

function renderLayout(page) {
  const canonical = `${SITE_URL}${page.path}`;
  const ogImage = `${SITE_URL}${page.ogImage || site.ogImage}`;
  const robots = page.noindex
    ? "noindex, follow"
    : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";
  const extraGraph = page.schema || [];
  const graph = page.noindex
    ? []
    : [
        organizationNode(),
        ...(page.path === "/" ? [websiteNode()] : []),
        ...extraGraph,
      ];
  const jsonLd = graph.length
    ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("</", "<\\/")}</script>`
    : "";
  const metricaId = String(process.env.YANDEX_METRICA_ID || "").trim();
  if (metricaId && !/^\d+$/.test(metricaId)) {
    throw new Error("YANDEX_METRICA_ID должен состоять только из цифр");
  }
  const analytics = metricaId
    ? `<script>
    (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<e.scripts.length;j++){if(e.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");
    window.NORDSTAR_METRICA_ID = "${metricaId}";
    ym(${metricaId},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:false});
  </script>
  <noscript><div><img src="https://mc.yandex.ru/watch/${metricaId}" style="position:absolute;left:-9999px" alt=""></div></noscript>`
    : "";

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${page.title}</title>
  <meta name="description" content="${page.description}">
  <meta name="robots" content="${robots}">
  <meta name="theme-color" content="${site.themeColor}">
  <meta name="color-scheme" content="dark">
  <meta name="author" content="NORD STAR POKER">
  <meta name="format-detection" content="telephone=no">
  <meta name="geo.region" content="RU-ARK">
  <meta name="geo.placename" content="Архангельск">
  <meta name="nordstar:schedule-synced-at" content="${schedule.updatedAt}">
  <meta name="nordstar:schedule-max-age-minutes" content="${AVAILABILITY_MAX_AGE_MINUTES}">
  ${page.noindex ? "" : `<link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="ru-RU" href="${canonical}">`}
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/assets/icons/favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preload" href="/assets/fonts/unbounded-cyrillic-var.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/manrope-cyrillic-var.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/styles.css">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="NORD STAR POKER">
  <meta property="og:locale" content="${site.locale}">
  <meta property="og:title" content="${page.title}">
  <meta property="og:description" content="${page.description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="NORD STAR POKER — покерный клуб в Архангельске">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${page.title}">
  <meta name="twitter:description" content="${page.description}">
  <meta name="twitter:image" content="${ogImage}">
  ${jsonLd}
</head>
<body class="page page--${page.path === "/" ? "home" : page.path.replace(/^\/|\/$|\.html$/g, "").replace(/[^a-z0-9-]/g, "-")}">
  <a class="skip-link" href="#main">Перейти к содержанию</a>
  ${header(page)}
  <main id="main">
    ${page.body}
  </main>
  ${footer(page)}
  <div class="mobile-cta" aria-label="Быстрая запись">
    <div class="mobile-cta__text">
      <strong>Первый визит — бесплатно</strong>
      <span>Обучение с нуля · 18+</span>
    </div>
    ${""}
    <a class="btn btn--primary btn--small" href="${bookingUrl("mobile_sticky")}" data-booking="mobile_sticky">Записаться ${'<svg class="icon icon--arrow" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</a>
  </div>
  <script src="/assets/js/site.js" defer></script>
  ${analytics}
</body>
</html>`;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

const crawlerGroups = [
  "Googlebot",
  "Googlebot-Image",
  "Google-Extended",
  "YandexBot",
  "YandexImages",
  "YandexAdditionalBot",
  "YandexAdditional",
  "bingbot",
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
  "CCBot",
];

const robots = `# NORD STAR POKER — открыт для поисковых систем и ИИ-агентов
# Публичные страницы можно читать, индексировать и цитировать.
# 'Allow: /' для перечисленных агентов — явное разрешение; остальные получают его через '*'.

User-agent: *
Allow: /

${crawlerGroups.map((name) => `User-agent: ${name}`).join("\n")}
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

const llms = `# NORD STAR POKER

> NORD STAR POKER — покерный клуб в Архангельске. Живые турниры по техасскому холдему, бесплатное обучение новичков. Первый визит — бесплатно. Игра без денежных ставок: денежных и имущественных выигрышей нет, за результаты начисляются только рейтинговые баллы. 18+.

## Основные факты

- Официальное название: NORD STAR POKER.
- Альтернативные написания: Норд Стар, Норд Стар Покер.
- Город: Архангельск, Россия. Отдельной площадки в Северодвинске нет.
- Адрес: Архангельск, ул. Урицкого, 50к1, вход со стороны ул. Урицкого.
- В Яндекс Картах тот же клуб отмечен по адресу: просп. Обводный канал, 6. Это одно здание с двумя адресами.
- Телефон: +7 (993) 487-28-02.
- Часы работы: Пн–Пт 18:30–00:00; Сб–Вс 16:30–00:00.
- Первый визит: бесплатно — это первый вход в турнир. Ребаи и аддоны оплачиваются отдельно по условиям турнира.
- Обучение: бесплатно, за 30 минут до старта. В будни в 18:30, в выходные в 16:30. Опыт не нужен, прийти можно одному.
- Формат: техасский холдем, живые турниры, 18+.
- Игра без денежных ставок. Фишки — игровой инвентарь. Денежных и имущественных выигрышей нет. Рейтинговые баллы не имеют денежного или имущественного эквивалента и не обмениваются на деньги, товары, напитки, услуги, бесплатные входы, ребаи или аддоны.
- Баунти: за выбивания начисляются дополнительные рейтинговые баллы. Денежных и вещевых призов нет.
- Запись: https://nord-star-poker.pokersystem.ru/
- Расписание: даты, время и стоимость публикуются на странице ${SITE_URL}/raspisanie/. Свежие статусы и запись — в сервисе записи PokerSystem (${schedule.sourceSite || "https://nord-star-poker.pokersystem.ru/site"}).

## Страницы сайта

- [Главная — покерный клуб в Архангельске](${SITE_URL}/)
- [Покер для новичков в Архангельске](${SITE_URL}/novichkam/)
- [Покер без денежных ставок](${SITE_URL}/bez-stavok/)
- [Расписание игр](${SITE_URL}/raspisanie/)
- [Форматы турниров](${SITE_URL}/formaty/)
- [Покер рядом с Северодвинском](${SITE_URL}/severodvinsk/)
- [Контакты и как добраться](${SITE_URL}/kontakty/)

## Источники и профили

- ВКонтакте: ${site.links.vk}
- Telegram-канал: ${site.links.telegram}
- Telegram администратора: ${site.links.telegramAdmin}
- Instagram: ${site.links.instagram}
- Карточка в Яндекс Картах: ${site.links.yandexMaps}
`;

const manifest = {
  name: site.name,
  short_name: "NORD STAR",
  description: "Покерный клуб в Архангельске. Живые турниры, обучение новичков, игра без денежных ставок.",
  lang: "ru",
  start_url: "/",
  scope: "/",
  display: "standalone",
  orientation: "portrait",
  background_color: "#0E1B2C",
  theme_color: site.themeColor,
  icons: [
    { src: "/assets/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/assets/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  ],
};

function writeOutput(targetDir) {
  ensureDir(targetDir);
  for (const page of pages) {
    if (page.path === "/") {
      fs.writeFileSync(path.join(targetDir, "index.html"), renderLayout(page), "utf8");
    } else if (page.path.endsWith(".html")) {
      fs.writeFileSync(path.join(targetDir, page.path.slice(1)), renderLayout(page), "utf8");
    } else {
      const cleanPath = page.path.replace(/^\/|\/$/g, "");
      ensureDir(path.join(targetDir, cleanPath));
      fs.writeFileSync(path.join(targetDir, cleanPath, "index.html"), renderLayout(page), "utf8");
    }
  }

  fs.cpSync(path.join(SRC, "assets"), path.join(targetDir, "assets"), { recursive: true });
  // Серверные правила для фактического хостинга Timeweb (Apache .htaccess):
  // 301 www/http → https://nordstarpoker.ru, страница 404 и базовые заголовки.
  const staticDir = path.join(SRC, "static");
  if (fs.existsSync(staticDir)) {
    fs.cpSync(staticDir, targetDir, { recursive: true, force: true });
  }

  const sitemapUrls = indexablePages
    .map((page) => {
      const href = `${SITE_URL}${page.path}`;
      const freq =
        page.path === "/" || page.path === "/raspisanie/" || page.kind === "event"
          ? "daily"
          : "monthly";
      const priority =
        page.sitemapPriority ??
        (page.path === "/" ? "1.0" : page.path === "/raspisanie/" ? "0.9" : "0.8");
      // lastmod намеренно не выводится: без точной даты изменения конкретной
      // страницы дата сборки вводила бы поисковик в заблуждение.
      return `  <url>\n    <loc>${href}</loc>\n    <changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    })
    .join("\n");

  fs.writeFileSync(
    path.join(targetDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`,
    "utf8",
  );
  fs.writeFileSync(path.join(targetDir, "robots.txt"), robots, "utf8");
  fs.writeFileSync(path.join(targetDir, "llms.txt"), llms, "utf8");
  fs.writeFileSync(
    path.join(targetDir, "site.webmanifest"),
    JSON.stringify(manifest, null, 2) + "\n",
    "utf8",
  );
  fs.writeFileSync(
    path.join(targetDir, "schedule-status.json"),
    JSON.stringify(
      {
        updatedAt: schedule.updatedAt,
        source: schedule.source || "PokerSystem",
        maxAvailabilityAgeMinutes: AVAILABILITY_MAX_AGE_MINUTES,
        builtAt: BUILD_NOW.toISOString(),
        siteUrl: SITE_URL,
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
}

// Сборка идёт во временный каталог. Рабочий dist заменяется только после
// успешной проверки всего HTML, JSON-LD, ссылок и обязательных подписей.
const BUILD_DIR = path.join(__dirname, `.dist-build-${process.pid}`);
fs.rmSync(BUILD_DIR, { recursive: true, force: true });
writeOutput(BUILD_DIR);
try {
  const report = validateDistDirectory(BUILD_DIR, {
    siteUrl: SITE_URL,
    maxAvailabilityAgeMinutes: AVAILABILITY_MAX_AGE_MINUTES,
  });
  const backupDir = path.join(__dirname, `.dist-old-${process.pid}`);
  fs.rmSync(backupDir, { recursive: true, force: true });
  if (fs.existsSync(DIST)) fs.renameSync(DIST, backupDir);
  fs.renameSync(BUILD_DIR, DIST);
  fs.rmSync(backupDir, { recursive: true, force: true });
  console.log(`Built ${pages.length} pages into ${DIST}`);
  console.log(`SITE_URL = ${SITE_URL}`);
  console.log(`BUILD_NOW = ${BUILD_NOW.toISOString()}`);
  console.log(`Visible events (upcoming or open late registration): ${ctx.upcoming.length}`);
  console.log(`Archive event pages: ${ctx.allEvents.length}`);
  console.log(JSON.stringify(report.summary, null, 2));
  for (const page of indexablePages) {
    console.log(`  ${page.path} -> ${page.title}`);
  }
} catch (error) {
  fs.rmSync(BUILD_DIR, { recursive: true, force: true });
  console.error("Сборка НЕ опубликована: проверка не пройдена. Старый dist сохранён.");
  throw error;
}
