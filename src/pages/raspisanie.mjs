import {
  btn,
  breadcrumbs,
  breadcrumbNode,
  eventCard,
  eventSchema,
  faqList,
  faqNode,
  ctaBand,
} from "../lib/ui.mjs";

const CRUMBS = [
  { name: "Главная", href: "/" },
  { name: "Расписание", href: "/raspisanie/" },
];

const FAQ = [
  {
    q: "Когда проходит обучение?",
    a: "За 30 минут до старта: в будни в 18:30, в выходные в 16:30. Обучение бесплатное, прийти можно без опыта и без компании.",
  },
  {
    q: "Первый визит действительно бесплатный?",
    a: "Да. Первый визит — бесплатно: это первый вход в турнир. Ребаи и аддоны оплачиваются отдельно по условиям игры; обычная стоимость входа указана в карточке турнира.",
  },
  {
    q: "Как записаться?",
    a: "Нажмите «Записаться на игру» в карточке подходящего турнира. Откроется сервис записи клуба, где можно выбрать дату. Если возникнут вопросы, напишите администратору в Telegram.",
  },
  {
    q: "Расписание может меняться?",
    a: "Да. Даты, время, форматы и стоимость уточняйте в актуальном расписании на этой странице и в сервисе записи. Если сомневаетесь, напишите администратору.",
  },
];

export function raspisaniePage(ctx) {
  const updated = ctx.dateParts(ctx.schedule.updatedAt);
  const events = ctx.upcoming;
  const grid = events.length
    ? `<div class="events-grid events-grid--full">${events.map((event) => eventCard(event, ctx, { prefix: "schedule" })).join("")}</div>`
    : `<div class="empty-state empty-state--wide"><h2>Ближайшие игры скоро появятся</h2><p>Актуальные даты всегда доступны в сервисе записи NORD STAR POKER.</p>${btn(ctx.bookingUrl("schedule_empty"), "Открыть расписание", { campaign: "schedule_empty" })}</div>`;

  const body = `
  <section class="page-hero page-hero--compact">
    <div class="container">
      ${breadcrumbs(CRUMBS)}
      <div class="page-hero__content">
        <span class="eyebrow">Расписание</span>
        <h1>Расписание игр в Архангельске</h1>
        <p class="page-hero__lead">Ближайшие турниры NORD STAR POKER. Первый визит — бесплатно, перед началом — бесплатное обучение. Нажмите «Записаться», чтобы выбрать игру в сервисе записи.</p>
        <p class="updated"><span class="updated__dot" aria-hidden="true"></span><span class="updated__text">Расписание обновлено ${updated.day} ${updated.month} ${updated.year}, ${updated.time} МСК · источник — <a href="${ctx.schedule.sourceSite}" target="_blank" rel="noopener noreferrer">PokerSystem</a></span></p>
      </div>
    </div>
  </section>

  <section class="section section--schedule">
    <div class="container">
      <div class="schedule-intro">
        <p><strong>Первый визит — бесплатно:</strong> это первый вход в турнир. Ребаи и аддоны оплачиваются отдельно по условиям игры. Обучение бесплатное и начинается за 30 минут до старта. Если турнир уже начался, записаться можно до окончания поздней регистрации — статус виден в карточке.</p>
      </div>
      ${grid}
      ${events.length ? `<p class="schedule-footnote">Даты, время, стоимость и количество свободных мест загружаются из расписания клуба на PokerSystem. Цены указаны для обычного входа. Первый визит — бесплатно: первый вход в турнир. В понедельник игр может не быть; актуальные даты смотрите в сервисе записи.</p>` : ""}
    </div>
  </section>

  <section class="section section--faq section--faq-bottom">
    <div class="container faq-layout">
      <div class="faq-layout__intro">
        <span class="eyebrow">Перед записью</span>
        <h2>Коротко о расписании</h2>
        <p class="lead">Всё, что стоит знать перед выбором даты.</p>
        <a class="btn btn--ghost btn--small" href="/novichkam/">Я иду впервые</a>
      </div>
      <div class="faq-layout__items">${faqList(FAQ)}</div>
    </div>
  </section>

  ${ctaBand(ctx, "schedule_bottom", {
    title: "Выберите игру — и до встречи за столом",
    text: "Запись занимает пару минут. Если вы впервые, первый визит для вас бесплатный.",
    button: "Открыть сервис записи",
  })}
`;

  return {
    path: "/raspisanie/",
    title: "Расписание турниров в Архангельске — NORD STAR POKER",
    description: "Актуальное расписание турниров NORD STAR POKER в Архангельске: даты, время обучения и старта, стоимость входа. Первый визит — бесплатно. Запись онлайн.",
    body,
    schema: [
      breadcrumbNode(CRUMBS, ctx.siteUrl),
      faqNode(FAQ, `${ctx.siteUrl}/raspisanie/`),
      ...events.map((event) => eventSchema(event, ctx)),
    ],
  };
}
