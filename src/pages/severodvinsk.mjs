import {
  btn,
  checkIcon,
  breadcrumbs,
  breadcrumbNode,
  ctaBand,
} from "../lib/ui.mjs";

const CRUMBS = [
  { name: "Главная", href: "/" },
  { name: "Гостям из Северодвинска", href: "/severodvinsk/" },
];

export function severodvinskPage(ctx) {
  const body = `
  <section class="page-hero">
    <div class="container">
      ${breadcrumbs(CRUMBS)}
      <div class="page-hero__content">
        <span class="eyebrow">Архангельская область</span>
        <h1>Покер рядом с Северодвинском</h1>
        <p class="page-hero__lead"><strong>В Северодвинске у NORD STAR POKER нет своей площадки.</strong> Наш клуб находится в Архангельске, на ул. Урицкого, 50к1. Если готовы приехать на вечер, ниже — что важно знать заранее.</p>
        <div class="page-hero__actions">
          ${btn(ctx.bookingUrl("severodvinsk_hero"), "Записаться на игру", { campaign: "severodvinsk_hero" })}
          <a class="btn btn--ghost" href="/raspisanie/">Посмотреть расписание</a>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="honesty-card">
        <span class="honesty-card__mark">!</span>
        <div>
          <h2>Важно знать до поездки</h2>
          <p>Мы не принимаем гостей в Северодвинске. Все игры NORD STAR POKER проходят в Архангельске. Планируйте дорогу заранее, а запись оформляйте до выезда — так администратор будет знать, что вы приедете.</p>
        </div>
      </div>
      <div class="principles trip-facts">
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>На автомобиле</h3>
          <p>Ориентировочно 44 км и около 46 минут из центра Северодвинска до клуба без пробок (ориентировочный расчёт маршрута на 22.12.2026). Проверяйте пробки и погоду в Яндекс Картах и выезжайте с запасом.</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>На автобусе или такси</h3>
          <p>Ближайшая остановка «Обводный канал / Улица Урицкого» — примерно в 14 метрах от здания по данным Яндекс Карт. Маршруты и время отправления из Северодвинска проверяйте в Яндекс Картах.</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Вход и парковка</h3>
          <p>Вход со стороны ул. Урицкого, 50к1. Отдельная парковка клубом не заявлена; в отзывах на Яндекс Картах гости упоминают парковку. Уточните у администратора, если приезжаете на машине.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section section--split section--split-top">
    <div class="container split">
      <div class="split__copy">
        <span class="eyebrow">Стоит ли ехать</span>
        <h2>Если хочется живого стола и регулярных игр</h2>
        <p>Мы не будем делать вид, что находимся за углом. Между Северодвинском и Архангельском действительно есть расстояние. Зато в клубе — живые турниры по техасскому холдему, бесплатное обучение для новичков и спокойная атмосфера, в которой легко освоиться.</p>
        <p>Чтобы поездка прошла спокойно, выберите игру в расписании заранее и запишитесь. Если вы первый раз в клубе, первый визит для вас бесплатный. Перед началом проведём бесплатное обучение — в будни в 18:30, в выходные в 16:30.</p>
        <div class="split__actions">
          ${btn(ctx.bookingUrl("severodvinsk_mid"), "Выбрать игру", { campaign: "severodvinsk_mid" })}
        </div>
      </div>
      <aside class="route-card">
        <span class="route-card__label">Маршрут</span>
        <h3>Как спланировать вечер из Северодвинска</h3>
        <ol class="route-steps">
          <li><span>01</span><p>Выберите дату в <a href="/raspisanie/">расписании</a> и запишитесь заранее.</p></li>
          <li><span>02</span><p>Постройте маршрут до Архангельска, ул. Урицкого, 50к1, в Яндекс Картах. Ориентир для навигатора — остановка «Обводный канал / Улица Урицкого».</p></li>
          <li><span>03</span><p>Выезжайте с запасом: обучение начинается за 30 минут до старта турнира, а дорога из Северодвинска занимает заметное время.</p></li>
          <li><span>04</span><p>Вход в клуб — со стороны ул. Урицкого. Если потеряетесь, напишите администратору.</p></li>
          <li><span>05</span><p>Заранее решите, как будете возвращаться вечером: на такси или автобусе. Время окончания игры может быть позже, чем вы планировали.</p></li>
        </ol>
        <div class="route-card__actions">
          <a class="btn btn--secondary btn--small" href="${ctx.site.links.yandexRouteFromSeverodvinsk}" target="_blank" rel="noopener noreferrer">Открыть маршрут ${'<span aria-hidden="true">↗</span>'}</a>
          <a class="btn btn--ghost btn--small" href="${ctx.site.links.telegramAdmin}" target="_blank" rel="noopener noreferrer">Спросить администратора</a>
        </div>
      </aside>
    </div>
  </section>

  <section class="section section--ice">
    <div class="container">
      <div class="section-head">
        <span class="eyebrow">Что вас ждёт</span>
        <h2>Вечер в NORD STAR POKER</h2>
      </div>
      <div class="principles">
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Живые турниры</h3>
          <p>Техасский холдем за реальными столами с дилером. Форматы и расписание — в разделе «Расписание».</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Помощь новичкам</h3>
          <p>Бесплатное обучение за 30 минут до старта. Можно прийти одному, без опыта и своей компании.</p>
        </article>
        <article class="principle">
          <span class="principle__icon">${checkIcon}</span>
          <h3>Игра без денежных ставок</h3>
          <p>Только рейтинговые баллы. Денежных и имущественных выигрышей нет. 18+.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="notice-row">
        <div>
          <span class="eyebrow">Если ищете клуб именно в Северодвинске</span>
          <h2>Мы честно скажем: это не наш город</h2>
        </div>
        <p>NORD STAR POKER работает в Архангельске. Если вам нужна площадка внутри Северодвинска, стоит смотреть местные клубы. Если готовы приехать к нам — будем рады видеть за столом.</p>
      </div>
    </div>
  </section>

  ${ctaBand(ctx, "severodvinsk_bottom", {
    title: "Готовы приехать на игру?",
    text: "Выберите дату в расписании и запишитесь заранее. Первый визит — бесплатно, обучение — за 30 минут до старта.",
    button: "Записаться на игру",
  })}
`;

  return {
    path: "/severodvinsk/",
    title: "Покер рядом с Северодвинском — NORD STAR POKER",
    description: "Ищете покер в Северодвинске? У NORD STAR POKER нет площадки в Северодвинске: клуб находится в Архангельске, ул. Урицкого, 50к1. Расписание, обучение и запись.",
    body,
    schema: [breadcrumbNode(CRUMBS, ctx.siteUrl)],
  };
}
