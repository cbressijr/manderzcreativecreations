/* ==========================================================================
   Manderz Creative Creations — Interactive Site Scripts
   ========================================================================== */

(() => {
  const VALID_PAGES = ["home", "shop", "contact"];
  const SPARKLE_COLORS = [
    "#df6c90", // soft berry rose
    "#f2a679", // warm peach
    "#e6be5a", // butter gold
    "#7ec19e", // soft mint
    "#b399e0"  // delicate lilac
  ];
  const SPARKLE_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 1.5l2.3 7.2 7.2 2.3-7.2 2.3L12 20.5l-2.3-7.2-7.2-2.3 7.2-2.3L12 1.5z"/>' +
    "</svg>";

  /* ------------------------------------------------------------------------
     Page Navigation (keeps showPage() global for inline handlers)
     ------------------------------------------------------------------------ */
  function showPage(pageId, event, options = {}) {
    if (event) event.preventDefault();
    const { updateHash = true, scrollToTop = true } = options;
    const targetId = VALID_PAGES.includes(pageId) ? pageId : "home";

    document.querySelectorAll(".page").forEach((section) => {
      const isMatch = section.id === targetId;
      section.classList.toggle("hidden", !isMatch);
      section.classList.toggle("is-active", isMatch);
    });

    document.querySelectorAll(".nav-link").forEach((link) => {
      const isMatch = link.dataset.page === targetId;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (updateHash && window.location.hash !== `#${targetId}`) {
      history.replaceState(null, "", `#${targetId}`);
    }

    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    return false;
  }

  function openShopCategory(category) {
    showPage("shop");
    applyFilter(category || "all");
  }

  /* ------------------------------------------------------------------------
     Category Filters
     ------------------------------------------------------------------------ */
  function updateFilterCounts() {
    const cards = Array.from(document.querySelectorAll("#product-grid .product-card"));
    const counts = { all: cards.length, shirts: 0, cards: 0, crafts: 0 };

    cards.forEach((card) => {
      const cat = card.dataset.category;
      if (cat && Object.prototype.hasOwnProperty.call(counts, cat)) {
        counts[cat] += 1;
      }
    });

    Object.entries(counts).forEach(([key, value]) => {
      const badge = document.querySelector(`[data-count="${key}"]`);
      if (badge) badge.textContent = String(value);
    });
  }

  function applyFilter(category) {
    const selected = category || "all";
    const pills = document.querySelectorAll(".filter-pill");
    const cards = document.querySelectorAll("#product-grid .product-card");
    const emptyState = document.getElementById("empty-filter-state");
    const status = document.getElementById("filter-status");

    pills.forEach((pill) => {
      const active = pill.dataset.filter === selected;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });

    let visibleCount = 0;
    cards.forEach((card) => {
      const show = selected === "all" || card.dataset.category === selected;
      card.classList.toggle("hidden", !show);
      if (show) visibleCount += 1;
    });

    if (emptyState) {
      emptyState.classList.toggle("hidden", visibleCount > 0);
    }

    if (status) {
      const label = selected === "all" ? "all categories" : selected;
      status.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? "item" : "items"} in ${label}.`;
    }
  }

  /* ------------------------------------------------------------------------
     Quick Product Inquiry -> Pre-fills Contact Form
     ------------------------------------------------------------------------ */
  function inquireProduct(code, title, price) {
    showPage("contact");

    const banner = document.getElementById("selected-product-banner");
    const bannerText = document.getElementById("selected-product-text");
    const codeField = document.getElementById("product-code-field");
    const messageEl = document.getElementById("message");

    if (banner && bannerText) {
      bannerText.textContent = `Asking about: ${title} (${price})`;
      banner.classList.remove("hidden");
    }

    if (codeField) {
      codeField.value = code;
    }

    if (messageEl) {
      messageEl.value = `Hi! I'm interested in ${title} (${price}). Could you share availability and customization options?`;
      setTimeout(() => messageEl.focus(), 180);
    }
  }

  function clearSelectedProduct() {
    const banner = document.getElementById("selected-product-banner");
    const codeField = document.getElementById("product-code-field");
    if (banner) banner.classList.add("hidden");
    if (codeField) codeField.value = "";
  }

  /* ------------------------------------------------------------------------
     Image Fallback (keeps cards clean if an image file isn't present yet)
     ------------------------------------------------------------------------ */
  function setupImageFallbacks() {
    document.querySelectorAll("img[data-fallback-label]").forEach((img) => {
      const applyFallback = () => {
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = "true";
        const box = document.createElement("div");
        box.className = "image-fallback";
        box.innerHTML =
          '<span aria-hidden="true">' + SPARKLE_SVG + "</span>" +
          `<span>${img.dataset.fallbackLabel}</span>`;
        img.replaceWith(box);
      };

      img.addEventListener("error", applyFallback);
      if (img.complete && img.naturalWidth === 0) {
        applyFallback();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Copy Email Convenience
     ------------------------------------------------------------------------ */
  function setupCopyEmail() {
    const btn = document.getElementById("copy-email-btn");
    if (!btn) return;

    btn.addEventListener("click", async () => {
      const email = "manderzcreative@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        btn.textContent = "Copied!";
      } catch {
        const temp = document.createElement("textarea");
        temp.value = email;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        temp.remove();
        btn.textContent = "Copied!";
      }
      setTimeout(() => {
        btn.textContent = "Copy";
      }, 1800);
    });
  }

  /* ------------------------------------------------------------------------
     Contact Form Submission (Formspree AJAX with graceful feedback)
     ------------------------------------------------------------------------ */
  function setupContactForm() {
    const form = document.getElementById("contact-form");
    const submitBtn = document.getElementById("contact-submit-btn");
    const feedback = document.getElementById("form-feedback");
    if (!form || !submitBtn || !feedback) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      feedback.classList.add("hidden");
      feedback.classList.remove("is-success", "is-error");

      const originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";

      try {
        const response = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" }
        });

        if (response.ok) {
          form.reset();
          clearSelectedProduct();
          feedback.textContent = "Thank you! Your message has been sent—we'll reply soon.";
          feedback.classList.add("is-success");
        } else {
          feedback.textContent =
            "Something went wrong sending your message. Please try again or email manderzcreative@gmail.com.";
          feedback.classList.add("is-error");
        }
      } catch {
        feedback.textContent =
          "Could not reach the message service right now. You can also email manderzcreative@gmail.com directly.";
        feedback.classList.add("is-error");
      } finally {
        feedback.classList.remove("hidden");
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Polished Cursor Sparkle Trail (throttled, reduced-motion safe, toggleable)
     ------------------------------------------------------------------------ */
  function setupSparkles() {
    const toggleBtn = document.getElementById("sparkle-toggle");
    const toggleLabel = document.getElementById("sparkle-toggle-label");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    let enabled = !reducedMotion;
    try {
      const saved = localStorage.getItem("manderz-sparkles");
      if (saved === "off") enabled = false;
      if (saved === "on" && !reducedMotion) enabled = true;
    } catch {
      /* ignore storage restrictions */
    }

    const syncToggleUI = () => {
      if (!toggleBtn || !toggleLabel) return;
      toggleBtn.setAttribute("aria-pressed", String(enabled));
      toggleLabel.textContent = enabled ? "Sparkles: On" : "Sparkles: Off";
    };

    syncToggleUI();

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (reducedMotion) return;
        enabled = !enabled;
        try {
          localStorage.setItem("manderz-sparkles", enabled ? "on" : "off");
        } catch {
          /* ignore */
        }
        syncToggleUI();
      });
    }

    if (!finePointer || reducedMotion) return;

    let lastTime = 0;
    let lastX = -999;
    let lastY = -999;
    let activeCount = 0;
    const MAX_SPARKLES = 26;

    document.addEventListener(
      "pointermove",
      (e) => {
        if (!enabled || e.pointerType !== "mouse") return;
        const now = performance.now();
        const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        if (now - lastTime < 44 || dist < 12 || activeCount >= MAX_SPARKLES) return;

        lastTime = now;
        lastX = e.clientX;
        lastY = e.clientY;
        activeCount += 1;

        const sparkle = document.createElement("span");
        sparkle.className = "cursor-sparkle";
        sparkle.setAttribute("aria-hidden", "true");
        sparkle.innerHTML = SPARKLE_SVG;

        const size = 9 + Math.random() * 11;
        const dx = (Math.random() - 0.5) * 34;
        const dy = -10 - Math.random() * 24;
        const rot = (Math.random() > 0.5 ? 1 : -1) * (45 + Math.random() * 90);
        const color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];

        sparkle.style.left = `${e.clientX}px`;
        sparkle.style.top = `${e.clientY}px`;
        sparkle.style.setProperty("--size", `${size}px`);
        sparkle.style.setProperty("--dx", `${dx}px`);
        sparkle.style.setProperty("--dy", `${dy}px`);
        sparkle.style.setProperty("--rot", `${rot}deg`);
        sparkle.style.setProperty("--color", color);

        document.body.appendChild(sparkle);
        sparkle.addEventListener(
          "animationend",
          () => {
            sparkle.remove();
            activeCount = Math.max(0, activeCount - 1);
          },
          { once: true }
        );
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    const yearEl = document.getElementById("footer-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    updateFilterCounts();
    document.querySelectorAll(".filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => applyFilter(pill.dataset.filter));
    });

    const clearBtn = document.getElementById("clear-product-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", clearSelectedProduct);
    }

    setupImageFallbacks();
    setupCopyEmail();
    setupContactForm();
    setupSparkles();

    const initialHash = window.location.hash.replace("#", "");
    showPage(VALID_PAGES.includes(initialHash) ? initialHash : "home", null, {
      updateHash: false,
      scrollToTop: false
    });
  });

  window.addEventListener("hashchange", () => {
    const page = window.location.hash.replace("#", "");
    if (VALID_PAGES.includes(page)) {
      showPage(page);
    }
  });

  // Expose handlers used by inline onclick attributes
  window.showPage = showPage;
  window.openShopCategory = openShopCategory;
  window.inquireProduct = inquireProduct;
})();
