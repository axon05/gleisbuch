// Die Startseite als Film, wie der Vorspann in der App: ein Liniennetz, eine Kamera, eine Fahrt. Scrollen fährt den Zug.
// Einheit der Karte: 1 = Breite eines Handys, y nach unten. Die eigene Linie führt nach oben.
(() => {
  const canvas = document.querySelector(".film"), scenes = [...document.querySelectorAll("[data-stop]")];
  if (!canvas || !scenes.length) return;
  const g = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => t * t * (3 - 2 * t), glide = (t) => t * t * t * (t * (6 * t - 15) + 10), part = (v, a, b) => clamp((v - a) / (b - a));

  // Aktualisieren beginnt wieder am Start. Nur wer mit „Zurück“ von einer anderen Seite kommt, landet, wo er war.
  history.scrollRestoration = "manual"; const back = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  addEventListener("pagehide", () => { try { sessionStorage.setItem("halt", scrollY); } catch {} });
  try { scrollTo({ top: back ? +sessionStorage.getItem("halt") || 0 : 0, behavior: "instant" }); } catch {}

  /* ---- Der Takt einer Fahrt, r läuft von 0 bis 1: Text geht, Kamera fährt, Text kommt ---- */
  const LEAVE = .28, COME = .74;
  // Sanft anfahren, lang ausbremsen. Rückwärts sucht back() die Stelle, an der es genauso aussieht.
  const cam = (r) => { const t = part(r, .06, .97); return glide(1 - (1 - t) ** 1.35); };
  const uncam = (e) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (cam(m) < e) a = m; else b = m; } return (a + b) / 2; };

  /* ---- Strecken ---- */
  // Linienzug mit runden Ecken, dazu eine Tabelle, um an jeder Länge den Ort zu kennen.
  function track(points, color, r = .09) {
    const pts = [points[0]];
    for (let i = 1; i < points.length - 1; i++) {
      const [a, p, b] = [points[i - 1], points[i], points[i + 1]];
      const cut = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
      const s = cut(a), e = cut(b);
      for (let t = 0; t <= 8; t++) { const u = t / 8, v = 1 - u; pts.push([v * v * s[0] + 2 * v * u * p[0] + u * u * e[0], v * v * s[1] + 2 * v * u * p[1] + u * u * e[1]]); }
    }
    pts.push(points.at(-1));
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const path = new Path2D(); pts.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p)));
    return { pts, at, path, color, length: at.at(-1) };
  }
  function pos(t, s) {
    s = clamp(s, 0, t.length); let lo = 0, hi = t.at.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t.at[m] <= s) lo = m; else hi = m; }
    const k = (s - t.at[lo]) / (t.at[hi] - t.at[lo] || 1), a = t.pts[lo], b = t.pts[hi];
    return [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  }
  function near(t, p) { let best = 0, d = 9; for (let s = 0; s <= t.length; s += .01) { const q = pos(t, s), e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; best = s; } } return best; }

  // Halte der Reise. Farben als Name: green, yellow, blue, red.
  const STOP = { hub: [0, 0], checkin: [.14, -2.4], twins: [-.2, -4.8], tunnel: [.1, -7.2], change: [.1, -9.6], exit: [-.1, -12.4] };
  // Danach der Tag mit der App: alle 2,4 ein Halt, abwechselnd links und rechts.
  const DAY = ["self", "board", "live", "everywhere", "home", "search", "profile", "more", "calm", "end"]; DAY.forEach((n, i) => { STOP[n] = [i === DAY.length - 1 ? 0 : i % 2 ? -.2 : .2 - .05 * (i % 3), -14.8 - 2.4 * i]; });
  const bends = []; ["exit", ...DAY].reduce((p, q) => { const [x, y] = STOP[p], [u] = STOP[q]; bends.push([x, y], [x, y - .7], [u, y - .7 - Math.abs(u - x)]); return q; }); bends.push(STOP.end);
  const LEGS = [
    track([[0, 3], [0, -.12], [.14, -.26], [.14, -.9], [-.14, -1.18], [-.14, -1.7], [.14, -1.98], [.14, -3], [-.2, -3.34], [-.2, -5.6], [.1, -5.9], STOP.change], "green"),
    track([STOP.change, [.1, -9.9], [.45, -10.25], [.45, -11], [-.1, -11.55], STOP.exit], "blue"),
    track(bends, "yellow"),
  ];
  const own = { pts: [], at: [], length: 0 };
  LEGS.forEach((t) => { t.from = own.length; t.pts.forEach((p, i) => { if (own.pts.length && !i) return; own.pts.push(p); own.at.push(t.from + t.at[i]); }); own.length += t.length; });
  const OTHERS = [
    track([[-4, .14], [-.24, .14], [-.1, 0], [4, 0]], "yellow"),
    track([[-3.2, -3.2], [.18, .18], [.18, 3]], "blue"),
    track([[-4, .34], [.24, .34], [4, -3.42]], "red"),
    track([[-4, -2.4], [4, -2.4]], "yellow"),
    track([[-4, -8.9], [-.6, -8.9], STOP.change], "blue"),
    track([STOP.change, [.1, -10.6], [-.9, -11.6], [-4, -11.6]], "green"),
    track([[-4, -9.6], [4, -9.6]], "red"),
    track([[4, -12.4], [-4, -12.4]], "red"),
    track([STOP.exit, [-.1, -12.7], [-.8, -13.4], [-.8, -19.3], [-.5, -19.6], [4, -19.6]], "blue"),
    track([[-4, -14.8], [4, -14.8]], "green"),
    track([[-4, -15.2], [-2.2, -15.2], [1.4, -18.8], [4, -18.8]], "red"),
    ...DAY.slice(3).flatMap((n, i) => { const y = STOP[n][1], c = ["red", "green", "blue"]; return i % 2 ? [track([[-4, y], [4, y]], c[i % 3])] : [track([[-4, y - .6], [-1.9, y - .6], [1.7, y - 4.2], [4, y - 4.2]], c[i % 3]), track([[-4, y], [4, y]], c[(i + 1) % 3])]; }),
  ];
  const TWIN = track([[4, 1.2], [.23, -2.57], [.23, -3.04], [-.11, -3.38], [-.11, -5.05], [.9, -6.06], [4, -6.06]], "red");
  const HALTS = [STOP.hub, [0, .34], [.18, .34], ...Object.values(STOP).slice(1)];
  OTHERS.forEach((t, i) => { t.grow = near(t, STOP.hub); t.first = i < 3; });
  LEGS[0].grow = near(LEGS[0], STOP.hub);
  // Diese Abfahrten stehen am Startbahnhof zur Wahl; nach und nach fallen sie raus.
  const CANDIDATES = [[Trip.PILOT.offers[0], "green", [.14, -.62], 35, 97], [Trip.PILOT.offers[1], "blue", [-.33, -.33], 28, 2], [Trip.PILOT.offers[2], "yellow", [.31, 0], 22, 1], [Trip.PILOT.offers[3], "red", [-.3, .34], 15, 0]];

  /* ---- Szenen: an welchem Halt, wie nah, und wo auf der Seite ---- */
  const list = scenes.map((e) => ({ e, name: e.dataset.scene, s: near(own, STOP[e.dataset.stop]), zoom: +(e.dataset.zoom ?? 1), dim: +(e.dataset.dim ?? 0), text: e.querySelector(".words"), pinned: e.classList.contains("pin"), head: e.querySelector("h2, h1"), last: e.lastElementChild }));
  let W, H, U, X, Y, narrow, C = {};
  function lay() {
    const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = canvas.clientHeight || innerHeight; narrow = W < 900 && W < H * 1.2;
    canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    U = narrow ? Math.min(W, H * .62) : Math.min(W * .5, H * .78); X = narrow ? W / 2 : W * .7; Y = narrow ? H * .3 : H * .5;
    // Am Handy steht das Logo im freien Platz zwischen Kopf und Überschrift, egal wie hoch der Browser ist.
    if (narrow) { const head = list[0].head; let top = 0; for (let x = head; x && x !== list[0].text; x = x.offsetParent) top += x.offsetTop; Y = clamp(top - Math.min(W * .9, H * .37) * .37 - 8, H * .13, H * .3); document.documentElement.style.setProperty("--hero-y", `${Y}px`); }
    for (const k of list) { const b = k.e.getBoundingClientRect(); k.top = b.top + scrollY; k.room = Math.max(1, b.height - H); if (k.pinned) k.over = Math.max(0, k.text.offsetHeight - innerHeight); }
  }
  const recolor = () => { const s = getComputedStyle(document.documentElement); for (const k of ["canvas", "ink", "green", "yellow", "blue", "red"]) C[k] = s.getPropertyValue("--" + k).trim(); const n = parseInt(C.canvas.slice(1), 16); C.light = (n >> 16) + ((n >> 8) & 255) + (n & 255) > 380; };
  // Wo die Fahrt bei dieser Scrollposition steht: Szene k, Fortschritt p im Halt, Fahrt r zum nächsten.
  function where(y) {
    let k = 0; while (k < list.length - 1 && y >= list[k + 1].top) k++;
    const a = list[k], p = clamp((y - a.top) / a.room), b = list[k + 1];
    return { k, p, r: b ? part(y, a.top + a.room, b.top) : 0 };
  }

  /* ---- Zeichnen ---- */
  const faded = (c, al) => c + Math.round(clamp(al) * 255).toString(16).padStart(2, "0");
  const T = .034;
  let flight = null, seen = {}, tail = 0, landed = -9, edge, speed = 0, time = 0, born = calm || scrollY > innerHeight * .5 ? 9 : 0, shown = scrollY;
  function line(path, color, wide, glow = 0, alpha = 1) {
    g.lineCap = g.lineJoin = "round"; g.globalAlpha = alpha;
    if (glow) { g.strokeStyle = faded(color, .22 * glow); g.lineWidth = wide * 3.2; g.stroke(path); }
    g.strokeStyle = C.canvas; g.lineWidth = wide * 1.6; g.stroke(path);
    g.strokeStyle = color; g.lineWidth = wide; g.stroke(path); g.globalAlpha = 1;
  }
  const disc = (p, r, c, al = 1) => { g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.arc(p[0], p[1], Math.max(0, r), 0, TAU); g.fill(); g.globalAlpha = 1; };
  const ring = (p, r, c, w, al = 1) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(p[0], p[1], Math.max(0, r), 0, TAU); g.stroke(); g.globalAlpha = 1; };
  const halt = (p, k = 1) => { disc(p, T * 1.35 * k, C.canvas); disc(p, T * 1.05 * k, "#ffffff"); if (C.light) ring(p, T * 1.05 * k, "#111111", T * .3); };
  function piece(t, a, b) { const p = new Path2D(); const n = Math.max(2, Math.ceil((b - a) / .02)); for (let i = 0; i <= n; i++) { const q = pos(t, mix(a, b, i / n)); i ? p.lineTo(...q) : p.moveTo(...q); } return p; }
  function lights(t, count, shift, alpha = 1) { if (calm) return; for (let v = 0; v < count; v++) { const p = pos(t, ((time * .1 / t.length + v / count + shift) % 1) * t.length); disc(p, T * .9, "#ffffff", .28 * alpha); disc(p, T * .32, "#ffffff", alpha); } }

  function draw(y) {
    const f = flight, { k, p, r } = f ?? where(y), a = list[k], b = f ? list[0] : list[k + 1] ?? a, e = cam(r), moving = Math.abs(b.s - a.s) > .01;
    const s = mix(f ? f.s : a.s, b.s, e), rush = moving || f ? Math.sin(e * Math.PI) : 0, open = soft(part(born, .2, 2.2)), is = (n) => (a.name === n ? 1 - r : 0) + (b.name === n && b !== a ? r : 0), inside = (n) => (a.name === n ? p : b.name === n ? 0 : k > list.findIndex((x) => x.name === n) ? 1 : 0);
    const you = pos(own, s), ahead = pos(own, s + .22), behind = pos(own, s - .22), eye = [mix(you[0], ahead[0], rush), mix(you[1], ahead[1], rush)];
    const turn = calm ? 0 : -Math.atan2(ahead[0] - behind[0], behind[1] - ahead[1]) * .5 * rush - .42 * (1 - open);
    const near1 = mix(f ? f.zoom : a.zoom, b.zoom, e), zoom = U * (near1 * (1 - (f ? .62 : .2) * rush) + 4 * (1 - open)); // unterwegs zieht die Kamera auf
    seen = { s, zoom: near1, dim: mix(f ? f.dim : a.dim, b.dim, e) };
    const leg = LEGS.findLast((t) => s > t.from + .01) ?? LEGS[0], mine = C[leg.color];
    g.fillStyle = C.canvas; g.fillRect(0, 0, W, H);
    const cos = Math.cos(turn) * zoom, sin = Math.sin(turn) * zoom, screen = ([x, z]) => [X + (x - eye[0]) * cos - (z - eye[1]) * sin, Y + (x - eye[0]) * sin + (z - eye[1]) * cos];
    g.save(); g.translate(X, Y); g.rotate(turn); g.scale(zoom, zoom); g.translate(-eye[0], -eye[1]);
    const dark = is("tunnel") * soft(clamp(inside("tunnel") * 5 + (a.name === "tunnel" ? 0 : 0))) , detect = inside("detect"), known = f ? 1 - e : k > 2 || (k === 2 && r > .5) ? 1 : soft(part(detect, .7, .95));

    // Das Netz wächst beim Öffnen aus dem Startpunkt.
    OTHERS.forEach((t, i) => {
      const w = t.first ? soft(part(born, .5 + i * .09, 2.4 + i * .09)) : 1; if (w <= 0) return;
      const out = t.first ? 1 - .75 * known * (1 - part(s, a.s, a.s + 9)) : 1;
      line(w < 1 ? piece(t, t.grow * (1 - w), mix(t.grow, t.length, w)) : t.path, C[t.color], T, 0, (1 - .92 * dark) * (t.first ? out : 1)); if (w >= 1) lights(t, Math.round(t.length / 1.2), i * .13, (1 - dark) * out);
    });
    // Der zweite Zug auf derselben Strecke. Ist die Frage entschieden, verblasst er.
    const other = 1 - .85 * soft(part(inside("twins"), .45, .8));
    line(TWIN.path, C[TWIN.color], T, 0, other * (1 - dark)); lights(TWIN, 6, .3, other * (1 - dark));
    // Die eigene Reise: Was erkannt ist, ist breit und leuchtet; der nächste Abschnitt wartet noch dünn.
    for (const t of [...LEGS].reverse()) {
      const w = t === LEGS[0] ? soft(part(born, .5, 2.4)) : 1, on = t === LEGS[0] ? known : soft(part(s, t.from - .02, t.from + .5)); if (w <= 0) continue;
      line(w < 1 ? piece(t, t.grow * (1 - w), mix(t.grow, t.length, w)) : t.path, C[t.color], T * (1 + .7 * on), on);
      if (w >= 1) lights(t, Math.round(t.length / 1.6), .4, 1 - dark);
    }
    const grown = part(born, 1.8, 2.6); if (grown > 0) HALTS.forEach((h) => { if (h !== STOP.tunnel) halt(h, grown); });

    // Tunnel: Wände links und rechts, das Netz ist weg, statt eines Punkts ein weiches Stück Strecke.
    if (dark > 0) {
      const wall = piece(own, near.tunnel - 1.5, near.tunnel + 1.5);
      g.globalAlpha = dark; g.lineCap = "round"; g.strokeStyle = faded(C.ink, .16); g.lineWidth = T * 13; g.stroke(wall); g.strokeStyle = C.canvas; g.lineWidth = T * 11.6; g.stroke(wall); g.globalAlpha = 1;
      line(wall, C.green, T * 1.7, 1, dark);
      const half = .1 + .34 * Math.sin(inside("tunnel") * Math.PI);
      for (let n = 3; n; n--) { g.globalAlpha = .3 * dark; g.strokeStyle = "#ffffff"; g.lineWidth = T * (3 - .5 * n); g.stroke(piece(own, s - half * n / 3, s + half * n / 3)); } g.globalAlpha = 1;
    }
    // Suchen: Wellen laufen von dir durchs Netz.
    const seek = is("detect") * (1 - known) * open; if (seek > .01) for (let n = 0; n < 3; n++) { const w = calm ? (n + 1) / 4 : (time / 3.6 + n / 3) % 1; ring(you, 1.2 * w, C.green, T * .5, .6 * (1 - w) * seek); }
    // Ausstieg: Der Zug fährt ohne dich weiter.
    const gone = inside("exit"); if (gone > 0 && gone < 1) { const q = pos(OTHERS[8], gone * gone * 4); disc(q, T * 2.2, C.blue, .35 * (1 - gone)); disc(q, T, "#ffffff", 1 - gone); }
    // Einchecken: Ein Ring läuft in der Farbe der Linie durchs Bild.
    const lit = inside("checkin"); if (is("checkin") > 0 && lit > 0 && lit < 1) ring(you, 1.6 * part(lit, 0, .6), C.green, T * 1.4 * (1 - part(lit, 0, .6)), .8);
    // Du, mit Lichtschweif.
    // Der Schweif wächst mit dem Tempo und läuft beim Halten aus.
    if (Math.abs(tail) > .02) { const N = 28; g.lineCap = "butt"; g.strokeStyle = "#ffffff"; g.lineWidth = T * 1.5; for (let n = 0; n < N; n++) { const q = [s - tail * n / N, s - tail * (n + 1.04) / N].map((x) => clamp(x, 0, own.length)); g.globalAlpha = .8 * (1 - (n + .5) / N) ** 1.8; g.stroke(piece(own, Math.min(...q), Math.max(...q))); } g.globalAlpha = 1; g.lineCap = "round"; }
    // Ankunft: Der Halt leuchtet kurz auf.
    const glow = part(time - landed, 0, 1.1); if (glow > 0 && glow < 1) ring(you, T * (2.2 + 9 * soft(glow)), mine, T * .8 * (1 - glow), .7 * (1 - glow));
    const held = holding, pulse = calm ? 1 : 1 + .12 * Math.sin(time * 6), up = part(born, 0, .5);
    disc(you, T * 2.5 * up * pulse * (1 + .5 * held), mine, .35 * (1 - .8 * dark)); if (C.light) disc(you, T * 1.5 * up, "#111111", 1 - dark); disc(you, T * 1.36 * up, "#ffffff", 1 - dark);
    if (held > 0) { g.strokeStyle = mine; g.lineWidth = T * .7; g.lineCap = "round"; g.beginPath(); g.arc(you[0], you[1], T * 3.6, -Math.PI / 2, -Math.PI / 2 + TAU * held); g.stroke(); }
    g.restore();

    // Schilder stehen aufrecht vor der Karte.
    const size = clamp(U * .034, 13, 24);
    const sign = (text, at, color, alpha, dy = 0) => {
      alpha *= Math.max(rush, 1 - part(seen.dim, .2, .9)); if (alpha < .02) return; const [x, z] = screen(at); g.globalAlpha = alpha; g.font = `700 ${size}px "Space Grotesk", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      const w = g.measureText(text).width + size * 1.3, h = size * 1.8; g.fillStyle = C.canvas; g.beginPath(); g.roundRect(x - w / 2 - 4, z - h / 2 - 4 + dy, w + 8, h + 8, 99); g.fill(); g.fillStyle = color; g.beginPath(); g.roundRect(x - w / 2, z - h / 2 + dy, w, h, 99); g.fill(); g.fillStyle = "#07110c"; g.fillText(text, x, z + size * .06 + dy); g.globalAlpha = 1;
    };
    const offers = is("detect") * open; CANDIDATES.forEach(([name, color, at, from, to], i) => { const q = soft(part(detect, .12 + .08 * i, .85)); if (i < 3 || !narrow) sign(`${name}  ${Math.round(mix(from, to, q))} %`, at, C[color], offers * (i ? 1 - .75 * soft(part(detect, .7, .95)) : 1)); });
    sign(Trip.PILOT.first, STOP.checkin, C.green, is("checkin") * part(lit, .1, .3), -size * 3.4);
    const w2 = Math.round(mix(52, 98, soft(part(inside("twins"), .1, .7)))); sign(`${Trip.PILOT.first}  ${w2} %`, [-.2, -5.12], C.green, is("twins")); sign(`${Trip.PILOT.twin}  ${100 - w2} %`, [.12, -5.28], C.red, is("twins") * other);
    sign(Trip.PILOT.next, [.27, -10.07], C.blue, is("change") * soft(part(inside("change"), .3, .6)));
    if (gone > .35 || is("exit") === 0) sign(Trip.PILOT.exit, STOP.exit, C.blue, is("exit") * part(gone, .35, .5), -size * 3.4);

    // Hinter dem Text wird es dunkel, damit man ihn lesen kann.
    const dim = seen.dim * (1 - .88 * rush); if (dim > 0) { g.globalAlpha = dim; g.fillStyle = C.canvas; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    // Auf dem Handy scrollt der Text der ruhigen Seiten über die Karte: Das Dunkel wandert mit ihm nach oben.
    let top = H * .57; if (narrow) for (const x of list) if ((x.name === "hero" ? scrollY < x.top + x.room + H * .3 : !x.pinned) && x.last.getBoundingClientRect().bottom > H * .15) { top = Math.min(top, x.head.getBoundingClientRect().top - 6); break; }
    edge = calm || edge === undefined ? top : edge + (top - edge) * .25;
    const veil = narrow ? g.createLinearGradient(0, edge - H * .13, 0, edge) : g.createLinearGradient(W * .4, 0, W * .56, 0);
    veil.addColorStop(0, narrow ? faded(C.canvas, 0) : C.canvas); veil.addColorStop(1, narrow ? C.canvas : faded(C.canvas, 0)); g.fillStyle = veil; g.globalAlpha = .94 * (1 - .9 * rush); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  }
  near.tunnel = near(own, STOP.tunnel);

  // Texte stehen fest im Fenster und blenden im Takt der Fahrt über. Vorführungen laufen nur, solange man sie sieht.
  const phones = [...(window.App?.phones ?? [])]; for (const x of list) if (x.pinned) x.phone = phones.find((q) => x.text.contains(q.host));
  const paint = (e, al, move = "") => { const key = al.toFixed(3) + move; if (e.key === key) return; e.key = key; e.style.opacity = al; e.style.visibility = al > 0 ? "" : "hidden"; e.style.transform = move; };
  const foot = document.querySelector(".foot"), top = document.querySelector(".top");
  function speak(y) {
    const { k, p, r } = flight ?? where(y), to = flight ? 0 : k + 1;
    list.forEach((x, i) => {
      const go = i === k ? soft(part(r, 0, LEAVE)) : 1, come = i === to ? soft(part(r, COME, 1)) : 0;
      if (!x.pinned) { if (flight || x.text0) { x.text0 = !!flight; paint(x.e, flight ? 1 - soft(part(r, 0, .2)) : 1); } return; }
      const al = calm ? +(i === (r > .5 ? to : k)) : Math.max(1 - go, come), on = al > 0;
      paint(x.text, al, calm ? "" : `translateY(${(come ? 1 - come : -go) * 44 - x.over * (i === k ? p : 0)}px)`);
      const q = x.phone; if (!q || calm) return;
      if (q.visible && !on && !q.frozen) requestIdleCallback?.(() => { if (!q.visible) q.start(); }, { timeout: 400 }); // beim nächsten Mal von vorn
      q.visible = on;
    });
    if (top && (flight || top.key)) paint(top, !flight ? 1 : flight.gone ? soft(part(r, COME, 1)) : 1 - soft(part(r, 0, .18)));
    if (foot && (flight || foot.key)) paint(foot, flight ? 1 - soft(part(r, 0, .2)) : 1);
  }

  /* ---- Mitfahren: Die Seite scrollt von selbst, bis jemand eingreift ---- */
  // Die Knöpfe am Rand fahren mit der Kamera zum nächsten oder vorigen Halt, in festem Takt.
  const RIDE = 3, PLAY = 2.8, plays = new Set();
  let trip = null; const steps = [...document.querySelectorAll(".jump button")], far = () => document.documentElement.scrollHeight - H;
  const goal = (i) => (i <= 0 ? 0 : Math.min(far(), list[i].top + (plays.has(list[i].name) ? list[i].room * .85 : 0)));
  // Der Halt, an dem man ist: der letzte, dessen Platz erreicht oder fast erreicht ist.
  const here = () => { let k = 0; list.forEach((x, i) => { if (scrollY >= (x.pinned ? x.top : goal(i)) - H * .1) k = i; }); return k; };
  // Eine Fahrt besteht aus Stücken: Weg von y nach y, Dauer, Kurve.
  function legs(from, to) {
    const y = shown, a = list[Math.min(from, to)], b = list[Math.max(from, to)], out = a.top + a.room, into = Math.min(b.top, far()), flat = !a.pinned || !b.pinned, r0 = clamp((y - out) / (into - out));
    const at = (r) => mix(out, into, r), c0 = cam(r0), full = Math.abs(a.s - b.s) < .01 ? 1.9 : RIDE; // am selben Halt bewegt sich nur die Kamera
    if (to > from) return [
      { from: Math.max(y, a.top), to: Math.max(y, out), s: plays.has(a.name) && y < out ? .25 : 0 },
      { s: full * (1 - .7 * r0), at: (t) => at(mix(r0, 1, r0 > .02 || flat ? soft(t) : t)) },
      { from: into, to: goal(to), s: plays.has(b.name) ? PLAY : 0, play: true },
    ];
    return [{ s: full * mix(.35, 1, r0), at: (t) => at(flat ? r0 * (1 - soft(t)) : uncam(c0 * (1 - cam(t)))) }];
  }
  const start = (i) => { const k = here(); trip = { i, leg: i, legs: legs(i > k ? i - 1 : i + 1, i), n: 0, at: 0 }; };
  function jump(by) {
    if (auto) halted(); const k = here();
    if (!by) { if (calm) return scrollTo(0, 0); if (flight || scrollY < 2) return; trip = null; const v = where(shown); flight = { k: v.k, p: v.p, r: 0, s: seen.s, zoom: seen.zoom, dim: seen.dim, at: 0, ms: clamp(2 + .13 * seen.s, 2.4, 5) }; return; }
    if (flight) return;
    const to = clamp((trip ? trip.i : k) + by, 0, list.length - 1);
    if (calm) return scrollTo(0, goal(to));
    if (trip) { trip.i = to; return; } // nochmal getippt: am Halt ohne Pause weiter
    if (to !== k) start(to);
  }
  function drive(dt) {
    let x = trip.legs[trip.n]; const more = trip.i !== trip.leg; trip.at += dt * (more ? 1.6 : 1);
    while (x && (trip.at >= x.s || (x.play && more))) { trip.at = Math.max(0, trip.at - x.s); shown = x.at ? x.at(1) : x.play && more ? x.from : x.to; x = trip.legs[++trip.n]; }
    if (x) shown = x.at ? x.at(trip.at / x.s) : mix(x.from, x.to, trip.at / x.s);
    speed = 0; scrollTo({ top: shown, behavior: "instant" });
    if (!x) { const { i, leg } = trip; trip = null; if (i !== leg) { const n = leg + Math.sign(i - leg); trip = { i, leg: n, legs: legs(leg, n), n: 0, at: 0 }; } }
  }
  // Wer zwischen zwei Halten aufhört zu scrollen, rollt in seiner Richtung bis zum Halt aus.
  let last = scrollY, way = 1, quiet = 0, finger = false;
  addEventListener("scroll", () => { if (trip || flight || auto) { last = scrollY; return; } if (scrollY !== last) way = Math.sign(scrollY - last); last = scrollY; quiet = 0; }, { passive: true });
  for (const [n, on] of [["touchstart", true], ["touchend", false], ["touchcancel", false]]) addEventListener(n, () => { finger = on; quiet = 0; }, { passive: true });
  function settle(dt) {
    quiet += dt; if (quiet < .28 || finger || press || Math.abs(shown - scrollY) > 2) return;
    const { k, r } = where(shown), a = list[k], b = list[k + 1]; if (!b || r <= .015 || r >= .985 || !a.pinned || !b.pinned) return;
    const on = way > 0 ? r > .1 : r > .9; trip = on ? { i: k + 1, leg: k + 1, legs: legs(k, k + 1).slice(0, 2), n: 1, at: 0 } : { i: k, leg: k, legs: legs(k + 1, k), n: 0, at: 0 };
  }
  steps.forEach((b) => b.addEventListener("click", () => jump(+b.dataset.by)));
  let auto = false, spot = 0, holding = 0, press = false;
  const button = document.querySelector(".hold"), stops = () => list.map((x) => x.top + x.room * .5);
  const depart = () => { auto = true; spot = scrollY; document.documentElement.classList.add("riding"); };
  const halted = () => { auto = false; document.documentElement.classList.remove("riding"); };
  for (const n of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(n, (x) => { if (x.target.closest?.(".jump")) return; trip = null; if (auto) halted(); }, { passive: true });
  if (button) {
    button.addEventListener("pointerdown", (x) => { x.stopPropagation(); press = true; button.classList.add("down"); });
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) button.addEventListener(n, () => { press = false; button.classList.remove("down"); });
    button.addEventListener("contextmenu", (x) => x.preventDefault());
    // Per Tastatur reicht einmal drücken; ohne Animationen geht es direkt zum nächsten Halt.
    button.addEventListener("click", (x) => { if (x.detail === 0) calm ? list[2].e.scrollIntoView() : depart(); });
  }
  const along = document.querySelector("[data-ride]"); if (along) along.addEventListener("click", (x) => { x.preventDefault(); calm ? list[1].e.scrollIntoView() : depart(); });

  // Die Kamera hängt an einer gedämpften Feder: Sie fährt weich an und rollt aus, statt jedem Ruck des Mausrads zu folgen.
  function follow(dt) {
    if (Math.abs(scrollY - shown) > H * 6) { speed = 0; return scrollY; }
    const w = 11; let y = shown; for (let n = 0; n < 4; n++) { speed += ((scrollY - y) * w * w - 2 * w * speed) * dt / 4; y += speed * dt / 4; } return y;
  }
  let before = performance.now(), rest = -1;
  function frame(now) {
    const dt0 = Math.min(250, now - before) / 1000, dt = Math.min(.05, dt0); before = now; time += dt; born += dt0;
    holding = clamp(holding + (press ? dt / .9 : -dt * 3)); if (holding >= 1 && press) { press = false; button.classList.remove("down"); navigator.vibrate?.(20); calm ? list[2].e.scrollIntoView() : depart(); }
    if (auto) {
      const { k, r } = where(spot), end = list.findIndex((x) => x.name === "done"), goal = list[end].top + list[end].room;
      spot += dt * (r > 0 ? H * .34 : list[k].room / (list[k].name === "start" ? 1.2 : 6.8)); // so lange, wie eine Vorführung braucht
      if (spot >= goal) { spot = goal; halted(); } scrollTo({ top: spot, behavior: "instant" });
    }
    if (flight) {
      const f = flight; f.at += dt; f.r = part(f.at, 0, f.ms); if (f.r > .2 && !f.gone) { f.gone = true; scrollTo({ top: 0, behavior: "instant" }); }
      shown = scrollY; speed = 0; if (f.r >= 1) { flight = null; landed = time; }
    } else if (trip) drive(dt); else if (!calm && !auto) settle(dt);
    if (steps.length) { const i = flight ? 0 : trip ? trip.i : here(); steps.forEach((b) => { b.disabled = i === (+b.dataset.by > 0 ? list.length - 1 : 0); }); }
    if (calm) shown = scrollY; else if (!trip && !flight) shown = follow(dt);
    const was = seen.s; draw(shown); speak(shown);
    // Tempo des Zugs für den Schweif, und der Moment der Ankunft.
    if (!calm && was !== undefined) tail += (clamp((seen.s - was) / Math.max(dt, .004) * .3, -.95, .95) - tail) * Math.min(1, dt * 9);
    const w = where(shown), stop = !flight && (w.r < .03 ? w.k : w.r > .97 ? w.k + 1 : -1); if (stop !== false && stop >= 0 && stop !== rest) { if (rest >= 0) landed = time; rest = stop; }
    if (!calm) requestAnimationFrame(frame);
  }
  const still = () => { lay(); frame(performance.now()); };
  document.documentElement.classList.add("on"); recolor(); lay();
  window.Film = { recolor: () => { recolor(); if (calm) still(); }, at: (y) => { born = 9; shown = y; quiet = -1e9; tail = 0; draw(y); speak(y); }, state: () => ({ shown, trip: !!trip, flight: !!flight, ...where(shown), s: seen.s, tail }) };
  addEventListener("resize", calm ? still : lay); const watch = new ResizeObserver(calm ? still : lay); watch.observe(document.body); for (const x of list) if (x.pinned) watch.observe(x.text);
  if (calm) { still(); addEventListener("scroll", still, { passive: true }); document.fonts?.ready.then(still); } else requestAnimationFrame(frame);
})();
