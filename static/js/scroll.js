/* ==========================================================================
   scroll.js — Exploded view scroll choreography & active progress dots
   ========================================================================== */

(function () {
  "use strict";

  const LAYERS = [
    {
      index: "01",
      title: "PBT Keycaps",
      desc: "Sculpted tops that carry your custom colours and resist shine.",
    },
    {
      index: "02",
      title: "Mechanical Switches",
      desc: "The spring and stem engine that decides click, bump, or glide.",
    },
    {
      index: "03",
      title: "Switch Plate",
      desc: "Holds every switch square and shapes the acoustic bounce.",
    },
    {
      index: "04",
      title: "Acoustic Case",
      desc: "Weighted shell that gives the board its deep, satisfying voice.",
    },
  ];

  function populateExplodedDetails() {
    const miniKeys = document.querySelector(".ex-mini-keys");
    const switchGrid = document.querySelector(".ex-switch-grid");
    const plateHoles = document.querySelector(".ex-plate-holes");

    if (miniKeys) {
      miniKeys.innerHTML = "";
      for (let i = 0; i < 24; i += 1) {
        const cap = document.createElement("span");
        cap.className = "ex-mini-key";
        miniKeys.appendChild(cap);
      }
    }

    if (switchGrid) {
      switchGrid.innerHTML = "";
      for (let i = 0; i < 24; i += 1) {
        const sw = document.createElement("span");
        sw.className = "ex-switch-dot";
        switchGrid.appendChild(sw);
      }
    }

    if (plateHoles) {
      plateHoles.innerHTML = "";
      for (let i = 0; i < 24; i += 1) {
        const hole = document.createElement("span");
        hole.className = "ex-plate-hole";
        plateHoles.appendChild(hole);
      }
    }
  }

  function setActiveLayer(index) {
    document.querySelectorAll(".layer-label").forEach(function (el) {
      el.classList.toggle("is-active", Number(el.dataset.layer) === index);
    });

    const layer = LAYERS[index] || LAYERS[0];
    const mIdx = document.getElementById("mobile-layer-index");
    const mTitle = document.getElementById("mobile-layer-title");
    const mDesc = document.getElementById("mobile-layer-desc");
    if (mIdx) mIdx.textContent = layer.index;
    if (mTitle) mTitle.textContent = layer.title;
    if (mDesc) mDesc.textContent = layer.desc;
  }

  function initExplodedScroll() {
    const section = document.getElementById("exploded");
    const stack = document.getElementById("exploded-stack");
    const meterFill = document.getElementById("exploded-meter-fill");
    if (!section || !stack) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      stack.style.setProperty("--explode", "0.72");
      if (meterFill) meterFill.style.width = "100%";
      document.querySelectorAll(".layer-label").forEach(function (el) {
        el.classList.add("is-active");
      });
      return;
    }

    let ticking = false;

    function update() {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const rawProgress = -rect.top / scrollable;
      const progress = Math.max(0, Math.min(1, rawProgress));

      stack.style.setProperty("--explode", progress.toFixed(3));
      if (meterFill) {
        meterFill.style.width = Math.round(12 + progress * 88) + "%";
      }

      const activeIdx = Math.min(3, Math.floor(progress * 4));
      setActiveLayer(activeIdx);
    }

    function requestTick() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", requestTick, { passive: true });
    update();
  }

  function initProgressDots() {
    const dots = document.querySelectorAll(".progress-dots .dot");
    const sections = document.querySelectorAll("main > section[id]");
    if (!dots.length || !sections.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            dots.forEach(function (dot) {
              dot.classList.toggle("is-active", dot.dataset.section === id);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    populateExplodedDetails();
    initExplodedScroll();
    initProgressDots();
  });
})();
