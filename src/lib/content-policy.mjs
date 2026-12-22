const IMPORTED_TEXT_CHECKS = [
  {
    pattern: /спортивн[а-яё]*\s+покер|покер[а-яё]*\s+спортивн/i,
    reason: "нельзя называть формат «спортивным покером»",
  },
  {
    pattern: /официально\s+признан/i,
    reason: "нельзя называть покер официально признанным",
  },
  {
    pattern: /наград|приз|подар|сертификат|билет|напит|пивн|вещев/i,
    reason: "нельзя обещать материальные награды или призы",
  },
  {
    pattern: /денежн|деньг|выигрыш|ставк|ставок/i,
    reason: "недопустимая денежная/игровая формулировка в импортированном тексте",
  },
  {
    pattern: /казино|букмекер|тотализатор/i,
    reason: "недопустимая ассоциация с азартными операторами",
  },
];

export const REQUIRED_SIGNATURE = "Игра без денежных ставок";
export const REQUIRED_POINTS_DISCLAIMER =
  "За результаты начисляются только рейтинговые баллы без денежного или имущественного эквивалента";

/**
 * Проверяет автоматически импортированные из PokerSystem поля до публикации.
 * При конфликте выбрасывается ошибка: sync не перезаписывает последнюю
 * проверенную версию schedule.json, а update не публикует новый dist.
 */
export function assertImportedContentSafe(events) {
  const violations = [];
  for (const event of events) {
    const fields = {
      name: event.name,
      tag: event.tag,
      description: event.description,
      audience: event.audience,
      priceSuffix: event.priceSuffix,
    };
    for (const [field, value] of Object.entries(fields)) {
      if (typeof value !== "string") continue;
      for (const check of IMPORTED_TEXT_CHECKS) {
        if (check.pattern.test(value)) {
          violations.push({
            id: event.id,
            field,
            value,
            reason: check.reason,
          });
        }
      }
    }
  }
  if (violations.length) {
    const details = violations
      .map((v) => `${v.id}.${v.field}: ${v.reason} — «${v.value}»`)
      .join("\n");
    const error = new Error(`Контент PokerSystem не прошёл проверку:\n${details}`);
    error.code = "CONTENT_POLICY";
    error.violations = violations;
    throw error;
  }
}
