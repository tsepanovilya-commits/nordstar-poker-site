import test from "node:test";
import assert from "node:assert/strict";

import { getEventView } from "../src/lib/event-state.mjs";

const SYNCED = "2026-12-22T18:00:00+03:00";
const EVENT = {
  id: "ps-test",
  startsAt: "2026-12-22T19:00:00+03:00",
  trainingAt: "2026-12-22T18:30:00+03:00",
  registrationClosesAt: "2026-12-22T21:30:00+03:00",
  registrationOpen: true,
  regClosed: false,
  isFull: false,
  isLive: false,
  sourceStatus: "upcoming",
  seatsFree: 12,
  seatsTotal: 40,
  lastSyncedAt: SYNCED,
  inLatestFeed: true,
};

const viewAt = (iso, overrides = {}, options = {}) =>
  getEventView(
    { ...EVENT, lastSyncedAt: iso, ...overrides },
    new Date(iso),
    options,
  );

test("before start: training is scheduled, registration and seats are available", () => {
  const view = viewAt("2026-12-22T18:00:00+03:00");
  assert.equal(view.trainingStatus, "scheduled");
  assert.equal(view.live, false);
  assert.equal(view.availability, "open");
  assert.equal(view.canRegister, true);
  assert.equal(view.showSeats, true);
});

test("during training: training is in progress", () => {
  const view = viewAt("2026-12-22T18:45:00+03:00");
  assert.equal(view.trainingStatus, "in_progress");
  assert.equal(view.canRegister, true);
});

test("after start but before late registration closes: event stays visible and bookable", () => {
  const view = viewAt("2026-12-22T19:01:00+03:00");
  assert.equal(view.visible, true);
  assert.equal(view.live, true);
  assert.equal(view.past, false);
  assert.equal(view.trainingStatus, "finished");
  assert.equal(view.canRegister, true);
  assert.equal(view.availability, "open");
});

test("after late registration closes: event becomes past and cannot be booked", () => {
  const view = viewAt("2026-12-22T21:31:00+03:00");
  assert.equal(view.visible, false);
  assert.equal(view.past, true);
  assert.equal(view.canRegister, false);
  assert.equal(view.live, false);
});

test("closed registration hides booking even if seats remain", () => {
  const view = viewAt("2026-12-22T18:00:00+03:00", { registrationOpen: false, regClosed: true });
  assert.equal(view.availability, "closed");
  assert.equal(view.canRegister, false);
  assert.equal(view.showSeats, false);
});

test("full venue is explicitly full, not open", () => {
  const view = viewAt("2026-12-22T18:00:00+03:00", { seatsFree: 0, isFull: true, registrationOpen: false });
  assert.equal(view.availability, "full");
  assert.equal(view.canRegister, false);
  assert.equal(view.showSeats, true);
});

test("stale data never promises a seat", () => {
  const view = viewAt("2026-12-22T18:31:00+03:00", { lastSyncedAt: SYNCED });
  assert.equal(view.fresh, false);
  assert.equal(view.availability, "unknown");
  assert.equal(view.canRegister, false);
  assert.equal(view.showSeats, false);
});

test("event missing from latest feed is not treated as fresh", () => {
  const view = viewAt("2026-12-22T18:05:00+03:00", { inLatestFeed: false });
  assert.equal(view.fresh, false);
  assert.equal(view.canRegister, false);
});
