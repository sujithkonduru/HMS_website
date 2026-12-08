// src/phaser/FeatureScene.js
// Decorative Phaser scene for the Stackenzo feature showcase.
// Exported as a factory so Phaser can be lazy-loaded (dynamic import) by the React wrapper.

const TAU = Math.PI * 2;
const CYAN = 0x22d3ee;
const TEAL = 0x2dd4bf;
const BLUE = 0x3b82f6;
const ICE = 0xe0f2fe;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (u) => 1 - Math.pow(1 - u, 3);

const OPD_BLOCKS = [
  [0.04, 0.16, -1],
  [0.2, 0.12, 1],
  [0.36, 0.2, -1],
  [0.54, 0.14, 1],
  [0.7, 0.18, -1],
  [0.86, 0.1, 1],
];
const BED_COLORS = [CYAN, TEAL, ICE];
const FORECAST = [0.62, 0.55, 0.6, 0.5, 0.58, 0.46, 0.52, 0.42, 0.38, 0.44, 0.32, 0.36, 0.26];
const TARIFF_PERM = [2, 0, 3, 1];

export function createFeatureScene(Phaser) {
  return class FeatureScene extends Phaser.Scene {
    constructor() {
      super({ key: "FeatureScene" });
      this.ready = false;
      this.running = true;
      this.reduced = false;
      this.module = 0;
      this.mStart = 0;
      this.a = 1;
      this.focus = { x: 400, y: 300, w: 360, h: 260 };
      this.rings = [];
      this.parts = [];
      this.shapes = [];
    }

    /* ---------- public API (called from React) ---------- */
    configure({ reduced, index, focus }) {
      this.reduced = !!reduced;
      this.module = index || 0;
      if (focus) this.focus = focus;
    }

    setFocus(focus) {
      if (focus) this.focus = focus;
    }

    setRunning(on) {
      this.running = !!on;
    }

    setModule(i) {
      this.module = i;
      this.mStart = this.game ? this.game.loop.time : 0;
      if (this.ready && !this.reduced) this.rings.push({ r: 0 });
    }

    /* ---------- lifecycle ---------- */
    create() {
      this.g = this.add.graphics();
      this.seed();
      this.scale.on("resize", this.seed, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.seed, this);
        this.ready = false;
      });
      this.mStart = this.game.loop.time;
      this.ready = true;
    }

    seed() {
      const w = this.scale.width;
      const h = this.scale.height;
      const n = w < 700 ? 24 : 44;
      this.parts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * (10 + Math.random() * 26),
        vy: (Math.random() - 0.5) * (8 + Math.random() * 20),
        r: 1 + Math.random() * 1.8,
      }));
      this.shapes = Array.from({ length: w < 700 ? 4 : 7 }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 9,
        vy: (Math.random() - 0.5) * 9,
        r: 10 + Math.random() * 10,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 0.3,
        kind: i % 2,
      }));
    }

    update(time, delta) {
      if (!this.ready || !this.running) return;
      const dt = this.reduced ? 0 : Math.min(delta, 50) / 1000;
      const t = this.reduced ? 3000 : time;
      this.a = this.reduced ? 1 : clamp((time - this.mStart) / 700);
      this.g.clear();
      this.glow(t);
      this.waves(t);
      this.net(dt);
      this.floaters(dt);
      this.orbits(t);
      this.fx(t);
      this.drawRings(dt);
    }

    /* ---------- drawing helpers ---------- */
    dot(x, y, r, c = CYAN, a = 1) {
      const k = a * this.a;
      this.g.fillStyle(c, 0.12 * k).fillCircle(x, y, r * 3);
      this.g.fillStyle(c, 0.28 * k).fillCircle(x, y, r * 1.8);
      this.g.fillStyle(c, 0.95 * k).fillCircle(x, y, r);
    }

    ln(x1, y1, x2, y2, c = CYAN, a = 0.3, wd = 1) {
      this.g.lineStyle(wd, c, a * this.a).lineBetween(x1, y1, x2, y2);
    }

    doc(x, y, w, h, c = CYAN, a = 1, lines = 2) {
      const g = this.g;
      g.fillStyle(c, 0.1 * a * this.a).fillRoundedRect(x, y, w, h, 4);
      g.lineStyle(1, c, 0.5 * a * this.a).strokeRoundedRect(x, y, w, h, 4);
      for (let i = 0; i < lines; i++) {
        const ly = y + h * (0.3 + (0.4 * i) / Math.max(lines - 1, 1));
        this.ln(x + w * 0.15, ly, x + w * (i % 2 ? 0.6 : 0.85), ly, c, 0.35 * a);
      }
    }

    /* ---------- ambient background ---------- */
    glow(t) {
      const g = this.g;
      const w = this.scale.width;
      const h = this.scale.height;
      const f = this.focus;
      const blobs = [
        [f.x, f.y, Math.min(w, h) * 0.55, CYAN, 0.07],
        [w * (0.2 + 0.1 * Math.sin(t * 0.0003)), h * (0.3 + 0.1 * Math.cos(t * 0.00025)), h * 0.5, BLUE, 0.09],
        [w * (0.85 + 0.05 * Math.cos(t * 0.0002)), h * (0.8 + 0.08 * Math.sin(t * 0.00035)), h * 0.45, TEAL, 0.06],
      ];
      blobs.forEach(([x, y, r, c, a]) => {
        for (let k = 5; k >= 0; k--) {
          g.fillStyle(c, a / 3).fillCircle(x, y, (r * (k + 1)) / 6);
        }
      });
    }

    waves(t) {
      const g = this.g;
      const w = this.scale.width;
      const h = this.scale.height;
      for (let k = 0; k < 3; k++) {
        g.lineStyle(1, k % 2 ? TEAL : CYAN, 0.1);
        g.beginPath();
        for (let x = 0; x <= w; x += 18) {
          const y = h * (0.86 + k * 0.03) + Math.sin(x * 0.008 + t * 0.0008 * (k + 1)) * (8 + k * 4);
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokePath();
      }
    }

    net(dt) {
      const g = this.g;
      const w = this.scale.width;
      const h = this.scale.height;
      const R = w < 700 ? 90 : 120;
      const ps = this.parts;
      for (const p of ps) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < -10) p.x = w + 10;
        else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        else if (p.y > h + 10) p.y = -10;
      }
      for (let i = 0; i < ps.length; i++) {
        for (let j = i + 1; j < ps.length; j++) {
          const dx = ps[i].x - ps[j].x;
          const dy = ps[i].y - ps[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            g.lineStyle(1, CYAN, (1 - Math.sqrt(d2) / R) * 0.22);
            g.lineBetween(ps[i].x, ps[i].y, ps[j].x, ps[j].y);
          }
        }
      }
      for (const p of ps) g.fillStyle(ICE, 0.5).fillCircle(p.x, p.y, p.r);
    }

    floaters(dt) {
      const g = this.g;
      const w = this.scale.width;
      const h = this.scale.height;
      for (const s of this.shapes) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vr * dt;
        if (s.x < -30) s.x = w + 30;
        else if (s.x > w + 30) s.x = -30;
        if (s.y < -30) s.y = h + 30;
        else if (s.y > h + 30) s.y = -30;
        g.lineStyle(1, TEAL, 0.2);
        if (s.kind === 0) {
          g.beginPath();
          for (let k = 0; k <= 6; k++) {
            const px = s.x + Math.cos(s.rot + (k * TAU) / 6) * s.r;
            const py = s.y + Math.sin(s.rot + (k * TAU) / 6) * s.r;
            if (k === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.strokePath();
        } else {
          for (let q = 0; q < 2; q++) {
            const a = s.rot + (q * Math.PI) / 2;
            g.lineBetween(
              s.x - Math.cos(a) * s.r * 0.7,
              s.y - Math.sin(a) * s.r * 0.7,
              s.x + Math.cos(a) * s.r * 0.7,
              s.y + Math.sin(a) * s.r * 0.7
            );
          }
        }
      }
    }

    orbits(t) {
      const g = this.g;
      const f = this.focus;
      const r1 = Math.max(f.w, f.h) * 0.55;
      for (let k = 0; k < 2; k++) {
        const r = r1 * (1 + k * 0.18);
        const rot = t * 0.0003 * (k ? -1 : 1);
        g.lineStyle(1.5, CYAN, 0.28 - k * 0.1);
        for (let i = 0; i < 3; i++) {
          const s = rot + (i * TAU) / 3;
          g.beginPath();
          g.arc(f.x, f.y, r, s, s + (TAU / 3) * 0.7);
          g.strokePath();
        }
      }
      for (let i = 0; i < 6; i++) {
        const a = t * 0.0003 + (i * TAU) / 6;
        this.dot(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1, 2.5 + 1.2 * Math.sin(t * 0.003 + i), i % 2 ? TEAL : CYAN, 0.9);
      }
    }

    drawRings(dt) {
      if (!this.rings.length) return;
      const g = this.g;
      const f = this.focus;
      const max = Math.hypot(this.scale.width, this.scale.height) * 0.55;
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.r += dt * max * 0.9;
        const u = ring.r / max;
        if (u >= 1) {
          this.rings.splice(i, 1);
          continue;
        }
        g.lineStyle(2, CYAN, (1 - u) * 0.45).strokeCircle(f.x, f.y, ring.r);
        g.lineStyle(1, TEAL, (1 - u) * 0.25).strokeCircle(f.x, f.y, ring.r * 0.88);
      }
    }

    /* ---------- per-module effects ---------- */
    fx(t) {
      const f = this.focus;
      const W = f.w * 0.8;
      const H = f.h * 0.8;
      const b = { cx: f.x, cy: f.y, W, H, x0: f.x - W / 2, y0: f.y - H / 2 };
      const fn = this["fx" + this.module];
      if (typeof fn === "function") fn.call(this, t, b);
    }

    // 0 Patient management: connected patient data nodes
    fx0(t, b) {
      const n = 7;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = t * 0.0002 + (i * TAU) / n;
        pts.push([b.cx + Math.cos(a) * b.W * 0.38, b.cy + Math.sin(a) * b.H * 0.36]);
      }
      pts.forEach(([x, y], i) => {
        const [nx, ny] = pts[(i + 1) % n];
        this.ln(b.cx, b.cy, x, y, CYAN, 0.35);
        this.ln(x, y, nx, ny, TEAL, 0.2);
        const u = (t * 0.0004 + i * 0.14) % 1;
        this.dot(b.cx + (x - b.cx) * u, b.cy + (y - b.cy) * u, 2, ICE, 0.9);
        this.dot(x, y, 4 + 1.5 * Math.sin(t * 0.003 + i), CYAN);
      });
      this.dot(b.cx, b.cy, 8, TEAL);
    }

    // 1 OPD & appointments: scheduling timeline
    fx1(t, b) {
      const g = this.g;
      this.ln(b.x0, b.cy, b.x0 + b.W, b.cy, CYAN, 0.4);
      for (let i = 0; i <= 8; i++) {
        const x = b.x0 + (b.W * i) / 8;
        this.ln(x, b.cy - 5, x, b.cy + 5, CYAN, 0.3);
      }
      const play = (t * 0.00008) % 1;
      OPD_BLOCKS.forEach(([s, l, row]) => {
        const bw = l * b.W;
        const bh = b.H * 0.12;
        const bx = b.x0 + s * b.W;
        const by = row < 0 ? b.cy - bh - b.H * 0.08 : b.cy + b.H * 0.08;
        const lit = play > s;
        g.fillStyle(CYAN, (lit ? 0.3 : 0.1) * this.a).fillRoundedRect(bx, by, bw, bh, 4);
        g.lineStyle(1, CYAN, 0.4 * this.a).strokeRoundedRect(bx, by, bw, bh, 4);
      });
      const px = b.x0 + play * b.W;
      this.ln(px, b.y0, px, b.y0 + b.H, ICE, 0.6, 1.5);
      this.dot(px, b.cy, 3.5, ICE);
    }

    // 2 IPD: bed status indicators
    fx2(t, b) {
      const g = this.g;
      const cols = 4;
      const rows = 3;
      const cw = b.W / cols;
      const rh = b.H / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const st = (Math.floor(t / 2200 + i * 0.7) * 7 + i * 5) % 3;
          const col = BED_COLORS[st];
          const x = b.x0 + c * cw + cw * 0.1;
          const y = b.y0 + r * rh + rh * 0.15;
          const w = cw * 0.8;
          const h = rh * 0.7;
          const fill = st === 0 ? 0.2 + 0.1 * Math.sin(t * 0.003 + i) : 0.1;
          g.fillStyle(col, fill * this.a).fillRoundedRect(x, y, w, h, 5);
          g.lineStyle(1, col, 0.55 * this.a).strokeRoundedRect(x, y, w, h, 5);
          g.fillStyle(col, 0.5 * this.a).fillRoundedRect(x + w * 0.08, y + h * 0.2, w * 0.22, h * 0.3, 3);
          this.dot(x + w - 8, y + 8, 2, col);
        }
      }
    }

    // 3 Clinical & nursing: connected workflow nodes
    fx3(t, b) {
      const n = 5;
      const pts = [];
      for (let i = 0; i < n; i++) {
        pts.push([b.x0 + b.W * (0.06 + (0.88 * i) / (n - 1)), b.cy + (i % 2 ? 1 : -1) * b.H * 0.2]);
      }
      const active = Math.floor(t / 900) % n;
      for (let i = 0; i < n - 1; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[i + 1];
        this.ln(x1, y1, x2, y2, CYAN, 0.4, 1.5);
        const u = (t * 0.0006 + i * 0.2) % 1;
        this.dot(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, 2, ICE, 0.9);
      }
      pts.forEach(([x, y], i) => {
        this.dot(x, y, i === active ? 7 : 5, i === active ? TEAL : CYAN);
        if (i === active) this.g.lineStyle(1, TEAL, 0.3 * this.a).strokeCircle(x, y, 16);
      });
    }

    // 4 Laboratory: diagnostic scanning
    fx4(t, b) {
      const cols = 9;
      const rows = 6;
      const beam = b.x0 + ((t * 0.00018) % 1) * b.W;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = b.x0 + (b.W * (c + 0.5)) / cols;
          const y = b.y0 + (b.H * (r + 0.5)) / rows;
          const near = clamp(1 - Math.abs(x - beam) / (b.W * 0.12));
          this.dot(x, y, 1.6 + near * 2.2, near > 0.5 ? ICE : CYAN, 0.35 + near * 0.65);
        }
      }
      for (let k = 0; k < 10; k++) {
        this.g.fillStyle(CYAN, 0.12 * (1 - k / 10) * this.a).fillRect(beam - (k + 1) * 6, b.y0, 6, b.H);
      }
      this.ln(beam, b.y0 - 6, beam, b.y0 + b.H + 6, ICE, 0.8, 2);
    }

    // 5 Pharmacy: moving inventory particles
    fx5(t, b) {
      const g = this.g;
      for (let k = 0; k < 3; k++) {
        const y = b.cy + (k - 1) * b.H * 0.28;
        const dir = k % 2 ? -1 : 1;
        this.ln(b.x0, y, b.x0 + b.W, y, CYAN, 0.25);
        for (let i = 0; i < 7; i++) {
          const u = (((i / 7 + dir * t * 0.00004 * (k + 1)) % 1) + 1) % 1;
          const x = b.x0 + u * b.W;
          const col = (i + k) % 2 ? TEAL : CYAN;
          g.fillStyle(col, 0.85 * this.a).fillRoundedRect(x - 8, y - 11, 16, 8, 4);
        }
      }
    }

    // 6 AI inventory: forecasting graph
    fx6(t, b) {
      const g = this.g;
      const n = FORECAST.length;
      const hist = 8;
      const rc = (t * 0.0006) % (n + 3);
      const pt = (i) => [b.x0 + (b.W * i) / (n - 1), b.y0 + b.H * (FORECAST[i] + 0.15)];
      this.ln(b.x0, b.y0 + b.H, b.x0 + b.W, b.y0 + b.H, CYAN, 0.3);
      this.ln(b.x0, b.y0, b.x0, b.y0 + b.H, CYAN, 0.3);
      const sp = (i) => (i < hist - 1 ? 0 : (i - (hist - 1)) * b.H * 0.025);
      for (let i = 1; i < n && i <= rc; i++) {
        const [x1, y1] = pt(i - 1);
        const [x2, y2] = pt(i);
        if (i < hist) {
          this.ln(x1, y1, x2, y2, CYAN, 0.8, 2);
        } else {
          g.fillStyle(TEAL, 0.1 * this.a).fillPoints(
            [
              { x: x1, y: y1 - sp(i - 1) },
              { x: x2, y: y2 - sp(i) },
              { x: x2, y: y2 + sp(i) },
              { x: x1, y: y1 + sp(i - 1) },
            ],
            true
          );
          this.ln(x1, y1, x1 + (x2 - x1) * 0.55, y1 + (y2 - y1) * 0.55, TEAL, 0.85, 2);
        }
      }
      for (let i = 0; i < n && i <= rc; i++) {
        const [x, y] = pt(i);
        this.dot(x, y, 3, i < hist ? CYAN : TEAL);
      }
    }

    // 7 Insurance & tariff mapping: document matching
    fx7(t, b) {
      const rowsN = 4;
      const dw = b.W * 0.26;
      const dh = b.H * 0.16;
      const yc = (i) => b.y0 + (b.H * (i + 0.5)) / rowsN;
      const xr = b.x0 + b.W - dw;
      for (let i = 0; i < rowsN; i++) {
        this.doc(b.x0, yc(i) - dh / 2, dw, dh, CYAN, 1, 2);
        this.doc(xr, yc(i) - dh / 2, dw, dh, TEAL, 1, 2);
      }
      const cycle = (t / 1000) % 5;
      for (let i = 0; i < rowsN; i++) {
        const pr = clamp(cycle - i);
        if (pr <= 0) continue;
        const x1 = b.x0 + dw;
        const y1 = yc(i);
        const x2 = xr;
        const y2 = yc(TARIFF_PERM[i]);
        const ex = x1 + (x2 - x1) * pr;
        const ey = y1 + (y2 - y1) * pr;
        this.ln(x1, y1, ex, ey, CYAN, 0.6, 1.5);
        if (pr < 1) this.dot(ex, ey, 3, ICE);
        else this.dot(x2, y2, 3.5, TEAL);
      }
    }

    // 8 Claims management: document verification
    fx8(t, b) {
      const g = this.g;
      const dw = b.W * 0.4;
      const dh = b.H * 0.9;
      const x = b.cx - dw / 2;
      const y = b.cy - dh / 2;
      this.doc(x, y, dw, dh, CYAN, 1, 0);
      const cyc = (t / 3600) % 1;
      const sc = clamp(cyc / 0.7);
      const scanY = y + sc * dh;
      g.fillStyle(CYAN, 0.12 * this.a).fillRect(x, y, dw, sc * dh);
      for (let i = 0; i < 6; i++) {
        const ly = y + dh * (0.14 + 0.12 * i);
        const done = scanY > ly;
        this.ln(x + dw * 0.15, ly, x + dw * 0.85, ly, done ? TEAL : CYAN, done ? 0.8 : 0.3, 2);
      }
      this.ln(x - 10, scanY, x + dw + 10, scanY, ICE, 0.9, 2);
      if (cyc > 0.7) {
        const u = ease(clamp((cyc - 0.7) / 0.2));
        const r = b.H * 0.16 * u;
        const sx = x + dw;
        const sy = y + dh;
        g.fillStyle(0x0b2a3d, 0.9 * this.a).fillCircle(sx, sy, r);
        g.lineStyle(2, TEAL, this.a).strokeCircle(sx, sy, r);
        this.ln(sx - r * 0.4, sy, sx - r * 0.1, sy + r * 0.3, TEAL, 1, 2.5);
        this.ln(sx - r * 0.1, sy + r * 0.3, sx + r * 0.45, sy - r * 0.3, TEAL, 1, 2.5);
      }
    }

    // 9 Billing & finance: financial data flow
    fx9(t, b) {
      const mx = b.cx + b.W * 0.08;
      const sinkX = b.x0 + b.W;
      const bez = (p0, c, p1, u) => {
        const v = 1 - u;
        return [v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0], v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1]];
      };
      for (let k = 0; k < 3; k++) {
        const p0 = [b.x0, b.cy + (k - 1) * b.H * 0.3];
        const c = [b.cx - b.W * 0.2, p0[1]];
        const p1 = [mx, b.cy];
        let prev = p0;
        for (let s = 1; s <= 16; s++) {
          const q = bez(p0, c, p1, s / 16);
          this.ln(prev[0], prev[1], q[0], q[1], CYAN, 0.3);
          prev = q;
        }
        this.dot(p0[0], p0[1], 4, CYAN);
        for (let j = 0; j < 3; j++) {
          const q = bez(p0, c, p1, (t * 0.0005 + k * 0.3 + j * 0.33) % 1);
          this.dot(q[0], q[1], 2.5, TEAL, 0.9);
        }
      }
      this.ln(mx, b.cy, sinkX, b.cy, CYAN, 0.4, 2);
      for (let j = 0; j < 4; j++) {
        const u = (t * 0.0007 + j * 0.25) % 1;
        this.dot(mx + (sinkX - mx) * u, b.cy, 2.5, ICE, 0.9);
      }
      this.dot(mx, b.cy, 7, TEAL);
      this.dot(sinkX, b.cy, 6, CYAN);
      this.g.lineStyle(1, CYAN, 0.3 * this.a).strokeCircle(sinkX, b.cy, 14 + 3 * Math.sin(t * 0.004));
    }

    // 10 HR & administration: organisational network
    fx10(t, b) {
      const root = [b.cx, b.y0 + b.H * 0.1];
      const mids = [-1, 0, 1].map((m) => [b.cx + m * b.W * 0.32, b.cy]);
      const leaves = [];
      mids.forEach((m) => {
        leaves.push([m[0] - b.W * 0.1, b.y0 + b.H * 0.9], [m[0] + b.W * 0.1, b.y0 + b.H * 0.9]);
      });
      const edges = [];
      mids.forEach((m, i) => {
        edges.push([root, m], [m, leaves[2 * i]], [m, leaves[2 * i + 1]]);
      });
      edges.forEach(([p, q], i) => {
        this.ln(p[0], p[1], q[0], q[1], CYAN, 0.35);
        const u = (t * 0.0005 + i * 0.17) % 1;
        this.dot(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 2, ICE, 0.9);
      });
      const pulse = Math.sin(t * 0.003);
      this.dot(root[0], root[1], 6 + pulse, TEAL);
      mids.forEach((m, i) => this.dot(m[0], m[1], 4.5 + Math.sin(t * 0.003 + i), CYAN));
      leaves.forEach((l, i) => this.dot(l[0], l[1], 3.5 + 0.6 * Math.sin(t * 0.004 + i), i % 2 ? TEAL : CYAN));
    }

    // 11 Reports & analytics: charts and graphs
    fx11(t, b) {
      const g = this.g;
      const n = 6;
      const bw = b.W / (n * 1.6);
      const base = b.y0 + b.H;
      this.ln(b.x0, base, b.x0 + b.W, base, CYAN, 0.35);
      const tops = [];
      for (let i = 0; i < n; i++) {
        const hgt = b.H * (0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.0012 + i * 0.9)));
        const cx = b.x0 + (b.W * (i + 0.5)) / n;
        g.fillStyle(CYAN, 0.28 * this.a).fillRoundedRect(cx - bw / 2, base - hgt, bw, hgt, 3);
        g.lineStyle(1, CYAN, 0.55 * this.a).strokeRoundedRect(cx - bw / 2, base - hgt, bw, hgt, 3);
        tops.push([cx, base - b.H * (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.0009 + i * 0.9 + 1.5)))]);
      }
      for (let i = 1; i < n; i++) this.ln(tops[i - 1][0], tops[i - 1][1], tops[i][0], tops[i][1], ICE, 0.8, 1.5);
      tops.forEach(([x, y]) => this.dot(x, y, 3, TEAL));
    }

    // 12 24/7 support: communication signals and pulse rings
    fx12(t, b) {
      const g = this.g;
      const m = Math.min(b.W, b.H);
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.00035 + k / 3) % 1;
        g.lineStyle(1.5, CYAN, (1 - u) * 0.55 * this.a).strokeCircle(b.cx, b.cy, u * m * 0.75);
      }
      for (let k = 0; k < 3; k++) {
        const r = 22 + k * 12;
        const al = (0.7 - k * 0.2) * (0.6 + 0.4 * Math.sin(t * 0.004 - k)) * this.a;
        g.lineStyle(2, ICE, al);
        g.beginPath();
        g.arc(b.cx, b.cy, r, -0.6, 0.6);
        g.strokePath();
        g.beginPath();
        g.arc(b.cx, b.cy, r, Math.PI - 0.6, Math.PI + 0.6);
        g.strokePath();
      }
      g.lineStyle(1, TEAL, 0.5 * this.a).strokeCircle(b.cx, b.cy, 14 + 3 * Math.sin(t * 0.005));
      this.dot(b.cx, b.cy, 8, TEAL);
      for (let i = 0; i < 4; i++) {
        const a = t * 0.0004 + (i * TAU) / 4;
        this.dot(b.cx + Math.cos(a) * b.W * 0.3, b.cy + Math.sin(a) * b.H * 0.3, 2.5, CYAN, 0.9);
      }
    }
  };
}