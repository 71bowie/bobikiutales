/* ==========================================================================
   Bobikiu Tales — Shared Site Interactions
   ========================================================================== */
(function () {
  const LANG_KEY = "bobikiu_lang";

  function applyLang(lang) {
    const dict = (window.BOBI_I18N && window.BOBI_I18N[lang]) || window.BOBI_I18N.en;
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (dict[key]) el.innerHTML = dict[key];
    });
    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.textContent = lang === "zh" ? "EN" : "繁中";
      btn.setAttribute("aria-label", lang === "zh" ? "Switch to English" : "切換至繁體中文");
    });
    localStorage.setItem(LANG_KEY, lang);
  }

  function showToast(msg) {
    let toast = document.getElementById("global-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "global-toast";
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("is-show");
    clearTimeout(window.__bobiToastTimer);
    window.__bobiToastTimer = setTimeout(() => toast.classList.remove("is-show"), 2600);
  }
  window.bobiToast = showToast;

  document.addEventListener("DOMContentLoaded", () => {
    // 1. Language switcher (defaults to EN for unified global audience)
    const saved = localStorage.getItem(LANG_KEY) === "zh" ? "zh" : "en";
    if (window.BOBI_I18N) applyLang(saved);

    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = (localStorage.getItem(LANG_KEY) || "en") === "en" ? "zh" : "en";
        applyLang(next);
      });
    });

    // 2. "More ways to watch" modal
    const modal = document.getElementById("watch-modal");
    const openBtns = document.querySelectorAll("[data-open-watch-modal]");
    const closeBtns = document.querySelectorAll("[data-close-watch-modal]");

    function openModal() {
      if (!modal) return;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    }
    function closeModal() {
      if (!modal) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    }
    openBtns.forEach((b) => b.addEventListener("click", openModal));
    closeBtns.forEach((b) => b.addEventListener("click", closeModal));
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
      });
    }

    // 3. Copy channel link button
    const copyBtn = document.getElementById("copy-yt-btn");
    const copyInput = document.getElementById("yt-channel-input");
    const copyStatus = document.getElementById("copy-status-msg");
    if (copyBtn && copyInput) {
      copyBtn.addEventListener("click", async () => {
        const url = copyInput.value;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(url);
          } else {
            copyInput.select();
            document.execCommand("copy");
          }
          const lang = localStorage.getItem(LANG_KEY) || "en";
          const msg = window.BOBI_I18N[lang].modal_copied;
          if (copyStatus) copyStatus.textContent = msg;
          showToast(lang === "zh" ? "已複製 YouTube 連結！" : "YouTube link copied!");
        } catch {
          copyInput.select();
          if (copyStatus) copyStatus.textContent = url;
        }
      });
    }

    // 4. Stories filter chips (stories.html)
    const chips = document.querySelectorAll("[data-story-filter]");
    const cards = document.querySelectorAll("[data-story-cat]");
    if (chips.length && cards.length) {
      chips.forEach((chip) => {
        chip.addEventListener("click", () => {
          const cat = chip.getAttribute("data-story-filter");
          chips.forEach((c) => c.classList.remove("is-active"));
          chip.classList.add("is-active");
          cards.forEach((card) => {
            const tags = (card.getAttribute("data-story-cat") || "").split(",");
            card.style.display = cat === "all" || tags.includes(cat) ? "" : "none";
          });
        });
      });
    }

    // 5. Track watched videos in journal (localStorage)
    document.querySelectorAll("[data-track-video]").forEach((link) => {
      link.addEventListener("click", () => {
        const id = link.getAttribute("data-track-video");
        try {
          const state = JSON.parse(localStorage.getItem("bobikiu_world_progress") || "{}");
          state.watched = Array.isArray(state.watched) ? state.watched : [];
          if (!state.watched.includes(id)) state.watched.push(id);
          localStorage.setItem("bobikiu_world_progress", JSON.stringify(state));
        } catch {}
      });
    });

    // 6. Scroll reveal
    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      reveals.forEach((el) => obs.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("is-visible"));
    }
  });
})();
