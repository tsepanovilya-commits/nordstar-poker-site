import {
  btn,
  checkIcon,
  starMini,
  heroWaves,
  eventCard,
  faqList,
  faqNode,
  eventSchema,
  ctaBand,
} from "../lib/ui.mjs";

const FAQ = [
  {
    q: "Я никогда не играл. Можно прийти?",
    a: "Да. Перед началом проходит бесплатное обучение за 30 минут до старта: в будни в 18:30, в выходные в 16:30. Опыт и своя компания не нужны — можно прийти одному.",
  },
  {
    q: "Сколько стоит первый визит?",
    a: "Первый визит — бесплатно: это первый вход в турнир. Ребаи и аддоны оплачиваются отдельно по условиям игры. Обычная стоимость входа указана в карточке турнира.",
  },
  {
    q: "Это игра на деньги?",
    a: "Нет. Игра без денежных ставок: фишки — игровой инвентарь, денежных и имущественных выигрышей нет. За результаты начисляются только рейтинговые баллы без денежного или имущественного эквивалента; обменять их нельзя.",
  },
  {
    q: "Что такое баунти?",
    a: "За выбивание в турнирах с баунти начисляются дополнительные рейтинговые баллы. Денежных и вещевых призов нет. Подробности начисления — у администратора.",
  },
  {
    q: "Где находится клуб?",
    a: "Архангельск, ул. Урицкого, 50к1; вход со стороны Урицкого. В Яндекс Картах клуб отмечен по адресу просп. Обводный канал, 6 — это то же здание с двумя адресами. В Северодвинске площадки нет.",
  },
  {
    q: "Можно ли прийти одному?",
    a: "Да. Приходите одни — встретим, поможем освоиться и посадим за стол. Можно прийти и с друзьями.",
  },
  {
    q: "Как записаться?",
    a: "Нажмите «Записаться на игру» — откроется сервис записи клуба. Выберите удобный турнир и дату. Если не получается, напишите администратору в Telegram.",
  },
];

function nextGameCard(event, ctx) {
  if (!event) {
    return `
    <aside class="hero-game hero-game--empty" aria-label="Расписание игр">
      <span class="pill">Расписание</span>
      <h2 class="hero-game__name">Новые даты уже скоро</h2>
      <p class="hero-game__desc">Актуальные игры всегда доступны в сервисе записи NORD STAR POKER.</p>
      ${btn(ctx.bookingUrl("home_hero_empty"), "Открыть расписание", { campaign: "home_hero_empty", extraClass: "btn--wide" })}
    </aside>`;
  }

  const d = ctx.dateParts(event.startsAt);
  const td = ctx.dateParts(event.trainingAt);
  const view = ctx.getEventView(event);
  const free = Number(event.entryPrice) === 0;
  const priceNote = free
    ? "Вход бесплатный для всех гостей"
    : `Первый визит — бесплатно · обычный вход — ${ctx.price(event.entryPrice)}${event.priceSuffix ? ` ${event.priceSuffix}` : ""}`;
  const seatNote = view.showSeats
    ? view.availability === "full"
      ? "Мест нет"
      : `Свободно ${view.seatsFree} из ${view.seatsTotal}`
    : "";
  const trainingValue =
    view.trainingStatus === "finished"
      ? "Завершено"
      : view.trainingStatus === "in_progress"
        ? "Идёт сейчас"
        : td.time;
  const topTag = view.live
    ? "Игра идёт"
    : free
      ? "Вход бесплатный"
      : "Первый визит — бесплатно";
  const action = view.canRegister
    ? btn(ctx.bookingUrl("home_next_game"), "Записаться на игру", { campaign: "home_next_game", extraClass: "btn--wide" })
    : btn(ctx.bookingUrl("home_next_game"), "Открыть в PokerSystem", { variant: "ghost", campaign: "home_next_game", extraClass: "btn--wide" });
  return `
  <aside class="hero-game${view.live ? " hero-game--live" : ""}" aria-label="${view.live ? "Игра идёт" : "Ближайшая игра"}">
    <div class="hero-game__top">
      <span class="pill">${view.live ? "Сейчас в клубе" : "Ближайшая игра"}</span>
      <span class="tag ${view.live ? "tag--live" : free ? "tag--free" : ""}">${topTag}</span>
    </div>
    <div class="hero-game__date">
      <time datetime="${event.startsAt}" aria-label="${d.day} ${d.month}, ${d.weekday}">
        <span class="hero-game__day">${d.day}</span>
        <span class="hero-game__month">${d.month}<small>${d.weekday}</small></span>
      </time>
    </div>
    <h2 class="hero-game__name">${event.name}</h2>
    <p class="hero-game__audience"><strong>Кому подходит:</strong> ${event.audience}</p>
    <p class="hero-game__desc">${event.description}</p>
    <dl class="hero-game__meta">
      <div><dt>Обучение</dt><dd>${trainingValue}</dd></div>
      <div><dt>Старт</dt><dd>${ctx.time(event.startsAt)}</dd></div>
      <div><dt>Адрес</dt><dd>Урицкого, 50к1</dd></div>
    </dl>
    ${action}
    <p class="hero-game__fine">${seatNote ? `<span data-availability data-synced-at="${event.lastSyncedAt || ""}">${seatNote} · </span>` : ""}${priceNote}</p>
    <p class="hero-game__legal">18+ · Игра без денежных ставок</p>
  </aside>`;
}

export function homePage(ctx) {
  const next = ctx.upcoming[0];
  const previewEvents = ctx.upcoming.slice(0, 3);
  const updated = ctx.dateParts(ctx.schedule.updatedAt);
  const eventList = previewEvents.length
    ? `<div class="events-grid">${previewEvents.map((event) => eventCard(event, ctx, { prefix: "home_event" })).join("")}</div>`
    : `<div class="empty-state"><p>Ближайшие даты скоро появятся. Актуальное расписание всегда доступно в сервисе записи.</p>${btn(ctx.bookingUrl("home_empty_schedule"), "Открыть расписание", { campaign: "home_empty_schedule" })}</div>`;

  const body = `
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero__bg" aria-hidden="true">
      ${heroWaves()}
      <img class="hero__star" src="/assets/logo/nordstar_mark_on-dark.svg" width="520" height="520" alt="" loading="eager">
    </div>
    <div class="container hero__inner">
      <div class="hero__copy">
        <p class="kicker"><span class="kicker__star">${starMini}</span> NORD STAR POKER · Архангельск</p>
        <h1 id="hero-title">Покерный клуб в Архангельске, где начинают <span class="text-aurora">с нуля</span></h1>
        <p class="hero__lead">Живые турниры по техасскому холдему. Приходите одни или с друзьями: бесплатно научим, посадим за стол и поможем освоиться.</p>
        <div class="hero__actions">
          ${btn(ctx.bookingUrl("home_hero"), "Записаться на игру", { campaign: "home_hero" })}
          <a class="btn btn--ghost" href="#next-games">Посмотреть расписание</a>
        </div>
        <ul class="hero__trust" aria-label="Что важно знать">
          <li>${checkIcon}<span>Первый визит — бесплатно</span></li>
          <li>${checkIcon}<span>Обучение с нуля</span></li>
          <li>${checkIcon}<span>Можно прийти одному</span></li>
        </ul>
      </div>
      <div class="hero__visual">
        ${nextGameCard(next, ctx)}
      </div>
    </div>
  </section>

  <section class="section section--how" id="how">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">Первый раз?</span>
        <h2>Первый вечер проходит спокойно</h2>
        <p class="lead">Не нужно знать правила наизусть, приходить с компанией или покупать что-то с собой. Мы встретим, объясним и поможем сесть за стол.</p>
      </div>
      <div class="steps">
        <article class="step-card">
          <span class="step-card__num">01</span>
          <h3>Запишитесь заранее</h3>
          <p>Выберите игру на сайте записи. Если сомневаетесь, какой вечер лучше для старта, напишите администратору в Telegram — подскажем.</p>
        </article>
        <article class="step-card">
          <span class="step-card__num">02</span>
          <h3>Приходите к обучению</h3>
          <p>За 30 минут до старта дилер объяснит правила, покажет ход раздачи и ответит на вопросы. В будни обучение в 18:30, в выходные — в 16:30.</p>
        </article>
        <article class="step-card">
          <span class="step-card__num">03</span>
          <h3>Садитесь играть</h3>
          <p>Встретим, поможем с посадкой и подскажем по ходу. За столом — живые люди и спокойная атмосфера, а не экзамен.</p>
        </article>
      </div>
      <div class="section-tail">
        <a class="text-link" href="/novichkam/">Подробнее для новичков <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </section>

  <section class="section section--split">
    <div class="container split">
      <div class="split__copy">
        <span class="eyebrow">Что за игра</span>
        <h2>Техасский холдем — без денежных ставок</h2>
        <p>В NORD STAR POKER играют в техасский холдем — карточную игру, где важны логика, внимание и умение читать ситуацию за столом.</p>
        <p>Формат клуба — игра без денежных ставок. Фишки здесь игровой инвентарь, денежных и имущественных выигрышей нет. За результаты начисляются только рейтинговые баллы: у них нет денежного эквивалента, обменять их нельзя.</p>
        <a class="text-link" href="/bez-stavok/">Как устроен формат без ставок <span aria-hidden="true">→</span></a>
      </div>
      <aside class="rule-card" aria-label="Коротко о клубе">
        <span class="rule-card__label">Коротко о клубе</span>
        <dl class="rule-list">
          <div><dt>Игра</dt><dd>Техасский холдем</dd></div>
          <div><dt>Формат</dt><dd>Живые турниры, 18+</dd></div>
          <div><dt>Обучение</dt><dd>Бесплатно, за 30 минут до старта</dd></div>
          <div><dt>Первый визит</dt><dd>Бесплатно</dd></div>
          <div><dt>Результат</dt><dd>Только рейтинговые баллы</dd></div>
        </dl>
      </aside>
    </div>
  </section>

  <section class="section section--ice">
    <div class="container">
      <div class="ice-grid">
        <div class="ice-copy">
          <span class="eyebrow">Атмосфера</span>
          <h2>Сюда приходят за игрой и компанией</h2>
          <p class="lead">Спокойный вечер без пафоса и лишнего давления. Можно прийти одному, познакомиться за столом и вернуться уже в знакомую компанию.</p>
          <div class="ice-points">
            <div class="ice-point"><span>01</span><p>Новичкам помогают разобраться с нуля.</p></div>
            <div class="ice-point"><span>02</span><p>Дилер подскажет, когда ваш ход.</p></div>
            <div class="ice-point"><span>03</span><p>Игры проходят каждую неделю по расписанию.</p></div>
          </div>
        </div>
        <aside class="rating-card" aria-label="Рейтинг клуба">
          <span class="rating-card__label">Оценка гостей</span>
          <div class="rating-card__score"><strong>4,8</strong><span>из 5</span></div>
          <div class="rating-card__stars" aria-hidden="true">★★★★★</div>
          <p>15 оценок на Яндекс Картах</p>
          <a class="text-link text-link--dark" href="${ctx.site.links.yandexMaps}" target="_blank" rel="noopener noreferrer">Посмотреть карточку <span aria-hidden="true">↗</span></a>
        </aside>
      </div>
    </div>
  </section>

  <section class="section" id="next-games">
    <div class="container">
      <div class="section-head section-head--row">
        <div>
          <span class="eyebrow">Расписание</span>
          <h2>Ближайшие игры в Архангельске</h2>
        </div>
        <a class="btn btn--ghost btn--small" href="/raspisanie/">Всё расписание ${'<span aria-hidden="true">→</span>'}</a>
      </div>
      <p class="schedule-note">Первый визит — бесплатно. Стоимость обычного входа и платные опции зависят от турнира.</p>
      <p class="schedule-updated-inline">Данные расписания — PokerSystem · обновлено ${updated.day} ${updated.month} ${updated.year}, ${updated.time} МСК</p>
      ${eventList}
    </div>
  </section>

  <section class="section section--formats">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">Форматы</span>
        <h2>Можно выбрать вечер по настроению</h2>
        <p class="lead">От спокойной классики до динамичного турбо и парной игры. Все форматы — техасский холдем в клубе без денежных ставок.</p>
      </div>
      <div class="format-preview">
        <a class="format-tile" href="/formaty/#bombpot">
          <span class="format-tile__tag">Бесплатный вход</span>
          <h3>Фриролл Бомбпот</h3>
          <p>Бесплатный вход и особый ритм первой раздачи каждого уровня.</p>
          <span class="format-tile__link">Подробнее <span aria-hidden="true">→</span></span>
        </a>
        <a class="format-tile" href="/formaty/#paired">
          <span class="format-tile__tag">Для компании</span>
          <h3>Парный покер</h3>
          <p>Приходите вдвоём: часть вечера играете отдельно, затем объединяете фишки.</p>
          <span class="format-tile__link">Подробнее <span aria-hidden="true">→</span></span>
        </a>
        <a class="format-tile" href="/formaty/#classic">
          <span class="format-tile__tag">Для вдумчивой игры</span>
          <h3>Классика</h3>
          <p>Размеренный техасский холдем и разговор за столом.</p>
          <span class="format-tile__link">Подробнее <span aria-hidden="true">→</span></span>
        </a>
      </div>
      <div class="section-tail">
        <a class="text-link" href="/formaty/">Все форматы <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </section>

  <section class="section section--location" id="location">
    <div class="container">
      <div class="location">
        <div class="location__copy">
          <span class="eyebrow">Где мы</span>
          <h2>Архангельск, Урицкого, 50к1</h2>
          <p class="lead">Вход со стороны ул. Урицкого. В Яндекс Картах клуб отмечен по адресу просп. Обводный канал, 6 — это то же здание с двумя адресами.</p>
          <div class="location__actions">
            <a class="btn btn--secondary" href="${ctx.site.links.yandexMaps}" target="_blank" rel="noopener noreferrer">Открыть в Яндекс Картах ${'<span aria-hidden="true">↗</span>'}</a>
            <a class="btn btn--ghost" href="/kontakty/">Контакты и маршрут</a>
          </div>
        </div>
        <aside class="location-card" aria-label="Часы и контакты">
          <div class="location-card__row"><span>Часы работы</span><strong>Пн–Пт 18:30–00:00<br>Сб–Вс 16:30–00:00</strong></div>
          <div class="location-card__row"><span>Телефон</span><a href="${ctx.site.phoneHref}">${ctx.site.phoneDisplay}</a></div>
          <div class="location-card__row"><span>Администратор</span><a href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Написать в Telegram</a></div>
          <p class="location-card__note">В понедельник игр может не быть — актуальные даты смотрите в расписании.</p>
        </aside>
      </div>
    </div>
  </section>

  <section class="section" id="faq">
    <div class="container faq-layout">
      <div class="faq-layout__intro">
        <span class="eyebrow">Вопросы</span>
        <h2>Спросите, если сомневаетесь</h2>
        <p class="lead">Собрали то, что чаще всего спрашивают перед первым визитом. Если вашего вопроса здесь нет — напишите администратору в Telegram.</p>
        <a class="btn btn--ghost btn--small" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Задать вопрос администратору</a>
        <div class="faq-links">
          <a class="text-link" href="/novichkam/">Подробнее для новичков <span aria-hidden="true">→</span></a>
          <a class="text-link" href="/bez-stavok/">О формате без ставок <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <div class="faq-layout__items">
        ${faqList(FAQ)}
      </div>
    </div>
  </section>

  ${ctaBand(ctx, "home_bottom")}
`;

  return {
    path: "/",
    title: "Покерный клуб в Архангельске — NORD STAR POKER",
    description: "Живые турниры по техасскому холдему в Архангельске. Первый визит — бесплатно, обучение с нуля, можно прийти одному. Урицкого, 50к1. Расписание и запись.",
    body,
    schema: [
      faqNode(FAQ, `${ctx.siteUrl}/`),
      ...previewEvents.map((event) => eventSchema(event, ctx)),
    ],
  };
}
