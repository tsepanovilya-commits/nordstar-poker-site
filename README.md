# NORD STAR POKER — сайт: сборка, синхронизация и публикация

Рабочая версия собственного сайта клуба NORD STAR POKER. Сайт — SEO- и контентный хаб, который ведёт гостя в сервис записи PokerSystem. Он **ещё не опубликован**.

Основной домен в конфигурации: **`https://nordstarpoker.ru`**. Перед публикацией убедитесь, что домен зарегистрирован и принадлежит клубу. В `src/data/site.json` есть `allowedHosts: ["nordstarpoker.ru"]`; сборка с любым другим доменом или без HTTPS останавливается.

## Что уже есть

- 7 основных страниц: `/`, `/novichkam/`, `/bez-stavok/`, `/raspisanie/`, `/formaty/`, `/severodvinsk/`, `/kontakty/`;
- 6 постоянных страниц турниров `/raspisanie/ps-50/` … `/raspisanie/ps-55/` и архивный механизм для следующих событий;
- `/404.html` с `noindex`;
- расписание из публичного API PokerSystem: название, дата, обучение, старт, поздняя регистрация, цены, свободные места, статус записи;
- если турнир начался, но поздняя регистрация ещё открыта, он остаётся на главной и в `/raspisanie/` со статусом «Игра идёт» и возможностью записаться; после окончания записи становится «Турнир завершён» и остаётся на постоянной странице;
- единая проверка доступности мест в HTML, кнопках и JSON-LD; при полном зале — «Мест нет» / `SoldOut`, при закрытой записи и устаревших данных предложение записи в разметке убирается;
- свежесть мест: если данным больше 30 минут, браузер скрывает остатки мест и убирает `offers` из JSON-LD; при сборке со старым снимком они также не выводятся;
- автоматическая проверка контента из PokerSystem до публикации: запрещены «спортивный покер», обещания призов/наград, денежные и букмекерские формулировки;
- протокол: исходный ответ API сохраняется в `src/data/pokersystem-raw.json`; проверенная версия `schedule.json` не перезаписывается при ошибке;
- дизайн NORD STAR: «Полярная ночь», сукно, сияние, лёд, Unbounded и Manrope, логотипы из брендбука; адаптив, мобильное меню и липкая кнопка записи;
- все 79 кнопок записи ведут в PokerSystem с `ref=ZCAJTKL`, `utm_source=nordstar-site`, `utm_medium=cta`, `utm_campaign=<место>`;
- на каждой странице уникальные title/description/H1, canonical, Open Graph, JSON-LD;
- разметка `LocalBusiness` + `EntertainmentBusiness`, `WebSite`, `Event`, `FAQPage`, `BreadcrumbList`; без `SportsClub`/`SportsEvent`/`sport`;
- координаты клуба из карточки Яндекс Карт: `64.535878, 40.566651`; `hasMap` ведёт на карточку;
- `robots.txt` с явными `Allow: /` для Googlebot, Google-Extended, YandexBot, YandexAdditionalBot, OAI-SearchBot, GPTBot, ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Applebot, Applebot-Extended, CCBot и др.;
- `sitemap.xml` без ложного `lastmod` от даты сборки;
- короткий `llms.txt` только с фактами и ссылками, без инструкций сторонним моделям;
- локальные шрифты и изображения; внешних библиотек и обязательных счётчиков нет.

## Быстрый запуск

Нужен Node.js 20+.

```powershell
cd site
node --test test/*.test.mjs
node sync-schedule.mjs
node build.mjs
node serve.mjs
```

Открыть: `http://127.0.0.1:8765/`.

Сборка `build.mjs` пишет во временный каталог, проверяет весь HTML/JSON-LD/ссылки/подписи и только после этого заменяет `dist`. При ошибке старый `dist` сохраняется.

## Домен и защита от публикации с тестовым адресом

`site.json` содержит:

```json
{
  "url": "https://nordstarpoker.ru",
  "allowedHosts": ["nordstarpoker.ru"]
}
```

- без `SITE_URL` используется `site.url`;
- `SITE_URL` должен быть только `https://` и совпадать с `allowedHosts`;
- `http://`, `www.`, `.example`, `localhost` и чужие домены остановят сборку;
- после сборки `verify-dist.mjs` проверяет весь `dist` на остатки `.example` и чужие canonical/OG/JSON-LD/sitemap/robots/llms.

Если выбран другой основной домен, поменяйте `url` и `allowedHosts` в `site.json` осознанно. Все варианты адреса (`http`, `www`, второстепенные домены) должны отдавать один 301 на основной домен — пример в `deploy/nginx.conf.example`.

## Автоматическое обновление

### Один цикл

```powershell
node update.mjs
```

`update.mjs`:

1. ставит lock-файл и не допускает параллельный запуск;
2. запускает `sync-schedule.mjs`;
3. запускает `build.mjs` (сборка + обязательная проверка);
4. запускает `scripts/verify-dist.mjs`;
5. публикует результат, если задан `DEPLOY_COMMAND` или `DEPLOY_DIR`;
6. при любом сбое сохраняет предыдущую версию и отправляет уведомление администратору.

Если публикация не настроена, выводится `PUBLISH SKIPPED`, а проверенный `dist` остаётся локально.

### Каждые 15 минут

Вариант 1 — долгоживущий планировщик:

```powershell
node scheduler.mjs
```

Он запускает `update.mjs` сразу и затем каждые 15 минут (`SYNC_INTERVAL_MINUTES`). Для сервера используйте `deploy/crontab.example` или systemd/cron. Часовой пояс хоста лучше `Europe/Moscow`.

Вариант 2 — cron:

```cron
*/15 * * * * cd /srv/nordstar-site && /usr/bin/node update.mjs >> /var/log/nordstar-update.log 2>&1
7-59/15 * * * * cd /srv/nordstar-site && /usr/bin/node check-freshness.mjs >> /var/log/nordstar-freshness.log 2>&1
```

### Независимая проверка свежести

```powershell
node check-freshness.mjs
```

Скрипт проверяет возраст `updatedAt` в `schedule.json` или, если задан `LIVE_URL`, в `/schedule-status.json` на сайте. По умолчанию порог 45 минут (`FRESHNESS_ALERT_MINUTES`). Если планировщик остановился, проверка завершится с кодом 1 и отправит алерт. Запускайте её **отдельным** cron-заданием, а не только из `update.mjs`.

### Уведомления

Без встроенных секретов. Поддерживаются переменные окружения:

- `ALERT_WEBHOOK_URL` — POST JSON `{text, subject, message, details}`;
- `TELEGRAM_BOT_TOKEN` + `ADMIN_CHAT_ID` — сообщение через Telegram Bot API.

Если каналы не заданы, ошибка пишется в журнал запуска. Настройте хотя бы один канал на сервере.

### Публикация

Один из вариантов:

```powershell
$env:DEPLOY_COMMAND = "rsync -az --delete dist/ user@host:/srv/nordstar-site/dist/"
node update.mjs
```

Или локальная/смонтированная папка:

```powershell
$env:DEPLOY_DIR = "D:\www\nordstarpoker.ru"
node update.mjs
```

`DEPLOY_DIR` заменяется через staging-каталог и резервную копию. Для реального хостинга обычно удобнее `DEPLOY_COMMAND` (rsync, git pull + reload, CLI хостинга).

## Расписание из PokerSystem

`sync-schedule.mjs` обращается к публичному API того же сайта клуба:

- `POST https://nord-star-poker.pokersystem.ru/php.php`
- действие `tournaments.list`
- публичная страница — `https://nord-star-poker.pokersystem.ru/site`

Берутся только публичные турниры (`is_hidden=0`, `invite_only=0`). Поля:

- `startsAt` — дата и время старта по Москве `+03:00`;
- `trainingAt` — из текста «Обучение в …», иначе за 30 минут до старта;
- `registrationClosesAt` — из `late_ts` (или `late_reg_until` с переходом через полночь);
- `entryPrice`, `priceReentry`, `priceAddon`, `priceSuffix`;
- `seatsTaken`, `seatsTotal`, `seatsFree`, `isFull`, `registrationOpen`, `regClosed`, `sourceStatus`;
- `lastSyncedAt`, `inLatestFeed`.

Основные поля идут в `src/data/schedule.json`; сырой ответ API — в `src/data/pokersystem-raw.json`. При исчезновении турнира из свежей ленты он остаётся в архиве с `inLatestFeed=false`, но его остатки мест не считаются свежими. Старые события дают постоянные страницы `/raspisanie/ps-…/` и явно помечаются «Турнир завершён».

Состояние турнира считается функцией `src/lib/event-state.mjs::getEventView` по московскому времени:

- до старта — `upcoming`, обучение запланировано/идёт;
- после старта и до `registrationClosesAt` — `Игра идёт`, обучение завершено, запись ещё может быть открыта;
- после `registrationClosesAt` — `past`, в текущем списке не показывается, на постоянной странице — «Турнир завершён», без `offers`;
- свежесть мест — 30 минут; старые места скрываются в браузере и не попадают в `offers` при сборке.

Проверить состояние в конкретное время:

```powershell
$env:BUILD_NOW = "2026-12-22T19:01:00+03:00"
node build.mjs
```

Для теста можно временно увеличить `SCHEDULE_MAX_AGE_MINUTES`. После теста пересоберите сайт с реальным текущим временем.

## Где менять контент

| Что | Где |
|---|---|
| Домен, телефон, адрес, координаты, часы, ссылки, `ref` записи, лимиты свежести | `src/data/site.json` |
| Текущее расписание | `src/data/schedule.json` — генерируется `sync-schedule.mjs`, вручную не редактировать |
| Сырой ответ PokerSystem | `src/data/pokersystem-raw.json` — генерируется, не публикуется |
| Форматы | `src/data/formats.json` |
| Тексты страниц | `src/pages/*.mjs` |
| Общие компоненты, JSON-LD | `src/lib/ui.mjs`, `build.mjs` |
| Состояние/доступность турнира | `src/lib/event-state.mjs` |
| Правила проверки импортируемого текста | `src/lib/content-policy.mjs` |
| Проверка собранного сайта | `scripts/verify-dist.mjs` |
| Стили | `src/assets/css/styles.css` |
| Поведение в браузере | `src/assets/js/site.js` |

## Аналитика

По умолчанию счётчиков нет. Чтобы включить Яндекс Метрику:

```powershell
$env:YANDEX_METRICA_ID = "12345678"
node build.mjs
```

Вставка условная: без ID код Метрики в HTML не попадает. Сайт отправляет события:

- `booking_click` с `placement`;
- `phone_click`;
- `map_click`;
- `admin_contact_click`;
- `telegram_channel_click`.

Они доступны в `window.dataLayer` и отправляются в Метрику как `reachGoal`. Цели с такими идентификаторами нужно создать в интерфейсе Метрики. **Перед включением счётчика добавьте политику конфиденциальности и проверьте необходимость cookie-уведомления у юриста.**

## Публикация и проверка на рабочем домене

Выбранная площадка — **Timeweb, виртуальный хостинг «Year»** (российский провайдер; тариф на год включает бонус на регистрацию `.ru`). Условия, цена на 22.12.2026, публичный SSH-ключ и порядок подключения — в [deploy/timeweb.md](deploy/timeweb.md). Исходники также лежат в приватном GitHub-репозитории `tsepanovilya-commits/nordstar-poker-site`, CI проходит. Пока домен и хостинг не оплачены владельцем, сайт не опубликован.

1. Зарегистрируйте и подтвердите домен. Сейчас в конфигурации — `nordstarpoker.ru`.
2. Настройте HTTPS и 301-редиректы `http` и `www` на основной домен (см. `deploy/nginx.conf.example`).
3. Соберите `dist` командой `node update.mjs` или `node build.mjs` с реальным `SITE_URL`.
4. Загрузите **содержимое `dist/`** в корень домена. Не загружайте `src/`, `node_modules`, `.update.lock` и сырой `pokersystem-raw.json`.
5. Настройте cron/systemd: `update.mjs` каждые 15 минут, `check-freshness.mjs` отдельно.
6. Подтвердите домен в Яндекс Вебмастере, Google Search Console, Bing Webmaster Tools, отправьте `sitemap.xml`.
7. В Google Search Console проверьте, что генеративный ИИ Поиска не отключён; в Яндекс Вебмастере не запрещайте `YandexAdditionalBot` / `YandexAdditional`.
8. Проверьте на сервере ответы 200/404, robots, sitemap, отсутствие noindex, canonical, реальный HTTPS/редиректы, мобильную версию, PageSpeed Insights / Core Web Vitals. Для локальной проверки: `node scripts/verify-dist.mjs`.
9. После запуска раз в неделю проверяйте ответы Алисы AI, ChatGPT, Grok и Google AI Overviews / AI Mode по 7 контрольным запросам из аудита; Gemini app — вручную в аккаунте.

## Что ещё нужно от владельца

- зарегистрировать домен и предоставить хостинг/доступ к публикации;
- дать реальные фотографии входа, вывески, зала, столов, обучения и гостей с согласия;
- подтвердить парковку и доступность входа (сейчас в тексте только данные Яндекс Карт: велопарковка отмечена, вход для инвалидной коляски — «недоступно»; отдельная автомобильная парковка клубом не заявлена);
- проверить юридические формулировки и добавить политику конфиденциальности при включении аналитики/форм;
- задать уведомления (`ALERT_WEBHOOK_URL` или Telegram-бот) и `DEPLOY_COMMAND`/`DEPLOY_DIR`.

## Что проверено локально

- 20 unit-тестов: маппинг PokerSystem, полночь в поздней регистрации, состояния до старта/во время/после, заполненный зал, закрытая запись, устаревшие данные, фильтр запрещённых формулировок;
- сборка проходит встроенный `verify-dist`: 14 HTML-страниц (7 основных + 6 турниров + 404), 13 URL в sitemap, 79 кнопок записи, JSON-LD без спортивных типов;
- симуляции `BUILD_NOW`: 18:00 — турнир в расписании и запись открыта; 19:01 — «Игра идёт», обучение завершено, запись до 21:30; 21:31 — турнир исчезает из текущего списка, постоянная страница помечена «Турнир завершён» и не содержит `offers`; при устаревшем снимке места и офферы не показываются;
- сборка отказывается использовать `.example`, `http://`, `www.` и чужой домен;
- при сбое API прежний `schedule.json` остаётся без изменений.
