/* Sperrzone (Kernphysik Klasse 10): physikalisches Modell der Umgebung.
   1 Einheit = 1 m. Norden ist −z, Osten ist +x.
   Alles, was die Welt und die Messstationen über Strahlung wissen, steht hier. Werte sind Modellwerte in plausiblen Größenordnungen. */

export const REAKTOR = { x: 10, z: -72 };
export const D0 = 0.1;                         /* natürliche Dosisleistung in µSv/h (Deutschland: etwa 0,05 bis 0,2) */
export const ZEITEN = [                         /* Zeit seit dem Unfall in Tagen */
  { t: 1, name: '1 Tag' }, { t: 7, name: '1 Woche' }, { t: 30, name: '1 Monat' }, { t: 365, name: '1 Jahr' }, { t: 5 * 365, name: '5 Jahre' },
  { t: 10 * 365, name: '10 Jahre' }, { t: 30 * 365, name: '30 Jahre' }, { t: 60 * 365, name: '60 Jahre' }, { t: 100 * 365, name: '100 Jahre' }];
export const JAHR = 365;
/* Nuklide aus dem Unfall: Anteil an der Dosisleistung direkt nach dem Unfall (relativ zu Cs-137), Halbwertszeit in Tagen */
export const NUKLIDE = {
  i131: { name: 'Iod-131', kurz: 'I-131', T: 8.02, dosis: 6, masse: 131, element: 'iod', strahlung: 'Beta und Gamma' },
  cs134: { name: 'Cäsium-134', kurz: 'Cs-134', T: 2.06 * JAHR, dosis: 1.3, masse: 134, element: 'cs', strahlung: 'Beta und Gamma' },
  cs137: { name: 'Cäsium-137', kurz: 'Cs-137', T: 30.17 * JAHR, dosis: 1, masse: 137, element: 'cs', strahlung: 'Beta und Gamma' },
  sr90: { name: 'Strontium-90', kurz: 'Sr-90', T: 28.8 * JAHR, dosis: 0, masse: 90, element: 'sr', strahlung: 'nur Beta' } };
export const rest = (n, t) => Math.pow(0.5, t / NUKLIDE[n].T);
/* g(t): Dosisleistung durch abgelagerte Stoffe relativ zu „Cs-137 am Tag 0“ */
export const g = t => NUKLIDE.i131.dosis * rest('i131', t) + NUKLIDE.cs134.dosis * rest('cs134', t) + NUKLIDE.cs137.dosis * rest('cs137', t);
/* Cäsium im Boden (für Pilze): Cs-134 hatte am Anfang die halbe Aktivität von Cs-137 */
export const gCs = t => rest('cs137', t) + 0.5 * rest('cs134', t);

/* Wetter beim Unfall: Wind aus Nordosten, über dem Wald Regen. Die Wetterstation kann andere Lagen nachspielen. */
export const WINDE = { NO: { name: 'Nordosten', d: [-Math.SQRT1_2, Math.SQRT1_2] }, SO: { name: 'Südosten', d: [-Math.SQRT1_2, -Math.SQRT1_2] },
  SW: { name: 'Südwesten', d: [Math.SQRT1_2, -Math.SQRT1_2] }, NW: { name: 'Nordwesten', d: [Math.SQRT1_2, Math.SQRT1_2] } };
export const WAHR = { wind: 'NO', regen: true };
const ga = (q, s) => Math.exp(-(q * q) / (2 * s * s));
/* Ablagerung (relativ, 1 = stark) für eine Wetterlage, an der Stelle x,z; front: wie weit die Wolke schon gezogen ist (m) */
export function ablagerung(x, z, wetter = WAHR, front = 1e9) {
  const dx = x - REAKTOR.x, dz = z - REAKTOR.z, r = Math.hypot(dx, dz), d = WINDE[wetter.wind].d;
  const s = dx * d[0] + dz * d[1], q = dx * d[1] - dz * d[0];
  let a = 1.6 * ga(r, 17) + 0.1 * ga(r, 75) + 0.03;            /* alles rund um den Reaktor, dazu eine dünne Schicht überall */
  if (s > 0 && s < front) { const sg = 8 + 0.2 * s; a += 0.32 * ga(q, sg) * Math.exp(-s / 75) * Math.min(1, s / 8); /* trocken aus der Wolke */
    if (wetter.regen) a += 1.25 * ga(s - 92, 22) * ga(q, sg + 7);                                                     /* Regen wäscht aus */ }
  return a;
}
/* Ablagerung der echten Lage einmal rastern (schnell abfragbar) */
const N = 151, H = 150, GRID = new Float32Array(N * N);
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) GRID[i * N + j] = ablagerung(-H + j * 2, -H + i * 2);
export function dep(x, z) {
  const fx = (x + H) / 2, fz = (z + H) / 2; if (fx < 0 || fz < 0 || fx > N - 1 || fz > N - 1) return 0.03;
  const j = Math.floor(fx), i = Math.floor(fz), u = fx - j, v = fz - i, j1 = Math.min(N - 1, j + 1), i1 = Math.min(N - 1, i + 1);
  return (GRID[i * N + j] * (1 - u) + GRID[i * N + j1] * u) * (1 - v) + (GRID[i1 * N + j] * (1 - u) + GRID[i1 * N + j1] * u) * v;
}
export const K_DEP = 8;                         /* µSv/h je Ablagerungseinheit (bezogen auf Cs-137 am Tag 0) */
/* Punktquellen: die Ruine und eine verstrahlte Baggerschaufel auf dem Fahrzeugfriedhof */
export const SCHAUFEL = { x: 26, z: 12 };
export const huelle = t => t < JAHR ? 1 : t < 30 * JAHR ? 0.06 : 0.015;  /* offen, Sarkophag, neue Schutzhülle */
export function punkte(x, z, t) {
  const rr = (x - REAKTOR.x) ** 2 + (z - REAKTOR.z) ** 2, rs = (x - SCHAUFEL.x) ** 2 + (z - SCHAUFEL.z) ** 2;
  return 1.2e6 * g(t) * huelle(t) * Math.exp(-Math.sqrt(rr) / 35) / (rr + 120) + 62 * g(t) / (rs + 0.09);   /* Gelände und Gebäude schirmen die Ruine zusätzlich ab */
}
/* Dosisleistung in µSv/h an einer Stelle (1 m über dem Boden). f: Faktor für den Untergrund (Moos, Rinne, Beton) */
export const dosis = (x, z, t, f = 1) => D0 + K_DEP * dep(x, z) * g(t) * f + punkte(x, z, t);
/* Pilz: Becquerel Cäsium pro kg Frischmasse */
export const pilzBq = (x, z, t) => Math.round(20000 * dep(x, z) * gCs(t) / 10) * 10;
export const GRENZWERT_PILZ = 600;

/* Zahlen deutsch */
export const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
export function fmtDosis(v) { return v >= 1000 ? fmt(v / 1000, v >= 10000 ? 0 : 1) + ' mSv/h' : v >= 100 ? fmt(v, 0) + ' µSv/h' : v >= 10 ? fmt(v, 1) + ' µSv/h' : fmt(v, 2) + ' µSv/h'; }
export function fmtSumme(v) { return v >= 1000 ? fmt(v / 1000, 2) + ' mSv' : v >= 10 ? fmt(v, 1) + ' µSv' : fmt(v, 2) + ' µSv'; }
export function zeitName(t) { const z = ZEITEN.find(x => Math.abs(x.t - t) < 0.5); return z ? z.name : Math.round(t) + ' Tage'; }
