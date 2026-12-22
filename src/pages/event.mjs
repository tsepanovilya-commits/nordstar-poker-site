import {
  btn,
  breadcrumbs,
  breadcrumbNode,
  eventSchema,
  arrowRight,
} from "../lib/ui.mjs";

function formatStatus(view, event) {
  if (view.past) return "Турнир завершён";
  if (view.live) {
    return view.availability === "open"
      ? `Игра идёт. Запись открыта до ${event.lateRegUntil}`
      : "Игра идёт. Регистрация закрыта";
  }
  if (view.availability === "open") return "Запись открыта";
  if (view.availability === "full") return "Мест нет";
  if (view.availability === "closed") return "Регистрация закрыта";
  return "Статус записи уточняйте в PokerSystem";
}

function trainingText(view, td) {
  if (view.trainingStatus === "finished") return "Обучение завершено";
  if (view.trainingStatus === "in_progress") return "Обучение идёт сейчас";
  return `Обучение в ${td.time}`;
}

export function eventPage(event, ctx) {
  const view = ctx.getEventView(event);
  const d = ctx.dateParts(event.startsAt);
  const td = ctx.dateParts(event.trainingAt);
  const dateLabel = `${d.day} ${d.month} ${d.year}`;
  const crumbs = [
    { name: "Главная", href: "/" },
    { name: "Расписание", href: "/raspisanie/" },
    { name: event.name, href: `/raspisanie/${event.id}/` },
  ];
  const isFree = Number(event.entryPrice) === 0;
  const standardPrice = isFree
    ? "Вход бесплатный для всех гостей"
    : `Обычный вход — ${ctx.price(event.entryPrice)}${event.priceSuffix ? ` ${event.priceSuffix}` : ""}`;
  const status = formatStatus(view, event);
  const booking = ctx.bookingUrl(`event_${event.id}`);
  const statusTagClass = view.past
    ? "tag tag--past"
    : view.live
      ? "tag tag--live"
      : view.availability === "open"
        ? "tag tag--free"
        : "tag tag--seats";

  let mainAction;
  if (view.past) {
    mainAction = `<a class="btn btn--primary" href="/raspisanie/">Смотреть актуальное расписание ${arrowRight}</a>`;
  } else if (view.canRegister) {
    mainAction = btn(booking, "Записаться на игру", { campaign: `event_${event.id}` });
  } else {
    mainAction = btn(booking, "Открыть в PokerSystem", {
      variant: "ghost",
      campaign: `event_${event.id}`,
    });
  }

  const seatText = view.showSeats
    ? view.availability === "full"
      ? "Мест нет"
      : `Свободно ${view.seatsFree} из ${view.seatsTotal}`
    : "Уточните в сервисе записи";
  const priceRows = [
    `<div><dt>Первый визит</dt><dd><strong>Бесплатно</strong><small>первый вход в турнир — 0 ₽</small></dd></div>`,
    `<div><dt>${isFree ? "Вход для всех" : "Обычный вход"}</dt><dd><strong>${isFree ? "Бесплатно" : ctx.price(event.entryPrice)}</strong><small>${isFree ? "для всех гостей" : event.priceSuffix || "для последующих визитов"}</small></dd></div>`,
  ];
  if (!isFree && event.priceReentry > 0) {
    priceRows.push(
      `<div><dt>Ребай</dt><dd><strong>${ctx.price(event.priceReentry)}</strong><small>если предусмотрен регламентом</small></dd></div>`,
    );
  }
  if (!isFree && event.priceAddon > 0) {
    priceRows.push(
      `<div><dt>Аддон</dt><dd><strong>${ctx.price(event.priceAddon)}</strong><small>если предусмотрен регламентом</small></dd></div>`,
    );
  }
  if (isFree && event.priceReentry > 0) {
    priceRows.push(
      `<div><dt>Ребай</dt><dd><strong>${ctx.price(event.priceReentry)}</strong><small>оплачивается отдельно</small></dd></div>`,
    );
  }
  if (isFree && event.priceAddon > 0) {
    priceRows.push(
      `<div><dt>Аддон</dt><dd><strong>${ctx.price(event.priceAddon)}</strong><small>оплачивается отдельно</small></dd></div>`,
    );
  }

  let description = `${event.name}, ${dateLabel}: старт ${d.time}, обучение ${td.time}. Первый визит — бесплатно. ${status}. Архангельск, Урицкого, 50к1.`;
  if (description.length > 175) {
    description = `${event.name}, ${dateLabel}: старт ${d.time}. Первый визит — бесплатно. ${status}. Архангельск, Урицкого, 50к1.`;
  }
  if (description.length > 175) {
    description = `${event.name}, ${dateLabel}. Первый визит — бесплатно. ${status}. Архангельск, Урицкого, 50к1.`;
  }
  const baseTitle = `${event.name} — ${dateLabel}`;
  const title =
    `${baseTitle} | NORD STAR POKER`.length <= 60
      ? `${baseTitle} | NORD STAR POKER`
      : `${baseTitle} | NORD STAR`.length <= 60
        ? `${baseTitle} | NORD STAR`
        : baseTitle;

  const body = `
  <section class="page-hero page-hero--event">
    <div class="container">
      ${breadcrumbs(crumbs)}
      <div class="page-hero__content">
        <div class="event-kicker">
          <span class="eyebrow">${event.tag}</span>
          <span class="${statusTagClass}">${status}</span>
        </div>
        <h1>${event.name} — ${dateLabel}</h1>
        <p class="page-hero__lead">${event.audience} ${event.description}</p>
        <div class="page-hero__actions">
          ${mainAction}
          ${
            view.past
              ? `<a class="btn btn--ghost" href="${booking}" target="_blank" rel="noopener noreferrer">Открыть PokerSystem</a>`
              : `<a class="btn btn--ghost" href="/raspisanie/">Всё расписание</a>`
          }
        </div>
        <p class="event-hero-note">Первый визит — бесплатно: это первый вход в турнир. Ребаи и аддоны оплачиваются отдельно по условиям турнира.</p>
      </div>
    </div>
  </section>

  <section class="section section--event">
    <div class="container split event-layout">
      <div class="split__copy">
        <span class="eyebrow">Как проходит вечер</span>
        <h2>${trainingText(view, td)}, старт в ${d.time}</h2>
        <p>${event.audience} ${event.description}</p>
        <p>Если вы впервые в клубе, приходите к началу обучения — за 30 минут до старта. Дилер объяснит правила и поможет освоиться. Можно прийти одному или с друзьями.</p>
        <div class="event-callout">
          <strong>${view.past ? "Турнир завершён" : status}</strong>
          <span>${
            view.past
              ? "Запись на этот турнир закрыта. Актуальные игры — в расписании."
              : view.availability === "open"
                ? `Свободных мест: ${view.seatsFree} из ${view.seatsTotal}. Записаться можно заранее в сервисе PokerSystem.`
                : view.availability === "full"
                  ? "Свободных мест нет. Уточните в сервисе записи, доступен ли лист ожидания."
                  : "Информация о местах могла обновиться. Проверьте статус в сервисе записи."
          }</span>
        </div>
      </div>

      <aside class="event-ticket" aria-label="Условия турнира">
        <div class="event-ticket__date">
          <span>${d.weekdayShort}</span>
          <strong>${d.day}</strong>
          <small>${d.monthShort} ${d.year}</small>
        </div>
        <dl class="rule-list">
          <div><dt>Старт</dt><dd><time datetime="${event.startsAt}">${d.time}</time></dd></div>
          <div><dt>Обучение</dt><dd><time datetime="${event.trainingAt}">${td.time}</time></dd></div>
          <div><dt>Запись</dt><dd>${event.lateRegUntil ? `до <time>${event.lateRegUntil}</time>` : "в сервисе записи"}</dd></div>
          <div><dt>Места</dt><dd${view.showSeats ? ` data-availability data-synced-at="${event.lastSyncedAt}"` : ""}>${seatText}</dd></div>
          <div><dt>Возраст</dt><dd>18+</dd></div>
        </dl>
        ${view.canRegister ? btn(booking, "Записаться на игру", { campaign: `event_ticket_${event.id}`, extraClass: "btn--wide" }) : view.past ? `<a class="btn btn--ghost btn--wide" href="/raspisanie/">Актуальное расписание</a>` : btn(booking, "Открыть в PokerSystem", { variant: "ghost", campaign: `event_ticket_${event.id}`, extraClass: "btn--wide" })}
      </aside>
    </div>
  </section>

  <section class="section section--ice">
    <div class="container event-info-grid">
      <div>
        <span class="eyebrow">Стоимость</span>
        <h2>Сколько стоит участие</h2>
        <p class="lead">Первый визит — бесплатно. Далее действует стоимость конкретного турнира; ребаи и аддоны оплачиваются отдельно, если вы их берёте.</p>
      </div>
      <div class="price-card">
        <dl class="price-list">${priceRows.join("")}</dl>
        <p class="price-card__note">Первый визит — бесплатно. Записаться лучше заранее: так администратор будет знать, что вы придёте.</p>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container split event-location">
      <div class="split__copy">
        <span class="eyebrow">Где проходит</span>
        <h2>Архангельск, ул. Урицкого, 50к1</h2>
        <p>Вход со стороны ул. Урицкого. В Яндекс Картах тот же клуб отмечен по адресу просп. Обводный канал, 6 — это одно здание с двумя адресами.</p>
        <p>Ближайшая остановка «Обводный канал / Улица Урицкого» — примерно в 14 метрах по данным Яндекс Карт. Постройте маршрут заранее, чтобы не искать вход в темноте.</p>
        <div class="split__actions">
          <a class="btn btn--secondary" href="${ctx.site.links.yandexMaps}" target="_blank" rel="noopener noreferrer">Открыть в Яндекс Картах ${'<span aria-hidden="true">↗</span>'}</a>
          <a class="btn btn--ghost" href="/kontakty/">Контакты и как добраться</a>
        </div>
      </div>
      <aside class="note-card">
        <span class="note-card__label">Перед визитом</span>
        <ul class="tick-list">
          <li>Возьмите документ, подтверждающий возраст 18+.</li>
          <li>Приходите к обучению — за 30 минут до старта.</li>
          <li>Игра без денежных ставок: только рейтинговые баллы.</li>
          <li>Если не получается найти вход, напишите администратору.</li>
        </ul>
        <a class="btn btn--ghost btn--small" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Написать администратору</a>
      </aside>
    </div>
  </section>
`;

  return {
    path: `/raspisanie/${event.id}/`,
    title,
    description,
    body,
    schema: [breadcrumbNode(crumbs, ctx.siteUrl), eventSchema(event, ctx)],
    kind: "event",
    sitemapPriority: view.past ? "0.3" : "0.7",
  };
}
