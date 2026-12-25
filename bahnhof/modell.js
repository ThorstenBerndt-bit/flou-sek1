/* Nachtzug-Bahnhof in den Bergen: Modell (rein rechnend, ohne DOM). Alle Zahlen kommen aus zahlen.js.
   Ort 1 Gleisspule (Induktion durch einen vorbeifahrenden Magneten), Ort 2 Bremsgleis (Wirbelstrombremse),
   Ort 3 Lok von innen (Motor, Generator, Energiebilanz), Ort 4 Umspannwerk (Transformator, Fernleitung).
   Koordinaten wie in der Szene: x nach rechts, y nach oben, z zur Kamera. Aufträge prüfen gegen die gerundete Anzeige. */
import { ZAHLEN, W } from './zahlen.js';
export { ZAHLEN };
const cl = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Zahlen schreiben: Dezimalkomma, echtes Minus, schmales Leerzeichen vor der Einheit und als Tausendertrenner */
export const SP = '\u202f';
export function fmt(v, d = 0) { const s = Math.abs(v).toFixed(d).replace('.', ','); const [a, b] = s.split(',');
  const ga = a.length > 3 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, SP) : a; const n = Math.abs(v) < 0.5 * Math.pow(10, -d);
  return (v < 0 && !n ? '−' : '') + ga + (b !== undefined ? ',' + b : ''); }
export const mit = (v, d, u) => fmt(v, d) + SP + u;
export function lies(s) { if (s == null) return NaN; const t = String(s).trim().replace(/[\s\u202f\u00a0]/g, '').replace(/[−–]/g, '-').replace(',', '.').match(/^-?\d*\.?\d+/); return t ? parseFloat(t[0]) : NaN; }
export const r0 = v => Math.round(v), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
export const kmh = v => v * 3.6, ms = k => k / 3.6;
export const G = W('g');
export const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* =================================================================== Ort 1: Gleisspule
   Die Spule liegt im Gleis, ihre Achse steht senkrecht. Positive Richtung der Achse: nach oben.
   Umlaufsinn dazu (Rechte-Hand-Regel): von oben gesehen gegen den Uhrzeigersinn.
   pol = +1: Der Nordpol zeigt nach unten, sein Feld geht nach unten durch die Spule. Der Fluss ist dann negativ: Phi = −pol · Phi0 · exp(−(x/a)²).
   Induktionsgesetz U = −N · dPhi/dt. Kommt der Nordpol näher, ist U positiv: Der Strom liefe von oben gesehen gegen den Uhrzeigersinn,
   sein Feld zeigte nach oben, also gegen die Änderung (lenzsche Regel). Die Elektronen laufen andersherum. */
export const PHI0 = W('phi0'), A_FELD = W('breiteA'), N_MIN = W('nMin'), N_MAX = W('nMax');
export const U_RELAIS = W('uRelais'), U_SCHUTZ = W('uSchutz'), V_LANG = W('vLang'), V_SCHNELL = W('vMaxZug');
export const fluss = (x, pol = 1) => -pol * PHI0 * Math.exp(-(x * x) / (A_FELD * A_FELD));
export const flussBetrag = x => Math.abs(fluss(x));
/* Spannung bei Lage x und Geschwindigkeit v (m/s), analytisch aus −N · dPhi/dx · v */
export const uSpule = (x, v, N, pol = 1) => -N * (-pol * PHI0) * Math.exp(-(x * x) / (A_FELD * A_FELD)) * (-2 * x / (A_FELD * A_FELD)) * v;
export const uScheitel = (N, vKmh) => N * PHI0 * ms(vKmh) / A_FELD * Math.SQRT2 * Math.exp(-0.5);
export const X_SCHEITEL = A_FELD / Math.SQRT2;
export const uAnzeige = (N, vKmh) => r2(uScheitel(N, vKmh));
export const schaltet = u => u >= U_RELAIS - 1e-9, schutz = u => u > U_SCHUTZ + 1e-9;
export const prueffahrt = (N, vKmh) => { const u = uAnzeige(N, vKmh); return { u, schaltet: schaltet(u), schutz: schutz(u), ok: schaltet(u) && !schutz(u) }; };
export const nPasst = N => prueffahrt(N, V_LANG).ok && prueffahrt(N, V_SCHNELL).ok;
export const nLoesungen = () => { const L = []; for (let n = N_MIN; n <= N_MAX; n += 10) if (nPasst(n)) L.push(n); return L; };
/* Fahrt mit gleichbleibendem Tempo von −X_FAHRT bis +X_FAHRT */
export const X_FAHRT = 1.2;
export const fahrtDauer = vKmh => 2 * X_FAHRT / ms(vKmh);
export function kurve(N, vKmh, pol = 1, n = 160) { const v = ms(vKmh), T = fahrtDauer(vKmh), P = []; for (let i = 0; i <= n; i++) { const t = T * i / n, x = -X_FAHRT + v * t; P.push([t, uSpule(x, v, N, pol), x]); } return P; }

/* =================================================================== Ort 2: Bremsgleis
   Der Wagen rollt nach rechts (+x). s = 0: Die Vorderkante der Platte erreicht das erste Magnetpaar. Die Paare stehen fest am Gleis im Abstand von 0,30 m.
   Jedes ausgefahrene Paar wirkt, solange die 8,0 m lange Platte in seinem Spalt ist. Bremskraft: F = n(s) · k · Stofffaktor · v (n(s): so viele Paare sind gerade gefüllt).
   Vorn (zur Kamera) steht der Nordpol, hinten der Südpol: Das Feld im Spalt zeigt nach hinten (−z). */
export const M_WAGEN = W('mWagen'), K_BREMS = W('kBrems'), L_PLATTE = W('lPlatte'), D_MAG = W('abstandM'), N_MAG = 8, A_ROLL = W('aRoll'), V_SANFT = W('vSanft'), NEIGUNG = W('neigung');
export const S_ENDE = L_PLATTE + (N_MAG - 1) * D_MAG + 0.2;            /* hier berührt der Wagen den Prellbock: alle Paare liegen dann hinter der Platte */
export const POL_B = 0.2;                                              /* Breite eines Pols */
export const PLATTEN = {
  cu: { id: 'cu', name: 'Kupfer', faktor: 1, dichte: W('dichteCu'), c: W('cCu') },
  al: { id: 'al', name: 'Aluminium', faktor: W('sAl'), dichte: W('dichteAl'), c: W('cAl') },
  schlitz: { id: 'schlitz', name: 'Kupfer, geschlitzt', faktor: W('sSchlitz'), dichte: W('dichteCu'), c: W('cCu') },
  plast: { id: 'plast', name: 'Kunststoff', faktor: 0, dichte: 1400, c: 1000 } };
export const plattenMasse = p => PLATTEN[p].dichte * L_PLATTE * W('hPlatte') * W('dPlatte');
/* Reihenfolge, in der die Paare ausgefahren werden: von der Mitte nach außen */
export const REIHE = [3, 4, 2, 5, 1, 6, 0, 7];
export const aktiv = n => { const a = new Array(N_MAG).fill(false); for (let i = 0; i < n; i++) a[REIHE[i]] = true; return a; };
/* Anteil des Pols i, den die Platte bei s gerade füllt (0 … 1); Mitte des Pols bei i · 0,30 m + POL_B/2 */
export const deckung = (i, s) => { const p0 = i * D_MAG, vorn = s, hinten = s - L_PLATTE; return cl((Math.min(vorn, p0 + POL_B) - Math.max(hinten, p0)) / POL_B, 0, 1); };
export const wirksam = (n, s) => { const a = aktiv(n); let k = 0; for (let i = 0; i < N_MAG; i++) if (a[i]) k += deckung(i, s); return k; };
export const bremsKraft = (n, platte, s, v) => -wirksam(n, s) * K_BREMS * PLATTEN[platte].faktor * v;
export const hangKraft = geneigt => geneigt ? M_WAGEN * G * Math.sin(NEIGUNG * Math.PI / 180) : 0;
export const starthoehe = v0 => v0 * v0 / (2 * G);
export const eBew = v => 0.5 * M_WAGEN * v * v;
export const DT_BREMS = 0.002;
export const bremsStart = (n, platte, v0, geneigt = false) => ({ n, platte, v0, geneigt, s: 0, v: v0, t: 0, F: 0, eBrems: 0, eRoll: 0, eHang: 0, fertig: false, steht: false, angekommen: false });
/* rechnet dt Sekunden in Schritten von 2 ms (Mittelwert der Geschwindigkeit je Schritt, damit die Energiebilanz stimmt) */
export function bremsSchritt(z, dt) { let rest = dt; while (rest > 1e-9 && !z.fertig) { const h = Math.min(DT_BREMS, rest); rest -= h;
    const Fr = z.v > 0 ? -M_WAGEN * A_ROLL : 0, Fh = hangKraft(z.geneigt); z.F = bremsKraft(z.n, z.platte, z.s, z.v);
    let v1 = z.v + (z.F + Fr + Fh) / M_WAGEN * h; let hh = h; if (v1 <= 0) { const a = (z.F + Fr + Fh) / M_WAGEN; hh = a < 0 ? Math.min(h, -z.v / a) : h; v1 = 0; }
    const vm = (z.v + v1) / 2, ds = vm * hh; z.eBrems += -z.F * ds; z.eRoll += -Fr * ds; z.eHang += Fh * ds; z.s += ds; z.v = v1; z.t += hh;
    if (z.s >= S_ENDE) { z.angekommen = true; z.fertig = true; } else if (z.v <= 1e-6 && Fh <= M_WAGEN * A_ROLL) { z.steht = true; z.fertig = true; z.F = 0; } } return z; }
export function bremsFahrt(n, platte, v0, geneigt = false) { const z = bremsStart(n, platte, v0, geneigt); z.P = [[0, v0]]; let i = 0; while (!z.fertig && z.t < 300) { bremsSchritt(z, DT_BREMS); if (++i % 20 === 0) z.P.push([z.s, z.v]); } z.P.push([z.s, z.v]); return z; }
export const sanft = z => z.angekommen && r2(z.v) <= V_SANFT + 1e-9;
export const nSanft = (v0 = 3) => { const L = []; for (let n = 0; n <= N_MAG; n++) if (sanft(bremsFahrt(n, 'cu', v0))) L.push(n); return L; };
/* Kriechgeschwindigkeit auf dem geneigten Gleis: Hangabtriebskraft = Bremskraft + Rollreibung */
export const vKriech = (n, platte = 'cu') => (hangKraft(true) - M_WAGEN * A_ROLL) / (n * K_BREMS * PLATTEN[platte].faktor);
export const erwaermung = (E, platte) => E / (plattenMasse(platte) * PLATTEN[platte].c);
/* Richtungen in der Platte: Platte bewegt sich mit v nach +x, Feld nach −z. Stromrichtung im Feld (v × B) und Kraft darauf (Strom × B) */
export const B_SPALT = [0, 0, -1];
export const stromImFeld = vx => kreuz([vx, 0, 0], B_SPALT), kraftImFeld = vx => kreuz(stromImFeld(vx), B_SPALT);

/* =================================================================== Ort 3: Lok von innen
   Welle längs z. Winkel phi: Längsseite 1 liegt bei r · (cos phi, sin phi), Längsseite 2 gegenüber. Drehsinn positiv: gegen den Uhrzeigersinn (von der Kamera gesehen).
   Feld B zwischen den Polen: pole = +1: Nordpol links, Südpol rechts, B nach +x. Strom I > 0: In Längsseite 1 fließt er zur Kamera (+z), in Längsseite 2 von ihr weg. */
export const L_S = W('lSchleife'), R_S = W('rSchleife'), B_S = W('bFeld'), I_MAX = W('iMotor'), J_ROT = W('jRotor'), D_ROT = W('dRotor');
export const kraftSeite = (I, pole, seite) => { const s = seite === 1 ? 1 : -1; return kreuz([0, 0, s * I * L_S], [pole * B_S, 0, 0]); };
export const ortSeite = (phi, seite) => { const s = seite === 1 ? 1 : -1; return [s * R_S * Math.cos(phi), s * R_S * Math.sin(phi), 0]; };
export const drehmoment = (I, pole, phi) => [1, 2].reduce((m, k) => m + kreuz(ortSeite(phi, k), kraftSeite(I, pole, k))[2], 0);
/* Kommutator: polt den Strom der Schleife in der Totlage (cos phi = 0) um; ohne Kommutator bleibt die Stromrichtung in der Schleife fest */
export const stromSchleife = (I, phi, komm) => komm ? I * (Math.cos(phi) >= 0 ? 1 : -1) : I;
export const PHI_START = 25 * Math.PI / 180;
export const motorStart = () => ({ phi: PHI_START, w: 0, t: 0 });
export function motorSchritt(z, I, pole, komm, dt) { let r = dt; while (r > 1e-9) { const h = Math.min(0.002, r); r -= h; const M = drehmoment(stromSchleife(I, z.phi, komm), pole, z.phi); z.w += (M - D_ROT * z.w) / J_ROT * h; z.phi += z.w * h; z.t += h; z.M = M; }
  if (Math.abs(I) < 1 && Math.abs(z.w) < 0.02) z.w = 0; return z; }
export const drehsinn = (I, pole) => Math.sign(I * pole);        /* +1 gegen den Uhrzeigersinn */
/* Generator: dieselbe Maschine, vom Rad gedreht. Spannung der einzelnen Schleife u = 2 · r · l · B · w · cos phi */
export const UEBER = 5;                                          /* Schleife: 5 rad je Meter Fahrweg (Rad mit 0,6 m Radius, Zahnräder 3 : 1) */
export const uSchleife = (v, phi) => 2 * R_S * L_S * B_S * (UEBER * v) * Math.cos(phi);
/* Richtung des Stroms in Längsseite 1 im Generator (+1 = zur Kamera): v × B für die bewegte Seite; Kraft darauf immer gegen die Bewegung */
export const genStromSeite = (w, pole, phi, seite) => { const o = ortSeite(phi, seite), v = [-w * o[1], w * o[0], 0]; return kreuz(v, [pole * B_S, 0, 0])[2]; };
export const genKraft = (w, pole, phi, seite) => kreuz([0, 0, genStromSeite(w, pole, phi, seite)], [pole * B_S, 0, 0]);
/* Zug auf der Bergstrecke */
export const M_ZUG = W('mLok') + W('nWagen') * W('mZugwagen'), STEIG = W('gefaelle') / 1000, F_W = W('fWider'), K_GEN = W('kGen'), F_GENMAX = W('fGenMax'), I_GENMAX = 600, ETA = W('wirk');
export const F_HANG = M_ZUG * G * STEIG;
export const V_KLOTZ = ms(W('vKlotz')), F_KLOTZMAX = 200000;
/* Unterhalb von etwa 11 km/h reicht die Spannung nicht mehr für den vollen Bremsstrom */
export const iWirklich = (I, v) => Math.min(I, Math.max(0, v) / 3 * I_GENMAX);
export const fGen = (I, v) => Math.min(F_GENMAX, K_GEN * iWirklich(I, v));
export const uGen = v => K_GEN * v;                              /* Spannung der ganzen Maschine: U · I = F · v */
export const pNetz = (I, v) => ETA * fGen(I, v) * v;
export const iGleich = () => (F_HANG - F_W) / K_GEN;
export const talStart = (v = ms(60)) => ({ v, t: 0, s: 0, eNetz: 0, eKlotz: 0, eHang: 0, eW: 0, eGen: 0, Fk: 0 });
export function talSchritt(z, I, dt) { let r = dt; while (r > 1e-9) { const h = Math.min(0.02, r); r -= h; const Fg = fGen(I, z.v), frei = F_HANG - F_W - Fg;
    let Fk = 0; if (z.v >= V_KLOTZ - 1e-9 && frei > 0) Fk = Math.min(F_KLOTZMAX, frei + Math.max(0, z.v - V_KLOTZ) / h * M_ZUG); z.Fk = Fk; z.a = (frei - Fk) / M_ZUG;
    const v1 = Math.max(0, z.v + z.a * h), ds = (z.v + v1) / 2 * h; z.eHang += F_HANG * ds; z.eW += F_W * ds; z.eGen += Fg * ds; z.eNetz += ETA * Fg * ds; z.eKlotz += Fk * ds; z.s += ds; z.v = v1; z.t += h; } return z; }
/* Berg- und Talfahrt mit gleichbleibendem Tempo: Energie bis zum Weg s (in J) */
export const HOEHE = W('hoehe'), STRECKE = W('strecke');
export function fahrtEnergie(richtung, s = STRECKE) { const h = HOEHE * s / STRECKE, eH = M_ZUG * G * h, eW = F_W * s;
  if (richtung === 'berg') { const rad = eH + eW, netz = rad / ETA; return { eH, eW, rad, netz, verlust: netz - rad, therm: netz - eH }; }
  const rad = eH - eW, netz = rad * ETA; return { eH, eW, rad, netz, verlust: rad - netz, therm: eH - netz }; }
export const kWh = J => J / 3.6e6;
export const anteil = () => fahrtEnergie('tal').netz / fahrtEnergie('berg').netz;

/* =================================================================== Ort 4: Umspannwerk */
export const U1 = W('uBahn'), N1 = W('n1'), N2_MIN = 100, N2_MAX = 600, U_ZIEL = W('uFahr'), F_BAHN = W('fBahn'), LANGSAM = 60;
export const u2Eff = (N2, art = 'wechsel') => art === 'wechsel' ? U1 * N2 / N1 : 0;
export const u2Anzeige = N2 => r1(u2Eff(N2) / 1000);
export const n2Loesungen = () => { const L = []; for (let n = N2_MIN; n <= N2_MAX; n += 20) if (Math.abs(u2Eff(n) - U_ZIEL) < 0.5) L.push(n); return L; };
/* Augenblickswerte in Einheiten des Scheitelwerts. Wechselspannung: u1 = cos(wt); Feld im Kern: u1 = N1 · dPhi/dt, also Phi ~ sin(wt), eine Viertelperiode später.
   Gleichspannung: Das Feld baut sich beim Einschalten auf (Zeitkonstante TAU) und steht dann; nur während der Änderung entsteht U2. */
export const TAU = 0.5;
export const wechsel = wt => ({ u1: Math.cos(wt), phi: Math.sin(wt), dphi: Math.cos(wt) });
export function gleichSchritt(z, an, dt) { let r = dt; while (r > 1e-9) { const h = Math.min(0.005, r); r -= h; const d = ((an ? 1 : 0) - z.phi) / TAU; z.phi += d * h; z.dphi = d * TAU; } z.u1 = an ? 1 : 0; return z; }
export const P_FERN = W('pFern'), R_FERN = W('rFern'), U_FERN = [5000, 15000, 110000];
export function fern(U) { const I = P_FERN / U, UL = R_FERN * I, PL = UL * I; return { U, I, UL, PL, anteil: PL / P_FERN, an: P_FERN - PL }; }
/* Kriechen auf dem geneigten Gleis: so lange bleibt v auf der Anzeige bei der Gleichgewichtsgeschwindigkeit (± 0,02 m/s) */
export const kriecht = z => z.geneigt && z.n > 0 && PLATTEN[z.platte].faktor > 0 && wirksam(z.n, z.s) >= z.n - 1e-9 && Math.abs(z.v - vKriech(z.n, z.platte)) <= 0.02;
export const kriechZeit = (n, platte = 'cu', v0 = 3) => { const z = bremsStart(n, platte, v0, true); let t = 0; while (!z.fertig && z.t < 300) { bremsSchritt(z, DT_BREMS); if (kriecht(z)) t += DT_BREMS; } return t; };
