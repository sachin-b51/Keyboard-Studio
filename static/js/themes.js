/* ==========================================================================
   themes.js — Shared studio state, theme cards, and localStorage persistence
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "keyboard_studio_draft_v1";

  const THEMES = [
    {
      id: "retro",
      name: "Retro",
      tagline: "Violet studio pop",
      swatches: ["#4B3BB5", "#FF6F91", "#FFD23F", "#5EE6C1"],
    },
    {
      id: "neon",
      name: "Neon",
      tagline: "Midnight arcade",
      swatches: ["#14142B", "#FF2E97", "#00F5D4", "#B8FF2E"],
    },
    {
      id: "candy",
      name: "Candy",
      tagline: "Soft pastel gloss",
      swatches: ["#FDE4F2", "#FF5D9E", "#FFB830", "#57CCFF"],
    },
    {
      id: "ocean",
      name: "Ocean",
      tagline: "Deep sea coral",
      swatches: ["#0F3B5C", "#FF7B54", "#FFD56F", "#5CE1E6"],
    },
    {
      id: "forest",
      name: "Forest",
      tagline: "Pine & terracotta",
      swatches: ["#1E3A2F", "#E07A5F", "#F2CC8F", "#81B29A"],
    },
    {
      id: "mono",
      name: "Mono",
      tagline: "Crisp graphite",
      swatches: ["#1F2024", "#F5F5F7", "#8B909C", "#111214"],
    },
  ];

  const DEFAULT_STATE = {
    name: "",
    theme: "retro",
    switch_type: "clicky",
    keycaps: {},
    activeColor: "#FF6F91",
    savedSlug: null,
  };

  function loadInitialState() {
    const init = window.KEYBOARD_STUDIO_INIT || {};
    if (init.initialBuild) {
      const b = init.initialBuild;
      const themeObj = THEMES.find(function (t) {
        return t.id === b.theme;
      }) || THEMES[0];
      return {
        name: b.name || "",
        theme: themeObj.id,
        switch_type: b.switch_type || "clicky",
        keycaps: Object.assign({}, b.keycaps || {}),
        activeColor: themeObj.swatches[1],
        savedSlug: b.slug || null,
      };
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return Object.assign({}, DEFAULT_STATE, parsed, {
            keycaps: parsed.keycaps && typeof parsed.keycaps === "object" ? parsed.keycaps : {},
          });
        }
      }
    } catch (_err) {
      /* Ignore storage access issues */
    }
    return Object.assign({}, DEFAULT_STATE, { keycaps: {} });
  }

  let state = loadInitialState();

  function saveDraft() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        name: state.name,
        theme: state.theme,
        switch_type: state.switch_type,
        keycaps: state.keycaps,
        activeColor: state.activeColor,
      }));
    } catch (_err) {
      /* Storage may be full or disabled */
    }
  }

  function applyThemeClass(themeId) {
    const themeClasses = THEMES.map(function (t) {
      return "theme-" + t.id;
    });
    themeClasses.forEach(function (cls) {
      document.documentElement.classList.remove(cls);
      document.body.classList.remove(cls);
    });
    document.documentElement.classList.add("theme-" + themeId);
    document.body.classList.add("theme-" + themeId);
  }

  function capitalize(text) {
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function updateSummaryUI() {
    const themeEl = document.getElementById("summary-theme");
    const switchEl = document.getElementById("summary-switch");
    const previewBadge = document.getElementById("preview-meta-badge");
    const previewName = document.getElementById("preview-name-label");

    const themeName = capitalize(state.theme);
    const switchName = capitalize(state.switch_type);

    if (themeEl) themeEl.textContent = themeName;
    if (switchEl) switchEl.textContent = switchName;
    if (previewBadge) previewBadge.textContent = themeName + " · " + switchName;
    if (previewName) {
      previewName.textContent = state.name.trim() || "Untitled Studio Build";
    }
  }

  function highlightThemeCards() {
    const cards = document.querySelectorAll(".theme-card");
    cards.forEach(function (card) {
      const selected = card.dataset.theme === state.theme;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-checked", String(selected));
    });
  }

  function emitChange(reason) {
    saveDraft();
    updateSummaryUI();
    highlightThemeCards();
    document.dispatchEvent(new CustomEvent("studio:change", {
      detail: { state: getState(), reason: reason || "update" },
    }));
  }

  function getState() {
    return Object.assign({}, state, {
      keycaps: Object.assign({}, state.keycaps),
    });
  }

  function setTheme(themeId) {
    const valid = THEMES.find(function (t) {
      return t.id === themeId;
    });
    if (!valid) return;
    state.theme = valid.id;
    state.activeColor = valid.swatches[1];
    applyThemeClass(valid.id);
    emitChange("theme");
  }

  function setSwitch(switchType) {
    if (["clicky", "tactile", "linear"].indexOf(switchType) === -1) return;
    state.switch_type = switchType;
    emitChange("switch");
  }

  function setKeycaps(keycapsMap) {
    state.keycaps = Object.assign({}, keycapsMap);
    emitChange("keycaps");
  }

  function setActiveColor(hex) {
    if (typeof hex !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
    state.activeColor = hex.toUpperCase();
    emitChange("color");
  }

  function setName(name) {
    state.name = typeof name === "string" ? name : "";
    saveDraft();
    updateSummaryUI();
  }

  function setSavedSlug(slug) {
    state.savedSlug = slug;
  }

  function resetAll() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      /* Ignore */
    }
    state = Object.assign({}, DEFAULT_STATE, { keycaps: {} });
    applyThemeClass(state.theme);
    emitChange("reset");
  }

  function renderThemeCards() {
    const grid = document.getElementById("theme-grid");
    if (!grid) return;
    grid.innerHTML = "";

    THEMES.forEach(function (theme) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-card";
      btn.dataset.theme = theme.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(theme.id === state.theme));

      const swatchRow = document.createElement("div");
      swatchRow.className = "theme-swatches";
      theme.swatches.forEach(function (hex) {
        const dot = document.createElement("span");
        dot.style.backgroundColor = hex;
        swatchRow.appendChild(dot);
      });

      const title = document.createElement("strong");
      title.textContent = theme.name;

      const sub = document.createElement("small");
      sub.textContent = theme.tagline;

      btn.appendChild(swatchRow);
      btn.appendChild(title);
      btn.appendChild(sub);

      btn.addEventListener("click", function () {
        setTheme(theme.id);
        if (window.StudioSound) {
          window.StudioSound.play(state.switch_type);
        }
        if (window.StudioUI && window.StudioUI.toast) {
          window.StudioUI.toast(theme.name + " theme applied");
        }
      });

      grid.appendChild(btn);
    });
  }

  function getThemeById(id) {
    return THEMES.find(function (t) {
      return t.id === id;
    }) || THEMES[0];
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyThemeClass(state.theme);
    renderThemeCards();
    updateSummaryUI();
    highlightThemeCards();
  });

  window.StudioState = {
    themes: THEMES,
    get: getState,
    getThemeById: getThemeById,
    setTheme: setTheme,
    setSwitch: setSwitch,
    setKeycaps: setKeycaps,
    setActiveColor: setActiveColor,
    setName: setName,
    setSavedSlug: setSavedSlug,
    resetAll: resetAll,
  };
})();
