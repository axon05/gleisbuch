// Alle Linien, Halte, Zeiten und Personen der Startseite. Nur hier ändern: film.js, scenes.js und day.js lesen von hier.
// Linien und Halte gibt es wirklich, Zeiten und Fahrten sind Beispiele. Die Personen sind erfunden, ihre Bilder stehen auf der Lizenzseite.
"use strict";
window.Trip = (() => {
  // Bild, Name, Nutzername. Die Nutzernamen gab es bei Träwelling am 26.12.2026 nicht.
  const WHO = {
    me: ["Robin", "robin.faehrt.mit"], p3: ["Mira", "mira_faehrt"], p2: ["Jonte", "jonte.unterwegs"], p4: ["Tarek", "tarek.gleis7"], p5: ["Noa", "noa.im.nachtzug"], p6: ["Lene", "lene.linie11"],
  };
  const name = (id) => WHO[id][0], handle = (id) => "@" + WHO[id][1];
  // Der Vormittag mit dem Autopiloten: S11 nach Köln, im RE 5 weiter bis Bonn.
  const PILOT = {
    first: "S11", next: "RE 5", exit: "Bonn Hbf",
    offers: ["S11", "RE 5", "RE 1", "S6"], // Abfahrten in Düsseldorf Hbf; die erste ist die richtige
    twin: "S8", // fährt bis Neuss auf derselben Strecke wie die S11
    rides: [
      { who: "me", ago: 333, line: "RE 5", kind: "re", op: "National Express", from: ["Köln Hbf", "09:14", "3"], to: ["Bonn Hbf", "09:36", "1"], km: 34, min: 22, pt: 10, likes: 4, c: "#737a87" },
      { who: "me", ago: 395, line: "S11", kind: "s", op: "DB Regio", from: ["Düsseldorf Hbf", "08:12", "13"], to: ["Köln Hbf", "09:04", "10"], km: 48, min: 52, pt: 7, likes: 2, c: "#3f8f3a" },
    ],
  };
  // Der Nachmittag von Hand: um 14:45 im RE 1, ab Düsseldorf drei Minuten später. Zeiten in Minuten seit Mitternacht.
  const RIDE = {
    line: "RE 1", kind: "re", to: "Essen Hbf", toward: "Hamm (Westf)", km: 68, color: "#7d838f",
    stops: [["Köln Hbf", 882, 0, 8], ["Köln Messe/Deutz", 885, 0, 2], ["Köln-Mülheim", 890, 0, 3], ["Leverkusen Mitte", 896, 0, 1], ["Düsseldorf-Benrath", 907, 3, 3], ["Düsseldorf Hbf", 916, 3, 16], ["Düsseldorf Flughafen", 922, 3, 4], ["Duisburg Hbf", 931, 3, 4], ["Mülheim (Ruhr)", 938, 3, 3], ["Essen Hbf", 945, 3, 6]].map(([n, t, late, gl]) => ({ n, t, late, gl })),
    named: ["Köln Hbf", "Leverkusen Mitte", "Düsseldorf Hbf", "Duisburg Hbf", "Essen Hbf"], // stehen an der gezeichneten Strecke
  };
  RIDE.end = RIDE.stops.at(-1).t + RIDE.stops.at(-1).late;
  // Die Abfahrten in Köln Hbf: Linie, Art, Ziel, Zeit, Gleis, in Minuten.
  const BOARD = [["RE 1", "re", "Hamm (Westf)", "14:42", "8", 4], ["S11", "s", "Düsseldorf Flughafen", "14:44", "11", 6], ["ICE 523", "ice", "München Hbf", "14:48", "4", 10], ["RE 5", "re", "Koblenz Hbf", "14:52", "3", 14], ["S6", "s", "Essen Hbf", "14:55", "10", 17]];
  // Die Fahrten der anderen; die erste ist gerade unterwegs und lässt sich öffnen.
  const POSTS = [
    { who: "p3", ago: 19, line: "ICE 523", kind: "ice", c: "#ffffff", op: "DB Fernverkehr", from: ["Köln Hbf", "14:28", 4], to: ["Frankfurt (Main) Hbf", "15:44", 7], run: .25, left: 57, km: 180, min: 76, pt: 28, likes: 3, heart: true, route: [["Köln Hbf", 0], ["Siegburg/Bonn", .22], ["Flughafen", .84], ["Frankfurt", 1]] },
    { who: "p2", ago: 33, line: "62", kind: "ferry", c: "#009dd1", op: "HADAG", from: ["Landungsbrücken", "14:14"], to: ["Finkenwerder", "14:42"], km: 8.4, min: 28, pt: 4, likes: 1 },
    { who: "p4", ago: 47, line: "S7", kind: "s", c: "#816da6", op: "S-Bahn Berlin", from: ["Berlin Hbf", "14:00", 15], to: ["Potsdam Hbf", "14:38", 6], km: 26.4, min: 38, pt: 5, likes: 2 },
    { who: "p5", ago: 56, line: "U6", kind: "u", c: "#0472b3", op: "MVG", from: ["Marienplatz", "13:51", 2], to: ["Garching", "14:15", 1], km: 15.2, min: 24, pt: 4, likes: 8 },
  ];
  // Lene sitzt im selben Zug wie du.
  return { WHO, name, handle, PILOT, RIDE, BOARD, POSTS, with: "p6", hm: (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m) % 60).padStart(2, "0")}` };
})();
