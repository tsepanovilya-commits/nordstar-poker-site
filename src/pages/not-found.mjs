export function notFoundPage(ctx) {
  const body = `
  <section class="page-hero page-hero--notfound">
    <div class="container">
      <div class="error-code" aria-hidden="true">404</div>
      <span class="eyebrow">Страница не найдена</span>
      <h1>Кажется, эта раздача ушла не в ту сторону</h1>
      <p class="page-hero__lead">Страницы по этому адресу нет. Но столы на месте — можно вернуться на главную или сразу выбрать игру.</p>
      <div class="page-hero__actions">
        <a class="btn btn--primary" href="/">На главную</a>
        <a class="btn btn--ghost" href="/raspisanie/">Расписание</a>
      </div>
    </div>
  </section>`;

  return {
    path: "/404.html",
    title: "Страница не найдена — NORD STAR POKER",
    description: "Страница не найдена. Вернитесь на главную NORD STAR POKER или откройте расписание игр в Архангельске.",
    body,
    schema: [],
    noindex: true,
  };
}
