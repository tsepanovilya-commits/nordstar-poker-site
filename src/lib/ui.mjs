import { getEventView } from "./event-state.mjs";

export const esc = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export const arrowRight = `
<svg class="icon icon--arrow" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
  <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const arrowDown = `
<svg class="icon icon--arrow-down" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
  <path d="M12 4v15M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const checkIcon = `
<svg class="icon icon--check" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
  <path d="M5 12.5l4.4 4.4L19.2 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const starMini = `
<svg class="star-mini" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
  <path d="M12 1.5c.7 6 4.5 9.8 10.5 10.5-6 .7-9.8 4.5-10.5 10.5C11.3 16.5 7.5 12.7 1.5 12 7.5 11.3 11.3 7.5 12 1.5Z" fill="currentColor"/>
</svg>`;

export function btn(href, label, options = {}) {
  const {
    variant = "primary",
    campaign = "",
    icon = true,
    extraClass = "",
    attrs = "",
  } = options;
  const classes = ["btn", `btn--${variant}`, extraClass].filter(Boolean).join(" ");
  const data = campaign ? ` data-booking="${esc(campaign)}"` : "";
  const safeHref = esc(href);
  return `<a class="${classes}" href="${safeHref}"${data}${attrs}>${label}${icon ? arrowRight : ""}</a>`;
}

export function heroWaves() {
  let paths = "";
  for (let i = 0; i < 12; i += 1) {
    const y = 170 + i * 13;
    const d = `M -80 ${y + 70} C 130 ${y - 55}, 280 ${y + 120}, 470 ${y + 15} S 790 ${y - 70}, 920 ${y + 45}`;
    paths += `<path d="${d}" opacity="${(0.28 - i * 0.017).toFixed(3)}"/>`;
  }
  return `<svg class="hero-waves" viewBox="0 0 820 570" fill="none" aria-hidden="true" focusable="false"><g stroke="#3FD1B5" stroke-width="1.1">${paths}</g></svg>`;
}

function parseRuDate(iso, timeZone = "Europe/Moscow") {
  const date = new Date(iso);
  const parts = (options) =>
    new Intl.DateTimeFormat("ru-RU", { timeZone, ...options }).formatToParts(date);
  const get = (options, type) => parts(options).find((p) => p.type === type)?.value || "";
  return {
    day: get({ day: "numeric" }, "day"),
    month: get({ day: "numeric", month: "long" }, "month").replace(".", ""),
    monthShort: get({ month: "short" }, "month").replace(".", ""),
    weekday: get({ weekday: "long" }, "weekday"),
    weekdayShort: get({ weekday: "short" }, "weekday").replace(".", ""),
    time: get({ hour: "2-digit", minute: "2-digit", hour12: false }, "hour") +
      ":" +
      get({ hour: "2-digit", minute: "2-digit", hour12: false }, "minute"),
    year: get({ year: "numeric" }, "year"),
  };
}

export function timeOnly(iso, timeZone = "Europe/Moscow") {
  return parseRuDate(iso, timeZone).time;
}

export function priceLabel(value) {
  if (!value) return "бесплатно";
  return `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
}

export function eventCard(event, ctx, options = {}) {
  const { prefix = "schedule", headingLevel = "h3" } = options;
  const d = parseRuDate(event.startsAt, ctx.site.timezone);
  const td = parseRuDate(event.trainingAt, ctx.site.timezone);
  const view = ctx.getEventView
    ? ctx.getEventView(event)
    : getEventView(event, new Date());
  const booking = ctx.bookingUrl(`${prefix}_${event.id}`);
  const eventUrl = `/raspisanie/${event.id}/`;
  const isFree = Number(event.entryPrice) === 0;
  const priceMain = isFree ? "Вход бесплатный" : "Первый визит — бесплатно";
  const priceSub = isFree
    ? "Для всех гостей"
    : `Обычный вход — ${priceLabel(event.entryPrice)}${event.priceSuffix ? ` ${event.priceSuffix}` : ""} · ребаи и аддоны отдельно`;
  const syncedAttr = event.lastSyncedAt ? ` data-synced-at="${esc(event.lastSyncedAt)}"` : "";

  let availabilityTag = "";
  if (view.fresh && view.availability === "open" && view.showSeats) {
    availabilityTag = `<span class="tag tag--seats" data-availability${syncedAttr}>Свободно ${view.seatsFree} из ${view.seatsTotal}</span>`;
  } else if (view.fresh && view.availability === "full") {
    availabilityTag = `<span class="tag tag--seats" data-availability${syncedAttr}>Мест нет</span>`;
  } else if (view.fresh && view.availability === "closed") {
    availabilityTag = `<span class="tag tag--seats">Регистрация закрыта</span>`;
  }
  const liveTag = view.live
    ? `<span class="tag tag--live">Игра идёт</span>`
    : "";
  const trainingValue =
    view.trainingStatus === "finished"
      ? "Завершено"
      : view.trainingStatus === "in_progress"
        ? "Идёт сейчас"
        : `<time datetime="${esc(event.trainingAt)}">${esc(td.time)}</time>`;
  let registrationValue = "Уточнить в PokerSystem";
  if (view.fresh) {
    if (view.availability === "open") registrationValue = `открыта до <time>${esc(event.lateRegUntil || "")}</time>`;
    else if (view.availability === "full") registrationValue = "мест нет";
    else if (view.availability === "closed") registrationValue = "закрыта";
  }
  const action = view.canRegister
    ? btn(booking, "Записаться на игру", { campaign: `${prefix}_${event.id}`, extraClass: "btn--wide" })
    : btn(booking, "Открыть в PokerSystem", { variant: "ghost", campaign: `${prefix}_${event.id}`, extraClass: "btn--wide" });
  return `
  <article class="event-card${isFree ? " event-card--free" : ""}${view.live ? " event-card--live" : ""}">
    <div class="event-card__top">
      <div class="event-date" aria-label="${esc(d.day)} ${esc(d.month)}, ${esc(d.weekday)}">
        <span class="event-date__weekday">${esc(d.weekdayShort)}</span>
        <span class="event-date__day">${esc(d.day)}</span>
        <span class="event-date__month">${esc(d.monthShort)}</span>
      </div>
      <div class="event-card__info">
        <div class="event-card__tags">
          <span class="tag">${esc(event.tag)}</span>
          ${isFree ? '<span class="tag tag--free">Вход бесплатный</span>' : ""}
          ${liveTag}
          ${availabilityTag}
        </div>
        <${headingLevel} class="event-card__name"><a href="${eventUrl}">${esc(event.name)}</a></${headingLevel}>
        <p class="event-card__desc">${esc(event.description)}</p>
      </div>
    </div>
    <dl class="event-card__meta">
      <div><dt>Обучение</dt><dd>${trainingValue}</dd></div>
      <div><dt>Старт</dt><dd><time datetime="${esc(event.startsAt)}">${esc(d.time)}</time></dd></div>
      <div><dt>Запись</dt><dd>${registrationValue}</dd></div>
      <div><dt>Стоимость</dt><dd><strong>${esc(priceMain)}</strong><small>${esc(priceSub)}</small></dd></div>
    </dl>
    ${action}
    <a class="event-card__more" href="${eventUrl}">Условия и детали турнира <span aria-hidden="true">→</span></a>
  </article>`;
}

export function faqList(items, options = {}) {
  const { idPrefix = "faq" } = options;
  return `<div class="faq">${items
    .map(
      (item, index) => `
    <details class="faq__item"${index === 0 ? " open" : ""}>
      <summary class="faq__question">${esc(item.q)}<span class="faq__plus" aria-hidden="true"></span></summary>
      <div class="faq__answer"><p>${esc(item.a)}</p></div>
    </details>`,
    )
    .join("")}</div>`;
}

export function faqNode(items, pageUrl) {
  return {
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function breadcrumbs(items) {
  return `<nav class="breadcrumbs" aria-label="Навигационная цепочка"><ol>${items
    .map((item, index) => {
      const last = index === items.length - 1;
      return `<li>${
        last
          ? `<span aria-current="page">${esc(item.name)}</span>`
          : `<a href="${esc(item.href)}">${esc(item.name)}</a>`
      }</li>`;
    })
    .join("")}</ol></nav>`;
}

export function breadcrumbNode(items, siteUrl) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: siteUrl + item.href,
    })),
  };
}

export function ctaBand(ctx, campaign, options = {}) {
  const {
    title = "Первый визит — бесплатно. Осталось выбрать вечер.",
    text = "Запишитесь заранее: администратор будет знать, что вы приедете, а мы подскажем, когда лучше прийти в первый раз.",
    button = "Записаться на игру",
  } = options;
  return `
  <section class="cta-section" aria-labelledby="cta-title">
    <div class="container">
      <div class="cta-band">
        <div class="cta-band__mark" aria-hidden="true">
          <img src="/assets/logo/nordstar_mark_on-dark.svg" width="200" height="200" alt="" loading="lazy">
        </div>
        <div class="cta-band__copy">
          <span class="eyebrow">NORD STAR POKER</span>
          <h2 id="cta-title">${esc(title)}</h2>
          <p>${esc(text)}</p>
        </div>
        <div class="cta-band__action">
          ${btn(ctx.bookingUrl(campaign), button, { campaign })}
          <span class="cta-band__note">18+ · Игра без денежных ставок</span>
        </div>
      </div>
    </div>
  </section>`;
}

export function sectionHead({ eyebrow, title, text = "", id = "" }) {
  return `
  <div class="section-head">
    <span class="eyebrow">${esc(eyebrow)}</span>
    <h2${id ? ` id="${esc(id)}"` : ""}>${esc(title)}</h2>
    ${text ? `<p class="lead">${esc(text)}</p>` : ""}
  </div>`;
}

export function eventSchema(event, ctx) {
  const orgId = `${ctx.siteUrl}/#organization`;
  const view = ctx.getEventView
    ? ctx.getEventView(event)
    : getEventView(event, new Date());
  const eventUrl = `${ctx.siteUrl}/raspisanie/${event.id}/`;
  const sourceStatus = String(event.sourceStatus || event.status || "").toLowerCase();
  const eventStatus =
    sourceStatus === "cancelled" || sourceStatus === "canceled"
      ? "https://schema.org/EventCancelled"
      : sourceStatus === "postponed"
        ? "https://schema.org/EventPostponed"
        : sourceStatus === "rescheduled"
          ? "https://schema.org/EventRescheduled"
          : "https://schema.org/EventScheduled";
  const node = {
    "@type": "Event",
    "@id": eventUrl,
    url: eventUrl,
    name: event.name,
    description: event.description,
    startDate: event.startsAt,
    eventStatus,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    typicalAgeRange: "18+",
    location: {
      "@type": "Place",
      name: "NORD STAR POKER",
      address: {
        "@type": "PostalAddress",
        streetAddress: "ул. Урицкого, 50к1",
        addressLocality: "Архангельск",
        addressCountry: "RU",
      },
      ...(ctx.site.geo
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: ctx.site.geo.latitude,
              longitude: ctx.site.geo.longitude,
            },
          }
        : {}),
    },
    organizer: { "@id": orgId },
  };
  // Предложение записи публикуется только когда оно подтверждено свежими
  // данными PokerSystem. При полном зале — SoldOut, без обещания места.
  if (view.availability === "open" || view.availability === "full") {
    const availability =
      view.availability === "full"
        ? "https://schema.org/SoldOut"
        : "https://schema.org/InStock";
    const offerUrl = ctx.bookingUrl(`schema_${event.id}`);
    const offers = [];
    if (Number(event.entryPrice) === 0) {
      offers.push({
        "@type": "Offer",
        name: "Вход бесплатный",
        price: "0",
        priceCurrency: "RUB",
        availability,
        url: offerUrl,
      });
    } else {
      offers.push({
        "@type": "Offer",
        name: "Первый визит",
        price: "0",
        priceCurrency: "RUB",
        availability,
        url: offerUrl,
        description:
          "Первый вход в турнир для нового гостя — бесплатно. Ребаи и аддоны оплачиваются отдельно по условиям турнира.",
      });
      offers.push({
        "@type": "Offer",
        name: event.priceSuffix ? "Обычный вход (за пару)" : "Обычный вход",
        price: String(event.entryPrice),
        priceCurrency: "RUB",
        availability,
        url: offerUrl,
        description: event.priceSuffix
          ? "Стандартная стоимость входа для пары."
          : "Стандартная стоимость входа для последующих визитов.",
      });
    }
    node.offers = offers;
  }
  return node;
}
