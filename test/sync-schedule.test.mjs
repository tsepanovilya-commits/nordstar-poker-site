import test from "node:test";
import assert from "node:assert/strict";

import { mapTournaments } from "../sync-schedule.mjs";
import { getEventView } from "../src/lib/event-state.mjs";

const NOW = new Date("2026-12-22T00:00:00+03:00");

function tournament(overrides = {}) {
  return {
    id: 1,
    title: "ТУРБО",
    status: "upcoming",
    is_hidden: 0,
    invite_only: 0,
    date: "2026-12-23 19:00:00",
    late_reg_until: "21:10:00",
    mode: "classic",
    promo_text: "Турбо",
    price_entry: 500,
    price_reentry: 700,
    price_addon: 700,
    current_participants: 5,
    max_participants: 40,
    seats_free: 35,
    is_full: 0,
    reg_closed: 0,
    seats_open: 1,
    description:
      "ТУРБО • ТЕХАССКИЙ ХОЛДЕМ\nСРЕДА, 23.12.2026\nОбучение в 18:30, начало в 19:00.\nПоздняя регистрация до 21:10.\n\nБлайнды растут быстрее, а уровни короче. Приходи к старту, чтобы сыграть с первых раздач!\n\nАренда места и инвентаря\nВход — 500 ₽, 20 000 фишек\n\nИгра без денежных ставок.",
    ...overrides,
  };
}

test("maps public PokerSystem tournament into site schedule format", () => {
  const result = mapTournaments({ ok: true, tournaments: [tournament()] }, NOW);
  assert.equal(result.source, "PokerSystem");
  assert.equal(result.timezone, "Europe/Moscow");
  assert.equal(result.events.length, 1);

  const event = result.events[0];
  assert.equal(event.id, "ps-1");
  assert.equal(event.name, "Турбо");
  assert.equal(event.startsAt, "2026-12-23T19:00:00+03:00");
  assert.equal(event.trainingAt, "2026-12-23T18:30:00+03:00");
  assert.equal(event.registrationClosesAt, "2026-12-23T21:10:00+03:00");
  assert.equal(event.lateRegUntil, "21:10");
  assert.equal(event.entryPrice, 500);
  assert.equal(event.seatsFree, 35);
  assert.equal(event.registrationOpen, true);
  assert.equal(getEventView(event, NOW).canRegister, true);
  assert.match(event.description, /Более быстрый темп/);
  assert.doesNotMatch(event.description, /Аренда места|рейтингов/);
});

test("handles pair entry price, closed registration, full seats and fallback training time", () => {
  const result = mapTournaments(
    {
      ok: true,
      tournaments: [
        tournament({
          id: 2,
          title: "ПАРНЫЙ ПОКЕР",
          date: "2026-12-24 19:00:00",
          price_entry: 700,
          seats_open: 1,
          description: "ПАРНЫЙ ПОКЕР\n\nПриходите вдвоём! До закрытия поздней регистрации каждый играет самостоятельно.",
        }),
        tournament({ id: 3, reg_closed: 1 }),
        tournament({ id: 4, is_full: 1, seats_free: 0 }),
      ],
    },
    NOW,
  );
  const pair = result.events.find((event) => event.sourceId === 2);
  const closed = result.events.find((event) => event.sourceId === 3);
  const full = result.events.find((event) => event.sourceId === 4);
  assert.equal(pair.priceSuffix, "за пару");
  assert.equal(pair.trainingAt, "2026-12-24T18:30:00+03:00");
  assert.equal(getEventView(closed, NOW).availability, "closed");
  assert.equal(getEventView(closed, NOW).canRegister, false);
  assert.equal(full.isFull, true);
  assert.equal(full.seatsFree, 0);
  assert.equal(getEventView(full, NOW).availability, "full");
  assert.equal(getEventView(full, NOW).showSeats, true);
});

test("filters hidden and invite-only, keeps finished and past events for permanent archive pages", () => {
  const result = mapTournaments(
    {
      ok: true,
      tournaments: [
        tournament({ id: 1 }),
        tournament({ id: 2, is_hidden: 1 }),
        tournament({ id: 3, invite_only: 1 }),
        tournament({ id: 4, status: "finished" }),
        tournament({ id: 5, date: "2026-12-20 19:00:00" }),
      ],
    },
    NOW,
  );
  assert.deepEqual(result.events.map((event) => event.sourceId).sort((a, b) => a - b), [1, 4, 5]);
});

test("handles late registration that ends after midnight", () => {
  const result = mapTournaments(
    { ok: true, tournaments: [tournament({ late_reg_until: "01:30:00" })] },
    NOW,
  );
  assert.equal(result.events[0].registrationClosesAt, "2026-12-24T01:30:00+03:00");
});

test("rejects malformed API response", () => {
  assert.throws(
    () => mapTournaments({ ok: false }, NOW),
    /неожиданный ответ tournaments\.list/,
  );
});
