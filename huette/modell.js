/* Die Hütte am Bergsee (Sek I, Klasse 9, Wärme): Modell der Energieflüsse.
   Jeder Körper ist ein Knoten mit einer Temperatur (Wasser: mit Schmelzen und Sieden über die Enthalpie).
   Energie fließt zwischen Knoten proportional zum Temperaturunterschied: P = k · ΔT (k in W/K).
   Werte sind Modellwerte in plausiblen Größenordnungen. Zeit in Sekunden, Energie in Joule. */

export const CW = 4190, CE = 2100, LS = 334e3, LV = 2257e3;   /* Wasser, Eis, Schmelzen, Verdampfen (J/kg) */
export const HOLZ_E = 30e6, FEUER_P = 6000;                    /* ein Scheit (2 kg) hat 30 MJ, das Feuer gibt höchstens 6 kW */
export const HAUT = 33, B = { haut: 1100, metall: 14000, holz: 400, fels: 2600, wasser: 1600, eis: 2200 };
/* Berührtemperatur: so warm fühlt sich die Haut an der Berührstelle an */
export const kontakt = (b, T) => (B.haut * HAUT + b * T) / (B.haut + b);

/* Wasserkörper über die Enthalpie H (0 = Eis bei 0 °C) */
export function wasser(m, T, fest) { const o = { m, w: true, H: 0 }; setT(o, T, fest); o.H0 = o.H; return o; }
export function setT(o, T, fest) { o.H = o.w ? (T < 0 || (T === 0 && fest) ? o.m * CE * T : T >= 100 ? o.m * (LS + CW * 100) : o.m * LS + o.m * CW * T) : o.C * T; }
export function temp(o) { if (!o.w) return o.H / o.C; const m = o.m, H = o.H;
  if (H < 0) return H / (m * CE); if (H <= m * LS) return 0; if (H <= m * (LS + CW * 100)) return (H - m * LS) / (m * CW); return 100; }
export function zustand(o) { if (!o.w) return 'fest'; const m = o.m, H = o.H;
  if (H < 0) return 'eis'; if (H < m * LS) return 'schmilzt'; if (H < m * (LS + CW * 100)) return 'wasser'; if (H < m * (LS + CW * 100 + LV)) return 'siedet'; return 'weg'; }
export const anteilFest = o => !o.w ? 1 : Math.max(0, Math.min(1, 1 - o.H / (o.m * LS)));
export const anteilDampf = o => !o.w ? 0 : Math.max(0, Math.min(1, (o.H - o.m * (LS + CW * 100)) / (o.m * LV)));
export const koerper = (C, T) => ({ C, H: C * T, w: false });

/* Außenluft: Tagesgang im Winter, am kältesten um 3 Uhr, am wärmsten um 15 Uhr */
export const luft = h => -6 + 5 * Math.sin(2 * Math.PI * (h - 9) / 24);
/* Sonnenhöhe (0 … 1), Wintertag von 7:30 bis 16:30 */
export const sonne = h => Math.max(0, Math.sin(Math.PI * (h - 7.5) / 9));

export function neu() {
  return {
    t: 7 * 3600,                               /* Uhrzeit in Sekunden ab Mitternacht (Start 7 Uhr) */
    tag: 0,
    innen: koerper(1.5e6, 2),                  /* Luft, Wände innen, Möbel: wirkt wie 1,5 MJ pro Kelvin */
    ofen: koerper(60e3, 2),                    /* Gusseisen, 130 kg */
    holz: 0,                                   /* Energie im Ofen (J) */
    fels: koerper(400e3, -8),                  /* dunkler Fels am Ufer, 500 kg */
    topf: wasser(1.5, -5, true), topfAuf: false, topfKurve: [],
    kocher: wasser(1, 12), kocherAn: false, kocherE: 0, kocherT: 0,
    tasse: wasser(0.25, 40), zuber: wasser(120, 40),
    fenster: 0,                                /* 0 zu, 1 gekippt, 2 offen */
    daemm: false,
    see: 3,                                    /* riesig viel Wasser: bleibt fast gleich */
    fluss: { wand: 0, fenster: 0, ofen: 0 },
  };
}
export const K_FENSTER = [4, 30, 260];
export const kWand = s => s.daemm ? 35 : 110;

/* Ein Rechenschritt über dt Sekunden */
export function schritt(s, dt) {
  const h = (s.t / 3600) % 24, Ta = luft(h), son = sonne(h);
  const Ti = temp(s.innen), To = temp(s.ofen);
  /* Feuer: chemische Energie aus dem Holz wird innere Energie des Ofens, ein Viertel geht mit dem Rauch durch den Kamin */
  let pF = 0; if (s.holz > 0) { pF = Math.min(FEUER_P, s.holz / dt); s.holz -= pF * dt; s.ofen.H += 0.75 * pF * dt; }
  const pOfen = 30 * (To - Ti);
  const pWand = kWand(s) * (Ti - Ta), pFenster = K_FENSTER[s.fenster] * (Ti - Ta);
  s.ofen.H -= pOfen * dt; s.innen.H += (pOfen - pWand - pFenster) * dt;
  /* Topf: auf dem Ofen oder im Raum */
  const Tt = temp(s.topf), kT = s.topfAuf ? 15 : 3, Tq = s.topfAuf ? To : Ti, pT = kT * (Tq - Tt);
  if (zustand(s.topf) !== 'weg' || pT < 0) { s.topf.H += pT * dt; if (s.topfAuf) s.ofen.H -= pT * dt; else s.innen.H -= pT * dt; }
  /* Wasserkocher: 2000 W aus der Steckdose, 90 % kommen im Wasser an, schaltet bei 100 °C ab */
  if (s.kocherAn) { s.kocher.H += 1800 * dt; s.innen.H += 200 * dt; s.kocherE += 2000 * dt; s.kocherT += dt; if (temp(s.kocher) >= 100) s.kocherAn = false; }
  for (const k of ['kocher', 'tasse', 'zuber']) { const o = s[k], kk = k === 'zuber' ? 12 : k === 'tasse' ? 1.2 : 2; const p = kk * (Ti - temp(o)); o.H += p * dt; s.innen.H -= p * dt; }
  /* Fels: Sonne bringt Energie, Luft nimmt sie wieder mit */
  const pSonne = 1300 * son; s.fels.H += (pSonne - 60 * (temp(s.fels) - Ta)) * dt;
  s.see += (Ta + 4 * son - s.see) * dt / (3600 * 24 * 40);
  s.t += dt; if (s.t >= 24 * 3600) { s.t -= 24 * 3600; s.tag++; }
  s.fluss = { wand: pWand, fenster: pFenster, ofen: pOfen, feuer: pF, kamin: 0.25 * pF, sonne: pSonne };
}
export function werte(s) {
  const h = (s.t / 3600) % 24;
  return { h, Ta: luft(h), son: sonne(h), Ti: temp(s.innen), To: temp(s.ofen), Tf: temp(s.fels), Tt: temp(s.topf), Tk: temp(s.kocher), Tta: temp(s.tasse), Tz: temp(s.zuber), Ts: s.see,
    schnee: Math.min(0, luft(h) + 3 * sonne(h)), wand: temp(s.innen) - (temp(s.innen) - luft(h)) * (s.daemm ? 0.12 : 0.35) };
}
export const fmt = (v, d = 0) => v.toFixed(d).replace('.', ',').replace(/^-0(,0*)?$/, '0$1').replace(/^-/, '−');
export const uhr = t => { const m = Math.floor(t / 60) % (24 * 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
