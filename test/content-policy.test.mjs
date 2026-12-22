import test from "node:test";
import assert from "node:assert/strict";

import { assertImportedContentSafe } from "../src/lib/content-policy.mjs";

const safeEvent = {
  id: "ps-1",
  name: "Турбо",
  tag: "Турбо",
  description: "Более быстрый темп игры.",
  audience: "Тем, кому нравится более быстрый темп.",
  priceSuffix: "",
};

test("safe imported content passes", () => {
  assert.doesNotThrow(() => assertImportedContentSafe([safeEvent]));
});

for (const [field, value] of [
  ["name", "СПОРТИВНЫЙ ПОКЕР"],
  ["description", "Гарантированный приз за первое место"],
  ["description", "Игра на деньги"],
  ["description", "Награда за выбивание"],
  ["audience", "Для тех, кто хочет выигрыш"],
  ["tag", "Баунти с призом"],
]) {
  test(`rejects policy violation in ${field}: ${value}`, () => {
    assert.throws(
      () => assertImportedContentSafe([{ ...safeEvent, [field]: value }]),
      /не прошёл проверку/,
    );
  });
}
