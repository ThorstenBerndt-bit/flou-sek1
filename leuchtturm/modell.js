/* Leuchtturm in der Gewitternacht: Modell (rein rechnend, ohne DOM). Alle Zahlen kommen aus zahlen.js.
   Teil 1: Gewitter (Ladung, Größenordnungen). Teil 2: Leuchtfeuer (Akku, zwei Kabel, Lampe mit temperaturabhängigem Widerstandswert).
   Teil 3: Wärterhaus (Parallelschaltung, Sicherung, Kennlinie, Notstrom).
   Anzeigen runden wie das Vielfachmessgerät; Aufträge prüfen gegen die gerundete Anzeige. */
import { ZAHLEN, W } from './zahlen.js';
export { ZAHLEN };

const cl = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Zahlen schreiben: Dezimalkomma, echtes Minus, schmales Leerzeichen vor der Einheit und als Tausendertrenner */
export const SP = ' ';
export function fmt(v, d = 0) { const s = Math.abs(v).toFixed(d).replace('.', ','); const [a, b] = s.split(',');
  const ga = a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, SP) : a; const n = Math.abs(v) < 0.5 * Math.pow(10, -d);
  return (v < 0 && !n ? '−' : '') + ga + (b !== undefined ? ',' + b : ''); }
export const mit = (v, d, u) => fmt(v, d) + SP + u;
export function lies(s) { if (s == null) return NaN; const t = String(s).trim().replace(/\s| | /g, '').replace(/[−–]/g, '-').replace(',', '.').match(/^-?\d*\.?\d+/); return t ? parseFloat(t[0]) : NaN; }
export const nahe = (ist, soll, { rel = 0, abs = 0 } = {}) => Number.isFinite(ist) && Math.abs(ist - soll) <= Math.max(abs, Math.abs(soll) * rel) + 1e-9;
export const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

/* =================================================================== Teil 1: Gewitter */
export const LADE_RATE = 0.16;                 /* Anteil je Sekunde bei vollem Aufwind (Modell der Anzeige, kein Messwert) */
export const ladungSchritt = (q, aufwind, dt) => cl(q + LADE_RATE * cl(aufwind, 0, 1) * dt, 0, 1);
export const ladungAnzeige = q => Math.floor(q * 100 + 1e-9);   /* ganze Prozent, abgerundet: 100 % erst, wenn wirklich voll */
export const SEEGANG_MAX = 0.4;                /* Wellen höchstens 40 % höher */
export const seegang = q => 1 + SEEGANG_MAX * cl(q, 0, 1);
export const DONNER_S_JE_KM = W('donner');
export const donnerVerzoegerung = km => km * DONNER_S_JE_KM;
export const BLITZ_I = W('blitzI'), BLITZ_IMAX = W('blitzImax'), SICHERUNG = W('sicherung');

/* Größenordnungen (Auftrag 3): Marker auf der logarithmischen Skala 1 A … 1 000 000 A */
export const MARKER = () => [
  { id: 'lampe', name: 'Leuchtfeuerlampe', wert: turm(4).I },
  { id: 'sicherung', name: 'Sicherung im Haus', wert: SICHERUNG },
  { id: 'blitz', name: 'Blitz (Mittel)', wert: BLITZ_I }];
/* Rückmeldung je Marker: 'groesse' (höchstens Faktor 3 daneben), 'richtung' (Reihenfolge aller Schätzungen stimmt), sonst 'weit' */
export function schaetzRueck(schaetz) { const M = MARKER(); const ord = a => a.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]).map(p => p[1]).join();
  const reihe = ord(M.map(m => schaetz[m.id])) === ord(M.map(m => m.wert));
  return M.map(m => { const f = schaetz[m.id] / m.wert; return { ...m, schaetz: schaetz[m.id], urteil: f <= 3 && f >= 1 / 3 ? 'groesse' : reihe ? 'richtung' : 'weit' }; }); }
export const SPANNUNGEN = [{ id: 'akku', name: 'Akku im Turm', wert: '24 V' }, { id: 'netz', name: 'Steckdose im Wärterhaus', wert: '230 V' }, { id: 'gewitter', name: 'Gewitterwolke gegen Meer', wert: 'mehrere Millionen Volt' }];

/* =================================================================== Teil 2: Leuchtfeuer */
export const U0 = W('akkuU'), L = W('kabelL'), RHO = W('rhoCu'), QS = [0.75, 1.5, 4], VORGABE = W('vorgabe');
export const N_CU = W('nKupfer'), E_LAD = W('e'), LICHT_ANTEIL = W('lichtAnteil') / 100;
/* Lampe: Widerstandswert steigt mit der Temperatur (Modellannahme) */
export const rLampe = U => W('lampeR0') + W('lampeRk') * Math.sqrt(Math.max(0, U) / 24);
export const rKabel = A => RHO * L / A;   /* eine Leitung */
/* Turmkreis lösen: U0 = U_L + I · 2 R_K, I = U_L / R(U_L). Fixpunkt (konvergiert schnell). an=false: offen, kein Strom. */
export function turm(A, an = true) { const Rk = rKabel(A); if (!an) return { A, an, I: 0, UL: 0, UH: 0, UR: 0, U0, RL: rLampe(0), Rk, PL: 0, PK: 0, P0: 0 };
  let U = 20; for (let i = 0; i < 80; i++) { const I = U0 / (rLampe(U) + 2 * Rk); U = I * rLampe(U); }
  const I = U / rLampe(U); return { A, an, I, UL: U, UH: I * Rk, UR: I * Rk, U0, RL: rLampe(U), Rk, PL: U * I, PK: 2 * I * I * Rk, P0: U0 * I }; }
/* Anzeige des Vielfachmessgeräts im Turm (0,1 V; 0,01 A). Konsistent gerundet: beide gleichen Kabel zeigen denselben Wert, die Lampe den Rest
   bis 24,0 V (Abweichung vom genauen Wert höchstens eine Stelle). */
export function turmAnzeige(A, an = true) { const t = turm(A, an); const UH = an ? r1(t.UH) : 0, UR = UH; const UL = an ? r1(r1(U0) - UH - UR) : 0;
  return { U: { AD: r1(U0), BC: UL, AB: UH, CD: UR }, I: r2(t.I), PL: Math.round(t.PL), PK: r1(t.PK), t }; }
/* Spannung zwischen zwei Klemmen (A Akku +, B Lampe +, C Lampe −, D Akku −), aus den Potentialen der Anzeige */
export function spannung(A, an, p, q) { if (!an) return [p, q].sort().join('') === 'AD' ? (p === 'A' ? 1 : -1) * r1(U0) : 0; const z = turmAnzeige(A, an).U; const phi = { A: z.AD, B: r1(z.AD - z.AB), C: r1(z.AD - z.AB - z.BC), D: 0 };
  return r1(phi[p] - phi[q]); }
/* Driftgeschwindigkeit v = I / (n · e · A) in m/s und Zeit für eine Leitung */
export const drift = (I, A) => I / (N_CU * E_LAD * A * 1e-6);
export const driftZeit = (I, A, s = L) => s / drift(I, A);
export const tageText = sek => { const d = sek / 86400; return d >= 10 ? fmt(d, 0) + SP + 'Tage' : d >= 1 ? fmt(d, 1) + SP + 'Tage' : fmt(sek / 3600, 0) + SP + 'Stunden'; };
/* Film: Elektronen in der Szene laufen bei 4 mm² mit FILM_V (m/s im Bild); 1 s Film entspricht so vielen Stunden */
export const FILM_V = 0.45;
export const filmFaktor = () => FILM_V / drift(turm(4).I, 4);
export const filmStunden = () => filmFaktor() / 3600;

/* =================================================================== Teil 3: Wärterhaus */
export const UN = W('netz');
export const GERAETE = [
  { id: 'lampe', name: 'Deckenlampe', P: W('gLampe') },
  { id: 'kuehl', name: 'Kühlschrank', P: W('gKuehl') },
  { id: 'funk', name: 'Funkgerät', P: W('gFunk') },
  { id: 'heiz', name: 'Heizlüfter', P: W('gHeiz') },
  { id: 'kocher', name: 'Wasserkocher', P: W('gKocher') }];
export const geraet = id => GERAETE.find(g => g.id === id);
export const iGeraet = id => geraet(id).P / UN;
/* Haus: an = Set oder Liste von ids. Zuleitung = Summe (Knotenregel). */
export function haus(an) { const L2 = [...an]; const zweige = L2.map(id => ({ id, I: iGeraet(id), anz: r2(iGeraet(id)) })); const I = zweige.reduce((s, z) => s + z.I, 0);
  return { zweige, I, anz: r2(I), loest: I > SICHERUNG, P: L2.reduce((s, id) => s + geraet(id).P, 0) }; }
/* Knotenregel mit gerundeten Anzeigen: Summe der Abzweige weicht höchstens um die Rundung ab (0,01 A je Abzweig) */
export const knotenPasst = (zu, abzweige) => Math.abs(zu - abzweige.reduce((s, x) => s + x, 0)) <= 0.005 * abzweige.length + 0.005 + 1e-9;
export const AUSLOESE = W('ausloese');

/* Kennlinie an der Werkbank: Netzgerät 0 bis 24 V in 2-V-Schritten */
export const R_DRAHT = W('draht');
export const U_STUFEN = Array.from({ length: 13 }, (_, i) => 2 * i);
export const iPruef = (p, U) => p === 'draht' ? U / R_DRAHT : U / rLampe(U);
export const iAnzeige = (p, U) => r2(iPruef(p, U));
/* R = U / I mit der Anzeige (gerundet auf 0,1 Ω); bei 0 V nicht definiert */
export const rAnzeige = (p, U) => U === 0 ? null : r1(U / iAnzeige(p, U));
/* gilt das ohmsche Gesetz? R aus den Messpunkten (U > 0) streut höchstens 5 % */
export function ohmsch(punkte) { const R = punkte.filter(p => p[0] > 0).map(p => p[0] / p[1]); if (R.length < 2) return null; const a = Math.min(...R), b = Math.max(...R); return b / a < 1.05; }
export const AUFGABE_U = 9;
export const aufgabeI = () => AUFGABE_U / R_DRAHT;

/* Notstrom */
export const AKKU_KWH = W('akkuU') * W('akkuAh') / 1000;
export const AKKU_NUTZ = AKKU_KWH * W('akkuNutzbar') / 100;
export const NACHT_H = W('nacht'), KOCHER_H = W('kocherH');
export const J_JE_KWH = 3600000;
export const FEUER_W = W('lampeP');
export const stundenGeraet = id => id === 'kocher' ? KOCHER_H : NACHT_H;
/* Energie für die Nacht in kWh (Leuchtfeuer immer dabei) */
export function notstrom(an) { const posten = [{ id: 'feuer', name: 'Leuchtfeuer', P: FEUER_W, h: NACHT_H }, ...[...an].map(id => ({ id, name: geraet(id).name, P: geraet(id).P, h: stundenGeraet(id) }))]
    .map(p => ({ ...p, kWh: p.P * p.h / 1000 }));
  const E = posten.reduce((s, p) => s + p.kWh, 0); const Pdauer = posten.filter(p => p.h === NACHT_H).reduce((s, p) => s + p.P, 0);
  const kurz = posten.filter(p => p.h < NACHT_H).reduce((s, p) => s + p.kWh, 0);
  /* reicht bis: Stunden ab 20 Uhr, bis die nutzbare Energie aufgebraucht ist (kurze Geräte zuerst) */
  const h = E <= AKKU_NUTZ ? NACHT_H : Math.max(0, (AKKU_NUTZ - kurz) * 1000 / Pdauer);
  return { posten, E, reicht: E <= AKKU_NUTZ + 1e-9, h, rest: AKKU_NUTZ - E, anteil: E / AKKU_NUTZ }; }
export const uhrzeit = h => { const m = Math.round((20 + h) * 60) % (24 * 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + SP + 'Uhr'; };
