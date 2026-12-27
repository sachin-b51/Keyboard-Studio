/* ==========================================================================
   keyboard.js — 3D CSS keyboard renderer, pointer tilt, switch cards & painter
   ========================================================================== */

(function () {
  "use strict";

  // Compact 60% layout totalling 30 grid units per row
  const KEYBOARD_ROWS = [
    [
      { id: "esc", label: "ESC", w: 3, kind: "accent", code: "Escape" },
      { id: "q", label: "Q", w: 2.5, code: "KeyQ" },
      { id: "w", label: "W", w: 2.5, code: "KeyW" },
      { id: "e", label: "E", w: 2.5, code: "KeyE" },
      { id: "r", label: "R", w: 2.5, code: "KeyR" },
      { id: "t", label: "T", w: 2.5, code: "KeyT" },
      { id: "y", label: "Y", w: 2.5, code: "KeyY" },
      { id: "u", label: "U", w: 2.5, code: "KeyU" },
      { id: "i", label: "I", w: 2.5, code: "KeyI" },
      { id: "o", label: "O", w: 2.5, code: "KeyO" },
      { id: "p", label: "P", w: 2.5, code: "KeyP" },
      { id: "bksp", label: "⌫", w: 2, kind: "mod", code: "Backspace" },
    ],
    [
      { id: "tab", label: "TAB", w: 3.5, kind: "mod", code: "Tab" },
      { id: "a", label: "A", w: 2.5, code: "KeyA" },
      { id: "s", label: "S", w: 2.5, code: "KeyS" },
      { id: "d", label: "D", w: 2.5, code: "KeyD" },
      { id: "f", label: "F", w: 2.5, code: "KeyF" },
      { id: "g", label: "G", w: 2.5, code: "KeyG" },
      { id: "h", label: "H", w: 2.5, code: "KeyH" },
      { id: "j", label: "J", w: 2.5, code: "KeyJ" },
      { id: "k", label: "K", w: 2.5, code: "KeyK" },
      { id: "l", label: "L", w: 2.5, code: "KeyL" },
      { id: "ent", label: "↵", w: 4, kind: "accent", code: "Enter" },
    ],
    [
      { id: "shift_l", label: "SHIFT", w: 4.5, kind: "mod", code: "ShiftLeft" },
      { id: "z", label: "Z", w: 2.5, code: "KeyZ" },
      { id: "x", label: "X", w: 2.5, code: "KeyX" },
      { id: "c", label: "C", w: 2.5, code: "KeyC" },
      { id: "v", label: "V", w: 2.5, code: "KeyV" },
      { id: "b", label: "B", w: 2.5, code: "KeyB" },
      { id: "n", label: "N", w: 2.5, code: "KeyN" },
      { id: "m", label: "M", w: 2.5, code: "KeyM" },
      { id: "comma", label: ",", w: 2, code: "Comma" },
      { id: "dot", label: ".", w: 2, code: "Period" },
      { id: "shift_r", label: "SHIFT", w: 4, kind: "mod", code: "ShiftRight" },
    ],
    [
      { id: "ctrl", label: "CTRL", w: 4, kind: "mod", code: "ControlLeft" },
      { id: "alt_l", label: "ALT", w: 3.5, kind: "mod", code: "AltLeft" },
      { id: "space", label: "SPACE", w: 15, kind: "base", code: "Space" },
      { id: "alt_r", label: "FN", w: 3.5, kind: "mod", code: "AltRight" },
      { id: "ctrl_r", label: "OK", w: 4, kind: "accent", code: "ControlRight" },
    ],
  ];

  // Build lookup from KeyboardEvent.code -> key id
  const CODE_TO_KEY_ID = {};
  KEYBOARD_ROWS.forEach(function (row) {
    row.forEach(function (key) {
      CODE_TO_KEY_ID[key.code] = key.id;
    });
  });

  const EXTRA_SWATCHES = ["#F4F1FF", "#FFD23F", "#5EE6C1", "#FF6F91", "#2B2350", "#FFFFFF", "#FF7B54", "#4CC9F0"];
  const undoStack = [];

  function darkenHex(hex, amount) {
    const clean = hex.replace("#", "");
    const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
    const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
    const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
    return "#" + [r, g, b].map(function (n) {
      return n.toString(16).padStart(2, "0");
    }).join("");
  }

  function pickReadableInk(hex) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? "#1F183D" : "#F4F1FF";
  }

  function renderKeyboard(containerId, options) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    const opts = options || {};
    const interactive = opts.interactive !== false;
    const mode = opts.mode || "hero";

    KEYBOARD_ROWS.forEach(function (row) {
      const rowEl = document.createElement("div");
      rowEl.className = "kb-row";

      // Convert proportional widths to integer spans on a 60-col sub-grid
      rowEl.style.gridTemplateColumns = "repeat(60, minmax(0, 1fr))";

      row.forEach(function (key) {
        const btn = document.createElement(interactive ? "button" : "div");
        if (interactive) {
          btn.type = "button";
        }
        btn.className = "keycap";
        if (key.kind === "mod") btn.classList.add("is-mod");
        if (key.kind === "accent") btn.classList.add("is-accent");

        btn.dataset.keyId = key.id;
        btn.style.gridColumn = "span " + Math.round(key.w * 2);
        btn.textContent = key.label;

        if (interactive) {
          btn.setAttribute("aria-label", mode === "painter" ? "Paint " + key.label + " key" : key.label + " key");
          btn.addEventListener("pointerdown", function () {
            btn.classList.add("is-pressed");
            const currentSwitch = window.StudioState ? window.StudioState.get().switch_type : "clicky";
            if (window.StudioSound) {
              window.StudioSound.play(currentSwitch);
            }
            if (mode === "hero") {
              updateLastKeyBadge(key.label);
            } else if (mode === "painter") {
              paintKey(key.id);
            }
          });
          btn.addEventListener("pointerup", function () {
            btn.classList.remove("is-pressed");
          });
          btn.addEventListener("pointerleave", function () {
            btn.classList.remove("is-pressed");
          });
        }

        rowEl.appendChild(btn);
      });

      container.appendChild(rowEl);
    });
  }

  function applyPaintedKeycaps() {
    if (!window.StudioState) return;
    const state = window.StudioState.get();
    const map = state.keycaps || {};

    document.querySelectorAll(".keycap[data-key-id]").forEach(function (el) {
      const id = el.dataset.keyId;
      const hex = map[id];
      if (hex && /^#[0-9A-Fa-f]{6}$/.test(hex)) {
        el.classList.add("is-custom");
        el.style.backgroundColor = hex;
        el.style.setProperty("--custom-ink", pickReadableInk(hex));
        el.style.setProperty("--custom-side", darkenHex(hex, 0.34));
      } else {
        el.classList.remove("is-custom");
        el.style.backgroundColor = "";
        el.style.removeProperty("--custom-ink");
        el.style.removeProperty("--custom-side");
      }
    });

    const countEl = document.getElementById("painted-count");
    if (countEl) {
      countEl.textContent = String(Object.keys(map).length);
    }

    const undoBtn = document.getElementById("undo-paint-btn");
    if (undoBtn) {
      undoBtn.disabled = undoStack.length === 0;
    }
  }

  function paintKey(keyId) {
    if (!window.StudioState) return;
    const state = window.StudioState.get();
    const previous = Object.assign({}, state.keycaps);
    undoStack.push(previous);
    if (undoStack.length > 40) {
      undoStack.shift();
    }

    const next = Object.assign({}, previous);
    next[keyId] = state.activeColor;
    window.StudioState.setKeycaps(next);
  }

  function renderPaletteSwatches() {
    const wrap = document.getElementById("palette-swatches");
    const colorInput = document.getElementById("custom-color-input");
    const codeLabel = document.getElementById("active-color-code");
    if (!wrap || !window.StudioState) return;

    const state = window.StudioState.get();
    const theme = window.StudioState.getThemeById(state.theme);
    const merged = theme.swatches.concat(EXTRA_SWATCHES);
    const unique = [];
    merged.forEach(function (hex) {
      const upper = hex.toUpperCase();
      if (unique.indexOf(upper) === -1 && unique.length < 8) {
        unique.push(upper);
      }
    });

    wrap.innerHTML = "";
    unique.forEach(function (hex) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn";
      btn.style.backgroundColor = hex;
      btn.dataset.color = hex;
      btn.setAttribute("role", "radio");
      const isSelected = state.activeColor.toUpperCase() === hex;
      btn.classList.toggle("is-selected", isSelected);
      btn.setAttribute("aria-checked", String(isSelected));
      btn.setAttribute("aria-label", "Paint colour " + hex);

      btn.addEventListener("click", function () {
        window.StudioState.setActiveColor(hex);
      });

      wrap.appendChild(btn);
    });

    if (colorInput) {
      colorInput.value = state.activeColor;
    }
    if (codeLabel) {
      codeLabel.textContent = state.activeColor.toUpperCase();
    }
  }

  function initPainterTools() {
    const colorInput = document.getElementById("custom-color-input");
    const undoBtn = document.getElementById("undo-paint-btn");
    const resetBtn = document.getElementById("reset-paint-btn");

    if (colorInput) {
      colorInput.addEventListener("input", function () {
        if (window.StudioState) {
          window.StudioState.setActiveColor(colorInput.value);
        }
      });
    }

    if (undoBtn) {
      undoBtn.addEventListener("click", function () {
        if (!undoStack.length || !window.StudioState) return;
        const previous = undoStack.pop();
        window.StudioState.setKeycaps(previous);
        if (window.StudioUI && window.StudioUI.toast) {
          window.StudioUI.toast("Undid last keycap paint");
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (!window.StudioState) return;
        undoStack.push(Object.assign({}, window.StudioState.get().keycaps));
        window.StudioState.setKeycaps({});
        if (window.StudioUI && window.StudioUI.toast) {
          window.StudioUI.toast("Keycaps reset to theme colours");
        }
      });
    }
  }

  function initSwitchCards() {
    const cards = document.querySelectorAll(".switch-card");
    if (!cards.length || !window.StudioState) return;

    function syncSelected() {
      const active = window.StudioState.get().switch_type;
      cards.forEach(function (card) {
        const selected = card.dataset.switch === active;
        card.classList.toggle("is-selected", selected);
        card.setAttribute("aria-checked", String(selected));
      });
    }

    cards.forEach(function (card) {
      card.addEventListener("click", function () {
        const switchType = card.dataset.switch;
        window.StudioState.setSwitch(switchType);
        if (window.StudioSound) {
          window.StudioSound.play(switchType);
        }
        card.classList.add("is-triggered");
        window.setTimeout(function () {
          card.classList.remove("is-triggered");
        }, 120);
        syncSelected();
        if (window.StudioUI && window.StudioUI.toast) {
          window.StudioUI.toast(switchType.charAt(0).toUpperCase() + switchType.slice(1) + " switch equipped");
        }
      });
    });

    syncSelected();
    document.addEventListener("studio:change", syncSelected);
  }

  function updateLastKeyBadge(label) {
    const badge = document.getElementById("last-key-badge");
    if (badge) badge.textContent = label;
  }

  function initPhysicalKeyboardSync() {
    document.addEventListener("keydown", function (event) {
      const target = event.target;
      const inFormField = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      const keyId = CODE_TO_KEY_ID[event.code];
      if (!keyId) return;

      const heroKey = document.querySelector('#hero-keyboard .keycap[data-key-id="' + keyId + '"]');
      if (heroKey && !heroKey.classList.contains("is-pressed")) {
        heroKey.classList.add("is-pressed");
        if (!inFormField) {
          updateLastKeyBadge(heroKey.textContent);
        }
      }

      if (!event.repeat && window.StudioSound) {
        const switchType = window.StudioState ? window.StudioState.get().switch_type : "clicky";
        window.StudioSound.play(switchType);
      }
    });

    document.addEventListener("keyup", function (event) {
      const keyId = CODE_TO_KEY_ID[event.code];
      if (!keyId) return;
      const heroKey = document.querySelector('#hero-keyboard .keycap[data-key-id="' + keyId + '"]');
      if (heroKey) {
        heroKey.classList.remove("is-pressed");
      }
    });
  }

  function initHeroTilt() {
    const stage = document.getElementById("hero-stage");
    const tilt = document.getElementById("hero-tilt");
    if (!stage || !tilt) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    stage.addEventListener("pointermove", function (event) {
      const rect = stage.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      const rotateY = -10 + nx * 16;
      const rotateX = 18 - ny * 14;
      tilt.style.transform =
        "rotateX(" + rotateX.toFixed(2) + "deg) rotateY(" + rotateY.toFixed(2) + "deg) rotateZ(-2deg)";
    });

    stage.addEventListener("pointerleave", function () {
      tilt.style.transform = "rotateX(18deg) rotateY(-10deg) rotateZ(-2deg)";
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderKeyboard("hero-keyboard", { interactive: true, mode: "hero" });
    renderKeyboard("painter-keyboard", { interactive: true, mode: "painter" });
    renderKeyboard("preview-keyboard", { interactive: false, mode: "preview" });

    renderPaletteSwatches();
    applyPaintedKeycaps();
    initPainterTools();
    initSwitchCards();
    initPhysicalKeyboardSync();
    initHeroTilt();

    document.addEventListener("studio:change", function () {
      renderPaletteSwatches();
      applyPaintedKeycaps();
    });
  });
})();
