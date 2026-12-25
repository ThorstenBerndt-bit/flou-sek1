/* Node-Test für das Modell des Leuchtturms: node leuchtturm/test_modell.mjs
   Prüft die Zahlen aus dem Bauauftrag und dass jede Auftragsschwelle auf der gerundeten Anzeige erreichbar ist. */
import * as M from './modell.js';
import { ZAHLEN } from './zahlen.js';
import { AUFTR, PRUEF, KC_ELEKTRIK1 } from './blaetter.js';

let fehler = 0, n = 0;
const ok = (bed, text) => { n++; if (!bed) { fehler++; console.log('FEHLER  ' + text); } else console.log('ok      ' + text); };
const nahe = (ist, soll, tol, text) => ok(Math.abs(ist - soll) <= tol, text + ': ' + (+ist).toFixed(3) + ' (erwartet ' + soll + ' ± ' + tol + ')');

/* Zahlenblatt vollständig, KC-Zeilen vorhanden */
for (const [k, e] of Object.entries(ZAHLEN)) ok(e.titel && e.einheit !== undefined && e.quelle && e.stand && ['quelle', 'modellannahme', 'modellschaetzung'].includes(e.art) && (e.art !== 'quelle' || /^https?:\/\//.test(e.url || '')), 'Zahlenblatt: ' + k);
const KC = new Set(KC_ELEKTRIK1.map(z => z[0]));
for (const a of AUFTR) ok(a.kc && a.kc.length && a.kc.every(id => KC.has(id)), 'Auftrag ' + a.id + ' trägt gültige KC-IDs');
ok(M.fmt(20390) === '20 390' && M.fmt(2039) === '2039' && M.fmt(-1.5, 1) === '−1,5' && M.lies('16,7 V') === 16.7, 'Zahlen mit Komma, Minus und schmalem Tausendertrenner');

/* Teil 1 · Blitz */
let q = 0, t = 0; while (!PRUEF.laden(q) && t < 30) { q = M.ladungSchritt(q, 1, 0.1); t += 0.1; }
ok(PRUEF.laden(q) && t < 6, 'Auftrag Ladung trennen: 60 % nach ' + t.toFixed(1) + ' s Aufwind');
ok(M.ladungAnzeige(0.999) === 99 && M.ladungAnzeige(1) === 100, 'Ladung: 100 % erst, wenn wirklich voll');
nahe(M.donnerVerzoegerung(3), 9, 1e-9, 'Donner aus 3 km nach s');
ok(M.BLITZ_I > 1000 * M.SICHERUNG, 'Blitz: elektrische Stromstärke mehr als tausendmal so groß wie die Sicherungsgrenze');

/* Teil 2 · Turmkreis für alle drei Querschnitte */
const soll = { 0.75: [16.7, 3.41], 1.5: [20.0, 3.76], 4: [22.4, 4.01] };
for (const A of M.QS) { const T = M.turm(A), Z = M.turmAnzeige(A);
  nahe(T.UL, soll[A][0], 0.06, A + ' mm²: Spannung an der Lampe in V'); nahe(T.I, soll[A][1], 0.02, A + ' mm²: elektrische Stromstärke in A');
  nahe(T.P0, T.PL + T.PK, 1e-6, A + ' mm²: Energiestromstärke Akku = Lampe + Kabel');
  nahe(T.UL + T.UH + T.UR, M.U0, 1e-6, A + ' mm²: Maschenregel ungerundet');
  ok(Math.abs(M.r1(Z.U.AB + Z.U.BC + Z.U.CD) - Z.U.AD) < 0.05, A + ' mm²: Maschenregel auf 0,1 V gerundet (' + [Z.U.AB, Z.U.BC, Z.U.CD].join(' + ') + ' = ' + Z.U.AD + ')');
  ok(PRUEF.maschen(Z.U) && PRUEF.spannungAlle(Z.U), A + ' mm²: Auftrag Maschenregel mit der Anzeige erfüllbar');
  for (const [p, q2] of [['A', 'D'], ['B', 'C'], ['A', 'B'], ['C', 'D']]) nahe(M.spannung(A, true, p, q2), Z.U[p + q2], 1e-9, A + ' mm²: Klemmen ' + p + q2 + ' wie Anzeige'); }
ok(M.spannung(4, false, 'A', 'D') === 24 && M.spannung(4, false, 'B', 'C') === 0, 'Lampe aus: nur am Akku 24 V, an der Lampe 0 V');
ok(M.turm(0.75).UL < M.turm(1.5).UL && M.turm(1.5).UL < M.turm(4).UL, 'Dickeres Kabel: mehr Spannung an der Lampe');
ok(PRUEF.kabel(4, M.turmAnzeige(4).U.BC) && !PRUEF.kabel(1.5, M.turmAnzeige(1.5).U.BC), 'Auftrag Kabel: nur mit 4 mm² mindestens ' + M.VORGABE + ' V');

/* Drift */
const v4 = M.drift(M.turm(4).I, 4); ok(v4 > 1e-6 && v4 < 1e-4, 'Driftgeschwindigkeit 4 mm² in mm/s: ' + (v4 * 1000).toFixed(4));
nahe(M.driftZeit(M.turm(4).I, 4) / 86400, 7.07, 0.1, 'Driftzeit über 45 m in Tagen');
ok(M.tageText(M.driftZeit(M.turm(4).I, 4)) === '7,1 Tage', 'Driftzeit als Text: ' + M.tageText(M.driftZeit(M.turm(4).I, 4)));
ok(M.drift(M.turm(0.75).I, 0.75) > v4, 'Im dünnen Kabel driften die Elektronen schneller');
nahe(M.filmStunden(), 1.70, 0.05, '1 s Film entspricht Stunden');

/* Teil 3 · Knotenregel und Sicherung */
nahe(M.iGeraet('heiz'), 2000 / 230, 1e-9, 'Heizlüfter: elektrische Stromstärke in A');
ok(M.haus(['heiz', 'kocher']).loest, 'Heizlüfter + Wasserkocher: Sicherung löst aus (' + M.r2(M.haus(['heiz', 'kocher']).I) + ' A)');
ok(!M.haus(['heiz']).loest && !M.haus(['kocher']).loest, 'Heizlüfter oder Wasserkocher allein: Sicherung hält');
ok(!M.haus(['heiz', 'lampe', 'kuehl', 'funk']).loest, 'Heizlüfter mit Lampe, Kühlschrank, Funkgerät: Sicherung hält');
const an3 = ['lampe', 'kuehl', 'funk'], h3 = M.haus(an3), gem = { zu: h3.anz }; h3.zweige.forEach(z => gem[z.id] = z.anz);
ok(PRUEF.knoten(an3, gem), 'Auftrag Knotenregel mit den gerundeten Anzeigen erfüllbar');
for (const kombi of [['lampe', 'kuehl', 'funk'], ['lampe', 'kuehl', 'heiz'], ['funk', 'kuehl', 'kocher'], ['lampe', 'funk', 'heiz', 'kuehl']]) { const h = M.haus(kombi);
  ok(M.knotenPasst(h.anz, h.zweige.map(z => z.anz)), 'Knotenregel gerundet: ' + kombi.join(' + ')); }

/* Kennlinie */
const dr = M.U_STUFEN.map(U => [U, M.iAnzeige('draht', U)]), la = M.U_STUFEN.map(U => [U, M.iAnzeige('lampe', U)]);
ok(M.ohmsch(dr) === true, 'Kennlinie Draht: proportional (R gleich)');
ok(M.ohmsch(la) === false, 'Kennlinie Lampe: nicht proportional (R wächst)');
ok(M.rAnzeige('lampe', 24) > 2 * M.rAnzeige('lampe', 2), 'Lampe: R bei 24 V mehr als doppelt so groß wie bei 2 V');
ok(PRUEF.kennlinie({ draht: dr.slice(0, 5), lampe: la.slice(0, 5) }), 'Auftrag Kennlinie mit fünf Messpunkten je Prüfling erfüllbar');
nahe(M.aufgabeI(), 0.75, 1e-9, '9-V-Aufgabe: elektrische Stromstärke in A'); ok(PRUEF.rechnung(0.75) && PRUEF.rechnung(M.lies('0,76')) && !PRUEF.rechnung(0.9), 'Auftrag Rechnung: 0,75 A (±0,02) wird angenommen');

/* Notstrom */
nahe(M.AKKU_KWH, 4.8, 1e-9, 'Akku: Energie in kWh'); nahe(M.AKKU_NUTZ, 3.84, 1e-9, 'Akku: nutzbar in kWh');
const ns = M.notstrom(['lampe', 'funk', 'kuehl']); nahe(ns.E, 3.12, 0.005, 'Notstrom Leuchtfeuer + Lampe + Funk + Kühlschrank in kWh'); ok(ns.reicht && PRUEF.notstrom(['lampe', 'funk', 'kuehl']), 'Auftrag Notstrom: dieser Plan reicht');
const nh = M.notstrom(['heiz']); ok(!nh.reicht && nh.h > 1 && nh.h < 3, 'Notstrom mit Heizlüfter reicht nur ' + nh.h.toFixed(2) + ' h');
ok(M.uhrzeit(nh.h).endsWith('Uhr'), 'Uhrzeit-Anzeige: ' + M.uhrzeit(nh.h));

/* Schwellen erreichbar: jede Prüfung hat einen Zustand, der sie erfüllt */
ok(Object.keys(PRUEF).length === 8, 'Acht Prüfungen für neun Aufträge (Erklären ohne Schwelle)');

console.log('\n' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden.'); process.exit(fehler ? 1 : 0);
