/* Die Sperrzone (Sek I, Klasse 10, Kernphysik): offene Umgebung rund um ein verunglücktes Kernkraftwerk.
   Totale (Blick von oben) und Gehen (Augenhöhe). Messstellen sind blaue Ringe, sie öffnen kleine Labore im Seitenblatt (stationen.js).
   Rendering wie die Labore des Lernpfads: Toon-Shading mit Kontur, Modellgrößen (Wolke, Belastungskarte) flach ohne Kontur.
   Physik der Umgebung: modell.js. 1 Einheit = 1 m, Norden ist −z. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { C, rbox, rcyl, kugel, stab, mat, toon, canvasTex } from '../stadt/lab-core.js';
import * as M from './modell.js';
import { baueStationen } from './stationen.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = e => 1 - Math.pow(1 - cl(e, 0, 1), 3);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const KEY = 'sek1-zone-v1';
const SPEICHER = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(SPEICHER)); } catch (e) {} };

/* ------------------------------------------------------------------ Farben der Umgebung (gedämpft, passend zur Palette) */
const F = { gras: 0xc6dba8, gras2: 0xb5d097, wald: 0x9dbb84, nadel: 0xb89a74, asphalt: 0xd8d1c7, beton: 0xe9e3da, erde: 0xcfbc9c, rost: 0xb0683c,
  kiefer: 0x4f8f5f, birke: 0x8fc27c, stamm: 0x8a6a4a, weissStamm: 0xf1ebe3, creme: 0xf8f4ef, grau: 0xc9c3ba, dunkel: 0x5a5650, wasser: 0x9cc3e6 };

/* ------------------------------------------------------------------ Gelände */
const H = 150;
const PLAETZE = [{ x: 10, z: -68, r: 50 }, { x: 63, z: 28, r: 44 }, { x: 0, z: 104, r: 22 }, { x: 32, z: 14, r: 18 }, { x: 40, z: -42, r: 9 }, { x: -55, z: -7, r: 11 }];
const flussX = z => 120 + 7 * Math.sin(z / 34);
function hRoh(x, z) { return 0.9 * Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027) + 0.7 * Math.sin((x + z) * 0.018)
  + 3.2 * Math.exp(-((x + 108) ** 2 + (z - 42) ** 2) / 2600) + 2.2 * Math.exp(-((x - 40) ** 2 + (z + 128) ** 2) / 3000) + 1.4 * Math.exp(-((x + 70) ** 2 + (z + 115) ** 2) / 2000); }
function hoehe(x, z) {
  let k = 0; for (const a of PLAETZE) k = Math.max(k, 1 - sm(a.r * 0.72, a.r, Math.hypot(x - a.x, z - a.z)));
  let h = hRoh(x, z) * (1 - k);
  h -= 2.4 * Math.exp(-((x - flussX(z)) ** 2) / 50);
  const rnd = sm(152, 168, Math.max(Math.abs(x), Math.abs(z)));   /* zum Rand hin flach auslaufen */
  return h * (1 - rnd) - 0.2 * rnd;
}
/* Straßen: Polylinien mit Breite */
const STRASSEN = [
  { b: 7, p: [[0, 152], [0, 100], [0, 40], [10, -34], [10, -44]] },
  { b: 6, p: [[0, 40], [40, 30], [100, 30], [118, 30], [152, 26]] },
  { b: 5, p: [[45, -2], [45, 62]] }, { b: 5, p: [[84, -2], [84, 62]] }, { b: 5, p: [[45, 60], [84, 60]] }, { b: 5, p: [[45, 0], [84, 0]] },
  { b: 3.5, p: [[0, 40], [-22, 30], [-40, 14], [-52, 0]] },
  { b: 3, p: [[10, -36], [24, -38], [38, -40]] },
  { b: 4, p: [[4, 22], [20, 16]] }];
function segAbst(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; const t = cl(((x - a[0]) * dx + (z - a[1]) * dz) / L, 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); }
function strasse(x, z) { let m = 1e9; for (const s of STRASSEN) for (let i = 0; i < s.p.length - 1; i++) m = Math.min(m, segAbst(x, z, s.p[i], s.p[i + 1]) - s.b / 2); return m; }
const waldRand = z => -26 + 7 * Math.sin(z / 17) + 4 * Math.sin(z / 7.3);
const imWald = (x, z) => x < waldRand(z) && z > -170 && z < 170 && !(Math.hypot(x - 10, z + 68) < 54) && !(Math.abs(z - 96) < 3);
const ROTWALD = { x: -25, z: -37, r: 22 };
const imRotwald = (x, z) => Math.hypot(x - ROTWALD.x, z - ROTWALD.z) < ROTWALD.r;
const LICHTUNG = { x: -55, z: -7, r: 9 };
/* Messstellen und ihre Standpunkte bleiben frei von Bäumen */
const FREI = [[10, -30], [10, -34], [40, -34], [40, -28], [-50, -4], [-47, 2], [30, 15], [32, 16], [70, 38], [66, 46], [-12, -30], [-10, -28], [-10, 110], [-12, 114], [18, 103], [18, 100], [0, 112]];
const beton = (x, z) => (x > -28 && x < 48 && z > -102 && z < -36) || (x > 18 && x < 46 && z > 4 && z < 24) || (Math.abs(x) < 16 && z > 96 && z < 114)
  || (x > 66 && x < 82 && z > 28 && z < 46);

/* ------------------------------------------------------------------ Start */
export default function start() {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!window.__probe });
  const PR = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(PR);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const HIMMEL = canvasTex(4, 256, (g, W, Hh) => { const r = g.createLinearGradient(0, 0, 0, Hh); r.addColorStop(0, '#d6e3f3'); r.addColorStop(0.6, '#eef3fb'); r.addColorStop(1, '#f6f1ea'); g.fillStyle = r; g.fillRect(0, 0, W, Hh); });
  scene.background = HIMMEL; scene.fog = new THREE.Fog(0xeef3fb, 140, 420);
  const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 900);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e0d2, 1.8), sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-60, 120, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.intensity = 0.42;
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 420 }); scene.add(hemi, sun, sun.target);

  /* ---------------- Boden */
  const SEG = 150, geo = new THREE.PlaneGeometry(2 * H + 40, 2 * H + 40, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, hoehe(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals(); const farben = new Float32Array(pos.count * 3); geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
  const boden = new THREE.Mesh(geo, toon({ vertexColors: true })); boden.receiveShadow = true; scene.add(boden);
  const rand = new THREE.Mesh(new THREE.RingGeometry(H + 18, 900, 64, 1), toon({ color: F.gras })); rand.rotation.x = -Math.PI / 2; rand.position.y = -0.2; rand.receiveShadow = true; scene.add(rand);
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(34, 2 * H + 40), toon({ color: F.wasser })); wasser.rotation.x = -Math.PI / 2; wasser.position.set(120, -1.05, 0); scene.add(wasser);
  const tmpC = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();
  function bodenFarben(t) {
    const jahre = t / 365, wild = sm(1, 60, jahre);       /* Wildwuchs: Straßen und Plätze wachsen langsam zu */
    const rotK = jahre < 1 ? 1 : jahre < 10 ? 0.6 : 0.15;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), n = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * Math.cos(z * 0.17);
      tmpC.setHex(F.gras).lerp(cA.setHex(F.gras2), n);
      if (imWald(x, z)) tmpC.setHex(F.wald).lerp(cA.setHex(F.nadel), 0.25 * n);
      if (imRotwald(x, z)) tmpC.lerp(cA.setHex(F.rost), rotK * 0.55 * (1 - sm(ROTWALD.r - 5, ROTWALD.r, Math.hypot(x - ROTWALD.x, z - ROTWALD.z))));
      if (Math.hypot(x - LICHTUNG.x, z - LICHTUNG.z) < LICHTUNG.r) tmpC.setHex(F.gras2).lerp(cA.setHex(F.nadel), 0.3);
      if (beton(x, z)) tmpC.setHex(F.beton).lerp(cA.setHex(F.gras2), wild * 0.45 * n);
      const st = strasse(x, z); if (st < 0.6) tmpC.copy(cB.setHex(F.asphalt).lerp(cA.setHex(F.gras2), wild * 0.35 * (0.4 + n)));
      if (pos.getY(i) < -1.0) tmpC.setHex(F.erde);
      farben[i * 3] = tmpC.r; farben[i * 3 + 1] = tmpC.g; farben[i * 3 + 2] = tmpC.b;
    }
    geo.attributes.color.needsUpdate = true;
  }

  /* ---------------- Belastungskarte (Modell: flach, ohne Kontur) */
  const ovGeo = geo.clone(); ovGeo.deleteAttribute('color'); const ovF = new Float32Array(pos.count * 4); ovGeo.setAttribute('color', new THREE.BufferAttribute(ovF, 4));
  const ov = new THREE.Mesh(ovGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }));
  ov.userData.modell = true; ov.visible = false; ov.renderOrder = 2; scene.add(ov);
  const LILA = new THREE.Color(C.lila), LILAHELL = new THREE.Color(0xd5c8f7);
  function karte(t) {
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i);
      const v = cl(Math.log10(M.dosis(x, z, t) / M.D0) / 3, 0, 1); tmpC.copy(LILAHELL).lerp(LILA, v);
      ovF[i * 4] = tmpC.r; ovF[i * 4 + 1] = tmpC.g; ovF[i * 4 + 2] = tmpC.b; ovF[i * 4 + 3] = v < 0.04 ? 0 : 0.12 + 0.6 * v; }
    ovGeo.attributes.color.needsUpdate = true;
  }

  /* ---------------- Bausteine */
  const welt = new THREE.Group(); scene.add(welt);
  const auf = (o, x, z, dy = 0) => { o.position.set(x, hoehe(x, z) + dy, z); welt.add(o); return o; };
  const COLL = [];   /* Kreise, durch die man nicht gehen kann */
  const block = (w, h, d, farbe, r = 0.15) => { const m = rbox(w, h, d, farbe, r); m.position.y = h / 2; return m; };
  function fassade(w, h, stock, kaputt, seed) {
    const r = rng(seed); return canvasTex(256, Math.max(64, Math.round(256 * h / w)), (g, W, Hh) => {
      g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, W, Hh); const sp = Math.max(2, Math.round(w / 3.2)), fw = W / sp, fh = Hh / stock;
      for (let s = 0; s < stock; s++) for (let i = 0; i < sp; i++) { const k = r() < kaputt; g.fillStyle = k ? '#3f3c38' : '#cfd9e3'; g.fillRect(i * fw + fw * 0.22, s * fh + fh * 0.25, fw * 0.56, fh * 0.48);
        if (k && r() < 0.5) { g.strokeStyle = '#cfd9e3'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * fw + fw * 0.22, s * fh + fh * 0.25); g.lineTo(i * fw + fw * 0.6, s * fh + fh * 0.6); g.stroke(); } }
      g.fillStyle = 'rgba(63,60,56,.06)'; for (let i = 0; i < 30; i++) g.fillRect(r() * W, r() * Hh, 2 + r() * 10, 30 + r() * 80); });
  }
  const efeu = [];     /* Ranken an den Häusern, wachsen mit der Zeit */
  function plattenbau(x, z, w, d, stock, rot, seed) {
    const g = new THREE.Group(), h = stock * 2.9; const k = rbox(w, h, d, F.creme, 0.12); k.position.y = h / 2; g.add(k);
    const tx = fassade(w, h, stock, 0.35, seed), td = fassade(d, h, stock, 0.35, seed + 7);
    for (const [px, pz, ry, ww, t] of [[0, d / 2 + 0.02, 0, w, tx], [0, -d / 2 - 0.02, Math.PI, w, tx], [w / 2 + 0.02, 0, Math.PI / 2, d, td], [-w / 2 - 0.02, 0, -Math.PI / 2, d, td]]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(ww - 0.3, h - 0.4), toon({ map: t })); f.position.set(px, h / 2, pz); f.rotation.y = ry; f.receiveShadow = true; g.add(f); }
    const dach = rbox(w + 0.4, 0.5, d + 0.4, F.dunkel, 0.1); dach.position.y = h + 0.2; g.add(dach);
    for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1), toon({ color: 0x6fa35a })); e.position.set((i - 1) * w * 0.3, 0.5, d / 2 + 0.06); e.userData.eh = h * (0.35 + 0.25 * ((seed + i) % 3)); g.add(e); efeu.push(e); }
    g.rotation.y = rot; auf(g, x, z); COLL.push({ x, z, r: Math.max(w, d) / 2 + 1 }); return g;
  }
  function haus(x, z, w, d, h, rot, dachF) {
    const g = new THREE.Group(); const k = rbox(w, h, d, F.creme, 0.1); k.position.y = h / 2; g.add(k);
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.3, 0); sh.lineTo(0, w * 0.45); sh.lineTo(w / 2 + 0.3, 0); sh.closePath();
    const dg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.6, bevelEnabled: false }); dg.translate(0, 0, -(d + 0.6) / 2);
    const dm = new THREE.Mesh(dg, mat(dachF)); dm.position.y = h; dm.castShadow = dm.receiveShadow = true; g.add(dm);
    const tx = fassade(w, h, Math.max(1, Math.round(h / 2.8)), 0.5, Math.round(x * 13 + z));
    for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, h - 0.3), toon({ map: tx })); f.position.set(0, h / 2, s * (d / 2 + 0.02)); if (s < 0) f.rotation.y = Math.PI; g.add(f); }
    const e = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), toon({ color: 0x6fa35a })); e.position.set(w * 0.25, 0.5, d / 2 + 0.06); e.userData.eh = h * 0.9; g.add(e); efeu.push(e);
    g.rotation.y = rot; auf(g, x, z); COLL.push({ x, z, r: Math.max(w, d) / 2 + 0.8 }); return g;
  }
  function schild(text, farbe = '#f6bd3b') {
    const g = new THREE.Group(); const p = rcyl(0.06, 2.2, F.dunkel, 0.02); g.add(p);
    const t = canvasTex(256, 200, (c, W, Hh) => { c.fillStyle = farbe; c.beginPath(); c.roundRect(4, 4, W - 8, Hh - 8, 18); c.fill(); c.lineWidth = 6; c.strokeStyle = '#3f3c38'; c.stroke();
      const cx = W / 2, cy = 70; c.fillStyle = '#3f3c38'; c.beginPath(); c.arc(cx, cy, 9, 0, 7); c.fill();
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 3; c.beginPath(); c.moveTo(cx + 14 * Math.cos(a - 0.52), cy + 14 * Math.sin(a - 0.52)); c.arc(cx, cy, 46, a - 0.52, a + 0.52); c.arc(cx, cy, 14, a + 0.52, a - 0.52, true); c.fill(); }
      c.font = '800 25px Figtree, sans-serif'; c.textAlign = 'center'; text.split('\n').forEach((l, i) => c.fillText(l, cx, 148 + i * 28)); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.94), toon({ map: t })); s.position.y = 2.0; g.add(s);
    const s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -0.01; g.add(s2); return g;
  }
  function zaun(pts, pfosten = 4) {
    const g = new THREE.Group();
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / pfosten));
      for (let k = 0; k <= n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); const p = rcyl(0.08, 2.2, F.dunkel, 0.02); p.position.set(x, hoehe(x, z), z); g.add(p); }
      for (const y of [0.8, 1.5, 2.1]) { const a = [ax, hoehe(ax, az) + y, az], b = [bx, hoehe(bx, bz) + y, bz]; g.add(stab(a, b, 0.025, 0x77716a)); } }
    welt.add(g); return g;
  }

  /* ---------------- Kraftwerk */
  const kw = new THREE.Group(); welt.add(kw);
  zaun([[-28, -36], [4, -36]]); zaun([[16, -36], [48, -36], [48, -104], [-28, -104], [-28, -36]], 5);
  const R = M.REAKTOR, ruineOffen = new THREE.Group(), sarkophag = new THREE.Group(), huelle = new THREE.Group();
  { const b = block(26, 15, 22, 0xd8d0c4); ruineOffen.add(b);
    const r = rng(4);
    for (let i = 0; i < 18; i++) { const w = 2 + r() * 4, h = 2 + r() * 7, rand = r() < 0.5; const x = rand ? (r() < 0.5 ? -11 : 11) : -11 + r() * 22, z = rand ? -9 + r() * 18 : (r() < 0.5 ? -9.5 : 9.5);
      const t = rbox(w, h, 2.2, i % 3 ? 0xd8d0c4 : 0xb8ad9f, 0.1); t.position.set(x, 15 + h / 2 - 1, z); t.rotation.z = (r() - 0.5) * 0.4; ruineOffen.add(t); }
    const loch = rbox(18, 0.4, 14, 0x3f3c38, 0.1); loch.position.y = 15.1; ruineOffen.add(loch);
    for (let i = 0; i < 26; i++) { const t = rbox(1 + r() * 2.6, 0.6 + r() * 1.6, 1 + r() * 2.6, r() < 0.5 ? 0xb8ad9f : 0x8f877c, 0.15); t.position.set(-18 + r() * 36, 0.5, (r() < 0.5 ? -1 : 1) * (12 + r() * 6)); t.rotation.y = r() * 3; ruineOffen.add(t); }
    const k = block(32, 26, 28, 0xa9a39a, 0.2); sarkophag.add(k);
    for (let i = 0; i < 5; i++) { const s = block(3.2, 24 - i * 4.2, 28, 0x9b958c, 0.15); s.position.x = -17.5 - i * 3.1; s.position.y = (24 - i * 4.2) / 2; sarkophag.add(s); }
    const kaminRest = rcyl(1.6, 6, 0x9b958c, 0.1); kaminRest.position.set(8, 26, 6); sarkophag.add(kaminRest);
    sarkophag.add((() => { const m = block(32, 26, 28, 0xa9a39a, 0.2); m.scale.set(0.96, 0.98, 0.96); return m; })());
    const bogen = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 46, 48, 1, true, 0, Math.PI), toon({ color: 0xcfd3d9, side: THREE.DoubleSide }));
    bogen.rotation.z = Math.PI / 2; bogen.rotation.y = Math.PI / 2; bogen.castShadow = bogen.receiveShadow = true; huelle.add(bogen);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(24, 48, 0, Math.PI), toon({ color: 0xe6e8ec, side: THREE.DoubleSide })); w.position.z = s * 23; w.castShadow = true; huelle.add(w); }
    for (let i = -3; i <= 3; i++) { const rp = new THREE.Mesh(new THREE.TorusGeometry(24.15, 0.25, 6, 48, Math.PI), mat(0xb8bcc4)); rp.position.z = i * 7.4; huelle.add(rp); }
    const sockel = block(50, 1.2, 50, F.grau, 0.2); huelle.add(sockel); }
  for (const o of [ruineOffen, sarkophag, huelle]) { o.position.set(R.x, hoehe(R.x, R.z), R.z); kw.add(o); }
  COLL.push({ x: R.x, z: R.z, r: 24 });
  { const halle = block(14, 13, 46, 0xe9e3da); halle.add((() => { const d = rbox(14.6, 0.6, 46.6, F.dunkel, 0.1); d.position.y = 6.6; return d; })()); auf(halle, 36, -72); COLL.push({ x: 36, z: -60, r: 8 }, { x: 36, z: -84, r: 8 }, { x: 36, z: -72, r: 8 });
    const nb = block(16, 9, 10, 0xe9e3da); auf(nb, -10, -50); COLL.push({ x: -10, z: -50, r: 8 });
    const kamin = new THREE.Group(); for (let i = 0; i < 10; i++) { const s = rcyl(2.2 - i * 0.08, 5.6, i % 2 ? C.rot : C.weiss, 0.05); s.position.y = i * 5.6; kamin.add(s); } auf(kamin, 6, -96); COLL.push({ x: 6, z: -96, r: 3 });
    for (const [x, z] of [[62, -124], [92, -116]]) { const pr = []; for (let i = 0; i <= 12; i++) { const y = i / 12 * 38, r = 15 - 6.5 * Math.sin(Math.PI * Math.pow(i / 12, 0.8)) ; pr.push(new THREE.Vector2(r, y)); }
      const kt = new THREE.Mesh(new THREE.LatheGeometry(pr, 40), toon({ color: 0xe9e3da, side: THREE.DoubleSide })); kt.castShadow = kt.receiveShadow = true; auf(kt, x, z); COLL.push({ x, z, r: 15 }); }
    const kran = new THREE.Group(); const turm = block(1.4, 40, 1.4, C.gelb, 0.1); kran.add(turm); const ausl = rbox(30, 1.2, 1.2, C.gelb, 0.1); ausl.position.set(8, 40, 0); kran.add(ausl);
    const gg = rbox(4, 2, 2, F.dunkel, 0.1); gg.position.set(-6, 39, 0); kran.add(gg); kran.add(stab([20, 39.5, 0], [20, 26, 0], 0.05, F.dunkel)); auf(kran, -14, -80); COLL.push({ x: -14, z: -80, r: 2 });
    for (const [x, z] of [[-4, -36.5], [24, -36.5], [48.5, -60]]) { const s = schild('Sperrgebiet\nKraftwerk'); s.rotation.y = x > 40 ? Math.PI / 2 : 0; auf(s, x, z); } }

  /* ---------------- Wetterstation */
  const anemo = new THREE.Group(), fahne = new THREE.Group();
  { const W = new THREE.Group(); W.add(rcyl(0.12, 9, F.grau, 0.03)); anemo.position.y = 9.2; W.add(anemo); anemo.add(rcyl(0.06, 0.6, F.dunkel, 0.02));
    for (let i = 0; i < 3; i++) { const a = i * 2.1, arm = stab([0, 0.6, 0], [0.9 * Math.cos(a), 0.6, 0.9 * Math.sin(a)], 0.03, F.dunkel); anemo.add(arm); const k = kugel(0.18, C.weiss); k.position.set(0.9 * Math.cos(a), 0.6, 0.9 * Math.sin(a)); anemo.add(k); }
    fahne.position.y = 7.6; W.add(fahne); fahne.add(stab([-1, 0, 0], [1, 0, 0], 0.04, F.dunkel)); const fl = rbox(0.7, 0.5, 0.06, C.rot, 0.02); fl.position.x = -1; fahne.add(fl);
    const kasten = block(1, 1.2, 0.6, C.weiss, 0.08); kasten.position.set(0.8, 1.6, 0); W.add(kasten); const reg = rcyl(0.25, 1.1, C.metall, 0.04); reg.position.set(-2, 0, 1); W.add(reg);
    auf(W, 40, -42); zaun([[36, -46], [44, -46], [44, -38], [36, -38], [36, -46]], 2); COLL.push({ x: 40, z: -42, r: 5 }); }

  /* ---------------- Fahrzeugfriedhof mit der Baggerschaufel */
  const fahrzeuge = [];
  { const r = rng(9);
    for (let i = 0; i < 7; i++) { const g = new THREE.Group(), f = [C.rot, 0x5f7f4a, C.blau, F.dunkel][i % 4];
      const kab = rbox(2.4, 2.4, 2.4, f, 0.2); kab.position.set(-2.6, 1.9, 0); g.add(kab); const lad = rbox(5, 1.8, 2.6, 0x8a8378, 0.1); lad.position.set(1.4, 1.6, 0); g.add(lad);
      for (const [x, s] of [[-2.6, 1], [-2.6, -1], [2, 1], [2, -1]]) { const rad = rcyl(0.6, 0.4, F.dunkel, 0.1); rad.rotation.x = Math.PI / 2; rad.position.set(x, 0.6, s * 1.25); g.add(rad); }
      g.rotation.y = Math.PI / 2 + (r() - 0.5) * 0.2; auf(g, 34 + (i % 4) * 4, 7 + Math.floor(i / 4) * 10); COLL.push({ x: 34 + (i % 4) * 4, z: 7 + Math.floor(i / 4) * 10, r: 2.4 }); fahrzeuge.push(g); }
    const bagger = new THREE.Group(); const kette = rbox(4.4, 1.2, 3.2, F.dunkel, 0.3); kette.position.y = 0.6; bagger.add(kette); const ob = rbox(3.4, 2.4, 2.8, C.gelb, 0.2); ob.position.y = 2.4; bagger.add(ob);
    bagger.add(stab([1.4, 3.2, 0], [4.8, 5.2, 0], 0.22, C.gelb)); bagger.add(stab([4.8, 5.2, 0], [6.4, 1.6, 0], 0.18, C.gelb)); bagger.rotation.y = 0.4; auf(bagger, 20, 20); COLL.push({ x: 20, z: 20, r: 3 }); fahrzeuge.push(bagger);
    const sch = new THREE.Group(); const boden_ = rbox(1.8, 0.2, 1.4, F.rost, 0.06); boden_.position.y = 0.1; sch.add(boden_);
    for (const s of [-1, 1]) { const w = rbox(0.12, 1.1, 1.4, F.rost, 0.04); w.position.set(s * 0.9, 0.55, 0); sch.add(w); } const hw = rbox(1.8, 1.1, 0.12, F.rost, 0.04); hw.position.set(0, 0.55, -0.7); sch.add(hw);
    for (let i = 0; i < 5; i++) { const z = rbox(0.12, 0.35, 0.12, C.weiss, 0.02); z.position.set(-0.7 + i * 0.35, 1.2, 0.72); sch.add(z); }
    sch.rotation.y = 0.5; auf(sch, M.SCHAUFEL.x, M.SCHAUFEL.z); COLL.push({ x: M.SCHAUFEL.x, z: M.SCHAUFEL.z, r: 1.1 });
    const absp = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; absp.push([M.SCHAUFEL.x + 3.2 * Math.cos(a), M.SCHAUFEL.z + 3.2 * Math.sin(a)]); }
    for (let i = 0; i < 6; i++) { const [ax, az] = absp[i], [bx, bz] = absp[(i + 1) % 6]; welt.add(stab([ax, hoehe(ax, az) + 0.9, az], [bx, hoehe(bx, bz) + 0.9, bz], 0.035, i % 2 ? C.rot : C.weiss));
      const p = rcyl(0.05, 1, C.rot, 0.01); auf(p, ax, az); }
    const s = schild('Achtung\nStrahlung'); s.rotation.y = -0.6; auf(s, M.SCHAUFEL.x - 4, M.SCHAUFEL.z + 3); }

  /* ---------------- Stadt */
  const riesen = new THREE.Group(), radRing = new THREE.Group(), gondeln = [];
  const rostMat = [];
  { const r = rng(21);
    plattenbau(54, 14, 22, 9, 5, 0, 3); plattenbau(54, 44, 22, 9, 5, 0, 5); plattenbau(74, 12, 9, 18, 4, 0, 8);
    for (const [x, z] of [[92, 6], [92, 18], [92, 46], [92, 56], [52, 68], [64, 68], [76, 68], [100, 12], [100, 40]]) haus(x, z, 6 + r() * 2, 7, 4.5 + r() * 1.5, (r() < 0.5 ? 0 : Math.PI / 2), r() < 0.5 ? C.rot : 0x8f877c);
    /* Spielplatz mit Riesenrad */
    const ringMat = toon({ color: C.gelb }); rostMat.push(ringMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.22, 8, 48), ringMat); ring.castShadow = true; radRing.add(ring);
    const ring2 = ring.clone(); ring2.position.z = 1.2; radRing.add(ring2);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (const zz of [0, 1.2]) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 8.5, 6), ringMat); sp.position.set(Math.cos(a) * 4.25, Math.sin(a) * 4.25, zz); sp.rotation.z = a - Math.PI / 2; radRing.add(sp); }
      const gd = new THREE.Group(); const kb = rbox(1.2, 1.1, 1.4, i % 2 ? C.gelb : C.rot, 0.2); kb.position.y = -0.8; gd.add(kb); gd.position.set(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0.6); radRing.add(gd); gondeln.push(gd); }
    radRing.position.y = 10.2; riesen.add(radRing);
    for (const s of [-1, 1]) { riesen.add(stab([-4.5, 0, s * 1.6], [0, 10.2, s * 0.8], 0.22, C.gelb)); riesen.add(stab([4.5, 0, s * 1.6], [0, 10.2, s * 0.8], 0.22, C.gelb)); }
    riesen.rotation.y = 0.35; auf(riesen, 78, 42); COLL.push({ x: 78, z: 42, r: 5 });
    const rutsche = new THREE.Group(); rutsche.add(stab([0, 0, 0], [0, 2.4, 0], 0.08, C.blau)); rutsche.add(stab([0, 2.4, 0], [3.4, 0.3, 0], 0.3, C.rot)); auf(rutsche, 70, 34);
    const schaukel = new THREE.Group(); for (const s of [-1, 1]) { schaukel.add(stab([s * 1.6, 0, -1], [s * 1.6, 2.6, 0], 0.07, C.blau)); schaukel.add(stab([s * 1.6, 0, 1], [s * 1.6, 2.6, 0], 0.07, C.blau)); }
    schaukel.add(stab([-1.6, 2.6, 0], [1.6, 2.6, 0], 0.07, C.blau)); const sitz = rbox(0.8, 0.08, 0.4, C.rot, 0.02); sitz.position.set(0.3, 0.7, 0.3); sitz.rotation.z = 0.3; schaukel.add(sitz); schaukel.add(stab([0, 0.72, 0.3], [0.1, 2.6, 0], 0.015, F.dunkel)); auf(schaukel, 70, 41);
    /* Fallrohr mit Regenrinne am Haus neben dem Spielplatz (ein typischer Messpunkt) */
    const rohr = new THREE.Group(); rohr.add(stab([0, 0.3, 0], [0, 12.5, 0], 0.12, 0x8f877c)); const aus = stab([0, 0.3, 0], [0.6, 0.05, 0], 0.12, 0x8f877c); rohr.add(aus); auf(rohr, 64.6, 39.4);
    for (let i = 0; i < 7; i++) { const f = new THREE.Group(), fc = [C.rot, C.blau, 0x5f7f4a, C.weiss][i % 4]; const k = rbox(4, 1, 1.8, fc, 0.3); k.position.y = 0.75; f.add(k); const ob = rbox(2.2, 0.8, 1.6, fc, 0.3); ob.position.set(-0.2, 1.5, 0); f.add(ob);
      const x = i < 4 ? 45 : 60 + (i - 4) * 9, z = i < 4 ? 6 + i * 13 : 60; f.rotation.y = i < 4 ? Math.PI / 2 : 0; auf(f, x + (r() - 0.5), z); COLL.push({ x, z, r: 2.2 }); fahrzeuge.push(f); }
    for (const [x, z, ry] of [[44, 30, 0.2], [100, 28, -0.3]]) { const s = schild('Sperrzone\nStadt'); s.rotation.y = ry; auf(s, x, z); } }

  /* ---------------- Kontrollpunkt am Eingang */
  const SCHRANKE = new THREE.Group();
  { zaun([[-150, 96], [-5, 96]], 5); zaun([[5, 96], [150, 96]], 5);
    for (const x of [-60, -24, 30, 70, 116]) { const s = schild('Sperrzone\nBetreten verboten'); auf(s, x, 95.6); }
    const hut = block(4.5, 3, 3.5, C.weiss, 0.15); auf(hut, 8, 101); hut.add((() => { const d = rbox(5, 0.4, 4, C.rot, 0.1); d.position.y = 1.7; return d; })()); COLL.push({ x: 8, z: 101, r: 3 });
    const pf = rcyl(0.25, 1.2, C.weiss, 0.05); SCHRANKE.add(pf); const arm = new THREE.Group(); arm.position.y = 1.1; SCHRANKE.add(arm);
    for (let i = 0; i < 8; i++) { const s = rbox(0.85, 0.2, 0.2, i % 2 ? C.rot : C.weiss, 0.05); s.position.x = -0.45 - i * 0.85; arm.add(s); } SCHRANKE.userData.arm = arm; auf(SCHRANKE, 5, 98);
    const cont = new THREE.Group(); const kc = block(7, 2.7, 2.6, C.blau, 0.08); cont.add(kc); for (let i = 0; i < 9; i++) { const r = rbox(0.08, 2.4, 2.66, 0x3b7fd0, 0.02); r.position.set(-3.2 + i * 0.8, 1.35, 0); cont.add(r); }
    const ant = stab([2.6, 2.7, 0], [2.6, 5, 0], 0.03, F.dunkel); cont.add(ant); const tr = rbox(1.1, 0.4, 1, F.grau, 0.05); tr.position.set(0, 0.2, 1.8); cont.add(tr); cont.rotation.y = 0.1; auf(cont, 18, 108); COLL.push({ x: 18, z: 108, r: 4 });
    const portal = new THREE.Group(); for (const s of [-1, 1]) { const w = block(0.5, 2.4, 1.2, C.weiss, 0.1); w.position.x = s * 0.9; portal.add(w); } const dk = rbox(2.3, 0.4, 1.2, C.lila, 0.1); dk.position.y = 2.6; portal.add(dk);
    const pl = rbox(1.3, 0.12, 1.1, F.grau, 0.04); pl.position.y = 0.06; portal.add(pl); auf(portal, -8, 104); COLL.push({ x: -8.9, z: 104, r: 0.6 }, { x: -7.1, z: 104, r: 0.6 });
    const tisch = new THREE.Group(); const pl2 = rbox(3, 0.12, 1.2, C.weiss, 0.05); pl2.position.y = 0.9; tisch.add(pl2); for (const [x, z] of [[-1.3, -0.5], [1.3, -0.5], [-1.3, 0.5], [1.3, 0.5]]) tisch.add(stab([x, 0, z], [x, 0.85, z], 0.04, F.grau));
    const anzug = rbox(0.7, 0.05, 1, C.weiss, 0.02); anzug.position.set(-0.9, 0.98, 0); tisch.add(anzug); const maske = kugel(0.18, F.dunkel); maske.scale.set(1, 0.7, 0.8); maske.position.set(0, 1.05, 0.1); tisch.add(maske);
    const hs = rbox(0.4, 0.06, 0.25, C.gelb, 0.02); hs.position.set(0.6, 0.99, -0.2); tisch.add(hs); const dosi = rbox(0.3, 0.12, 0.18, C.lila, 0.03); dosi.position.set(1.1, 1.02, 0.2); tisch.add(dosi);
    const stander = new THREE.Group(); stander.add(stab([0, 0, 0], [0, 2, 0], 0.04, F.grau)); stander.add(stab([-0.5, 2, 0], [0.5, 2, 0], 0.04, F.grau)); const ov2 = rbox(0.9, 1.5, 0.15, C.weiss, 0.1); ov2.position.set(0, 1.2, 0); stander.add(ov2); stander.position.set(2.2, 0, 0); tisch.add(stander);
    tisch.rotation.y = 0.2; auf(tisch, -15, 108); COLL.push({ x: -15, z: 108, r: 2 }); }

  /* ---------------- Lichtung mit Pilzen */
  const pilze = new THREE.Group();
  { const r = rng(5); for (let i = 0; i < 14; i++) { const p = new THREE.Group(), s = 0.6 + r() * 0.8; const st = rcyl(0.05 * s, 0.14 * s, 0xf1e0c2, 0.01); p.add(st);
      const hut = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 3 ? 0xe9a43b : 0xb0683c)); hut.scale.y = 0.6; hut.position.y = 0.13 * s; hut.castShadow = true; p.add(hut);
      const a = r() * 7, d = 1.5 + r() * 3.5; p.position.set(LICHTUNG.x + d * Math.cos(a), 0, LICHTUNG.z + d * Math.sin(a)); p.position.y = hoehe(p.position.x, p.position.z); p.scale.setScalar(2.4); pilze.add(p); }
    welt.add(pilze);
    const stumpf = rcyl(0.5, 0.6, F.stamm, 0.1); auf(stumpf, LICHTUNG.x + 2, LICHTUNG.z - 2); }

  /* ---------------- Bäume (instanziert) */
  const baeume = { kiefer: [], birke: [], rot: [], jung: [], busch: [] };
  { const r = rng(77);
    for (let x = -166; x < 166; x += 5.5) for (let z = -166; z < 166; z += 5.5) {
      const px = x + (r() - 0.5) * 4.5, pz = z + (r() - 0.5) * 4.5; if (strasse(px, pz) < 2.5 || beton(px, pz) || Math.abs(px - flussX(pz)) < 9) continue;
      if (Math.hypot(px - LICHTUNG.x, pz - LICHTUNG.z) < LICHTUNG.r + 1) continue;
      if (COLL.some(c => Math.hypot(px - c.x, pz - c.z) < c.r + 2)) continue;
      if (FREI.some(([fx, fz]) => Math.hypot(px - fx, pz - fz) < 6)) continue;
      if (Math.abs(pz - 96) < 3) continue;
      const s = 0.75 + r() * 0.55;
      if (imRotwald(px, pz)) { baeume.rot.push([px, pz, s, r() * 6]); if (r() < 0.7) baeume.jung.push([px + 1.5, pz - 1, 0.5 + r() * 0.5, r() * 6]); continue; }
      if (imWald(px, pz)) { (r() < 0.78 ? baeume.kiefer : baeume.birke).push([px, pz, s, r() * 6]); continue; }
      const inStadt = px > 40 && px < 108 && pz > -6 && pz < 74, inKW = px > -30 && px < 50 && pz > -106 && pz < -34;
      if (inKW) { if (r() < 0.12) baeume.busch.push([px, pz, 0.6 + r() * 0.6, r() * 6, 1]); continue; }
      if (inStadt) { if (r() < 0.22) baeume.birke.push([px, pz, s * 0.9, r() * 6]); else if (r() < 0.5) baeume.busch.push([px, pz, 0.7 + r() * 0.7, r() * 6, 1]); continue; }
      if (r() < 0.16) (r() < 0.5 ? baeume.birke : baeume.kiefer).push([px, pz, s, r() * 6]); else if (r() < 0.12) baeume.busch.push([px, pz, 0.8 + r(), r() * 6, 0]); } }
  const dummy = new THREE.Object3D();
  function instanz(geo, farbe, n, mitSchatten = true) { const m = new THREE.InstancedMesh(geo, toon({ color: farbe }), n); m.castShadow = mitSchatten; m.receiveShadow = true; m.count = 0; welt.add(m); return m; }
  const kronK = new THREE.ConeGeometry(2.3, 7.5, 7); kronK.translate(0, 6.2, 0); const stK = new THREE.CylinderGeometry(0.22, 0.3, 3.2, 6); stK.translate(0, 1.6, 0);
  const kronB = new THREE.IcosahedronGeometry(2.4, 0); kronB.translate(0, 6, 0); const stB = new THREE.CylinderGeometry(0.16, 0.22, 5, 6); stB.translate(0, 2.5, 0);
  const tot = new THREE.CylinderGeometry(0.12, 0.28, 7.5, 5); tot.translate(0, 3.75, 0); const buschG = new THREE.IcosahedronGeometry(1.1, 0); buschG.translate(0, 0.8, 0);
  const I = { kiefer: instanz(kronK, F.kiefer, baeume.kiefer.length), kieferSt: instanz(stK, F.stamm, baeume.kiefer.length, false),
    birke: instanz(kronB, F.birke, baeume.birke.length + baeume.jung.length), birkeSt: instanz(stB, F.weissStamm, baeume.birke.length + baeume.jung.length, false),
    rot: instanz(kronK, F.rost, baeume.rot.length), rotSt: instanz(tot, 0x8f7a64, baeume.rot.length), busch: instanz(buschG, 0x7fb069, baeume.busch.length) };
  const rotMat = I.rot.material;
  function setze(m, liste, k, y = 0) { liste.forEach(([x, z, s, a], i) => { dummy.position.set(x, hoehe(x, z) + y, z); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(s * k(i)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.count = liste.length; m.instanceMatrix.needsUpdate = true; }
  function baeumeZeit(t) {
    const j = t / 365, wuchs = sm(0, 60, j);
    setze(I.kiefer, baeume.kiefer, () => 1); setze(I.kieferSt, baeume.kiefer, () => 1);
    const bl = baeume.birke.concat(baeume.jung.map(b => [b[0], b[1], b[2] * (j < 1 ? 0.001 : j < 10 ? 0.45 : j < 30 ? 1 : 1.25), b[3]]));
    setze(I.birke, bl, () => 1); setze(I.birkeSt, bl, () => 1);
    /* Roter Wald: im ersten Jahr rostrote Kronen, danach tote Stämme, nach Jahrzehnten nur noch wenige */
    setze(I.rotSt, baeume.rot, i => j < 1 ? 1 : (j < 30 || i % 3 === 0) ? 1 : 0.001); setze(I.rot, baeume.rot, () => j < 1 ? 1 : 0.001);
    rotMat.color.setHex(t < 7 ? 0x9a8e4c : F.rost);
    /* Büsche wachsen auf Plätzen und Straßen hoch */
    setze(I.busch, baeume.busch, i => baeume.busch[i][4] ? (j < 1 ? 0.001 : 0.3 + 0.9 * wuchs) : 1);
    for (const e of efeu) { const h = 0.2 + e.userData.eh * sm(1, 70, j); e.scale.y = h; e.position.y = h / 2; e.visible = j >= 1; }
    for (const m of rostMat) m.color.setHex(C.gelb).lerp(tmpC.setHex(F.rost), sm(0, 40, j) * 0.65);
  }

  /* ---------------- Tiere: Rehe und Wildschweine kommen zurück (ohne Gesichter) */
  const tiere = [];
  function tier(art, x, z, bereich) {
    const g = new THREE.Group(), reh = art === 'reh', f = reh ? 0xb07b4c : 0x6f5a48, k = reh ? 1 : 0.85;
    const leib = rbox(1.3 * k, 0.7 * k, 0.55 * k, f, 0.25); leib.position.y = (reh ? 1.05 : 0.7); g.add(leib);
    const kopf = rbox(0.5, 0.4, 0.35, f, 0.12); kopf.position.set(reh ? 0.82 : 0.8, reh ? 1.55 : 0.75, 0); g.add(kopf);
    if (reh) g.add(stab([0.58, 1.2, 0], [0.72, 1.5, 0], 0.11, f)); else { const r = rbox(0.25, 0.25, 0.25, 0x4f3f33, 0.08); r.position.set(1.1, 0.68, 0); g.add(r); }
    for (const [lx, lz] of [[0.45, 0.18], [0.45, -0.18], [-0.45, 0.18], [-0.45, -0.18]]) g.add(stab([lx * k, 0, lz * k], [lx * k, (reh ? 0.8 : 0.45), lz * k], reh ? 0.05 : 0.07, f));
    auf(g, x, z); tiere.push({ g, b: bereich, ziel: null, warte: Math.random() * 4, v: reh ? 1.6 : 1.1 }); }
  [['reh', -40, 50, [-80, 20, -20, 80]], ['reh', -44, 56, [-80, 20, -20, 80]], ['reh', -90, -30, [-130, -70, -60, 10]], ['reh', 60, 76, [40, 60, 104, 90]],
   ['wild', 70, 56, [44, 46, 100, 72]], ['wild', 73, 58, [44, 46, 100, 72]], ['wild', -70, -20, [-90, -40, -40, 20]]].forEach(a => tier(...a));
  function tiereSchritt(dt) { for (const a of tiere) { if (a.warte > 0) { a.warte -= dt; continue; }
    if (!a.ziel) { a.ziel = [lerp(a.b[0], a.b[2], Math.random()), lerp(a.b[1], a.b[3], Math.random())]; }
    const p = a.g.position, dx = a.ziel[0] - p.x, dz = a.ziel[1] - p.z, d = Math.hypot(dx, dz);
    if (d < 0.5 || COLL.some(c => Math.hypot(p.x - c.x, p.z - c.z) < c.r)) { a.ziel = null; a.warte = 2 + Math.random() * 6; continue; }
    p.x += dx / d * a.v * dt; p.z += dz / d * a.v * dt; p.y = hoehe(p.x, p.z); a.g.rotation.y = lerp(a.g.rotation.y, Math.atan2(-dz, dx), 0.08); } }

  /* ---------------- Wolke (Modell) für die Wetterstation */
  const wolkeG = new THREE.Group(); wolkeG.userData.modell = true; wolkeG.visible = false; scene.add(wolkeG);
  const wolkeMat = new THREE.MeshBasicMaterial({ color: C.lila, transparent: true, opacity: 0.22, depthWrite: false, fog: false });
  const ballen = []; for (let i = 0; i < 46; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), wolkeMat); b.userData.modell = true; wolkeG.add(b); ballen.push({ m: b, s: i / 46, q: (Math.random() - 0.5) * 2, h: Math.random() }); }
  const regenGeo = new THREE.BufferGeometry(), regenN = 500, regenP = new Float32Array(regenN * 6); regenGeo.setAttribute('position', new THREE.BufferAttribute(regenP, 3));
  const regen = new THREE.LineSegments(regenGeo, new THREE.LineBasicMaterial({ color: C.blau, transparent: true, opacity: 0.55, fog: false })); regen.userData.modell = true; regen.frustumCulled = false; regen.visible = false; scene.add(regen);
  let wolkeLauf = null;
  function wolkeSpielen(wetter, fertig, onFront) {
    wolkeLauf = { w: wetter, s: 0, fertig, onFront }; wolkeG.visible = true; regen.visible = wetter.regen;
    for (let i = 0; i < regenN; i++) { regenP[i * 6 + 1] = -100; regenP[i * 6 + 4] = -100; } }
  function wolkeSchritt(dt) {
    if (!wolkeLauf) return; const L = wolkeLauf, d = M.WINDE[L.w.wind].d; L.s += dt * 26; const front = L.s;
    for (const b of ballen) { const s = Math.max(0, front - b.s * 70), sg = 6 + 0.2 * s, sc = 4 + 0.12 * s;
      b.m.position.set(M.REAKTOR.x + d[0] * s + d[1] * b.q * sg, 16 + 6 * b.h + s * 0.03, M.REAKTOR.z + d[1] * s - d[0] * b.q * sg); b.m.scale.setScalar(sc); b.m.visible = s > 0 && s < 175; }
    wolkeMat.opacity = 0.22 * (1 - sm(150, 200, front));
    if (L.w.regen) { const rs = 92; for (let i = 0; i < regenN; i++) { if (front < rs - 25) break; const s = rs + (Math.random() - 0.5) * 50, q = (Math.random() - 0.5) * 56, x = M.REAKTOR.x + d[0] * s + d[1] * q, z = M.REAKTOR.z + d[1] * s - d[0] * q;
        const y = Math.random() * 18; regenP.set([x, y + 2, z, x - d[0] * 0.6, y, z - d[1] * 0.6], i * 6); } regenGeo.attributes.position.needsUpdate = true; regen.visible = front > rs - 25 && front < 210; }
    L.onFront?.(front);
    if (front > 210) { wolkeG.visible = false; regen.visible = false; wolkeLauf = null; L.fertig?.(); } }

  /* ---------------- Messstellen und Messfähnchen */
  const labels = $('#labels');
  const ringe = [];
  function ringMarke(x, z) { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 40), new THREE.MeshBasicMaterial({ color: C.blau, transparent: true, opacity: 0.9, fog: false }));
    r.rotation.x = Math.PI / 2; g.add(r); g.userData.modell = true; r.userData.modell = true; g.position.set(x, hoehe(x, z) + 0.25, z); scene.add(g); ringe.push(r); return g; }
  const fahnen = [];
  function fahnenSetzen(x, z) {
    if (fahnen.length >= 14) { const f = fahnen.shift(); welt.remove(f.o); f.el.remove(); }
    const o = new THREE.Group(); o.add(stab([0, 0, 0], [0, 2.6, 0], 0.05, F.dunkel)); const fl = rbox(1, 0.6, 0.05, C.lila, 0.03); fl.position.set(0.5, 2.3, 0); o.add(fl); auf(o, x, z);
    const el = document.createElement('div'); el.className = 'mf'; labels.appendChild(el); const f = { o, el, x, z }; fahnen.push(f); fahneText(f); sagMess(f); }
  const fahneText = f => { f.el.innerHTML = '<b>' + M.fmtDosis(M.dosis(f.x, f.z, T)) + '</b>'; };
  function sagMess(f) { if (fahnen.length === 1) flou.say('Messfähnchen gesetzt. Es zeigt die Dosisleistung an dieser Stelle, 1 m über dem Boden. Setz ruhig mehrere und vergleiche.', 'look'); }

  /* ---------------- Kamera: Totale und Gehen */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 18; ctl.maxDistance = 360; ctl.maxPolarAngle = 1.3; ctl.minPolarAngle = 0.12; ctl.screenSpacePanning = false;
  ctl.target.set(10, 0, 10); cam.position.set(-120, 210, 230); ctl.update();
  let modus = 'totale';
  const du = { x: 0, z: 112, yaw: 0, pitch: -0.05, ziel: null };
  const duMarke = new THREE.Group(); { const s = rcyl(0.5, 0.15, C.blau, 0.05); duMarke.add(s); duMarke.add(stab([0, 0, 0], [0, 3.2, 0], 0.06, C.blau)); const k = kugel(0.5, C.blau); k.position.y = 3.4; duMarke.add(k); } scene.add(duMarke);
  const keys = {};
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && modus === 'gehen') e.preventDefault(); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, dur, fn, done }); };
  function kameraFlug(pos, ziel, dur = 1.4, done) {
    const p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...ziel);
    ctl.enabled = false; tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); ctl.target.lerpVectors(t0, t1, k); cam.lookAt(ctl.target); }, () => { ctl.enabled = modus === 'totale'; ctl.update(); done?.(); }); }
  function setModus(m, sofort) {
    if (m === modus) return; modus = m; document.body.classList.toggle('gehen', m === 'gehen'); $('#b-tot').classList.toggle('on', m === 'totale'); $('#b-geh').classList.toggle('on', m === 'gehen');
    if (m === 'gehen') { ctl.enabled = false; const p0 = cam.position.clone(), q0 = cam.quaternion.clone(); const ziel = new THREE.Vector3(du.x, hoehe(du.x, du.z) + 1.7, du.z);
      const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(du.pitch, du.yaw, 0, 'YXZ'));
      gehenBereit = false; tween(sofort ? 0.01 : 1.6, e => { const k = ease(e); cam.position.lerpVectors(p0, ziel, k); cam.quaternion.slerpQuaternions(q0, q1, k); }, () => { gehenBereit = true; });
      if (!SPEICHER.gehtip) { SPEICHER.gehtip = 1; sichern(); flou.say(matchMedia('(pointer:coarse)').matches ? 'Zum Umsehen wischen. Zum Hingehen auf den Boden tippen.' : 'Mit W A S D oder den Pfeiltasten gehen, mit der Maus ziehen zum Umsehen. Oder auf den Boden klicken.', 'look'); }
    } else { const vorn = new THREE.Vector3(Math.sin(du.yaw) * -40, 0, Math.cos(du.yaw) * -40); kameraFlug([du.x - vorn.x * 1.6 + 30, 120, du.z - vorn.z * 1.6 + 60], [du.x + vorn.x * 0.4, 0, du.z + vorn.z * 0.4], 1.5); }
    groesse(); }
  let gehenBereit = true;
  function frei(x, z) { if (Math.abs(x) > H - 4 || Math.abs(z) > H - 4) return false; if (Math.abs(x - flussX(z)) < 6) return false; if (Math.abs(z - 96) < 0.8 && Math.abs(x) > 4.5) return false;
    for (const c of COLL) if (Math.hypot(x - c.x, z - c.z) < c.r) return false; return true; }
  function gehSchritt(dt) {
    let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA) s -= 1; if (keys.KeyD) s += 1;
    if (keys.ArrowLeft) du.yaw += dt * 1.8; if (keys.ArrowRight) du.yaw -= dt * 1.8;
    const v = (keys.ShiftLeft || keys.ShiftRight ? 16 : 8) * dt; let mx = 0, mz = 0;
    if (f || s) { du.ziel = null; mx = (-Math.sin(du.yaw) * f + Math.cos(du.yaw) * s) * v; mz = (-Math.cos(du.yaw) * f - Math.sin(du.yaw) * s) * v; }
    else if (du.ziel) { const dx = du.ziel[0] - du.x, dz = du.ziel[1] - du.z, d = Math.hypot(dx, dz); if (d < 0.6) du.ziel = null; else { mx = dx / d * Math.min(d, v); mz = dz / d * Math.min(d, v); du.yaw = lerpWinkel(du.yaw, Math.atan2(-dx, -dz), 0.12); } }
    if (mx || mz) { if (frei(du.x + mx, du.z + mz)) { du.x += mx; du.z += mz; } else if (frei(du.x + mx, du.z)) du.x += mx; else if (frei(du.x, du.z + mz)) du.z += mz; else du.ziel = null; }
    cam.position.set(du.x, hoehe(du.x, du.z) + 1.7 + (mx || mz ? Math.sin(performance.now() / 140) * 0.04 : 0), du.z); cam.rotation.set(du.pitch, du.yaw, 0, 'YXZ'); }
  const lerpWinkel = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  /* Zeiger: in der Totale tippen setzt ein Messfähnchen, beim Gehen läuft man hin. Ziehen dreht den Blick. */
  let zg = null;
  canvas.addEventListener('pointerdown', e => { zg = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: du.yaw, pitch: du.pitch, weit: false, id: e.pointerId }; if (modus === 'gehen') { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} } });
  canvas.addEventListener('pointermove', e => { if (!zg) return; const dx = e.clientX - zg.x, dy = e.clientY - zg.y; if (Math.hypot(dx, dy) > 6) zg.weit = true;
    if (modus === 'gehen' && zg.weit) { du.yaw = zg.yaw + dx * 0.006; du.pitch = cl(zg.pitch + dy * 0.004, -1.1, 0.7); } });
  canvas.addEventListener('pointerup', e => { if (!zg) return; const kurz = !zg.weit && performance.now() - zg.t < 450; zg = null; if (!kurz) return; const p = bodenTreffer(e.clientX, e.clientY); if (!p) return;
    if (modus === 'gehen') { du.ziel = p; zielMarke(p); } else fahnenSetzen(p[0], p[1]); });
  const zielRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 24), new THREE.MeshBasicMaterial({ color: C.blau, transparent: true, opacity: 0.8, fog: false })); zielRing.rotation.x = -Math.PI / 2; zielRing.userData.modell = true; zielRing.visible = false; scene.add(zielRing);
  function zielMarke(p) { zielRing.position.set(p[0], hoehe(p[0], p[1]) + 0.08, p[1]); zielRing.visible = true; }
  const _v = new THREE.Vector3(), _r = new THREE.Raycaster();
  function bodenTreffer(cx, cy) { const r = canvas.getBoundingClientRect(); _v.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1, 0.5); _r.setFromCamera(_v, cam);
    const o = _r.ray.origin, d = _r.ray.direction; let lastAbove = true; for (let s = 0; s < 600; s += 0.8) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s; if (y < hoehe(x, z)) { if (Math.abs(x) > H || Math.abs(z) > H) return null; return [x, z]; } } return null; }

  /* ---------------- Zeit seit dem Unfall */
  let zi = SPEICHER.zi ?? 6, T = M.ZEITEN[zi].t;
  function setZeit(i) { zi = cl(i, 0, M.ZEITEN.length - 1); T = M.ZEITEN[zi].t; SPEICHER.zi = zi; sichern();
    ruineOffen.visible = T < M.JAHR; sarkophag.visible = T >= M.JAHR && T < 30 * M.JAHR; huelle.visible = T >= 30 * M.JAHR;
    bodenFarben(T); baeumeZeit(T); if (ov.visible) karte(T); fahnen.forEach(fahneText); dosisSumme = 0; aufenthalt = 0;
    $('#zeit-w').textContent = M.ZEITEN[zi].name; const r = $('#zeit'); if (r && +r.value !== zi) r.value = zi; stationen.zeit?.(); }

  /* ---------------- Dosimeter (folgt dir) und Ton */
  let dosisSumme = 0, aufenthalt = 0, tonAn = false, actx = null, tickT = 0;
  function klick() { if (!tonAn) return; try { actx = actx || new AudioContext(); const n = actx.sampleRate * 0.004 | 0, b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.25)); const s = actx.createBufferSource(); s.buffer = b; const gn = actx.createGain(); gn.gain.value = 0.5; s.connect(gn).connect(actx.destination); s.start(); } catch (e) {} }
  function dosiSchritt(dt) {
    const d = M.dosis(du.x, du.z, T); aufenthalt += dt; dosisSumme += d * dt / 60;   /* Zeitraffer: 1 s = 1 min (aufenthalt in Minuten, Dosis in µSv) */
    const rate = Math.min(60, 1.2 + 5 * d); tickT -= dt; if (tickT <= 0) { tickT = -Math.log(1 - Math.random()) / rate; klick(); const l = $('#dosi-led'); l.classList.remove('an'); void l.offsetWidth; l.classList.add('an'); }
    $('#dosi-w').textContent = M.fmtDosis(d); $('#dosi-s').textContent = M.fmtSumme(dosisSumme); $('#dosi-t').textContent = Math.floor(aufenthalt / 60) + ' h ' + String(Math.floor(aufenthalt % 60)).padStart(2, '0') + ' min';
    $('#dosi').classList.toggle('hoch', d > 10); }

  /* ---------------- Flou */
  const flou = (() => { const box = $('#sag'), txt = $('#sag-t'); let W = null, h = null;
    try { if (window.Wolke) W = window.Wolke($('#sag-f'), { char: 'wolke' }); } catch (e) {}
    return { say(t, g = 'nod') { txt.textContent = t; box.hidden = false; box.classList.remove('weg'); try { W?.act(g); } catch (e) {} clearTimeout(h); h = setTimeout(() => box.classList.add('weg'), Math.max(5000, t.length * 75)); },
      act(g) { try { W?.act(g); } catch (e) {} }, zu() { box.classList.add('weg'); } }; })();
  $('#sag').addEventListener('click', () => flou.zu());

  /* ---------------- Stationen und Aufträge */
  const api = { M, get t() { return T; }, get zi() { return zi; }, setZeit, get du() { return du; }, flou, speicher: SPEICHER, sichern, hoehe, wolkeSpielen, fahnenSetzen,
    karte: an => { ov.visible = an; if (an) karte(T); $('#b-karte').classList.toggle('on', an); $('#legende').hidden = !an; },
    fliege: st => fliegeZu(st), setModus, get modus() { return modus; }, klick, uebersicht: () => zeigeUebersicht() };
  const stationen = baueStationen(api);
  const S = stationen.liste;
  S.forEach(st => { st.ring = ringMarke(st.pos[0], st.pos[1]); const b = document.createElement('button'); b.type = 'button'; b.className = 'hs'; b.innerHTML = '<span>' + st.name + '</span>'; b.onclick = () => oeffne(st); labels.appendChild(b); st.el = b; });
  function fliegeZu(st) { if (modus === 'totale') { kameraFlug(st.blick[0], st.blick[1], 1.6); if (st.steh) { du.x = st.steh[0]; du.z = st.steh[1]; du.yaw = st.steh[2]; du.ziel = null; } } else { const p0 = { x: du.x, z: du.z, yaw: du.yaw }; const [sx, sz, sy] = st.steh;
      du.ziel = null; tween(1.4, e => { const k = ease(e); du.x = lerp(p0.x, sx, k); du.z = lerp(p0.z, sz, k); du.yaw = lerpWinkel(p0.yaw, sy, k); du.pitch = lerp(du.pitch, -0.12, k * 0.2); }); } }
  let offen = null;
  function oeffne(st) { offen = st; document.body.classList.add('st-offen'); fliegeZu(st); const inh = $('#st'); inh.innerHTML = ''; $('#ueb').hidden = true; inh.hidden = false; $('#ui').classList.remove('zu'); document.body.classList.remove('ui-zu');
    const k = document.createElement('div'); k.className = 'st-kopf'; k.innerHTML = '<button type="button" class="zur2">← Übersicht</button><h2>' + st.name + '</h2>'; inh.appendChild(k); k.querySelector('button').onclick = zeigeUebersicht;
    const body = document.createElement('div'); inh.appendChild(body); st.oeffne(body); S.forEach(s => s.el.classList.toggle('akt', s === st)); $('#ui-in').scrollTop = 0; groesse(); }
  function zeigeUebersicht() { offen?.schliesse?.(); offen = null; document.body.classList.remove('st-offen'); $('#st').hidden = true; $('#ueb').hidden = false; S.forEach(s => s.el.classList.remove('akt')); auftraege(); groesse(); }
  function auftraege() { const ul = $('#auftr'); ul.innerHTML = '';
    stationen.auftraege.forEach((a, i) => { const li = document.createElement('li'); const ok = !!SPEICHER['m_' + a.id]; li.className = ok ? 'ok' : '';
      li.innerHTML = '<span class="no">' + (i + 1) + '</span><div><b>' + a.titel + '</b><p>' + a.text + '</p><i class="kb">' + (a.kb || '') + '</i></div>' + (ok ? '<span class="erl">erledigt</span>' : ''); li.onclick = () => oeffne(S.find(s => s.id === a.station)); ul.appendChild(li); });
    const n = stationen.auftraege.filter(a => SPEICHER['m_' + a.id]).length; $('#fort').textContent = n + ' von ' + stationen.auftraege.length + ' Aufträgen';
    const ak = $('#auftr-k'); if (ak) ak.textContent = ($('#ueb').classList.contains('auf') ? 'Aufträge verbergen · ' : 'Aufträge ') + n + '/' + stationen.auftraege.length;
    S.forEach(s => { const a = stationen.auftraege.filter(x => x.station === s.id); s.el.classList.toggle('fertig', a.length > 0 && a.every(x => SPEICHER['m_' + x.id])); }); }
  stationen.onAuftrag = () => auftraege();

  /* ---------------- Bedienung */
  $('#b-tot').onclick = () => setModus('totale'); $('#b-geh').onclick = () => setModus('gehen');
  $('#b-karte').onclick = () => api.karte(!ov.visible);
  $('#b-ton').onclick = () => { tonAn = !tonAn; $('#b-ton').classList.toggle('on', tonAn); $('#b-ton').textContent = tonAn ? 'Ton an' : 'Ton aus'; if (tonAn) { try { actx = actx || new AudioContext(); actx.resume(); } catch (e) {} } };
  $('#b-fahne').onclick = () => { fahnen.forEach(f => { welt.remove(f.o); f.el.remove(); }); fahnen.length = 0; };
  $('#zeit').oninput = e => setZeit(+e.target.value);
  /* Handy: Aufträge erst auf Knopfdruck, damit die Landschaft frei bleibt */
  $('#auftr-k').onclick = () => { const u = $('#ueb'), auf = !u.classList.contains('auf'); u.classList.toggle('auf', auf); $('#auftr-k').setAttribute('aria-expanded', auf ? 'true' : 'false'); auftraege(); groesse(); };
  $('#ui-tab').onclick = () => { $('#ui').classList.toggle('zu'); document.body.classList.toggle('ui-zu', $('#ui').classList.contains('zu')); setTimeout(groesse, 340); };
  window.SIM?.reglerIn($('#ui'));

  /* ---------------- Einführung mit Flou (zum Durchklicken) */
  const INTRO = [
    ['Willkommen in der Sperrzone', 'Hallo, ich bin Flou. Vor 30 Jahren ist hier ein Kernkraftwerk verunglückt. Seitdem darf hier niemand mehr wohnen. Wir schauen uns heute an, warum.', [[-120, 210, 230], [10, 0, 10]], 'welcome'],
    ['Das Kraftwerk', 'Hier ist es passiert. Die Kühlung fiel aus, der Reaktorkern schmolz, eine Explosion riss das Dach weg. Heute steht eine riesige Schutzhülle über der Ruine.', [[70, 60, -10], [10, 10, -72]], 'look'],
    ['Die unsichtbare Wolke', 'Aus der Ruine stieg eine Wolke aus radioaktivem Staub. Der Wind trug sie nach Südwesten. Über dem Wald hat es geregnet. Der Regen hat viel Staub auf den Boden gewaschen.', [[40, 70, 70], [-45, 0, -10]], 'look'],
    ['Die Stadt', 'Hier haben die Menschen gewohnt, die im Kraftwerk gearbeitet haben. Am Tag nach dem Unfall mussten alle weg. Heute wohnen hier Rehe und Wildschweine.', [[20, 45, 90], [70, 4, 30]], 'nod'],
    ['Der Kontrollpunkt', 'Hier beginnt dein Besuch. Am Tisch liegt Schutzausrüstung, im blauen Container steht ein Labor. Und du hast ein Dosimeter dabei. Es misst die Strahlung dort, wo du stehst.', [[-30, 24, 140], [0, 0, 104]], 'nod'],
    ['Messstellen', 'Die blauen Ringe sind Messstellen. Tipp sie an, dann öffnet sich links ein kleines Labor. Unten wechselst du zwischen der Totale und dem Gehen. Und oben links stellst du ein, wie lange der Unfall her ist.', [[-120, 210, 230], [10, 0, 10]], 'joyHop']];
  let ii = 0; const hin = $('#hinweis');
  function introZeigen() { const [t, x, k, g] = INTRO[ii]; $('#hin-l').textContent = t; $('#hin-t').textContent = x; $('#hin-n').textContent = (ii + 1) + ' von ' + INTRO.length; $('#hin-w').textContent = ii === INTRO.length - 1 ? 'Los geht’s' : 'Weiter';
    hin.hidden = false; kameraFlug(k[0], k[1], ii ? 1.8 : 0.01); flouIntro?.act(g); }
  let flouIntro = null; try { if (window.Wolke) flouIntro = window.Wolke($('#hin-f'), { char: 'wolke' }); } catch (e) {}
  $('#hin-w').onclick = () => { ii++; if (ii >= INTRO.length) introEnde(); else introZeigen(); };
  $('#hin-x').onclick = () => introEnde();
  function introEnde() { hin.hidden = true; SPEICHER.intro = 1; sichern(); document.body.classList.add('ready'); kameraFlug([-120, 210, 230], [10, 0, 10], 1.2); }

  /* ---------------- Kontur (wie die Labore) */
  const rtColor = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  const normalMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.2 }, uInk: { value: new THREE.Color(0x3f3c38) }, uN: { value: 0.5 }, uF: { value: 900 }, uFog: { value: new THREE.Vector2(140, 420) } },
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
  function groesse() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); rtColor.setSize(w * PR, h * PR); rtNormal.setSize(w * PR, h * PR); post.uniforms.uRes.value.set(w * PR, h * PR);
    cam.aspect = w / h; cam.near = modus === 'gehen' ? 0.3 : 1; cam.far = 900; cam.fov = modus === 'gehen' ? (w < 700 ? 70 : 60) : 46;
    /* Blick frei vom Seitenblatt: die Mitte rückt nach rechts (oder unten) */
    const ui = $('#ui'), zu = ui.classList.contains('zu'); if (w > 700 && !zu) cam.setViewOffset(w, h, -(ui.offsetWidth - 40) / 2, 0, w, h); else if (!zu && modus === 'totale') cam.setViewOffset(w, h, 0, -Math.min(ui.offsetHeight, h * 0.6) / 2.4, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix(); post.uniforms.uN.value = cam.near; post.uniforms.uF.value = cam.far; post.uniforms.uW.value = Math.min(1.5, 1.05 * PR); }
  addEventListener('resize', groesse);

  /* ---------------- Schleife */
  const clock = new THREE.Clock(); let lt = 0;
  const _p = new THREE.Vector3();
  function schritt(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt / t.dur; t.fn(Math.min(1, t.t)); if (t.t >= 1) { tweens.splice(i, 1); t.done?.(); } }
    if (modus === 'gehen' && gehenBereit && !tweens.length) gehSchritt(dt); else if (modus === 'gehen' && gehenBereit) { cam.position.set(du.x, hoehe(du.x, du.z) + 1.7, du.z); cam.rotation.set(du.pitch, du.yaw, 0, 'YXZ'); }
    if (modus === 'totale' && ctl.enabled) { ctl.update(); ctl.target.x = cl(ctl.target.x, -H, H); ctl.target.z = cl(ctl.target.z, -H, H); ctl.target.y = 0; }
    lt += dt; anemo.rotation.y += dt * (2 + Math.sin(lt * 0.3)); fahne.rotation.y = 2.36 + 0.2 * Math.sin(lt * 0.7); radRing.rotation.z = Math.sin(lt * 0.15) * 0.02; gondeln.forEach((gd, i) => gd.rotation.z = -radRing.rotation.z + Math.sin(lt * 1.3 + i) * 0.05);
    tiereSchritt(dt); wolkeSchritt(dt); dosiSchritt(dt); stationen.schritt?.(dt);
    const puls = 1 + 0.08 * Math.sin(lt * 3); ringe.forEach(r => { const g = r.parent; r.scale.setScalar(puls * (modus === 'gehen' ? 0.45 : 1)); r.material.opacity = modus === 'gehen' ? cl((Math.hypot(g.position.x - du.x, g.position.z - du.z) - 4) / 10, 0, 0.9) : 0.9; });
    duMarke.visible = modus === 'totale'; duMarke.position.set(du.x, hoehe(du.x, du.z), du.z); zielRing.visible = zielRing.visible && modus === 'gehen' && !!du.ziel;
    /* Dunst: in der Totale weit weg, beim Gehen näher */
    { const d = modus === 'gehen' ? 0 : cam.position.distanceTo(ctl.target); scene.fog.near = modus === 'gehen' ? 120 : d * 0.9 + 60; scene.fog.far = modus === 'gehen' ? 380 : d * 2.6 + 200; post.uniforms.uFog.value.set(scene.fog.near, scene.fog.far); }
    /* Sonne und Schatten folgen dem Blick */
    const z = modus === 'gehen' ? _p.set(du.x, 0, du.z) : ctl.target; sun.target.position.copy(z); sun.position.copy(z).add(_p.set(-60, 120, 40)); const e = modus === 'gehen' ? 70 : 170;
    if (sun.shadow.camera.right !== e) { Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e }); sun.shadow.camera.updateProjectionMatrix(); }
    /* Beschriftungen */
    const W = innerWidth, Hh = innerHeight;
    S.forEach(st => { _p.set(st.pos[0], hoehe(st.pos[0], st.pos[1]) + (modus === 'gehen' ? 3 : 4), st.pos[1]); const d = _p.distanceTo(cam.position); _p.project(cam);
      const sicht = _p.z < 1 && Math.abs(_p.x) < 1.1 && Math.abs(_p.y) < 1.1 && (modus === 'totale' || d < 110); st.el.style.display = sicht ? '' : 'none';
      st.sx = (_p.x + 1) / 2 * W; st.sy = (1 - _p.y) / 2 * Hh; st.sicht = sicht; });
    /* Schilder weichen einander nach oben aus */
    const sicht = S.filter(s => s.sicht).sort((a, b) => b.sy - a.sy), fest = [];
    for (const st of sicht) { const w = st.el.offsetWidth || 120, hh = (st.el.offsetHeight || 30) + 6; let y = st.sy;
      for (let k = 0; k < 6; k++) { const xs = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, st.sx)), hit = fest.find(f => Math.abs(f.x - xs) < (f.w + w) / 2 + 4 && Math.abs(f.y - y) < hh); if (!hit) break; y = hit.y - hh; }
      /* am Bildrand einrücken, damit kein Schild abgeschnitten ist */
      const x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, st.sx));
      fest.push({ x, y, w }); st.el.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px) translate(-50%,-100%)'; }
    fahnen.forEach(f => { _p.set(f.x, hoehe(f.x, f.z) + 2.9, f.z); _p.project(cam); const s = _p.z < 1 && Math.abs(_p.x) < 1.1 && Math.abs(_p.y) < 1.1; f.el.style.display = s ? '' : 'none';
      if (s) f.el.style.transform = 'translate(' + ((_p.x + 1) / 2 * W).toFixed(0) + 'px,' + ((1 - _p.y) / 2 * Hh).toFixed(0) + 'px) translate(-50%,-100%)'; });
  }
  function frame() { const dt = Math.min(clock.getDelta(), 0.05); schritt(dt); render(); requestAnimationFrame(frame); }

  /* ---------------- los */
  bodenFarben(T); setZeit(zi); groesse(); zeigeUebersicht();
  if (SPEICHER.intro) { document.body.classList.add('ready'); } else { ii = 0; introZeigen(); }
  requestAnimationFrame(frame);
  window.__zone = { api, setModus, oeffne: id => oeffne(S.find(s => s.id === id)), kameraFlug, schritt, render, du, setZeit, intro: () => { ii = 0; introZeigen(); }, get T() { return T; } };
  return window.__zone;
}
