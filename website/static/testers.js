// Die Anmeldung: Ein Knopf wird an derselben Stelle zu Altersbestätigung, Adressfeld und Ticket.
// Bei jedem Schritt fährt ein Fahrzeug durch den Knopf: Bus, Zug, Fähre. Dahinter erscheint der nächste Schritt.
// Diese Seite selbst schickt und speichert nichts.
const START = 0, AGE = 1, MAIL = 2, DONE = 3;
const RIDES = [["bus", 1300], ["train", 1500], ["ferry", 1700]]; // Fahrzeug und Dauer in Millisekunden
const SPRING = "cubic-bezier(.3, 1.7, .5, 1)"; // schwingt kurz über das Ziel hinaus
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const COLORS = ["--yellow", "--blue", "--red", "--green"];

function confetti(form) {
  if (calm.matches) return;
  // Nicht über den Bildschirmrand hinaus, sonst wird die Seite auf dem Handy breiter.
  const wide = Math.min(260, form.querySelector(".join-hints").offsetWidth / 2);
  for (let i = 0; i < 48; i++) {
    const bit = document.createElement("i"), side = Math.random() * 2 - 1, up = 120 + Math.random() * 200;
    bit.className = "join-bit";
    bit.style.background = `var(${COLORS[i % 4]})`;
    form.querySelector(".join-hints").before(bit);
    bit.style.left = `${form.querySelector(".join-pill").offsetLeft + wide}px`;
    bit.animate([
      { transform: "translate(0, 0) rotate(0)", opacity: 1, easing: "cubic-bezier(.1, .8, .4, 1)" },
      { transform: `translate(${side * wide * .75}px, ${-up}px) rotate(${side * 400}deg)`, opacity: 1, offset: .4, easing: "cubic-bezier(.5, 0, .9, .6)" },
      { transform: `translate(${side * wide}px, ${140 - up / 4}px) rotate(${side * 900}deg)`, opacity: 0 },
    ], { duration: 1200 + Math.random() * 500, delay: 1950 }).finished.finally(() => bit.remove());
  }
}

for (const form of document.querySelectorAll(".join")) {
  const $ = q => form.querySelector(q), pill = $(".join-pill"), scene = $(".join-scene"), badge = $(".join-vehicle");
  const steps = [...pill.querySelectorAll("section")], hints = [...form.querySelectorAll(".join-hints p")];
  const mail = $('[type="email"]'), adult = $(".join-adult");
  let now = START, moving = [];

  // Das Fahrzeug fährt durch den Knopf. Links von seiner Mitte ist schon der neue Schritt zu sehen, rechts noch der alte.
  const ride = (from, to) => {
    moving.forEach(a => a.cancel());
    moving = [];
    if (calm.matches) return;
    const [name, duration] = RIDES[from], car = $(`.join-${name}`), wide = car.getBoundingClientRect().width;
    const end = $(".join-hints").offsetWidth + 80;
    // Der Bus parkt schon im Knopf: Er holt kurz Schwung und gibt dann Gas. Die anderen kommen von links herein.
    const path = from === START
      ? [{ x: 0, easing: "ease-in-out" }, { x: -9, offset: .2, easing: "cubic-bezier(.6, 0, .8, .6)" }, { x: end }]
      : [{ x: -wide - 40, easing: "cubic-bezier(.35, .15, .65, .85)" }, { x: end }];
    const along = draw => path.map(({ x, ...rest }) => ({ ...rest, ...draw(x) }));
    const middle = wide / 2 + (from === START ? 14 : 0), timing = { duration, fill: "backwards" };
    scene.dataset.joinRide = name;
    moving = [
      car.animate(along(x => ({ transform: `translateX(${x}px)`, visibility: "visible" })), timing),
      steps[to].animate(along(x => ({ clipPath: `polygon(-50px 0, ${x + middle}px 0, ${x + middle}px 100%, -50px 100%)` })), timing),
      steps[from].animate(along(x => ({ clipPath: `polygon(${x + middle}px 0, 2000px 0, 2000px 100%, ${x + middle}px 100%)`, visibility: "visible" })), timing),
      badge.animate({ transform: ["scale(0) rotate(-90deg)", "none"] }, { duration: 520, delay: duration * .55, easing: SPRING, fill: "backwards" }),
      // Der Fahrtwind drückt den Knopf ein Stück mit, dann federt er zurück.
      pill.animate({ transform: ["none", "translateX(7px) scaleX(1.015)", "translateX(-3px)", "none"] }, { duration: 520, delay: duration * .72, easing: "ease-out" }),
    ];
    // Der neue Inhalt federt nacheinander an seinen Platz.
    [...steps[to].children].forEach((e, i) => moving.push(e.animate({ translate: ["0 22px", "0 0"], scale: [".86", "1"] }, { duration: 560, delay: duration * (.38 + i * .16), easing: SPRING, fill: "backwards" })));
    if (from === START) moving.push(car.querySelector(".join-body").animate([{ transform: "none" }, { transform: "rotate(1.5deg)", offset: .2 }, { transform: "rotate(-3.5deg)", offset: .42 }, { transform: "none", offset: .7 }, { transform: "none" }], { duration, easing: "ease-in-out" }));
    if (to === DONE) moving.push(pill.animate({ transform: ["none", "scale(.965) rotate(-.7deg)", "scale(1.015) rotate(.4deg)", "none"] }, { duration: 420, delay: 2000, easing: "ease-out" }));
    moving[0].finished.then(() => { delete scene.dataset.joinRide; }, () => {});
  };
  const react = () => form.classList.toggle("join-ready", now === MAIL ? mail.value !== "" && mail.validity.valid : now === AGE && adult.checked);
  const show = step => {
    ride(now, step);
    now = step;
    form.dataset.step = step;
    [steps, hints].forEach(list => list.forEach((s, i) => {
      s.classList.toggle("join-now", i === step);
      // Unsichtbare Felder sind auch abgeschaltet, sonst verlangt der Browser sie beim Absenden.
      for (const e of s.querySelectorAll("input, button")) e.disabled = i !== step;
    }));
    steps[step].querySelector("input, p").focus({ preventScroll: true });
    react();
  };
  const open = () => {
    const address = mail.value.trim(), { to, subject, body } = form.dataset, link = $(".join-again");
    const text = body.replace("{mail}", () => address), copy = $(".join-copy");
    const letter = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
    $(".join-address").textContent = address;
    link.href = letter;
    confetti(form);
    // Erst Fähre, Ticket, Stempel und Konfetti zu Ende zeigen, dann geht das Mailprogramm darüber auf.
    const later = setTimeout(() => { location.href = letter; }, calm.matches ? 0 : 3800);
    // Wer selbst tippt, soll die Mail nicht doppelt bekommen.
    link.addEventListener("click", () => clearTimeout(later), { once: true });
    // Ohne Mailprogramm: derselbe Text samt Einwilligung zum Einfügen im Browser-Postfach.
    copy.addEventListener("click", () => {
      clearTimeout(later);
      navigator.clipboard.writeText(text).then(() => { copy.textContent = copy.dataset.done; }, () => prompt(copy.textContent, text));
    });
  };

  $(".join-start").addEventListener("click", () => show(AGE));
  $(".join-go").addEventListener("click", () => form.requestSubmit());
  // Enter setzt erst den Haken, noch mal Enter geht weiter. Festgehaltenes Enter zählt nicht.
  adult.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;
    if (adult.checked) form.requestSubmit();
    else adult.click();
  });
  form.addEventListener("input", react);
  form.addEventListener("invalid", () => {
    if (!calm.matches) pill.animate([0, -8, 8, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })), 350);
  }, true);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (now === AGE) show(MAIL);
    else if (now === MAIL) { open(); show(DONE); }
  });
}
