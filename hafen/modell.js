/* Der Planetenhafen: Modell (rein rechnend, ohne DOM). Alle Zahlen kommen aus zahlen.js.
   Teil 1: Förderband, Shuttle-Bahn, Andockrampe. Teil 2: Kranfeder, Frachtwaage, Schlepper. Teil 3: drei Lieferungen.
   Einheiten im Modell: m, s, kg, N. Anzeigen runden wie die Geräte in der Szene; Aufträge prüfen gegen die gerundete Anzeige. */
import { ZAHLEN, W } from './zahlen.js';
export { ZAHLEN };

export const HAEFEN = ['mond', 'erde', 'mars'];
export const NAME = { mond: 'Mond', erde: 'Erde', mars: 'Mars' };
export const HAFEN = { mond: 'Mondhafen', erde: 'Erdhafen', mars: 'Marshafen' };
export const g = h => W({ mond: 'gMond', erde: 'gErde', mars: 'gMars' }[h]);
const cl = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Zahlen schreiben: Dezimalkomma, echtes Minus, schmales Leerzeichen vor der Einheit und als Tausendertrenner */
export const SP = ' ';
export function fmt(v, d = 0) { const s = Math.abs(v).toFixed(d).replace('.', ','); const [a, b] = s.split(',');
  const ga = a.length > 3 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, SP) : a; const n = Math.abs(v) < 0.5 * Math.pow(10, -d);
  return (v < 0 && !n ? '−' : '') + ga + (b !== undefined ? ',' + b : ''); }
export const mit = (v, d, u) => fmt(v, d) + SP + u;
/* Zahl aus einer Eingabe lesen (Komma oder Punkt, Einheit am Ende erlaubt) */
export function lies(s) { if (s == null) return NaN; const t = String(s).trim().replace(/\s| /g, '').replace(/[−–]/g, '-').replace(',', '.').match(/^-?\d*\.?\d+/); return t ? parseFloat(t[0]) : NaN; }
/* Prüfen mit relativer Toleranz (rel) oder fester (abs) */
export const nahe = (ist, soll, { rel = 0, abs = 0 } = {}) => Number.isFinite(ist) && Math.abs(ist - soll) <= Math.max(abs, Math.abs(soll) * rel) + 1e-9;
export const hafenText = h => NAME[h] + ' · g = ' + mit(g(h), 2, 'N/kg');

/* =================================================================== Teil 1 */
/* ---------- Förderband: gleichförmig, 10 m Messstrecke, Lichtschranken alle 2 m */
export const BAND = [W('band1'), W('band2'), W('band3')];
export const MESS = W('bandMess');
export const SCHRANKEN = [0, 2, 4, 6, 8, 10];
export const bandZeit = (v, s = MESS) => s / v;
/* Stoppuhr zeigt Zehntelsekunden */
export const uhrAnzeige = t => Math.round(t * 10) / 10;
/* Geschwindigkeit aus der eigenen Messung (Anzeige der Uhr) */
export const vAusMessung = (s, t) => s / uhrAnzeige(t);

/* ---------- Shuttle-Bahn: A gleichförmig (fliegender Start), B aus dem Stand beschleunigt bis vmax */
export const VA = W('shuttleA'), AB = W('shuttleB'), VBMAX = W('shuttleBmax'), BAHN = W('bahn');
export const sA = t => VA * t;
export const vA = () => VA;
const tVmax = VBMAX / AB;
export const vB = t => Math.min(AB * t, VBMAX);
export const sB = t => t <= tVmax ? 0.5 * AB * t * t : 0.5 * AB * tVmax * tVmax + VBMAX * (t - tVmax);
/* Überholen: ½·a·t² = v_A·t (solange B die Höchstgeschwindigkeit noch nicht hat) */
export function ueberholen() { const t = 2 * VA / AB; return t <= tVmax ? { t, s: sA(t) } : null; }
/* Zeit, bis ein Shuttle die Strecke L geschafft hat */
export const ankunftA = (L = BAHN) => L / VA;
export function ankunftB(L = BAHN) { const sv = 0.5 * AB * tVmax * tVmax; const t = L <= sv ? Math.sqrt(2 * L / AB) : tVmax + (L - sv) / VBMAX; return { t, v: vB(t) }; }

/* ---------- Andockrampe: gleicher Kraftstoß, Reibung bremst mit μ·g, Luftkissen reibungsfrei, Prellbock bei 30 m */
export const MASSEN = [W('kisteLeer'), W('kisteVoll')];
export const UNTERGRUND = { gummi: W('muGummi'), eis: W('muEis'), luft: W('muLuft') };
export const UNAME = { gummi: 'Gummi', eis: 'Eis', luft: 'Luftkissen' };
export const RAMPE = W('rampe');
export const v0 = m => W('anschub') / m;
export const bremsung = (u, h) => UNTERGRUND[u] * g(h);
/* Lage und Tempo t Sekunden nach dem Loslassen */
export function rampe(m, u, h, t) { const v = v0(m), a = bremsung(u, h); const tStop = a > 0 ? v / a : Infinity; const tt = Math.min(t, tStop);
  let s = v * tt - 0.5 * a * tt * tt, vv = a > 0 && t >= tStop ? 0 : v - a * tt; if (s >= RAMPE) { s = RAMPE; vv = 0; }
  return { s, v: vv, steht: vv === 0 }; }
/* Wann erreicht die Kiste den Prellbock (oder bleibt sie vorher stehen)? */
export function gleitweg(m, u, h) { const v = v0(m), a = bremsung(u, h); return a > 0 ? Math.min(RAMPE, v * v / (2 * a)) : RAMPE; }
export function gleitzeit(m, u, h) { const v = v0(m), a = bremsung(u, h); if (a > 0 && v * v / (2 * a) < RAMPE) return v / a;
  if (a === 0) return RAMPE / v; return (v - Math.sqrt(v * v - 2 * a * RAMPE)) / a; }
/* Reibungskraft beim Gleiten (für den Kraftpfeil) */
export const reibung = (m, u, h) => UNTERGRUND[u] * m * g(h);

/* =================================================================== Teil 2 */
/* ---------- Kranfeder: Hookesches Gesetz bis zur Grenze, darüber bleibende Verlängerung */
export const D = W('federD'), FGRENZE = W('federGrenze'), STUECK = W('stueck'), STUECK_MAX = W('stueckMax'), FRACHT = W('fracht');
export const gewicht = (m, h) => m * g(h);
/* elastische Verlängerung in m */
export const verlaengerung = (m, h) => gewicht(m, h) / D;
/* Feder mit Gedächtnis: bleibend wächst, wenn die Kraft über der Grenze liegt (40 % des Überschusses bleiben) */
export const bleibendNeu = (F, bleibend = 0) => F > FGRENZE ? Math.max(bleibend, 0.4 * (F - FGRENZE) / D) : bleibend;
/* gesamte Verlängerung (m): elastisch plus der größere Wert aus bleibender und gerade überdehnter Verlängerung */
export const federS = (F, bleibend = 0) => F / D + Math.max(bleibend, F > FGRENZE ? 0.4 * (F - FGRENZE) / D : 0);
/* Messlatte: Anzeige in cm mit einer Stelle */
export const cmAnzeige = s => Math.round(s * 1000) / 10;
/* Federhärte in N/cm aus einer Geraden durch den Ursprung */
export const steigungNcm = (F, scm) => F / scm;

/* ---------- Frachtwaage: Balkenwaage vergleicht Massen, Federkraftmesser misst die Gewichtskraft */
export const KISTE = W('kiste'), AUSRUESTUNG = W('ausruestung');
export const newtonAnzeige = F => Math.round(F);
/* Balkenwaage: Neigung nach Massenunterschied, nicht nach Ortsfaktor (beide Seiten im selben Hafen) */
export const balken = (mLinks, mRechts) => cl((mLinks - mRechts) / 20, -1, 1);
export const ortsfaktorAusMessung = (F, m) => F / m;

/* ---------- Schlepper: Kräfte zusammensetzen, Tauziehen als Wechselwirkung */
export const ZUG_MAX = W('zugMax'), ZUG_SCHRITT = W('zugSchritt');
/* Schlepper 1 zieht nach links (−x). Schlepper 2 zieht nach rechts (+x), um den Winkel w (Grad) zur Seite gedreht. Kräfte in kN. */
export function ersatz(F1, F2, w = 0) { const r = w * Math.PI / 180; const x = F2 * Math.cos(r) - F1, z = F2 * Math.sin(r);
  return { x, z, F: Math.hypot(x, z), winkel: Math.atan2(z, x) * 180 / Math.PI }; }
export const gleichgewicht = (F1, F2, w) => ersatz(F1, F2, w).F < 1e-6;
/* Tauziehen: jeder Schlepper stößt sich mit höchstens Haftung · Gewichtskraft vom Boden ab.
   m1, m2 in t, Kräfte in kN. Mit Düse stößt Schlepper 1 Gas aus, unabhängig vom Boden. */
export function tauziehen(h, m1, m2, duese1 = false) {
  const mu = W('haftRad'), motor = W('motor'); const haft1 = mu * m1 * g(h), haft2 = mu * m2 * g(h);   /* t · N/kg = kN */
  const p1 = duese1 ? W('duese') : Math.min(motor, haft1), p2 = Math.min(motor, haft2);
  const a = (p1 - p2) / (m1 + m2);   /* kN / t = m/s² */
  const T = (p1 * m2 + p2 * m1) / (m1 + m2);
  return { p1, p2, haft1, haft2, durch1: !duese1 && motor > haft1, durch2: motor > haft2, a, T, sieger: Math.abs(p1 - p2) < 1e-6 ? 0 : p1 > p2 ? 1 : 2 }; }

/* =================================================================== Teil 3 */
/* ---------- Lieferung 1: Förderband, Umladen, Shuttle */
export const SHUTTLE = [W('shuttle1'), W('shuttle2'), W('shuttle3')];
export function lieferung1(vBand, vShuttle) { const tb = W('lBand') / vBand, tu = W('lUmladen'), ts = W('lShuttle') / vShuttle, T = tb + tu + ts;
  return { tb, tu, ts, T, rechtzeitig: T <= W('ablegen') + 1e-9 }; }
/* Lage der Kiste zur Zeit t: Weg ab Hallentor (Band 12 m, dann Shuttle 120 m) */
export function lieferung1Weg(vBand, vShuttle, t) { const L = lieferung1(vBand, vShuttle);
  if (t <= L.tb) return { s: vBand * t, teil: 'band' }; if (t <= L.tb + L.tu) return { s: W('lBand'), teil: 'umladen' };
  const s = W('lBand') + vShuttle * Math.min(t - L.tb - L.tu, L.ts); return { s, teil: t >= L.T ? 'da' : 'shuttle' }; }

/* ---------- Lieferung 2: Kran mit Grenze 20 kN */
export const KRAN_MAX = W('kranMax') * 1000, KISTE3T = W('kiste3t');
export const kranLast = (m, h) => m * g(h);
export const kranHebt = (m, h) => kranLast(m, h) <= KRAN_MAX + 1e-9;
export const kranMaxMasse = h => KRAN_MAX / g(h);

/* ---------- Lieferung 3: Bremsen mit Haftung 0,7, Reaktionszeit 1 s */
export const V_ZUB = W('zubringer'), V_LIMIT = W('tempolimit');
export const bremsVerz = h => W('haftBremse') * g(h);
export const bremsweg = (h, v = V_ZUB) => v * v / (2 * bremsVerz(h));
export const reaktionsweg = (v = V_ZUB) => v * W('reaktion');
export const anhalteweg = (h, v = V_ZUB) => reaktionsweg(v) + bremsweg(h, v);
/* Fahrt mit Vollbremsung: Lage und Tempo t Sekunden nach dem Erkennen */
export function bremsFahrt(h, t, v = V_ZUB) { const tr = W('reaktion'), a = bremsVerz(h);
  if (t <= tr) return { s: v * t, v, phase: 'reaktion' }; const tb = Math.min(t - tr, v / a);
  return { s: v * tr + v * tb - 0.5 * a * tb * tb, v: Math.max(0, v - a * tb), phase: t - tr >= v / a ? 'steht' : 'bremsen' }; }
