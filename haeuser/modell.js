/* Drei Häuser im Winter: Modell (rein rechnend, ohne DOM). Alle Zahlen kommen aus zahlen.js.
   Teil 1: Raum mit Heizkörper und Thermostat, Leistungszahl der Wärmepumpe, Energiebänder.
   Teil 2: Heizkosten pro Jahr mit Bestandteilen, Wirkungen einer Lage (Schlagzeile oder eigene Regler).
   Teil 3: Jahresbilanz in CO2-Äquivalenten, Würfelvolumen, Vergleiche, Zeitschalter 2026/2035/2045.
   Einheiten: Temperatur °C, Leistung W, Zeit s, Energie kWh, Preise ct/kWh, Kosten €. */
import { ZAHLEN, W } from './zahlen.js';
export { ZAHLEN };

export const HAEUSER = ['gas', 'fw', 'wp'];
export const NAME = { gas: 'Nr. 12', fw: 'Nr. 14', wp: 'Nr. 16' };
export const FAMILIE = { gas: 'Familie Aydın', fw: 'Familie Petersen', wp: 'Familie Nowak' };
export const HEIZUNG = { gas: 'Gas-Etagenheizung', fw: 'Fernwärme', wp: 'Wärmepumpe' };
export const fmt = (v, d = 0) => { const s = Math.abs(v).toFixed(d).replace('.', ','); const g = d === 0 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : s;
  return (v < 0 && Math.abs(v) >= 0.5 * Math.pow(10, -d) ? '−' : '') + g; };
export const vz = (v, d = 0) => (v > 0.5 * Math.pow(10, -d) ? '+' : '') + fmt(v, d);
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const K0 = 273.15;

/* ================= Teil 1: Thermostat, Raum, Leistungszahl ================= */
/* Stufe 3 ≈ 20 °C, je Stufe 4 °C */
export const soll = stufe => 20 + 4 * (stufe - 3);
/* Vorlauftemperatur der Wärmepumpe: Heizkurve linear zwischen −10 °C und +10 °C außen, unter −10 °C fortgesetzt
   (Regler bis −15 °C), +2 K je Stufe über 3 */
export const TA_MIN = -15, TA_MAX = 10;
export function vorlauf(ta, stufe = 3) { const a = W('vlKalt'), b = W('vlMild'); const t = cl(ta, TA_MIN, TA_MAX);
  return a + (b - a) * (t + 10) / 20 + W('vlStufe') * (stufe - 3); }
/* Kelvin-Temperaturen des Kreisprozesses: kalt = Außenluft − 6 K, warm = Vorlauf + 4 K */
export const tKalt = ta => ta - 6;
export const tWarm = (ta, stufe) => vorlauf(ta, stufe) + 4;
const carnot = (ta, stufe) => { const th = tWarm(ta, stufe) + K0, tc = tKalt(ta) + K0; return th / (th - tc); };
/* Gütegrad η so, dass bei −2 °C und Stufe 3 die Leistungszahl copZiel herauskommt */
export const ETA = W('copZiel') / carnot(-2, 3);
export const cop = (ta, stufe = 3) => ETA * carnot(ta, stufe);
/* Leistungszahl so, wie die Anzeige sie zeigt (eine Nachkommastelle) */
export const copAnzeige = (ta, stufe = 3) => Math.round(cop(ta, stufe) * 10) / 10;
export const carnotCop = (ta, stufe = 3) => carnot(ta, stufe);

/* Raum: C · dT/dt = P_heiz − UA · (T_innen − T_außen).
   Thermostatventil: proportional, ab 2 K unter Soll voll offen. Die Heizleistung ist begrenzt (pMax):
   Stufe 5 heizt nicht schneller als Stufe 3, nur weiter. */
export const UA = W('ua'), PMAX = W('pMax'), CRAUM = W('ua') * W('tau') * 3600;
export function ventil(Ti, ta, stufe) { const s = soll(stufe); const bedarf = UA * (s - ta) / PMAX;   /* Anteil, der das Soll gerade hält */
  return cl(bedarf + (s - Ti) / 2, 0, 1); }
export function raumNeu(stufe = 3, ta = -2) { const Ti = soll(stufe); return { Ti, stufe, ventil: ventil(Ti, ta, stufe), P: 0, Pverlust: 0, E: 0, Equelle: 0 }; }
/* ein Schritt von h Sekunden; exakte Lösung bei festem Ventil */
export function raumSchritt(r, ta, h) {
  r.ventil = ventil(r.Ti, ta, r.stufe); r.P = r.ventil * PMAX;
  const Tinf = ta + r.P / UA, k = UA / CRAUM; r.Ti = Tinf + (r.Ti - Tinf) * Math.exp(-k * h);
  r.Pverlust = UA * (r.Ti - ta); r.E += r.P * h / 3.6e6; return r; }
/* Heizkörpertemperatur (Anzeige): zwischen Raumluft und Vorlauf, je nach Ventil */
export const heizkoerperT = (r, vl = 55) => r.Ti + (vl - r.Ti) * Math.pow(r.ventil, 0.6);
/* Energie aus der Quelle für eine Heizleistung P: Gas (Nutzungsgrad), Fernwärme (Kraftwerk, Netzverlust), Wärmepumpe (Strom) */
export function quelle(haus, P, ta, stufe) {
  if (haus === 'gas') { const ein = P / W('nutzungsgrad'); return { ein, abgas: ein - P, gasM3h: ein / 1000 / W('gasBrennwert') }; }
  if (haus === 'fw') { const netz = P / (1 - W('netzverlust') / 100); return { ein: netz, verlust: netz - P, brennstoff: netz * W('kwkBrennstoff') / W('kwkWaerme') }; }
  const c = cop(ta, stufe); return { ein: P / c, umwelt: P - P / c, cop: c };
}

/* Faustregel: 1 °C mehr Raumtemperatur ≈ x % mehr Heizenergie (Verhältnis zur mittleren Temperaturdifferenz der Heizperiode) */
export const prozentJeGrad = () => 100 / (20 - W('tMittel'));

/* Energiebänder in Teilen (aus 10 Teilen beim Brennstoff, bei der Wärmepumpe aus 1 Teil Strom) */
export function band(haus, ta = -2, stufe = 3) {
  if (haus === 'gas') { const n = W('nutzungsgrad'); return { ein: [['chemisch', 10]], aus: [['thermisch', 10 * n], ['umgebung', 10 * (1 - n)]] }; }
  if (haus === 'kw-ohne') return { ein: [['chemisch', W('kwkBrennstoff')]], aus: [['elektrisch', W('kwkStromOhne')], ['umgebung', W('kwkAbwaermeOhne')], ['umgebung', W('kwkVerlust')]] };
  if (haus === 'kwk') return { ein: [['chemisch', W('kwkBrennstoff')]], aus: [['elektrisch', W('kwkStrom')], ['thermisch', W('kwkWaerme')], ['umgebung', W('kwkVerlust')]] };
  if (haus === 'fw') { const w = W('kwkWaerme'), v = w * W('netzverlust') / 100; return { ein: [['thermisch', w]], aus: [['thermisch', w - v], ['umgebung', v]] }; }
  const c = cop(ta, stufe); return { ein: [['elektrisch', 1], ['umgebung', c - 1]], aus: [['thermisch', c]] };
}

/* ================= Teil 2: Heizkosten ================= */
/* Jahreswärme bei Raumtemperatur T: Heizanteil skaliert mit der Temperaturdifferenz, Warmwasser bleibt */
export function jahresWaerme(T = 20) { const q = W('waermebedarf'), ww = W('warmwasser');
  return ww + (q - ww) * (T - W('tMittel')) / (20 - W('tMittel')); }
/* Endenergie (gekaufte kWh) */
export function endenergie(haus, Q, lage = {}) {
  if (haus === 'gas') return Q / W('nutzungsgrad');
  if (haus === 'fw') return Q;
  return Q / (lage.jaz || W('jaz')); }

const MW = 1 + W('mwst') / 100;
/* Grundlage 2026 und Änderungen. lage: { co2, gasBeschaffungPlus (Anteil), gasNetzPlus (ct brutto), stromsteuer (ct netto), wpStromPlus (ct brutto),
   fwPlus (ct brutto), fwCo2Faktor, gasOhneCo2 (ct brutto, eigene Schlagzeile), wpPreis (ct brutto, eigene Schlagzeile) } */
export const LAGE0 = Object.freeze({ co2: W('co2Preis'), gasBeschaffungPlus: 0, gasNetzPlus: 0, stromsteuer: W('stromsteuer'), wpStromPlus: 0, wpNetzPlus: 0, fwPlus: 0, fwCo2Faktor: 1, gasOhneCo2: null, wpPreis: null });
/* CO2-Anteil am Gaspreis (brutto): direktes CO2 der Verbrennung mal CO2-Preis, plus Mehrwertsteuer */
export const gasCo2ct = co2 => W('gasDirekt') / 1000 * co2 / 10 * MW;   /* g/kWh → kg/kWh · €/t / 1000 → €/kWh; ·100 ct */
/* Preisbestandteile in ct/kWh (brutto, Mehrwertsteuer bei Steuern und Abgaben bzw. anteilig bei Gas wie in der BDEW-Analyse) */
export function preis(haus, lage = LAGE0) {
  const L = { ...LAGE0, ...lage };
  const gp = W('gasPreis');
  const gB0 = gp * W('gasAnteilBeschaffung') / 100, gN0 = gp * W('gasAnteilNetz') / 100, gS0 = gp * W('gasAnteilSteuern') / 100 - gasCo2ct(W('co2Preis'));
  /* Änderung des Gaspreises ohne CO2-Anteil, brutto (mit Mehrwertsteuer): Börse (netto auf den Beschaffungsanteil, dazu 19 %)
     oder eigene Schlagzeile (Regler setzt den Bruttopreis ohne CO2-Anteil) */
  const gasDelta = L.gasOhneCo2 != null ? L.gasOhneCo2 - (gp - gasCo2ct(W('co2Preis'))) : gB0 * L.gasBeschaffungPlus * MW;
  if (haus === 'gas') {
    /* angezeigt werden Nettobestandteile; die Mehrwertsteuer auf die Änderung steht bei Steuern und Abgaben */
    const t = { energie: gB0 + gasDelta / MW, netz: gN0 + L.gasNetzPlus, co2: gasCo2ct(L.co2), steuern: gS0 + gasDelta * (1 - 1 / MW) };
    return { ...t, summe: t.energie + t.netz + t.co2 + t.steuern };
  }
  /* Fernwärme reagiert zur Hälfte auf die Gaspreisänderung (brutto), umgelegt auf gelieferte Wärme (Netzverlust) */
  if (haus === 'fw') {
    const netto0 = W('fwPreis') / MW, n = W('fwNetz'), c = W('fwCo2'), e = netto0 - n - c;
    const folg = W('fwFolgtGas') / 100 * gasDelta / (1 - W('netzverlust') / 100);
    /* Änderungen sind brutto angegeben; angezeigt werden die Nettobestandteile, die Mehrwertsteuer steht bei Steuern und Abgaben */
    const eN = e + (folg + L.fwPlus) / MW, netto = eN + n + c;
    return { energie: eN, netz: n, co2: c, steuern: netto * (MW - 1), summe: netto * MW };
  }
  /* Wärmepumpe */
  const brutto0 = W('wpStrom'), netto0 = brutto0 / MW;
  const nN = W('wpNetz'), nU = W('wpUmlagen'), nS0 = W('stromsteuer'), nE0 = netto0 - nN - nU - nS0;
  let nE = nE0 + L.wpStromPlus / MW;
  if (L.wpPreis != null) nE = L.wpPreis / MW - nN - nU - L.stromsteuer;
  const nNL = nN + L.wpNetzPlus, netto = nE + nNL + nU + L.stromsteuer;
  return { energie: nE, netz: nNL, co2: 0, steuern: nU + L.stromsteuer + netto * (MW - 1), summe: netto * MW };
}
/* Heizkosten pro Jahr in € mit Bestandteilen */
export function kosten(haus, lage = LAGE0, T = 20) {
  const Q = jahresWaerme(T), kwh = endenergie(haus, Q, lage), p = preis(haus, lage);
  const e = x => x * kwh / 100;
  return { kwh, Q, ctkwh: p.summe, gesamt: e(p.summe), teile: { energie: e(p.energie), netz: e(p.netz), co2: e(p.co2), steuern: e(p.steuern) } };
}
export const alleKosten = (lage = LAGE0, T = { gas: 20, fw: 20, wp: 20 }) => Object.fromEntries(HAEUSER.map(h => [h, kosten(h, lage, typeof T === 'number' ? T : T[h])]));
/* Wirkung einer Lage gegenüber 2026 in €/Jahr */
export const wirkung = (lage, T) => { const a = alleKosten(LAGE0, T), b = alleKosten(lage, T); return Object.fromEntries(HAEUSER.map(h => [h, b[h].gesamt - a[h].gesamt])); };
/* Bewertung einer Schätzung: Richtung (Vorzeichen, ±20 € gilt als „bleibt etwa gleich“) und Größenordnung (±40 €) */
export const richtung = v => Math.abs(v) <= 20 ? 0 : Math.sign(v);
/* Größenordnung nur, wenn die Richtung stimmt: Abstand höchstens 25 € oder 35 % des Modellwerts (das Größere) */
export const toleranz = modell => Math.max(25, 0.35 * Math.abs(modell));
export const bewerte = (schaetzung, modell) => { const r = richtung(schaetzung) === richtung(modell); return { richtung: r, groesse: r && Math.abs(schaetzung - modell) <= toleranz(modell) }; };

/* Aufteilung des CO2-Preises zwischen Mieter und Vermieter (nur für das Gas im Haus) */
export function co2Aufteilung(lage = LAGE0, T = 20) {
  const kwh = endenergie('gas', jahresWaerme(T)), kg = kwh * W('gasDirekt') / 1000, proM2 = kg / W('flaeche');
  const stufe = W('co2Stufen').find(s => proM2 < s[0]); const vermieter = stufe[1];
  const euro = kosten('gas', lage, T).teile.co2;
  return { kg, proM2, vermieter, mieter: 100 - vermieter, euroMieter: euro * (100 - vermieter) / 100, euroVermieter: euro * vermieter / 100 };
}

/* ================= Teil 3: Klimabilanz ================= */
export const JAHRE = [2026, 2035, 2045];
export function faktor(haus, jahr = 2026, lage = LAGE0) {
  const L = { ...LAGE0, ...lage };
  if (haus === 'gas') return W('efGas');
  if (haus === 'fw') return ({ 2026: W('efFwGas'), 2035: W('fw2035'), 2045: W('fw2045') })[jahr] * L.fwCo2Faktor;
  return ({ 2026: W('stromMix'), 2035: W('stromMix2035'), 2045: W('stromMix2045') })[jahr];
}
/* Jahresbilanz in t CO2-Äquivalenten (mit Vorketten) */
export function bilanz(haus, jahr = 2026, lage = LAGE0, T = 20) { const kwh = endenergie(haus, jahresWaerme(T), lage); return kwh * faktor(haus, jahr, lage) / 1e6; }
export const alleBilanzen = (jahr = 2026, lage = LAGE0, T = { gas: 20, fw: 20, wp: 20 }) => Object.fromEntries(HAEUSER.map(h => [h, bilanz(h, jahr, lage, typeof T === 'number' ? T : T[h])]));
/* direktes CO2 der Verbrennung im Haus (nur Gas), maßgeblich für den nationalen CO2-Preis */
export const direktCo2 = (T = 20) => endenergie('gas', jahresWaerme(T)) * W('gasDirekt') / 1e6;
/* Volumen und Kantenlänge des CO2-Würfels bei 0 °C und Normaldruck */
export const volumen = t => t * 1000 / W('co2Dichte');
export const kante = t => Math.cbrt(volumen(t));
/* Vergleiche je Familie und Jahr */
export const fluege = t => t / W('flug');
export const eisflaeche = t => t * W('eis');
export const anteilWohnen = t => t / W('personen') / W('fussWohnen');
export const anteilFuss = t => t / W('personen') / W('fussabdruck');
/* Jahr, ab dem die Fernwärme weniger als halb so viel ausstößt wie die Gastherme */
export const jahrHalb = (lage = LAGE0) => JAHRE.find(j => bilanz('fw', j, lage) < 0.5 * bilanz('gas', j, lage));
