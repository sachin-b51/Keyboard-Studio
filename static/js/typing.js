/* ==========================================================================
   typing.js — 15-second typing challenge with live WPM, accuracy & paste block
   ========================================================================== */

(function () {
  "use strict";

  const DURATION_SECONDS = 15;
  const SENTENCES = [
    "Mechanical keyboards turn ordinary typing into a rhythm you can feel and hear.",
    "Clean Python code reads like plain English and handles bad input gracefully.",
    "Clicky switches snap sharply while smooth linear springs glide straight down.",
    "Good design stays playful on a laptop and effortless with one thumb on a phone.",
    "Paint every keycap with bright colour and share the finished link with friends.",
  ];

  let targetText = SENTENCES[0];
  let sentenceIndex = 0;
  let timerId = null;
  let timeLeft = DURATION_SECONDS;
  let startedAt = null;
  let finished = false;

  function pickNextSentence() {
    sentenceIndex = (sentenceIndex + 1) % SENTENCES.length;
    targetText = SENTENCES[sentenceIndex];
  }

  function renderPrompt(typed) {
    const promptEl = document.getElementById("typing-prompt");
    if (!promptEl) return;
    promptEl.innerHTML = "";

    for (let i = 0; i < targetText.length; i += 1) {
      const span = document.createElement("span");
      span.textContent = targetText[i];
      if (i < typed.length) {
        span.className = typed[i] === targetText[i] ? "char-correct" : "char-wrong";
      } else if (i === typed.length && !finished) {
        span.className = "char-current";
      } else {
        span.className = "char-pending";
      }
      promptEl.appendChild(span);
    }
  }

  function calculateStats(typed) {
    let correctChars = 0;
    for (let i = 0; i < typed.length; i += 1) {
      if (i < targetText.length && typed[i] === targetText[i]) {
        correctChars += 1;
      }
    }
    const accuracy = typed.length === 0 ? 100 : Math.min(100, (correctChars / typed.length) * 100);
    const elapsedSeconds = startedAt ? Math.max(0.5, (Date.now() - startedAt) / 1000) : 0.5;
    const rawWpm = (correctChars / 5) / (elapsedSeconds / 60);
    const wpm = Math.max(0, Math.min(250, rawWpm));
    return {
      wpm: Number(wpm.toFixed(1)),
      accuracy: Number(accuracy.toFixed(1)),
      correctChars: correctChars,
    };
  }

  function updateStatUI(stats) {
    const timerEl = document.getElementById("typing-timer");
    const wpmEl = document.getElementById("typing-wpm");
    const accEl = document.getElementById("typing-accuracy");
    if (timerEl) timerEl.textContent = timeLeft + "s";
    if (wpmEl) wpmEl.textContent = String(Math.round(stats.wpm));
    if (accEl) accEl.textContent = Math.round(stats.accuracy) + "%";
  }

  function setFeedback(text) {
    const el = document.getElementById("typing-feedback");
    if (el) el.textContent = text;
  }

  async function submitScore(stats) {
    const state = window.StudioState ? window.StudioState.get() : {};
    const payload = {
      build_slug: state.savedSlug || null,
      wpm: stats.wpm,
      accuracy: stats.accuracy,
    };

    try {
      const response = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      if (data.scores && window.StudioUI && window.StudioUI.renderScores) {
        window.StudioUI.renderScores(data.scores);
      }
      setFeedback(
        "Time up! " + stats.wpm.toFixed(1) + " WPM at " + Math.round(stats.accuracy) + "% accuracy — saved to top scores."
      );
    } catch (_err) {
      setFeedback(
        "Time up! " + stats.wpm.toFixed(1) + " WPM at " + Math.round(stats.accuracy) + "% accuracy (score could not be posted offline)."
      );
    }
  }

  function finishTest() {
    if (finished) return;
    finished = true;
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }

    const input = document.getElementById("typing-input");
    const typed = input ? input.value : "";
    if (input) input.disabled = true;

    const stats = calculateStats(typed);
    updateStatUI(stats);
    renderPrompt(typed);
    if (typed.length > 0) {
      submitScore(stats);
    } else {
      setFeedback("Time up! Tap New sentence to try again.");
    }
  }

  function startTimer() {
    if (timerId || finished) return;
    startedAt = Date.now();
    timerId = window.setInterval(function () {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      timeLeft = Math.max(0, DURATION_SECONDS - elapsed);
      const input = document.getElementById("typing-input");
      const stats = calculateStats(input ? input.value : "");
      updateStatUI(stats);
      if (timeLeft <= 0) {
        finishTest();
      }
    }, 200);
  }

  function resetTest(nextSentence) {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
    if (nextSentence) {
      pickNextSentence();
    }
    timeLeft = DURATION_SECONDS;
    startedAt = null;
    finished = false;

    const input = document.getElementById("typing-input");
    if (input) {
      input.value = "";
      input.disabled = false;
    }
    renderPrompt("");
    updateStatUI({ wpm: 0, accuracy: 100 });
    setFeedback("");
  }

  function initTyping() {
    const input = document.getElementById("typing-input");
    const restartBtn = document.getElementById("typing-restart-btn");
    if (!input) return;

    // Edge case: block pasting in typing test
    input.addEventListener("paste", function (event) {
      event.preventDefault();
      setFeedback("Pasting is blocked in the typing challenge.");
      if (window.StudioUI && window.StudioUI.toast) {
        window.StudioUI.toast("Pasting is disabled here");
      }
    });

    input.addEventListener("input", function () {
      if (finished) return;
      if (!startedAt && input.value.length > 0) {
        startTimer();
      }
      const typed = input.value;
      renderPrompt(typed);
      const stats = calculateStats(typed);
      updateStatUI(stats);

      if (typed.length >= targetText.length) {
        finishTest();
      }
    });

    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        resetTest(true);
        input.focus();
      });
    }

    resetTest(false);
  }

  document.addEventListener("DOMContentLoaded", initTyping);
})();
