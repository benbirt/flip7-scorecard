// A particle system drawn on a canvas: points with velocity, gravity and drag
// that live for a set time. It knows how to draw dots, sparks and stars; a
// page passes drawers for any other kind.

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

// How many particles to add this frame for an average of n: a fraction is the
// chance of one more.
export const count = (n) => Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);

export class Particles {
  // drawers: { kind: (g, p) => void } for kinds other than "dot", "spark" and
  // "star", called with the 2D context and the particle.
  constructor(canvas, drawers = {}) {
    this.canvas = canvas;
    this.g = canvas.getContext("2d");
    this.drawers = drawers;
    this.list = [];
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clear() {
    this.g.clearRect(0, 0, this.w, this.h);
  }

  // p: x, y, vx, vy (px/s), life (s); optional kind, color, size, gravity
  // (px/s²), drag (per second), rot, vr, wobble, fadeIn (s).
  add(p) {
    if (this.list.length > 2500) return;
    this.list.push({
      kind: "dot",
      size: 3,
      gravity: 300,
      drag: 0.5,
      rot: 0,
      vr: 0,
      wobble: 0,
      fadeIn: 0,
      color: "#fff",
      age: 0,
      ...p,
    });
  }

  step(dt) {
    const next = [];
    for (const p of this.list) {
      p.age += dt;
      if (p.age >= p.life) continue;
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k + p.gravity * dt;
      p.x += p.vx * dt + Math.sin((p.age + p.size) * 6) * p.wobble * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y > this.h + 40 || p.y < -400 || p.x < -100 || p.x > this.w + 100) continue;
      next.push(p);
    }
    this.list = next;
  }

  draw() {
    const g = this.g;
    this.clear();
    for (const p of this.list) {
      const fadeOut = (p.life - p.age) / Math.min(0.6, p.life);
      g.globalAlpha = Math.min(1, fadeOut, p.fadeIn > 0 ? p.age / p.fadeIn : 1);
      switch (p.kind) {
        case "spark": {
          g.strokeStyle = p.color;
          g.lineWidth = p.size;
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
          g.lineTo(p.x, p.y);
          g.stroke();
          break;
        }
        case "star": {
          const s = p.size * (0.6 + 0.4 * Math.sin(p.age * 14));
          g.fillStyle = p.color;
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? s * 2 : s * 0.45;
            const a = (i * Math.PI) / 4 + p.rot;
            g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
          }
          g.closePath();
          g.fill();
          break;
        }
        case "dot": {
          g.fillStyle = p.color;
          g.beginPath();
          g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          g.fill();
          break;
        }
        default:
          this.drawers[p.kind](g, p);
      }
    }
    g.globalAlpha = 1;
  }
}
