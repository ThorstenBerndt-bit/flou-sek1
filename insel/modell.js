/* Die Fundbüro-Insel: Physik der Umgebung (ohne three.js). Konzept dm5, Abschnitt 5.6.
   1 Einheit = 1 m, Norden ist −z, Osten +x. Winkel als Azimut im Uhrzeigersinn ab Norden (Norden 0, Osten π/2).
   Feste Teilschritte (höchstens 1/60 s), kein Wert hängt von der Bildrate ab.
   Selbsttest: node insel/modell.js */

export const R_INSEL = 60;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const azimut = (dx, dz) => Math.atan2(dx, -dz);
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
export const grad = a => a * 180 / Math.PI;

/* ------------------------------------------------------------------ Stoffe und Fundstücke */
export const STOFFE = {
  eisen: { name: 'Eisen', an: true }, stahl: { name: 'Stahl', an: true }, nickel: { name: 'Nickel', an: true },
  aluminium: { name: 'Aluminium', an: false }, kupfer: { name: 'Kupfer', an: false }, messing: { name: 'Messing', an: false },
  holz: { name: 'Holz', an: false }, glas: { name: 'Glas', an: false }, kunststoff: { name: 'Kunststoff', an: false },
  gummi: { name: 'Gummi', an: false }, stein: { name: 'Stein', an: false } };
export const angezogen = stoff => !!STOFFE[stoff]?.an;

/* Strandgut: greif = größter Abstand in m, aus dem der Magnetstab das Stück anhebt. form: Gestalt für die Zeichnung in 3D. */
export const STRANDGUT = [
  { id: 'nagel', name: 'Nagel', stoff: 'stahl', greif: 0.6, pos: [-5, 51.5], form: 'nagel' },
  { id: 'schluessel', name: 'Schlüsselring', stoff: 'stahl', greif: 0.5, pos: [-39, 31], form: 'ring' },
  { id: 'dose', name: 'Konservendose', stoff: 'stahl', greif: 0.4, pos: [-33, 39], form: 'dose' },
  { id: 'hufeisen', name: 'Hufeisen', stoff: 'eisen', greif: 0.25, pos: [-27, 45.5], form: 'hufeisen' },
  { id: 'haken', name: 'Angelhaken', stoff: 'stahl', greif: 0.6, pos: [-20, 50.5], form: 'haken' },
  { id: 'kronkorken', name: 'Kronkorken', stoff: 'stahl', greif: 0.6, pos: [-43, 25], form: 'kronkorken' },
  { id: 'muenze', name: '5-Cent-Münze', stoff: 'stahl', greif: 0.5, pos: [-16, 54], form: 'muenze', farbe: 'kupfer' },
  { id: 'aludose', name: 'Getränkedose', stoff: 'aluminium', pos: [-36, 36], form: 'dose', farbe: 'alu' },
  { id: 'kupferrohr', name: 'Kupferrohr', stoff: 'kupfer', pos: [-30, 43], form: 'rohr' },
  { id: 'murmel', name: 'Glasmurmel', stoff: 'glas', pos: [-24, 48.5], form: 'murmel' },
  { id: 'treibholz', name: 'Treibholz', stoff: 'holz', pos: [-41, 28], form: 'holz' },
  { id: 'latsche', name: 'Badelatsche', stoff: 'gummi', pos: [-12, 53], form: 'latsche' },
  { id: 'schaufel', name: 'Plastikschaufel', stoff: 'kunststoff', pos: [-35, 31], form: 'spielschaufel' },
  { id: 'knopf', name: 'Messingknopf', stoff: 'messing', pos: [-18, 49], form: 'muenze', farbe: 'messing' },
  /* versteckt: Abstand zählt durch Sand, Wasser und Glas hindurch */
  { id: 'schrauben', name: 'Schraubenschlüssel', stoff: 'stahl', greif: 0.5, pos: [-31, 41.5], form: 'schrauben', versteckt: 'sand', tiefe: 0.2 },
  { id: 'kette', name: 'Kettenglied', stoff: 'eisen', greif: 0.45, pos: [-41.5, 46.5], form: 'kette', versteckt: 'wasser', tiefe: 0.3 },
  { id: 'klammer', name: 'Büroklammer', stoff: 'stahl', greif: 0.6, pos: [-22.5, 47], form: 'klammer', versteckt: 'flasche', tiefe: 0.04 }];
/* Was in der Schatzkiste liegen kann */
export const SCHATZ = [
  { id: 'hufeisen2', name: 'Altes Hufeisen', stoff: 'eisen', greif: 0.25, form: 'hufeisen' },
  { id: 'glocke', name: 'Schiffsglocke aus Messing', stoff: 'messing', form: 'glocke' },
  { id: 'nickelmuenze', name: 'Alte Münze aus Nickel', stoff: 'nickel', greif: 0.5, form: 'muenze' },
  { id: 'kessel', name: 'Kleiner Kupferkessel', stoff: 'kupfer', form: 'dose', farbe: 'kupfer' },
  { id: 'schluessel2', name: 'Alter Schlüssel aus Eisen', stoff: 'eisen', greif: 0.5, form: 'schrauben' },
  { id: 'stein', name: 'Bunter Kieselstein', stoff: 'stein', form: 'murmel', farbe: 'stein' }];

/* Springt ein Stück an den Magnetstab? Eisenblech dazwischen (nur der Köcher) lässt nichts durch. */
export function springtAn(stueck, abstand, eisenblech = false) {
  if (eisenblech || !angezogen(stueck.stoff)) return false;
  return abstand <= (stueck.greif || 0);
}
/* Federzug am Stab: Auslenkung 0 bis 1 */
export function zug(stueck, abstand) {
  if (!angezogen(stueck.stoff)) return 0;
  return Math.min(1, 0.12 * Math.pow((stueck.greif || 0) / Math.max(abstand, 0.05), 3));
}

/* ------------------------------------------------------------------ Kran am Schrottplatz */
export const KRAN = { x: 44, z: 6, ausMin: 3, ausMax: 9, hMax: 8, greif: 0.5, max: 2 };
export const CONTAINER = { x: 36.5, z: 11.5, b: 4.2, t: 2.6, h: 1.4 };
export const SCHROTT = [
  { id: 'tuer', name: 'Autotür', stoff: 'stahl', x: 48.5, z: 1.5, w: 1.2, d: 0.9, h: 0.25, farbe: 0x8f877c },
  { id: 'rahmen', name: 'Fahrradrahmen', stoff: 'stahl', x: 51, z: 7, w: 1.4, d: 0.6, h: 0.2, farbe: 0xde5a3c },
  { id: 'heizung', name: 'Heizkörper', stoff: 'stahl', x: 47, z: 12.5, w: 1.3, d: 0.4, h: 0.7, farbe: 0xf1ebe3 },
  { id: 'ballen', name: 'Ballen aus Konservendosen', stoff: 'stahl', x: 40, z: 1, w: 0.9, d: 0.9, h: 0.9, farbe: 0xb8bcc4 },
  { id: 'ofenrohr', name: 'Ofenrohr', stoff: 'eisen', x: 38.5, z: 5.5, w: 1.6, d: 0.35, h: 0.35, farbe: 0x5a5650 },
  { id: 'platte', name: 'Eisenplatte', stoff: 'eisen', x: 44.5, z: 12.6, w: 1.4, d: 1.2, h: 0.08, farbe: 0x77716a, unter: 'palette' },
  { id: 'palette', name: 'Holzpalette', stoff: 'holz', x: 44.5, z: 12.6, w: 1.2, d: 1.0, h: 0.15, farbe: 0xb89a74, auf: 'platte' },
  { id: 'leiter', name: 'Leiter aus Aluminium', stoff: 'aluminium', x: 50, z: 10.5, w: 2.4, d: 0.5, h: 0.12, farbe: 0xfbf6ef },
  { id: 'kupfer', name: 'Bündel Kupferrohre', stoff: 'kupfer', x: 41, z: -1.5, w: 1.6, d: 0.4, h: 0.3, farbe: 0xc98a4b },
  { id: 'felge', name: 'Felge aus Aluminium', stoff: 'aluminium', x: 50, z: 3.5, w: 0.7, d: 0.7, h: 0.2, farbe: 0xe6e8ec },
  { id: 'stuhl', name: 'Gartenstuhl', stoff: 'kunststoff', x: 47.5, z: -1.5, w: 0.6, d: 0.6, h: 0.8, farbe: 0xffffff },
  { id: 'flaschen', name: 'Kiste mit Glasflaschen', stoff: 'glas', x: 39, z: 9, w: 0.8, d: 0.6, h: 0.45, farbe: 0x9cc3e6 }];
export const SCHROTT_EISEN = SCHROTT.filter(s => angezogen(s.stoff)).map(s => s.id);
/* Die Magnetplatte hebt ein Teil, wenn der Hebel an ist, der Stoff angezogen wird und der Abstand (durch Holz hindurch) höchstens 0,5 m beträgt. */
export function kranHebt(teil, abstand, hebel) { return !!hebel && angezogen(teil.stoff) && abstand <= KRAN.greif; }
/* Lage der Magnetplatte aus Drehwinkel (Azimut) und Ausladung */
export const kranPlatte = (dreh, aus) => [KRAN.x + Math.sin(dreh) * aus, KRAN.z - Math.cos(dreh) * aus];

/* ------------------------------------------------------------------ Nadel und Kompass */
export function nadelNeu() { return { m: 0, rot: 0, theta: 0.6, omega: 0, korken: false, striche: 0 }; }
/* Strich in Richtung A (+1) oder Gegenrichtung (−1) */
export function streichen(n, richtung) { if (richtung > 0) n.m += (1 - n.m) * 0.15; else n.m -= (1 + n.m) * 0.15; n.striche = (n.striche || 0) + 1; return n.m; }
export const klammern = n => Math.round(6 * Math.abs(n.m));
export function hammer(n) { n.m *= 0.6; return n.m; }
export function esse(n) { n.m = 0; return n.m; }
export function fallen(n) { n.m *= 0.85; return n.m; }
/* starker Magnet zu nah: Ordnung kippt teilweise um */
export function verderben(n) { n.m = -0.5 * n.m; return n.m; }
export const richtigGebaut = n => n.rot !== 0 && Math.sign(n.m) === n.rot && Math.abs(n.m) > 0.01;
export const istKompass = n => n.korken && n.rot !== 0 && Math.abs(n.m) >= 0.65;

/* Störer: Magnetfelsen, offener Magnetstab, aktiver Kranmagnet */
export const FELS = { x: -44, z: -12, S: 6, a: 8 };
export const STAB = { S: 8, a: 1.5, vor: 0.6 };
export const KRANMAG = { S: 10, a: 6 };
function stoer(x, z, q, S, a) { const dx = q.x - x, dz = q.z - z, r = Math.hypot(dx, dz) || 1e-6, k = S / (1 + Math.pow(r / a, 3)); return [k * dx / r, k * dz / r]; }
/* Feld am Standort (waagrecht). pol +1: Südpol im Norden (richtig), −1: umgedreht.
   o.stab: {x,z} des offenen Magnetstabs oder null, o.kran: {x,z} der aktiven Magnetplatte oder null */
export function feld(x, z, pol = 1, o = {}) {
  let bx = 0, bz = -pol;
  const f = stoer(x, z, FELS, FELS.S, FELS.a); bx += f[0]; bz += f[1];
  if (o.stab) { const s = stoer(x, z, o.stab, STAB.S, STAB.a); bx += s[0]; bz += s[1]; }
  if (o.kran) { const k = stoer(x, z, o.kran, KRANMAG.S, KRANMAG.a); bx += k[0]; bz += k[1]; }
  return [bx, bz];
}
/* Abweichung der Feldrichtung von Norden in Grad (0 … 180) */
export function abweichung(x, z, pol = 1) { const [bx, bz] = feld(x, z, pol); return Math.abs(grad(wrap(azimut(bx, bz)))); }
/* Bewegung der Nadel: theta ist der Azimut des Endes A. Bei m < 0 ist Ende B der Nordpol. */
export function nadelSchritt(n, B, dt) {
  const am = Math.abs(n.m), bb = Math.hypot(B[0], B[1]), tb = azimut(B[0], B[1]), off = n.m < 0 ? Math.PI : 0;
  let rest = dt; while (rest > 1e-9) { const h = Math.min(1 / 60, rest); rest -= h;
    const T = -40 * am * bb * Math.sin(n.theta - tb - off);
    if (Math.abs(T) < 0.5 && Math.abs(n.omega) < 0.05) { n.omega = 0; continue; }   /* Haftreibung */
    n.omega += (T - 5 * n.omega) * h; n.theta += n.omega * h; }
  n.theta = wrap(n.theta); return n;
}
/* Azimut des angemalten (roten) Endes, null wenn noch nicht angemalt */
export const rotAzimut = n => n.rot === 0 ? null : wrap(n.theta + (n.rot > 0 ? 0 : Math.PI));
export const RICHTUNGEN = ['Norden', 'Nordost', 'Osten', 'Südost', 'Süden', 'Südwest', 'Westen', 'Nordwest'];
export function richtungWort(az) { const i = Math.round(((az % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 4)) % 8; return RICHTUNGEN[i]; }

/* ------------------------------------------------------------------ Schatzkurs */
export const STARTMARKEN = [
  { id: 'stein', name: 'Steinhaufen mit der Fahne', kurz: 'am Steinhaufen mit der Fahne', x: 0, z: 10 },
  { id: 'palme', name: 'Palme mit dem Seil', kurz: 'an der Palme mit dem Seil', x: -18, z: -8 },
  { id: 'boot', name: 'Bug des Holzboots', kurz: 'am Bug des Holzboots', x: 20, z: -14 }];
export const SCHATZFELD = { x: 0, z: -4, r: 25 };
export const ORTE_LAGE = { buero: [0, 48], schrott: [42, 8], werk: [0, -44], fels: [-44, -12] };
const D = { N: [0, -1, 'Norden'], O: [1, 0, 'Osten'], S: [0, 1, 'Süden'], W: [-1, 0, 'Westen'], NO: [Math.SQRT1_2, -Math.SQRT1_2, 'Nordosten'], SW: [-Math.SQRT1_2, Math.SQRT1_2, 'Südwesten'] };
export const KURS_RICHTUNG = D;
const HINDERNIS = [[0, 48, 7], [0, -44, 7], [42, 8, 14], [-44, -12, 6]];
function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; const t = cl(((px - a[0]) * dx + (pz - a[1]) * dz) / L, 0, 1); return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz); }
export function kursPunkte(k) { const s = STARTMARKEN.find(m => m.id === k.start); const P = [[s.x, s.z]]; for (const [d, n] of k.abschnitte) { const [ux, uz] = D[d], p = P[P.length - 1]; P.push([p[0] + ux * n, p[1] + uz * n]); } return P; }
/* seed: Nummer der Flaschenpost. Kurs 1, 4, 7 … geht nur nach N, O, S, W. Kurs 2, 5, … darf auch nach Nordost und Südwest. Jeder dritte Kurs führt in 24 bis 28 m Abstand am Magnetfelsen vorbei */
export function kurs(seed) {
  const typ = (((seed - 1) % 3) + 3) % 3, r = rng(seed * 7919 + 13);
  const dirs = typ === 1 ? ['N', 'O', 'S', 'W', 'NO', 'SW'] : ['N', 'O', 'S', 'W'];
  for (let v = 0; v < 20000; v++) {
    const start = STARTMARKEN[Math.floor(r() * 3)].id, ab = []; let ok = true;
    for (let i = 0; i < 3; i++) { const d = dirs[Math.floor(r() * dirs.length)], vor = ab[i - 1]?.[0];
      if (vor && (vor === d || D[vor][0] === -D[d][0] && D[vor][1] === -D[d][1])) { ok = false; break; }
      ab.push([d, 8 + Math.floor(r() * 23)]); }
    if (!ok) continue;
    if (typ === 1 && !ab.some(a => a[0].length === 2)) continue;
    const k = { seed, typ, start, abschnitte: ab }, P = kursPunkte(k), Z = P[3];
    if (P.some(p => Math.hypot(p[0], p[1]) > 50)) continue;
    if (Math.hypot(Z[0], Z[1]) > R_INSEL - 12) continue;
    if (Math.hypot(Z[0] - FELS.x, Z[1] - FELS.z) < 30 || Math.hypot(Z[0] - 42, Z[1] - 8) < 15) continue;
    if (Math.hypot(Z[0] - P[0][0], Z[1] - P[0][1]) < 6 || Math.hypot(Z[0], Z[1] + 44) < 14 || Math.hypot(Z[0], Z[1] - 48) < 12) continue;
    if (STARTMARKEN.some(m => Math.hypot(Z[0] - m.x, Z[1] - m.z) < 4)) continue;
    let dmin = 1e9, frei = true;
    for (let i = 0; i < 3; i++) { dmin = Math.min(dmin, segDist(FELS.x, FELS.z, P[i], P[i + 1]));
      for (const [hx, hz, hr] of HINDERNIS) if (segDist(hx, hz, P[i], P[i + 1]) < hr) frei = false;
      for (let s = 0; s <= 10; s++) { const x = P[i][0] + (P[i + 1][0] - P[i][0]) * s / 10, z = P[i][1] + (P[i + 1][1] - P[i][1]) * s / 10; if (Math.hypot(x, z) > 50) frei = false; } }
    if (!frei) continue;
    if (typ === 2 ? (dmin < 24 || dmin > 28) : dmin < 30) continue;
    k.ziel = Z; k.punkte = P; k.felsAbstand = dmin; return k;
  }
  return null;
}
export function kursText(k) {
  const s = STARTMARKEN.find(m => m.id === k.start);
  return ['Start ' + s.kurz + '.'].concat(k.abschnitte.map(([d, n]) => n + ' Schritte nach ' + D[d][2] + '.'), ['Dann graben.']);
}
/* eigene Flaschenpost: zwei Abschnitte von der nächsten Startmarke, erst Nord oder Süd, dann Ost oder West */
export function eigenerKurs(x, z) {
  let s = STARTMARKEN[0], dm = 1e9; for (const m of STARTMARKEN) { const d = Math.hypot(x - m.x, z - m.z); if (d < dm) { dm = d; s = m; } }
  const dz = Math.round(z - s.z), dx = Math.round(x - s.x), zeilen = ['Start ' + s.kurz + '.'];
  if (dz) zeilen.push(Math.abs(dz) + ' Schritte nach ' + (dz < 0 ? 'Norden' : 'Süden') + '.');
  if (dx) zeilen.push(Math.abs(dx) + ' Schritte nach ' + (dx > 0 ? 'Osten' : 'Westen') + '.');
  zeilen.push('Dann graben.'); return zeilen;
}

/* ------------------------------------------------------------------ Blick aus dem All: Nadeln um die Erde
   Zwei Punktpole auf der Achse bei ±0,5 R. pol +1: oben (geografisch Nord) ein magnetischer Südpol.
   Liefert die Richtung, in die der Nordpol einer Nadel am Ort (x, y) zeigt (y nach oben). */
export function erdNadel(x, y, R, pol = 1) {
  let vx = 0, vy = 0;
  for (const [py, q] of [[0.5 * R, -pol], [-0.5 * R, pol]]) { const dx = x, dy = y - py, r3 = Math.pow(dx * dx + dy * dy, 1.5) || 1e-6; vx += q * dx / r3; vy += q * dy / r3; }
  return Math.atan2(vy, vx);
}

/* ------------------------------------------------------------------ Selbsttest */
function selbsttest() {
  const fehler = [], ok = (b, t) => { if (!b) fehler.push(t); console.log((b ? 'ok    ' : 'FEHLER') + '  ' + t); };
  const alu = STRANDGUT.find(s => s.stoff === 'aluminium');
  ok(!springtAn(alu, 0), '(1) Aluminium wird bei Abstand 0 nicht angezogen');
  const st = { stoff: 'stahl', greif: 0.5 };
  ok(springtAn(st, 0.4) && !springtAn(st, 0.6), '(2) Stahl (greif 0,5) bei 0,4 m angezogen, bei 0,6 m nicht');
  ok(!springtAn(st, 0.1, true), '(2b) Eisenblech dazwischen: nichts springt an');
  let n = nadelNeu(); for (let i = 0; i < 20; i++) streichen(n, 1);
  const a = Math.abs(n.m); n = nadelNeu(); for (let i = 0; i < 10; i++) { streichen(n, 1); streichen(n, -1); }
  ok(a > 0.95 && Math.abs(n.m) < 0.2, '(3) 20 Striche: |m| = ' + a.toFixed(3) + ', 10-mal hin und her: |m| = ' + Math.abs(n.m).toFixed(3));
  const lauf = (x, z, pol, m) => { const k = { m, rot: 1, theta: 1.0, omega: 0 }; for (let i = 0; i < 1200; i++) nadelSchritt(k, feld(x, z, pol), 1 / 60); return k; };
  const nn = lauf(20, 40, 1, 1), ns = lauf(20, 40, -1, 1);
  ok(Math.abs(grad(wrap(nn.theta))) < 1 && Math.abs(grad(wrap(ns.theta - Math.PI))) < 1, '(4) fern der Störer: Norden ' + grad(wrap(nn.theta)).toFixed(2) + '°, mit pol −1 Süden ' + grad(wrap(ns.theta - Math.PI)).toFixed(2) + '°');
  const no = lauf(FELS.x + 6, FELS.z, 1, 1), zf = azimut(FELS.x - (FELS.x + 6), 0), su = lauf(FELS.x, FELS.z + 10, 1, 1);
  ok(Math.abs(grad(wrap(no.theta - zf))) < 20 && Math.abs(grad(wrap(su.theta))) < 1, '(5) 6 m östlich des Felsens zur Felsrichtung: ' + grad(wrap(no.theta - zf)).toFixed(1) + '°, südlich ungestört nach Norden: ' + grad(wrap(su.theta)).toFixed(2) + '°');
  console.log('      Abweichung östlich des Felsens: 22 m ' + abweichung(FELS.x + 22, FELS.z).toFixed(1) + '°, 32 m ' + abweichung(FELS.x + 32, FELS.z).toFixed(1) + '°');
  let alle = true, felsKurse = 0; for (let s = 1; s <= 60; s++) { const k = kurs(s); if (!k || Math.hypot(k.ziel[0], k.ziel[1]) > R_INSEL - 12) alle = false; else if (k.typ === 2 && k.felsAbstand >= 24 && k.felsAbstand <= 28) felsKurse++; }
  ok(alle && felsKurse === 20, '(6) 60 geloste Kurse enden auf der Insel, 20 davon führen 24 bis 28 m am Felsen vorbei');
  const e1 = erdNadel(40, 0, 30, 1), e2 = erdNadel(40, 0, 30, -1);
  ok(Math.abs(e1 - Math.PI / 2) < 0.05 && Math.abs(Math.abs(e2) - Math.PI / 2) < 0.05 && e2 < 0, '(7) Erde: am Äquator zeigt der Nordpol der Nadel nach oben, umgedreht nach unten');
  console.log(fehler.length ? fehler.length + ' Fehler' : 'Alles in Ordnung.'); if (fehler.length && typeof process !== 'undefined') process.exitCode = 1;
}
if (typeof process !== 'undefined' && process.argv && /modell\.js$/.test(process.argv[1] || '')) selbsttest();
