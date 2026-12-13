// The winner's celebration overlay: shows the banner and runs one scene on
// the stage and the particle canvas until it is closed. It uses the page's
// #celebration, #fx, #stage, #banner-name, #banner-score and
// #close-celebration elements.

import { Particles } from "./particles.js";

let running = null;

// scene(ctx) sets up the stage and returns a function called every frame with
// the elapsed time and the time since the last frame, in seconds. ctx has
// fx (the particles), stage (the element), sound (whether to play any),
// reduced (the visitor prefers reduced motion) and amount (a factor for how
// many particles to add). drawers are passed to Particles.
//
// Returns a promise that resolves when the overlay is closed.
export function showCelebration(scene, { name, detail, withSound, drawers = {} }) {
  stop();
  const overlay = document.getElementById("celebration");
  const canvas = document.getElementById("fx");
  const stage = document.getElementById("stage");
  document.getElementById("banner-name").textContent = name;
  document.getElementById("banner-score").textContent = detail;
  overlay.hidden = false;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fx = new Particles(canvas, drawers);
  const ctx = { fx, stage, sound: withSound, reduced, amount: reduced ? 0.15 : 1 };
  const frame = scene(ctx);
  const onResize = () => fx.resize();
  window.addEventListener("resize", onResize);

  let last = performance.now();
  const start = last;
  let raf = 0;
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame((now - start) / 1000, dt);
    fx.step(dt);
    fx.draw();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return new Promise((resolve) => {
    const close = document.getElementById("close-celebration");
    const onKey = (e) => {
      if (e.key === "Escape") stop();
    };
    running = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKey);
      close.removeEventListener("click", stop);
      overlay.hidden = true;
      stage.innerHTML = "";
      fx.clear();
      running = null;
      resolve();
    };
    close.addEventListener("click", stop);
    document.addEventListener("keydown", onKey);
    close.focus();
  });
}

export function stop() {
  if (running) running();
}
