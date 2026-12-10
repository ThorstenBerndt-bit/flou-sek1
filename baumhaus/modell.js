/* Das Baumhaus (Sek I, Klasse 5, Stromkreise): Physik der Umgebung.
   Ein kleiner Löser für Gleichstromnetze (Knotenverfahren, Gauß mit Pivotsuche) und das Schaltbrett als Datenmodell.
   Läuft ohne Grafik (auch in node, Test: node baumhaus/modell_test.mjs).
   Alle Zahlen bleiben hier. Auf dem Brett und in der Welt sieht man nur Volt-Schilder, Helligkeit, Tempo, Wärme.
   Konzept: konzept/sk5_konzept.md, Abschnitte 4.1 und 6.4. */

/* ------------------------------------------------------------------ Konstanten */
export const ZELLE_U = 1.5, ZELLE_RI = 0.15, BLOCK_U = 9, BLOCK_RI = 0.5;
export const KABEL_R = 0.05, ZU_R = 0.02, SICH_R = 0.05, SICH_A = 2, SICH_T = 0.25;
export const KAP_AH = 5;                       /* Batteriekasten: 5 Ah. Alles Licht an (0,55 A) reicht keine 10 Stunden. */
export const SOLAR_A = 0.7;                    /* Solarzelle mittags */
export const KRAFT_RIEGEL = 12;                /* Windungen mal Ampere, die den Riegel zurückziehen */
const LECK = 1e-9;                             /* schwebende Knoten hängen ganz schwach an Masse: keine singuläre Matrix */

/* Bauteile mit Nennwerten (6 V). Widerstand aus Nennspannung und Nennstrom. */
export const ART = {
  lampe: { UN: 6, R: 60, name: 'Lampe' },          /* 6 V, 0,1 A */
  kette: { UN: 6, R: 120, name: 'Lämpchen' },      /* 6 V, 0,05 A */
  klingel: { UN: 6, R: 30, name: 'Klingel' },      /* 6 V, 0,2 A */
  motor: { UN: 6, R: 20, name: 'Motor' },          /* 6 V, 0,3 A */
  spule: { UN: 6, R: 20, name: 'Spule' }           /* 0,3 A bei 6 V */
};

/* Fundstücke für Prüfkabel und Prüfstrecke. R in Ohm, Infinity = Isolator. */
export const FUNDE = [
  { id: 'schluessel', name: 'Schlüssel', stoff: 'Eisen', R: 0.1, leiter: true },
  { id: 'muenze', name: 'Münze', stoff: 'Metall', R: 0.1, leiter: true },
  { id: 'nagel', name: 'Nagel', stoff: 'Eisen', R: 0.1, leiter: true },
  { id: 'alu', name: 'Alufolie', stoff: 'Aluminium', R: 0.1, leiter: true },
  { id: 'bleistift', name: 'Bleistift', stoff: 'Graphit und Holz', R: 30, leiter: true, schwach: true },
  { id: 'stiefel', name: 'Gummistiefel', stoff: 'Gummi', R: Infinity, leiter: false },
  { id: 'murmel', name: 'Glasmurmel', stoff: 'Glas', R: Infinity, leiter: false },
  { id: 'loeffel', name: 'Plastiklöffel', stoff: 'Kunststoff', R: Infinity, leiter: false },
  { id: 'stock', name: 'Holzstock', stoff: 'trockenes Holz', R: Infinity, leiter: false },
  { id: 'kastanie', name: 'Kastanie', stoff: 'trockene Schale', R: Infinity, leiter: false }];
export const fund = id => FUNDE.find(f => f.id === id);

/* ------------------------------------------------------------------ Das Brett: Felder und Klemmen
   Logische Größe 1180 × 600. Zwei Reihen (A oben, B unten), jede Spalte 80 breit.
   Jedes Feld hat zwei Klemmen: a oben, b unten. Die Quelle: a = Pluspol, b = Minuspol. */
export const BW = 1180, BH = 600;
export const SCHIENE = { o: 40, u: 560, x0: 16, x1: 1164, n: 12 };
export const REIHE = { A: 185, B: 395 }, KL_DY = 62;
export const BEREICHE = [
  { id: 'quelle', name: 'Quelle', x0: 16, x1: 120 },
  { id: 'licht', name: 'Licht', x0: 120, x1: 440 },
  { id: 'tuer', name: 'Klingel und Tür', x0: 440, x1: 760 },
  { id: 'kette', name: 'Lichterkette', x0: 760, x1: 1000 },
  { id: 'bahn', name: 'Seilbahn', x0: 1000, x1: 1164 }];
/* typ: quelle, sich, lampe, kette, pruef, platz, klingel, spule, taster, schalter, motor, anzeige (ohne Klemmen) */
export const FELDER = [
  { id: 'bat', typ: 'quelle', name: 'Batterie', x: 68, r: 'A', b: 'quelle' },
  { id: 'sich', typ: 'sich', name: 'Sicherung', x: 68, r: 'B', b: 'quelle' },
  { id: 'lw', typ: 'lampe', name: 'Werkstatt', x: 160, r: 'A', b: 'licht' },
  { id: 'lz', typ: 'lampe', name: 'Wohnraum', x: 240, r: 'A', b: 'licht' },
  { id: 'la', typ: 'lampe', name: 'Ausguck', x: 320, r: 'A', b: 'licht' },
  { id: 'pr', typ: 'pruef', name: 'Prüfstrecke', x: 400, r: 'A', b: 'licht' },
  { id: 'p1', typ: 'platz', name: 'Platz Werkstatt', kurz: 'Werkstatt', x: 160, r: 'B', b: 'licht' },
  { id: 'p2', typ: 'platz', name: 'Platz Wohnraum', kurz: 'Wohnraum', x: 240, r: 'B', b: 'licht' },
  { id: 'p3', typ: 'platz', name: 'Platz Ausguck', kurz: 'Ausguck', x: 320, r: 'B', b: 'licht' },
  { id: 'p4', typ: 'platz', name: 'Platz Treppe', kurz: 'Treppe', x: 400, r: 'B', b: 'licht' },
  { id: 'kl', typ: 'klingel', name: 'Klingel', x: 480, r: 'A', b: 'tuer' },
  { id: 'tm', typ: 'spule', name: 'Türmagnet', x: 560, r: 'A', b: 'tuer' },
  { id: 'tg', typ: 'taster', name: 'Geheimtaster', kurz: 'Geheim', x: 640, r: 'A', b: 'tuer' },
  { id: 'tuer', typ: 'anzeige', name: 'Tür', x: 720, r: 'A', b: 'tuer' },
  { id: 'tu', typ: 'taster', name: 'Taster unten', kurz: 'unten', x: 480, r: 'B', b: 'tuer' },
  { id: 'to', typ: 'taster', name: 'Taster oben', kurz: 'oben', x: 560, r: 'B', b: 'tuer' },
  { id: 'p5', typ: 'platz', name: 'Platz Tür', kurz: 'Tür', x: 640, r: 'B', b: 'tuer' },
  { id: 'p6', typ: 'platz', name: 'Platz Veranda', kurz: 'Veranda', x: 720, r: 'B', b: 'tuer' },
  { id: 'k1', typ: 'kette', name: 'L1', x: 800, r: 'A', b: 'kette' },
  { id: 'k2', typ: 'kette', name: 'L2', x: 880, r: 'A', b: 'kette' },
  { id: 'k3', typ: 'kette', name: 'L3', x: 960, r: 'A', b: 'kette' },
  { id: 'k4', typ: 'kette', name: 'L4', x: 800, r: 'B', b: 'kette' },
  { id: 'k5', typ: 'kette', name: 'L5', x: 880, r: 'B', b: 'kette' },
  { id: 'mo', typ: 'motor', name: 'Motor', x: 1040, r: 'A', b: 'bahn' },
  { id: 'hs', typ: 'schalter', name: 'Hauptschalter', kurz: 'Haupt', x: 1120, r: 'A', b: 'bahn', fest: true },
  { id: 'kt', typ: 'taster', name: 'Taster am Korb', kurz: 'Korb', x: 1040, r: 'B', b: 'bahn' },
  { id: 'p7', typ: 'platz', name: 'Platz Korb', kurz: 'Korb', x: 1120, r: 'B', b: 'bahn' }];
export const FELD = Object.fromEntries(FELDER.map(f => [f.id, f]));
export const LAMPEN = ['lw', 'lz', 'la'], KETTE = ['k1', 'k2', 'k3', 'k4', 'k5'], PLAETZE = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];
export const FTASTER = ['tg', 'tu', 'to', 'kt'];

/* Klemmen mit Lage */
export const KLEMMEN = {};
FELDER.forEach(f => { if (f.typ === 'anzeige') return; const y = REIHE[f.r];
  KLEMMEN[f.id + '.a'] = { id: f.id + '.a', feld: f.id, x: f.x, y: y - KL_DY, seite: 'a' };
  KLEMMEN[f.id + '.b'] = { id: f.id + '.b', feld: f.id, x: f.x, y: y + KL_DY, seite: 'b' }; });
for (let i = 0; i < SCHIENE.n; i++) { const x = SCHIENE.x0 + (SCHIENE.x1 - SCHIENE.x0) * (i + 0.5) / SCHIENE.n;
  KLEMMEN['so.' + i] = { id: 'so.' + i, feld: 'so', x, y: SCHIENE.o, seite: 'o' };
  KLEMMEN['su.' + i] = { id: 'su.' + i, feld: 'su', x, y: SCHIENE.u, seite: 'u' }; }
export const KL_IDS = Object.keys(KLEMMEN);
/* Knoten: jede Klemme für sich, die Klemmen einer Schiene sind ein Knoten */
export const knotenVon = k => k.startsWith('so.') ? 'so' : k.startsWith('su.') ? 'su' : k;

/* ------------------------------------------------------------------ Anfangszustand */
export function neu() {
  return {
    zellen: 4, block: false, soc: 1,          /* Zellen im Kasten, Blockbatterie statt Kasten, Ladezustand 0..1 */
    sich: 'leer',                              /* 'leer' | 'ok' */
    platz: {},                                 /* p1..p7: {typ:'schalter'|'taster', zu} */
    lampe: Object.fromEntries([...LAMPEN, ...KETTE].map(id => [id, { locker: id === 'k3', kaputt: false }])),
    spule: null,                               /* {n: 20|60|120, kern: 'eisen'|'holz'|null} */
    pruef: null,                               /* Fundstück in der Prüfstrecke */
    hs: false,                                 /* Hauptschalter Veranda */
    kabel: [ /* Lichterkette ab Werk in Reihe, Enden lose */
      { id: 'w1', a: 'k1.b', b: 'k2.a', werk: true }, { id: 'w2', a: 'k2.b', b: 'k3.a', werk: true },
      { id: 'w3', a: 'k3.b', b: 'k4.a', werk: true }, { id: 'w4', a: 'k4.b', b: 'k5.a', werk: true }],
    nId: 5
  };
}

/* ------------------------------------------------------------------ Löser
   elem: {typ:'R', a, b, R} oder {typ:'Q', a (plus), b (minus), E, Ri}. Knoten als Zeichenketten. */
export function loeseNetz(elem) {
  const idx = new Map(); const nr = k => { if (!idx.has(k)) idx.set(k, idx.size); return idx.get(k); };
  elem.forEach(e => { e._a = nr(e.a); e._b = nr(e.b); });
  const n = idx.size; const V = new Float64Array(n);
  if (n === 0) return { V: new Map(), I: elem.map(() => 0) };
  const A = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (let i = 0; i < n; i++) A[i][i] += LECK;
  const stamp = (a, b, g) => { A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g; };
  elem.forEach(e => { if (e._a === e._b) return;
    if (e.typ === 'R') stamp(e._a, e._b, 1 / Math.max(1e-6, e.R));
    else { const g = 1 / Math.max(1e-6, e.Ri); stamp(e._a, e._b, g); A[e._a][n] += e.E * g; A[e._b][n] -= e.E * g; } });
  /* Gauß mit Pivotsuche */
  for (let c = 0; c < n; c++) { let p = c, m = Math.abs(A[c][c]); for (let r = c + 1; r < n; r++) { const v = Math.abs(A[r][c]); if (v > m) { m = v; p = r; } }
    if (m < 1e-14) continue; if (p !== c) { const t = A[p]; A[p] = A[c]; A[c] = t; }
    const pr = A[c], pv = pr[c]; for (let r = c + 1; r < n; r++) { const row = A[r], f = row[c] / pv; if (f === 0) continue; for (let k = c; k <= n; k++) row[k] -= f * pr[k]; } }
  for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * V[k]; V[r] = Math.abs(A[r][r]) < 1e-14 ? 0 : s / A[r][r]; if (!isFinite(V[r])) V[r] = 0; }
  /* Masse: der Minuspol der Quelle, sonst Knoten 0 */
  const q = elem.find(e => e.typ === 'Q'); const v0 = q ? V[q._b] : 0;
  const VM = new Map(); idx.forEach((i, k) => VM.set(k, V[i] - v0));
  const I = elem.map(e => { const d = V[e._a] - V[e._b]; let i = e.typ === 'R' ? d / Math.max(1e-6, e.R) : (e.E - d) / Math.max(1e-6, e.Ri); return isFinite(i) ? i : 0; });
  return { V: VM, I };
}

/* ------------------------------------------------------------------ Helligkeit einer Glühlampe
   Tabelle statt Formel, damit Lampen in Reihe sichtbar bleiben (Konzept 4.1): 2 in Reihe 35 %, 3: 15 %, 4: 9 %, 5: 6 %. */
const HT = [[0, 0], [0.2, 0.06], [0.25, 0.09], [1 / 3, 0.15], [0.5, 0.35], [1, 1]];
export function hell(u) { u = Math.abs(u); if (u >= 1) return Math.min(2.6, u * u);
  for (let i = 1; i < HT.length; i++) if (u <= HT[i][0]) { const [a, ha] = HT[i - 1], [b, hb] = HT[i]; return ha + (hb - ha) * (u - a) / (b - a); } return 1; }
export const DUNKEL = 0.05, GLIMMT = 0.25;      /* unter 0,05 dunkel, bis 0,25 glimmt (nur Faden), darüber Lichtschein */

/* Quelle: Spannung nach Ladezustand. Über 10 % fast voll, darunter fällt sie ab. */
export const ladeFaktor = soc => soc >= 0.1 ? 0.94 + 0.06 * soc : Math.max(0, 0.94 * soc / 0.1);
export const quelleU = (S, voll) => S.block ? BLOCK_U : S.zellen * ZELLE_U * (voll ? 1 : ladeFaktor(S.soc));
export const quelleRi = S => S.block ? BLOCK_RI : Math.max(1, S.zellen) * ZELLE_RI;

/* ------------------------------------------------------------------ Netz aus dem Brett
   o: Abweichungen für Prüfungen auf einer Kopie: {druck: Set(Taster-IDs gedrückt), zu: {feld: bool}, raus: Set(Lampen),
      voll: true (volle Batterie), ohneSich: true (Sicherung raus), ohneKabel: Set(Kabel-IDs)} */
export function zuIst(S, feld, o) { if (o && o.zu && feld in o.zu) return !!o.zu[feld];
  if (feld === 'hs') return !!S.hs; const p = S.platz[feld]; if (p) return p.typ === 'taster' ? !!(o && o.druck && o.druck.has(feld)) || !!p.zu : !!p.zu;
  if (FTASTER.includes(feld)) return !!(o && o.druck && o.druck.has(feld)); return false; }
export function netz(S, o = {}) {
  const el = [], add = (feld, a, b, x) => { const e = Object.assign({ feld, a: knotenVon(a), b: knotenVon(b) }, x); el.push(e); return e; };
  const E = quelleU(S, o.voll);
  if (!S.notaus && (S.block || S.zellen > 0)) add('bat', 'bat.a', 'bat.b', { typ: 'Q', E, Ri: quelleRi(S) });
  if (S.sich === 'ok' && !o.ohneSich) add('sich', 'sich.a', 'sich.b', { typ: 'R', R: SICH_R });
  [...LAMPEN, ...KETTE].forEach(id => { const L = S.lampe[id]; if (L.locker || L.kaputt || (o.raus && o.raus.has(id))) return;
    add(id, id + '.a', id + '.b', { typ: 'R', R: ART[FELD[id].typ].R }); });
  if (S.pruef) { const f = fund(S.pruef); if (f && isFinite(f.R)) add('pr', 'pr.a', 'pr.b', { typ: 'R', R: f.R }); }
  add('kl', 'kl.a', 'kl.b', { typ: 'R', R: ART.klingel.R });
  if (S.spule) add('tm', 'tm.a', 'tm.b', { typ: 'R', R: ART.spule.R });
  add('mo', 'mo.a', 'mo.b', { typ: 'R', R: ART.motor.R });
  ['hs', ...FTASTER, ...PLAETZE].forEach(id => { if ((S.platz[id] || id === 'hs' || FTASTER.includes(id)) && zuIst(S, id, o)) add(id, id + '.a', id + '.b', { typ: 'R', R: ZU_R }); });
  S.kabel.forEach(k => { if (k.bruch || (o.ohneKabel && o.ohneKabel.has(k.id))) return; add('kabel', k.a, k.b, { typ: 'R', R: KABEL_R, kabel: k.id }); });
  return el;
}

/* Ergebnis: je Feld Spannung und Stromstärke, dazu abgeleitete Zustände der Geräte */
export function loese(S, o = {}) {
  const el = netz(S, o); const { V, I } = loeseNetz(el);
  const v = k => V.get(knotenVon(k)) || 0;
  const R = { feld: {}, kabel: {}, el, V, v, Iq: 0 };
  el.forEach((e, i) => { if (e.kabel) R.kabel[e.kabel] = I[i]; else if (e.feld === 'bat') R.Iq = I[i]; else R.feld[e.feld] = I[i]; });
  /* Geräte */
  const U = id => v(id + '.a') - v(id + '.b');
  R.lampe = {}; [...LAMPEN, ...KETTE].forEach(id => { const L = S.lampe[id], aus = L.locker || L.kaputt || (o.raus && o.raus.has(id));
    const u = aus ? 0 : U(id) / ART[FELD[id].typ].UN; R.lampe[id] = { u, h: aus ? 0 : hell(u), I: R.feld[id] || 0 }; });
  const uk = U('kl'); R.klingel = { U: uk, laeutet: Math.abs(uk) >= 4, klickt: Math.abs(uk) >= 1 && Math.abs(uk) < 4 };
  const um = U('mo'); R.motor = { U: um, dreht: Math.abs(um) >= 2 ? Math.sign(um) * Math.abs(um) / 6 : 0, brummt: Math.abs(um) >= 0.5 && Math.abs(um) < 2 };
  const it = S.spule ? Math.abs(R.feld.tm || 0) : 0, kern = S.spule ? (S.spule.kern === 'eisen' ? 1 : 0.1) : 0;
  const F = S.spule ? S.spule.n * it * kern : 0; R.riegel = { F, offen: F >= KRAFT_RIEGEL, zuckt: F > 1.5 && F < KRAFT_RIEGEL };
  R.Isich = Math.abs(R.feld.sich || 0);
  R.Ipr = Math.abs(R.feld.pr || 0);
  return R;
}

/* ------------------------------------------------------------------ Rundgang: Weg vom Pluspol durch ein Gerät zum Minuspol
   Kanten: leitend (Kosten 1), gesperrt (offener Schalter, lockere Lampe, leere Sicherung: 1000), Luft (keine Verbindung: 1e5 + Abstand).
   Ergebnis: Liste von Schritten [{von, nach, art: 'leit'|'sperr'|'luft'|'geraet'}]. Der Punkt läuft bis zum ersten nicht leitenden Schritt. */
export function kanten(S, ohneFeld) {
  const K = [];
  const leitFeld = id => { const f = FELD[id];
    if (f.typ === 'quelle') return null; if (f.typ === 'sich') return S.sich === 'ok';
    if (f.typ === 'lampe' || f.typ === 'kette') { const L = S.lampe[id]; return !(L.locker || L.kaputt); }
    if (f.typ === 'pruef') { const x = S.pruef && fund(S.pruef); return !!(x && isFinite(x.R)); }
    if (f.typ === 'spule') return !!S.spule; if (f.typ === 'klingel' || f.typ === 'motor') return true;
    if (f.typ === 'platz') return S.platz[id] ? zuIst(S, id) : false;
    if (f.typ === 'taster' || f.typ === 'schalter') return zuIst(S, id); return null; };
  FELDER.forEach(f => { if (f.typ === 'anzeige' || f.typ === 'quelle' || f.id === ohneFeld) return; const l = leitFeld(f.id); if (l === null) return;
    K.push({ a: f.id + '.a', b: f.id + '.b', art: l ? 'leit' : 'sperr', feld: f.id, geraet: true }); });
  S.kabel.forEach(k => K.push({ a: k.a, b: k.b, art: k.bruch ? 'sperr' : 'leit', kabel: k.id }));
  ['so', 'su'].forEach(s => { for (let i = 0; i + 1 < SCHIENE.n; i++) K.push({ a: s + '.' + i, b: s + '.' + (i + 1), art: 'leit', schiene: true }); });
  return K;
}
function dijkstra(K, start, sperrKnoten) {
  const ids = KL_IDS, adj = new Map(ids.map(k => [k, []]));
  K.forEach(e => { const c = e.art === 'leit' ? 1 : 1000; adj.get(e.a).push([e.b, c, e]); adj.get(e.b).push([e.a, c, e]); });
  const d = new Map(ids.map(k => [k, Infinity])), vor = new Map(), fertig = new Set(); d.set(start, 0);
  for (;;) { let u = null, m = Infinity; for (const k of ids) if (!fertig.has(k) && d.get(k) < m) { m = d.get(k); u = k; } if (u === null) break; fertig.add(u);
    if (sperrKnoten && sperrKnoten.has(u) && u !== start) continue;
    for (const [w, c, e] of adj.get(u)) if (d.get(u) + c < d.get(w)) { d.set(w, d.get(u) + c); vor.set(w, [u, e]); }
    /* Luft: zu jeder anderen Klemme, teuer, nach Abstand */
    const ku = KLEMMEN[u]; for (const w of ids) { if (fertig.has(w)) continue; const kw = KLEMMEN[w]; const c = 1e5 + Math.hypot(ku.x - kw.x, ku.y - kw.y);
      if (d.get(u) + c < d.get(w)) { d.set(w, d.get(u) + c); vor.set(w, [u, { art: 'luft', a: u, b: w }]); } } }
  return { d, vor };
}
function weg(vor, start, ziel) { const s = []; let k = ziel; while (k !== start) { const v = vor.get(k); if (!v) return null; s.unshift({ von: v[0], nach: k, art: v[1].art, e: v[1] }); k = v[0]; } return s; }
export function rundgang(S, feld) {
  const K = kanten(S, feld);
  /* Der Weg darf nicht durch die Quelle selbst, und der Hinweg nicht über den Minuspol */
  const hin = dijkstra(K, 'bat.a', new Set(['bat.b'])), rueck = dijkstra(K, 'bat.b', new Set(['bat.a']));
  const f = FELD[feld]; let g = 'leit';
  if (f.typ === 'lampe' || f.typ === 'kette') { const L = S.lampe[feld]; if (L.locker || L.kaputt) g = 'sperr'; }
  if (f.typ === 'spule' && !S.spule) g = 'sperr'; if (f.typ === 'pruef') { const x = S.pruef && fund(S.pruef); if (!(x && isFinite(x.R))) g = 'sperr'; }
  if (f.typ === 'platz') g = S.platz[feld] && zuIst(S, feld) ? 'leit' : 'sperr'; if ((f.typ === 'taster' || f.typ === 'schalter') && !zuIst(S, feld)) g = 'sperr';
  const gc = g === 'leit' ? 1 : 1000;
  const a = feld + '.a', b = feld + '.b';
  const c1 = hin.d.get(a) + gc + rueck.d.get(b), c2 = hin.d.get(b) + gc + rueck.d.get(a);
  const [x, y] = c1 <= c2 ? [a, b] : [b, a];
  const w1 = weg(hin.vor, 'bat.a', x) || [], w2 = (weg(rueck.vor, 'bat.b', y) || []).reverse().map(s => ({ von: s.nach, nach: s.von, art: s.art, e: s.e }));
  const schritte = [...w1, { von: x, nach: y, art: g === 'leit' ? 'geraet' : 'sperr', e: { feld, geraet: true } }, ...w2];
  const lucke = schritte.findIndex(s => s.art === 'sperr' || s.art === 'luft');
  return { schritte, lucke, ok: lucke < 0 && !S.notaus && (S.block || S.zellen > 0) };
}

/* ------------------------------------------------------------------ Hilfen für Prüfungen */
export const kopie = S => JSON.parse(JSON.stringify(S));
/* alle Belegungen einer Liste von Schaltern/Tastern */
export function belegungen(ids) { const out = []; for (let m = 0; m < (1 << ids.length); m++) { const z = {}; ids.forEach((id, i) => z[id] = !!(m >> i & 1)); out.push(z); } return out; }
/* Felder, die ein Schalter oder Taster sind (auf Plätzen oder fest) */
export const schalterIds = S => PLAETZE.filter(p => S.platz[p] && S.platz[p].typ === 'schalter');
export const tasterIds = S => PLAETZE.filter(p => S.platz[p] && S.platz[p].typ === 'taster');

/* Volt-Zahl wie auf einem Schild: 6 V, 4,5 V */
export const fmtV = v => (Math.round(v * 10) / 10).toString().replace('.', ',') + ' V';
