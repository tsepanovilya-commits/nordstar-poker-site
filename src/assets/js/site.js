(() => {
  const header = document.querySelector("[data-site-header]");
  if (!header) return;

  const toggle = header.querySelector(".nav-toggle");
  const nav = header.querySelector("#primary-nav");
  const navLinks = header.querySelectorAll(".nav__list a");
  const isMobileNav = () => window.matchMedia("(max-width: 1000px)").matches;

  const setNavOpen = (open) => {
    header.classList.toggle("nav-open", open);
    toggle?.setAttribute("aria-expanded", String(open));
    toggle?.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  };

  toggle?.addEventListener("click", () => {
    setNavOpen(!header.classList.contains("nav-open"));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (isMobileNav()) setNavOpen(false);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.classList.contains("nav-open")) {
      setNavOpen(false);
      toggle?.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (
      header.classList.contains("nav-open") &&
      !header.contains(event.target)
    ) {
      setNavOpen(false);
    }
  });

  window.addEventListener(
    "resize",
    () => {
      if (!isMobileNav() && header.classList.contains("nav-open")) {
        setNavOpen(false);
      }
    },
    { passive: true },
  );

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Lightweight, first-party event hooks. No third-party scripts unless
  // YANDEX_METRICA_ID was explicitly provided at build time.
  window.dataLayer = window.dataLayer || [];
  const metricaId = window.NORDSTAR_METRICA_ID;
  const track = (event, data = {}) => {
    const payload = { event, page: window.location.pathname, ...data };
    window.dataLayer.push(payload);
    if (metricaId && typeof window.ym === "function") {
      window.ym(metricaId, "reachGoal", event, data);
    }
  };

  document.querySelectorAll("[data-booking]").forEach((link) => {
    link.addEventListener("click", () => {
      track("booking_click", { placement: link.dataset.booking });
    });
  });
  document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
    link.addEventListener("click", () => track("phone_click"));
  });
  document.querySelectorAll('a[href*="yandex.ru/maps"]').forEach((link) => {
    link.addEventListener("click", () => track("map_click"));
  });
  document.querySelectorAll('a[href*="t.me/third_from_right"]').forEach((link) => {
    link.addEventListener("click", () => track("admin_contact_click"));
  });
  document.querySelectorAll('a[href*="t.me/nord_star_poker"]').forEach((link) => {
    link.addEventListener("click", () => track("telegram_channel_click"));
  });

  // Независимая проверка свежести на стороне браузера: даже если планировщик
  // остановился и статика давно не пересобиралась, остатки мест скрываются.
  const syncedMeta = document.querySelector('meta[name="nordstar:schedule-synced-at"]');
  const maxAgeMeta = document.querySelector('meta[name="nordstar:schedule-max-age-minutes"]');
  const syncedAt = syncedMeta ? Date.parse(syncedMeta.content) : NaN;
  const maxAgeMinutes = Number(maxAgeMeta?.content || 30);
  const stale =
    !Number.isFinite(syncedAt) ||
    !Number.isFinite(maxAgeMinutes) ||
    Date.now() - syncedAt > maxAgeMinutes * 60_000;
  if (stale) {
    document.documentElement.classList.add("schedule-stale");
    document.querySelectorAll("[data-availability]").forEach((element) => {
      if (element.tagName === "SPAN") {
        element.hidden = true;
      } else {
        const row = element.closest(".event-card__meta > div, .rule-list > div");
        if (row) row.hidden = true;
        else element.hidden = true;
      }
    });
    // Конкретные турнирные кнопки больше не обещают запись: отправляем
    // проверить актуальный статус в PokerSystem.
    document
      .querySelectorAll(
        ".event-card [data-booking], .hero-game [data-booking], .event-ticket [data-booking], .page-hero--event [data-booking]",
      )
      .forEach((button) => {
        const label = button.firstChild;
        if (label && /Записаться/.test(label.nodeValue || "")) {
          label.nodeValue = "Проверить в PokerSystem ";
        }
      });
    // Если статика устарела, убираем обещание наличия мест и из JSON-LD.
    document.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
      try {
        const data = JSON.parse(script.textContent);
        const nodes = Array.isArray(data["@graph"]) ? data["@graph"] : [data];
        let changed = false;
        for (const node of nodes) {
          if (node && node["@type"] === "Event" && node.offers) {
            delete node.offers;
            changed = true;
          }
        }
        if (changed) script.textContent = JSON.stringify(data);
      } catch {
        // Битый JSON-LD уже остановит сборку; в браузере просто не трогаем.
      }
    });
  }
})();
