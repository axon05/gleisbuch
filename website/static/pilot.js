// Der Autopilot, nachgebaut nach einer Aufnahme der App: oben das Netz, das mitfährt, darunter sein Satz und das, was er gerade weiß.
// Linien, Halte und Zeiten stehen in lines.js, die Sätze sind die der App.
"use strict";
(() => {
  const { W, say, clamp, mix, nav, lin, soft, h, st, ic, gap, a, Flap, Val, Way, disc, ring, seg, canvas, light } = App, { hand, enter } = App.kit, { Reveal } = App, T = Trip.PILOT, C = () => App.C(), TAU = Math.PI * 2;
  const root = () => getComputedStyle(document.documentElement), hue = (n) => root().getPropertyValue("--" + n).trim(), HX = W / 2, HY = 124;
  const GREEN = "green", RED = "red", BLUE = "blue", GOLD = "yellow";

  /* ---- Das Netz: Die Kamera bleibt bei dir, die Linien ziehen vorbei ---- */
  function net(ph, box, { own, lines = [], halts = [], from = 0, sure = 0, zoom = 1, radar = 0, hgt = 268 }) {
    const c = ph.clock, all = [own, ...lines].map((l) => ({ ...l, way: new Way(l.pts, 26), al: new Val(c, l.al ?? 1), tag: new Val(c, l.tag ? 1 : 0) }));
    const o = { own: all[0], lines: all.slice(1), pos: new Val(c, from), zoom: new Val(c, zoom), sure: new Val(c, sure), radar: new Val(c, radar), blind: new Val(c, 0), ping: new Val(c, 1), you: new Val(c, 1), other: null, was: from, tail: 0, eye: null };
    o.paint = canvas(ph, W, hgt, (g, t) => {
      const K = Object.fromEntries([GREEN, RED, BLUE, GOLD].map((n) => [n, hue(n)])), z = o.zoom.v, you = o.own.way.at(o.pos.v), eye = o.eye ?? you, col = K[o.own.color], bg = C().canvas, w = 11, dark = o.blind.v;
      o.tail += (clamp((o.pos.v - o.was) * 9, 0, 90) - o.tail) * .12; o.was = o.pos.v;
      g.save(); g.translate(HX, HY); g.scale(z, z); g.translate(-eye[0], -eye[1]);
      const stroke = (l, al) => { if (al < .02) return; l.way.stroke(g, 0, l.way.len, w * 1.6, bg, "round"); l.way.stroke(g, 0, l.way.len, w, a(K[l.color], al), "round"); if (al > .4) for (let n = 0; n < 2; n++) light(g, l.way.at(((t * .045 + n / 2 + (l.shift ?? 0)) % 1) * l.way.len), 4.6, al); };
      for (const l of o.lines) stroke(l, l.al.v * (1 - .85 * dark));
      if (o.sure.v > .01) o.own.way.stroke(g, 0, o.own.way.len, w * (1 + 2.6 * o.sure.v), a(col, .24 * o.sure.v), "round");
      stroke(o.own, o.own.al.v);
      // Im Tunnel: Wände, und statt eines Punkts ein weiches Stück Strecke.
      if (dark > .01) { const s = o.pos.v; for (const [d, al] of [[46, .2], [40, 1]]) { o.own.way.stroke(g, s - 260, s + 260, d, d === 46 ? a(C().ink, al * dark) : a(bg, dark)); } o.own.way.stroke(g, 0, o.own.way.len, w * 1.5, a(col, dark), "round"); }
      if (o.radar.v > .01) for (let n = 0; n < 3; n++) { const q = (t / 3.4 + n / 3) % 1; ring(g, ...you, 20 + 150 * q, 3, a(hue(GREEN), .55 * (1 - q) * o.radar.v)); }
      for (const [s, l] of halts) { const p = (l ? o.lines[l - 1] : o.own).way.at(s); disc(g, ...p, 13, bg); disc(g, ...p, 10, "#ffffff"); }
      if (o.other) { const p = o.other.way.at(o.other.pos.v); light(g, p, 9, o.other.al.v); }
      if (o.tail > 2) for (let n = 0; n < 12; n++) o.own.way.stroke(g, o.pos.v - o.tail * (n + 1.05) / 12, o.pos.v - o.tail * n / 12, w * .8, `rgba(255,255,255,${.7 * (1 - n / 12) * (1 - dark)})`);
      if (dark > .01) for (let n = 3; n; n--) { const half = (16 + 26 * dark) * n / 3; o.own.way.stroke(g, o.pos.v - half, o.pos.v + half, w * (1.5 - .25 * n), `rgba(255,255,255,${.34 * dark})`, "round"); }
      const p = o.ping.v; if (p > 0 && p < 1) ring(g, ...you, 16 + 170 * p, 10 * (1 - p), a(col, .9 * (1 - p)));
      const y = o.you.v * (1 - dark); if (y > .01) { disc(g, ...you, 21 + 2.4 * Math.sin(t * 4), a(o.sure.v > .5 ? col : hue(GREEN), .34 * y)); disc(g, ...you, 13.5, a(bg, y)); disc(g, ...you, 11, `rgba(255,255,255,${y})`); }
      g.font = '700 15px "Space Grotesk"'; g.textAlign = "center"; g.textBaseline = "middle";
      for (const l of all) { const v = l.tag.v * (1 - dark); if (!l.tag0 && l.tag0 !== 0 || v < .02) continue; const [x, yy] = l.way.at(l.tag0), tw = g.measureText(l.name).width + 18; g.globalAlpha = v; g.fillStyle = bg; g.beginPath(); g.roundRect(x - tw / 2 - 3, yy - 15, tw + 6, 30, 15); g.fill(); g.fillStyle = K[l.color]; g.beginPath(); g.roundRect(x - tw / 2, yy - 12, tw, 24, 12); g.fill(); g.fillStyle = "#07110c"; g.fillText(l.name, x, yy + 1); g.globalAlpha = 1; }
      g.restore();
      // Rundum läuft das Netz weich aus.
      g.globalCompositeOperation = "destination-in"; for (const [x, y1, s, e] of [[0, hgt, 0, .3], [W, 0, .12, .12]]) { const q = g.createLinearGradient(0, 0, x, y1); q.addColorStop(0, "transparent"); q.addColorStop(s || .06, "#000"); q.addColorStop(1 - e, "#000"); q.addColorStop(1, "transparent"); g.fillStyle = q; g.fillRect(0, 0, W + 2, hgt + 2); } g.globalCompositeOperation = "source-over";
    }, box);
    return o;
  }
  // Der Satz des Autopiloten: Der alte geht nach oben weg, der neue erscheint Buchstabe für Buchstabe. Statt Text gehen auch Teile mit einem Schild dazwischen.
  function voice(ph, box) {
    const el = h("div.vo"); let now = null; box.append(el);
    return (text, sub = "", tone = "") => { const c = ph.clock, old = now, bits = [text].flat().map((x) => typeof x === "string" ? new Reveal(x, "vw", 0) : { el: x, page() {} }), words = { page: (p) => bits.forEach((x) => x.page(p)) }; words.page(0); now = h("div.vo1" + tone, h("p.vt", bits.map((x) => x.el)), sub ? h("p.vs", sub) : null); el.append(now); const neu = now; neu.style.opacity = 0;
      if (old) c.run(260, (p) => { old.style.opacity = 1 - p; old.style.transform = `translateY(${-16 * p}px)`; }).then(() => old.remove());
      c.run(300, (p) => { neu.style.opacity = p; }, lin, old ? 170 : 0); return c.run(Math.min(950, 260 + 17 * [text].flat().join("").length), (p) => words.page(p), lin, old ? 170 : 0); };
  }
  const tag = (name, color) => st(h("span.pbd", name), { "--l": `var(--${color})` });
  // Eine Linie im Rennen: Schild, Ziel, Prozent und die Bahn mit dem weißen Punkt.
  function runner(ph, name, color, to, time, start) {
    const v = new Val(ph.clock, start), pc = h("span.rp"), i = h("i"), k = h("b"), el = st(h("div.run", h("div.row", tag(name, color), gap(14), h("div.grow", h("p.rt.one", to), h("p.ru", time)), pc), h("div.lane", i, k)), { "--l": `var(--${color})` });
    ph.clock.each(() => { const p = clamp(v.v / 100); pc.textContent = `${Math.round(v.v)} %`; i.style.width = k.style.left = p * 100 + "%"; });
    return { el, v, out: () => ph.clock.run(420, (p) => { el.style.opacity = 1 - p; el.style.transform = `translateX(${40 * p}px)`; }, nav) };
  }
  // Minuten bis zum Halt und die Linie dorthin.
  function minutes(ph, from, to, at, color, n, about = false) {
    const f = new Flap(ph.clock, String(n), "pmin", { direct: true }), pos = new Val(ph.clock, .05), knob = h("b"), run = h("i"), ab = h("span.pab", say("stage_about"));
    const el = st(h("div.pmx", h("div.row", ab, f.el, gap(14), h("p.pto", say("ride_until_next", to, at))), h("div.lane.lbig", run, h("u"), h("u.end"), knob), h("div.row.pends", h("span.grow", from), h("span", to))), { "--l": `var(--${color})` }); ab.style.display = about ? "" : "none";
    ph.clock.each(() => { run.style.width = knob.style.left = pos.v * 100 + "%"; }); return { el, set: (v) => f.set(String(v)), pos, about: (on) => { ab.style.display = on ? "" : "none"; el.classList.toggle("soft", on); } };
  }
  const okay = (icon, text) => h("div.pok", ic(icon, 24, "currentColor"), h("span", text));
  const page = (ph) => { const el = h("div.pil"), low = h("div.plow"); el.append(low); ph.stage.append(el); return { el, low, say: voice(ph, low) }; };
  // Eine Szene läuft in Schleife: aufbauen, spielen, ausblenden.
  const loop = (ph, scene) => { const c = ph.clock; (async () => { for (;;) { const p = page(ph); p.el.style.opacity = 0; c.run(380, (v) => { p.el.style.opacity = v; }); await scene(p, c); await c.run(420, (v) => { p.el.style.opacity = 1 - v; }); p.el.remove(); await c.wait(60); } })(); };
  const add = (c, low, kids, step = 90) => { low.append(...kids); enter(c, kids, step, 60); };

  /* ---- Die Linien rund um Düsseldorf Hbf; S11 und S6 beginnen auf derselben Strecke ---- */
  const START = [[70, 560], [70, 430], [205, 295], [205, 90], [330, -35], [330, -420]];
  const S11 = { name: T.first, color: GREEN, pts: START, tag0: 505, tag: true }, S6 = { name: "S6", color: RED, pts: [[70, 560], [70, 430], [205, 295], [205, 90], [205, -40], [60, -185], [60, -420]], tag0: 640, tag: true, shift: .3 };
  const RE1 = { name: "RE 1", color: GOLD, pts: [[-220, 230], [205, 230], [300, 230], [420, 110], [700, 110]], tag0: 545, tag: true, shift: .5 }, RE5 = { name: "RE 5", color: BLUE, pts: [[-160, -60], [120, 230], [205, 230], [310, 335], [310, 640]], tag0: 150, tag: true };
  const HUB = new Way(START, 26).near(205, 230);

  /* ---- Öffnen: Logo und Schriftzug erscheinen direkt auf dem Netz, aus dem Logo wird der Autopilot und sein Name kommt dahinter. Erst beim Weiterscrollen fliegen sie nach oben links in die Ecke. ---- */
  function hello(ph) {
    const c = ph.clock, brand = document.querySelector(".brand"), corner = (on) => { for (const e of brand?.children ?? []) e.style.opacity = on ? "" : 0; }; const room = () => scrollY <= 4 && brand && ph.host.clientWidth; corner(!room());
    const mid = (r) => [r.left + r.width / 2, r.top + r.height / 2];
    // Fahrkurve: sanft los, zügig durch, lang ausrollen. land federt am Ende etwas nach.
    const ride = (p) => p < .3 ? 2.45 * p * p / .5635 : 1 - (1 - p) ** 3 / .5635, land = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
    // Ein Bogen: erst nach rechts aus der Ecke, leicht über das Ziel hinaus, dann von oben hinein. Setzt e so, dass sein Teil part genau auf dem Vorbild in der Ecke liegt (p = 0) oder an seinem Platz (p = 1).
    const path = (e, part, model) => { const o = mid(e.getBoundingClientRect()), r = part.getBoundingClientRect(), m = mid(r), k = e.getBoundingClientRect().width / e.offsetWidth; return (p) => { const b = model.getBoundingClientRect(), z = b.width / r.width, t = mid(b), x = (t[0] - o[0] - z * (m[0] - o[0])) / k, y = (t[1] - o[1] - z * (m[1] - o[1])) / k; e.style.transform = p < 1 ? `translate(${x * (1 - p) * (1 - 1.36 * p)}px, ${y * (1 - p * p)}px) rotate(${11 * Math.sin(Math.PI * p)}deg) scale(${mix(z, 1, p)})` : ""; }; };
    (async () => { for (;;) {
      const img = h("img"), logo = h("div.hlogo", img), auto = h("div.hauto", ic("AutoMode", 120, "#07110c")), word = h("span", "Gleisbuch"), more = h("b", " Autopilot"), name = h("p.hname", word, more), el = h("div.pil.hello", name, logo, auto); img.src = `${App.IMG}/icon.svg`; img.alt = ""; ph.stage.append(el); auto.style.opacity = 0; const wide = more.offsetWidth; more.style.width = 0; more.style.opacity = 0; el.style.opacity = 0;
      // Wechsel: Was kommt, wächst und federt kurz nach. Was geht, zieht sich zurück. back = zurück zum App-Logo.
      const turn = (p, back = false) => { const q = nav(p), on = back ? 1 - q : q; logo.style.opacity = clamp(1 - on * 1.6); auto.style.opacity = clamp((on - .25) / .5); logo.style.transform = `scale(${back ? .6 + .4 * land(p) : 1 - .4 * q})`; auto.style.transform = `scale(${back ? 1 - .5 * q : .5 + .5 * land(p)}) rotate(${-180 * (1 - on)}deg)`; more.style.opacity = on; more.style.width = wide * clamp(on * 1.15) + "px"; };
      const paths = () => [path(logo, img, brand.children[0]), path(name, word, brand.children[1])], away = () => scrollY > 24;
      await c.wait(250); while (!room()) { corner(true); await c.wait(80); } // ganz kleine Handys: kein Platz, das Logo bleibt in der Ecke
      if (brand.children[0].style.opacity !== "0") { await c.run(180, (p) => { for (const e of brand.children) e.style.opacity = 1 - p; }, lin); corner(false); }
      el.style.opacity = 1; await c.run(900, (p) => { const q = clamp((p - .15) / .85); logo.style.opacity = clamp(p * 5); logo.style.transform = `scale(${.4 + .6 * land(p)})`; name.style.opacity = clamp(q * 3); name.style.transform = `translateY(${18 * (1 - land(q))}px)`; }, lin); name.style.transform = ""; await c.wait(900);
      // Solange man oben bleibt, wechseln sich App und Autopilot ab. „Autopilot“ steht nur da, wenn auch sein Zeichen zu sehen ist.
      const hold = async (ms) => { for (let t = 0; t < ms && !away(); t += 60) await c.wait(60); }; let on = false, a1, a2;
      while (!away()) {
        await c.run(1000, (p) => turn(p), lin); on = true; c.run(3400, (p) => { auto.firstChild.style.transform = `rotate(${360 * p}deg)`; }, nav); await hold(4600); if (away()) break;
        await c.run(900, (p) => turn(p, true), lin); on = false; await hold(2600);
      }
      if (on) await c.run(240, (p) => turn(p, true), lin); logo.style.transform = ""; [a1, a2] = paths(); await c.run(760, (p) => { a1(1 - ride(clamp(p * 1.15))); a2(1 - ride(clamp(p * 1.15 - .15))); }, lin); corner(true); el.remove();
    } })();
  }

  /* ---- Startseite: Knopf halten, und das Netz schießt auf ---- */
  function start(ph) {
    const c = ph.clock; loop(ph, async (p) => {
      p.low.remove(); const n = net(ph, p.el, { own: { ...S11, tag: false }, lines: [{ ...S6, tag: false }, { ...RE1, tag: false }, { ...RE5, tag: false }], from: HUB, zoom: .9, halts: [[HUB]] }); n.you.v = 0; n.paint.cv.style.opacity = 0;
      const rows = [["MyLocation", "detect"], ["DirectionsTransit", "checkin"], ["NotificationsActive", "ask"]].map(([i, k]) => h("div.pf", h("span.knob"), h("span.pfi", ic(i, 24)), h("p", say("autopilot_feature_" + k))));
      const fill = h("i"), btn = h("div.phold", fill, ic("AutoMode", 28), h("span", say("autopilot_hold_start"))), main = h("div.pst", h("p.ptitle2", say("header_autopilot")), h("p.vs", say("autopilot_tagline")), h("div.pfs", rows), btn); p.el.append(main); enter(c, [...main.children], 90, 80);
      await c.wait(1700); await ph.tap(btn); btn.classList.add("down"); await c.run(1000, (v) => { fill.style.width = v * 100 + "%"; btn.classList.toggle("full", v > .5); }, lin);
      n.ping.v = 0; n.ping.to(1, 900, nav); c.run(420, (v) => { main.style.opacity = 1 - v; main.style.transform = `scale(${1 + .25 * v})`; }, nav); c.run(700, (v) => { n.paint.cv.style.opacity = v; }); n.zoom.to(1.7, 520, nav); n.you.to(1, 500); n.radar.to(1, 900); await c.wait(520); n.zoom.to(1, 1100, nav);
      const low = h("div.plow"); p.el.append(low); const tell = voice(ph, low); await tell(say("say_waiting"), say("say_listening")); await c.wait(3000);
    });
  }

  /* ---- Suchen: Mit jedem Kilometer fallen die falschen raus ---- */
  function detect(ph) {
    loop(ph, async (p, c) => {
      const n = net(ph, p.el, { own: S11, lines: [S6, RE1, RE5], halts: [[HUB]], from: HUB, radar: 1 });
      p.say(say("say_detecting"), say("autopilot_departed", "Düsseldorf Hbf", "08:12"));
      const r = [runner(ph, "S11", GREEN, "Köln Hbf", "08:12", 34), runner(ph, "S6", RED, "Köln Hbf", "08:14", 33), runner(ph, "RE 1", GOLD, "Aachen Hbf", "08:11", 33)]; add(c, p.low, r.map((x) => x.el)); await c.wait(900);
      n.pos.to(n.pos.v + 330, 5200, soft); const set = (v, ms = 900) => r.forEach((x, i) => x.v.to(v[i], ms, nav));
      n.lines[2].al.to(.14, 900); n.lines[2].tag.to(0, 500); set([42, 41, 17]); await c.wait(1100); set([49, 47, 4]); n.lines[1].al.to(.14, 900); n.lines[1].tag.to(0, 500); await c.wait(900); r[2].out(); await c.wait(500);
      set([58, 42, 0]); await c.wait(900); set([84, 16, 0]); n.lines[0].al.to(.14, 900); n.lines[0].tag.to(0, 500); await c.wait(800); set([95, 5, 0]); n.sure.to(1, 700, nav); n.radar.to(0, 500); await c.wait(500); r[1].out(); n.ping.v = 0; n.ping.to(1, 1000, nav);
      p.say(say("say_recognized", "S11")); await c.wait(2400);
    });
  }

  /* ---- Einchecken: Der Satz, der Haken, dann läuft die Fahrt ---- */
  function checkin(ph) {
    loop(ph, async (p, c) => {
      const n = net(ph, p.el, { own: S11, lines: [{ ...S6, al: .14, tag: false }, { ...RE1, al: .14, tag: false }], halts: [[HUB], [HUB + 250]], from: HUB + 30, sure: 1, zoom: 1.25 }); n.pos.to(HUB + 420, 8200, soft);
      p.say(say("say_recognized", "S11")); await c.wait(1300); p.say(say("say_checking_in")); await c.wait(1100); n.ping.v = 0; n.ping.to(1, 1000, nav);
      const ok = okay("CheckCircle", say("finale_checked_in")), m = minutes(ph, "Düsseldorf Hbf", "Köln Hbf", "09:04", GREEN, 52); p.say(say("say_checked_in")); add(c, p.low, [ok, m.el], 160); m.pos.to(.3, 5200, soft, 400);
      for (const v of [51, 50, 49, 48]) { await c.wait(1050); m.set(v); } await c.wait(900);
    });
  }

  /* ---- Zwei Züge auf einer Strecke ---- */
  function twins(ph) {
    const A = { name: T.first, color: GREEN, pts: [[198, 700], [198, 60], [198, -700]], tag0: 700, tag: true }, B = { name: T.twin, color: RED, pts: [[212, 700], [212, 60], [390, -118], [390, -500]], tag0: 760, tag: true, shift: .4 };
    loop(ph, async (p, c) => {
      const n = net(ph, p.el, { own: A, lines: [B], halts: [[330], [560]], from: 260, radar: .7 }); n.pos.to(760, 6600, soft); n.zoom.to(1.15, 3000, soft);
      p.say(say("autopilot_which_train")); const x = runner(ph, "S11", GREEN, "Köln Hbf", "08:12", 52), y = runner(ph, "S8", RED, "Mönchengladbach Hbf", "08:13", 48); add(c, p.low, [x.el, y.el]);
      for (const v of [51, 55]) { await c.wait(800); x.v.to(v, 600, nav); y.v.to(100 - v, 600, nav); } await c.wait(900); x.v.to(86, 900, nav); y.v.to(14, 900, nav); n.lines[0].al.to(.18, 900); await c.wait(1000);
      p.say(say("say_not_this", "S8")); x.v.to(98, 700, nav); y.v.to(2, 700, nav); n.sure.to(1, 700, nav); n.radar.to(0, 400); n.lines[0].tag.to(0, 500); n.ping.v = 0; n.ping.to(1, 1000, nav); await c.wait(500); y.out(); await c.wait(1000);
      // Das Schild löst sich aus der Zeile, fliegt im Bogen in den Satz und rastet dort ein.
      const slot = tag("S11", GREEN), old = x.el.querySelector(".pbd"), fly = tag("S11", GREEN), o = p.el.getBoundingClientRect(), k = o.width / W, at = (e) => { const q = e.getBoundingClientRect(); return [(q.left + q.width / 2 - o.left) / k, (q.top + q.height / 2 - o.top) / k, q.width / k]; }; slot.classList.add("slot"); slot.style.visibility = "hidden";
      const from = at(old); p.say(document.documentElement.lang === "de" ? ["In ", slot, " eingecheckt"] : ["Checked in to ", slot]); const to = at(slot), big = to[2] / from[2]; fly.classList.add("fly"); p.el.append(fly); old.style.visibility = "hidden"; x.out();
      await c.run(820, (v) => { const e = soft(v), u = 1 - e; fly.style.transform = `translate(-50%, -50%) translate(${u * u * from[0] + 2 * u * e * (from[0] - 14) + e * e * to[0]}px, ${u * u * from[1] + 2 * u * e * (to[1] - 34) + e * e * to[1]}px) rotate(${-9 * Math.sin(Math.PI * e)}deg) scale(${mix(1, big, e) * (1 + .16 * Math.sin(Math.PI * e))})`; }, lin);
      fly.remove(); slot.style.visibility = ""; n.ping.v = 0; n.ping.to(1, 1000, nav); const [ms, f] = App.spring(.45, 420); c.run(ms, (t) => { slot.style.transform = `scale(${1.22 - .22 * f(t)})`; }); x.el.remove(); y.el.remove(); add(c, p.low, [okay("CheckCircle", "Köln Hbf, 09:04")]); await c.wait(2600);
    });
  }

  /* ---- Tunnel: Was er schätzt, ist weich und heißt „ca.“ ---- */
  function tunnel(ph) {
    loop(ph, async (p, c) => {
      const n = net(ph, p.el, { own: { ...S11, tag: false }, lines: [{ ...S6, al: .5, tag: false }, { ...RE1, al: .5, tag: false }], halts: [[HUB]], from: HUB - 20, sure: 1, zoom: 1.2 }), m = minutes(ph, "Köln-Nippes", "Köln Hbf", "09:04", GREEN, 7); m.pos.v = .2;
      n.pos.to(HUB + 400, 8600, soft); m.pos.to(.85, 8600, lin); p.say(say("say_checked_in")); add(c, p.low, [m.el]); await c.wait(1500);
      n.blind.to(1, 900, nav); m.about(true); p.say(say("say_tunnel")); for (const v of [6, 5, 4]) { await c.wait(1250); m.set(v); } await c.wait(500);
      n.blind.to(0, 800, nav); m.about(false); m.set(3); n.ping.v = 0; n.ping.to(1, 1000, nav); await p.say(say("say_back")); await c.wait(2300);
    });
  }

  /* ---- Umsteigen: Die eine Linie geht, die nächste kommt ---- */
  function change(ph) {
    const old = { name: T.first, color: GREEN, pts: [[205, 700], [205, 230], [90, 115], [90, -300]], tag0: 380, tag: true }, next = { name: T.next, color: BLUE, pts: [[-200, 635], [205, 230], [330, 105], [330, -420]], tag0: 700, tag: true };
    loop(ph, async (p, c) => {
      const n = net(ph, p.el, { own: old, lines: [next, { ...RE1, al: .5, tag: false }], halts: [[470]], from: 230, sure: 1 }); n.lines[0].tag.v = 0; n.lines[0].al.v = .5;
      p.say(say("say_changing", "Köln Hbf")); await n.pos.to(470, 2300, nav); await c.wait(500); p.say(say("say_waiting_next")); n.radar.to(1, 500); n.sure.to(0, 700); n.lines[0].al.to(1, 700); n.lines[0].tag.to(1, 500);
      const r = runner(ph, "RE 5", BLUE, "Koblenz Hbf", "09:14", 22), q = runner(ph, "RE 1", GOLD, "Hamm (Westf)", "09:11", 24); add(c, p.low, [r.el, q.el]); await c.wait(1500);
      // Ab hier bist du auf der neuen Linie.
      p.el.querySelector("canvas").remove(); const m = net(ph, p.el, { own: next, lines: [{ ...old, al: .3, tag: false }, { ...RE1, al: .5, tag: false }], halts: [[new Way(next.pts, 26).near(205, 230)]], from: new Way(next.pts, 26).near(205, 230), radar: 1 }); p.el.prepend(m.paint.cv);
      m.pos.to(m.pos.v + 300, 4200, soft); r.v.to(71, 1300, nav); q.v.to(18, 1300, nav); await c.wait(1300); r.v.to(96, 900, nav); q.v.to(3, 900, nav); m.sure.to(1, 700, nav); m.radar.to(0, 400); m.ping.v = 0; m.ping.to(1, 1000, nav); await c.wait(400); q.out(); p.say(say("say_recognized", "RE 5")); await c.wait(2500);
    });
  }

  /* ---- Aussteigen: Dein Zug fährt weiter, du nicht ---- */
  function exit(ph) {
    const line = { name: T.next, color: BLUE, pts: [[205, 800], [205, 100], [320, -15], [320, -500]], tag0: 640, tag: true };
    loop(ph, async (p, c) => {
      const n = net(ph, p.el, { own: line, lines: [{ ...RE1, al: .4, tag: false }, { ...S6, al: .3, tag: false, pts: [[-200, 300], [60, 40], [600, 40]] }], halts: [[570]], from: 380, sure: 1, zoom: 1.15 }); p.say(say("live_next"), T.exit); await n.pos.to(570, 1800, nav); await c.wait(350);
      n.other = { way: n.own.way, pos: new Val(c, 575), al: new Val(c, 1) }; n.other.pos.to(1000, 3800, (v) => v * v); n.other.al.to(0, 900, lin, 2300); p.say(say("say_checking_exit"));
      const why = ["exit_walking", "exit_steps", "exit_vehicle_left"].map((k) => okay("CheckCircle", say("autopilot_" + k))), list = h("div.pwhy", why); p.low.append(list); enter(c, why, 620, 300); await c.wait(2600);
      n.sure.to(.2, 700); n.ping.v = 0; n.ping.to(1, 1000, nav); await c.run(250, (v) => { list.style.opacity = 1 - v; }); list.remove(); p.say(say("say_left", T.exit)); const m = [["Bonn Hbf", "09:36", true], ["Bonn-Bad Godesberg", "09:41"]].map(([s, t, on]) => h("div.popt" + (on ? ".hit" : ""), h("span.knob"), h("p.grow", s), h("span", t)));
      await c.wait(1100); add(c, p.low, [h("p.vs.pq", say("review_note", T.exit)), ...m]); await c.wait(3200);
    });
  }

  /* ---- Logbuch: was er entschieden hat und woran ---- */
  function log(ph) {
    loop(ph, async (p, c) => {
      p.low.remove(); const n = new Flap(c, "2", "plogn", { shown: false }); n.show(300);
      const row = (color, name, to, l1, l2, at) => st(h("div.plr", h("span.knob"), h("div.grow", h("div.row", tag(name, color), gap(12), h("p.rt.one.grow", to), h("span.ru", at)), h("p.plt", ic("CheckCircle", 20, "var(--accent)"), h("span", l1)), h("p.plt", ic("CheckCircle", 20, "var(--accent)"), h("span", l2)))), { "--l": `var(--${color})` });
      const list = h("div.plog", h("p.ptitle2", say("log_title")), h("div.row.plh", n.el, h("p.vs", `${say("log_rides")}, ${say("log_right")}`)), h("div.plrs", row(GREEN, "S11", "Köln Hbf", say("log_sure", 95), say("log_moves"), "08:12"), row(BLUE, "RE 5", T.exit, say("log_sure", 96), say("log_left"), "09:14"))); p.el.append(list);
      enter(c, [...list.children].slice(0, 2), 120, 60); enter(c, [...list.querySelectorAll(".plr")], 520, 500); enter(c, [...list.querySelectorAll(".plt")], 360, 900); await c.wait(6500);
    });
  }

  /* ---- Finale: Die ganze Reise als eine Linie, die Zahlen klappen auf ---- */
  function done(ph) {
    loop(ph, async (p, c) => {
      p.low.remove(); const G = new Way([[60, 40], [60, 86], [140, 150], [205, 150]], 22), B = new Way([[205, 150], [262, 150], [345, 232]], 22), grow = new Val(c, 0), way = h("div.pway"); p.el.append(way);
      canvas(ph, W, 270, (g, t) => { const v = grow.v * 2, L = [hue(GREEN), hue(BLUE)]; [G, B].forEach((m, i) => { const q = clamp(v - i); if (!q) return; m.stroke(g, 0, m.len * q, 30, a(L[i], .2), "round"); m.stroke(g, 0, m.len * q, 12, L[i], "round"); }); g.font = '700 17px "Space Grotesk"'; g.fillStyle = C().ink; g.textBaseline = "middle";
        [[60, 40, "Düsseldorf Hbf", 0, 1], [205, 150, "Köln Hbf", 1, 0], [345, 232, T.exit, 2, -1]].forEach(([x, y, s, at, side]) => { const o = clamp((v - at + .12) / .12); if (!o) return; g.globalAlpha = o; disc(g, x, y, 13, C().canvas); disc(g, x, y, 10, "#fff"); g.fillStyle = C().ink; g.textAlign = side > 0 ? "left" : side < 0 ? "right" : "center"; g.fillText(s, x + 24 * side, side ? y : y - 32); g.globalAlpha = 1; });
        if (v < 2) light(g, v < 1 ? G.at(G.len * v) : B.at(B.len * (v - 1)), 9); else light(g, ((t * .4) % 1) < .5 ? G.at(G.len * ((t * .8) % 1)) : B.at(B.len * ((t * .8) % 1)), 6); }, way);
      const [X, R] = T.rides.slice().reverse(), stop = (n, at) => h("div.pfl", h("span.knob"), h("p.grow", n), h("span.ru", at)), leg = (r, color) => st(h("div.pfr", tag(r.line, color), h("span", say("finale_checked_in"))), { "--l": `var(--${color})` });
      const title = h("p.vt", say("finale_title")), list = [stop(X.from[0], X.from[1]), leg(X, GREEN), stop(X.to[0], X.to[1]), leg(R, BLUE), stop(R.to[0], R.to[1])], main = h("div.pdone", title, h("div.pfl0", list)); p.el.append(main); enter(c, [title], 0, 900); enter(c, list, 330, 1100); await grow.to(1, 2600, nav, 200); await c.wait(4200);
    });
  }

  /* ---- Selbst fahren: Startseite und Profil sind Tabs, das Plus öffnet darüber das Einchecken ---- */
  function self(ph) {
    loop(ph, async (p, c) => {
      p.low.remove(); const home = h("span.pn1.on", ic("Home", 40)), plus = h("span.pn1", ic("Add", 40)), me = h("span.pn1", App.pic("me", "ava.pnm")), auto = h("span.pna", ic("AutoMode", 44, "#07110c")), bar = h("div.pnav", h("div.pn", home, plus, me), auto); p.el.append(bar); enter(c, [...bar.children], 140, 100);
      const tab = async (el) => { await ph.tap(el); [home, me].forEach((x) => x.classList.toggle("on", x === el)); await c.wait(800); };
      await c.wait(900); await tab(me); await tab(home); await ph.tap(plus);
      // Aus dem Plus wächst der Bildschirm zum Einchecken, die Leiste geht weg.
      const rows = Trip.BOARD.slice(0, 4).map(([line, kind, to, at, gl, min]) => h("div.dep2", h("div.gc", App.sign(line, kind), h("div.grow", h("p.tm.b6.one", to), h("p.bs.mu", `${at} · ${say("checkin_platform", gl)}`)), h("span.tm.b6.ac", say("checkin_minutes", min)))));
      const open = h("div.popen", h("p.vt", say("checkin_where_on")), h("p.pat", ic("MyLocation", 24, "var(--accent)"), h("span", Trip.RIDE.stops[0].n)), h("div.deps", rows)), q = plus.getBoundingClientRect(), o = p.el.getBoundingClientRect(), z = o.width / W, x = (q.left + q.width / 2 - o.left) / z, y = (q.top + q.height / 2 - o.top) / z; p.el.append(open);
      c.run(420, (v) => { bar.style.opacity = 1 - v; }, nav, 120); enter(c, [...open.children].slice(0, 2), 110, 260); enter(c, rows, 110, 480);
      await c.run(760, (v) => { open.style.clipPath = v < 1 ? `circle(${30 + 700 * v}px at ${x}px ${y}px)` : ""; }, nav); await c.wait(3200);
    });
  }

  const SCENES = { hello, start, detect, pcheckin: checkin, twins, tunnel, change, exit, log, done, self };
  document.querySelectorAll(".demo[data-demo]").forEach((e) => { const s = SCENES[e.dataset.demo]; if (s) new App.Phone(e, (ph) => { hand(ph); return s(ph); }); });
})();
