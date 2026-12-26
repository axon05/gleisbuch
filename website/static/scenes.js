// Titel-Widget, Beiträge und Profil; die Szenen des Tages stehen in day.js.
// Reisende und Fahrten sind erfunden, die Bilder stehen auf der Lizenzseite.
"use strict";
(() => {
  const { W, H, say, num, clamp, mix, lin, nav, morph, letter, soft, Val, a, h, st, ic, pic, sign, gap, canvas, disc, Plan, Flap, Reveal, Fade, progress, status, navbar, corner, LOOK, VEH } = App;
  const C = () => App.C(), de = document.documentElement.lang === "de";
  const { RIDE, POSTS, PILOT, name, handle, hm } = Trip;
  const RAIL = "#646973", speed = (t) => Math.max(0, Math.round(118 + 22 * Math.sin(t / 5200) + 6 * Math.sin(t / 1700)));

  /* ---- Titel-Widget (PullTitle, ExpandedRide) ---- */
  class Title {
    constructor(ph, head, minute) {
      this.ph = ph; this.c = ph.clock; this.minute = minute; this.open = false; const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); this.rect = document.createElementNS(NS, "rect"); this.rect.setAttribute("pathLength", 1); svg.append(this.rect);
      this.el = h("div.tw", h("div.fill"), svg); this.w = new Val(this.c, 120); this.trace = new Val(this.c, 0); head.append(this.el); this.el.style.cursor = "pointer"; this.el.addEventListener("click", () => { this.taken = true; this.expand(); });
      this.c.each(() => { const w = this.w.v, t = this.trace.v; st(this.el, { width: w + "px" }); for (const [k, v] of Object.entries({ x: .5, y: .5, width: Math.max(0, w - 1), height: 43, rx: 13.5 })) this.rect.setAttribute(k, v); this.rect.style.strokeDasharray = `${t} 1`; this.rect.style.opacity = t > 0 ? 1 : 0; this.el.firstChild.style.opacity = clamp((t - .7) / .3); });
    }
    page(kind) {
      const f = (t, from, cls = "tl b6", o = {}) => new Flap(this.c, t, cls, { from, shown: false, ...o }), r = RIDE;
      const kids = { brand: () => [f("Gleisbuch", 0)], pilot: () => [new Fade(ic("AutoMode", 22, "var(--accent)"), 0), 8, f(say("header_autopilot"), .1)], line: () => [new Fade(sign(r.line, r.kind), 0), 8, f("→ " + r.to, .1, "tm b6")], speed: () => { this.kmh = f(String(speed(this.c.t)), .05); return [new Fade(ic("Speed", 20, "var(--muted)"), 0), 8, this.kmh, 5, f("km/h", .25, "ts mu")]; }, next: () => [new Fade(st(h("span.knob"), { "--k": RAIL, width: "10px", height: "10px" }), 0), 8, f(RIDE.stops[5].n, .05, "tm b6"), 8, f(hm(RIDE.stops[5].t + RIDE.stops[5].late), .3, "ts mu")], left: () => [f(String(Math.ceil(RIDE.end - this.minute())), 0), 5, f("min", .15, "ts mu"), 8, f(r.to, .25, "tm b6")] }[kind]();
      const el = h("div.page", kids.map((k) => typeof k === "number" ? gap(k) : k.el)), parts = kids.filter((k) => typeof k !== "number"); return { el, go: (p, out) => parts.forEach((k) => k.page(p, out)) };
    }
    async turn(kind) {
      const old = this.cur, id = this.id = {}, neu = this.page(kind); this.kind = kind; if (kind !== "speed") this.kmh = null; this.el.append(neu.el); neu.go(0); this.cur = neu;
      const pad = kind === "brand" ? 0 : 28, w = neu.el.offsetWidth + pad, grow = w > this.w.v; if (kind === "brand" ? this.trace.goal : !this.trace.goal) this.trace.to(kind === "brand" ? 0 : 1, 900, lin); this.w.to(w, 750, morph, grow ? 120 : 560);
      if (old) this.c.run(800, (p) => old.go(1 - p, true)).then(() => old.el.remove()); await this.c.run(1300, (p) => neu.go(p), lin, old ? 330 : 0); return id === this.id;
    }
    async tour() {
      await this.turn("brand"); await this.c.wait(1500); const seq = [["line", 1500], ["speed", 2200], ["left", 1300]]; let n = 0;
      for (;;) { for (const [k, ms] of seq) { while (this.open) await this.c.wait(300); await this.turn(k); await this.c.wait(ms); if (k === "left" && !this.taken) { await this.ph.tap?.(this.el); this.expand(); await this.c.wait(6000); if (this.open) { await this.ph.tap?.(this.boxEl); this.close(); } await this.c.wait(1700); } } if (++n % 2 === 0) { await this.turn("brand"); await this.c.wait(1800); } }
    }
    expand() {
      if (this.open || !this.cur) return; this.open = true; const { ph, c } = this, r = RIDE, parts = [], add = (x) => { parts.push(x); return x.el; }, T = (t, from, cls) => add(new Reveal(t, cls, from)), f = (el, from) => add(new Fade(el, from));
      const min = T(say("header_minutes", Math.ceil(RIDE.end - this.minute())), .1, "hm b6"), kmh = T(say("header_kmh", speed(c.t)), .2, "tm b6 tn"), red = (e) => st(e, { color: "var(--error)" });
      const halt = (s, i) => h("div.row", f(st(h("span.knob"), { "--k": i ? a(C().muted, .5) : RAIL, width: i ? "8px" : "10px", height: i ? "8px" : "10px" }), .2 + .06 * i), gap(10), T(s.n, .2 + .06 * i, i ? "bm grow" : "ts grow"), T(say("live_platform", s.gl), .25 + .06 * i, "lm mu"), gap(10), s.late ? red(T(hm(s.t + s.late), .28 + .06 * i, "ll")) : T(hm(s.t), .28 + .06 * i, "ll"));
      const bar = progress(ph, r, this.minute, RAIL, r.kind, 355), side = (...k) => st(h("div.col", k), { paddingBottom: "4px" });
      const inner = h("div.in", h("div.row", f(ic(VEH[r.kind], 18, "var(--muted)"), 0), gap(8), f(sign(r.line, r.kind), .03), gap(8), T("→ " + r.to, .08, "tm grow"), f(ic("AutoMode", 20, "var(--accent)"), .2)),
        st(h("div.row", min, gap(10), side(T(say("live_arrival", hm(RIDE.end)), .18, "ll"), red(T(`+3 ${say("header_delay")}`, .22, "lm"))), h("span.grow"), st(side(kmh, T(say("header_speed"), .24, "lm mu")), { alignItems: "flex-end" })), { alignItems: "flex-end" }),
        f(bar, .15), this.next().slice(0, 3).map(halt), T(say("header_tap_again"), .3, "ls mu mid"));
      const box = h("div.big", inner), small = this.cur.el.cloneNode(true), veil = h("div.veil"); box.append(small); small.classList.add("page"); this.veil = veil; this.boxEl = box; ph.stage.append(veil, box); const w0 = this.w.v, hh = inner.offsetHeight; parts.forEach((p) => p.page(0)); const m = this.m = new Val(c, 0), big = this.b = new Val(c, 0), s = this.s = new Val(c, 1); veil.style.pointerEvents = "auto";
      const off = c.each(() => { const v = m.v; st(box, { width: mix(w0, 387.43, v) + "px", height: mix(44, hh, v) + "px", borderRadius: mix(14, 26, v) + "px" }); veil.style.opacity = .45 * v; small.style.opacity = s.v; if (big.v !== this.was) { this.was = big.v; parts.forEach((p) => p.page(big.v, big.goal === 0)); } if (big.v >= 1 && Math.floor(c.t / 900) !== this.beat) { this.beat = Math.floor(c.t / 900); kmh.textContent = say("header_kmh", speed(c.t)); min.textContent = say("header_minutes", Math.ceil(RIDE.end - this.minute())); } });
      this.el.style.visibility = "hidden"; m.to(1, 1500, morph); s.to(0, 450, lin); big.to(1, 1500, lin, 450); this.done = () => { off(); box.remove(); veil.remove(); this.el.style.visibility = ""; this.open = false; };
      box.addEventListener("click", () => this.close()); veil.addEventListener("click", () => this.close());
    }
    next() { return RIDE.stops.filter((s) => s.t + s.late > this.minute()); }
    async close() { if (!this.open || this.b.goal === 0) return; this.b.to(0, 600, lin); this.s.to(1, 450, lin, 650); await this.m.to(0, 1100, morph, 250); this.done(); }
  }

  /* ---- Feed ---- */
  const ago = (m) => m < 60 ? (de ? `vor ${m} Minuten` : `${m} minutes ago`) : (de ? `vor ${Math.floor(m / 60)} Stunde${m < 120 ? "" : "n"}` : `${Math.floor(m / 60)} hour${m < 120 ? "" : "s"} ago`);
  function post(ph, p, up) {
    const c = p.c, ink = App.readable(c), live = p.run != null, body = h("div.halts" + (live ? ".live" : "")); st(body, { "--c": c, "--t": ink });
    const row = (s) => h("div.st", h("div.grow", h("p.tm.b6.one", s[0]), s[2] ? h("p.bs.mu", say("ride_platform", s[2])) : null), h("span.tm.tn", s[1])); body.append(row(p.from)); if (live) body.append(h("div.under", h("span.bs.b6.ac", say("ride_underway", p.left)))); body.append(row(p.to));
    if (live) { const run = h("i.run"), car = h("span.car", ic(VEH[p.kind])); body.append(run, car); ph.clock.each((t) => { const at = clamp(p.run + t / 900000), len = body.offsetHeight - 48; run.style.height = len * at + "px"; car.style.top = 24 + len * at - 11 + "px"; }); }
    const heart = h("span.heart" + (p.heart ? ".on" : ""), ic(p.heart ? "Favorite" : "FavoriteBorder")), likes = h("span.bs.mu", p.likes ? String(p.likes) : "");
    const card = h("div.gc.fcard", h("div.f1", ic(VEH[p.kind], 20, "var(--muted)"), sign(p.line, p.kind, p.kind === "s" || p.kind === "u" ? p.c : null), h("span.bs.mu.one.grow", p.op), h("span.dots", ic("MoreVert"))), body, h("div.f3", h("span.bs.mu.grow", say("ride_stats", p.km, p.min, p.pt)), likes, heart));
    const e = h("div.post", h("i.line"), h("div.who", pic(p.who), h("div", h("p.ts.b6", name(p.who)), h("p.bs.mu", `${handle(p.who)} · ${ago(p.ago)}`))), card); st(e, { "--c": c, "--up": up });
    if (p.with) { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), q = document.createElementNS(NS, "path"); s.setAttribute("width", 40); s.setAttribute("height", 48); q.setAttribute("d", "M3 8 Q3 25 19 26 H30"); q.setAttribute("fill", "none"); q.setAttribute("stroke", c); q.setAttribute("stroke-width", 3); s.append(q); e.append(h("div.with", s, pic(p.with), h("span.ll.mu", say("ride_with_one", name(p.with))))); }
    return { e, heart, like: () => { heart.classList.add("on"); heart.replaceChildren(ic("Favorite")); likes.textContent = p.likes + 1; const [ms, f] = App.spring(.4, 400); ph.clock.run(ms, (t) => { heart.style.transform = `scale(${.6 + .4 * f(t)})`; }); } };
  }
  const OWN = PILOT.rides;
  // Die Linie, die vom Titel in die Liste einbiegt.
  function leading(color) {
    const NS = "http://www.w3.org/2000/svg", lead = document.createElementNS(NS, "svg"), way = document.createElementNS(NS, "path"); lead.setAttribute("width", W); lead.setAttribute("height", 34); st(lead, { display: "block", overflow: "visible" }); way.setAttribute("d", `M${W / 2} -6 V0 Q${W / 2} 14.3 ${W / 2 - 16} 14.3 H43 Q27 14.3 27 30 V36`); way.setAttribute("fill", "none"); way.setAttribute("stroke", color); way.setAttribute("stroke-width", 6); way.setAttribute("pathLength", 1); lead.append(way);
    return { lead, way };
  }

  /* ---- Profil ---- */
  App.profile = (ph) => {
    const c = ph.clock, plan = new Plan(c, { exit: () => C().accent }), pp = h("div.pp"), F = (t, cls, from = 0, turn = 900) => { const f = new Flap(c, t, cls, { from, turn, shown: false }); f.show(500); return f.el; }; canvas(ph, 230, 230, (g, t) => plan.draw(g, t, 230), pp); pp.append(pic("me"));
    const track = st(h("div"), { position: "relative", height: "26px" }), grow = new Val(c, 0); canvas(ph, W - 72, 26, (g, t, w) => { App.flagBar(g, w, .2 * grow.v, 9); }, track); grow.to(1, 1500, nav, 700);
    const tile = (l, v) => h("div.gc", h("p.lm.mu", l), F(v, "hm b9")), rows = [h("div.cnt", h("span.bm", h("b", "48"), h("i.mu", say("profile_followers"))), h("span.bm", h("b", "52"), h("i.mu", say("profile_following")))),
      h("div.dist", h("p.lm.mu", say("profile_distance")), st(h("div.row", st(F(num(9315), "dm b9"), { color: "var(--accent)" }), gap(6), h("span.tl.ac", "km")), { alignItems: "baseline" }), h("p.bm.mu", say("profile_distance_compare", num(16.2, 1))), track, st(h("div.row.lm.mu", h("span", "Köln"), h("span", "Berlin")), { justifyContent: "space-between" }), h("p.lm.mu", say("profile_distance_next", 460, 17))),
      h("div.tiles", tile(say("stat_hours"), "142"), tile(say("stat_points"), "318"), tile(say("stat_rides"), "391"), tile(say("stat_likes"), "264"))];
    rows[0].querySelectorAll("i").forEach((e) => { e.style.fontStyle = "normal"; }); const box = h("div.prof", pp, h("div.mid", h("p.hm", name("me")), h("p.bm.mu", handle("me"))), rows);
    // Darunter die eigenen Fahrten, dieselben wie beim Autopiloten.
    const own = OWN.map((p, i) => post(ph, p, OWN[Math.max(0, i - 1)].c)), list = h("div.own", h("p.tl.b6", say("profile_own_posts")), leading(OWN[0].c).lead, own.map((p) => p.e)); box.append(list);
    const head = h("div.head", st(h("p.tl.b6", handle("me")), { position: "absolute", left: "16px", top: "15px" }), corner("Settings", true));
    ph.stage.append(h("div.fclip", box, head), status("14:47"), navbar(2), h("div.gest"));
    const move = (from, to, ms) => (ph.swipe?.(from - to, ms), c.run(ms, (p) => { box.style.transform = head.style.transform = `translateY(${-mix(from, to, p)}px)`; }, nav));
    (async () => { for (;;) { await c.wait(4200); const end = Math.max(0, box.offsetTop + box.offsetHeight + 110 - H); await move(0, 330, 1500); await c.wait(2200); await move(330, end, 1700); await c.wait(900); await ph.tap?.(own[1].heart); own[1].like(); await c.wait(3200); await move(end, 0, 1900); } })();
  };

  App.day = { Title, post };
})();
