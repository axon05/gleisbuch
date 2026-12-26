// Ein Tag mit der App: echte Oberfläche ohne Handy drumherum, ein Finger tippt. Maße in dp wie in app.js.
// Personen und Fahrten sind erfunden, die Bilder stehen auf der Lizenzseite.
"use strict";
(() => {
  const { W, say, num, clamp, mix, nav, lin, soft, h, st, ic, pic, sign, gap, a, Flap, Val, Way, Plan, disc, ring, seg, canvas, VEH, LOOK, IMG } = App, C = () => App.C(), H = 560, TAU = Math.PI * 2, de = document.documentElement.lang === "de";
  const { Title, post } = App.day, { RIDE, POSTS, BOARD, name, handle, hm } = Trip, lines = () => App.planColors();
  const photo = Object.fromEntries(["me", "p2", "p3", "p4", "p5", "p6"].map((n) => { const i = new Image(); i.src = `${IMG}/${n}.webp`; return [n, i]; }));
  const dot = (g, x, y, r = 7) => { disc(g, x, y, r + 2, C().canvas); disc(g, x, y, r, "#ffffff"); if (App.C().dark === false) ring(g, x, y, r, 1.6, C().ink); };
  // Du oder jemand anderes als Halt: Bild im weißen Ring.
  const face = (g, name, x, y, r, c) => { disc(g, x, y, r + 5, c); disc(g, x, y, r + 2, "#ffffff"); const i = photo[name]; if (!i.complete || !i.naturalWidth) return; g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.drawImage(i, x - r, y - r, 2 * r, 2 * r); g.restore(); };
  const shine = (g, x, y, r = 5) => { disc(g, x, y, r * 2.6, "rgba(255,255,255,.28)"); disc(g, x, y, r, "#ffffff"); };

  /* ---- Der Finger: tippt oder wischt; die Szenen warten, bis er fertig ist ---- */
  function hand(ph) {
    const f = h("div.finger"), c = ph.clock; ph.stage.append(f); let x = W * .8, y = 420;
    const put = () => { f.style.left = x + "px"; f.style.top = y + "px"; };
    const go = (tx, ty, ms) => { const fx = x, fy = y; return c.run(ms, (p) => { x = mix(fx, tx, p); y = mix(fy, ty, p); put(); }, nav); };
    const show = (on) => c.run(220, (p) => { f.style.opacity = on ? p : 1 - p; });
    ph.tap = async (el) => {
      const s = ph.stage.getBoundingClientRect(), b = el.getBoundingClientRect(), tx = (b.left + b.width / 2 - s.left) / ph.k, ty = (b.top + b.height / 2 - s.top) / ph.k; put(); show(true); await go(tx, ty, 640);
      const wave = st(h("div.wave"), { left: tx + "px", top: ty + "px" }); ph.stage.append(wave); c.run(520, (p) => { wave.style.transform = `scale(${.4 + 2.2 * p})`; wave.style.opacity = .8 * (1 - p); }, nav).then(() => wave.remove());
      await c.run(130, (p) => { f.style.transform = `scale(${1 - .3 * p})`; }); c.run(200, (p) => { f.style.transform = `scale(${.7 + .3 * p})`; }); c.wait(260).then(() => show(false));
    };
    ph.swipe = async (dy, ms) => { x = W * .78; y = dy < 0 ? 620 : 380; put(); show(true); await c.run(ms * .7, (p) => { y = (dy < 0 ? 620 : 380) + clamp(dy, -260, 260) * p; put(); }, nav); show(false); };
  }

  /* ---- Bilder wechseln wie mit einer Kamera: Das alte kommt näher und geht, das neue taucht dahinter auf ---- */
  function cinema(ph) {
    const c = ph.clock; let now = null;
    const cut = async (el, still = false) => {
      const old = now; now = el; el.classList.add("lay"); ph.stage.insertBefore(el, ph.stage.querySelector(".finger")); el.style.opacity = 0;
      if (old) c.run(380, (p) => { old.style.opacity = 1 - p; old.style.transform = `scale(${1 + .45 * p})`; }, nav).then(() => old.remove());
      await c.run(520, (p) => { el.style.opacity = p; el.style.transform = p < 1 && !still ? `scale(${.82 + .18 * p})` : ""; }, nav, old ? 90 : 0);
    };
    // Kamerafahrt dicht über der Linie (LineRush): Halte und kreuzende Gleise rasen vorbei.
    const rush = async (color, title, detail, ms = 1500, who = null) => {
      const el = h("div.rush", h("p.big1.one", title), h("p.big2.one", detail)); el.firstChild.style.color = color === LOOK.ice[0] ? "" : color; let way = 0, v = 0;
      const from = c.t, hy = 176, x = W / 2, at = (z) => hy + (H + 60 - hy) / z;
      canvas(ph, W, H, (g, t) => {
        v = Math.min(1, v + .03); way += v * .085; const near = 1, far = 15;
        const own = [color, ...lines().filter((l) => l !== color)];
        for (let i = 9; i >= 0; i--) { const z = 1 + ((i * 1.6 - way * 1.15) % 16 + 16) % 16, y = at(z), tilt = (i % 2 ? 1 : -1) * 150 / z; if (z < far) seg(g, -60, y - tilt, W + 60, y + tilt, 26 / z, a(own[1 + i % (own.length - 1)], .6 * clamp((far - z) / 5))); }
        const wedge = (w, c1) => { g.fillStyle = c1; g.beginPath(); g.moveTo(x - w / far, at(far)); g.lineTo(x + w / far, at(far)); g.lineTo(x + w, at(near)); g.lineTo(x - w, at(near)); g.fill(); };
        wedge(120, a(color, .16)); wedge(56, C().canvas); wedge(40, color);
        for (let i = 9; i >= 0; i--) { const z = 1 + ((i * 1.6 - way) % 16 + 16) % 16; if (z > far) continue; const y = at(z), r = 34 / z; g.fillStyle = C().canvas; g.beginPath(); g.ellipse(x, y, r * 1.25, r * .55, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, r, r * .42, 0, 0, TAU); g.fill(); }
        const sky = g.createLinearGradient(0, hy - 10, 0, hy + 110); sky.addColorStop(0, C().canvas); sky.addColorStop(1, a(C().canvas, 0)); g.fillStyle = sky; g.fillRect(0, 0, W, hy + 110);
        const p = clamp((c.t - from) / 900); if (el.landed) return; if (who) { const s = nav(p); face(g, who, x, mix(210, 330, s), mix(10, 72, s), color); } else shine(g, x, 430, 14);
      }, el);
      el.prepend(el.lastChild); cut(el, true); await c.wait(ms); return el;
    };
    return { cut, rush };
  }
  // Die Kamera: fährt so nah an el heran, dass es z-mal so groß in der Mitte steht; ohne el zurück in die Totale.
  const lens = (ph, box, parts = []) => {
    let k = 1, x = 0, y = 0; const see = parts.map(() => 1); box.style.transformOrigin = "0 0";
    return (el, z = 1, ms = 420, ease = nav) => {
      if (el) z = Math.min(z, (W - 20) / el.offsetWidth); const f = [k, x, y], was = [...see]; let to = [z, (W - box.offsetWidth * z) / 2, z < 1 ? (H - box.offsetHeight * z) / 2 : 0];
      if (el) { const o = box.getBoundingClientRect(), b = el.getBoundingClientRect(), real = o.width / box.offsetWidth, cx = (b.left + b.width / 2 - o.left) / real, cy = (b.top + b.height / 2 - o.top) / real; to = [z, W / 2 - cx * z, H / 2 - cy * z]; }
      return ph.clock.run(ms, (p) => { k = Math.exp(mix(Math.log(f[0]), Math.log(to[0]), p)); const q = Math.abs(to[0] - f[0]) < .01 ? p : (k - f[0]) / (to[0] - f[0]); x = mix(f[1], to[1], q); y = mix(f[2], to[2], q); box.style.transform = `translate(${x}px,${y}px) scale(${k})`; parts.forEach((e, i) => { see[i] = mix(was[i], !el || e === el ? 1 : 0, clamp(el ? p * 2 : p * 2 - 1)); e.style.opacity = see[i]; }); }, ease);
    };
  };
  // Zeilen kommen nacheinander herein.
  const enter = (c, kids, step = 70, delay = 120) => kids.forEach((k, i) => { k.style.opacity = 0; c.run(360, (p) => { k.style.opacity = p; k.style.transform = p < 1 ? `translateY(${22 * (1 - p)}px)` : ""; }, nav, delay + step * i); });
  // Senkrechte Linie links neben Zeilen; grown und hot (bis wohin sie leuchtet) in dp.
  const rail = (ph, box, x, ys, color, now) => canvas(ph, 60, box.offsetHeight || H, (g) => { const { grown = 1, hot = null } = now(), y0 = ys[0], y1 = mix(y0, ys.at(-1), grown); seg(g, x, y0, x, y1, 8, hot == null ? color : a(color, .3), "round"); if (hot != null) seg(g, x, y0, x, Math.max(y0 + .1, hot), 8, color, "round"); ys.forEach((y) => { if (y <= y1 + 1) dot(g, x, y, 7); }); if (hot != null) shine(g, x, hot, 5); }, box);

  /* ---- Am Bahnhof: einchecken von Hand ---- */
  function checkin(ph) {
    const c = ph.clock, { cut, rush } = cinema(ph), color = RIDE.color, deps = BOARD, R = RIDE, start = R.stops[0].n;
    const stops = R.stops.filter((x) => R.named.includes(x.n) || x.n === "Köln-Mülheim").map((x) => [x.n, hm(x.t)]);
    (async () => { for (;;) {
      const rows = deps.map(([line, kind, to, at, gl, min]) => h("div.dep2", h("div.gc", sign(line, kind), h("div.grow", h("p.tm.b6.one", to), h("p.bs.mu", `${at} · ${say("checkin_platform", gl)}`)), h("span.tm.b6.ac", say("checkin_minutes", min))))), born = c.t;
      const board = h("div.board", h("p.lm.ac", say("checkin_you_are_at")), h("p.hm.b9", start), h("div.deps", rows)); await cut(board);
      // Vom Bahnhof zweigt zu jeder Abfahrt eine Linie in ihrer Farbe ab.
      const fan = canvas(ph, 60, 430, (g) => { g.translate(0, 14); const p = nav(clamp((c.t - born) / 1300)); rows.forEach((r, i) => { const y = r.offsetTop + 34, m = new Way([[22, 0], [22, y], [54, y]], 20); m.stroke(g, 0, m.len * p, 7, LOOK[deps[i][1]][0] === "#ffffff" ? "#c9ced6" : LOOK[deps[i][1]][0]); }); dot(g, 22, 0, 8); }, board.querySelector(".deps")); fan.cv.style.top = "-14px";
      enter(c, rows); await c.wait(1500); await ph.tap(rows[0]); rows[0].classList.add("hit"); await c.wait(200);
      await rush(color, R.line, "→ " + R.toward, 1000);
      const halts = stops.map(([n, t], i) => h("div.hlt", h("span.tm.grow" + (i ? "" : ".mu"), n), h("span.ll.mu.tn", t))), send = st(h("div.send", h("span.tm.b6", say("checkin_send"))), { "--on": 0 }), list = h("div.hlts", halts);
      const pick = h("div.board", h("div.row", sign(R.line, R.kind), gap(10), h("p.tm.mu", "→ " + R.toward)), h("p.hm.b9", say("checkin_where_off")), list, send), t0 = c.t; let hot = null; await cut(pick);
      const ys = halts.map((e) => e.offsetTop + 27); rail(ph, list, 22, ys, color, () => ({ grown: nav(clamp((c.t - t0) / 1200)), hot })); enter(c, halts.slice(1)); await c.wait(1300);
      const off = halts.length - 1; await ph.tap(halts[off]); hot = ys[0]; await c.run(900, (p) => { hot = mix(ys[0], ys[off], p); }, nav); halts.forEach((e, i) => { e.style.opacity = i > off ? .4 : 1; }); halts[off].classList.add("pick"); c.run(260, (p) => send.style.setProperty("--on", p)); await c.wait(350); await ph.tap(send); await c.wait(150);
      await rush(color, say("checkin_done_title"), `${start} → ${R.to}`, 1300);
      const n = new Flap(c, "0", "huge"), way = h("div.fway"), mira = h("div.row", pic(Trip.with, "ava.m"), gap(10), h("span.tm.b6", name(Trip.with))), end = h("div.fin1", h("p.hm.b9", say("checkin_done_title")), way, h("div.row.pts", n.el, h("span.hs.mu", say("finale_points"))), h("p.tm.mu", say("checkin_reason_0")), h("p.ll.mu.also", say("checkin_also_here")), mira), t1 = c.t;
      canvas(ph, W - 32, 110, (g) => { const m = new Way([[24, 78], [110, 78], [170, 30], [350, 30]], 26), p = nav(clamp((c.t - t1) / 1700)); m.stroke(g, 0, m.len, 9, a(color, .3), "round"); m.stroke(g, 0, m.len * p, 9, color, "round"); dot(g, 24, 78, 9); dot(g, 350, 30, 9); face(g, "me", ...m.at(m.len * p), 15, color); g.fillStyle = C().ink; g.font = '600 14px "Space Grotesk"'; g.fillText(start, 10, 106); g.textAlign = "right"; g.fillText(R.to, W - 34, 10); g.textAlign = "left"; }, way);
      cut(end); n.el.style.color = "var(--accent)"; await c.wait(900); const zoom = lens(ph, end); zoom(n.el, 1.7, 380); for (const v of ["4", "9", "13"]) { n.set("+" + v); await c.wait(360); } await c.wait(650); await zoom(null, 1, 900); await c.wait(2200);
    } })();
  }

  /* ---- Unterwegs: die Fahrt live ---- */
  const VALLEY = new Way([[44, 26], [70, 64], [58, 104], [122, 150], [136, 192], [214, 214], [262, 250], [352, 262]], 22);
  // Gezeichnete Strecke mit Halten: schematisch, ohne Kartenbild. at = Anteil, den der Zug schon hinter sich hat.
  function route(g, way, stops, at, color, who, grown = 1) {
    way.stroke(g, 0, way.len * grown, 22, a(color, .14), "round"); way.stroke(g, 0, way.len * grown, 9, a(color, .4), "round"); way.stroke(g, 0, way.len * Math.min(at, grown), 9, color, "round");
    g.font = '600 13.5px "Space Grotesk"'; g.textBaseline = "middle";
    stops.forEach(([name, s, late]) => { if (s > grown) return; const [x, y] = way.at(way.len * s), left = x > W * .45, last = s >= 1; dot(g, x, y, 6.5); if (late) ring(g, x, y, 6.5, 2.5, C().highlight); if (!name) return; g.fillStyle = s < at ? C().muted : C().ink; g.textAlign = left ? "right" : "left"; g.fillText(name, last ? x + 12 : left ? x - 10 : x + 22, last ? y - 25 : left ? y + 21 : y + 1); }); g.textAlign = "left";
    if (who) face(g, who, ...way.at(way.len * Math.min(at, grown)), 14, color);
  }
  function live(ph) {
    const c = ph.clock, minute = () => 886 + c.t / 2600 % 62, end = RIDE.end, L = RIDE.stops, color = RIDE.color, first = L[0].t, total = end - first;
    const left = new Flap(c, "65", "huge"), kmh = new Flap(c, "0", "hm b9"), next = h("p.tm.b6.one", ""), when = h("p.bs.mu", ""), map = h("div.map"), bar = new Val(c, 0);
    const box = h("div.livec", h("div.row", sign(RIDE.line, RIDE.kind), gap(10), h("p.hs.b6.grow.one", RIDE.to), h("span.late", say("live_late", 3))), h("div.row.min1", left.el, gap(12), h("p.tm.mu", say("live_minutes_left"))), map,
      h("div.duo", h("div.gc", h("p.lm.mu", say("live_next")), next, when), h("div.gc", h("p.lm.mu", say("live_speed")), h("div.row", kmh.el, gap(6), h("span.ts.mu", "km/h"))))); left.el.style.color = "var(--accent)"; ph.stage.append(box); bar.to(1, 1600, nav, 200);
    // Totale, dann drei harte Sprünge auf Details, dann langsam an der Strecke entlang zurück.
    const [a1, a2] = box.querySelectorAll(".duo .gc"), mins = box.querySelector(".min1"), zoom = lens(ph, box, [box.firstChild, mins, map, a1, a2]);
    (async () => { for (;;) { await c.wait(3400); await zoom(mins, 1.5, 420); await c.wait(900); await zoom(a2, 2.2, 240); await c.wait(1300); await zoom(a1, 2, 200); await c.wait(900); await zoom(null, 1, 700); await c.wait(1500); } })();
    const marks = L.map((s) => [RIDE.named.includes(s.n) ? s.n : "", clamp((s.t + s.late - first) / total), s.late]);
    canvas(ph, W - 32, 290, (g) => route(g, VALLEY, marks, clamp((minute() - first) / total), color, "me", bar.v), map); let beat = -1;
    c.each((t) => { const now = minute(), n = L.find((s) => s.t + s.late > now) ?? L.at(-1); left.set(String(Math.max(0, Math.ceil(end - now)))); next.textContent = n.n; when.textContent = say("live_in_minutes", Math.max(1, Math.ceil(n.t + n.late - now)), hm(n.t + n.late)); const b = Math.floor(t / 1400); if (b !== beat) { beat = b; kmh.set(String(Math.round((118 + 22 * Math.sin(t / 5200)) * clamp(Math.min(...L.map((s) => Math.abs(s.t + s.late - now))) / .7)))); } });
  }

  /* ---- Dieselbe Fahrt im Titel und auf dem Startbildschirm ---- */
  function everywhere(ph) {
    const c = ph.clock, minute = () => 886.5 + c.t / 5000 % 60, head = h("div.head"), color = RIDE.color, wd = (n, ...k) => h(`div.wd.w-${n}`, ...k);
    const mins = new Flap(c, "65", "n"), names = [0, 1, 2].map(() => h("b.grow.one", "")), late = names.map(() => h("em", "")), at = names.map(() => h("span.mu", "")), left = h("div.wrail");
    const ride = wd("ride", h("div.row", sign(RIDE.line, "re"), gap(8), h("b.grow.one.lg", RIDE.to), mins.el, gap(4), h("b.ac", "min")), h("div.wbody", left, h("p.mu.wnext", say("live_next")), names.map((n, i) => h("div.row.wl" + (i === 1 ? ".mu" : ""), n, late[i], gap(8), at[i]))));
    canvas(ph, 28, 110, (g) => { const { surface, highlight } = C(); seg(g, 14, 14, 14, 74, 5, a(color, .65)); for (let y = 82; y < 90; y += 6) disc(g, 14, y, 1.9, a(color, .65)); [42, 69, 96].forEach((y, i) => { disc(g, 14, y, 7, surface); disc(g, 14, y, 5, "#fff"); ring(g, 14, y, 5, 2, i ? highlight : color); }); face(g, "me", 14, 14, 9, color); }, left);
    const pilot = wd("pilot", h("div.net"), h("div.row.cap", ic("AutoMode", 18, "var(--accent)"), gap(6), h("b", say("header_autopilot"))));
    canvas(ph, 178, 128, (g, t) => { const L = lines(), hub = [89, 48]; [[[178, 20], [130, 90], [0, 90]], [[0, -30], [89, 48], [112, 70], [112, 140]], [[110, -10], [110, 18], [89, 40], [89, 140]], [[-10, 62], [44, 62], [60, 48], [190, 48]]].forEach((w, i) => { const m = new Way(w, 14), l = [L[3], L[2], L[1], L[0]][i]; m.stroke(g, 0, m.len, 11, C().canvas); m.stroke(g, 0, m.len, 7, l); shine(g, ...m.at(((t * .1 + i * .27) % 1) * m.len), 2.4); }); const v = g.createLinearGradient(0, 74, 0, 100); v.addColorStop(0, a(C().surface, 0)); v.addColorStop(1, C().surface); g.fillStyle = v; g.fillRect(0, 74, 178, 60); disc(g, ...hub, 26 + 2 * Math.sin(t * 2.4), a(L[0], .35)); face(g, "me", ...hub, 15, L[0]); }, pilot.firstChild);
    const km = new Flap(c, num(9315), "n", { shown: false }), bar = h("div.wbar"); km.show(500); const stats = wd("stats", h("span.mu", say("profile_distance")), h("div.row", km.el, gap(4), h("b.ac", "km")), bar, h("div.row.mu.ends", h("span.grow", "Köln"), h("span", "Berlin")));
    canvas(ph, 146, 26, (g) => flagBar(g, 146, .2 * nav(clamp((c.t - 600) / 1500)), 9), bar);
    const people = wd("feed", h("div.wrail"), POSTS.slice(0, 3).map((p) => h("div.wp", h("span.mu", name(p.who)), h("div.row", sign(p.line, p.kind, p.kind === "s" ? p.c : null), gap(8), h("b.one.grow", p.to[0]), h("span.mu", p.to[1])))));
    canvas(ph, 44, 150, (g) => POSTS.slice(0, 3).reverse().forEach((p, j) => { const i = 2 - j, y = 26 + 46 * i; seg(g, 22, y, 22, y + 50, 5, p.c); if (!i) seg(g, 22, 0, 22, y, 5, p.c); face(g, p.who, 22, y, 14, C().surface); }), people.firstChild);
    const desk = h("div.desk2", ride, h("div.pair", pilot, stats), people); ph.stage.append(desk, head); enter(c, [ride, pilot, stats, people], 140, 200);
    c.each(() => { const now = minute(), rest = RIDE.stops.filter((s) => s.t + s.late > now), shown = [rest[0], rest[1] ?? rest[0], RIDE.stops.at(-1)]; mins.set(String(Math.ceil(RIDE.end - now))); shown.forEach((s, i) => { names[i].textContent = s.n; late[i].textContent = s.late ? `+${s.late}` : ""; at[i].textContent = hm(s.t + s.late); }); });
    new Title(ph, head, minute).tour();
  }
  // Köln → Berlin in den Linienfarben des Designs, bei Pride und Trans in der Reihenfolge der Flagge.
  function flagBar(g, w, at, r, who = "me") { const R = App.railColors(), f = 8, len = (w - 2 * f) / R.length, x = f + (w - 2 * f) * at; R.forEach((c, i) => { const p = f + len * i; seg(g, p, 13, p + len, 13, 5, a(c, .35)); if (x > p) seg(g, p, 13, Math.min(x, p + len), 13, 5, c); }); dot(g, f, 13, 4.5); dot(g, w - f, 13, 4.5); face(g, who, clamp(x, r + 5, w - r - 5), 13, r, C().accent); }
  App.flagBar = flagBar; App.kit = { hand, enter, cinema, face, dot };

  /* ---- Mittags: die Fahrten der anderen, und eine davon geöffnet ---- */
  const LAKE = new Way([[44, 20], [74, 58], [66, 104], [140, 150], [152, 196], [240, 222], [300, 222]], 22);
  function home(ph) {
    const c = ph.clock, list = h("div.feed2"), posts = POSTS.map((p, i) => post(ph, p, POSTS[Math.max(0, i - 1)].c)); posts.forEach((p) => list.append(p.e)); const clip = h("div.fclip", list); ph.stage.append(clip); enter(c, posts.map((p) => p.e), 110, 200);
    const color = RIDE.color, P = POSTS[0]; let y = 0; const scroll = async (to, ms) => { const f = y; ph.swipe(f - to, ms); await c.run(ms, (p) => { y = mix(f, to, p); list.style.transform = `translateY(${-y}px)`; }, nav); };
    (async () => { await c.wait(2600); for (;;) {
      await scroll(330, 900); await c.wait(250); await ph.tap(posts[1].heart); posts[1].like(); await c.wait(750); await scroll(620, 700); await c.wait(500); await scroll(0, 900); await c.wait(500);
      const card = posts[0].e.querySelector(".fcard"); await ph.tap(card.querySelector(".halts")); const s = ph.stage.getBoundingClientRect(), b = card.getBoundingClientRect(), box = [(b.left - s.left) / ph.k, (b.top - s.top) / ph.k, b.width / ph.k, b.height / ph.k];
      // Aus der Karte wächst die Strecke.
      const map = h("div.map"), F = (v, cls = "hm b9") => { const f = new Flap(c, v, cls, { shown: false }); f.show(700); return f.el; }, tile = (l, v) => h("div.gc", h("p.lm.mu", l), F(v)), inner = h("div.oin", h("div.row", pic(P.who, "ava.m"), gap(10), h("div.grow", h("p.tm.b6", name(P.who)), h("p.bs.mu", say("ride_underway", P.left))), sign(P.line, P.kind)), h("p.hm.b9", P.to[0]), map, h("div.tri", tile("km", num(P.km)), tile("min", String(P.min)), tile(say("finale_points"), String(P.pt)))), open = h("div.open", inner); card.style.visibility = "hidden"; ph.stage.insertBefore(open, ph.stage.querySelector(".finger")); const m = new Val(c, 0), draw = new Val(c, 0);
      const off = c.each(() => { const v = m.v; st(open, { left: mix(box[0], 0, v) + "px", top: mix(box[1], 0, v) + "px", width: mix(box[2], W, v) + "px", height: mix(box[3], H, v) + "px", borderRadius: mix(24, 30, v) + "px" }); inner.style.opacity = clamp((v - .3) / .5); });
      canvas(ph, W - 32, 262, (g) => route(g, LAKE, P.route, P.run + (c.t % 60000) / 400000, color, P.who, draw.v), map);
      draw.to(1, 1500, nav, 450); await m.to(1, 800, nav); await c.wait(4200); await m.to(0, 650, nav); off(); open.remove(); card.style.visibility = ""; await c.wait(1300);
    } })();
  }

  /* ---- Jemanden finden: die Liste der App, Feld unten ---- */
  function search(ph) {
    const c = ph.clock, { cut, rush } = cinema(ph), hour = de ? "vor 1 Stunde" : "1 hour ago", few = (n) => de ? `vor ${n} Minuten` : `${n} minutes ago`;
    const P = { p6: [RIDE.line, RIDE.kind, RIDE.color], p3: [POSTS[0].line, POSTS[0].kind, "#c9ced6"] }, liked = (l, w) => say("why_liked", l, w);
    const row = (n, why, { ride = false, me = false, follow = false, hit = 0 } = {}) => { const [line, kind, color] = P[n] ?? [], full = name(n), b = h("b", full.slice(0, hit)); b.style.color = "var(--accent)"; return { n, color: ride ? color : null, e: h("div.prow", pic(n), h("div.grow", h("p.tm.b6", hit ? b : "", full.slice(hit)), h("div.row", ride ? [sign(line, kind), gap(8)] : null, h("span.bm.one" + (me ? ".ac.b6" : ".mu"), why))), follow ? h("span.cta.fol.ll", say("follow_button")) : null) }; };
    const riding = () => [row(Trip.with, say("why_with_you"), { ride: true, me: true }), row("p3", say("why_riding", "Frankfurt", POSTS[0].left), { ride: true })];
    (async () => { for (;;) {
      const chips = [["Group", "people_all"], ["Train", "people_riding"], ["Favorite", "people_likes"]].map(([i, k]) => st(h("div.chp", h("span.dsc", ic(i)), h("span.ll", say(k))), { "--l": "var(--accent)" })), type = h("span.tm.mu", say("search_people_hint")), field = h("div.field", ic("Search", 22, "var(--muted)"), type);
      const list = h("div.plist"), page = h("div.people", h("p.hm.b9.ptitle", say("search_people")), list, h("div.chips.pchips", chips), field); let rows = [], t0 = c.t;
      const fill = (parts) => { rows = parts.flatMap((p) => p[1]); list.replaceChildren(...parts.flatMap(([k, r]) => [h("p.hs.b6.ph", say(k)), ...r.map((x) => x.e)])); }; fill([["people_now", riding()], ["people_yours", [row("p4", say("why_rode", 3))]], ["people_new", [row("p5", liked("S11", hour), { follow: true })]]]); chips[0].classList.add("hit");
      // Eine Linie vom Titel durch alle Gesichter bis zum Suchfeld, zwischen zwei Menschen in der Farbe ihres Zuges.
      const under = canvas(ph, W, H, (g) => { const m = new Way([[W / 2, 44], [W / 2, 62], [27, 62], [27, 532]], 18), end = m.len * nav(clamp((c.t - t0) / 1100)), A = C().accent; m.stroke(g, 0, end, 19, a(A, .16), "round"); m.stroke(g, 0, end, 6, A, "round"); if (end < m.len) return; rows.forEach((r, i) => { if (!r.color) return; const y = list.offsetTop + r.e.offsetTop + 29, n = rows[i + 1]; seg(g, 27, y, 27, n ? list.offsetTop + n.e.offsetTop + 29 : 520, 6, r.color); }); dot(g, 27, 532, 9); }, page); page.prepend(under.cv);
      await cut(page); enter(c, [...list.children], 45, 0); await c.wait(2300);
      const swap = async (parts) => { fill(parts); enter(c, [...list.children], 40, 0); };
      await ph.tap(chips[2]); chips[0].classList.remove("hit"); chips[2].classList.add("hit"); swap([["people_likes", [row("p2", liked("RE 5", few(6))), row("p3", liked("RE 5", few(24))), row("p5", liked("S11", hour), { follow: true })]]]); await c.wait(1300);
      await ph.tap(field); field.classList.add("on"); type.classList.remove("mu"); type.textContent = "M"; await c.wait(170); type.textContent = "Mi"; const mira = row("p3", liked("RE 5", few(24)), { hit: 2 }); swap([["people_yours", [mira]]]); await c.wait(800); await ph.tap(mira.e); await c.wait(80);
      // Die Fahrt endet im Profil: Das Bild landet auf seinem Platz, die Linien wachsen dahinter hervor.
      const film = await rush("#7d838f", name("p3"), handle("p3"), 1500, "p3"), fly = pic("p3", "ava.fly"), plan = new Plan(c, { exit: () => C().accent }), pp = h("div.pp"), title = h("p.hm.b9", name("p3")), km = new Flap(c, num(13377), "dm b9", { shown: false }), grow = new Val(c, 0), track = st(h("div"), { position: "relative", height: "26px" });
      const rest = [h("p.bm.mu", handle("p3")), h("div.gc.pkm", h("p.lm.mu", say("profile_distance")), st(h("div.row", st(km.el, { color: "var(--accent)" }), gap(6), h("span.tl.ac", "km")), { alignItems: "baseline" }), track)], prof = h("div.pland", pp, title, rest); film.landed = true; ph.stage.insertBefore(fly, ph.stage.querySelector(".finger"));
      const net = canvas(ph, 230, 230, (g, t) => plan.draw(g, t, 230), pp); canvas(ph, W - 72, 26, (g, t, w) => App.flagBar(g, w, .3 * grow.v, 9, "p3"), track);
      const put = (p) => st(fly, { left: W / 2 - 72 + "px", top: mix(330, 139, p) - 72 + "px", transform: `scale(${mix(1, 104 / 144, p)})` }); put(0); cut(prof, true); c.run(900, (p) => { net.cv.style.opacity = p; net.cv.style.transform = `scale(${.4 + .6 * p})`; }, nav); title.style.opacity = 0; c.run(500, (p) => { title.style.opacity = p; title.style.transform = `translateY(${-60 * (1 - p)}px)`; }, nav, 250); enter(c, rest, 130, 500); km.show(600); grow.to(1, 1500, nav, 500); await c.run(850, put, nav); pp.append(pic("p3")); fly.remove(); await c.wait(3400);
    } })();
  }

  /* ---- Der Rest im Schnelldurchlauf: eine Wand aus Bildern der App, die Kamera springt hindurch ---- */
  function more(ph) {
    const c = ph.clock, L = lines(), wall = h("div.wall"), shots = {}, big = (t, cls = "huge") => new Flap(c, t, cls), cap = (t) => h("p.tm.mu", t), chip = (icon, key, i) => st(h("div.chp", h("span.dsc", ic(icon)), h("span.ll", say(key))), { "--l": lines()[i] });
    const tile = (id, kids, play) => { const e = h("div.gc.shot", kids); shots[id] = { e, play: play ?? (() => {}) }; return e; }, tick = (f, vs, ms) => (async () => { for (const v of vs) { f.set(v); await c.wait(ms); } })(), hits = (cs, ms, delay = 200) => (async () => { cs.forEach((x) => x.classList.remove("hit")); await c.wait(delay); for (const x of cs) { x.classList.add("hit"); await c.wait(ms); } })();
    const late = big("+0"), gl = big("4"), kmh = big("0"), pts = big("+0"), left = big("41"), km = big(num(9280), "dm b9"), heart = h("span.bigheart", ic("FavoriteBorder")), likes = big("7", "dm b9"), way = h("div.tway"), road = h("div.tway"), bar = st(h("div"), { position: "relative", height: "26px", width: "146px", scale: "2", transformOrigin: "0 0", margin: "14px 0 26px" }); late.el.style.color = "var(--error)"; pts.el.style.color = left.el.style.color = "var(--accent)";
    const vis = [chip("Public", "ride_vis_public", 0), chip("Group", "ride_vis_followers", 1), chip("Lock", "ride_vis_private", 3)], why = [chip("Person", "ride_private", 0), chip("Work", "ride_business", 1), chip("Commute", "ride_commute", 3)], out = [chip("Speed", "autopilot_exit_walking", 0), chip("CheckCircle", "autopilot_exit_steps", 1)], crew = ["p2", "p3", "p4", "p5"].map((n) => pic(n, "ava.crew")), ev = chip("LocalActivity", "chat_other_event", 3); let flag = .1;
    wall.append(
      tile("late", [late.el, cap(say("header_delay"))], () => tick(late, ["+1", "+2", "+3"], 170)), tile("vis", [h("p.hs.b6", say("welcome_visibility")), h("div.chips", vis)], () => hits(vis.slice(1, 2), 1)), tile("gl", [h("p.tm.mu", de ? "Gleis" : "Platform"), gl.el], () => tick(gl, ["5", "6"], 200)),
      tile("crew", [h("p.hs.b6", say("chat_friends")), h("div.row", crew)], () => crew.forEach((e, i) => c.run(300, (p) => { e.style.transform = `translateY(${-26 * Math.sin(p * Math.PI)}px)`; }, lin, 110 * i))), tile("kmh", [kmh.el, cap("km/h")], () => tick(kmh, ["48", "97", "136", "160"], 230)), tile("heart", [heart, likes.el], () => { heart.classList.add("on"); heart.replaceChildren(ic("Favorite")); likes.set("8"); const [ms, f] = App.spring(.35, 380); c.run(ms, (t) => { heart.style.transform = `scale(${.5 + .5 * f(t)})`; }); }),
      tile("tunnel", [h("p.hs.b6", say("autopilot_tunnel")), way]), tile("left", [left.el, cap(say("live_minutes_left"))], () => tick(left, ["40", "39"], 420)), tile("event", [h("p.hs.b6", say("chat_event")), h("div.chips", ev)], () => hits([ev], 1)),
      tile("why", [h("p.hs.b6", say("chat_purpose").replace(/^[^!]*!\s*/, "")), h("div.chips", why)], async () => { for (const x of why) { why.forEach((o) => o.classList.toggle("hit", o === x)); await c.wait(230); } }), tile("km", [km.el, cap("km"), bar], () => { km.set(num(9315)); c.run(1100, (p) => { flag = mix(.1, .7, p); }, nav); }), tile("out", [h("p.hs.b6", say("autopilot_got_off_at", Trip.PILOT.exit)), h("div.chips", out)], () => hits(out, 220)),
      tile("change", [h("p.hs.b6", say("autopilot_changing", "Köln Hbf")), road]), tile("pts", [pts.el, cap(say("finale_points"))], () => tick(pts, ["+18", "+42", "+75"], 210)), tile("stop", [h("p.lm.mu", say("live_next")), h("p.hm.b9", RIDE.stops[7].n), h("p.tm.ac", say("live_in_minutes", 4, hm(RIDE.stops[7].t + RIDE.stops[7].late)))]));
    canvas(ph, 340, 110, (g, t) => { const m = new Way([[12, 76], [120, 76], [160, 36], [328, 36]], 24), at = (t * .16) % 1; m.stroke(g, 0, m.len, 10, a(L[0], .3), "round"); m.stroke(g, 0, m.len * .3, 10, L[0], "round"); m.stroke(g, m.len * .75, m.len, 10, L[0], "round"); const p = m.at(m.len * at), sure = at < .3 || at > .75; if (sure) shine(g, ...p, 8); else for (let i = 5; i; i--) disc(g, ...p, 6 * i, "rgba(255,255,255,.09)"); }, way);
    canvas(ph, 340, 110, (g, t) => { const u = new Way([[12, 90], [120, 90], [170, 50]], 24), v = new Way([[170, 50], [220, 16], [328, 16]], 24), q = (t * .3) % 1.3; u.stroke(g, 0, u.len, 10, L[0], "round"); v.stroke(g, 0, v.len, 10, L[1], "round"); dot(g, 170, 50, 11); shine(g, ...(q < .5 ? u.at(u.len * q * 2) : v.at(v.len * clamp((q - .8) * 2))), 6); }, road);
    canvas(ph, 146, 26, (g) => App.flagBar(g, 146, flag, 9), bar);
    ph.stage.append(wall); const zoom = lens(ph, wall, Object.values(shots).map((s) => s.e));
    // [Bild, Nähe, Anfahrt, Verweilen]: mal ein Wimpernschlag, mal lange, mal ganz nah, mal zwei auf einmal.
    const PATH = [["late", 1.5, 520, 650], ["gl", 1.05, 260, 420], ["kmh", 1.7, 300, 1050], ["heart", 1.25, 220, 620], ["event", .98, 260, 520], ["out", 1.02, 200, 620], ["km", 1.02, 340, 1300], ["why", 1.02, 220, 820], ["tunnel", 1.02, 420, 1700], ["crew", 1.02, 180, 560], ["vis", 1.02, 200, 520], ["left", 1.75, 260, 800], ["pts", 1.5, 260, 900], ["change", 1.02, 300, 1300], ["stop", 1.02, 300, 700]];
    zoom(null, .335, 1); (async () => { for (;;) { await c.wait(1500); for (const [id, z, go, stay] of PATH) { const s = shots[id], m = zoom(s.e, z, go); c.wait(go * .6).then(s.play); await m; await c.wait(stay); } await zoom(null, .335, 1300); await c.wait(1600); heart.classList.remove("on"); heart.replaceChildren(ic("FavoriteBorder")); likes.set("7"); late.set("+0"); pts.set("+0"); kmh.set("0"); left.set("41"); gl.set("4"); km.set(num(9280)); flag = .1; [...vis, ...why, ...out, ev].forEach((x) => x.classList.remove("hit")); } })();
  }

  const SCENES = { checkin, live, everywhere, home, search, profile: App.profile, more };
  document.querySelectorAll(".demo[data-demo]").forEach((e) => { const s = SCENES[e.dataset.demo]; if (s) new App.Phone(e, (ph) => { hand(ph); return s(ph); }); });
})();
