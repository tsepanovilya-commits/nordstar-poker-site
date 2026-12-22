import {
  btn,
  breadcrumbs,
  breadcrumbNode,
  faqList,
  faqNode,
  ctaBand,
} from "../lib/ui.mjs";

const CRUMBS = [
  { name: "Главная", href: "/" },
  { name: "Форматы", href: "/formaty/" },
];

const FAQ = [
  {
    q: "Сколько длится вечер?",
    a: "Обычно несколько часов. В будни ориентируйтесь примерно до полуночи, в пятницу и выходные игра может затянуться позже: всё зависит от числа участников и темпа турнира.",
  },
  {
    q: "Можно прийти одному или компанией?",
    a: "Да. Для парного покера нужна пара, в остальных форматах состав и рассадка зависят от конкретного вечера. Если планируете прийти компанией, напишите администратору заранее.",
  },
  {
    q: "Что делать, если опаздываю на обучение?",
    a: "Лучше прийти к началу обучения. Если не успеваете, напишите администратору заранее: он подскажет, можно ли присоединиться к игре после старта и до какого времени открыта запись.",
  },
  {
    q: "Как записаться на игру?",
    a: "Откройте расписание, выберите турнир и нажмите «Записаться». Откроется сервис записи PokerSystem. Если не получается, напишите администратору в Telegram. Записаться лучше заранее.",
  },
  {
    q: "Что будет, если я выбуду из турнира?",
    a: "Если фишки закончились, уточните у дилера, доступен ли ребай по условиям текущего турнира и осталось ли на него право. Если ребаев нет или они закончились, турнир для вас завершён.",
  },
  {
    q: "Нужна ли своя пара для парного покера?",
    a: "Да, для парного покера нужна пара: приходите вдвоём. Если вы один, спросите администратора заранее — он подскажет, можно ли присоединиться к другой паре.",
  },
  {
    q: "Мне обязательно выбирать конкретный формат для первого визита?",
    a: "Нет. Опыт не требуется для участия, но темп и правила у форматов разные. Мы не назначаем новичкам один универсальный формат: расскажите администратору о своём опыте и настроении, и он подскажет подходящий вечер.",
  },
];

export function formatyPage(ctx) {
  const cards = ctx.formats
    .map(
      (format, index) => `
      <article class="format-card" id="${format.id}">
        <div class="format-card__top">
          <span class="format-card__index">${String(index + 1).padStart(2, "0")}</span>
          <span class="tag">${format.tag}</span>
        </div>
        <h2>${format.title}</h2>
        <p class="format-card__short">${format.short}</p>
        <p class="format-card__full">${format.full}</p>
      </article>`,
    )
    .join("");

  const body = `
  <section class="page-hero">
    <div class="container">
      ${breadcrumbs(CRUMBS)}
      <div class="page-hero__content">
        <span class="eyebrow">Форматы</span>
        <h1>Форматы турниров NORD STAR POKER</h1>
        <p class="page-hero__lead">Каждый формат — техасский холдем с живым столом и дилером. Меняются ритм, структура и правила вечера. Выберите тот, что подходит вашему настроению.</p>
        <div class="page-hero__actions">
          ${btn(ctx.bookingUrl("formats_hero"), "Выбрать игру в расписании", { campaign: "formats_hero" })}
          <a class="btn btn--ghost" href="/raspisanie/">Посмотреть расписание</a>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--formats-page">
    <div class="container">
      <div class="format-grid">${cards}</div>
      <div class="formats-note">
        <p>Актуальные форматы, время и стоимость смотрите в <a href="/raspisanie/">расписании</a>. Первый визит — бесплатно; перед началом проводится бесплатное обучение.</p>
      </div>
    </div>
  </section>

  <section class="section section--faq">
    <div class="container faq-layout">
      <div class="faq-layout__intro">
        <span class="eyebrow">Если не знаете, что выбрать</span>
        <h2>Спросите администратора</h2>
        <p class="lead">Не будем автоматически советовать новичкам конкретный формат: темп, правила и структура у всех разные. Напишите администратору — он подскажет, какой вечер лучше подойдёт под ваш опыт и настроение.</p>
        <a class="btn btn--ghost btn--small" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Спросить администратора</a>
      </div>
      <aside class="note-card">
        <span class="note-card__label">Во всех форматах</span>
        <ul class="tick-list">
          <li>Игра без денежных ставок</li>
          <li>Только рейтинговые баллы</li>
          <li>Денежных и имущественных выигрышей нет</li>
          <li>Первый визит — бесплатно</li>
          <li>18+</li>
        </ul>
      </aside>
    </div>
  </section>

  <section class="section section--faq section--faq-bottom" id="faq">
    <div class="container faq-layout">
      <div class="faq-layout__intro">
        <span class="eyebrow">Вопросы</span>
        <h2>Коротко о форматах и вечере</h2>
        <p class="lead">Если не уверены, какой формат выбрать, напишите администратору — подскажем без автоматических рекомендаций.</p>
        <a class="btn btn--ghost btn--small" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Спросить администратора</a>
      </div>
      <div class="faq-layout__items">${faqList(FAQ)}</div>
    </div>
  </section>

  ${ctaBand(ctx, "formats_bottom", {
    title: "Найдите формат по душе",
    text: "Откройте расписание, выберите подходящий вечер и запишитесь заранее. Первый визит — бесплатно.",
    button: "Выбрать игру",
  })}
`;

  return {
    path: "/formaty/",
    title: "Форматы и правила турниров — NORD STAR POKER",
    description: "Форматы турниров NORD STAR POKER в Архангельске: Фриролл Бомбпот, Турбо, Парный покер, Классика, Фризаут Дипстек, Mystery Bounty. Игра без денежных ставок, 18+.",
    body,
    schema: [breadcrumbNode(CRUMBS, ctx.siteUrl), faqNode(FAQ, `${ctx.siteUrl}/formaty/`)],
  };
}
