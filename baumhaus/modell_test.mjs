/* Tests für den Netzlöser des Baumhauses: node baumhaus/modell_test.mjs */
import * as M from './modell.js';
let fehler = 0, n = 0;
const ok = (b, t) => { n++; if (!b) { fehler++; console.log('FEHLER: ' + t); } };
const nah = (a, b, e, t) => ok(Math.abs(a - b) <= e, t + ' (ist ' + a.toFixed(4) + ', soll ' + b + ')');
const kabel = (S, a, b) => S.kabel.push({ id: 'x' + S.nId++, a, b });
const keinNaN = (R, t) => { let gut = true; R.V.forEach(v => { if (!isFinite(v)) gut = false; }); Object.values(R.kabel).forEach(i => { if (!isFinite(i)) gut = false; }); ok(gut, t + ': kein NaN'); };

/* 1 leeres Brett */
{ const S = M.neu(); const R = M.loese(S); keinNaN(R, 'leer'); nah(R.Iq, 0, 1e-6, 'leer: kein Strom'); }
/* 2 eine Lampe */
{ const S = M.neu(); kabel(S, 'bat.a', 'lw.a'); kabel(S, 'lw.b', 'bat.b'); const R = M.loese(S); keinNaN(R, 'eine Lampe');
  ok(R.lampe.lw.h > 0.95, 'eine Lampe hell'); nah(R.Iq, 0.1, 0.005, 'eine Lampe 0,1 A'); ok(M.rundgang(S, 'lw').ok, 'Rundgang eine Lampe ok'); }
/* 3 zwei in Reihe: je 35 %, gleich hell, gleiche Stromstärke */
{ const S = M.neu(); kabel(S, 'bat.a', 'lw.a'); kabel(S, 'lw.b', 'lz.a'); kabel(S, 'lz.b', 'bat.b'); const R = M.loese(S);
  nah(R.lampe.lw.h, 0.35, 0.02, 'Reihe 2: Helligkeit'); nah(R.lampe.lw.h, R.lampe.lz.h, 1e-6, 'Reihe 2: gleich hell'); nah(R.lampe.lw.I, R.lampe.lz.I, 1e-9, 'Reihe 2: vor und hinter gleich viel'); }
/* 4 drei parallel über die Schienen */
{ const S = M.neu(); kabel(S, 'bat.a', 'so.0'); kabel(S, 'bat.b', 'su.0'); ['lw', 'lz', 'la'].forEach((l, i) => { kabel(S, 'so.' + (i + 1), l + '.a'); kabel(S, l + '.b', 'su.' + (i + 1)); });
  const R = M.loese(S); ['lw', 'lz', 'la'].forEach(l => ok(R.lampe[l].h >= 0.9, 'parallel 3: ' + l + ' hell ' + R.lampe[l].h.toFixed(2)));
  /* Kurzschluss dazu: Schiene oben an Schiene unten */
  kabel(S, 'so.5', 'su.5'); const K = M.loese(S); ok(K.Iq > 5, 'Kurzschluss: viel Strom ' + K.Iq.toFixed(1)); ok(K.lampe.lw.h < M.DUNKEL, 'Kurzschluss: Lampe aus ' + K.lampe.lw.h.toFixed(3));
  const glueh = Object.entries(K.kabel).filter(([, i]) => Math.abs(i) > 2).map(([k]) => k); ok(glueh.length === 3, 'Kurzschluss: genau drei Kabel im Weg (' + glueh.join(',') + ')'); keinNaN(K, 'Kurzschluss'); }
/* 5 Sicherung im Weg */
{ const S = M.neu(); S.sich = 'ok'; kabel(S, 'bat.a', 'sich.a'); kabel(S, 'sich.b', 'so.0'); kabel(S, 'so.1', 'su.1'); kabel(S, 'su.0', 'bat.b');
  const R = M.loese(S); ok(R.Isich > M.SICH_A, 'Sicherung: Strom über Schwelle ' + R.Isich.toFixed(1)); const o = M.loese(S, { ohneSich: true }); nah(o.Iq, 0, 1e-6, 'ohne Sicherung kein Strom'); }
/* 6 Lichterkette ab Werk: L3 locker, Enden lose */
{ const S = M.neu(); kabel(S, 'bat.a', 'k1.a'); kabel(S, 'k5.b', 'bat.b'); let R = M.loese(S); ok(KETTE(R) < 1e-6, 'Kette: dunkel mit lockerem L3');
  const rg = M.rundgang(S, 'k1'); ok(rg.lucke >= 0 && rg.schritte[rg.lucke].e.feld === 'k3', 'Rundgang findet L3 (' + JSON.stringify(rg.schritte[rg.lucke]) + ')');
  S.lampe.k3.locker = false; R = M.loese(S); M.KETTE.forEach(k => nah(R.lampe[k].h, 0.06, 0.01, 'Kette in Reihe glimmt ' + k)); }
function KETTE(R) { return M.KETTE.reduce((s, k) => s + R.lampe[k].h, 0); }
/* 7 Motor: Polung */
{ const S = M.neu(); kabel(S, 'bat.a', 'mo.a'); kabel(S, 'mo.b', 'bat.b'); const a = M.loese(S).motor.dreht; S.kabel = []; kabel(S, 'bat.a', 'mo.b'); kabel(S, 'mo.a', 'bat.b'); const b = M.loese(S).motor.dreht;
  ok(a > 0.9 && b < -0.9, 'Motor dreht je nach Polung (' + a.toFixed(2) + ', ' + b.toFixed(2) + ')'); S.zellen = 1; ok(M.loese(S).motor.dreht === 0, 'Motor steht unter 2 V'); }
/* 8 Schalter und Taster auf Plätzen, Prüfung über Belegungen */
{ const S = M.neu(); S.platz.p1 = { typ: 'schalter', zu: false }; kabel(S, 'bat.a', 'p1.a'); kabel(S, 'p1.b', 'lw.a'); kabel(S, 'lw.b', 'bat.b');
  ok(M.loese(S).lampe.lw.h === 0 || M.loese(S).lampe.lw.h < M.DUNKEL, 'Schalter offen: dunkel'); ok(M.loese(S, { zu: { p1: true } }).lampe.lw.h > 0.9, 'Schalter zu (Kopie): hell'); ok(!S.platz.p1.zu, 'Kopie ändert nichts');
  const rg = M.rundgang(S, 'lw'); ok(rg.lucke >= 0 && rg.schritte[rg.lucke].e.feld === 'p1', 'Rundgang hält am offenen Schalter'); }
/* 9 Türmagnet */
{ const S = M.neu(); S.spule = { n: 60, kern: 'eisen' }; kabel(S, 'bat.a', 'tg.a'); kabel(S, 'tg.b', 'tm.a'); kabel(S, 'tm.b', 'bat.b');
  ok(!M.loese(S).riegel.offen, 'Riegel zu ohne Taster'); ok(M.loese(S, { druck: new Set(['tg']) }).riegel.offen, 'Riegel offen mit Geheimtaster');
  S.spule.n = 20; ok(!M.loese(S, { druck: new Set(['tg']) }).riegel.offen && M.loese(S, { druck: new Set(['tg']) }).riegel.zuckt, '20 Windungen: zuckt nur');
  S.spule = { n: 120, kern: 'holz' }; ok(!M.loese(S, { druck: new Set(['tg']) }).riegel.offen, 'Holzkern: zu schwach'); }
/* 10 Blockbatterie an Lampe: zu viel */
{ const S = M.neu(); S.block = true; kabel(S, 'bat.a', 'lw.a'); kabel(S, 'lw.b', 'bat.b'); const u = M.loese(S).lampe.lw.u; ok(u > 1.4, 'Blockbatterie: Lampe überlastet u=' + u.toFixed(2)); }
/* 11 Kabelbruch, schwebende Teilnetze, ohne Quelle */
{ const S = M.neu(); S.zellen = 0; kabel(S, 'lw.a', 'lz.a'); kabel(S, 'so.3', 'lw.b'); const R = M.loese(S); keinNaN(R, 'ohne Quelle'); nah(R.Iq, 0, 1e-9, 'ohne Quelle kein Strom');
  const T = M.neu(); kabel(T, 'bat.a', 'lw.a'); T.kabel.push({ id: 'br', a: 'lw.b', b: 'bat.b', bruch: true }); ok(M.loese(T).lampe.lw.h < M.DUNKEL, 'Kabelbruch: dunkel');
  const rg = M.rundgang(T, 'lw'); ok(rg.lucke >= 0 && rg.schritte[rg.lucke].e.kabel === 'br', 'Rundgang hält am gebrochenen Kabel'); }
/* 12 Rundgang ohne Kabel am Gerät: Luft */
{ const S = M.neu(); kabel(S, 'bat.a', 'so.0'); const rg = M.rundgang(S, 'la'); ok(rg.lucke >= 0 && rg.schritte[rg.lucke].art === 'luft', 'Rundgang: Luftlücke'); }
/* 13 Bleistift in der Prüfstrecke */
{ const S = M.neu(); S.pruef = 'bleistift'; kabel(S, 'bat.a', 'pr.a'); kabel(S, 'pr.b', 'la.a'); kabel(S, 'la.b', 'bat.b'); const h = M.loese(S).lampe.la.h; ok(h > M.GLIMMT && h < 0.9, 'Bleistift: schwächer ' + h.toFixed(2));
  S.pruef = 'stiefel'; ok(M.loese(S).lampe.la.h < M.DUNKEL, 'Gummistiefel: dunkel'); }
/* 14 alles an: Summe unter der Sicherung */
{ const S = M.neu(); S.lampe.k3.locker = false; S.spule = { n: 60, kern: 'eisen' }; kabel(S, 'bat.a', 'so.0'); kabel(S, 'bat.b', 'su.0');
  ['lw', 'lz', 'la', 'k1', 'k2', 'k3', 'k4', 'k5', 'kl', 'tm', 'mo'].forEach((l, i) => { kabel(S, 'so.' + (i % 11 + 1), l + '.a'); kabel(S, l + '.b', 'su.' + (i % 11 + 1)); });
  S.kabel = S.kabel.filter(k => !k.werk); const R = M.loese(S); ok(R.Iq < M.SICH_A, 'alles an bleibt unter 2 A: ' + R.Iq.toFixed(2)); M.KETTE.forEach(k => ok(R.lampe[k].h > 0.8, 'alles an: ' + k + ' ' + R.lampe[k].h.toFixed(2))); }
console.log(n + ' Prüfungen, ' + fehler + ' Fehler'); process.exit(fehler ? 1 : 0);
