// Die App, nachgebaut fürs Web. Zeiten, Kurven, Koordinaten und Formeln sind aus dem Kotlin-Code übernommen
// (Motif.kt, AutopilotScreen.kt, JourneyRail.kt, StartChat.kt, SightingsScreen.kt). 1 Einheit = 1 dp.
"use strict";
window.App = (() => {
  const W = 411.43, H = 891.43, NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2;
  const T = JSON.parse(document.getElementById("app-text").textContent), IMG = T._img;
  const say = (key, ...args) => { let i = 0; return (T[key] ?? key).replace(/%(?:(\d+)\$)?(?:\.(\d))?([sdf])|%%/g, (m, n, digits, kind) => { if (m === "%%") return "%"; const v = args[(n ?? ++i) - 1]; return kind === "f" ? num(v, digits) : v; }); };
  const num = (v, digits = 0) => Number(v).toLocaleString(document.documentElement.lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

  /* ---- Kurven ---- */
  const bez = (x1, y1, x2, y2) => (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let a = 0, b = 1, t = x;
    const f = (p1, p2, u) => 3 * (1 - u) ** 2 * u * p1 + 3 * (1 - u) * u * u * p2 + u ** 3;
    for (let i = 0; i < 22; i++) { t = (a + b) / 2; if (f(x1, x2, t) < x) a = t; else b = t; }
    return f(y1, y2, t);
  };
  const lin = (t) => t, nav = bez(.2, 0, 0, 1), morph = bez(.5, 0, .15, 1), letter = bez(.33, 0, .15, 1), soft = bez(.4, 0, .2, 1), leave = bez(.4, 0, 1, 1);
  // Feder wie in Compose: Dämpfung und Steifigkeit; liefert [Dauer in ms, Kurve].
  const spring = (z, k) => {
    const w = Math.sqrt(k), sec = z < 1 ? 7 / (z * w) : 9 / w;
    return [sec * 1000, (p) => { const t = p * sec; if (p >= 1) return 1; if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t); const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t)); }];
  };

  /* ---- Uhr: jede Szene hat ihre eigene. Sie steht, solange man die Szene nicht sieht. ---- */
  class Clock {
    constructor() { this.t = 0; this.jobs = new Set(); }
    tick(dt) { this.t += dt; for (const j of [...this.jobs]) if (this.jobs.has(j)) j(this.t); }
    wait(ms) { const end = this.t + ms; return new Promise((ok) => { const j = (t) => { if (t >= end) { this.jobs.delete(j); ok(); } }; this.jobs.add(j); }); }
    run(ms, fn, ease = lin, delay = 0) { const from = this.t + delay; fn(ease(0)); return new Promise((ok) => { const j = (t) => { const p = clamp((t - from) / ms); fn(p >= 1 ? 1 : ease(p)); if (p >= 1) { this.jobs.delete(j); ok(); } }; this.jobs.add(j); }); }
    each(fn) { this.jobs.add(fn); return () => this.jobs.delete(fn); }
  }
  // Ein Wert, der weich zu seinem Ziel läuft.
  class Val {
    constructor(clock, v) { this.c = clock; this.v = v; this.goal = v; }
    to(goal, ms = 700, ease = nav, delay = 0) { if (goal === this.goal && this.job) return this.job; this.goal = goal; const from = this.v; const id = this.id = {}; return this.job = this.c.run(ms, (p) => { if (this.id === id) this.v = mix(from, goal, p); }, ease, delay); }
    spring(goal, z, k) { const [ms, f] = spring(z, k); return this.to(goal, ms, f); }
    snap(v) { this.id = null; this.v = this.goal = v; }
  }

  /* ---- Farben ---- */
  let C = {};
  const readColors = () => { const s = getComputedStyle(document.documentElement); for (const k of ["canvas", "surface", "high", "highest", "line", "ink", "muted", "accent", "on-accent", "accent-soft", "on-accent-soft", "highlight", "error", "l3", "l4"]) C[k] = s.getPropertyValue("--" + k).trim(); C.motif = document.documentElement.dataset.motif || "GLOW"; C.dark = lum(C.canvas) < .5; };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const a = (h, al) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${clamp(al)})`; };
  const blend = (x, y, t) => { const p = rgb(x), q = rgb(y); return "#" + p.map((v, i) => Math.round(mix(v, q[i], t)).toString(16).padStart(2, "0")).join(""); };
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const readable = (h) => 1.05 / (lum(h) + .05) >= (lum(h) + .05) / .05 ? "#ffffff" : "#000000";
  const far = (x, y) => rgb(x).reduce((s, v, i) => s + Math.abs(v - rgb(y)[i]), 0);
  const KIND = { suburban: "#4fb477", subway: "#5c8fe6", tram: "#e5574f", bus: "#b07cd8", regional: "#e8a33d" };
  const planColors = () => [C.accent, C.highlight, C.l3, C.l4];
  // Durchgehende Linien: bei Pride und Trans in der Reihenfolge der Flagge (Palette.rail).
  const railColors = () => C.motif === "PRIDE" ? PRIDE : C.motif === "TRANS" ? TRANS.slice(0, 4) : planColors();

  /* ---- Bausteine im DOM ---- */
  const h = (cls, ...kids) => { const [tag, ...names] = cls.split("."); const e = document.createElement(tag || "div"); if (names.length) e.className = names.join(" ").trim(); for (const k of kids.flat()) if (k != null) e.append(k); return e; };
  const st = (e, o) => { for (const k in o) k.startsWith("--") ? e.style.setProperty(k, o[k]) : (e.style[k] = o[k]); return e; };
  const ic = (name, size, color) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "ic"); const u = document.createElementNS(NS, "use"); u.setAttribute("href", `${T._icons}#${name}`); s.append(u); if (size) st(s, { width: size + "px", height: size + "px" }); if (color) s.style.color = color; return s; };
  const pic = (name, cls = "ava") => { const i = h("img." + cls); i.src = `${IMG}/${name}.webp`; i.alt = ""; return i; };
  const LOOK = { ice: ["#ffffff", "#282d37", "ice"], re: ["#646973", "#ffffff", ""], s: ["#408335", "#ffffff", "pill"], bus: ["#814997", "#ffffff", "pill"], u: ["#1455c0", "#ffffff", ""], tram: ["#c50014", "#ffffff", "rnd"], ferry: ["#009dd1", "#000000", "pill"] };
  const VEH = { ice: "Train", re: "DirectionsRailway", s: "DirectionsTransit", bus: "DirectionsBus", u: "Subway", tram: "Tram", ferry: "DirectionsBoat" };
  const sign = (line, kind, color) => { const [bg, ink, shape] = LOOK[kind]; return st(h(`span.sign.ll.${shape}`, line), { "--c": color ?? bg, "--t": color ? readable(color) : ink }); };
  const gap = (n) => st(h("span"), { width: n + "px", flex: "none", display: "block" });
  const dead = (e) => { e.remove(); };

  /* ---- Zeichenflächen ---- */
  let DPR = Math.min(devicePixelRatio || 1, 2);
  function canvas(ph, w, hgt, draw, parent, always = true) {
    const cv = document.createElement("canvas"), g = cv.getContext("2d"); let k = 0, dw = 0, dh = 0;
    const o = { cv, w, h: hgt, draw, live: true, paint(t) {
      if (!o.live || !cv.isConnected) return;
      const nk = Math.max(1, ph.k * DPR);
      if (nk !== k || o.w !== dw || o.h !== dh) { k = nk; dw = o.w; dh = o.h; cv.width = Math.ceil(dw * k); cv.height = Math.ceil(dh * k); st(cv, { width: dw + "px", height: dh + "px" }); }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, dw + 2, dh + 2); g.lineCap = "butt"; g.lineJoin = "round"; o.draw(g, t / 1000, dw, dh);
    } };
    parent?.append(cv);
    if (always) ph.clock.each((t) => o.paint(t));
    return o;
  }
  const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
  const ring = (g, x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.stroke(); };
  const seg = (g, x1, y1, x2, y2, w, c, cap = "butt") => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };

  /** Linienzug mit runden Ecken als dichte Punktfolge samt Weg: ersetzt Path und PathMeasure. */
  class Way {
    constructor(pts, r) {
      const out = [pts[0]], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) || 1e-6;
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i], u = pts[i - 1], v = pts[i + 1], ra = Math.min(r, d(u, p) / 2), rb = Math.min(r, d(v, p) / 2);
        const p1 = [p[0] + (u[0] - p[0]) / d(u, p) * ra, p[1] + (u[1] - p[1]) / d(u, p) * ra], p2 = [p[0] + (v[0] - p[0]) / d(v, p) * rb, p[1] + (v[1] - p[1]) / d(v, p) * rb];
        for (let k = 0; k <= 10; k++) { const t = k / 10, s = 1 - t; out.push([s * s * p1[0] + 2 * s * t * p[0] + t * t * p2[0], s * s * p1[1] + 2 * s * t * p[1] + t * t * p2[1]]); }
      }
      if (pts.length > 1) out.push(pts.at(-1));
      this.p = out; this.c = [0]; for (let i = 1; i < out.length; i++) this.c.push(this.c[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
      this.len = this.c.at(-1);
    }
    idx(s) { let lo = 0, hi = this.c.length - 1; while (lo < hi - 1) { const m = (lo + hi) >> 1; if (this.c[m] <= s) lo = m; else hi = m; } return lo; }
    at(s) { s = clamp(s, 0, this.len); const i = this.idx(s), j = Math.min(i + 1, this.p.length - 1), l = this.c[j] - this.c[i] || 1, t = (s - this.c[i]) / l; return [mix(this.p[i][0], this.p[j][0], t), mix(this.p[i][1], this.p[j][1], t)]; }
    dir(s) { const i = this.idx(clamp(s, 0, this.len)), j = Math.min(i + 1, this.p.length - 1), dx = this.p[j][0] - this.p[i][0], dy = this.p[j][1] - this.p[i][1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
    near(x, y) { let b = 0, bd = Infinity; this.p.forEach((q, i) => { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < bd) { bd = d; b = i; } }); return this.c[b]; }
    stroke(g, from, to, w, c, cap = "butt") {
      from = clamp(from, 0, this.len); to = clamp(to, 0, this.len); if (to - from <= 0) return;
      g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap; g.lineJoin = "round"; g.beginPath(); g.moveTo(...this.at(from));
      for (let i = this.idx(from) + 1; i < this.p.length && this.c[i] < to; i++) g.lineTo(...this.p[i]);
      g.lineTo(...this.at(to)); g.stroke();
    }
  }
  const light = (g, p, s, al = 1) => { disc(g, ...p, s * 1.7, `rgba(255,255,255,${.28 * al})`); disc(g, ...p, s * .7, `rgba(255,255,255,${al})`); };

  /* ---- Hintergrund und Motive (Motif.kt) ---- */
  const PRIDE = ["#e5404b", "#ff9636", "#ffd93d", "#35b565", "#3e7beb", "#9a55d6"], TRANS = ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"];
  const PETALS = [[.72, .07, 20], [.86, .16, 75], [.95, .05, 130], [.62, .2, 160], [.8, .32, 40], [.93, .44, 100], [.5, .09, 60], [.7, .5, 15], [.3, .05, 140]];
  function motif(g, w) {
    if (C.motif === "PRIDE" || C.motif === "TRANS") {
      const lane = w * .022;
      (C.motif === "TRANS" ? TRANS : PRIDE).forEach((c, i) => { const d = i * lane * 1.5, x = w * .62 + d, y = w * .46 - d, r = w * .2 - d * .6; g.strokeStyle = a(c, .34); g.lineWidth = lane; g.lineCap = "round"; g.beginPath(); g.moveTo(x, -lane); g.lineTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.lineTo(w + lane, y); g.stroke(); });
    } else if (C.motif === "GAUGE") {
      const cx = w * .84, cy = w * .2, r = w * .34, on = (k) => { const q = (135 + k * 270 / 40) * Math.PI / 180; return [Math.cos(q), Math.sin(q)]; };
      for (let k = 0; k <= 40; k++) { const big = k % 5 === 0, [x, y] = on(k), i = r * (big ? .86 : .92); seg(g, cx + x * i, cy + y * i, cx + x * r, cy + y * r, w * (big ? .008 : .005), k <= 26 ? a(C.accent, big ? .34 : .2) : a(C.muted, .14), "round"); }
      const [x, y] = on(26); seg(g, cx, cy, cx + x * r * .78, cy + y * r * .78, w * .009, a(C.highlight, .3), "round");
    } else if (C.motif === "WINDOWS") {
      const hh = w * .085, top = w * .2;
      for (let k = 0; k < 8; k++) { const lit = ![2, 5, 6].includes(k); g.fillStyle = a(lit ? C.accent : C.highlight, lit ? .16 : .06); g.beginPath(); g.roundRect(w * (.03 + k * .125), top, w * .09, hh, w * .018); g.fill(); }
      seg(g, 0, top + hh * 1.6, w, top + hh * 1.6, w * .005, a(C.highlight, .12));
    } else if (C.motif === "COACH") {
      const y = w * .255; g.fillStyle = a(C.accent, .1); g.fillRect(0, 0, w, y); seg(g, 0, y, w, y, w * .006, a(C.highlight, .5)); seg(g, 0, y + w * .016, w, y + w * .016, w * .0025, a(C.highlight, .3));
    } else if (C.motif === "PETALS") for (const [x, y, t] of PETALS) { g.save(); g.translate(w * x, w * y); g.rotate(t * Math.PI / 180); g.fillStyle = a(C.accent, .15); g.beginPath(); g.ellipse(0, 0, w * .026, w * .014, 0, 0, TAU); g.fill(); g.restore(); }
  }
  const glow = (g, x, y, r, c, al) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a(c, al)); q.addColorStop(1, a(c, 0)); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  function backdrop(g) {
    g.fillStyle = C.canvas; g.fillRect(0, 0, W, H); if (C.motif === "PLAIN") return;
    glow(g, W * .15, 0, W * 1.1, C.accent, C.dark ? .1 : .08); glow(g, W, H * .35, W * .9, C.highlight, .04); motif(g, W);
  }

  /* ---- Der stilisierte Netzplan (StylizedPlan) ---- */
  const LINES = [[[.02, .64], [.26, .64], [.4, .5], [.98, .5]], [[.64, .02], [.64, .24], [.5, .38], [.5, .98]], [[.06, .06], [.5, .5], [.68, .68], [.68, .98]], [[.02, .84], [.74, .84], [.98, .6]]];
  const XS = [[.5, .5], [.5, .84], [.68, .84]], WAYS = LINES.map((l) => new Way(l, .07)), HUB = WAYS[0].near(.5, .5) / WAYS[0].len;
  class Plan {
    constructor(clock, { exit = null, built = false } = {}) {
      this.c = clock; this.exit = exit; this.reveal = LINES.map(() => new Val(clock, built ? 1 : 0));
      this.em = LINES.map((_, i) => new Val(clock, exit ? (i === 1 ? 1 : .4) : .55)); this.cars = new Val(clock, 1); this.you = new Val(clock, 0);
      if (!built) this.reveal.forEach((r, i) => r.to(1, 1300, nav, i * 160));
    }
    // Hebt Linien hervor; Werte je Linie wie in der App.
    look(values, { cars = 0, you = 0 } = {}) { values.forEach((v, i) => this.em[i].to(v)); this.cars.to(cars, 800, soft); this.you.to(you, 800, soft); }
    idle() { this.look(LINES.map(() => .55), { cars: 1 }); }
    chat(step) { const order = [1, 2, 3, 0]; this.look(LINES.map((_, i) => { const at = order.indexOf(i); return step === 3 || at < step || i === 1 ? 1 : at === step ? .6 : .16; }), { cars: 1 }); }
    draw(g, t, side, fade = true, fadeBottom = true) {
      const P = planColors(), pal = this.exit ? [[P[0], P[1]].sort((x, y) => far(y, this.exit()) - far(x, this.exit()))[0], this.exit(), P[2], P[3]] : P;
      g.save(); g.scale(side, side); const s = .032;
      WAYS.forEach((m, i) => {
        const rv = this.reveal[i].v, c = a(pal[i], .18 + .82 * this.em[i].v); if (rv <= 0) return;
        m.stroke(g, 0, m.len * rv, s * 1.7, C.canvas, "round"); m.stroke(g, 0, m.len * rv, s, c, "round");
        for (let k = 1; k < 6; k++) { const d = m.len * k / 6; if (d > m.len * rv) continue; const p = m.at(d); if (XS.some((x) => Math.hypot(x[0] - p[0], x[1] - p[1]) < s * 3)) continue; const [dx, dy] = m.dir(d); seg(g, p[0], p[1], p[0] - dy * s * 1.15, p[1] + dx * s * 1.15, s * .55, c, "round"); }
        if (this.cars.v > 0 && rv >= 1) for (let v = 0; v < 2; v++) { const q = (t * (.045 + i * .011) + v * .5 + i * .21) % 1, f = Math.max(0, Math.sin(q * Math.PI)) * this.cars.v, p = m.at(m.len * q); disc(g, ...p, s * 1.1, `rgba(255,255,255,${.25 * f})`); disc(g, ...p, s * .38, `rgba(255,255,255,${.95 * f})`); }
      });
      const b = clamp((Math.min(...this.reveal.map((r) => r.v)) - .6) / .4);
      if (b > 0) for (const p of XS) { const k = .6 + .4 * b; disc(g, ...p, s * 1.15 * k, a(C.canvas, b)); disc(g, ...p, s * .95 * k, `rgba(255,255,255,${b})`); ring(g, ...p, s * .95 * k, s * .32, a(C.ink, .85 * b)); }
      if (this.you.v > 0) { const m = WAYS[0], p = m.at(m.len * HUB), q = (t % 1.8) / 1.8; disc(g, ...p, s * (1.2 + 2.6 * q), a(P[0], .45 * (1 - q) * this.you.v)); disc(g, ...p, s * .95, a(P[0], this.you.v)); disc(g, ...p, s * .45, `rgba(255,255,255,${this.you.v})`); }
      if (fade) edges(g, 1, fadeBottom);
      g.restore();
    }
  }
  function edges(g, side, bottom = true) {
    g.globalCompositeOperation = "destination-in";
    for (const v of [0, 1]) { const q = v ? g.createLinearGradient(0, 0, 0, side) : g.createLinearGradient(0, 0, side, 0); q.addColorStop(0, "transparent"); q.addColorStop(.12, "#000"); q.addColorStop(.88, "#000"); q.addColorStop(1, v && !bottom ? "#000" : "transparent"); g.fillStyle = q; g.fillRect(0, 0, side, side); }
    g.globalCompositeOperation = "source-over";
  }

  /* ---- Klapptafel (PullTitle, FlapText) ---- */
  const UP = "ABDEFGHKLMNPRSTUWZ", LOW = "abcdefghiklmnoprstuz", NARROW = "iljtfr", DIG = "0123456789";
  const pool = (c) => /\d/.test(c) ? DIG : NARROW.includes(c) ? NARROW : /\p{Lu}/u.test(c) ? UP : /\p{L}/u.test(c) ? LOW : null;
  const odd = (slot, cell, p) => { const x = ((cell * 7919 + slot * 104729) ^ (cell * cell * 31)) | 0; return p[((x % p.length) + p.length) % p.length]; };
  const fallen = (t) => clamp((t - .25) / .5);
  const charAlpha = (p, from, i, n, leaving) => { const at = from + .35 * i / Math.max(1, n); return leaving ? 1 - clamp((1 - p - at) / .3) : clamp((p - at) / .3); };
  class Flap {
    constructor(clock, text, cls = "", { from = 0, turn = 620, board = false, shown = true, direct = false } = {}) {
      this.c = clock; this.el = h("span.fl." + cls.replaceAll(" ", ".")); this.from = from; this.ms = turn; this.board = board; this.direct = direct; this.cells = []; this.p = shown ? 1 : 0; this.fill(text); this.page(this.p);
    }
    cell(c) { const e = h("span"), t = h("span"); t.textContent = c; e.append(t); return { e, t, c, stands: c }; }
    fill(text) { this.text = text; this.cells = [...text].map((c) => this.cell(c)); this.el.replaceChildren(...this.cells.map((x) => x.e)); }
    rest(x, al = 1) { if (x.over) { x.over.remove(); x.over = null; } x.t.style.opacity = al; }
    // Eine Stelle bei Blatt o; box ist die Deckkraft des Kästchens.
    flip(x, o, box, glyph) {
      if (!x.over) { x.over = h("span"); st(x.over, { position: "absolute", inset: "0" }); x.half = [0, 1, 2, 3].map(() => { const b = h("b"), u = h("u"), s = h("s", u, b), e = h("span.half", s); x.over.append(e); return { e, s, u, b }; }); x.axis = h("span.axis"); x.over.append(x.axis); x.e.append(x.over); x.h = x.e.offsetHeight; }
      x.t.style.opacity = 0;
      const cell = Math.floor(o), f = (o - cell) ** 2, mid = x.h / 2, up = clamp(1 - f * 2), down = clamp(f * 2 - 1), old = glyph(cell), neu = glyph(cell + 1);
      const put = (q, ch, turn, from, to) => { const hide = to - from < .5; q.e.style.display = hide ? "none" : ""; if (hide) return; q.e.style.clipPath = `inset(${from}px -15% ${x.h - to}px -15%)`; q.s.style.transform = `scaleY(${turn})`; q.u.style.opacity = box; q.b.textContent = ch ?? ""; q.b.style.opacity = .45 + .55 * turn; };
      put(x.half[0], neu, 1, 0, mid - mid * up); put(x.half[1], up > 0 ? old : null, up, mid - mid * up, up > 0 ? mid : 0);
      put(x.half[2], neu, down, mid, down > 0 ? mid + mid * down : 0); put(x.half[3], old, 1, mid + mid * down, x.h); x.axis.style.opacity = box * .9;
    }
    // Ganze Tafel bei Fortschritt p: von leer über fremde Blätter zum Zeichen.
    page(p, leaving = false) {
      this.p = p; const n = this.cells.length;
      this.cells.forEach((x, i) => {
        const s = charAlpha(p, this.from, i, n, leaving), q = pool(x.c);
        if (!q) return this.rest(x, s); if (s >= 1) return this.rest(x); if (s <= 0) return this.rest(x, 0);
        const o = (this.board ? fallen(s) : Math.min(1, s / .75)) * 4;
        this.flip(x, o, Math.min(1, s * 4, (1 - s) * 4), (k) => k <= 0 ? null : k >= 4 ? x.c : odd(i, k, q));
      });
    }
    show(delay = 0) { return this.c.run(1500, (p) => this.page(p), lin, delay); }
    // Neuer Wert: Nur die Stellen klappen, die sich ändern, gezählt von rechts.
    set(text) {
      if (text === this.text) return; this.text = text; const chars = [...text];
      while (this.cells.length > chars.length) dead(this.cells.shift().e);
      while (this.cells.length < chars.length) { const x = this.cell(" "); this.cells.unshift(x); this.el.prepend(x.e); }
      if (this.p < 1) { this.cells.forEach((x, i) => { x.c = x.stands = chars[i]; x.t.textContent = chars[i]; }); return; }
      this.cells.forEach((x, i) => {
        const c = chars[i]; if (c === x.c) return; const was = x.c, q = pool(c); x.c = c; x.t.textContent = c; if (!q) return this.rest(x);
        const id = x.id = {};
        this.c.run(this.ms, (t) => { if (x.id !== id) return; if (t >= 1) return this.rest(x); this.flip(x, (this.board ? fallen(t) : t) * (this.direct ? 1 : 3), this.board ? Math.min(1, t * 4, (1 - t) * 4) : Math.min(1, t * 5, (1 - t) * 5), (k) => k <= 0 ? was : k >= 3 || this.direct ? c : odd(i, k, q)); });
      });
    }
  }
  /** Text, der Zeichen für Zeichen erscheint. */
  class Reveal {
    constructor(text, cls, from) { this.el = h("span.rv." + cls.replaceAll(" ", ".")); this.from = from; this.s = [...text].map((c) => { const e = h("span"); e.textContent = c; return e; }); this.el.append(...this.s); }
    page(p, leaving) { this.s.forEach((e, i) => { e.style.opacity = charAlpha(p, this.from, i, this.s.length, leaving); }); }
  }
  class Fade { constructor(el, from) { this.el = el; this.from = from; } page(p, leaving) { this.el.style.opacity = charAlpha(p, this.from, 0, 1, leaving); } }

  /* ---- Fortschrittsgleis (StopProgress) ---- */
  function progress(ph, ride, now, color, kind, w) {
    const box = st(h("div"), { position: "relative", height: "26px", width: w + "px" }), stops = ride.stops, lens = stops.slice(1).map((s, i) => Math.max(1, s.t - stops[i].t)), total = lens.reduce((x, y) => x + y, 0);
    const car = st(h("div", ic(VEH[kind], 15, readable(color))), { position: "absolute", top: "0", width: "24px", height: "24px", borderRadius: "50%", background: color, display: "grid", placeItems: "center" });
    let grown = 0, frac = null; ph.clock.run(900, (p) => { grown = p; }, morph, 350);
    canvas(ph, w, 26, (g) => {
      const m = now(), goal = clamp((m - stops[0].t) / total); frac = frac === null ? goal : mix(frac, goal, .15); const tip = w * grown, y = 13; let x = 0;
      const next = stops.findIndex((s) => s.t > m);
      lens.forEach((l, i) => {
        const ww = w * l / total, from = x + (i ? 5 : 0), to = x + ww - (i === lens.length - 1 ? 0 : 5), split = clamp(w * frac, from, to);
        if (Math.min(split, tip) > from) seg(g, from, y, Math.min(split, tip), y, 4, color, "round"); if (Math.min(to, tip) > split) seg(g, split, y, Math.min(to, tip), y, 4, a(color, .3), "round");
        x += ww; if (i >= lens.length - 1) return;
        const s = stops[i + 1], past = next < 0 || i + 1 < next, c = (s.late ?? 0) >= 3 ? "#ffc94d" : past ? color : blend(C.line, color, .6), pop = clamp((tip - x) / 28), r = 7 * .62 * (pop + .3 * Math.sin(pop * Math.PI));
        if (pop > 0) { disc(g, x, y, r + 1.5 * pop, C.surface); disc(g, x, y, r, past ? "#fff" : C.surface); ring(g, x, y, r, 1.8, c); }
      });
      car.style.left = clamp(w * Math.min(frac, grown) - 12, 0, w - 24) + "px";
    }, box);
    box.append(car); return box;
  }

  /* ---- Handy ---- */
  const phones = new Set();
  class Phone {
    constructor(host, scene) {
      this.host = host; this.scene = scene; this.k = host.clientWidth / W || .8; this.stage = h("div.stage"); host.append(this.stage); this.visible = false; this.start();
      new ResizeObserver(() => { this.k = host.clientWidth / W; this.stage.style.transform = `scale(${this.k})`; this.back?.paint(0); }).observe(host);
      if (!host.closest(".pin")) new IntersectionObserver(([x]) => { this.visible = x.isIntersecting; }, { rootMargin: "60px" }).observe(host); phones.add(this); // auf der Startseite schaltet film.js
    }
    start(...args) {
      this.clock = new Clock(); this.stage.replaceChildren(); this.back = canvas(this, W, H, backdrop, this.stage, false); this.back.paint(0);
      this.api = this.scene(this, ...args) ?? {};
      if (calm) this.still();
    }
    // Weniger Bewegung: Die Szene läuft unsichtbar bis zu einem guten Moment vor und bleibt dort stehen.
    async still(ms = this.host.dataset.still ?? 4000) { const c = this.clock; for (let t = 0; t < ms && c === this.clock; t += 40) { c.tick(40); await null; await null; await null; } this.frozen = true; }
    paint() { this.back.paint(0); }
  }
  const status = (time = "05:45") => h("div.sbar", h("span.ll", time), ic("Wifi"), ic("SignalCellularAlt"), h("i", "54"));
  const navbar = (at, pilot = false) => { const t = h("div.tabs", at == null ? null : st(h("i"), { "--at": at }), ...["Home", "Add", "me"].map((n, i) => h("span" + (i === at ? ".sel" : ""), n === "me" ? App.pic("me", "ava.nme") : ic(n)))); return h("div.nav", t, h("span.fab" + (pilot ? ".sel" : ""), ic("AutoMode"))); };
  const corner = (name, right) => h("span.corner" + (right ? ".r" : ""), ic(name));

  let last = performance.now(), on = !calm;
  function loop(now) { const dt = Math.min(50, now - last); last = now; for (const p of phones) if (p.visible && !p.frozen) p.clock.tick(dt); requestAnimationFrame(loop); }
  readColors(); requestAnimationFrame(loop);
  const recolor = () => { readColors(); phones.forEach((p) => { p.paint(); if (p.frozen) p.clock.tick(0); }); };
  return { W, H, T, say, num, calm, clamp, mix, lin, nav, morph, letter, soft, leave, spring, Clock, Val, C: () => C, rgb, a, blend, lum, readable, KIND, planColors, railColors, h, st, ic, pic, LOOK, VEH, sign, gap, canvas, disc, ring, seg, Way, light, motif, glow, Plan, edges, Flap, Reveal, Fade, progress, Phone, phones, status, navbar, corner, recolor, IMG };
})();
