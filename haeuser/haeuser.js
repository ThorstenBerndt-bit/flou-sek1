/* Drei Häuser im Winter (Sek I, Klasse 9/10, Energieübertragung in Kreisprozessen): offene Umgebung.
   Eine verschneite Straße bei Nacht mit drei gleich gut gedämmten Mehrfamilienhäusern: Gas-Etagenheizung (Nr. 12),
   Fernwärme (Nr. 14), Wärmepumpe (Nr. 16). Je eine Wohnung ist aufgeschnitten. In der Ferne das Heizkraftwerk.
   Szene: szene.js. Physik, Kosten, Klima: modell.js (Zahlen aus zahlen.js). Seitenblätter: blaetter.js.
   Rendering wie die Hütte: Toon-Shading mit Kontur, Modellgrößen (Teilchen, Wärmeflüsse) flach ohne Kontur. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { baueWelt, HS, BW, KW, STR, TRASSE_Z, TRASSE_Y, F, KELLER, glow } from './szene.js';
import { ORTE as FORTE, FOTOS, fotosVon, fotoKarte } from './fotos.js';
import * as M from './modell.js';
import { macheBlaetter, AUFTR } from './blaetter.js';

const $ = s => document.querySelector(s);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = e => { e = cl(e, 0, 1); return e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sek1-haeuser';
const SP = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(SP)); } catch (e) {} };
const grad = (v, d = 1) => M.fmt(v, d) + ' °C';
const handy = () => innerWidth <= 700;

/* Wärmebild: feste Skala Blau – Gelb – Rot wie in der Hütte, ohne Lila */
const SKALA = [[-15, 0x2e6fdc], [-3, 0x4a97f2], [9, 0x13897a], [15, 0xffd457], [25, 0xf6bd3b], [45, 0xd63e3e], [150, 0xfff6c9]];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function farbe(T, out) { if (T <= SKALA[0][0]) return out.setHex(SKALA[0][1]); for (let i = 1; i < SKALA.length; i++) if (T <= SKALA[i][0]) { const [a, ca] = SKALA[i - 1], [b, cb] = SKALA[i];
  return out.copy(_c1.setHex(ca)).lerp(_c2.setHex(cb), (T - a) / (b - a)); } return out.setHex(SKALA[SKALA.length - 1][1]); }

export default function start() {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: !!window.__probe, powerPreference: 'high-performance' });
  const PR = Math.min(devicePixelRatio || 1, handy() ? 1.5 : 1.75); renderer.setPixelRatio(PR);
  const scene = new THREE.Scene();
  const NEBEL = new THREE.Color(0x2b2838); scene.fog = new THREE.Fog(NEBEL, 70, 1300); scene.background = new THREE.Color(0x0f0e17);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.5, 3200);
  const { welt, WB, H } = baueWelt(scene);

  /* ================= Zustand ================= */
  const Z = { ta: SP.ta ?? -2, tempo: 0, sicht: { teilchen: false, fluss: false, wb: false }, ansicht: 'strasse', jahr: 2026, co2: false, ohneFw: false,
    lage: { ...M.LAGE0 }, raum: {}, zaehler: { gas: 0, fw: 0, wp: 0 }, t: 0 };
  for (const h of M.HAEUSER) { const s = SP['stufe_' + h] ?? 3; Z.raum[h] = M.raumNeu(s, Z.ta); }
  const TEMPO = [60, 600], TEMPO_T = ['1 s = 1 min', '1 s = 10 min'];
  const soll = () => ({ gas: M.soll(Z.raum.gas.stufe), fw: M.soll(Z.raum.fw.stufe), wp: M.soll(Z.raum.wp.stufe) });

  /* ================= Wärmebild ================= */
  const Tfass = h => Z.ta + 0.08 * (Z.raum[h].Ti - Z.ta), Tfen = h => Z.ta + 0.22 * (Z.raum[h].Ti - Z.ta);
  const Trad = h => M.heizkoerperT(Z.raum[h], h === 'wp' ? M.vorlauf(Z.ta, Z.raum.wp.stufe) : 60);
  const ART_T = {
    schnee: () => Math.min(-0.5, Z.ta - 1.5), strasse: () => Math.min(0, Z.ta), 'trasse-boden': () => Z.ohneFw ? Z.ta : 3.5, trasse: () => Z.ohneFw ? Z.ta : 75, erde: () => 4, gel: () => Z.ta,
    laterne: () => Z.ta, 'laterne-licht': () => 28, baum: () => Z.ta - 1, aussen: () => Z.ta, auto: () => Z.ta - 0.5, ferne: () => Z.ta + 3, abgasrohr: () => 25 + 30 * Z.raum.gas.ventil,
    'fw-rohr-vor': () => 85, 'fw-rohr-rueck': () => 50, uebergabe: () => 55, speicher: () => M.vorlauf(Z.ta, Z.raum.wp.stufe) - 2, kaeltemittel: () => M.tKalt(Z.ta),
    'wp-aussen': () => M.tKalt(Z.ta) + 2, therme: () => 30 + 25 * Z.raum.gas.ventil, gasleitung: () => 18,
    'kw-bau': () => 12, 'kw-fenster': () => 18, 'kw-schlot': () => 70, 'fassade:nachbarR': () => Z.ta + 0.45 * (20 - Z.ta), 'fenster:nachbarR': () => Z.ta + 0.6 * (20 - Z.ta),
    'dach:nachbarR': () => Z.ta + 0.55 * (20 - Z.ta), 'schlot:nachbarR': () => Z.ta + 8, 'fassade:nachbarL': () => Z.ta + 0.1 * (20 - Z.ta), 'fenster:nachbarL': () => Z.ta + 0.25 * (20 - Z.ta), 'dach:nachbarL': () => Z.ta, 'schlot:nachbarL': () => Z.ta + 2 };
  for (const h of M.HAEUSER) Object.assign(ART_T, { ['fassade:' + h]: () => Tfass(h), ['fenster:' + h]: () => Tfen(h), ['tuer:' + h]: () => Tfen(h), ['dach:' + h]: () => Math.min(-0.3, Z.ta), ['schlot:' + h]: () => Z.ta + 1, ['balkon:' + h]: () => Z.ta,
    ['schnitt:' + h]: () => (Z.raum[h].Ti + Z.ta) / 2, ['daemm:' + h]: () => (Z.raum[h].Ti + Z.ta) / 2, ['innen:' + h]: () => Z.raum[h].Ti - 1, ['lampe:' + h]: () => 27, ['heizkoerper:' + h]: () => Trad(h),
    ['keller:' + h]: () => 12, ['steig:' + h]: () => h === 'wp' ? M.vorlauf(Z.ta, Z.raum.wp.stufe) : 60 });
  let wbAn = false; const wbMat = new Map();
  function setWB(an) { wbAn = an; Z.sicht.wb = an; $('#b-wb').classList.toggle('on', an); $('#b-wb').setAttribute('aria-pressed', an); $('#skala').hidden = !an; document.body.classList.toggle('wb', an);
    WB.forEach(o => { if (an) { if (!o.userData.orig) o.userData.orig = o.material; let m = wbMat.get(o); if (!m) { m = new THREE.MeshBasicMaterial({ color: 0x4a97f2, fog: false }); wbMat.set(o, m); } o.material = m; } else if (o.userData.orig) o.material = o.userData.orig; });
    welt.traverse(o => { if (o.userData.glow) o.visible = !an; }); H.laternen.forEach(l => { l.pool.visible = !an; l.kegel.visible = !an; });
    H.himmel.material.uniforms.uWB.value = an ? 1 : 0; H.sterne.visible = !an; H.mond.forEach(o => o.visible = !an);
    scene.fog.color.setHex(an ? 0x1b1838 : 0x2b2838); H.licht.hemi.intensity = an ? 0 : 0.55; }
  /* Boden eine Stufe dunkler als Fassaden, damit das Bild nicht in eine blaue Fläche kippt */
  const BODEN = new Set(['schnee', 'strasse', 'erde', 'trasse-boden']);
  function wbFarben() { WB.forEach(o => { const m = wbMat.get(o); if (!m) return; const f = ART_T[o.userData.art]; farbe(f ? f() : Z.ta, m.color); if (BODEN.has(o.userData.art)) m.color.multiplyScalar(0.38); }); }

  /* ================= Modellgrößen: Teilchen (instanziert) =================
     Farbe nach der Wärmebild-Skala (Blau – Petrol – Gelb – Rot, kein Mischviolett), Rand dunkler, kurze Spur.
     Die Luft im Zimmer läuft in einer Walze: am Heizkörper hoch, unter der Decke zum Fenster, dort hinab, am Boden zurück.
     Nur in der Nahansicht eines Hauses sichtbar (in der Totalen wären sie Pünktchen). Tempo und Walze sind überzeichnet. */
  const kugelG = new THREE.SphereGeometry(1, 12, 9);
  const matcap = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(27, 25, 2, 32, 32, 32);
    r.addColorStop(0, '#ffffff'); r.addColorStop(0.62, '#f1ebe3'); r.addColorStop(0.9, '#9a948c'); r.addColorStop(1, '#3f3c38'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const tMat = new THREE.MeshMatcapMaterial({ matcap, fog: false });
  const spurMat = new THREE.MeshBasicMaterial({ fog: false, transparent: true, opacity: 0.38, depthWrite: false });
  const NR = 120, NA = 26, NS = 2, RT = 0.11;
  const TEIL = {}; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _col = new THREE.Color();
  const blau = new THREE.Color(0x4a97f2), rot = new THREE.Color(0xd63e3e);
  const NAH = { gas: 'gas', 'gas-weg': 'gas', 'gas-geraet': 'gas', fw: 'fw', 'fw-keller': 'fw', wp: 'wp', 'wp-keller': 'wp', 'wp-aussen': 'wp' };
  const nahHaus = () => NAH[Z.ansicht] || null;
  for (const h of M.HAEUSER) { const W = H.wohnung[h], a = W.walze.a, b = W.walze.b, L = a.distanceTo(b), ex = (b.x - a.x) / L, ez = (b.y - a.y) / L;
    const im = new THREE.InstancedMesh(kugelG, tMat, NR + NA), sp = new THREE.InstancedMesh(kugelG, spurMat, NR * NS);
    [im, sp].forEach(o => { o.userData.modell = true; o.visible = false; o.frustumCulled = false; welt.add(o); });
    const P = []; for (let i = 0; i < NR; i++) P.push({ s: Math.random() * L, w: (Math.random() - 0.5) * 2.8, v: Math.random(), T: 20, j: [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], sp: [] });
    const fe = W.fenster, fb = HS[h].fb, A = []; for (let i = 0; i < NA; i++) A.push({ x: fe.x - 1.8 + Math.random() * 3.0, y: fb + 0.2 + Math.random() * 2.6, z: 0.5 + Math.random() * 2.2, j: [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5] });
    TEIL[h] = { im, sp, P, A, L, ex, ez, a, uhr: 0 }; }
  /* Luft am Außengerät: wird angesaugt, gibt Energie ab, kommt kälter heraus */
  const NW = 40; const imW = new THREE.InstancedMesh(kugelG, tMat, NW); imW.userData.modell = true; imW.visible = false; imW.frustumCulled = false; welt.add(imW);
  const PW = []; for (let i = 0; i < NW; i++) PW.push({ p: Math.random(), y: 0.5 + Math.random() * 1.4, s: Math.random() });
  /* Heizwasser in der Trasse (Röntgenblick): rot hin, blau zurück */
  const NT = 70; const imT = new THREE.InstancedMesh(kugelG, tMat, NT * 2); imT.userData.modell = true; imT.visible = false; imT.frustumCulled = false; welt.add(imT);
  const PT = []; for (let i = 0; i < NT; i++) PT.push(i / NT);

  function teilchenSchritt(dt) {
    const an = Z.sicht.teilchen, nh = nahHaus(); for (const h of M.HAEUSER) { TEIL[h].im.visible = TEIL[h].sp.visible = an && nh === h; } imW.visible = an && nh === 'wp';
    if (!an || !nh) return;
    { const h = nh, T = TEIL[h], { im, sp, P, A, L, ex, ez, a } = T, W = H.wohnung[h], r = W.raum, R = Z.raum[h], tr = Trad(h), Tfe = Tfen(h), Hh = r.y1 - r.y0;
      /* Stärke der Walze: wächst mit dem Ventil und dem Abstand Heizkörper – Luft */
      const stark = 0.16 + 1.5 * R.ventil * cl((tr - R.Ti) / 30, 0, 1.2), Ah = stark * Hh / Math.PI;
      T.uhr += dt; const spurNeu = T.uhr > 0.07; if (spurNeu) T.uhr = 0;
      P.forEach((p, i) => { const u = p.s / L;
        /* Stromfunktion ψ = −A·sin(πs/L)·sin(πy/H): hoch am Heizkörper, oben zum Fenster, am Fenster hinab, unten zurück */
        const vs = -Ah * Math.PI / Hh * Math.sin(Math.PI * u) * Math.cos(Math.PI * p.v), vy = Ah * Math.PI / L * Math.cos(Math.PI * u) * Math.sin(Math.PI * p.v);
        /* Temperatur, die das Teilchen mitnimmt: am Heizkörper warm, am Fenster kühl, sonst langsam Raumluft */
        if (u < 0.16 && p.v < 0.85) p.T += (R.Ti + (tr - R.Ti) * 0.75 - p.T) * Math.min(1, dt * (0.6 + 2.4 * R.ventil));
        else if (u > 0.86) p.T += (Tfe + (R.Ti - Tfe) * 0.35 - p.T) * Math.min(1, dt * 1.2);
        else p.T += (R.Ti - p.T) * Math.min(1, dt * 0.25);
        /* Eigenbewegung: schneller, je wärmer (stark überzeichnet) */
        const tv = 0.22 + 0.014 * (p.T + 10), j = p.j; for (let k = 0; k < 3; k++) j[k] += (Math.random() - 0.5) * 9 * dt; const n = Math.hypot(j[0], j[1], j[2]) || 1;
        p.s += (vs + j[0] / n * tv) * dt; p.w += j[1] / n * tv * dt; p.v += (vy + j[2] / n * tv) * dt / Hh;
        if (p.s < 0.05) { p.s = 0.05; j[0] = Math.abs(j[0]); } if (p.s > L - 0.05) { p.s = L - 0.05; j[0] = -Math.abs(j[0]); }
        if (p.w < -1.5) { p.w = -1.5; j[1] = Math.abs(j[1]); } if (p.w > 1.5) { p.w = 1.5; j[1] = -Math.abs(j[1]); }
        if (p.v < 0.03) { p.v = 0.03; j[2] = Math.abs(j[2]); } if (p.v > 0.97) { p.v = 0.97; j[2] = -Math.abs(j[2]); }
        const x = cl(a.x + p.s * ex - p.w * ez, r.x0, r.x1), z = cl(a.y + p.s * ez + p.w * ex, r.z0, r.z1), y = r.y0 + p.v * Hh;
        farbe(p.T, _col); _m.compose(_v.set(x, y, z), _q, _s.setScalar(RT)); im.setMatrixAt(i, _m); im.setColorAt(i, _col);
        if (spurNeu || p.sp.length < 6) { p.sp.unshift(x, y, z); p.sp.length = Math.min(p.sp.length, 6); while (p.sp.length < 6) p.sp.push(x, y, z); }
        for (let k = 0; k < NS; k++) { _m.compose(_v.set(p.sp[k * 3 + 3] ?? x, p.sp[k * 3 + 4] ?? y, p.sp[k * 3 + 5] ?? z), _q, _s.setScalar(RT * (0.72 - 0.2 * k))); sp.setMatrixAt(i * NS + k, _m); sp.setColorAt(i * NS + k, _col); } });
      /* draußen vor dem Fenster: kalte Luft, langsamer */
      const tvA = 0.22 + 0.014 * (Z.ta + 10), fe = W.fenster, fb = HS[h].fb; farbe(Z.ta, _col);
      A.forEach((p, k) => { const j = p.j; for (let q = 0; q < 3; q++) j[q] += (Math.random() - 0.5) * 9 * dt; const n = Math.hypot(j[0], j[1], j[2]) || 1;
        p.x += j[0] / n * tvA * dt; p.y += j[1] / n * tvA * dt; p.z += j[2] / n * tvA * dt;
        if (p.x < fe.x - 1.8 || p.x > fe.x + 1.2) j[0] *= -1; if (p.y < fb + 0.2 || p.y > fb + 2.8) j[1] *= -1; if (p.z < 0.5 || p.z > 2.7) j[2] *= -1;
        p.x = cl(p.x, fe.x - 1.8, fe.x + 1.2); p.y = cl(p.y, fb + 0.2, fb + 2.8); p.z = cl(p.z, 0.5, 2.7);
        _m.compose(_v.set(p.x, p.y, p.z), _q, _s.setScalar(RT)); im.setMatrixAt(NR + k, _m); im.setColorAt(NR + k, _col); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; sp.instanceMatrix.needsUpdate = true; if (sp.instanceColor) sp.instanceColor.needsUpdate = true; }
    if (!imW.visible) return;
    /* Außengerät */
    const g = H.aussenPos, R = Z.raum.wp, zug = 0.25 + 0.75 * R.ventil;
    PW.forEach((p, i) => { p.p += dt * zug * (p.p < 0.5 ? 0.35 : 0.22); if (p.p > 1) { p.p = 0; p.y = 0.5 + Math.random() * 1.4; p.s = Math.random(); }
      const a = p.p < 0.5 ? p.p * 2 : (p.p - 0.5) * 2, ein = p.p < 0.5;
      const x = ein ? g.x + 3.4 - a * 3.0 : g.x - 0.4 - a * 0.3 - p.s * 0.6, z = ein ? g.z + 2.4 - a * 1.8 + p.s * 0.8 : g.z + 0.8 + a * 3.0, y = ein ? p.y + 0.2 * Math.sin(a * 6 + p.s * 6) : p.y + 0.1 * Math.sin(a * 5);
      _m.compose(_v.set(x, y, z), _q, _s.setScalar(RT)); imW.setMatrixAt(i, _m); imW.setColorAt(i, farbe(ein ? Z.ta : M.tKalt(Z.ta) + 2, _col)); });
    imW.instanceMatrix.needsUpdate = true; if (imW.instanceColor) imW.instanceColor.needsUpdate = true;
  }
  function trasseSchritt(dt) {
    const an = Z.sicht.fluss && !Z.ohneFw && !/keller/.test(Z.ansicht); imT.visible = an; if (!an) return;
    const v = (0.03 + 0.12 * Z.raum.fw.ventil) * dt; const x0 = 60, x1 = -1.4;
    PT.forEach((p, i) => { const q = (PT[i] = (p + v) % 1);
      const L1 = x0 - x1, L2 = TRASSE_Z - 0.32, L = L1 + L2 + 3.2; let s = q * L, x, z, y = TRASSE_Y;
      /* Vorlauf: entlang der Straße, dann zum Keller */
      if (s < L1) { x = x0 - s; z = TRASSE_Z - 0.32; } else if (s < L1 + L2) { x = x1 - 0.32; z = TRASSE_Z - 0.32 - (s - L1); } else { x = x1 - 0.32; z = -(s - L1 - L2) * 0.7; }
      _m.compose(_v.set(x, y + 0.26, z), _q, _s.setScalar(0.13)); imT.setMatrixAt(i, _m); imT.setColorAt(i, rot);
      /* Rücklauf: umgekehrt */
      let s2 = q * L, x2, z2; if (s2 < 3.2) { x2 = x1 + 0.32; z2 = -2.24 + s2 * 0.7; } else if (s2 < 3.2 + L2) { x2 = x1 + 0.32; z2 = s2 - 3.2; } else { x2 = x1 + (s2 - 3.2 - L2); z2 = TRASSE_Z + 0.32; }
      _m.compose(_v.set(x2, y + 0.26, z2), _q, _s.setScalar(0.13)); imT.setMatrixAt(NT + i, _m); imT.setColorAt(NT + i, blau); });
    imT.instanceMatrix.needsUpdate = true; if (imT.instanceColor) imT.instanceColor.needsUpdate = true;
  }

  /* ================= Dampf und Abgas (instanziert) ================= */
  const dampfMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: true });
  const wolke = (n, quelle, farbeU, farbeO) => { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), dampfMat.clone(), n); im.userData.modell = true; im.frustumCulled = false; welt.add(im);
    const P = []; for (let i = 0; i < n; i++) P.push({ p: i / n, r: Math.random(), w: Math.random() }); return { im, P, quelle, cu: new THREE.Color(farbeU), co: new THREE.Color(farbeO) }; };
  const fahneKW = wolke(46, H.schlotPunkt, 0xfff6c9, 0x9a948c), fahneKT = wolke(36, H.kuehlPunkt, 0xf8f4ef, 0x9a948c), fahneGas = wolke(16, H.abgasPunkt, 0xf8f4ef, 0xcfd3d9);
  fahneKW.im.material.opacity = 0.42; fahneKW.im.material.fog = false; fahneKT.im.material.opacity = 0.5; fahneGas.im.material.opacity = 0.55;
  function wolkeSchritt(W, dt, staerke, hoehe, breite, wind) { const { im, P, quelle } = W; im.visible = staerke > 0.02 && !wbAn;
    if (!im.visible) return; P.forEach((p, i) => { p.p = (p.p + dt * (0.05 + 0.04 * p.w)) % 1; const t = p.p, h = t * hoehe;
      _v.set(quelle.x + wind * t * t * hoehe + Math.sin(t * 7 + p.r * 9) * breite * 0.25 * t, quelle.y + h, quelle.z + (p.r - 0.5) * breite * t);
      const sc = breite * (0.18 + 0.6 * t) * Math.sqrt(staerke) * (0.7 + 0.5 * p.w) * Math.sin(Math.min(1, t * 6) * Math.PI / 2) * (1 - t * t * 0.6);
      _m.compose(_v, _q, _s.setScalar(Math.max(0.001, sc))); im.setMatrixAt(i, _m); im.setColorAt(i, _col.copy(W.cu).lerp(W.co, Math.min(1, t * 1.4))); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }

  /* ================= Wärmestrom-Bänder =================
     Jedes Band ist ein Rohr aus Licht entlang eines festen Wegs, Breite ∝ Leistung, Pulse laufen in Flussrichtung.
     Alle Bänder liegen in einer Geometrie mit einem Material (ein Zeichenaufruf); Breite, Sichtbarkeit und Tempo je Band als Uniform. */
  const BAND = [];   /* { id, farbe, pts } */
  const bd = (id, farbe, pts) => BAND.push({ id, farbe, pts });
  const ROT = 0xd63e3e, GRAU = 0x9a948c, BRAUN = 0xa8763e, ORANGE = 0xff9f1c;
  for (const h of M.HAEUSER) { const W = H.wohnung[h], fb = HS[h].fb, gh = HS[h].gh, hp = W.heizPos, hw = W.heizB, fe = W.fenster, dk = fb + gh - 0.85;
    bd(h + '-heiz', ROT, [[hp.x + 0.2, hp.y + 0.45, hp.z + 0.25], [hp.x + 0.2, dk - 0.15, hp.z + 0.5], [hp.x - 1.4, dk, -2.6], [fe.x + 2.0, dk, -1.5]]);
    bd(h + '-verlust', ROT, [[fe.x + 2.0, dk, -1.5], [fe.x + 0.7, fe.y + 0.25, -0.7], [fe.x, fe.y, 0.1], [fe.x - 0.6, fe.y + 0.1, 0.9]]);
    bd(h + '-aussen', GRAU, [[fe.x - 0.6, fe.y + 0.1, 0.9], [fe.x - 1.0, fe.y + 0.5, 2.0], [fe.x - 1.2, fe.y + 1.5, 2.9]]);
    const zuHeiz = [hp.x - hw / 2 + 0.35, hp.y - 0.05, hp.z + 0.25];
    if (h === 'gas') { const zp = W.zaehlerPos, tp = W.thermePos;
      bd('gas-gas', BRAUN, [[zp.x, fb - 0.9, zp.z + 0.12], [zp.x, zp.y - 0.35, zp.z + 0.2], [tp.x - 0.15, tp.y - 0.7, tp.z + 0.3], [tp.x - 0.1, tp.y - 0.4, tp.z + 0.32]]);
      bd('gas-wasser', ROT, [[tp.x + 0.15, tp.y - 0.45, tp.z + 0.32], [tp.x + 0.45, fb + 0.4, tp.z + 0.3], [hp.x - hw / 2 - 0.15, fb + 0.4, hp.z + 0.25], zuHeiz]);
      bd('gas-abgas', GRAU, [[tp.x, tp.y + 0.45, tp.z + 0.12], [tp.x, fb + gh - 0.25, tp.z + 0.12], [tp.x, fb + gh + 0.4, tp.z + 0.12]]); }
    if (h === 'fw') { const st = H.keller.fw.stationPos, sx = W.steig.x;
      bd('fw-trasse', ROT, [[KW.x - 60, TRASSE_Y + 0.55, TRASSE_Z], [-1.0, TRASSE_Y + 0.55, TRASSE_Z], [-1.4, TRASSE_Y + 0.45, TRASSE_Z - 1.4], [-1.4, TRASSE_Y + 0.35, 0.6], [st.x + 0.3, st.y - 0.2, st.z + 0.6]]);
      for (const x of [9, 24, 40]) bd('fw-boden', GRAU, [[x, TRASSE_Y + 0.2, TRASSE_Z + 0.2], [x + 0.8, TRASSE_Y - 0.4, TRASSE_Z + 1.1], [x + 1.4, TRASSE_Y - 0.7, TRASSE_Z + 2.4]]);
      bd('fw-haus', ROT, [[st.x - 0.3, st.y + 0.6, st.z - 0.6], [st.x - 0.2, -0.45, -4.6], [sx, -0.4, -5.0], [sx, fb + 0.35, -5.0], zuHeiz]); }
    if (h === 'wp') { const ap = H.aussenPos, ie = H.keller.wp.innenPos, sx = W.steig.x, xr = HS.wp.cx + BW / 2;
      bd('wp-luft', GRAU, [[ap.x + 3.6, 1.7, ap.z + 3.4], [ap.x + 1.8, 1.5, ap.z + 1.7], [ap.x + 0.1, 1.35, ap.z + 0.55]]);
      bd('wp-strom', ORANGE, [[ap.x + 2.8, 4.2, ap.z - 0.9], [ap.x + 1.4, 2.9, ap.z - 0.5], [ap.x + 0.7, 2.1, ap.z]]);
      bd('wp-kalt', ROT, [[ap.x - 1.0, 1.0, ap.z + 0.1], [xr + 0.4, 0.5, -0.3], [xr + 0.4, -0.5, -0.3], [xr - 0.6, -0.5, -3.0], [ie.x + 0.7, -0.5, -3.0]]);
      bd('wp-haus', ROT, [[ie.x - 0.5, -0.4, -3.2], [sx + 0.3, -0.4, -4.8], [sx, fb + 0.35, -5.0], zuHeiz]); } }
  const NB = BAND.length;
  const bandMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
    uniforms: { uW: { value: new Array(NB).fill(0) }, uA: { value: new Array(NB).fill(0) }, uV: { value: new Array(NB).fill(0.3) }, uCol: { value: BAND.map(b => new THREE.Color(b.farbe)) }, uT: { value: 0 } },
    vertexShader: `#define NB ${NB}
      attribute vec3 aC; attribute float aS; attribute float aB; uniform float uW[NB]; uniform float uA[NB]; uniform float uV[NB]; uniform vec3 uCol[NB];
      varying vec3 vCol, vN; varying float vA, vS, vV;
      void main(){ int b = int(aB + 0.5); vec3 p = aC + (position - aC) * uW[b]; vCol = uCol[b]; vA = uA[b]; vS = aS; vV = uV[b]; vN = normalize(normalMatrix * (position - aC + vec3(0.0, 0.0, 1e-4)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uT; varying vec3 vCol, vN; varying float vA, vS, vV;
      void main(){ if (vA < 0.01) discard; float f = fract(vS / 1.2 - uT * vV); float puls = smoothstep(0.0, 0.2, f) * (1.0 - smoothstep(0.3, 0.55, f));
        vec3 c = mix(vCol, vec3(1.0, 0.92, 0.6), puls * 0.28) * (0.72 + 0.28 * abs(normalize(vN).z)); gl_FragColor = vec4(c, vA * smoothstep(0.0, 0.35, vS));
        #include <colorspace_fragment>
      }` });
  { const pos = [], aC = [], aS = [], aB = [], idx = []; const RS = 10;
    const ecke = pts => { const P = pts.map(p => new THREE.Vector3(...p)), out = [P[0].clone()];
      for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], d1 = b.clone().sub(a), d2 = c.clone().sub(b), r = Math.min(0.7, d1.length() / 2.2, d2.length() / 2.2);
        const p0 = b.clone().addScaledVector(d1.normalize(), -r), p1 = b.clone().addScaledVector(d2.normalize(), r);
        for (let k = 0; k <= 6; k++) { const t = k / 6; out.push(new THREE.Vector3().copy(p0).multiplyScalar((1 - t) * (1 - t)).addScaledVector(b, 2 * (1 - t) * t).addScaledVector(p1, t * t)); } }
      out.push(P[P.length - 1].clone()); return out.filter((p, i, A) => !i || p.distanceTo(A[i - 1]) > 1e-4); };
    const N = new THREE.Vector3(), Bv = new THREE.Vector3(), T = new THREE.Vector3(), tmp = new THREE.Vector3();
    BAND.forEach((band, bi) => { const C = ecke(band.pts); let s = 0; N.set(0, 0, 0);
      C.forEach((c, i) => { if (i) s += c.distanceTo(C[i - 1]);
        T.subVectors(C[Math.min(i + 1, C.length - 1)], C[Math.max(i - 1, 0)]).normalize();
        if (N.lengthSq() < 0.5) { N.set(0, 1, 0); if (Math.abs(T.y) > 0.9) N.set(1, 0, 0); }
        N.addScaledVector(T, -N.dot(T)).normalize(); Bv.crossVectors(T, N);
        const v0 = pos.length / 3; for (let k = 0; k < RS; k++) { const a = k / RS * Math.PI * 2; tmp.copy(c).addScaledVector(N, Math.cos(a)).addScaledVector(Bv, Math.sin(a));
          pos.push(tmp.x, tmp.y, tmp.z); aC.push(c.x, c.y, c.z); aS.push(s); aB.push(bi); }
        if (i) for (let k = 0; k < RS; k++) { const a0 = v0 - RS + k, a1 = v0 - RS + (k + 1) % RS, b0 = v0 + k, b1 = v0 + (k + 1) % RS; idx.push(a0, b0, a1, a1, b0, b1); } });
      band.L = s;
      /* Pfeilspitze am Ende (wächst mit der Breite) */
      const e = C[C.length - 1], v0 = pos.length / 3; for (let k = 0; k < RS; k++) { const a = k / RS * Math.PI * 2; tmp.copy(e).addScaledVector(N, Math.cos(a) * 2.1).addScaledVector(Bv, Math.sin(a) * 2.1);
        pos.push(tmp.x, tmp.y, tmp.z); aC.push(e.x, e.y, e.z); aS.push(s); aB.push(bi); }
      tmp.copy(e).addScaledVector(T, 2.6); pos.push(tmp.x, tmp.y, tmp.z); aC.push(e.x, e.y, e.z); aS.push(s); aB.push(bi);
      for (let k = 0; k < RS; k++) idx.push(v0 + k, v0 + (k + 1) % RS, v0 + RS); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 1)); g.setIndex(idx);
    const me = new THREE.Mesh(g, bandMat); me.userData.modell = true; me.frustumCulled = false; me.renderOrder = 5; welt.add(me); }
  const bandSetze = (id, P, an, k = 1) => { const w = an && P > 1 ? (0.045 + 0.2 * Math.min(P, 4500) / 2000) * k : 0, v = 0.25 + 0.55 * Math.min(P, 4500) / 2000;
    BAND.forEach((b, i) => { if (b.id !== id) return; bandMat.uniforms.uW.value[i] = w; bandMat.uniforms.uA.value[i] = w > 0 ? 0.94 : 0; bandMat.uniforms.uV.value[i] = v; }); };
  let flouVerlust = false, verlust0 = null;
  function flussSchritt(dt) { const an = Z.sicht.fluss; bandMat.uniforms.uT.value += dt;
    for (const h of M.HAEUSER) { const R = Z.raum[h]; bandSetze(h + '-heiz', R.P, an); bandSetze(h + '-verlust', R.Pverlust, an); bandSetze(h + '-aussen', R.Pverlust, an); }
    const g = Z.raum.gas, q = M.quelle('gas', g.P, Z.ta, g.stufe);
    bandSetze('gas-gas', q.ein, an); bandSetze('gas-wasser', g.P, an); bandSetze('gas-abgas', q.abgas, an, 1.6);
    const f = Z.raum.fw, qf = M.quelle('fw', f.P, Z.ta, f.stufe), ofw = !Z.ohneFw;
    bandSetze('fw-trasse', qf.ein, an && ofw); bandSetze('fw-boden', qf.verlust, an && ofw, 1.6); bandSetze('fw-haus', f.P, an);
    const w = Z.raum.wp, qw = M.quelle('wp', w.P, Z.ta, w.stufe);
    bandSetze('wp-luft', qw.umwelt, an); bandSetze('wp-strom', qw.ein, an); bandSetze('wp-kalt', w.P, an); bandSetze('wp-haus', w.P, an);
    /* einmal sagen, was ein wachsendes Verlustband heißt */
    if (an && !SP.verlustTipp) { const nh = nahHaus(); if (nh) { const v = Z.raum[nh].Pverlust; if (verlust0 === null) verlust0 = v; else if (v > verlust0 * 1.12 && !flouVerlust) { flouVerlust = true; SP.verlustTipp = 1; sichern(); flou.say('Wärmer drinnen heißt: mehr Wärme fließt nach draußen. Schau aufs Band am Fenster.', 'look'); } } else verlust0 = null; }
    /* Röntgenblick: Straße durchsichtig */
    const op = an ? 0.28 : 1; H.strasse.material.opacity = op; H.strasse.material.depthWrite = !an; H.streifen.forEach(s => { s.material.opacity = op; s.material.depthWrite = !an; });
    H.trasse.visible = an || wbAn; }

  /* ================= Kamera ================= */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.rotateSpeed = 0.6; ctl.zoomSpeed = 0.8;
  ctl.minPolarAngle = 0.55; ctl.maxPolarAngle = 1.56; ctl.minAzimuthAngle = -1.05; ctl.maxAzimuthAngle = 0.85; ctl.minDistance = 4; ctl.maxDistance = 260; ctl.screenSpacePanning = true;
  const BLICK = {
    strasse: () => handy() ? [[-2, 10, 104], [0, 7, -3]] : [[-34, 7, 50], [12, 9, -6]],
    /* Nahansicht: frontal vor der offenen Wohnung; am Handy Küche mit Heizkörper und Thermostat */
    ...Object.fromEntries(M.HAEUSER.map(k => [k, () => { const h = HS[k]; return handy() ? [[h.cx - 1.4, h.fb + 2.4, 15.5], [h.cx - 1.6, h.fb + 1.2, -2.6]] : [[h.cx + 0.6, h.fb + 2.2, 14.0], [h.cx - 0.3, h.fb + 1.35, -2.6]]; }])),
    kw: () => handy() ? [[KW.x - 260, 60, KW.z + 430], [KW.x - 10, 80, KW.z - 10]] : [[KW.x - 230, 50, KW.z + 300], [KW.x - 20, 72, KW.z - 10]],
    'gas-weg': () => { const h = HS.gas; return handy() ? [[h.cx - 2.4, h.fb + 2.2, 10.5], [h.cx - 2.6, h.fb + 1.2, -4.0]] : [[h.cx - 1.9, h.fb + 2.0, 7.0], [h.cx - 2.6, h.fb + 1.25, -4.0]]; },
    'gas-geraet': () => { const t = H.wohnung.gas.thermePos; return handy() ? [[t.x + 0.4, t.y + 0.5, t.z + 6.5], [t.x + 0.2, t.y - 0.3, t.z]] : [[t.x + 0.8, t.y + 0.4, t.z + 4.4], [t.x + 0.6, t.y - 0.2, t.z]]; },
    /* Keller: Blick aus dem Erdschnitt vor dem Haus (Kamera unter Gehweghöhe, zwischen den Schnittwänden) */
    'fw-keller': () => handy() ? [[-3.0, -0.8, 5.6], [-1.8, -1.1, -2.5]] : [[-3.4, -0.85, 5.4], [-1.4, -1.05, -2.5]],
    'wp-keller': () => handy() ? [[14.6, -0.9, 5.6], [15.2, -0.8, -2.5]] : [[14.8, -0.9, 5.4], [16.3, -0.6, -2.5]],
    'wp-aussen': () => { const a = H.aussenPos; return handy() ? [[a.x - 0.8, 3.2, a.z + 12], [a.x - 1.0, 1.0, a.z]] : [[a.x + 0.4, 3.0, a.z + 9.5], [a.x - 1.0, 1.1, a.z]]; },
    trasse: () => handy() ? [[8, 8, 24], [24, -0.8, 5.5]] : [[6, 6, 17], [24, -0.8, 5.5]],
    zeitung: () => handy() ? [[H.zeitung.x + 2.5, 3.4, H.zeitung.z + 12], [H.zeitung.x, 2.0, H.zeitung.z - 1]] : [[H.zeitung.x + 3.0, 3.0, H.zeitung.z + 9], [H.zeitung.x + 0.4, 1.9, H.zeitung.z - 1]],
    brief: () => handy() ? [[H.briefkasten.x + 2.5, 3.6, 14], [H.briefkasten.x + 0.5, 2.0, 0]] : [[H.briefkasten.x + 3.2, 3.2, 10.5], [H.briefkasten.x + 0.6, 1.8, 0]],
    klima: () => handy() ? [[4, 22, 98], [0, 17, -4]] : [[16, 13, 58], [-4, 15, -4]] };
  const XA = new THREE.Vector3(0, 1, 0);
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, dur, fn, done }); };
  let flug = null;
  function kameraFlug(pos, ziel, dur = 1.6) { const p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...ziel);
    tweens.length = 0; ctl.enabled = false; flug = true;
    /* Bogen: in der Mitte etwas höher und weiter weg, damit der Flug nicht durch Häuser führt */
    const weit = p0.distanceTo(p1), hub = Math.min(18, weit * 0.25);
    tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); cam.position.y += Math.sin(Math.PI * k) * hub * 0.5; cam.position.z += Math.sin(Math.PI * k) * hub * 0.6; ctl.target.lerpVectors(t0, t1, k); cam.lookAt(ctl.target); },
      () => { ctl.enabled = true; flug = false; ctl.update(); }); }
  /* Grenzen der freien Kamera je Ansicht: in der Totalen nicht durch die Häuser, kein Verschieben; Knopf „Ansicht“ führt immer zurück */
  function grenzen(an) { const tot = an === 'strasse' || an === 'klima';
    ctl.minDistance = tot ? 22 : an === 'kw' ? 60 : 3; ctl.maxDistance = an === 'kw' ? 650 : tot ? 120 : 60; ctl.enablePan = !tot; }
  function geheZu(an, dur) { const kw0 = /keller/.test(Z.ansicht); Z.ansicht = an; grenzen(an); if (kw0 !== /keller/.test(an)) groesse(); const b = BLICK[an](); kameraFlug(b[0], b[1], dur); document.body.dataset.ansicht = an;
    const k = $('#b-strasse'); k.hidden = false; k.textContent = an === 'strasse' ? 'Ansicht' : 'Zur Straße'; k.setAttribute('aria-label', an === 'strasse' ? 'Ansicht der Straße zurücksetzen' : 'Zurück zur Straße'); }
  /* Bildmitte freihalten: Seitenblatt links (Desktop) oder oben (Handy) */
  function versatz() { const w = innerWidth, h = innerHeight, ui = $('#ui'), zu = ui.classList.contains('zu');
    let ox = 0, oy = 0; if (!zu) { const r = ui.getBoundingClientRect(); if (handy()) oy = -Math.min(r.height, h * 0.5) * 0.42; else ox = -r.width * 0.45; }
    if (handy()) oy += 30;   /* Leiste unten */
    cam.setViewOffset(w, h, ox, oy, w, h); }

  /* ================= Flou ================= */
  const hin = $('#hinweis');
  /* Flou: Meldungen in einer Warteschlange. Eine Meldung bleibt, bis sie angetippt wird oder die nächste Bedienung kommt
     (frühestens nach einer Lesezeit); optional mit Knopf. */
  const flou = (() => { const box = $('#sag'), txt = $('#sag-t'); let Wo = null; const Q = []; let akt = null, seit = 0;
    const kn = document.createElement('button'); kn.type = 'button'; kn.className = 'btn soft sag-k'; kn.hidden = true; txt.after(kn);
    try { if (window.Wolke) Wo = window.Wolke($('#sag-f'), { char: 'wolke' }); } catch (e) {}
    const zeige = () => { akt = Q.shift() || null; if (!akt) { box.classList.add('weg'); return; }
      txt.textContent = akt.t; kn.hidden = !akt.o.knopf; if (akt.o.knopf) { kn.textContent = akt.o.knopf[0]; kn.onclick = ev => { ev.stopPropagation(); const f = akt?.o.knopf[1]; weiter(); f?.(); }; }
      box.hidden = false; box.classList.remove('weg'); seit = performance.now(); try { Wo?.act(akt.g); } catch (e) {} };
    const weiter = () => { akt = null; zeige(); };
    return { say(t, g = 'nod', o = {}) { if (akt?.t === t || Q.some(q => q.t === t)) return; Q.push({ t, g, o }); if (Q.length > 4) Q.splice(0, Q.length - 4); if (!akt) zeige(); },
      zu() { weiter(); },
      bedienung(e) { if (!akt || e.target.closest?.('#sag')) return; if (performance.now() - seit > Math.max(2500, akt.t.length * 28)) weiter(); } }; })();
  $('#sag').addEventListener('click', () => flou.zu());
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, e => flou.bedienung(e), { capture: true, passive: true }));

  /* ================= Fortschritt, Teile, Aufträge ================= */
  const erledigtN = teil => AUFTR.filter(a => a.teil === teil && SP['m_' + a.id]).length;
  const offenTeil = teil => teil === 1 || SP.alle || (teil === 2 ? erledigtN(1) >= 2 : erledigtN(2) >= 2 && (erledigtN(1) >= 2));
  function erledigt(id) { if (SP['m_' + id]) return; const vor2 = offenTeil(2), vor3 = offenTeil(3); SP['m_' + id] = 1; sichern(); const a = AUFTR.find(x => x.id === id);
    flou.say('Auftrag erledigt: ' + a.titel + (/[?!.]$/.test(a.titel) ? '' : '.') + ' ' + a.kompetenz, 'cheer');
    if (!vor2 && offenTeil(2)) flou.say('Teil 2 ist offen: Was die Familie zahlt. Am Zeitungskasten an der Laterne warten Schlagzeilen auf dich.', 'cheer', { knopf: ['Zum Zeitungskasten', () => oeffne('zeitung')] });
    if (!vor3 && offenTeil(3)) flou.say('Teil 3 ist offen: Was es das Klima kostet. An der Litfaßsäule geht es los, oder schalte unten „CO2 sichtbar“ ein.', 'cheer', { knopf: ['Zur Litfaßsäule', () => oeffne('klima')] });
    uebersichtAuffrischen(); }

  /* ================= Schilder in der Welt ================= */
  const labels = $('#labels'); const SCHILDER = [];
  function schild(text, anker, fn, o = {}) { const b = document.createElement('button'); b.type = 'button'; b.className = 'hs' + (o.cls ? ' ' + o.cls : ''); b.innerHTML = '<span>' + text + '</span>';
    if (o.aria) b.setAttribute('aria-label', o.aria); b.onclick = fn; labels.appendChild(b); const s = { el: b, anker, wo: o.wo || null, wenn: o.wenn || (() => true), prio: o.prio || 1 }; SCHILDER.push(s); return s; }
  const ORTE = {
    gas: { name: 'Nr. 12 · Gas', kurz: '12 · Gas', anker: () => [HS.gas.cx - 1.5, HS.gas.fb + HS.gas.gh + 0.6, 0.6] },
    fw: { name: 'Nr. 14 · Fernwärme', kurz: '14 · Fernwärme', anker: () => [HS.fw.cx - 1.5, HS.fw.fb + HS.fw.gh + 0.6, 0.6] },
    wp: { name: 'Nr. 16 · Wärmepumpe', kurz: '16 · Wärmepumpe', anker: () => [HS.wp.cx - 1.0, HS.wp.fb + HS.wp.gh + 0.6, 0.6] },
    kw: { name: 'Heizkraftwerk', anker: () => [KW.x - 10, 52, KW.z + 10] },
    zeitung: { name: 'Zeitungskasten', anker: () => [H.zeitung.x, H.zeitung.y + 0.3, H.zeitung.z], teil: 2 },
    brief: { name: 'Briefkasten', anker: () => [H.briefkasten.x, H.briefkasten.y, H.briefkasten.z], teil: 2 },
    klima: { name: 'Litfaßsäule', anker: () => [H.litfass.x, H.litfass.y + 0.4, H.litfass.z], teil: 3 },
    zahlen: { name: 'Woher die Zahlen kommen', nurBlatt: true }, quelle: { name: 'Auftrag 1', nurBlatt: true }, wege: { name: 'Drei Energiewege', nurBlatt: true } };
  for (const k in ORTE) { const o = ORTE[k]; if (o.nurBlatt) continue; o.s = schild(handy() && o.kurz ? o.kurz : o.name, o.anker, () => oeffne(k), { wenn: () => !o.teil || offenTeil(o.teil), prio: 3, wo: k === 'kw' ? null : null }); }
  /* Thermostat-Schild je Haus (kein Fotopunkt): Antippen lässt den Griff pulsieren und öffnet das Hausblatt */
  const THS = {}, puls = { gas: 0, fw: 0, wp: 0 }, HK = [new THREE.Color(0xf8f4ef), new THREE.Color(0xfbb98e), new THREE.Color(0xd63e3e)];
  for (const h of M.HAEUSER) { const tp = H.wohnung[h].thermoPos;
    THS[h] = schild('Thermostat · Stufe ' + Z.raum[h].stufe, () => [tp.x, tp.y + 0.3, tp.z], () => { puls[h] = 1.6; if (offen !== h) oeffne(h, true); A.blattTab?.('heiz'); }, { wo: h, prio: 2, cls: 'th' }); }
  /* Geräte im Keller und im Hof: eigene Ortsschilder */
  { const sp = H.keller.wp.speicherPos, ie = H.keller.wp.innenPos, ap = H.aussenPos, tp = H.wohnung.gas.thermePos;
    const geraet = (name, anker, h, wo) => schild(name, anker, () => { if (offen !== h) oeffne(h, true); A.blattTab?.('geraet'); }, { wo, prio: 2 });
    geraet('Gastherme', () => [tp.x, tp.y + 0.7, tp.z + 0.3], 'gas', 'gas');
    geraet('Übergabestation', () => [stp.x, stp.y + 1.0, stp.z + 0.4], 'fw', 'fw');
    geraet('Speicher', () => [sp.x, sp.y + 0.6, sp.z + 0.6], 'wp', 'wp');
    geraet('Inneneinheit', () => [ie.x, ie.y + 0.95, ie.z + 0.4], 'wp', 'wp');
    geraet('Außengerät', () => [ap.x, ap.y + 1.3, ap.z + 0.3], 'wp', 'wp'); }
  /* Fotopunkte (gestrichelt), nur in der Nähe sichtbar */
  const fk = fotoKarte({ SP, sichern, emit: () => { fotoAlbum(); if (offen) fotoReihe(null, offen); } }, $('#foto'));
  const WG = H.wohnung.gas, tpp = WG.thermePos, zpp = WG.zaehlerPos, stp = H.keller.fw.stationPos;
  const FANKER = { therme: [tpp.x, tpp.y + 0.75, tpp.z + 0.3, 'gas'], heizkoerper: [WG.heizPos.x - 0.6, WG.heizPos.y + 0.6, WG.heizPos.z + 0.2, 'gas'], zaehler: [zpp.x, zpp.y + 0.45, zpp.z + 0.2, 'gas'],
    uebergabe: [stp.x, stp.y + 0.9, stp.z + 0.5, 'fw'], trasse: [26, 0.6, TRASSE_Z, 'strasse fw'], aussengeraet: [H.aussenPos.x, 2.0, H.aussenPos.z, 'wp strasse'], kraftwerk: [H.kuehlPunkt.x, H.kuehlPunkt.y - 30, H.kuehlPunkt.z, 'kw'],
    dach: [HS.gas.cx - 1.6, HS.gas.traufe + 4.8, -2.9, 'strasse gas'], schneedach: [H.nachbarR.x, H.nachbarR.y, H.nachbarR.z, 'strasse wp'], briefkasten: [H.briefkasten.x + 1.4, 1.2, 0.5, 'brief'] };
  FORTE.forEach(o => { const a = FANKER[o.id]; if (!a) return; schild(o.name, () => a.slice(0, 3), () => fk.oeffne(o.id), { cls: 'fp', wo: a[3], prio: 1, aria: o.name + ': ' + fotosVon(o.id).length + ' Fotos aus der echten Welt' }); });

  /* Preisschilder über den Häusern (Teil 2) und Würfelschilder (Teil 3) */
  const PREIS = {}, WUERFEL = {};
  for (const h of M.HAEUSER) { const d = document.createElement('div'); d.className = 'preis'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<b class="pr-n">' + M.NAME[h] + '</b><span class="pr-e">– €</span><span class="pr-d"></span><i class="pr-bar"><i></i><i></i><i></i><i></i></i>'; labels.appendChild(d);
    PREIS[h] = { el: d, wert: null, ziel: 0, d: 0 };
    const w = document.createElement('div'); w.className = 'wl3'; w.setAttribute('aria-hidden', 'true'); labels.appendChild(w); WUERFEL[h] = { el: w }; }

  /* ================= Würfel (CO2 sichtbar) ================= */
  const wMat = new THREE.MeshBasicMaterial({ color: 0x9a948c, transparent: true, opacity: 0.32, depthWrite: false, fog: true }), wLin = new THREE.LineBasicMaterial({ color: 0xf8f4ef, transparent: true, opacity: 0.85, fog: true });
  const CUBE = {}; for (const h of M.HAEUSER) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wMat); const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), wLin);
    g.add(b, e); g.traverse(o => o.userData.modell = true); g.visible = false; welt.add(g); CUBE[h] = { g, k: 0.01 }; }
  function wuerfelSchritt(dt) { for (const h of M.HAEUSER) { const c = CUBE[h]; c.g.visible = Z.co2 && offenTeil(3);
      const t = M.bilanz(h, Z.jahr, Z.lage, M.soll(Z.raum[h].stufe)); const ziel = M.kante(t); c.k = RM ? ziel : lerp(c.k, ziel, 1 - Math.exp(-dt * 4)); c.t = t;
      const top = HS[h].dachTop || HS[h].traufe; c.g.scale.setScalar(Math.max(0.01, c.k)); c.g.position.set(HS[h].cx, top + 0.6 + c.k / 2, -BW * 0.42); } }

  /* ================= Seitenblätter ================= */
  let offen = null, blatt = null;
  const setz = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  const A = { Z, M, SP, sichern, flou, erledigt, setz, grad, H, HS, offenTeil, geheZu, oeffne: k => oeffne(k), setWB, sicht: (k, an) => setSicht(k, an), handy, RM,
    preisAuffrischen: () => {}, fotoReihe: (el, ort) => fotoReihe(el, ort), uebersicht: () => uebersicht() };
  const BLATT = macheBlaetter(A);
  function fotoReihe(el, ort) { const L = fotosVon(ort); if (!L.length) return; let d = $('#st .fr');
    if (!d) { if (!el) return; d = document.createElement('div'); d.className = 'fr'; el.appendChild(d); d.onclick = e => { const b = e.target.closest('.fr-b'); if (b) fk.oeffne(ort, +b.dataset.i); }; }
    d.innerHTML = '<span class="wl">Aus der echten Welt · ' + L.filter(f => fk.istGesehen(f.ort, f.n)).length + ' von ' + L.length + ' angesehen</span><div class="fr-l">' + L.map((f, i) => '<button type="button" class="fr-b' + (fk.istGesehen(f.ort, f.n) ? ' ges' : '') + '" data-i="' + i + '">' + (f.platzhalter ? '' : '<img src="' + f.datei.replace('.jpg', '-klein.jpg') + '" alt="" loading="lazy" onerror="this.remove()">') + '<span>' + f.titel + '</span></button>').join('') + '</div>'; }
  function fotoAlbum() { const a = $('#album'); const n = FOTOS.filter(f => fk.istGesehen(f.ort, f.n)).length; $('#fotos-n').textContent = n + ' von ' + FOTOS.length; const fkb = $('#fotos-k'); fkb.textContent = ($('#ueb').classList.contains('fauf') ? 'Fotos verbergen · ' : 'Fotos ') + n + '/' + FOTOS.length;
    a.innerHTML = FORTE.map(o => { const L = fotosVon(o.id), g = L.filter(f => fk.istGesehen(f.ort, f.n)).length; return '<button type="button" data-o="' + o.id + '"' + (g === L.length ? ' class="alle"' : '') + '><span>' + o.name + '</span><span>' + g + ' von ' + L.length + '</span></button>'; }).join(''); }
  $('#fotos-k').onclick = () => { const u = $('#ueb'), auf = !u.classList.contains('fauf'); u.classList.toggle('fauf', auf); $('#fotos-k').setAttribute('aria-expanded', auf ? 'true' : 'false'); fotoAlbum(); };
  $('#album').onclick = e => { const b = e.target.closest('button'); if (b) fk.oeffne(b.dataset.o, 0); };
  const FOTOORT = { gas: 'therme', fw: 'uebergabe', wp: 'aussengeraet', kw: 'kraftwerk', brief: 'briefkasten' };

  /* Beim Verlassen eines Blatts: Lage der Schlagzeilen und „ohne Fernwärme“ zurück auf 2026 */
  function verlassen() { if (offen) BLATT[offen]?.weg?.(); }
  function oeffne(k, ohneFlug) { const o = ORTE[k]; if (o.teil && !offenTeil(o.teil)) { flou.say('Dieser Ort öffnet sich mit Teil ' + o.teil + '. Erledige vorher zwei Aufträge aus Teil ' + (o.teil - 1) + '.', 'sense'); return; }
    if (offen !== k) verlassen(); offen = k; document.body.classList.add('st-offen'); if (!ohneFlug && BLICK[k]) geheZu(k);
    const inh = $('#st'); inh.innerHTML = ''; $('#ueb').hidden = true; inh.hidden = false; $('#ui').classList.remove('zu');
    const kp = document.createElement('div'); kp.className = 'st-kopf'; kp.innerHTML = '<button type="button" class="zur2">← Übersicht</button><h2>' + (BLATT[k].titel || o.name) + '</h2>'; inh.appendChild(kp); kp.querySelector('button').onclick = () => { uebersicht(); if (Z.ansicht !== 'strasse' && !['zeitung', 'brief', 'klima', 'zahlen'].includes(k)) {} };
    const body = document.createElement('div'); inh.appendChild(body); blatt = BLATT[k].baue(body) || null; if (FOTOORT[k]) fotoReihe(body, FOTOORT[k]);
    for (const q in ORTE) ORTE[q].s?.el.classList.toggle('akt', q === k); $('#ui-in').scrollTop = 0; setTimeout(versatz, 30); }
  function uebersicht() { verlassen(); offen = null; blatt = null; document.body.classList.remove('st-offen'); $('#st').hidden = true; $('#ueb').hidden = false; for (const q in ORTE) ORTE[q].s?.el.classList.remove('akt'); uebersichtAuffrischen(); setTimeout(versatz, 30); }
  function uebersichtAuffrischen() { const ul = $('#auftr'); ul.innerHTML = '';
    [1, 2, 3].forEach(teil => { const auf = offenTeil(teil); const kopf = document.createElement('li'); kopf.className = 'teil' + (auf ? '' : ' zu');
      kopf.innerHTML = '<b>Teil ' + teil + ' · ' + ['Wie die Wärme ins Zimmer kommt', 'Was die Familie zahlt', 'Was es das Klima kostet'][teil - 1] + '</b>' + (auf ? '' : '<span>öffnet sich nach zwei Aufträgen aus Teil ' + (teil - 1) + '</span>'); ul.appendChild(kopf);
      if (!auf) return;
      AUFTR.filter(a => a.teil === teil).forEach(a => { const li = document.createElement('li'); const ok = !!SP['m_' + a.id]; li.className = ok ? 'ok' : ''; li.tabIndex = 0; li.setAttribute('role', 'button');
        li.innerHTML = '<span class="no">' + a.nr + '</span><div><b>' + a.titel + '</b><p>' + a.text + '</p><i class="kb">' + a.kompetenz + '</i></div>' + (ok ? '<span class="erl">erledigt</span>' : '');
        li.onclick = () => oeffne(a.ort); li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffne(a.ort); } }; ul.appendChild(li); }); });
    const n = AUFTR.filter(a => SP['m_' + a.id]).length; $('#fort').textContent = n + ' von ' + AUFTR.length; const ak = $('#auftr-k'); ak.textContent = ($('#ueb').classList.contains('auf') ? 'Aufträge verbergen · ' : 'Alle Aufträge ') + n + '/' + AUFTR.length;
    /* Nächster Auftrag: der erste offene in einem freigeschalteten Teil, immer sichtbar */
    const na = AUFTR.find(a => !SP['m_' + a.id] && offenTeil(a.teil)), ne = $('#naechst');
    let html = na ? '<button type="button" class="nae" data-o="' + na.ort + '"><span>Nächster Auftrag · ' + na.nr + '</span><b>' + na.titel + '</b><p>' + na.text + '</p><i>' + na.kompetenz + '</i></button>' : '<p class="merk">Alle offenen Aufträge sind erledigt. Stark, wie ausdauernd du drangeblieben bist.</p>';
    const q = SP.quelle || {}; if (q.gas && q.fw && q.wp) html += '<div class="row"><button class="btn soft" type="button" data-o="wege">Drei Energiewege nebeneinander</button></div>';
    ne.innerHTML = html; ne.querySelectorAll('[data-o]').forEach(b => b.onclick = () => oeffne(b.dataset.o));
    $('#b-co2').hidden = !offenTeil(3); $('#b-alle').hidden = !!SP.alle && offenTeil(3); }
  $('#auftr-k').onclick = () => { const u = $('#ueb'), auf = !u.classList.contains('auf'); u.classList.toggle('auf', auf); $('#auftr-k').setAttribute('aria-expanded', auf ? 'true' : 'false'); uebersichtAuffrischen(); };
  $('#b-zahlen').onclick = () => oeffne('zahlen');
  $('#b-alle').onclick = () => { SP.alle = 1; sichern(); uebersichtAuffrischen(); flou.say('Alle drei Teile sind offen. Die Aufträge zählen trotzdem einzeln.', 'nod'); };
  $('#ui-tab').onclick = () => { $('#ui').classList.toggle('zu'); setTimeout(versatz, 340); };

  /* ================= Sichten und Leiste ================= */
  function setSicht(k, an) { if (k === 'wb') { setWB(an); return; } Z.sicht[k] = an; const b = $(k === 'teilchen' ? '#b-tl' : '#b-fl'); b.classList.toggle('on', an); b.setAttribute('aria-pressed', an); }
  $('#b-tl').onclick = () => { setSicht('teilchen', !Z.sicht.teilchen); if (Z.sicht.teilchen && !SP.tlTipp) { SP.tlTipp = 1; sichern(); flou.say('Teilchenmodell: Jede Kugel steht für Luftteilchen. Die Farbe zeigt die Temperatur wie im Wärmebild, von Blau (kalt) bis Rot (heiß). Wärmere bewegen sich schneller. Der Unterschied im Tempo ist stark übertrieben, sonst sähe man ihn nicht. Auch draußen bei Frost bewegen sie sich: Kalte Luft enthält noch Energie.', 'look'); }
    if (Z.sicht.teilchen && !nahHaus()) flou.say('Die Teilchen siehst du in der Nahansicht. Tipp ein Haus an, dann fliegen wir in die Wohnung.', 'nod'); };
  $('#b-fl').onclick = () => { setSicht('fluss', !Z.sicht.fluss); if (Z.sicht.fluss && !SP.flTipp) { SP.flTipp = 1; sichern(); flou.say('Rote Bänder: Wärme, die fließt. Je breiter, desto mehr. Von selbst fließt sie immer von warm nach kalt. Schau bei Nr. 16 genau hin: Dort geht es scheinbar andersherum. Wie die Wärmepumpe das mit Strom schafft, zeigt der Tab „Im Gerät“. Die Straße ist jetzt durchsichtig: Darunter liegt die Fernwärmetrasse.', 'look'); } };
  $('#b-wb').onclick = () => { setWB(!wbAn); if (wbAn && !SP.wbTipp) { SP.wbTipp = 1; sichern(); flou.say('Achte auf drei Stellen: die Wohnungen, das Dach rechts ohne Schnee und den Streifen in der Straße.', 'look'); } };
  $('#b-tempo').onclick = () => { Z.tempo = (Z.tempo + 1) % 2; $('#b-tempo').textContent = TEMPO_T[Z.tempo]; };
  $('#b-pause').onclick = () => { Z.pause = !Z.pause; $('#b-pause').textContent = Z.pause ? 'Weiter' : 'Pause'; $('#b-pause').setAttribute('aria-pressed', Z.pause); };
  $('#b-neu').onclick = () => { if (!confirm('Von vorn beginnen? Aufträge, Vermutungen und Notizen auf diesem Gerät werden gelöscht.')) return; try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
  $('#b-co2').onclick = () => { Z.co2 = !Z.co2; $('#b-co2').classList.toggle('on', Z.co2); $('#b-co2').setAttribute('aria-pressed', Z.co2); if (Z.co2) { SP.wuerfelGesehen = 1; sichern(); if (SP.ordnungOk) erledigt('ordnen'); if (!SP.co2Tipp) { SP.co2Tipp = 1; sichern(); flou.say('Jeder Würfel hat das Volumen des CO2, das die Familie in einem Jahr verursacht, bei 0 °C und normalem Luftdruck. Die Wohnung selbst hat rund 200 m³.', 'look'); } } };
  $('#b-strasse').onclick = () => { geheZu('strasse'); };
  { const r = $('#ta-r'); r.value = Z.ta; setz('ta-r-w', grad(Z.ta, 0)); r.oninput = () => { Z.ta = +r.value; SP.ta = Z.ta; sichern(); setz('ta-r-w', grad(Z.ta, 0)); document.querySelectorAll('input[data-ta]').forEach(x => { if (x !== r) x.value = Z.ta; }); }; }
  ['#b-tl', '#b-fl', '#b-wb', '#b-co2'].forEach(s => $(s).setAttribute('aria-pressed', 'false'));

  /* ================= Zeigen und Greifen: Häuser, Kraftwerk, Thermostat ================= */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const PICK = [];
  const pickBox = (k, x, y, z, w, h, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(x, y, z); b.userData.ort = k; welt.add(b); PICK.push(b); };
  for (const h of M.HAEUSER) pickBox(h, HS[h].cx, 9, -5, BW - 0.2, 22, 11.5);
  pickBox('wp', H.aussenPos.x, 0.9, H.aussenPos.z, 2, 2, 1.6); pickBox('kw', KW.x - 10, 45, KW.z - 5, 110, 100, 50); pickBox('zeitung', H.zeitung.x, 1, H.zeitung.z, 1, 2, 1);
  pickBox('brief', H.briefkasten.x, 1.3, 0.3, 1.4, 1.2, 0.6); pickBox('klima', H.litfass.x, 2, H.litfass.z, 1.8, 4, 1.8);
  const THERMO = M.HAEUSER.map(h => ({ h, m: H.wohnung[h].treff }));
  const setzPtr = e => { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); };
  let druck = null, griff = null;
  /* Thermostat: Treffer in Bildschirmpixeln (Zeiger höchstens 30 px, am Finger 40 px von der Mitte), nur in der Nahansicht des Hauses */
  const _tp = new THREE.Vector3();
  function thermoTreffer(e) { const r = canvas.getBoundingClientRect(), nh = nahHaus(); if (!nh) return null; let best = null, bdist = e.pointerType === 'mouse' ? 30 : 40;
    for (const h of M.HAEUSER) { if (h !== nh) continue; _tp.copy(H.wohnung[h].thermoPos).project(cam); if (_tp.z > 1) continue;
      const d = Math.hypot(e.clientX - (r.left + (_tp.x + 1) / 2 * r.width), e.clientY - (r.top + (1 - _tp.y) / 2 * r.height)); if (d < bdist) { bdist = d; best = h; } }
    if (best) return best; setzPtr(e); const hit = ray.intersectObjects(THERMO.map(t => t.m), false)[0]; return hit && THERMO.find(q => q.m === hit.object).h === nh ? nh : null; }
  canvas.addEventListener('pointerdown', e => { druck = { x: e.clientX, y: e.clientY, t: performance.now() }; setzPtr(e);
    const th = thermoTreffer(e);
    if (th) { const t = { h: th }; griff = { h: t.h, x: e.clientX, s0: Z.raum[t.h].stufe }; ctl.enabled = false; H.wohnung[t.h].ring.visible = true; H.wohnung[t.h].ring.scale.setScalar(1.25); canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; } });
  canvas.addEventListener('pointermove', e => { if (griff) { const ds = Math.round((e.clientX - griff.x) / 36); A.stufe(griff.h, cl(griff.s0 + ds, 1, 5)); return; }
    if (e.pointerType !== 'mouse') return; const t = thermoTreffer(e); setzPtr(e); M.HAEUSER.forEach(h => { if (!griff) H.wohnung[h].ring.visible = t === h || puls[h] > 0; });
    canvas.style.cursor = t ? 'grab' : ray.intersectObjects(PICK, false)[0] ? 'pointer' : ''; });
  const los = e => { if (griff) { H.wohnung[griff.h].ring.visible = false; griff = null; ctl.enabled = !flug; canvas.style.cursor = ''; druck = null; return; }
    if (!druck) return; const d = Math.hypot(e.clientX - druck.x, e.clientY - druck.y); if (d < 8 && performance.now() - druck.t < 600) { setzPtr(e); const hit = ray.intersectObjects(PICK, false)[0]; if (hit) oeffne(hit.object.userData.ort); } druck = null; };
  canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', () => { druck = null; if (griff) { H.wohnung[griff.h].ring.visible = false; griff = null; ctl.enabled = !flug; } });

  /* Thermostat stellen (Griff in der Szene und Regler im Seitenblatt laufen mit). Vor dem ersten Dreh: Vermutung */
  /* Vor dem ersten Dreh fragt Flou nach einer Vermutung. Solange der Dialog offen ist, ändert sich nichts an der Heizung;
     danach wird die zuletzt gewünschte Stufe gestellt. */
  let vermutung = null;
  A.stufe = (h, s, ohneFrage) => { const R = Z.raum[h];
    if (vermutung && !ohneFrage) { vermutung.s = s; return; }
    if (R.stufe === s) return;
    if (!SP.vermutung && !ohneFrage) { vermutungFragen(h, s); return; }
    R.stufe = s; SP['stufe_' + h] = s; if (s >= 4) { SP.q4 = SP.q4 || {}; SP.q4[h] = 1; } sichern(); A.nachStufe?.(h, s); };
  const VERM = ['Es wird schneller warm als mit Stufe 3.', 'Es wird gleich schnell warm, am Ende aber wärmer.', 'Es ändert sich nichts, der Heizkörper ist schon an.'];
  function vermutungFragen(h, s) { if (hin.dataset.modus === 'intro') introEnde(true);
    if (griff) { H.wohnung[griff.h].ring.visible = false; griff = null; ctl.enabled = !flug; canvas.style.cursor = ''; }
    vermutung = { h, s }; hin.dataset.modus = 'vermutung'; hin.hidden = false; hin.classList.add('vh');
    $('#hin-l').textContent = 'Erst vermuten, dann drehen'; $('#hin-n').textContent = '';
    $('#hin-t').textContent = 'Bevor du drehst: Stell dir vor, das Zimmer ist kalt (14 °C). Was erwartest du, wenn du Stufe 5 statt Stufe 3 wählst?';
    $('#hin-o').innerHTML = VERM.map((t, i) => '<button type="button" class="fq-o" data-i="' + i + '">' + t + '</button>').join(''); $('#hin-o').hidden = false;
    $('#hin-b').hidden = true; $('#hin-o').querySelector('button').focus({ preventScroll: true });
    $('#hin-o').onclick = e => { const b = e.target.closest('.fq-o'); if (!b) return; SP.vermutung = +b.dataset.i + 1; sichern(); hin.hidden = true; hin.classList.remove('vh'); hin.dataset.modus = ''; $('#hin-o').hidden = true; $('#hin-b').hidden = false;
      flou.say('Gemerkt. Prüf deine Vermutung im Blatt mit dem „Wettlauf: Stufe 3 gegen Stufe 5“. In der Szene siehst du am Heizkörper, wie er wärmer wird.', 'nod');
      const v = vermutung; vermutung = null; A.stufe(v.h, v.s); }; }
  /* Rückblick nach dem Wettlauf (blaetter.js) */
  A.rueckblick = () => { if (!SP.vermutung || SP.rueckblick) return; SP.rueckblick = 1; sichern(); const v = SP.vermutung;
    flou.say('Rückblick: Du hattest vermutet: „' + VERM[v - 1] + '“ Im Wettlauf steigen beide Kurven gleich steil. Stufe 5 heizt weiter, nicht schneller. ' + (v === 2 ? 'Genau das hattest du erwartet.' : 'Viele denken zuerst wie du, das Thermostat sieht ja aus wie ein Gashebel. Jetzt hast du es selbst geprüft.'), v === 2 ? 'cheer' : 'look'); };

  /* ================= Einführung mit Flou ================= */
  const INTRO = [
    ['Ein Januarabend', 'Hallo, ich bin Flou. Wir stehen in einer Straße, es ist Januar und −2 °C. Drei Mehrfamilienhäuser, Wand an Wand. In jedem ist eine Wohnung aufgeschnitten, damit du hineinsehen kannst.', 'strasse', 'welcome'],
    ['Gleich gedämmt, anders geheizt', 'Alle drei Häuser sind saniert und gleich gut gedämmt. Nr. 12 heizt mit einer Gastherme in der Küche, Nr. 14 mit Fernwärme, Nr. 16 mit einer Wärmepumpe. Jede Familie braucht gleich viel Wärme.', 'fw', 'look'],
    ['Das Heizkraftwerk', 'Dort hinten steht das Heizkraftwerk. Es macht Strom und Wärme zugleich. Das heiße Wasser fließt durch zwei Rohre unter der Straße bis in den Keller von Nr. 14.', 'kw', 'look'],
    ['Probier alles aus', 'Tipp ein Haus an, dann fliegen wir hin. Am Heizkörper drehst du das Thermostat. Unten schaltest du Teilchen, Wärmefluss und Wärmebild ein. Links stehen Aufträge, wenn du ein Ziel willst.', 'strasse', 'nod']];
  let ii = 0; let flouIntro = null; try { if (window.Wolke) flouIntro = window.Wolke($('#hin-f'), { char: 'wolke' }); } catch (e) {}
  function introZeigen() { const [t, x, k, g] = INTRO[ii]; hin.dataset.modus = 'intro'; $('#hin-l').textContent = t; $('#hin-t').textContent = x; $('#hin-n').textContent = (ii + 1) + ' von ' + INTRO.length; $('#hin-w').textContent = ii === INTRO.length - 1 ? 'Los geht’s' : 'Weiter';
    hin.hidden = false; geheZu(k, ii ? 2.2 : 0.01); try { flouIntro?.act(g); } catch (e) {} }
  $('#hin-w').onclick = () => { if (hin.dataset.modus !== 'intro') return; ii++; if (ii >= INTRO.length) introEnde(); else introZeigen(); };
  $('#hin-x').onclick = () => { if (hin.dataset.modus === 'intro') introEnde(); };
  function introEnde(still) { hin.hidden = true; hin.dataset.modus = ''; SP.intro = 1; sichern(); document.body.classList.add('ready'); if (still) return;
    /* Erst die Straße als Überblick, dann entscheidet man selbst, wohin es geht */
    geheZu('strasse', 1.2); setTimeout(() => (window.FLOU_HOEREN ? window.FLOU_HOEREN.danach : f => f())(() => flou.say('Tipp ein Haus an. Ein Vorschlag: Fang bei Familie Aydın in Nr. 12 an und beobachte dort Flamme, Zähler und Thermometer.', 'nod', { knopf: ['Zu Nr. 12', () => { geheZu('gas', 2.0); oeffne('gas', true); }] })), 400); }

  /* ================= Kontur wie in den Laboren (Normalen und Tiefe) ================= */
  const rtColor = new THREE.WebGLRenderTarget(1, 1, { samples: handy() ? 0 : 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  const normalMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.0 }, uInk: { value: new THREE.Color(0x1b1838) }, uN: { value: cam.near }, uF: { value: cam.far }, uFog: { value: new THREE.Vector2(40, 140) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor, tNormal, tDepth; uniform vec2 uRes, uFog; uniform float uW, uN, uF; uniform vec3 uInk; varying vec2 vUv;
      float dep(vec2 uv){ float d = texture2D(tDepth, uv).x; return uN * uF / (uF - d * (uF - uN)); } vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
      void main(){ vec2 px = 1.0 / uRes; vec2 ox = vec2(uW, 0.0) * px, oy = vec2(0.0, uW) * px; float dc = dep(vUv);
        float lap = abs(dep(vUv-ox) + dep(vUv+ox) - 2.0*dc) + abs(dep(vUv-oy) + dep(vUv+oy) - 2.0*dc); float eD = smoothstep(0.035, 0.09, lap / max(dc, 0.5) * 6.0);
        vec3 nc = nrm(vUv); float nd = (1.0-dot(nc, nrm(vUv+ox))) + (1.0-dot(nc, nrm(vUv-ox))) + (1.0-dot(nc, nrm(vUv+oy))) + (1.0-dot(nc, nrm(vUv-oy)));
        float edge = max(eD, smoothstep(0.5, 0.9, nd)) * (1.0 - smoothstep(uFog.x, uFog.y, dc));
        vec3 col = mix(texture2D(tColor, vUv).rgb, uInk, edge * 0.85); gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` });
  const postScene = new THREE.Scene(), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const pmesh = new THREE.Mesh(tri, post); pmesh.frustumCulled = false; postScene.add(pmesh); const postCam = new THREE.Camera();
  const versteckt = []; let MODL = null;
  function render() {
    renderer.setRenderTarget(rtColor); renderer.render(scene, cam);
    if (!MODL) { MODL = []; scene.traverse(o => { if (o.userData.modell) MODL.push(o); }); }
    versteckt.length = 0; for (const o of MODL) if (o.visible) { versteckt.push(o); o.visible = false; }
    const bg = scene.background, fg = scene.fog; scene.overrideMaterial = normalMat; scene.background = null; scene.fog = null; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = null; scene.background = bg; scene.fog = fg; versteckt.forEach(o => o.visible = true);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
  function groesse() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = (w / h < 0.8 ? 52 : 40) * (/keller/.test(Z.ansicht) ? 1.4 : 1); cam.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(); rtColor.setSize(w * pr, h * pr); const nf = handy() ? 0.5 : 1; rtNormal.setSize(Math.round(w * pr * nf), Math.round(h * pr * nf)); post.uniforms.uRes.value.set(w * pr, h * pr);
    [H.sterne, H.glitzer, H.eisnebel, H.fensterGlow].forEach(p => { p.material.uniforms.uPR.value = pr; if (p.material.uniforms.uH) p.material.uniforms.uH.value = h * pr / (2 * Math.tan(cam.fov * Math.PI / 360)) / 400; });
    versatz(); }
  addEventListener('resize', groesse); groesse();

  /* ================= Ablauf ================= */
  const _p = new THREE.Vector3();
  let zeit = 0, drift = 0, kostenKey = '', KC = null, KC0 = null;
  /* Größe eines Schilds nur neu messen, wenn sich der Text ändert (offsetWidth erzwingt Layout) */
  const mass = el => { const t = el.textContent; if (el._t !== t || !el._w) { el._t = t; el._w = el.offsetWidth; el._h = el.offsetHeight; } return [el._w, el._h]; };
  /* Preisschild: welcher Bestandteil sich bei einer Schlagzeile bewegt (drei Sekunden hervorgehoben) */
  let PH = null; const TEILN = { energie: 'Energie', netz: 'Netz', co2: 'CO2-Preis', steuern: 'Steuern' };
  A.preisHinweis = lage => { const K0 = M.alleKosten(M.LAGE0, soll()), K1 = M.alleKosten({ ...M.LAGE0, ...lage }, soll()); PH = { t: performance.now(), h: {} };
    for (const h of M.HAEUSER) { let best = null, bv = 0; for (const q in TEILN) { const d = K1[h].teile[q] - K0[h].teile[q]; if (Math.abs(d) > Math.abs(bv)) { bv = d; best = q; } }
      if (best && Math.abs(bv) >= 1) PH.h[h] = { i: Object.keys(TEILN).indexOf(best), txt: TEILN[best] + ' ' + M.vz(Math.round(bv)) + ' €' + (Math.abs(K1[h].gesamt - K0[h].gesamt - bv) >= 2 ? '\ngesamt ' + M.vz(Math.round(K1[h].gesamt - K0[h].gesamt)) + ' €' : '') }; } };
  function schritt(dt) { const dtK = dt;
    zeit += dt;
    /* Physik im Zeitraffer */
    const h = Z.pause ? 0 : dt * TEMPO[Z.tempo]; Z.t += h; const Ta = Z.ta; if (Z.pause) dt = 0.0001;
    for (const k of M.HAEUSER) { const R = Z.raum[k]; let rest = h; while (rest > 0) { const s = Math.min(30, rest); M.raumSchritt(R, Ta, s); rest -= s; }
      const q = M.quelle(k, R.P, Ta, R.stufe); Z.zaehler[k] += q.ein * h / 3.6e6; }
    /* Lichter und Bewegtes */
    if (!RM) { H.sterne.material.uniforms.uT.value = zeit; H.glitzer.material.uniforms.uT.value = zeit; H.eisnebel.material.uniforms.uT.value = zeit; }
    const g = Z.raum.gas; H.wohnung.gas.flamme.scale.set(0.3 + 0.7 * g.ventil, 0.25 + 0.95 * g.ventil, 1); H.wohnung.gas.flamme.visible = g.ventil > 0.02 && !wbAn; H.wohnung.gas.flammeG.material.opacity = 0.2 + 0.7 * g.ventil;
    H.fan.rotation.z -= dt * (2 + 14 * Z.raum.wp.ventil);
    for (const k of M.HAEUSER) { const W = H.wohnung[k], s = Z.raum[k].stufe; const zz = -(s - 1) / 4 * 4.2; W.knopf.rotation.z = lerp(W.knopf.rotation.z, zz, 1 - Math.exp(-dt * 10));
      if (W._s !== s) { W._s = s; W.zeichneZahl(s); const sl = THS[k]; if (sl) sl.el.firstChild.textContent = 'Thermostat · Stufe ' + s; }
      /* Heizkörper färbt sich mit seiner Temperatur: weiß → apricot → rot */
      const tt = cl((Trad(k) - 24) / 34, 0, 1); if (tt < 0.5) _col.copy(HK[0]).lerp(HK[1], tt * 2); else _col.copy(HK[1]).lerp(HK[2], (tt - 0.5) * 2);
      W.heizMat.color.copy(_col); W.heizMat.emissive.copy(_col); W.heizMat.emissiveIntensity = 0.16 + 0.34 * tt;
      /* Ring pulsiert nach dem Antippen des Schilds */
      if (puls[k] > 0) { puls[k] -= dt; W.ring.visible = true; W.ring.scale.setScalar(1 + 0.25 * Math.abs(Math.sin(puls[k] * 6))); if (puls[k] <= 0 && !griff) { W.ring.visible = false; W.ring.scale.setScalar(1); } } }
    if (H.keller.fw?.ventil) H.keller.fw.ventil.rotation.z = Z.raum.fw.ventil * 2.5;
    H.warn.forEach((w, i) => { const an = Math.sin(zeit * 2.2) > 0.2; w.visible = an && !(wbAn && w.isSprite); });
    /* Dampf: Kraftwerk (wächst mit der Fernwärme), Kühlturm (ohne Fernwärme), Abgas der Therme */
    const fwLast = Z.raum.fw.ventil; wolkeSchritt(fahneKW, dt, 0.7 + 0.5 * fwLast, 120, 34, 1.1); wolkeSchritt(fahneKT, dt, Z.ohneFw ? 1 : 0, 70, 46, 1.1); H.kuehlturm.visible = true;
    wolkeSchritt(fahneGas, dt, 0.15 + g.ventil * 0.85, 3.2, 1.3, 0.8);
    teilchenSchritt(Math.min(dt, 0.05)); trasseSchritt(dt); flussSchritt(dt); wuerfelSchritt(dt);
    if (wbAn) wbFarben();
    /* Anzeigen */
    setz('ta-w', grad(Ta)); for (const k of M.HAEUSER) setz('ti-' + k, grad(Z.raum[k].Ti));
    blatt?.(dt); BLATT.pruefe?.();
    /* Schilder: projizieren, ausblenden unter dem Seitenblatt, Überlappung vermeiden */
    const r = canvas.getBoundingClientRect(), uiR = $('#ui').classList.contains('zu') ? null : $('#ui').getBoundingClientRect(), barR = $('#bar').getBoundingClientRect(), tabR = $('#ui-tab').getBoundingClientRect(), zR = $('#zeit').getBoundingClientRect();
    const belegt = [];
    const frei = (x, y, w, hh) => !belegt.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + hh > b[1]);
    const imWeg = (x, y, w, hh) => [uiR, barR, zR, tabR].some(q => q && q.width > 0 && x < q.right && x + w > q.left && y < q.bottom && y + hh > q.top);
    /* Preisschilder zuerst (Teil 2) */
    const zeigPreis = offenTeil(2) && !wbAn && !(Z.co2 && offenTeil(3)) && (Z.ansicht === 'strasse' || Z.ansicht === 'zeitung' || Z.ansicht === 'klima');
    const kk = JSON.stringify([Z.lage, soll()]); if (kk !== kostenKey) { kostenKey = kk; KC = M.alleKosten(Z.lage, soll()); KC0 = M.alleKosten(M.LAGE0, soll()); } const K = KC, K0 = KC0;
    const phAn = PH && performance.now() - PH.t < 4500;
    for (const k of M.HAEUSER) { const P = PREIS[k]; const ziel = K[k].gesamt; if (P.wert === null || RM) P.wert = ziel; P.wert = lerp(P.wert, ziel, 1 - Math.exp(-dt * 3));
      let vis = zeigPreis; const top = HS[k].traufe + 0.8; _p.set(HS[k].cx, top, 0.6).project(cam); vis = vis && _p.z < 1;
      P.el.style.display = vis ? '' : 'none'; if (!vis) continue;
      const [w, hh] = mass(P.el), ly = (1 - _p.y) / 2 * r.height - hh - 4; const lx = cl((_p.x + 1) / 2 * r.width - w / 2, 4, r.width - w - 4);
      if (imWeg(lx, ly, w, hh) || !frei(lx, ly, w, hh)) { P.el.style.display = 'none'; continue; }
      P.el.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly.toFixed(0) + 'px)'; belegt.push([lx, ly, w, hh]);
      const e = P.el.querySelector('.pr-e'); const t = M.fmt(Math.round(P.wert)) + ' €'; if (e.textContent !== t) e.textContent = t;
      const dd = ziel - K0[k].gesamt, hl = phAn && PH.h[k]; const dt2 = hl ? hl.txt : Math.abs(dd) < 0.5 ? '' : M.vz(dd) + ' €'; const de = P.el.querySelector('.pr-d'); if (de.textContent !== dt2) { de.textContent = dt2; de.className = 'pr-d' + (dd > 0 ? ' plus' : ' minus') + (hl ? ' zeile' : ''); }
      const tl = K[k].teile; const bs = P.el.querySelectorAll('.pr-bar i'); ['energie', 'netz', 'co2', 'steuern'].forEach((q, i) => { const wv = (tl[q] / 1300 * 100).toFixed(1) + '%'; if (bs[i].style.width !== wv) bs[i].style.width = wv; bs[i].classList.toggle('blass', !!hl && hl.i !== i); bs[i].classList.toggle('hl', !!hl && hl.i === i); }); }
    /* Würfelschilder */
    for (const k of M.HAEUSER) { const Wl = WUERFEL[k], c = CUBE[k]; let vis = c.g.visible && !wbAn; if (vis) { _p.set(HS[k].cx, c.g.position.y + c.k / 2 + 0.3, c.g.position.z).project(cam); vis = _p.z < 1; }
      Wl.el.style.display = vis ? '' : 'none'; if (!vis) continue; const t = M.fmt(c.t, c.t < 1 ? 2 : 1) + ' t CO2 · ' + M.fmt(Math.round(M.volumen(c.t) / 10) * 10) + ' m³'; if (Wl.el.textContent !== t) Wl.el.textContent = t;
      const [w, hh] = mass(Wl.el), lx0 = (_p.x + 1) / 2 * r.width - w / 2, ly0 = (1 - _p.y) / 2 * r.height - hh - 2;
      /* Würfel stehen eng: bei Überlappung das Schild versetzen (höher, dann seitlich) statt es wegzulassen */
      let lx = lx0, ly = ly0; const rz = hh + 4, ok = (x, y) => !imWeg(x, y, w, hh) && frei(x, y, w, hh) && x > 2 && x + w < r.width - 2;
      const pos = [[0, 0], [0, -rz], [w / 3, 0], [w / 3, -rz], [0, -2 * rz], [w / 2, -rz], [0, rz]].find(([dx, dy]) => ok(lx0 + dx, ly0 + dy));
      if (!pos) { Wl.el.style.display = 'none'; continue; } lx = lx0 + pos[0]; ly = ly0 + pos[1]; Wl.el.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly.toFixed(0) + 'px)'; belegt.push([lx, ly, w, hh]); }
    const sortiert = SCHILDER.slice().sort((a, b) => b.prio - a.prio);
    for (const o of sortiert) { let vis = o.wenn() && !(o.wo && !o.wo.split(' ').includes(Z.ansicht.split('-')[0]));
      if (vis) { _p.set(...o.anker()); _p.project(cam); vis = _p.z < 1 && Math.abs(_p.x) < 1.05 && Math.abs(_p.y) < 1.05; }
      if (!vis) { o.el.style.display = 'none'; continue; } o.el.style.display = '';
      const [w, hh] = mass(o.el), lx = (_p.x + 1) / 2 * r.width - w / 2, ly = (1 - _p.y) / 2 * r.height - hh - 8;
      if (imWeg(lx, ly, w, hh) || lx < 2 || lx + w > r.width - 2 || ly < 2 || !frei(lx, ly, w, hh)) { o.el.style.display = 'none'; continue; }
      o.el.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly.toFixed(0) + 'px)'; belegt.push([lx - 4, ly - 4, w + 8, hh + 8]); }
    /* Kamera: Tweens, sanftes Gleiten in der Totalen, Grenzen */
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dtK; const e = Math.min(1, t.t / t.dur); t.fn(e); if (e >= 1) { tweens.splice(i, 1); t.done?.(); } }
    if (!flug && Z.ansicht === 'strasse' && !RM && !griff && performance.now() - letzteEingabe > 4000) { drift += dt; const w = Math.sin(drift * 0.05) * 0.0009; const o = cam.position.clone().sub(ctl.target); o.applyAxisAngle(XA, w); cam.position.copy(ctl.target).add(o); }
    if (Z.ansicht !== 'kw' && !flug) { ctl.target.x = cl(ctl.target.x, -45, 40); ctl.target.y = cl(ctl.target.y, -2.5, 30); if (!flug && cam.position.y < 0.3 && !/keller/.test(Z.ansicht)) cam.position.y = 0.3; ctl.target.z = cl(ctl.target.z, -20, 10); }
    if (ctl.enabled) ctl.update();
    /* nicht durch Fassaden fahren: in der Totalen vor der Straße bleiben, sonst vor der Hauswand */
    if (Z.ansicht !== 'kw' && !flug) { const zmin = Z.ansicht === 'strasse' || Z.ansicht === 'klima' ? 8 : 1.2; if (cam.position.z < zmin) cam.position.z = zmin; }
  }
  let letzteEingabe = 0; ['pointerdown', 'wheel', 'keydown'].forEach(ev => addEventListener(ev, () => letzteEingabe = performance.now(), { passive: true }));
  const clock = new THREE.Clock();
  let ungerade = false;
  function frame() { requestAnimationFrame(frame); const dt0 = Math.min(clock.getDelta(), 0.05);
    const ruhig = performance.now() - letzteEingabe > 1500 && !flug && !tweens.length && !griff;
    if (Z.pause && ruhig && !document.body.classList.contains('st-offen') && gezeichnet) return;   /* Stillstand: nichts bewegt sich, nicht neu zeichnen */
    ungerade = !ungerade; const sparen = Z.ansicht === 'strasse' && !Z.sicht.teilchen && !Z.sicht.fluss && !wbAn && !Z.co2 && performance.now() - letzteEingabe > 4000;
    if (sparen && ungerade) return; schritt(sparen ? dt0 * 2 : dt0); render(); gezeichnet = true; }
  let gezeichnet = false;

  /* Start */
  $('#b-tempo').textContent = TEMPO_T[Z.tempo];
  geheZu('strasse', 0.01); uebersichtAuffrischen(); fotoAlbum();
  window.SIM?.reglerIn($('#ueb'));
  if (SP.intro) document.body.classList.add('ready'); else introZeigen();
  window.__haeuser = { scene, H, Z, oeffne, setWB, setSicht, geheZu, M, fk, SP, erledigt, uebersicht, cam, ctl, kameraFlug, renderer };
  requestAnimationFrame(frame);
}
