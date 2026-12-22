import {
  btn,
  checkIcon,
  breadcrumbs,
  breadcrumbNode,
  ctaBand,
} from "../lib/ui.mjs";

const CRUMBS = [
  { name: "Главная", href: "/" },
  { name: "Контакты", href: "/kontakty/" },
];

export function kontaktyPage(ctx) {
  const body = `
  <section class="page-hero page-hero--compact">
    <div class="container">
      ${breadcrumbs(CRUMBS)}
      <div class="page-hero__content">
        <span class="eyebrow">Контакты</span>
        <h1>Как добраться и связаться</h1>
        <p class="page-hero__lead">NORD STAR POKER находится в Архангельске. Позвоните или напишите администратору, если хотите уточнить детали перед первым визитом.</p>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container contact-grid">
      <article class="contact-card contact-card--main">
        <span class="contact-card__label">Адрес</span>
        <h2>Архангельск,<br>ул. Урицкого, 50к1</h2>
        <p>Вход со стороны ул. Урицкого.</p>
        <p class="contact-card__small">В Яндекс Картах клуб отмечен по адресу просп. Обводный канал, 6 — это то же здание с двумя адресами.</p>
        <p class="contact-card__small">Ближайшая остановка «Обводный канал / Улица Урицкого» — примерно в 14 метрах по данным Яндекс Карт.</p>
        <a class="btn btn--secondary btn--small" href="${ctx.site.links.yandexMaps}" target="_blank" rel="noopener noreferrer">Открыть в Яндекс Картах ${'<span aria-hidden="true">↗</span>'}</a>
      </article>
      <div class="contact-stack">
        <article class="contact-card">
          <span class="contact-card__label">Телефон</span>
          <a class="contact-card__value" href="${ctx.site.phoneHref}">${ctx.site.phoneDisplay}</a>
          <p>Можно позвонить, чтобы уточнить расписание или условия участия.</p>
        </article>
        <article class="contact-card">
          <span class="contact-card__label">Telegram</span>
          <a class="contact-card__link" href="${ctx.site.links.telegram}" target="_blank" rel="noopener noreferrer">Канал клуба <span aria-hidden="true">↗</span></a>
          <a class="contact-card__link" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Администратор — @third_from_right <span aria-hidden="true">↗</span></a>
          <p>Вопросы о первом визите, записи и форматах можно задать администратору.</p>
        </article>
        <article class="contact-card">
          <span class="contact-card__label">Социальные сети</span>
          <a class="contact-card__link" href="${ctx.site.links.vk}" target="_blank" rel="noopener noreferrer">ВКонтакте — NORD STAR Покер Архангельск <span aria-hidden="true">↗</span></a>
          <a class="contact-card__link" href="${ctx.site.links.instagram}" target="_blank" rel="noopener noreferrer">Instagram — @nord_star_poker <span aria-hidden="true">↗</span></a>
        </article>
      </div>
    </div>
  </section>

  <section class="section section--route">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">Как найти вход</span>
        <h2>Ориентиры у здания</h2>
        <p class="lead">Клуб находится в здании на пересечении улицы Урицкого и Обводного канала. В картах адрес может выглядеть иначе — ориентируйтесь на вход со стороны Урицкого.</p>
      </div>
      <div class="principles">
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Остановка и подход</h3>
          <p>Ближайшая остановка — «Обводный канал / Улица Урицкого», около 14 метров от здания по данным Яндекс Карт. Вход в клуб — со стороны ул. Урицкого.</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Парковка</h3>
          <p>Отдельная парковка клубом не заявлена. В отзывах на Яндекс Картах гости упоминают парковку; конкретные места и правила уточняйте у администратора и на карте города.</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Доступность входа</h3>
          <p>По данным Яндекс Карт, вход не обозначен как доступный для инвалидной коляски. Если вам нужна помощь или особые условия, напишите администратору заранее — подскажут, что предусмотреть.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section section--ice">
    <div class="container">
      <div class="hours-grid">
        <div>
          <span class="eyebrow">Когда мы работаем</span>
          <h2>Часы работы</h2>
          <p class="lead">Часы работы клуба — ниже. Время обучения, старта и окончания записи зависит от конкретного турнира: смотрите его в расписании. Обычно обучение начинается за 30 минут до старта.</p>
        </div>
        <div class="hours-card">
          ${ctx.site.hours
            .map(
              (item) => `<div class="hours-card__row"><span>${item.label}</span><strong>${item.value}</strong></div>`,
            )
            .join("")}
          <p class="hours-card__note">В понедельник игр может не быть — актуальные даты смотрите в <a href="/raspisanie/">расписании</a>.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container split">
      <div class="split__copy">
        <span class="eyebrow">Первый визит</span>
        <h2>Мы поможем не потеряться на месте</h2>
        <p>Вход со стороны ул. Урицкого. Если не получается найти дверь или есть вопрос по игре, напишите администратору в Telegram — вам подскажут.</p>
        <p>Первый визит — бесплатно: это первый вход в турнир. Перед началом проходит бесплатное обучение: в будни в 18:30, в выходные в 16:30.</p>
        <div class="split__actions">
          ${btn(ctx.bookingUrl("contacts_mid"), "Записаться на игру", { campaign: "contacts_mid" })}
          <a class="btn btn--ghost" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Написать администратору</a>
        </div>
      </div>
      <aside class="route-card route-card--simple">
        <span class="route-card__label">Ориентир</span>
        <h3>Урицкого, 50к1</h3>
        <p>Вход со стороны ул. Урицкого. Если вы уже были у нас и ищете клуб в Яндекс Картах, там он может отображаться по адресу просп. Обводный канал, 6 — это всё то же здание.</p>
        <a class="btn btn--secondary btn--small" href="${ctx.site.links.yandexMaps}" target="_blank" rel="noopener noreferrer">Построить маршрут ${'<span aria-hidden="true">↗</span>'}</a>
      </aside>
    </div>
  </section>

  ${ctaBand(ctx, "contacts_bottom", {
    title: "Хотите за стол? Начните с записи",
    text: "Выберите удобную игру в расписании. Первый визит — бесплатно, обучение — за 30 минут до старта.",
    button: "Записаться на игру",
  })}
`;

  return {
    path: "/kontakty/",
    title: "Контакты и как добраться — NORD STAR POKER",
    description: "NORD STAR POKER: Архангельск, ул. Урицкого, 50к1, вход со стороны Урицкого. Телефон +7 (993) 487-28-02. Часы работы, Telegram, VK и запись на игру.",
    body,
    schema: [breadcrumbNode(CRUMBS, ctx.siteUrl)],
  };
}
