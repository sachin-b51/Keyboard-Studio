/* ==========================================================================
   sound.js — Synthesized mechanical switch audio via Web Audio API
   No external audio files required; unlocks gracefully after first tap.
   ========================================================================== */

(function () {
  "use strict";

  let audioCtx = null;
  let noiseBuffer = null;
  let isMuted = false;

  function ensureContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return null;
      }
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {
        /* Browser may still block until a direct gesture */
      });
    }
    if (!noiseBuffer && audioCtx) {
      const length = Math.floor(audioCtx.sampleRate * 0.06);
      noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
    }
    return audioCtx;
  }

  function playNoiseBurst(ctx, time, freq, q, gainValue, duration) {
    if (!noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq, time);
    filter.Q.setValueAtTime(q, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(time);
    src.stop(time + duration);
  }

  function playTone(ctx, time, startFreq, endFreq, type, gainValue, duration) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 20), time + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + duration);
  }

  function playSwitch(switchType) {
    if (isMuted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    if (switchType === "clicky") {
      // High crisp click jacket snap + light bottom-out
      playTone(ctx, now, 2200 * jitter, 640, "square", 0.08, 0.025);
      playNoiseBurst(ctx, now, 3400 * jitter, 2.5, 0.18, 0.032);
      playTone(ctx, now + 0.012, 320 * jitter, 120, "triangle", 0.09, 0.045);
    } else if (switchType === "tactile") {
      // Rounded mid-range bump + warm thock
      playNoiseBurst(ctx, now, 1100 * jitter, 1.4, 0.16, 0.04);
      playTone(ctx, now, 240 * jitter, 85, "triangle", 0.16, 0.065);
    } else {
      // Smooth muted linear bottom-out
      playNoiseBurst(ctx, now, 650 * jitter, 0.9, 0.09, 0.035);
      playTone(ctx, now, 175 * jitter, 70, "sine", 0.14, 0.055);
    }
  }

  function updateMuteUI() {
    const btn = document.getElementById("mute-toggle");
    const icon = document.getElementById("mute-icon");
    const label = document.getElementById("mute-label");
    if (!btn || !icon || !label) return;

    btn.setAttribute("aria-pressed", String(isMuted));
    btn.setAttribute("aria-label", isMuted ? "Unmute keyboard sounds" : "Mute keyboard sounds");
    icon.textContent = isMuted ? "🔇" : "🔊";
    label.textContent = isMuted ? "Muted" : "Sound on";
  }

  function initMuteButton() {
    const btn = document.getElementById("mute-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      isMuted = !isMuted;
      if (!isMuted) {
        ensureContext();
        const activeSwitch = window.StudioState ? window.StudioState.get().switch_type : "clicky";
        playSwitch(activeSwitch);
      }
      updateMuteUI();
    });
    updateMuteUI();
  }

  // Unlock audio on the very first user gesture anywhere on the page.
  document.addEventListener("pointerdown", ensureContext, { once: true, passive: true });
  document.addEventListener("DOMContentLoaded", initMuteButton);

  window.StudioSound = {
    play: playSwitch,
    isMuted: function () {
      return isMuted;
    },
  };
})();
