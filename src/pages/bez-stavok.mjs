import {
  btn,
  checkIcon,
  breadcrumbs,
  breadcrumbNode,
  faqList,
  faqNode,
  ctaBand,
} from "../lib/ui.mjs";

const CRUMBS = [
  { name: "Главная", href: "/" },
  { name: "Без денежных ставок", href: "/bez-stavok/" },
];

const FAQ = [
  {
    q: "Это казино?",
    a: "Нет. NORD STAR POKER — клуб живых турниров по техасскому холдему. Здесь игра без денежных ставок: фишки используются как игровой инвентарь, денежных и имущественных выигрышей нет.",
  },
  {
    q: "Можно ли выиграть деньги или получить приз?",
    a: "Нет. Денежных и имущественных выигрышей в клубе нет. За результаты начисляются только рейтинговые баллы, у которых нет денежного или имущественного эквивалента.",
  },
  {
    q: "Можно ли обменять рейтинговые баллы?",
    a: "Нет. Баллы нельзя обменять на деньги, товары, напитки, услуги, бесплатные входы, ребаи или аддоны. Они нужны только для рейтинга и определения сильнейших игроков сезона.",
  },
  {
    q: "Почему тогда есть стоимость входа?",
    a: "Организационный взнос покрывает организацию вечера, игровое место, турнирные фишки и инвентарь. Первый визит — бесплатно: это первый вход в турнир. Ребаи и аддоны оплачиваются отдельно по условиям игры; актуальные суммы указаны в карточке турнира.",
  },
  {
    q: "Что значит «баунти»?",
    a: "За выбивание в турнирах с баунти начисляются дополнительные рейтинговые баллы. Денежных и вещевых призов нет. Подробности начисления — у администратора.",
  },
  {
    q: "Правда ли, что первый визит бесплатный?",
    a: "Да. Первый визит в NORD STAR POKER — бесплатно: первый вход в турнир стоит 0 ₽. Ребаи, аддоны и последующие визиты — по условиям конкретного турнира. Записаться лучше заранее.",
  },
];

export function bezStavokPage(ctx) {
  const body = `
  <section class="page-hero page-hero--wide">
    <div class="container">
      ${breadcrumbs(CRUMBS)}
      <div class="page-hero__content">
        <span class="eyebrow">Формат клуба</span>
        <h1>Покер без денежных ставок в Архангельске</h1>
        <p class="page-hero__lead">NORD STAR POKER — клуб живых турниров по техасскому холдему. Здесь играют на фишки и рейтинговые баллы: денежных и имущественных выигрышей нет. Первый визит — бесплатно.</p>
        <div class="page-hero__actions">
          ${btn(ctx.bookingUrl("nostakes_hero"), "Записаться на игру", { campaign: "nostakes_hero" })}
          <a class="btn btn--ghost" href="/raspisanie/">Посмотреть расписание</a>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="manifesto">
        <div class="manifesto__copy">
          <span class="eyebrow">Что это значит</span>
          <h2>Спокойная игра, где результат — это рейтинг</h2>
          <p>В NORD STAR POKER играют в техасский холдем. Это карточная игра, в которой важны логика, внимание, расчёт и умение читать ситуацию за столом. Формат клуба — игра без денежных ставок.</p>
          <p>Фишки здесь используются как игровой инвентарь. Денежных и имущественных выигрышей нет. За результаты начисляются только рейтинговые баллы: они не имеют денежного или имущественного эквивалента, их нельзя обменять на деньги, товары, напитки, услуги, бесплатные входы, ребаи или аддоны.</p>
        </div>
        <aside class="manifesto__card">
          <span class="manifesto__big">0 ₽</span>
          <strong>первый визит</strong>
          <p>Познакомиться с клубом можно бесплатно. Записаться лучше заранее.</p>
          ${btn(ctx.bookingUrl("nostakes_first"), "Записаться на первый визит", { campaign: "nostakes_first", extraClass: "btn--wide" })}
        </aside>
      </div>
    </div>
  </section>

  <section class="section section--ice">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">Три опоры формата</span>
        <h2>Что важно знать перед визитом</h2>
      </div>
      <div class="principles">
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Только рейтинговые баллы</h3>
          <p>Результат игры влияет на положение в рейтинге и сезонные итоги. Никаких денежных или имущественных выплат за место или выбивания нет.</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Никакого обмена на блага</h3>
          <p>Баллы нельзя обменять на товары, напитки, услуги, бесплатные входы, ребаи или аддоны. Они существуют только внутри рейтинга клуба.</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Первый визит — бесплатно</h3>
          <p>Стоимость последующих визитов зависит от турнира. Актуальные цены и платные опции всегда указаны в расписании.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container split">
      <div class="split__copy">
        <span class="eyebrow">Баунти</span>
        <h2>Что означает баунти в NORD STAR</h2>
        <p>В некоторых турнирах есть баунти. За выбивание соперника в таких играх начисляются дополнительные рейтинговые баллы. Это способ отметить активную игру; денежных и вещевых призов нет.</p>
        <p>Количество дополнительных баллов и правила зависят от формата. Подробности начисления подскажет администратор клуба.</p>
        <div class="callout">
          <strong>Коротко</strong>
          <span>Баунти — это дополнительные рейтинговые баллы за выбивание. Подробности начисления — у администратора.</span>
        </div>
      </div>
      <aside class="quote-card">
        <span class="quote-card__label">Из правил клуба</span>
        <blockquote>«Игра без денежных ставок: фишки — игровой инвентарь, денежных и имущественных выигрышей нет».</blockquote>
        <cite>NORD STAR POKER · 18+</cite>
      </aside>
    </div>
  </section>

  <section class="section section--faq">
    <div class="container faq-layout">
      <div class="faq-layout__intro">
        <span class="eyebrow">Вопросы</span>
        <h2>Что спрашивают о формате</h2>
        <p class="lead">Если остался вопрос, напишите администратору в Telegram — ответим без сложных терминов.</p>
        <a class="btn btn--ghost btn--small" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Написать администратору</a>
      </div>
      <div class="faq-layout__items">${faqList(FAQ)}</div>
    </div>
  </section>

  ${ctaBand(ctx, "nostakes_bottom", {
    title: "Приходите попробовать спокойный покер",
    text: "Первый визит — бесплатно. Выберите игру в расписании: перед началом научим правилам и поможем освоиться.",
    button: "Выбрать игру",
  })}
`;

  return {
    path: "/bez-stavok/",
    title: "Покер без денежных ставок в Архангельске — NORD STAR",
    description: "Покер без денежных ставок в Архангельске: только рейтинговые баллы, без денежных и имущественных выигрышей. Первый визит — бесплатно. NORD STAR POKER, Урицкого, 50к1.",
    body,
    schema: [
      breadcrumbNode(CRUMBS, ctx.siteUrl),
      faqNode(FAQ, `${ctx.siteUrl}/bez-stavok/`),
    ],
  };
}
