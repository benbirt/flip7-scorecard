// The scorecard's sound effects, made with the synthesiser in synth.js.

import { audio, noise, tone } from "./synth.js";

export { unlock } from "./synth.js";

export function pop(at = 0) {
  const ac = audio();
  if (!ac) return;
  tone(ac, { at, duration: 0.12, from: 520, to: 90, gain: 0.7 });
  noise(ac, { at, duration: 0.08, freq: 1800, q: 0.8, gain: 0.6 });
}

export function fizz(at = 0, duration = 2.5) {
  const ac = audio();
  if (!ac) return;
  noise(ac, { at, duration, type: "highpass", freq: 5000, q: 0.5, gain: 0.12, attack: 0.05 });
}

export function boom(at = 0) {
  const ac = audio();
  if (!ac) return;
  noise(ac, { at, duration: 0.9, type: "lowpass", freq: 400, q: 0.7, gain: 0.6 });
  for (let i = 0; i < 6; i++) {
    noise(ac, {
      at: at + 0.25 + Math.random() * 0.5,
      duration: 0.04,
      freq: 3000 + Math.random() * 3000,
      q: 2,
      gain: 0.15,
    });
  }
}

export function fanfare(at = 0) {
  const ac = audio();
  if (!ac) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    tone(ac, {
      at: at + i * 0.13,
      duration: i === notes.length - 1 ? 0.8 : 0.2,
      from: f,
      to: f * 1.001,
      gain: 0.25,
      type: "triangle",
    });
  });
}

export function tick() {
  const ac = audio();
  if (!ac) return;
  tone(ac, { duration: 0.04, from: 1400, to: 900, gain: 0.08, type: "square" });
}
