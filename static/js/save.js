/* ==========================================================================
   save.js — Build saving, share links, retry state, leaderboard, toast & confetti
   ========================================================================== */

(function () {
  "use strict";

  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2600);
  }

  function renderScores(scores) {
    const list = document.getElementById("scores-list");
    if (!list) return;
    list.innerHTML = "";

    if (!Array.isArray(scores) || scores.length === 0) {
      const empty = document.createElement("li");
      empty.className = "score-empty";
      empty.textContent = "No scores yet. Finish the 15-second challenge to claim #1!";
      list.appendChild(empty);
      return;
    }

    scores.forEach(function (score, idx) {
      const li = document.createElement("li");
      li.className = "score-row";

      const rank = document.createElement("span");
      rank.className = "score-rank";
      rank.textContent = "#" + (idx + 1);

      const name = document.createElement("span");
      name.className = "score-name";
      name.textContent = score.build_name || "Guest build";

      const metrics = document.createElement("span");
      metrics.className = "score-metrics";
      const wpmStrong = document.createElement("strong");
      wpmStrong.textContent = Number(score.wpm).toFixed(1) + " WPM";
      metrics.appendChild(wpmStrong);
      metrics.appendChild(document.createTextNode(" · " + Math.round(score.accuracy) + "%"));

      li.appendChild(rank);
      li.appendChild(name);
      li.appendChild(metrics);
      list.appendChild(li);
    });
  }

  function launchConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const theme = window.StudioState
      ? window.StudioState.getThemeById(window.StudioState.get().theme)
      : { swatches: ["#FF6F91", "#FFD23F", "#5EE6C1", "#F4F1FF"] };

    const particles = [];
    for (let i = 0; i < 65; i += 1) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 140,
        size: 6 + Math.random() * 6,
        vx: -2 + Math.random() * 4,
        vy: 3 + Math.random() * 4,
        color: theme.swatches[i % theme.swatches.length],
        rot: Math.random() * Math.PI * 2,
        vrot: -0.15 + Math.random() * 0.3,
      });
    }

    let frame = 0;
    function draw() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });

      if (frame < 110) {
        window.requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    window.requestAnimationFrame(draw);
  }

  function setSaveMessage(text, isError) {
    const el = document.getElementById("save-message");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-error", Boolean(isError));
  }

  async function saveBuild() {
    const nameInput = document.getElementById("build-name-input");
    const saveBtn = document.getElementById("save-build-btn");
    const retryBtn = document.getElementById("retry-save-btn");
    const shareBox = document.getElementById("share-box");
    const shareInput = document.getElementById("share-url-input");
    if (!nameInput || !saveBtn || !window.StudioState) return;

    const name = nameInput.value.trim();
    if (!name) {
      setSaveMessage("Please enter a build name (1 to 30 characters).", true);
      nameInput.focus();
      return;
    }

    const current = window.StudioState.get();
    window.StudioState.setName(name);

    saveBtn.classList.add("is-loading");
    saveBtn.textContent = "Saving...";
    if (retryBtn) retryBtn.hidden = true;
    setSaveMessage("", false);

    try {
      const response = await fetch("/api/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name,
          theme: current.theme,
          switch_type: current.switch_type,
          keycaps: current.keycaps,
        }),
      });
      const data = await response.json().catch(function () {
        return {};
      });

      if (!response.ok) {
        setSaveMessage(data.error || "Not saved. Try again.", true);
        if (retryBtn) retryBtn.hidden = false;
        return;
      }

      window.StudioState.setSavedSlug(data.slug);
      if (shareInput) shareInput.value = data.url;
      if (shareBox) shareBox.hidden = false;
      setSaveMessage("Saved! Copy your link below to share this exact design.", false);
      showToast("Build saved");
      launchConfetti();
    } catch (_err) {
      setSaveMessage("Not saved. Try again.", true);
      if (retryBtn) retryBtn.hidden = false;
    } finally {
      saveBtn.classList.remove("is-loading");
      saveBtn.textContent = "Save my build";
    }
  }

  function initSaveForm() {
    const form = document.getElementById("save-build-form");
    const nameInput = document.getElementById("build-name-input");
    const retryBtn = document.getElementById("retry-save-btn");
    const copyBtn = document.getElementById("copy-link-btn");
    const shareInput = document.getElementById("share-url-input");
    const startOverBtn = document.getElementById("start-over-btn");
    const confirmStrip = document.getElementById("start-over-confirm");
    const confirmResetBtn = document.getElementById("confirm-reset-btn");
    const cancelResetBtn = document.getElementById("cancel-reset-btn");

    if (nameInput && window.StudioState) {
      const current = window.StudioState.get();
      if (!nameInput.value && current.name) {
        nameInput.value = current.name;
      }
      nameInput.addEventListener("input", function () {
        window.StudioState.setName(nameInput.value);
      });
    }

    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        saveBuild();
      });
    }

    if (retryBtn) {
      retryBtn.addEventListener("click", saveBuild);
    }

    if (copyBtn && shareInput) {
      copyBtn.addEventListener("click", async function () {
        if (!shareInput.value) return;
        try {
          await navigator.clipboard.writeText(shareInput.value);
          showToast("Share link copied");
        } catch (_err) {
          shareInput.select();
          document.execCommand("copy");
          showToast("Share link copied");
        }
      });
    }

    if (startOverBtn && confirmStrip) {
      startOverBtn.addEventListener("click", function () {
        confirmStrip.hidden = !confirmStrip.hidden;
      });
    }

    if (cancelResetBtn && confirmStrip) {
      cancelResetBtn.addEventListener("click", function () {
        confirmStrip.hidden = true;
      });
    }

    if (confirmResetBtn && confirmStrip) {
      confirmResetBtn.addEventListener("click", function () {
        confirmStrip.hidden = true;
        if (window.StudioState) window.StudioState.resetAll();
        if (nameInput) nameInput.value = "";
        const shareBox = document.getElementById("share-box");
        if (shareBox) shareBox.hidden = true;
        setSaveMessage("", false);
        showToast("Started fresh");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initSaveForm();
  });

  window.StudioUI = {
    toast: showToast,
    renderScores: renderScores,
  };
})();
