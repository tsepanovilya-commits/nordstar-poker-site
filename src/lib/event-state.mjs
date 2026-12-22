export const DEFAULT_AVAILABILITY_MAX_AGE_MINUTES = 30;

function asDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Единая интерпретация состояния турнира для HTML, кнопок и JSON-LD.
 * Свежесть и доступность мест считаются в одном месте, чтобы интерфейс
 * и микроразметка не противоречили друг другу.
 */
export function getEventView(event, nowInput, options = {}) {
  const now = asDate(nowInput) || new Date();
  const maxAgeMinutes =
    options.maxAgeMinutes ?? DEFAULT_AVAILABILITY_MAX_AGE_MINUTES;
  const nowMs = now.getTime();
  const startsAt = asDate(event.startsAt);
  const trainingAt = asDate(event.trainingAt) || startsAt;
  const registrationClosesAt = asDate(event.registrationClosesAt);
  const sourceStatus = String(event.sourceStatus || event.status || "").toLowerCase();
  const sourceFinished = ["finished", "cancelled", "canceled", "deleted"].includes(sourceStatus);
  const sourceLive =
    event.isLive === true || ["live", "running", "in_progress"].includes(sourceStatus);

  const hasDeadline = Boolean(registrationClosesAt);
  const deadlinePassed = hasDeadline ? nowMs > registrationClosesAt.getTime() : false;
  const started = startsAt ? nowMs >= startsAt.getTime() : false;
  const past =
    sourceFinished ||
    (hasDeadline ? deadlinePassed : started && !sourceLive);
  const live = started && !past;
  const visible = !past;

  const trainingStatus = !trainingAt || !startsAt
    ? "scheduled"
    : nowMs < trainingAt.getTime()
      ? "scheduled"
      : nowMs < startsAt.getTime()
        ? "in_progress"
        : "finished";

  const lastSyncedAt = asDate(event.lastSyncedAt);
  const ageMinutes = lastSyncedAt
    ? Math.max(0, (nowMs - lastSyncedAt.getTime()) / 60_000)
    : Infinity;
  const fresh =
    event.inLatestFeed !== false &&
    Number.isFinite(ageMinutes) &&
    ageMinutes <= maxAgeMinutes;

  const seatsTotal = Number(event.seatsTotal);
  const seatsFree = Number(event.seatsFree);
  const seatsKnown =
    fresh &&
    Number.isFinite(seatsTotal) &&
    seatsTotal > 0 &&
    Number.isFinite(seatsFree) &&
    seatsFree >= 0;
  const fullBySeats = seatsKnown && seatsFree === 0;
  const fullBySource = fresh && event.isFull === true;
  const explicitlyClosed =
    event.registrationOpen === false ||
    Number(event.regClosed) === 1 ||
    sourceFinished ||
    deadlinePassed;

  let availability;
  if (!fresh) {
    availability = "unknown";
  } else if (fullBySeats || fullBySource) {
    availability = "full";
  } else if (explicitlyClosed) {
    availability = "closed";
  } else if (seatsKnown && event.registrationOpen === true) {
    availability = "open";
  } else {
    availability = "unknown";
  }

  const showSeats =
    fresh && seatsKnown && (availability === "open" || availability === "full");
  const canRegister = availability === "open";
  const ctaLabel = canRegister ? "Записаться на игру" : "Открыть в PokerSystem";

  return {
    now,
    ageMinutes,
    fresh,
    started,
    live,
    past,
    visible,
    trainingStatus,
    deadlinePassed,
    availability,
    canRegister,
    seatsKnown,
    showSeats,
    seatsFree: seatsKnown ? seatsFree : null,
    seatsTotal: seatsKnown ? seatsTotal : null,
    ctaLabel,
  };
}

export function eventVisibilityDeadline(event) {
  return asDate(event.registrationClosesAt) || asDate(event.startsAt);
}

export function sortEventsByStart(events) {
  return [...events].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  );
}
