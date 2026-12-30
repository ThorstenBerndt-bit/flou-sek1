/* Die Hütte am Bergsee (Sek I, Klasse 9, Wärme): offene Umgebung.
   Eine Berghütte im Winter, aufgeschnitten wie ein Puppenhaus. Ein Tag läuft im Zeitraffer, die Sonne wandert.
   Alles, was man anfasst, misst oder heizt, rechnet modell.js. Wärmebild färbt jeden Körper nach seiner Temperatur.
   Rendering wie die Labore des Lernpfads: Toon-Shading mit Kontur, Modellgrößen (Energiepfeile) flach ohne Kontur.
   1 Einheit = 1 m, die offene Seite der Hütte zeigt nach +z. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ORTE as FORTE, FOTOS, fotosVon, fotoKarte } from './fotos.js';
import { polaroids } from '../stadt/polaroid.js';
import { C, rbox, rcyl, kugel, stab, mat, toon, canvasTex } from '../stadt/lab-core.js';
import { auftragswelt } from '../stadt/auftrag.js';
import { landschaft, laterne, hoehe } from './landschaft.js';
import { ABSCHNITTE, AUFTRAEGE } from './auftraege.js';
import * as M from './modell.js';

const $ = s => document.querySelector(s);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = e => 1 - Math.pow(1 - cl(e, 0, 1), 3);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sek1-huette-v1';
const SP = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(SP)); } catch (e) {} };
const f0 = v => M.fmt(v, 0), f1 = v => M.fmt(v, 1);
const grad = v => (Math.abs(v) < 10 ? f1(v) : f0(v)) + ' °C';

/* Farben der Umgebung (gedämpft, aus der Palette) */
const F = { schnee: 0xf8f4ef, schnee2: 0xeef3fb, holz: 0xb89a74, holzD: 0x8a6a4a, dach: 0x8a6a4a, fels: 0x77716a, stein: 0xcfc6bb, nadel: 0x4f8f5f, nadel2: 0x2f8a4a,
  berg: 0xcfd3d9, bergS: 0xffffff, eisen: 0x5a5650, wasser: 0x9cc3e6, see: 0x4a97f2, daemm: 0xf6bd3b, tee: 0xa8763e };
/* Wärmebild: feste Skala Blau – Gelb – Rot (Thorsten 09.12.2026), sehr heiß hell, von −15 °C bis 150 °C, ohne Lila (Messgeräte) */
const SKALA = [[-15, 0x1b1838], [-5, 0x2e6fdc], [5, 0x4a97f2], [15, 0xffd457], [25, 0xf6bd3b], [45, 0xd63e3e], [150, 0xfff6c9]];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function farbe(T, out) { if (T <= SKALA[0][0]) return out.setHex(SKALA[0][1]); for (let i = 1; i < SKALA.length; i++) if (T <= SKALA[i][0]) { const [a, ca] = SKALA[i - 1], [b, cb] = SKALA[i];
  return out.copy(_c1.setHex(ca)).lerp(_c2.setHex(cb), (T - a) / (b - a)); } return out.setHex(SKALA[SKALA.length - 1][1]); }

export default function start() {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!window.__probe });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const HIMMEL = new THREE.Color(0xd6e3f3); scene.background = HIMMEL; scene.fog = new THREE.Fog(0xeef3fb, 45, 330);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e0d2, 1.7), sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.intensity = 0.5;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); scene.add(hemi, sun, sun.target);
  const glut = new THREE.PointLight(0xe9602b, 0, 9, 1.6); glut.position.set(-2.3, 0.7, -1.2); scene.add(glut);
  /* Licht der Laternen: eine auf dem Tisch, eine an der Veranda */
  const lampe = new THREE.PointLight(0xffb866, 0, 11, 1.3); lampe.position.set(0.95, 1.75, -0.9); const lampe2 = new THREE.PointLight(0xffb866, 0, 9, 1.5); lampe2.position.set(5.0, 1.9, 1.2); scene.add(lampe, lampe2);

  /* Körper, die eine Temperatur haben, merken sich ihren Knoten fürs Wärmebild */
  const WB = [];   /* {mesh, T: () => Zahl} */
  const reg = (o, T) => { o.traverse(c => { if (c.isMesh) WB.push({ m: c, T }); }); return o; };
  let s = M.neu(); let W = M.werte(s);

  /* ---------------- Gelände: Schnee, See, Berge, Bäume */
  const LA = landschaft(scene, { F, reg, W: () => W });
  const fels = kugel(1, F.fels); fels.geometry = new THREE.IcosahedronGeometry(1, 1); fels.scale.set(1.5, 1.0, 1.2); fels.position.set(-5.6, 0.55, 8.2); fels.rotation.y = 0.6; scene.add(fels);
  reg(fels, () => W.Tf);
  /* ---------------- Die Hütte (vorn offen, Dach nur hinten) */
  const H = new THREE.Group(); scene.add(H);
  const BW = 7, BT = 5, WH = 2.6;
  const boden2 = rbox(BW + 0.4, 0.2, BT + 0.4, F.holz, 0.04); boden2.position.y = 0.1; H.add(boden2); reg(boden2, () => W.wand);
  for (let i = -3; i <= 3; i++) { const l = stab([i, 0.205, -BT / 2], [i, 0.205, BT / 2], 0.012, F.holzD); H.add(l); }
  const wandM = [];
  const wand = (w, h, d, x, y, z) => { const m = rbox(w, h, d, F.holz, 0.03); m.position.set(x, y, z); H.add(m); wandM.push(m); reg(m, () => W.wand); return m; };
  wand(BW, WH, 0.2, 0, 0.2 + WH / 2, -BT / 2);                                     /* Rückwand */
  wand(0.2, WH, BT, -BW / 2, 0.2 + WH / 2, 0);                                     /* links */
  /* rechts mit Fensteröffnung (Fenster 1,2 m breit, 1 m hoch, Mitte z = −0,6, y = 1,6) */
  wand(0.2, WH, 1.3, BW / 2, 0.2 + WH / 2, -BT / 2 + 0.65); wand(0.2, WH, 2.5, BW / 2, 0.2 + WH / 2, BT / 2 - 1.25);
  wand(0.2, 0.9, 1.2, BW / 2, 0.2 + 0.45 + 0.2, -0.6); wand(0.2, 0.5, 1.2, BW / 2, 0.2 + WH - 0.25, -0.6);
  for (let k = 0; k < 6; k++) { const y = 0.45 + k * 0.42; H.add(stab([-BW / 2 + 0.12, y, -BT / 2 + 0.11], [BW / 2 - 0.12, y, -BT / 2 + 0.11], 0.015, F.holzD)); }
  /* Dämmung: gelbe Platten innen an Wand und Dach (nur sichtbar, wenn eingebaut) */
  const daemm = new THREE.Group(); H.add(daemm);
  { const a = rbox(BW - 0.5, WH - 0.2, 0.12, F.daemm, 0.02); a.position.set(0, 0.2 + WH / 2, -BT / 2 + 0.17); daemm.add(a);
    const b = rbox(0.12, WH - 0.2, BT - 0.4, F.daemm, 0.02); b.position.set(-BW / 2 + 0.17, 0.2 + WH / 2, 0); daemm.add(b); reg(daemm, () => (W.Ti + W.wand) / 2); }
  /* Satteldach: First in der Mitte, beide Giebel ganz. Die hintere Fläche ist gedeckt und verschneit, vorn ist sie aufgeschnitten, damit man hineinsieht */
  const dach = new THREE.Group(); H.add(dach); const FH = 0.2 + WH + 1.2, DW = Math.atan2(1.2, BT / 2), DL = Math.hypot(1.2, BT / 2);
  { const hinten = new THREE.Group(); hinten.position.set(0, FH, 0); hinten.rotation.x = -DW; dach.add(hinten);
    const L = DL + 0.45, d = rbox(BW + 0.8, 0.14, L, F.dach, 0.03); d.position.set(0, 0.07, -L / 2 + 0.05); hinten.add(d); reg(d, () => W.wand);
    const sch = rbox(BW + 0.74, 0.24, L - 0.04, F.schnee, 0.1); sch.position.set(0, 0.25, -L / 2 + 0.04); hinten.add(sch); reg(sch, () => W.Ta);
    const pl = rbox(BW - 0.4, 0.08, DL - 0.35, F.daemm, 0.02); pl.position.set(0, -0.06, -DL / 2 - 0.02); hinten.add(pl); pl.visible = false; dach.userData.daemm = pl; reg(pl, () => (W.Ti + W.wand) / 2);
    const vorn = new THREE.Group(); vorn.position.set(0, FH, 0); vorn.rotation.x = DW; dach.add(vorn);
    for (const x of [-BW / 2, BW / 2]) { const sp = rbox(0.3, 0.14, DL + 0.4, F.dach, 0.02); sp.position.set(x, 0.07, (DL + 0.4) / 2); vorn.add(sp); reg(sp, () => W.Ta); const k = rbox(0.28, 0.14, DL + 0.36, F.schnee, 0.02); k.position.set(x, 0.2, (DL + 0.4) / 2); vorn.add(k); reg(k, () => W.Ta); }
    const first = rbox(BW + 0.8, 0.2, 0.16, F.holzD, 0.02); first.position.set(0, FH - 0.09, 0); dach.add(first); reg(first, () => W.wand);
    const giebel = new THREE.Shape([[-BT / 2, 0], [BT / 2, 0], [0, 1.2]].map(v => new THREE.Vector2(...v)));
    [-BW / 2, BW / 2].forEach(x => { const g = new THREE.Mesh(new THREE.ExtrudeGeometry(giebel, { depth: 0.2, bevelEnabled: false }), toon({ color: F.holz })); g.rotation.y = Math.PI / 2; g.position.set(x - 0.1, 0.2 + WH, 0); g.castShadow = g.receiveShadow = true; H.add(g); reg(g, () => W.wand); });
    dach.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }
  /* Fenster: Rahmen und Flügel, dreht sich um die hintere Kante (offen) oder kippt um die untere Kante */
  const fGelenk = new THREE.Group(); fGelenk.position.set(BW / 2 - 0.02, 1.1, -0.6 - 0.6); H.add(fGelenk);
  const fFl = new THREE.Group(); fGelenk.add(fFl);
  { const r = (w, h, d, x, y, z) => { const m = rbox(w, h, d, C.weiss, 0.02); m.position.set(x, y, z); fFl.add(m); reg(m, () => (W.Ti + W.Ta) / 2); };
    r(0.07, 1, 0.07, 0, 0.5, 0.035); r(0.07, 1, 0.07, 0, 0.5, 1.165); r(0.07, 0.07, 1.2, 0, 0.035, 0.6); r(0.07, 0.07, 1.2, 0, 0.965, 0.6);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), mat(C.glas, 'glas')); g.rotation.y = Math.PI / 2; g.position.set(0, 0.5, 0.6); fFl.add(g); }
  let fWinkel = { o: 0, k: 0 };
  /* Ofen mit Rohr, Holzstapel */
  const OX = -2.3, OZ = -1.55;
  const ofen = new THREE.Group(); ofen.position.set(OX, 0.2, OZ); H.add(ofen);
  { const k = rbox(0.9, 0.85, 0.7, F.eisen, 0.06, 'metall'); k.position.y = 0.45; ofen.add(k);
    const p = rbox(1.0, 0.06, 0.8, 0x3f3c38, 0.02, 'metall'); p.position.y = 0.9; ofen.add(p);
    [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.28], [0.38, 0.28]].forEach(([x, z]) => { const f = rcyl(0.04, 0.05, 0x3f3c38); f.position.set(x, 0, z); ofen.add(f); });
    const r = stab([0.2, 0.9, -0.15], [0.2, 4.15, -0.15], 0.08, F.eisen, 'metall'); ofen.add(r); const hut = rcyl(0.16, 0.06, 0x3f3c38, 0.02, 'metall'); hut.position.set(0.2, 4.15, -0.15); ofen.add(hut); reg(ofen, () => W.To); }
  const feuerM = new THREE.MeshBasicMaterial({ color: 0xffd457 }); const feuer = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), feuerM); feuer.position.set(OX, 0.62, OZ + 0.355); feuer.userData.modell = true; H.add(feuer);
  const tuer = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), toon({ color: 0x3f3c38 })); tuer.position.set(OX, 0.62, OZ + 0.352); H.add(tuer);
  const stapel = new THREE.Group(); stapel.position.set(-3.0, 0.2, -0.4); H.add(stapel);
  const scheite = []; for (let i = 0; i < 6; i++) { const c = rcyl(0.09, 0.5, F.holzD, 0.02); c.rotation.x = Math.PI / 2; c.position.set((i % 3) * 0.19 - 0.19, 0.09 + Math.floor(i / 3) * 0.17, -0.25); stapel.add(c); scheite.push(c); }
  reg(stapel, () => W.Ti);
  /* Topf mit Schnee: auf dem Ofen oder auf der Bank daneben */
  const topf = new THREE.Group(); H.add(topf);
  { const t = rcyl(0.2, 0.24, C.metall, 0.02, 'metall'); topf.add(t); [-1, 1].forEach(sg => { const g = stab([sg * 0.2, 0.2, 0], [sg * 0.28, 0.2, 0], 0.025, 0x3f3c38); topf.add(g); }); reg(topf, () => W.Tt); }
  const topfInhalt = rcyl(0.185, 0.2, F.schnee, 0.06); topfInhalt.position.y = 0.03; topf.add(topfInhalt); reg(topfInhalt, () => W.Tt);
  const bankI = rbox(0.9, 0.08, 0.45, F.holz, 0.02); bankI.position.set(-1.2, 0.62, -2.15); H.add(bankI); reg(bankI, () => W.Ti); [-0.38, 0.38].forEach(x => { const b = rbox(0.06, 0.42, 0.4, F.holzD, 0.02); b.position.set(-1.2 + x, 0.41, -2.15); H.add(b); reg(b, () => W.Ti); });
  const topfPos = () => s.topfAuf ? [OX - 0.15, 1.13, OZ + 0.1] : [-1.2, 0.66, -2.15];
  const tp = { x: -1.2, y: 0.66, z: -2.15 };
  /* Dampf über Topf und Kocher */
  const dampf = []; { const dm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
    for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), dm); b.userData.modell = true; b.visible = false; H.add(b); dampf.push({ m: b, p: i / 16, q: i % 2 }); } }
  /* Tisch mit Tasse und Wasserkocher */
  const tisch = new THREE.Group(); tisch.position.set(0.9, 0.2, -1.4); H.add(tisch);
  { const p = rbox(1.6, 0.07, 0.9, F.holz, 0.02); p.position.y = 0.76; tisch.add(p); [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]].forEach(([x, z]) => { const b = rbox(0.07, 0.74, 0.07, F.holzD, 0.02); b.position.set(x, 0.37, z); tisch.add(b); }); reg(tisch, () => W.Ti); }
  const tasse = new THREE.Group(); tasse.position.set(0.4, 0.995, -1.3); H.add(tasse);
  { const t = rcyl(0.05, 0.1, C.weiss, 0.01); tasse.add(t); const h = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 6, 14), mat(C.weiss)); h.position.set(0.06, 0.05, 0); tasse.add(h); reg(tasse, () => W.Tta);
    const tee = new THREE.Mesh(new THREE.CircleGeometry(0.044, 20), toon({ color: F.tee })); tee.rotation.x = -Math.PI / 2; tee.position.y = 0.09; tasse.add(tee); reg(tee, () => W.Tta); }
  const kocher = new THREE.Group(); kocher.position.set(1.35, 0.995, -1.55); H.add(kocher);
  { const f = rcyl(0.11, 0.03, 0x3f3c38); kocher.add(f); const k = rcyl(0.09, 0.26, C.weiss, 0.03); k.position.y = 0.03; kocher.add(k);
    const g = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14, Math.PI), mat(0x3f3c38)); g.rotation.z = -Math.PI / 2; g.position.set(0.1, 0.17, 0); kocher.add(g); reg(kocher, () => W.Tk); }
  const kLed = kugel(0.014, 0xcfc6bb); kLed.position.set(1.44, 1.04, -1.5); H.add(kLed);
  /* Energiemessgerät in der Steckdose an der Rückwand */
  const zm = rbox(0.12, 0.16, 0.06, C.lila, 0.02); zm.position.set(1.9, 0.6, -BT / 2 + 0.15); H.add(zm);
  H.add(stab([1.9, 0.52, -BT / 2 + 0.17], [1.5, 1.0, -1.6], 0.01, 0x3f3c38));
  const lat1 = laterne(); lat1.position.set(0.95, 0.995, -1.6); H.add(lat1); const lat2 = laterne(); lat2.position.set(BW / 2 + 0.45, 1.75, 0.95); H.add(lat2); reg(lat1, () => W.Ti); reg(lat2, () => W.Ta); H.add(stab([BW / 2 + 0.05, 2.1, 0.95], [BW / 2 + 0.47, 2.1, 0.95], 0.02, F.eisen));
  /* Zuber (Holzwanne) */
  const zuber = new THREE.Group(); zuber.position.set(2.4, 0.2, 1.0); H.add(zuber);
  { const z = rcyl(0.62, 0.62, F.holzD, 0.04); zuber.add(z); [0.12, 0.5].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.018, 6, 40), mat(F.eisen, 'metall')); r.rotation.x = Math.PI / 2; r.position.y = y; zuber.add(r); });
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.57, 32), toon({ color: F.wasser })); w.rotation.x = -Math.PI / 2; w.position.y = 0.56; zuber.add(w); reg(zuber, () => W.Tz); }
  /* Thermometer an der Wand (Raumluft) */
  const thermo = rbox(0.1, 0.36, 0.04, C.weiss, 0.02); thermo.position.set(-0.6, 1.7, -BT / 2 + 0.14); H.add(thermo); const tSaeule = rbox(0.025, 0.2, 0.02, C.rot, 0.01); tSaeule.position.set(-0.6, 1.66, -BT / 2 + 0.17); H.add(tSaeule);
  /* Draußen: Veranda mit Metallgeländer und Holzbank */
  const veranda = new THREE.Group(); veranda.position.set(BW / 2 + 1.6, 0, 1.2); scene.add(veranda);
  { const p = rbox(2.6, 0.16, 3.2, F.holz, 0.03); p.position.y = 0.08; veranda.add(p); reg(p, () => W.schnee); }
  const gel = new THREE.Group(); veranda.add(gel);
  { [-1.4, 0, 1.4].forEach(z => gel.add(stab([1.2, 0.16, z], [1.2, 1.0, z], 0.035, C.metall, 'metall'))); gel.add(stab([1.2, 1.0, -1.5], [1.2, 1.0, 1.5], 0.04, C.metall, 'metall')); gel.add(stab([1.2, 0.6, -1.5], [1.2, 0.6, 1.5], 0.03, C.metall, 'metall')); reg(gel, () => W.Ta); }
  const bank = new THREE.Group(); bank.position.set(-0.2, 0.16, 0.2); veranda.add(bank);
  { const sitz = rbox(0.5, 0.07, 1.6, F.holz, 0.02); sitz.position.y = 0.45; bank.add(sitz); const l = rbox(0.06, 0.45, 1.6, F.holz, 0.02); l.position.set(-0.22, 0.75, 0); l.rotation.z = 0.15; bank.add(l);
    [-0.65, 0.65].forEach(z => { const b = rbox(0.4, 0.44, 0.06, F.holzD, 0.02); b.position.set(0, 0.22, z); bank.add(b); }); reg(bank, () => W.Ta); }
  /* Energiefluss (Modell): flache rote Pfeile durch Wand, Fenster und aus dem Ofen. Breite nach Leistung */
  const pfeilMat = new THREE.MeshBasicMaterial({ color: 0xd63e3e, transparent: true, opacity: 0.88, depthWrite: false });
  const pfeile = {}; const PF = { wand: [[0, 1.4, -BT / 2 - 0.1], [0, 1.4, -BT / 2 - 1.7]], fenster: [[BW / 2 + 0.1, 1.6, -0.6], [BW / 2 + 1.9, 1.75, -0.6]], ofen: [[OX + 0.5, 0.9, OZ + 0.3], [OX + 1.7, 1.3, OZ + 1.1]], dach: [[0, 3.5, -1.3], [0, 4.9, -2.0]], kamin: [[OX + 0.2, 4.5, OZ - 0.15], [OX + 0.2, 6.0, OZ - 0.15]] };
  const XA = new THREE.Vector3(0, 1, 0);
  for (const k in PF) { const g = new THREE.Group(); const sch = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16), pfeilMat); sch.position.y = 0.36; sch.scale.y = 0.72;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1, 18), pfeilMat); sp.position.y = 0.86; sp.scale.y = 0.28; g.add(sch, sp); g.userData.modell = true; sch.userData.modell = true; sp.userData.modell = true; g.visible = false; H.add(g); pfeile[k] = { g }; }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
  function pfeilSetze(k, P) { const { g } = pfeile[k], [a, b] = PF[k]; g.visible = zeigFluss && P > 30; if (!g.visible) return;
    _a.set(...a); _b.set(...b); _d.subVectors(_b, _a); const L = _d.length(), r = 0.03 + cl(P / 3000, 0, 1) * 0.13;
    g.position.copy(_a); g.quaternion.setFromUnitVectors(XA, _d.normalize()); g.scale.set(r, L, r); }
  let zeigFluss = false;

  /* ---------------- Wärmebild */
  let waerme = false, pola = null, zeitP = 0; const wbMat = new Map();
  function setWaerme(an) { waerme = an; $('#b-wb').classList.toggle('on', an); $('#b-wb').setAttribute('aria-pressed', an); $('#skala').hidden = !an; document.body.classList.toggle('wb', an);
    WB.forEach(o => { if (an) { if (!o.m.userData.orig) o.m.userData.orig = o.m.material; let m = wbMat.get(o.m); if (!m) { m = new THREE.MeshBasicMaterial({ color: 0x4a97f2 }); wbMat.set(o.m, m); } o.m.material = m; } else if (o.m.userData.orig) o.m.material = o.m.userData.orig; });
    scene.fog.color.setHex(an ? 0x1b1838 : 0xeef3fb); post.uniforms.uInk.value.setHex(an ? 0x1b1838 : 0x3f3c38); pola?.zeige(!an); }
  function waermeFarben() { WB.forEach(o => { const m = wbMat.get(o.m); if (m) farbe(o.T(), m.color); }); }

  /* ---------------- Kamera */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 3; ctl.maxDistance = 44; ctl.maxPolarAngle = 1.46; ctl.minPolarAngle = 0.15;
  ctl.target.set(0.5, 1, 0.5); cam.position.set(4, 6.5, 13); ctl.update();
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, dur, fn, done }); };
  function kameraFlug(pos, ziel, dur = 1.4) { const p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...ziel);
    ctl.enabled = false; tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); ctl.target.lerpVectors(t0, t1, k); cam.lookAt(ctl.target); }, () => { ctl.enabled = true; ctl.update(); }); }

  /* ---------------- Hinweise der Welt (ohne Flou) und Flou nach dem Tun */
  let AW = null; const notiz = t => AW?.notiz(t), getan = id => AW?.getan(id);

  /* ---------------- Teilchenlupe im Seitenblatt (Modell, Bewegung überzeichnet) */
  function lupe(el) { const N = 22, P = []; for (let i = 0; i < N; i++) { const gx = i % 5, gy = Math.floor(i / 5); const hx = -0.62 + gx * 0.31 + (gy % 2) * 0.12, hy = -0.62 + gy * 0.3; const a = Math.random() * 6.3; P.push({ hx, hy, x: hx, y: hy, vx: Math.cos(a), vy: Math.sin(a), ph: Math.random() * 9 }); }
    let t = 0; return { schritt(dt, T, art) { t += dt; const sp = cl((T + 30) / 130, 0.05, 1.1); let o = '<svg viewBox="-110 -110 220 220" class="lupe" aria-hidden="true"><circle r="100" fill="#eef3fb"/>';
      P.forEach((p, i) => { if (art === 'fest') { const a = 0.03 + 0.07 * sp; p.x = p.hx + a * Math.sin(t * (9 + sp * 8) + p.ph); p.y = p.hy + a * Math.cos(t * (11 + sp * 7) + p.ph); }
        else { if (art === 'gas' && i % 3) return; const v = (art === 'gas' ? 0.6 : 0.12) + 0.9 * sp; p.x += p.vx * v * dt; p.y += p.vy * v * dt; const r = Math.hypot(p.x, p.y); if (r > 0.84) { const nx = p.x / r, ny = p.y / r, d = p.vx * nx + p.vy * ny; if (d > 0) { p.vx -= 2 * d * nx; p.vy -= 2 * d * ny; } p.x = nx * 0.84; p.y = ny * 0.84; } }
        o += '<circle cx="' + (p.x * 100).toFixed(1) + '" cy="' + (p.y * 100).toFixed(1) + '" r="' + (art === 'gas' ? 6 : 8) + '" fill="' + (art === 'gas' ? '#9a948c' : '#4a97f2') + '" opacity="0.9"/>'; });
      el.innerHTML = o + '<circle r="100" fill="none" stroke="#5a5650" stroke-width="8"/></svg>'; } }; }

  /* ---------------- Orte (Schilder in der Welt) und ihre Seitenblätter */
  const labels = $('#labels');
  const ORTE = {
    ofen: { name: 'Ofen', anker: () => [OX, 1.05, OZ + 0.36], blick: [[-0.5, 2.4, 2.6], [OX, 0.8, OZ]], art: 'fest', T: () => W.To, b: M.B.metall, was: 'den Ofen' },
    luft: { name: 'Raumluft und Fenster', anker: () => [BW / 2 - 0.15, 1.75, -0.6], blick: [[3.5, 3.2, 6], [0.5, 1.3, -1]], art: 'gas', T: () => W.Ti },
    topf: { name: 'Topf mit Schnee', anker: () => [tp.x, tp.y + 0.3, tp.z], blick: [[0.2, 2.1, 1.0], [OX + 0.6, 0.9, OZ]], art: () => { const z = M.zustand(s.topf); return z === 'eis' ? 'fest' : z === 'weg' ? 'gas' : 'fluessig'; }, T: () => W.Tt, b: M.B.metall, was: 'den Topf' },
    kocher: { name: 'Wasserkocher', anker: () => [1.35, 1.35, -1.55], blick: [[0.6, 2.1, 1.2], [1.1, 1.0, -1.5]], art: 'fluessig', T: () => W.Tk, b: M.B.holz, was: 'den Kocher (Kunststoff)' },
    tasse: { name: 'Tasse und Zuber', anker: () => [2.4, 0.95, 1.0], blick: [[-0.4, 2.8, 4.7], [1.6, 0.7, 0]], art: 'fluessig', T: () => W.Tta, b: 1500, was: 'die Tasse (Porzellan)' },
    gel: { name: 'Geländer und Bank', anker: () => [BW / 2 + 2.7, 1.1, 1.2], blick: [[10.5, 3, 6], [BW / 2 + 1.6, 0.6, 1.2]], art: 'fest', T: () => W.Ta },
    fels: { name: 'Fels und See', anker: () => [-5.6, 1.5, 8.2], blick: [[1.5, 5.2, 17.5], [-7.2, 0.6, 6.8]], art: 'fest', T: () => W.Tf, b: M.B.fels, was: 'den Fels' } };
  /* Fotos aus der echten Welt: Fotokarte, reine Fotopunkte in der Szene, Fotoreihe im Seitenblatt, Album in der Übersicht */
  const fk = fotoKarte({ SP, sichern, emit: () => { pola?.markiere(); fotoAlbum(); if (AW?.offen) fotoReihe(null, AW.offen); } }, $('#foto'));
  /* Polaroids: jedes Foto hängt mit Holzklammer an einer Schnur am Ort, Antippen öffnet genau dieses Foto (gemeinsames Modul mit Baumhaus und Insel).
     Drinnen an Rück- und Seitenwänden (feste Richtung), draußen zwischen zwei Pfosten (zur Kamera gedreht), an der Veranda überm Geländer. */
  const IW = -BT / 2 + 0.3, LW = -BW / 2 + 0.3, RW = BW / 2 - 0.3;
  const PORTE = { ofen: [LW, 2.45, -0.8], holz: [LW, 1.95, 0.6], kamin: [-1.95, 2.35, -1.95], topf: [0.0, 2.1, IW], kocher: [2.62, 2.1, IW], luft: [RW, 2.1, -1.85], tasse: [RW, 2.3, 1.25],
    gel: [BW / 2 + 3.6, 1.6, 1.2], dach: [BW / 2 + 0.35, 2.55, -1.9], fichte: [-8.6, 2.2, -0.8], fels: [-3.0, 2.0, 6.4] };
  /* feste Blickrichtung: an Wänden, am Rohr, unter der Traufe; draußen zwischen Pfosten zur Kamera gedreht */
  const PWAND = { ofen: 1, holz: 1, kamin: 1, topf: 1, kocher: 1, luft: 1, tasse: 1 };
  const PRICHT = { ofen: Math.PI / 2, holz: Math.PI / 2, kamin: Math.PI / 2, topf: 0, kocher: 0, luft: -Math.PI / 2, tasse: -Math.PI / 2, dach: Math.PI / 2 };
  pola = polaroids(THREE, { orte: PORTE, richtung: PRICHT, pfosten: { gel: true, fichte: true, fels: true }, farben: { pfosten: F.holzD }, groesse: 0.36, labels,
    fotos: FOTOS.map(f => ({ ort: f.ort, n: f.n, titel: f.titel, fokus: f.fokus, datei: f.datei.replace('.jpg', '-klein.jpg') })),
    ortName: ort => FORTE.find(o => o.id === ort)?.name || '', oeffne: (ort, n) => fk.oeffne(ort, n - 1), gesehen: (ort, n) => fk.istGesehen(ort, n) });
  scene.add(pola.gruppe);
  /* Maus und Finger: Antippen per Strahl in die Szene (Wände verdecken), Ziehen dreht weiter die Kamera */
  { let d0 = null; canvas.addEventListener('pointerdown', e => { d0 = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    canvas.addEventListener('pointerup', e => { const d = d0; d0 = null; if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 600) return; pola.tippe(e.clientX, e.clientY, cam, canvas, scene); });
    canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; canvas.style.cursor = pola.zeiger(e.clientX, e.clientY, cam, canvas, scene) ? 'pointer' : ''; });
    canvas.addEventListener('pointerleave', () => { pola.zeiger(null); canvas.style.cursor = ''; }); }
  const fotoGes = ort => fotosVon(ort).filter(f => fk.istGesehen(f.ort, f.n)).length;
  function fotoReihe(el, ort) { const L = fotosVon(ort); if (!L.length) return; let d = $('#st .fr');
    if (!d) { if (!el) return; d = document.createElement('div'); d.className = 'fr'; el.appendChild(d); d.onclick = e => { const b = e.target.closest('.fr-b'); if (b) fk.oeffne(ort, +b.dataset.i); }; }
    d.innerHTML = '<span class="wl">Aus der echten Welt · ' + fotoGes(ort) + ' von ' + L.length + ' angesehen</span><div class="fr-l">' + L.map((f, i) => '<button type="button" class="fr-b' + (fk.istGesehen(f.ort, f.n) ? ' ges' : '') + '" data-i="' + i + '"><img src="' + f.datei.replace('.jpg', '-klein.jpg') + '" alt="" loading="lazy" onerror="this.remove()"><span>' + f.titel + '</span></button>').join('') + '</div>'; }
  function fotoAlbum() { const a = $('#album'); if (!a) return; const n = FOTOS.filter(f => fk.istGesehen(f.ort, f.n)).length; $('#fotos-n').textContent = n + ' von ' + FOTOS.length;
    a.innerHTML = FORTE.map(o => { const g = fotoGes(o.id), L = fotosVon(o.id).length; return '<button type="button" data-o="' + o.id + '"' + (g === L ? ' class="alle"' : '') + '><span>' + o.name + '</span><span>' + g + ' von ' + L + '</span></button>'; }).join(''); }
  $('#album').onclick = e => { const b = e.target.closest('button'); if (b) fk.oeffne(b.dataset.o, 0); };

  let blatt = null;
  const gauge = (id, l) => '<div class="gauge"><span>' + l + '</span><b id="' + id + '">–</b></div>';
  const setz = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  const BLATT = {
    ofen(el) { el.innerHTML = '<p class="st-p">Im Holz steckt chemische Energie. Beim Verbrennen wird sie zu innerer Energie des Ofens. Weil der Ofen heißer ist als die Luft, fließt Energie als Wärme in den Raum.</p>'
      + '<div class="gauges">' + gauge('g-to', 'Ofen') + gauge('g-ti', 'Raumluft') + gauge('g-pf', 'Feuer gibt') + gauge('g-po', 'Hütte nach draußen') + '</div>'
      + '<div class="row"><button class="btn" id="o-holz" type="button">Holzscheit nachlegen</button></div><p class="mini" id="o-rest"></p><div class="lupe-w"><div id="lp"></div><p>Teilchen im Gusseisen</p></div>';
      $('#o-holz').onclick = () => { if (s.holz > 2.2 * M.HOLZ_E) { notiz('Der Ofen ist voll. Warte, bis etwas heruntergebrannt ist.'); return; } s.holz += M.HOLZ_E; s.holzN = (s.holzN || 0) + 1; s.holzE = (s.holzE || 0) + M.HOLZ_E; if (!SP.holzTip) { SP.holzTip = 1; sichern(); notiz('Ein Scheit hat etwa 30 MJ. Das Feuer gibt höchstens 6 kW ab, also brennt ein Scheit etwa 80 Minuten.'); } };
      return () => { setz('g-to', grad(W.To)); setz('g-ti', grad(W.Ti)); setz('g-pf', f1(s.fluss.feuer / 1000) + ' kW'); setz('g-po', f1(Math.max(0, s.fluss.wand + s.fluss.fenster) / 1000) + ' kW');
        setz('o-rest', s.holz > 0 ? 'Im Ofen: noch ' + f0(s.holz / 1e6) + ' MJ chemische Energie im Holz.' : 'Der Ofen ist aus.'); }; },
    luft(el) { el.innerHTML = '<p class="st-p">Die Hütte verliert ständig Energie nach draußen, durch Wände, Dach und Fenster. Je größer der Temperaturunterschied, desto mehr.</p>'
      + '<div class="gauges">' + gauge('g-ti', 'Raumluft') + gauge('g-ta', 'Draußen') + gauge('g-pw', 'durch Wand und Dach') + gauge('g-pfe', 'durch das Fenster') + '</div>'
      + '<span class="wl">Fenster</span><div class="toggle st-tabs" id="t-fen"><button type="button" data-v="0">zu</button><button type="button" data-v="1">gekippt</button><button type="button" data-v="2">offen</button></div>'
      + '<span class="wl">Wände und Dach</span><div class="toggle st-tabs" id="t-dae"><button type="button" data-v="0">ohne Dämmung</button><button type="button" data-v="1">mit Dämmung</button></div><p class="mini" id="l-tag"></p><div class="lupe-w"><div id="lp"></div><p>Teilchen der Luft</p></div>';
      const tg = (id, v, fn) => { const g = $(id); const upd = () => g.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === v())); g.onclick = e => { const b = e.target.closest('button'); if (!b) return; fn(+b.dataset.v); upd(); }; upd(); };
      tg('#t-fen', () => s.fenster, v => { s.fenster = v; if (v) { if (!zeigFluss && !waerme) notiz('Schalte rechts oben den Energiefluss oder das Wärmebild ein. Dann siehst du, wohin die Energie geht.'); } });
      tg('#t-dae', () => s.daemm ? 1 : 0, v => { s.daemm = !!v; daemm.visible = dach.userData.daemm.visible = s.daemm; if (v) notiz('Die Dämmung ist eingebaut. Vergleiche, wie viel jetzt durch Wand und Dach fließt.'); });
      return () => { setz('g-ti', grad(W.Ti)); setz('g-ta', grad(W.Ta)); setz('g-pw', f1(Math.max(0, s.fluss.wand) / 1000) + ' kW'); setz('g-pfe', f1(Math.max(0, s.fluss.fenster) / 1000) + ' kW');
        const P = Math.max(0, s.fluss.wand + s.fluss.fenster); setz('l-tag', 'So viel fließt an einem Tag nach draußen: ' + f0(P * 24 / 1000) + ' kWh, wenn es so bleibt.'); }; },
    topf(el) { el.innerHTML = '<p class="st-p">1,5 kg Schnee von draußen. Auf dem Ofen bekommt der Topf ständig Energie. Das Diagramm zeigt nach rechts die aufgenommene Energie, nach oben die Temperatur.</p>'
      + '<div class="gauges">' + gauge('g-tt', 'Temperatur') + gauge('g-tz', 'Im Topf') + '</div><svg id="et" class="st-svg" viewBox="0 0 400 232" role="img" aria-label="Energie-Temperatur-Diagramm"></svg>'
      + '<div class="row"><button class="btn" id="t-auf" type="button"></button><button class="btn soft" id="t-neu" type="button">Neuer Schnee</button></div><div class="lupe-w"><div id="lp"></div><p>Teilchen im Topf</p></div>';
      const knopf = () => { $('#t-auf').textContent = s.topfAuf ? 'Vom Ofen nehmen' : 'Auf den Ofen stellen'; };
      $('#t-auf').onclick = () => { s.topfAuf = !s.topfAuf; knopf(); if (s.topfAuf && s.holz <= 0 && W.To < 60) notiz('Der Ofen ist kalt. Leg erst Holz nach.'); };
      $('#t-neu').onclick = () => { altWasser = false; s.topf = M.wasser(1.5, Math.min(-1, W.schnee - 3), true); s.topfKurve = []; };
      knopf();
      return () => { setz('g-tt', grad(W.Tt)); setz('g-tz', { eis: 'Schnee', schmilzt: 'Schnee schmilzt', wasser: 'Wasser', siedet: 'Wasser siedet', weg: 'leer' }[M.zustand(s.topf)]);
        const sv = $('#et'); if (!sv) return; const K = s.topfKurve.length ? s.topfKurve : SP.kurve || [], voll = K.some(q => q[0] > 1150), Hm = voll ? 1.5 * (M.LS + M.CW * 100 + M.LV) / 1000 + 60 : 1250;
        const X = e => 40 + (e + 40) / Hm * 350, Y = T => 190 - (T + 20) / 130 * 175;
        let o = '<rect x="40" y="10" width="350" height="180" fill="#fff" stroke="#3f3c38" stroke-width="1.5" rx="4"/>';
        [0, 50, 100].forEach(v => { o += '<path d="M40 ' + Y(v) + ' H390" stroke="#ebe4dc"/><text x="34" y="' + (Y(v) + 5) + '" text-anchor="end" style="font:700 13px var(--f);fill:#3f3c38">' + v + '</text>'; });
        const st = voll ? 1000 : 250; for (let v = st; v < Hm - 40; v += st) { o += '<path d="M' + X(v).toFixed(1) + ' 190 v6" stroke="#3f3c38" stroke-width="1.4"/><text x="' + X(v).toFixed(1) + '" y="208" text-anchor="middle" style="font:700 13px var(--f);fill:#3f3c38">' + v + '</text>'; }
        o += '<text x="390" y="226" text-anchor="end" style="font:800 14px var(--f);fill:#3f3c38">aufgenommene Energie in kJ →</text><text x="4" y="12" style="font:800 12px var(--f);fill:#3f3c38">°C</text>';
        if (K.length) o += '<path d="' + K.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join(' ') + '" fill="none" stroke="#d63e3e" stroke-width="3"/>';
        sv.innerHTML = o; }; },
    kocher(el) { el.innerHTML = '<p class="st-p">Ein Liter Wasser im Wasserkocher. Das Energiemessgerät in der Steckdose zählt mit, wie viel elektrische Energie fließt.</p>'
      + '<div class="gauges">' + gauge('g-tk', 'Wasser') + gauge('g-kp', 'Leistung') + gauge('g-kt', 'Zeit') + gauge('g-ke', 'Energie') + '</div>'
      + '<div class="row"><button class="btn" id="k-an" type="button"></button><button class="btn soft" id="k-einh" type="button"></button><button class="btn soft" id="k-neu" type="button">Neu füllen</button></div><div class="lupe-w"><div id="lp"></div><p>Teilchen im Wasser</p></div>';
      let kwh = false; const kn = () => { $('#k-an').textContent = s.kocherAn ? 'Ausschalten' : 'Einschalten'; $('#k-einh').textContent = kwh ? 'Anzeige in kJ' : 'Anzeige in kWh'; };
      $('#k-an').onclick = () => { if (!s.kocherAn && W.Tk >= 99.5) { notiz('Das Wasser kocht schon. Füll neu.'); return; } s.kocherAn = !s.kocherAn; kn(); };
      $('#k-einh').onclick = () => { kwh = !kwh; kn(); };
      $('#k-neu').onclick = () => { s.kocher = M.wasser(1, 12); s.kocherE = 0; s.kocherT = 0; s.kocherAn = false; kn(); };
      kn(); let war = s.kocherAn;
      return () => { if (kwh && !s.kocherAn && s.kocherE > 4.3e5) getan('kocher'); setz('g-tk', grad(W.Tk)); setz('g-kp', s.kocherAn ? '2000 W' : '0 W'); setz('g-kt', Math.floor(s.kocherT / 60) + ':' + String(Math.floor(s.kocherT % 60)).padStart(2, '0') + ' min');
        setz('g-ke', kwh ? M.fmt(s.kocherE / 3.6e6, 3) + ' kWh' : f0(s.kocherE / 1000) + ' kJ'); if (war && !s.kocherAn) { kn(); if (W.Tk >= 99.5) notiz('Es kocht. ' + f0(s.kocherE / 1000) + ' kJ. Wie viele kWh sind das?'); } war = s.kocherAn; }; },
    tasse(el) { el.innerHTML = '<p class="st-p">Eine Tasse Tee und ein Zuber mit 120 Litern Badewasser. Beide stehen im selben Raum.</p>'
      + '<div class="gauges">' + gauge('g-ta1', 'Tasse (0,25 kg)') + gauge('g-z', 'Zuber (120 kg)') + gauge('g-ti', 'Raumluft') + gauge('g-uhr', 'Uhrzeit') + '</div>'
      + '<div class="row"><button class="btn" id="z-neu" type="button">Beide auf 40 °C</button></div><div class="lupe-w"><div id="lp"></div><p>Teilchen im Tee</p></div>';
      $('#z-neu').onclick = () => { s.tasse = M.wasser(0.25, 40); s.zuber = M.wasser(120, 40); T0.tasse = jetzt(); notiz('Beide haben jetzt 40 °C. Stell den Zeitraffer höher und schau nach drei Stunden wieder hin.'); };
      return () => { setz('g-ta1', grad(W.Tta)); setz('g-z', grad(W.Tz)); setz('g-ti', grad(W.Ti)); setz('g-uhr', M.uhr(s.t)); }; },
    gel(el) { el.innerHTML = '<p class="st-p">Geländer aus Metall, Bank aus Holz. Beide stehen seit Tagen draußen in der Kälte.</p>'
      + '<div class="row"><button class="btn" id="f-g" type="button">Geländer anfassen</button><button class="btn" id="f-b" type="button">Bank anfassen</button><button class="btn soft" id="f-m" type="button">Beide messen</button></div>'
      + '<div class="gauges">' + gauge('g-fg', 'Haut am Geländer') + gauge('g-fb', 'Haut an der Bank') + gauge('g-mg', 'Thermometer Geländer') + gauge('g-mb', 'Thermometer Bank') + '</div><div class="lupe-w"><div id="lp"></div><p>Teilchen im Metall</p></div>';
      const st = AW.stufe('fassen') === 1 ? {} : SP.fassen || {}; const sch = () => { SP.fassen = st; sichern(); if (st.g && st.b && st.m) getan('fassen'); };
      $('#f-g').onclick = () => { st.g = 1; sch(); notiz('Autsch, eiskalt! Deine Haut kühlt an der Berührstelle auf ' + f0(M.kontakt(M.B.metall, W.Ta)) + ' °C ab.'); };
      $('#f-b').onclick = () => { st.b = 1; sch(); notiz('Kühl, aber erträglich. Deine Haut hat an der Berührstelle noch ' + f0(M.kontakt(M.B.holz, W.Ta)) + ' °C.'); };
      $('#f-m').onclick = () => { st.m = 1; sch(); notiz('Das Thermometer zeigt bei beiden ' + grad(W.Ta) + '.'); };
      return () => { setz('g-fg', st.g ? f0(M.kontakt(M.B.metall, W.Ta)) + ' °C' : '–'); setz('g-fb', st.b ? f0(M.kontakt(M.B.holz, W.Ta)) + ' °C' : '–'); setz('g-mg', st.m ? grad(W.Ta) : '–'); setz('g-mb', st.m ? grad(W.Ta) : '–'); }; },
    fels(el) { el.innerHTML = '<p class="st-p">Ein dunkler Fels am Ufer und das Wasser im See. Beide bekommen von der Sonne Energie.</p>'
      + '<div class="gauges">' + gauge('g-tf', 'Fels') + gauge('g-ts', 'See') + gauge('g-ta', 'Luft') + gauge('g-ps', 'Sonne auf den Fels') + '</div><div class="tabw" id="f-tab"></div><div class="lupe-w"><div id="lp"></div><p>Teilchen im Fels</p></div>';
      return () => { setz('g-tf', grad(W.Tf)); setz('g-ts', grad(W.Ts)); setz('g-ta', grad(W.Ta)); setz('g-ps', f0(s.fluss.sonne || 0) + ' W'); const zl = (n, a, b) => '<tr><td>' + n + '</td><td>' + (a == null ? '–' : grad(a)) + '</td><td>' + (b == null ? '–' : grad(b)) + '</td><td>' + (a == null ? '–' : f1(b - a) + ' °C') + '</td></tr>', t = '<table><tr><th>bisher</th><th>tiefster Wert</th><th>höchster Wert</th><th>Unterschied</th></tr>' + zl('Fels', tage.f0, tage.f1) + zl('See', tage.s0, tage.s1) + '</table>'; const e = $('#f-tab'); if (e && e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = t; } }; } };
  let lp = null;
  /* Uhrzeit seit dem Start in Sekunden (über Mitternacht hinweg) */
  const jetzt = () => s.tag * 86400 + s.t, T0 = { tasse: null };
  function blattBauen(k, body) { const o = ORTE[k]; blatt = BLATT[k](body);
    if (o.b) { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button class="btn soft" type="button">Anfassen</button>'; body.insertBefore(r, body.querySelector('.lupe-w'));
      r.querySelector('button').onclick = () => { const T = o.T(), Tk = M.kontakt(o.b, T);
        notiz(T > 60 ? 'Lieber nicht! ' + grad(T) + '. Deine Haut würde an der Berührstelle ' + f0(Tk) + ' °C heiß.' : 'Du fasst ' + o.was + ' an: ' + grad(T) + '. Deine Haut an der Berührstelle wird ' + f0(Tk) + ' °C. ' + (Tk < 20 ? 'Fühlt sich kalt an.' : Tk < 37 ? 'Fühlt sich angenehm an.' : 'Fühlt sich heiß an.')); }; }
    /* Teilchen und Fotos sind Nebensachen: eingeklappt */
    const lw = body.querySelector('.lupe-w'); if (lw) { const d = document.createElement('details'); d.className = 'or-mehr'; d.innerHTML = '<summary>Blick auf die Teilchen (Modell)</summary><div></div>'; body.appendChild(d); d.lastChild.appendChild(lw); }
    if (fotosVon(k).length) { const d = document.createElement('details'); d.className = 'or-mehr'; d.innerHTML = '<summary>Fotos aus der echten Welt</summary><div></div>'; body.appendChild(d); fotoReihe(d.lastChild, k); }
    const l = body.querySelector('#lp'); lp = l ? lupe(l) : null; window.SIM?.reglerIn(body); return () => { blatt = null; lp = null; }; }

  /* ---------------- Bedienung */
  const TEMPO = [10, 60, 600, 3600]; let tempo = 1, pause = false;
  const tempoText = () => { $('#b-tempo').textContent = '1 s = ' + ['10 s', '1 min', '10 min', '1 h'][tempo]; };
  $('#b-tempo').onclick = () => { tempo = (tempo + 1) % 4; tempoText(); };
  $('#b-pause').onclick = () => { pause = !pause; $('#b-pause').textContent = pause ? 'Weiter' : 'Pause'; $('#b-pause').classList.toggle('on', pause); };
  $('#b-wb').onclick = () => setWaerme(!waerme);
  $('#b-fl').onclick = () => { zeigFluss = !zeigFluss; $('#b-fl').classList.toggle('on', zeigFluss); $('#b-fl').setAttribute('aria-pressed', zeigFluss); };
  $('#b-neu').onclick = $('#b-neu2').onclick = () => { s = M.neu(); daemm.visible = dach.userData.daemm.visible = false; W = M.werte(s); nacht = null; T0.tasse = null; tage = { t: null, sum: 0 }; if (AW.offen) AW.oeffne(AW.offen); notiz('Neuer Morgen, 7 Uhr. Die Hütte ist ausgekühlt.'); };
  $('#uhr-r').oninput = e => { const h = +e.target.value; s.t = h * 3600; T0.tasse = null; tage = { t: null, sum: 0 }; if (nacht) { nacht = null; notiz('Du hast die Uhr verstellt. Der Nachtauftrag zählt nur, wenn die Nacht wirklich vergeht. Um 22 Uhr geht es von vorn los.'); } };
  window.SIM?.reglerIn($('#ui'));
  tempoText(); daemm.visible = dach.userData.daemm.visible = false;

  /* ---------------- Kontur (wie die Labore) */
  const rtColor = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  const normalMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.2 }, uInk: { value: new THREE.Color(0x3f3c38) }, uN: { value: 0.1 }, uF: { value: 900 }, uFog: { value: new THREE.Vector2(30, 120) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor, tNormal, tDepth; uniform vec2 uRes, uFog; uniform float uW, uN, uF; uniform vec3 uInk; varying vec2 vUv;
      float dep(vec2 uv){ float d = texture2D(tDepth, uv).x; return uN * uF / (uF - d * (uF - uN)); } vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
      void main(){ vec2 px = 1.0 / uRes; vec2 ox = vec2(uW, 0.0) * px, oy = vec2(0.0, uW) * px; float dc = dep(vUv);
        float lap = abs(dep(vUv-ox) + dep(vUv+ox) - 2.0*dc) + abs(dep(vUv-oy) + dep(vUv+oy) - 2.0*dc); float eD = smoothstep(0.035, 0.09, lap / max(dc, 0.5) * 6.0);
        vec3 nc = nrm(vUv); float nd = (1.0-dot(nc, nrm(vUv+ox))) + (1.0-dot(nc, nrm(vUv-ox))) + (1.0-dot(nc, nrm(vUv+oy))) + (1.0-dot(nc, nrm(vUv-oy)));
        float edge = max(eD, smoothstep(0.5, 0.9, nd)) * (1.0 - smoothstep(uFog.x * 0.6, uFog.y * 0.8, dc));
        vec3 col = mix(texture2D(tColor, vUv).rgb, uInk, edge * 0.9); gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` });
  const postScene = new THREE.Scene(), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const pm = new THREE.Mesh(tri, post); pm.frustumCulled = false; postScene.add(pm); const postCam = new THREE.Camera();
  const versteckt = [];
  function render() {
    renderer.setRenderTarget(rtColor); renderer.render(scene, cam);
    versteckt.length = 0; scene.traverse(o => { if (o.userData.modell && o.visible) { versteckt.push(o); o.visible = false; } });
    const bg = scene.background, fg = scene.fog; scene.overrideMaterial = normalMat; scene.background = null; scene.fog = null; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = null; scene.background = bg; scene.fog = fg; versteckt.forEach(o => o.visible = true);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
  function groesse() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); if (AW) AW.bild(); else { cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const pr = renderer.getPixelRatio(); rtColor.setSize(w * pr, h * pr); rtNormal.setSize(w * pr, h * pr); post.uniforms.uRes.value.set(w * pr, h * pr); }
  addEventListener('resize', groesse); groesse();

  /* ---------------- Ablauf */
  const _p = new THREE.Vector3(); let nacht = null, zeitT = 0, wasTopf = '', startTag = s.tag;
  let holzWarn = 0, altWasser = false, holzV = 0, tage = { t: null, sum: 0 }; const sonnenRichtung = new THREE.Vector3(), warm = new THREE.Color(0xff9a52), hellS = new THREE.Color(0xfff3dc), mondS = new THREE.Color(0xa9bcff); let lampenAn = 1;
  /* Energie-Temperatur-Kurve: nach jedem Rechenschritt, damit die flache Stufe bei jedem Tempo stimmt */
  function kurve() { if (!s.topfAuf || M.zustand(s.topf) === 'weg') return; const e = (s.topf.H - s.topf.H0) / 1000, K = s.topfKurve; if (!K.length || e - K[K.length - 1][0] > 8) K.push([e, M.werte(s).Tt]); }
  const stufeGesehen = () => s.topfKurve.filter(q => Math.abs(q[1]) < 0.5).length >= 3;
  function schritt(dt) {
    /* Physik im Zeitraffer, in kleinen Schritten */
    if (!pause && AW?.bereit) { let rest = dt * TEMPO[tempo]; while (rest > 0) { const h = Math.min(2, rest); M.schritt(s, h); rest -= h; kurve(); } }
    W = M.werte(s);
    kurve(); const z = M.zustand(s.topf);
    if (z !== wasTopf) { if (s.topfAuf && z === 'schmilzt') notiz('Der Schnee schmilzt. Achte auf das Thermometer und das Diagramm.'); wasTopf = z; }
    if (s.topfAuf && z === 'siedet' && AW.stufe('schnee') === 1) { if (stufeGesehen()) { SP.kurve = s.topfKurve.filter((q, i, K) => i % Math.ceil(K.length / 80) === 0).map(q => [Math.round(q[0]), Math.round(q[1] * 10) / 10]); getan('schnee'); } else if (!altWasser) { altWasser = true; notiz('Der Schnee war schon geschmolzen, bevor der Topf auf dem Ofen stand. Nimm neuen Schnee und beobachte das Schmelzen.'); } }
    if (W.Ti >= 20 && (s.holzN || 0) > holzV) getan('heizen');
    /* Warm durch die Nacht: von 22 Uhr bis 6 Uhr über 18 °C */
    if (!nacht && W.h >= 22 && W.h < 23 && AW.stufe('nacht') === 1) { nacht = { ok: W.Ti >= 18, h0: s.holz, e0: s.holzE || 0, d: !!s.daemm }; notiz(nacht.ok ? '22 Uhr, ' + grad(W.Ti) + ' drinnen. Jetzt bis 6 Uhr über 18 °C bleiben. Das Holz im Ofen wird mitgezählt.' : '22 Uhr, aber drinnen nur ' + grad(W.Ti) + '. Für den Nachtauftrag braucht es um 22 Uhr schon 18 °C.'); }
    if (nacht && nacht.ok && W.Ti < 17.95 && !(W.h >= 6 && W.h < 22)) { nacht.ok = false; notiz('Unter 18 °C gefallen. Ist das Fenster zu? Hilft die Dämmung? Lag genug Holz im Ofen? Um 22 Uhr geht es von vorn los.'); }
    if (nacht && W.h >= 6 && W.h < 7) { const E = nacht.h0 + (s.holzE || 0) - nacht.e0 - s.holz; if (nacht.ok) { notiz('Geschafft. Verbrannt: ' + f0(E / 1e6) + ' MJ, das sind ' + f1(E / M.HOLZ_E) + ' Scheite' + (nacht.d && s.daemm ? ' mit Dämmung.' : ' ohne Dämmung.')); getan('nacht'); } nacht = null; }
    if (s.fenster === 2 && zeigFluss && W.Ti > W.Ta + 5) getan('lueften');
    if (AW.stufe('tasse') === 1) { if (T0.tasse == null) { s.tasse = M.wasser(0.25, 40); s.zuber = M.wasser(120, 40); T0.tasse = jetzt(); } else if (jetzt() - T0.tasse >= 3 * 3600 && AW.offen === 'tasse') getan('tasse'); }
    /* Ein Tag am Fels: Die Zeit zählt nur, solange man dort ist; tiefste und höchste Werte stehen im Blatt */
    if (AW.offen === 'fels') { const jz = jetzt(); if (tage.t != null && jz > tage.t) tage.sum += jz - tage.t; tage.t = jz; tage.f0 = Math.min(tage.f0 ?? 99, W.Tf); tage.f1 = Math.max(tage.f1 ?? -99, W.Tf); tage.s0 = Math.min(tage.s0 ?? 99, W.Ts); tage.s1 = Math.max(tage.s1 ?? -99, W.Ts);
      if (tage.sum >= 86400 && tage.f1 - tage.f0 > 8) getan('fels'); } else tage.t = null;
    /* Sonne, Himmel, Licht: Morgenrot, Tag, Abendglühen, Sternennacht mit Mond */
    const h = W.h, az = Math.PI * (h - 12) / 9, el = W.son, tief = cl(Math.sin(Math.PI * (h - 7.0) / 10), -0.25, 1); sonnenRichtung.set(-Math.sin(az) * 40, 1.5 + tief * 24, 14 * Math.cos(az) - 12);
    LA.tag(h, sonnenRichtung, tief + 0.06, waerme); const n = LA.nacht, dampfT = cl((W.Ts - W.Ta - 4) / 8, 0, 1);
    if (n > 0.6) { sun.position.set(22, 34, -16); sun.color.copy(mondS); sun.intensity = 0.75 * (n - 0.6) / 0.4; } else { sun.position.copy(sonnenRichtung).setY(Math.max(5, sonnenRichtung.y)); sun.color.copy(warm).lerp(hellS, cl(tief * 1.9, 0, 1)); sun.intensity = 1.95 * cl(tief * 5 + 0.35, 0, 1) * (1 - n / 0.6); }
    sun.target.position.set(0, 0, 2); hemi.color.copy(LA.umgebung); hemi.intensity = LA.staerke; if (!waerme) { scene.fog.color.copy(LA.horizont); HIMMEL.copy(LA.horizont); } else HIMMEL.setHex(0x1b1838);
    lampenAn = lerp(lampenAn, cl(Math.max(n, 1 - tief * 2.2), 0, 1), 0.05); lampe.intensity = 5 * lampenAn; lampe2.intensity = 5 * lampenAn; for (const l of [lat1, lat2]) { l.userData.schein.material.opacity = 0.9 * lampenAn; l.userData.schein.visible = !waerme; l.userData.glas.color.setHex(lampenAn > 0.15 ? 0xffd58a : 0xe9e2d2); }
    LA.bild(dt, dampfT, s.holz > 0 ? 1 : cl((W.To - 60) / 200, 0, 0.35), [OX + 0.2, 4.45, OZ - 0.15], waerme);
    /* Ofen, Feuer, Glut */
    const brennt = s.holz > 0; feuer.visible = brennt; tuer.visible = !brennt; if (brennt) feuerM.color.setHex(Math.random() < 0.5 ? 0xffd457 : 0xf6bd3b);
    glut.intensity = brennt ? 3.4 + Math.random() * 0.5 : cl((W.To - 30) / 200, 0, 1) * 1.5;
    /* Topf zieht um, Inhalt nach Zustand */
    const [px, py, pz] = topfPos(); tp.x = lerp(tp.x, px, 0.12); tp.y = lerp(tp.y, py, 0.12); tp.z = lerp(tp.z, pz, 0.12); topf.position.set(tp.x, tp.y, tp.z);
    const fest = M.anteilFest(s.topf), weg = M.anteilDampf(s.topf); topfInhalt.scale.y = Math.max(0.02, (0.45 + 0.55 * fest) * (1 - weg)); if (!waerme) topfInhalt.material = mat(fest > 0.5 ? F.schnee : F.wasser);
    /* Fenster */
    const zo = s.fenster === 2 ? 1 : 0, zk = s.fenster === 1 ? 1 : 0; fWinkel.o = lerp(fWinkel.o, zo, 0.1); fWinkel.k = lerp(fWinkel.k, zk, 0.1);
    fFl.rotation.set(0, 0, 0); fFl.position.set(0, 0, 0); fGelenk.rotation.set(0, -fWinkel.o * 1.4, fWinkel.k * 0.2);
    kLed.material = mat(s.kocherAn ? C.orange : 0xcfc6bb); tSaeule.scale.y = cl((W.Ti + 20) / 50, 0.05, 1.4);
    /* Dampf: über dem siedenden Topf, dem kochenden Kocher und dem heißen Tee */
    zeitT += dt; const quellen = [[tp.x, tp.y + 0.3, tp.z, W.Tt > 95 && s.topfAuf], [1.35, 1.33, -1.55, W.Tk > 95], [0.4, 1.1, -1.3, W.Tta > 50]];
    dampf.forEach((d, i) => { const q = quellen[i % 3]; d.m.visible = q[3] && !waerme; if (!d.m.visible) return; const p = (zeitT * 0.5 + d.p) % 1; d.m.position.set(q[0] + Math.sin(i + p * 5) * 0.06, q[1] + p * 0.6, q[2]); d.m.scale.setScalar(0.6 + p * 1.6); d.m.material.opacity = 0.6 * (1 - p); });
    /* Energiefluss */
    pfeilSetze('wand', Math.max(0, s.fluss.wand) * 0.6); pfeilSetze('dach', Math.max(0, s.fluss.wand) * 0.4); pfeilSetze('fenster', Math.max(0, s.fluss.fenster)); pfeilSetze('ofen', Math.max(0, s.fluss.ofen)); pfeilSetze('kamin', s.fluss.kamin || 0);
    if (waerme) waermeFarben();
    /* Anzeigen */
    $('#uhr').textContent = M.uhr(s.t); setz('uhr-w', Math.floor(W.h) + ' Uhr'); $('#tl').textContent = grad(W.Ta); $('#ti').textContent = grad(W.Ti);
    const ur = $('#uhr-r'); if (ur && document.activeElement !== ur) { const v = String(Math.floor(W.h)); if (ur.value !== v) { ur.value = v; } }
    blatt?.(); const of = AW.offen; if (lp && of) lp.schritt(dt, ORTE[of].T(), typeof ORTE[of].art === 'function' ? ORTE[of].art() : ORTE[of].art);
    /* Schilder */
    { const r2 = canvas.getBoundingClientRect(); pola.update(zeitP += dt, dt, cam, r2.width, r2.height, { ruhig: RM, weit: 22, wipp: ort => ort in PWAND ? 0.012 : 0.035 }); }
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt; const e = Math.min(1, t.t / t.dur); t.fn(e); if (e >= 1) { tweens.splice(i, 1); t.done?.(); } }
    if (ctl.enabled) ctl.update();
    AW.frame();
  }
  const clock = new THREE.Clock();
  function frame() { const dt = Math.min(clock.getDelta(), 0.05); schritt(dt); render(); requestAnimationFrame(frame); }
  /* ---------------- Führung: Abschnitte, Aufträge, nächster Schritt (stadt/auftrag.js) */
  /* Nach der Vermutung beginnt der Versuch frisch, damit niemand einen fertigen Zustand vorfindet */
  const FRISCH = { heizen: () => { holzV = s.holzN || 0; }, lueften: () => { s.fenster = 0; zeigFluss = false; $('#b-fl').classList.remove('on'); $('#b-fl').setAttribute('aria-pressed', false); },
    schnee: () => { s.topf = M.wasser(1.5, -5, true); s.topfKurve = []; s.topfAuf = false; altWasser = false; tempo = 1; tempoText(); }, kocher: () => { s.kocher = M.wasser(1, 12); s.kocherE = 0; s.kocherT = 0; s.kocherAn = false; }, fels: () => { tage = { t: null, sum: 0 }; } };
  AW = auftragswelt(THREE, { nachVermutung: id => { FRISCH[id]?.(); return !!FRISCH[id]; }, vonVorn: () => { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); }, titel: 'Die Hütte am Bergsee', untertitel: 'Ein Wintermorgen in den Bergen. Die Hütte ist über Nacht ausgekühlt. Du machst sie warm und findest heraus, wohin die Energie fließt.', lernweg: '../wa9.html', SP, sichern, abschnitte: ABSCHNITTE, auftraege: AUFTRAEGE, orte: ORTE, blatt: blattBauen,
    cam, ctl, canvas, labels, tween, flug: kameraFlug, totale: [[4.6, 3.3, 15.6], [-0.2, 2.5, 0]], breite: 1.35, grenze: [[-16, 0, -6], [12, 4, 13]], werkzeug: $('#werkzeug'), startVon: { winkel: -1.15, nah: 1.25, tief: 0.7 },
    begruessung: 'Willkommen in der Hütte! Oben steht immer dein nächster Schritt. Erst vermutest du, dann probierst du es aus.', fertig: 'Alle acht Aufträge sind geschafft. Du hast vermutet, gemessen und erklärt, wohin die Energie fließt. Was möchtest du jetzt noch ausprobieren?',
    los: () => { if (!SP.polaTip) setTimeout(() => { if (SP.polaTip || AW.offen || !$('#notiz').hidden) return; SP.polaTip = 1; sichern(); notiz('Die Sofortbilder an den Schnüren zeigen Fotos aus der echten Welt. Tipp eins an.'); }, 20000); } });
  fotoAlbum(); groesse(); AW.start();
  window.__huette = { s: () => s, AW, setWaerme, tempo: i => { tempo = i; tempoText(); }, jetzt, M, fk, pola, cam, ctl, scene };
  requestAnimationFrame(frame);
}
