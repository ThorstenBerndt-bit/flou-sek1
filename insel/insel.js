/* Die Fundbüro-Insel (Sek I, Klasse 5/6, Dauermagnete): offene Umgebung. Konzept dm5, Abschnitt 5.
   Eine kleine runde Insel, frei begehbar (Totale und Gehen). Werkzeuge: Hand, Magnetstab, Schaufel. Dazu der selbst gebaute Kompass.
   Gerüst wie die Sperrzone (zone/zone.js): Toon-Shading mit Kontur, Modellgrößen (Kurslinie, Erdmagnet) flach ohne Kontur.
   Physik: modell.js. Orte mit Seitenblatt-Laboren und Aufträge: orte.js. Fotopunkte: fotopunkte.js.
   Orientierung (stiller Startflug, Zeile oben, Ortsleiste mit vier Abschnitten, Dreischritt, Flou unten rechts, Werkzeugkasten, Schublade am Handy): ../stadt/orientierung.js.
   1 Einheit = 1 m, Norden ist −z. Die Sonne steht mittags im Süden, alle Schatten zeigen nach Norden. */
import { kueste } from './kueste.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { C, rbox, rcyl, kugel, stab, setStab, mat, toon, canvasTex } from '../stadt/lab-core.js';
import * as M from './modell.js';
import { baueOrte } from './orte.js';
import { FOTOPUNKTE } from './fotopunkte.js';
import { polaroids, polaroidCanvas, POLAROID_SEITE } from '../stadt/polaroid.js';
import { orientierung } from '../stadt/orientierung.js';

const $ = s => document.querySelector(s);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = e => 1 - Math.pow(1 - cl(e, 0, 1), 3);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sek1-insel-v1';
const SP = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(SP)); } catch (e) {} };

/* ------------------------------------------------------------------ Farben (Palette laut Konzept) */
const F = { sand: 0xf6e2ba, sandNass: 0xe3c992, gras: 0xb4d07e, gras2: 0x8fbb62, wasser: 0x9cc3e6, tief: 0x4a97f2, holz: 0xb89a74, holzD: 0x8a6a4a,
  fels: 0x77716a, eisen: 0x5a5650, rost: 0xb0683c, metall: 0xb8bcc4, alu: 0xfbf6ef, kupfer: 0xc98a4b, glas: 0x9cc3e6, weiss: 0xffffff, creme: 0xf8f4ef,
  pflaster: 0xd8d1c7, palme: 0x5fa548, palme2: 0x3f8a55, nebel: 0xe6e8ec };

/* ------------------------------------------------------------------ Gelände */
const PLAETZE = [{ x: 0, z: 48, r: 9 }, { x: 0, z: -38, r: 8 }, { x: 42, z: 7, r: 15 }, { x: -44, z: -12, r: 6 }];
function hRoh(x, z) {
  const r = Math.hypot(x, z); let h = 3 * (1 - (r / 60) ** 2);
  const innen = 1 - sm(40, 50, r);
  h += innen * (0.55 * Math.sin(x * 0.21 + 1.1) * Math.cos(z * 0.17) + 0.35 * Math.sin((x - z) * 0.11));
  h += 3.4 * Math.exp(-((x) ** 2 + (z + 46) ** 2) / 160);
  /* weich auf −2,6 m auslaufen lassen (kein Knick, sonst zeichnet die Kontur eine Linie ins Wasser) */
  return h > -1 ? h : -1 - 1.6 * (1 - Math.exp((h + 1) / 1.6));
}
const PH = PLAETZE.map(p => hRoh(p.x, p.z));
function hoehe(x, z) {
  let h = hRoh(x, z);
  PLAETZE.forEach((p, i) => { const k = 1 - sm(p.r * 0.7, p.r, Math.hypot(x - p.x, z - p.z)); if (k > 0) h = lerp(h, Math.max(PH[i], 0.4), k); });
  return h;
}
/* Untergrund: Sand (graben möglich), Gras, Pflaster, Kies */
function boden(x, z) {
  if (Math.hypot(x, z + 38) < 6.5) return 'pflaster';
  if (x > 31 && x < 54 && z > -5 && z < 19) return 'kies';
  if (Math.hypot(x, z - 49) < 6) return 'holz';
  if (Math.hypot(x, z + 45) < 14 || Math.hypot(x + 44, z + 12) < 11) return 'gras';
  return 'sand';
}
const grasFleck = (x, z) => { const r = Math.hypot(x, z); if (r > 44) return 0; const n = Math.sin(x * 0.19 + 2) * Math.cos(z * 0.23 - 1) + 0.6 * Math.sin((x + z) * 0.09); return Math.hypot(x, z + 4) < 22 ? 0 : sm(0.55, 0.95, n) * (1 - sm(36, 44, r)); };

export default function start() {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!window.__probe });
  const PR = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(PR);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const HIMMEL = canvasTex(4, 256, (g, W, Hh) => { const r = g.createLinearGradient(0, 0, 0, Hh); r.addColorStop(0, '#d6e3f3'); r.addColorStop(0.6, '#eef3fb'); r.addColorStop(1, '#f6f1ea'); g.fillStyle = r; g.fillRect(0, 0, W, Hh); });
  const NEBELFARBE = new THREE.Color(F.nebel);
  scene.background = HIMMEL; scene.fog = new THREE.Fog(0xeef3fb, 60, 220);
  const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 900);
  const hemi = new THREE.HemisphereLight(0xf2f7ff, 0xead9b8, 1.7), sun = new THREE.DirectionalLight(0xfff0d2, 1.9);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.intensity = 0.45;
  scene.add(hemi, sun, sun.target);
  const SONNE = new THREE.Vector3(26, 72, 52);   /* Mittag: Sonne im Süden (+z), Schatten nach Norden */

  /* ---------------- Boden und Wasser */
  const SEG = 150, geo = new THREE.PlaneGeometry(170, 170, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, lerp(hoehe(x, z), -2.9, sm(66, 84, Math.max(Math.abs(x), Math.abs(z))))); }   /* Rand sanft unter den Meeresgrund: keine Konturlinie am Ende des Geländes */
  geo.computeVertexNormals();
  { const farben = new Float32Array(pos.count * 3), c = new THREE.Color(), d = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i), b = boden(x, z), n = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.6);
      c.setHex(F.sand).lerp(d.setHex(F.sandNass), 0.25 * n);
      if (y < 0.35) c.setHex(F.sandNass);
      if (b === 'gras') c.setHex(F.gras).lerp(d.setHex(F.gras2), n * 0.6);
      else if (b === 'pflaster' || b === 'kies') c.setHex(F.pflaster).lerp(d.setHex(F.sandNass), n * 0.4);
      else { const g = grasFleck(x, z); if (g > 0) c.lerp(d.setHex(F.gras), g * 0.85); }
      farben[i * 3] = c.r; farben[i * 3 + 1] = c.g; farben[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3)); }
  const bodenMesh = new THREE.Mesh(geo, toon({ vertexColors: true })); bodenMesh.receiveShadow = true; scene.add(bodenMesh);
  { const g2 = new THREE.CircleGeometry(840, 64);   /* rund und innerhalb der Sichtweite (900): kein Rand, der als Linie im Himmel erscheint */ g2.rotateX(-Math.PI / 2); const grund = new THREE.Mesh(g2, toon({ color: F.sandNass })); grund.position.y = -2.64; scene.add(grund); }   /* knapp unter dem Geländerand: nicht in einer Ebene, sonst flackert die Kontur als Linie */

  /* ---------------- Bausteine */
  const welt = new THREE.Group(); scene.add(welt);
  const auf = (o, x, z, dy = 0) => { o.position.set(x, hoehe(x, z) + dy, z); welt.add(o); return o; };
  const COLL = [];       /* Kreise, durch die man nicht gehen kann */
  const WAENDE = [];     /* Strecken (Zaun) */
  const block = (w, h, d, farbe, r = 0.08) => { const g = new THREE.Group(), m = rbox(w, h, d, farbe, r); m.position.y = h / 2; g.add(m); return g; };   /* Ursprung unten */
  function schildTex(zeilen, o = {}) { return canvasTex(o.w || 512, o.h || 256, (g, W, Hh) => { g.fillStyle = o.bg || '#f8f4ef'; g.beginPath(); g.roundRect(6, 6, W - 12, Hh - 12, 28); g.fill(); g.lineWidth = 10; g.strokeStyle = '#3f3c38'; g.stroke();
    g.fillStyle = o.ink || '#3f3c38'; g.textAlign = 'center'; g.textBaseline = 'middle'; const fs = o.fs || 64; g.font = '800 ' + fs + 'px Figtree, sans-serif'; zeilen.forEach((t, i) => g.fillText(t, W / 2, Hh / 2 + (i - (zeilen.length - 1) / 2) * fs * 1.15)); }); }
  function tafelFlaeche(w, h, tex) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: tex })); m.receiveShadow = true; return m; }
  function palme(x, z, s = 1, neig = 0.3) {
    const g = new THREE.Group(), r = M.rng(Math.round(x * 31 + z * 7)); let p = [0, 0, 0]; const a = r() * 6.28;
    for (let i = 0; i < 6; i++) { const q = [p[0] + Math.cos(a) * neig * i * 0.18, p[1] + 1.15, p[2] + Math.sin(a) * neig * i * 0.18]; g.add(stab(p, q, 0.17 - i * 0.012, i % 2 ? F.holz : F.holzD)); p = q; }
    for (let i = 0; i < 9; i++) { const b = i / 9 * 6.28 + r() * 0.4; const bl = new THREE.Mesh(new THREE.ConeGeometry(0.62, 3.9, 4), toon({ color: i % 2 ? F.palme : F.palme2 }));
      bl.geometry.translate(0, 1.95, 0); bl.scale.set(1, 1, 0.25); bl.position.set(...p); bl.rotation.set(0, -b, 0); bl.rotateZ(-1.15 - r() * 0.3); bl.castShadow = true; g.add(bl); }
    const k = kugel(0.32, F.holzD); k.position.set(p[0], p[1] - 0.2, p[2]); g.add(k);
    g.scale.setScalar(s); auf(g, x, z); COLL.push({ x, z, r: 0.5 }); return g;
  }
  function busch(x, z, s = 1) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * s, 0), toon({ color: F.palme })); b.position.y = 0.5 * s; b.castShadow = true; const g = new THREE.Group(); g.add(b); auf(g, x, z); return g; }
  function stein(x, z, s, farbe = F.fels) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), toon({ color: farbe })); m.scale.y = 0.6; m.rotation.y = x; m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); m.position.y = s * 0.25; auf(g, x, z); return g; }

  /* ---------------- Fundbüro am Steg */
  const buero = new THREE.Group(); auf(buero, 0, 50);
  const tafelTex = { c: null, t: null };
  const kisteAn = new THREE.Group(), kisteNicht = new THREE.Group();
  { const g = buero;
    const boden_ = block(7, 0.25, 5.6, F.holz, 0.04); boden_.position.y = 0; g.add(boden_);
    const rueck = block(6, 3.1, 0.25, F.holz); rueck.position.set(0, 0.25, 2.3); g.add(rueck);
    for (const s of [-1, 1]) { const w = block(0.25, 3.1, 4.4, F.holz); w.position.set(s * 2.9, 0.25, 0.25); g.add(w); }
    const tresen = block(5.4, 1.1, 0.7, F.holzD, 0.06); tresen.position.set(0, 0.25, -1.9); g.add(tresen);
    const platte = rbox(5.8, 0.12, 0.95, F.holz, 0.03); platte.position.set(0, 1.42, -1.9); g.add(platte);
    for (const s of [-1, 1]) { const p = rcyl(0.12, 3.4, F.holzD, 0.03); p.position.set(s * 2.9, 1.95, -2.1); g.add(p); }
    const dach = rbox(7.2, 0.28, 5.8, F.rost, 0.06); dach.position.set(0, 3.55, 0.2); dach.rotation.x = -0.08; g.add(dach);
    const sch = tafelFlaeche(3.4, 0.7, schildTex(['Fundbüro'], { w: 512, h: 110, fs: 70 })); sch.position.set(0, 3.0, -2.14); sch.rotation.y = Math.PI; g.add(sch);
    /* Regal mit Flaschenpost an der Rückwand */
    const regal = rbox(2.4, 0.08, 0.45, F.holzD, 0.02); regal.position.set(-1.4, 1.9, 2.0); g.add(regal);
    for (let i = 0; i < 5; i++) { const f = new THREE.Group(); const k = rcyl(0.09, 0.42, F.glas, 0.02); k.material = toon({ color: F.glas, transparent: true, opacity: 0.75 }); f.add(k); const h = rcyl(0.04, 0.16, F.glas, 0.01); h.position.y = 0.28; f.add(h); const kk = rcyl(0.045, 0.06, F.holzD, 0.01); kk.position.y = 0.38; f.add(kk);
      const z_ = rbox(0.1, 0.2, 0.02, F.creme, 0.01); z_.position.y = 0.0; f.add(z_); f.position.set(-2.3 + i * 0.45, 2.15, 2.0); g.add(f); }
    /* Tafel mit der Fundliste */
    const t = canvasTex(512, 640, () => {}); tafelTex.t = t;
    const tf = tafelFlaeche(2.2, 2.75, t); const rahmen = rbox(2.4, 2.95, 0.12, F.holzD, 0.03); const tg = new THREE.Group(); rahmen.position.z = 0.07; tg.add(rahmen); tf.position.z = -0.0; tg.add(tf);
    for (const s of [-1, 1]) tg.add(stab([s * 1.0, -2.6, 0.1], [s * 1.0, -1.2, 0.1], 0.06, F.holzD)); tg.position.set(4.6, 2.85, -1.2); tg.rotation.set(0, -2.72, 0); g.add(tg);
    /* zwei große Kisten vor dem Tresen */
    for (const [k, x, txt] of [[kisteAn, 2, 'wird angezogen'], [kisteNicht, -2, 'wird nicht angezogen']]) {
      const b = block(1.8, 0.85, 1.2, F.holz, 0.05); k.add(b); const inn = block(1.6, 0.1, 1.0, F.holzD, 0.02); inn.position.y = 0.72; k.add(inn);
      const s = tafelFlaeche(1.7, 0.42, schildTex([txt], { w: 600, h: 150, fs: 54 })); s.position.set(0, 0.45, -0.61); s.rotation.y = Math.PI; k.add(s);
      k.position.set(x, 0.25, -3.4); g.add(k); }
    /* Steg ins Wasser nach Süden */
    for (let i = 0; i < 14; i++) { const b = rbox(2.2, 0.12, 0.85, i % 2 ? F.holz : 0xc4a882, 0.02); b.position.set(3.8, 0.35 - Math.max(0, hoehe(3.8, 53 + i) - 0) * 0, 3.6 + i * 0.95); b.position.y = Math.max(0.5, hoehe(3.8, 53.6 + i * 0.95)) - hoehe(0, 50) + 0.35; g.add(b); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const p = rcyl(0.1, 2.4, F.holzD, 0.02); p.position.set(3.8 + s * 1.05, -0.9, 4.2 + i * 3); g.add(p); }
    COLL.push({ x: 0, z: 51.5, r: 3.3 }, { x: -2.9, z: 50, r: 1.5 }, { x: 2.9, z: 50, r: 1.5 }, { x: -2, z: 46.6, r: 1.1 }, { x: 2, z: 46.6, r: 1.1 }, { x: 4.6, z: 48.8, r: 0.9 }); }
  function tafelZeichnen(liste) {
    const t = tafelTex.t, g = t.image.getContext('2d'), W = t.image.width, Hh = t.image.height;
    g.fillStyle = '#3f3c38'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#f8f4ef'; g.font = '800 46px Figtree, sans-serif'; g.textAlign = 'left'; g.fillText('Fundliste', 28, 64);
    g.font = '700 26px Figtree, sans-serif'; g.globalAlpha = 0.75; g.fillText('Gegenstand', 28, 112); g.fillText('Stoff', 300, 112); g.fillText('an?', 430, 112); g.globalAlpha = 1;
    g.fillRect(28, 124, W - 56, 3);
    liste.slice(-13).forEach((z, i) => { const y = 160 + i * 36; g.font = '700 25px Figtree, sans-serif'; g.fillText(z[0].length > 19 ? z[0].slice(0, 18) + '…' : z[0], 28, y); g.fillText(z[1], 300, y); g.fillText(z[2] ? 'ja' : 'nein', 430, y); });
    if (!liste.length) { g.globalAlpha = 0.6; g.font = '700 28px Figtree, sans-serif'; g.fillText('Noch nichts einsortiert.', 28, 170); g.globalAlpha = 1; }
    t.needsUpdate = true;
  }

  /* ---------------- Fundstücke */
  const S_FUND = 2.5;   /* Fundstücke sind bewusst vergrößert, damit man sie aus Augenhöhe sieht */
  const glasMat = () => toon({ color: F.glas, transparent: true, opacity: 0.5 });
  function fundMesh(st) {
    const g = new THREE.Group(), f = st.form, fc = st.farbe === 'kupfer' ? F.kupfer : st.farbe === 'messing' ? F.kupfer : st.farbe === 'alu' ? F.alu : st.farbe === 'stein' ? F.fels : st.stoff === 'eisen' ? F.eisen : F.metall;
    const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
    if (f === 'nagel') { const s = stab([-0.045, 0.006, 0], [0.045, 0.006, 0], 0.005, fc); g.add(s); const k = rcyl(0.011, 0.004, fc, 0.002); k.rotation.z = Math.PI / 2; add(k, -0.046, 0.006, 0); }
    else if (f === 'ring') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 24), mat(fc)); r.rotation.x = Math.PI / 2; add(r, 0, 0.004); }
    else if (f === 'dose') { const d = rcyl(0.032, 0.085, fc, 0.006); d.rotation.z = Math.PI / 2; add(d, 0, 0.032); if (st.farbe === 'alu') { const b = rcyl(0.0325, 0.03, F.metall, 0.004); b.rotation.z = Math.PI / 2; add(b, 0, 0.032); } }
    else if (f === 'hufeisen') { const h = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 8, 20, Math.PI * 1.25), mat(fc)); h.rotation.x = -Math.PI / 2; h.rotation.z = -0.4; add(h, 0, 0.008); }
    else if (f === 'haken') { const h = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0025, 6, 16, Math.PI * 1.2), mat(fc)); h.rotation.x = -Math.PI / 2; add(h, 0, 0.003); g.add(stab([0.014, 0.003, 0], [0.014, 0.003, -0.05], 0.0025, fc)); }
    else if (f === 'kronkorken') { add(rcyl(0.015, 0.006, fc, 0.002), 0, 0.003); }
    else if (f === 'muenze') { add(rcyl(0.011, 0.003, fc, 0.001), 0, 0.0015); }
    else if (f === 'rohr') { const r = rcyl(0.011, 0.24, fc, 0.003); r.rotation.z = Math.PI / 2; add(r, 0, 0.011); }
    else if (f === 'murmel') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), st.farbe === 'stein' ? mat(F.fels) : glasMat()); m.castShadow = true; add(m, 0, 0.012); }
    else if (f === 'holz') { const r = rcyl(0.035, 0.42, F.holz, 0.01); r.rotation.z = Math.PI / 2; r.rotation.y = 0.3; add(r, 0, 0.03); g.add(stab([0.05, 0.03, 0], [0.1, 0.06, 0.06], 0.01, F.holz)); }
    else if (f === 'latsche') { add(rbox(0.1, 0.012, 0.26, F.sand, 0.005), 0, 0.006); const r = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 14, Math.PI), mat(F.weiss)); r.rotation.y = Math.PI / 2; add(r, 0, 0.012, -0.05); }
    else if (f === 'spielschaufel') { g.add(stab([0, 0.01, -0.1], [0, 0.01, 0.06], 0.008, F.weiss)); add(rbox(0.07, 0.01, 0.08, F.weiss, 0.004), 0, 0.008, 0.1); }
    else if (f === 'schrauben') { add(rbox(0.12, 0.008, 0.016, fc, 0.003), 0, 0.005); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.005, 6, 14, Math.PI * 1.5), mat(fc)); r.rotation.x = -Math.PI / 2; add(r, s * 0.065, 0.005); } }
    else if (f === 'kette') { for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 16), mat(fc)); r.scale.x = 1.5; r.rotation.x = i ? 0 : Math.PI / 2; add(r, i * 0.035, 0.01 + i * 0.01); } }
    else if (f === 'klammer') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0012, 6, 16), mat(F.metall)); r.scale.x = 2.2; r.rotation.x = Math.PI / 2; add(r, 0, 0.002); }
    else if (f === 'glocke') { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(0.012 + 0.03 * t * t, 0.06 * (1 - t))); } const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat(F.kupfer)); b.castShadow = true; add(b, 0, 0); }
    g.scale.setScalar(S_FUND); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  }
  /* Zustand der Fundstücke: SP.fund[id] = {x,z} am Boden, 'rs' im Rucksack, 'an'/'nicht' einsortiert, 'tresen' */
  SP.fund = SP.fund || {}; SP.rs = SP.rs || []; SP.tafel = SP.tafel || []; SP.versteckt = SP.versteckt || {};
  const ALLE = Object.fromEntries(M.STRANDGUT.concat(M.SCHATZ).map(s => [s.id, s]));
  const FUNDE = {};    /* id → {st, g, x, z, y, haengt, vel, wackel, sichtbar} */
  function fundAnlegen(id, x, z) { const st = ALLE[id]; const g = fundMesh(st); const f = { id, st, g, x, z, y: 0, haengt: false, p: new THREE.Vector3(), v: new THREE.Vector3(), wackel: 0, rot: (x * 13.7 + z * 3.1) % 6.28 };
    g.rotation.y = f.rot; welt.add(g); FUNDE[id] = f; fundSetzen(f, x, z); return f; }
  function fundSetzen(f, x, z) { f.x = x; f.z = z; f.y = Math.max(hoehe(x, z), f.st.versteckt === 'wasser' && !SP.versteckt[f.id] ? -0.3 : -9); if (f.y < -1) f.y = hoehe(x, z); f.g.position.set(x, f.y, z); f.g.visible = true; f.haengt = false; }
  const flasche = new THREE.Group();
  M.STRANDGUT.forEach(st => { const s = SP.fund[st.id]; if (s === undefined) { if (st.versteckt === 'flasche') return; const f = fundAnlegen(st.id, st.pos[0], st.pos[1]);
      if (st.versteckt === 'sand') { f.g.visible = false; f.y = hoehe(f.x, f.z) - st.tiefe; f.g.position.y = f.y; }
      if (st.versteckt === 'wasser') { f.g.visible = false; f.y = hoehe(f.x, f.z); f.g.position.y = f.y; } }
    else if (typeof s === 'object') fundAnlegen(st.id, s.x, s.z); });
  M.SCHATZ.forEach(st => { const s = SP.fund[st.id]; if (s && typeof s === 'object') fundAnlegen(st.id, s.x, s.z); });
  /* Die verkorkte Flasche mit der Büroklammer */
  const KL = M.STRANDGUT.find(s => s.id === 'klammer');
  const klammerIn = fundMesh(KL);
  { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 18), glasMat()); k.rotation.z = Math.PI / 2; k.position.y = 0.07; flasche.add(k);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.12, 14), glasMat()); h.rotation.z = Math.PI / 2; h.position.set(0.21, 0.07, 0); flasche.add(h);
    const ko = rcyl(0.027, 0.05, F.holzD, 0.01); ko.rotation.z = Math.PI / 2; ko.position.set(0.29, 0.07, 0); flasche.add(ko);
    klammerIn.scale.setScalar(2.5); klammerIn.position.set(-0.05, 0.012, 0.01); flasche.add(klammerIn);
    flasche.rotation.y = 0.5; auf(flasche, KL.pos[0], KL.pos[1]); }
  const flascheZiel = { k: SP.versteckt.klammer ? 1 : 0, v: 0, x: SP.versteckt.klammer ? 1 : 0 };
  function sichtbareFunde() { return Object.values(FUNDE).filter(f => f.g.visible || f.st.versteckt); }
  for (const [id, s] of Object.entries(SP.fund)) if (s === 'tresen') fundAnlegen(id, 0, 47.9);

  /* ---------------- Schrottplatz */
  const SCH = { x: 42, z: 7 };
  const kran = { dreh: SP.kran?.dreh ?? 3.6, aus: SP.kran?.aus ?? 6, seil: SP.kran?.seil ?? 5, hebel: false, D: { dreh: 3.6, aus: 6, seil: 5 }, haengt: [] };
  kran.D.dreh = kran.dreh; kran.D.aus = kran.aus; kran.D.seil = kran.seil;
  const kranG = new THREE.Group(), ausleger = new THREE.Group(), katze = new THREE.Group(), magnet = new THREE.Group(); let seilM;
  const TEILE = {};
  { /* Zaun mit Tor im Westen */
    const ecken = [[31, -5], [54, -5], [54, 19], [31, 19]];
    function zaunStueck(a, b) { const g = new THREE.Group(), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3));
      for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n); const p = rcyl(0.07, 2, F.eisen, 0.02); p.position.set(x, hoehe(x, z), z); g.add(p); }
      for (const y of [0.6, 1.3, 1.9]) g.add(stab([a[0], hoehe(a[0], a[1]) + y, a[1]], [b[0], hoehe(b[0], b[1]) + y, b[1]], 0.025, F.fels)); welt.add(g); WAENDE.push([a, b]); }
    zaunStueck(ecken[0], ecken[1]); zaunStueck(ecken[1], ecken[2]); zaunStueck(ecken[2], ecken[3]); zaunStueck([31, 19], [31, 9]); zaunStueck([31, 5], [31, -5]);
    /* Torflügel offen */
    for (const [z0, s] of [[9, 1], [5, -1]]) { const t = new THREE.Group(); for (const y of [0.5, 1.5]) t.add(stab([0, y, 0], [-1.9, y, 0], 0.03, F.eisen)); for (let i = 0; i <= 4; i++) t.add(stab([-i * 0.47, 0.3, 0], [-i * 0.47, 1.7, 0], 0.02, F.eisen)); t.rotation.y = s * 1.1 + (s < 0 ? Math.PI : 0); t.rotation.y = s > 0 ? -2.0 : 2.0; auf(t, 31, z0); }
    /* Warnschild am Tor: Bildzeichen, keine Wörter nötig */
    const ws = new THREE.Group(); ws.add(rcyl(0.06, 2.4, F.eisen, 0.02)); const wt = canvasTex(512, 300, (g, W, Hh) => {
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(6, 6, W - 12, Hh - 12, 26); g.fill(); g.lineWidth = 10; g.strokeStyle = '#3f3c38'; g.stroke();
      const verbot = (cx, cy, inner) => { g.lineWidth = 16; g.strokeStyle = '#de5a3c'; g.beginPath(); g.arc(cx, cy, 82, 0, 7); g.stroke(); inner(cx, cy); g.strokeStyle = '#de5a3c'; g.lineWidth = 16; g.beginPath(); g.moveTo(cx - 58, cy - 58); g.lineTo(cx + 58, cy + 58); g.stroke(); };
      verbot(140, 150, (x, y) => { g.fillStyle = '#3f3c38'; g.beginPath(); g.moveTo(x, y + 40); g.bezierCurveTo(x - 70, y - 5, x - 35, y - 60, x, y - 22); g.bezierCurveTo(x + 35, y - 60, x + 70, y - 5, x, y + 40); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x - 12, y - 10, 24, 30); });
      verbot(372, 150, (x, y) => { g.fillStyle = '#3f3c38'; g.beginPath(); g.arc(x - 12, y, 34, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 12, y, 25, 0, 7); g.fill(); g.strokeStyle = '#3f3c38'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x - 12, y - 18); g.moveTo(x - 12, y); g.lineTo(x + 2, y + 6); g.stroke(); g.fillStyle = '#3f3c38'; g.fillRect(x + 18, y - 26, 40, 56); g.fillStyle = '#ffffff'; g.fillRect(x + 18, y - 14, 40, 8); }); });
    const wsF = tafelFlaeche(1.3, 0.76, wt); wsF.position.y = 2.0; ws.add(wsF); const wsB = wsF.clone(); wsB.rotation.y = Math.PI; wsB.position.z = -0.01; ws.add(wsB); ws.rotation.y = Math.PI / 2 + Math.PI; ws.rotation.y = -Math.PI / 2; auf(ws, 30.4, 10.2); COLL.push({ x: 30.4, z: 10.2, r: 0.3 });
    /* Spind am Tor */
    const sp = new THREE.Group(); const k = block(1.0, 1.8, 0.55, F.metall, 0.05); sp.add(k); for (let i = 0; i < 3; i++) { const f = rbox(0.86, 0.5, 0.04, 0xcfd3d9, 0.02); f.position.set(0, 0.35 + i * 0.56, 0.29); sp.add(f); const gr = kugel(0.035, C.tinte); gr.position.set(0.32, 0.35 + i * 0.56, 0.33); sp.add(gr); }
    sp.rotation.y = -Math.PI / 2; auf(sp, 29.6, 3.4); COLL.push({ x: 29.6, z: 3.4, r: 0.7 });
    /* Container */
    const ct = new THREE.Group(), Cn = M.CONTAINER; const bo = block(Cn.b, 0.22, Cn.t, F.rost, 0.03); ct.add(bo);
    for (const [w, d, x, z] of [[Cn.b, 0.14, 0, -Cn.t / 2], [Cn.b, 0.14, 0, Cn.t / 2], [0.14, Cn.t, -Cn.b / 2, 0], [0.14, Cn.t, Cn.b / 2, 0]]) { const wnd = block(w, Cn.h, d, F.rost, 0.03); wnd.position.x = x; wnd.position.z = z; ct.add(wnd); }
    for (let i = 0; i < 6; i++) { const r = block(0.06, Cn.h - 0.1, Cn.t + 0.06, 0x9a5a34, 0.01); r.position.x = -Cn.b / 2 + 0.4 + i * (Cn.b - 0.8) / 5; ct.add(r); }
    auf(ct, Cn.x, Cn.z); for (const dx of [-1.4, 0, 1.4]) COLL.push({ x: Cn.x + dx, z: Cn.z, r: 1.35 });
    /* Kran: Turm, drehbarer Ausleger, Katze, Seil, Magnetplatte mit Hebel */
    const turm = new THREE.Group(); const fuss = block(2.2, 0.5, 2.2, F.eisen, 0.08); turm.add(fuss); const mast = block(0.6, 7, 0.6, F.rost, 0.05); mast.position.y = 0.5; turm.add(mast);
    for (let i = 0; i < 7; i++) turm.add(stab([-0.3, 0.6 + i, 0.31], [0.3, 1.6 + i, 0.31], 0.03, F.eisen));
    const kab = block(1.4, 1.2, 1.4, F.creme, 0.1); kab.position.y = 6.0; turm.add(kab); kranG.add(turm);
    ausleger.position.y = 7.6; const arm = rbox(0.5, 0.45, 10.5, F.rost, 0.06); arm.position.z = -4.2; ausleger.add(arm); const gg = block(1.4, 1, 1.4, F.eisen, 0.08); gg.position.set(0, -0.5, 1.9); ausleger.add(gg);
    katze.add(rbox(0.7, 0.35, 0.7, F.eisen, 0.05)); katze.position.y = -0.4; ausleger.add(katze); kranG.add(ausleger);
    const mp = rcyl(0.62, 0.32, F.eisen, 0.05); mp.position.y = 0.16; magnet.add(mp); const unterN = rcyl(0.6, 0.06, C.rot, 0.01); unterN.scale.x = 0.5; unterN.position.set(-0.3, 0.02, 0); const unterS = rcyl(0.6, 0.06, C.gruen, 0.01); unterS.scale.x = 0.5; unterS.position.set(0.3, 0.02, 0);
    magnet.add(unterN, unterS); const hb = new THREE.Group(); hb.add(stab([0, 0, 0], [0.45, 0.35, 0], 0.035, C.tinte)); const hk = kugel(0.09, C.tinte); hk.position.set(0.45, 0.35, 0); hb.add(hk); hb.position.set(0.2, 0.32, 0); magnet.add(hb); magnet.userData.hebel = hb;
    seilM = stab([0, 0, 0], [0, 1, 0], 0.025, C.tinte); scene.add(seilM); scene.add(magnet);
    kranG.position.set(M.KRAN.x, hoehe(M.KRAN.x, M.KRAN.z), M.KRAN.z); welt.add(kranG); COLL.push({ x: M.KRAN.x, z: M.KRAN.z, r: 1.5 });
    const ks = tafelFlaeche(1.3, 0.5, schildTex(['Kran'], { w: 400, h: 150, fs: 80 })); ks.position.set(0, 1.4, 1.11); kranG.add(ks);
    /* Schrottteile */
    for (const t of M.SCHROTT) { const g = new THREE.Group(); let m;
      if (t.id === 'heizung') { m = new THREE.Group(); for (let i = 0; i < 6; i++) { const r = rbox(0.18, t.h, t.d, t.farbe, 0.05); r.position.set(-t.w / 2 + 0.11 + i * (t.w - 0.22) / 5, t.h / 2, 0); m.add(r); } }
      else if (t.id === 'rahmen') { m = new THREE.Group(); const P = [[-0.6, 0.1, 0], [0.1, 0.1, 0], [0.6, 0.1, 0.2], [-0.1, 0.1, 0.25]]; for (let i = 0; i < 4; i++) m.add(stab(P[i], P[(i + 1) % 4], 0.04, t.farbe)); m.add(stab(P[0], P[2], 0.04, t.farbe)); }
      else if (t.id === 'ofenrohr' || t.id === 'kupfer') { m = new THREE.Group(); const n = t.id === 'kupfer' ? 4 : 1; for (let i = 0; i < n; i++) { const r = rcyl(t.id === 'kupfer' ? 0.06 : t.h / 2, t.w, t.farbe, 0.02); r.rotation.z = Math.PI / 2; r.position.set(0, (t.id === 'kupfer' ? 0.07 : t.h / 2) + (i > 1 ? 0.11 : 0), (i % 2) * 0.13 - 0.06); m.add(r); } }
      else if (t.id === 'felge') { m = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 24), mat(t.farbe)); r.rotation.x = Math.PI / 2; r.position.y = 0.07; m.add(r); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; m.add(stab([0, 0.07, 0], [0.3 * Math.cos(a), 0.07, 0.3 * Math.sin(a)], 0.025, t.farbe)); } }
      else if (t.id === 'leiter') { m = new THREE.Group(); for (const s of [-1, 1]) { const h = rbox(t.w, 0.06, 0.06, t.farbe, 0.02); h.position.set(0, 0.04, s * 0.2); m.add(h); } for (let i = 0; i < 7; i++) m.add(stab([-1 + i / 3, 0.04, -0.2], [-1 + i / 3, 0.04, 0.2], 0.022, t.farbe)); }
      else if (t.id === 'stuhl') { m = new THREE.Group(); const s = rbox(0.55, 0.06, 0.55, t.farbe, 0.03); s.position.y = 0.42; m.add(s); const l = rbox(0.55, 0.5, 0.06, t.farbe, 0.03); l.position.set(0, 0.7, -0.26); m.add(l); for (const [x, z] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) m.add(stab([x, 0, z], [x, 0.42, z], 0.025, t.farbe)); }
      else if (t.id === 'flaschen') { m = new THREE.Group(); const b = rbox(t.w, t.h * 0.6, t.d, F.holz, 0.03); b.position.y = t.h * 0.3; m.add(b); for (let i = 0; i < 6; i++) { const f = rcyl(0.06, 0.3, F.glas, 0.02); f.material = glasMat(); f.position.set(-0.25 + (i % 3) * 0.25, 0.3, i < 3 ? -0.12 : 0.12); m.add(f); } }
      else if (t.id === 'ballen') { m = new THREE.Group(); const b = rbox(t.w, t.h, t.d, t.farbe, 0.08); b.position.y = t.h / 2; m.add(b); for (let i = 0; i < 9; i++) { const d = rcyl(0.11, 0.05, 0xcfd3d9, 0.01); d.rotation.x = Math.PI / 2; d.position.set(-0.3 + (i % 3) * 0.3, 0.15 + Math.floor(i / 3) * 0.3, t.d / 2 + 0.01); m.add(d); } }
      else if (t.id === 'palette') { m = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = rbox(t.w, 0.035, 0.15, t.farbe, 0.01); b.position.set(0, t.h - 0.02, -t.d / 2 + 0.1 + i * (t.d - 0.2) / 4); m.add(b); } for (const x of [-0.5, 0, 0.5]) { const k = rbox(0.12, t.h - 0.04, t.d, F.holzD, 0.01); k.position.set(x, (t.h - 0.04) / 2, 0); m.add(k); } }
      else { m = rbox(t.w, t.h, t.d, t.farbe, Math.min(0.04, t.h / 3)); m.position.y = t.h / 2; }
      g.add(m); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.rotation.y = (t.x * 3.3) % 1.2;
      const s = SP.teile?.[t.id]; const x = s?.x ?? t.x, z = s?.z ?? t.z; const y0 = hoehe(x, z) + (t.auf && !s ? M.SCHROTT.find(q => q.id === t.auf).h : 0);
      const T = { t, g, x, z, y: s?.y ?? y0, vy: 0, an: false, imC: !!s?.imC, ruht: true, mit: false };
      g.position.set(x, T.y, z); welt.add(g); TEILE[t.id] = T; } }
  function kranBoden(x, z) { const Cn = M.CONTAINER; if (Math.abs(x - Cn.x) < Cn.b / 2 - 0.15 && Math.abs(z - Cn.z) < Cn.t / 2 - 0.15) return { y: hoehe(Cn.x, Cn.z) + 0.22, imC: true }; return { y: hoehe(x, z), imC: false }; }
  function kranSichern() { SP.kran = { dreh: kran.dreh, aus: kran.aus, seil: kran.seil }; SP.teile = {}; for (const T of Object.values(TEILE)) if (!T.an) SP.teile[T.t.id] = { x: T.x, z: T.z, y: T.y, imC: T.imC }; sichern(); }

  /* ---------------- Leuchtturm mit Werkstatt */
  const esseGlut = new THREE.PointLight(0xe9602b, 0, 6, 1.6); let glutT = 0; const esseM = toon({ color: F.eisen });
  { const L = new THREE.Group(); auf(L, 0, -46);
    const n = 7; for (let i = 0; i < n; i++) { const r0 = 2.1 - i * 0.13, r1 = 2.1 - (i + 1) * 0.13; const s = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 2, 32), mat(i % 2 ? C.weiss : C.rot)); s.position.y = i * 2 + 1; s.castShadow = s.receiveShadow = true; L.add(s); }
    const gal = rcyl(1.6, 0.25, F.eisen, 0.04); gal.position.y = 14.1; L.add(gal); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; L.add(stab([1.5 * Math.cos(a), 14.2, 1.5 * Math.sin(a)], [1.5 * Math.cos(a), 14.9, 1.5 * Math.sin(a)], 0.025, F.eisen)); }
    const glas = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.5, 20), toon({ color: F.glas, transparent: true, opacity: 0.55 })); glas.position.y = 15; L.add(glas);
    const lampe = kugel(0.45, C.gelb); lampe.position.y = 15; L.add(lampe); const kup = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.1, 20), mat(C.rot)); kup.position.y = 16.3; kup.castShadow = true; L.add(kup);
    const tuer = rbox(1.0, 1.9, 0.2, F.holzD, 0.05); tuer.position.set(0, 0.95, 2.05); L.add(tuer);
    COLL.push({ x: 0, z: -46, r: 2.6 });
    /* Werkstatt unter dem Vordach, davor die Windrose im Pflaster */
    const W = new THREE.Group(); auf(W, 0, -40.5);
    for (const [x, z] of [[-3.4, -0.8], [3.4, -0.8], [-3.4, 1.4], [3.4, 1.4]]) W.add(stab([x, 0, z], [x, 2.7, z], 0.08, F.holzD));
    const vd = rbox(7.6, 0.18, 3.0, F.rost, 0.04); vd.position.set(0, 2.8, 0.3); vd.rotation.x = 0.06; W.add(vd);
    const bank = block(3.2, 0.9, 1.0, F.holz, 0.04); bank.position.set(-0.6, 0, -0.2); W.add(bank); const bp = rbox(3.4, 0.1, 1.15, F.holzD, 0.02); bp.position.set(-0.6, 0.95, -0.2); W.add(bp);
    const schr = new THREE.Group(); schr.add(rbox(0.3, 0.22, 0.25, F.eisen, 0.03)); const bk = rbox(0.06, 0.2, 0.25, F.eisen, 0.02); bk.position.x = 0.2; schr.add(bk); schr.position.set(-1.9, 1.12, -0.1); W.add(schr);
    const schale = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.12, 24), mat(F.weiss)); schale.position.set(-0.2, 1.06, -0.15); W.add(schale); const wa = rcyl(0.27, 0.02, F.glas, 0.005); wa.position.set(-0.2, 1.1, -0.15); W.add(wa);
    const kork = rcyl(0.07, 0.03, F.holz, 0.01); kork.position.set(-0.2, 1.12, -0.15); W.add(kork); W.userData.kork = kork;
    const nd = rbox(0.24, 0.012, 0.02, F.metall, 0.004); nd.position.set(-0.2, 1.14, -0.15); W.add(nd); W.userData.nadel = nd;
    const box = rbox(0.3, 0.1, 0.2, F.weiss, 0.02); box.position.set(0.7, 1.05, -0.3); W.add(box); for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 4, 10), mat(F.metall)); k.position.set(0.62 + i * 0.04, 1.11, -0.3); k.rotation.x = 1.2; W.add(k); }
    const sm_ = new THREE.Group(); const s1 = rbox(0.18, 0.05, 0.05, C.rot, 0.01); s1.position.x = 0.09; const s2 = rbox(0.18, 0.05, 0.05, C.gruen, 0.01); s2.position.x = -0.09; sm_.add(s1, s2); sm_.position.set(0.3, 1.03, 0.05); sm_.rotation.y = 0.4; W.add(sm_);
    /* Amboss und Esse rechts */
    const am = new THREE.Group(); const af = rbox(0.4, 0.55, 0.35, F.holzD, 0.03); af.position.y = 0.27; am.add(af); const ak = rbox(0.75, 0.22, 0.3, F.eisen, 0.04); ak.position.y = 0.66; am.add(ak); const ah = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.35, 12), mat(F.eisen)); ah.rotation.z = Math.PI / 2; ah.position.set(0.52, 0.68, 0); am.add(ah); am.position.set(1.9, 0, -0.3); W.add(am);
    const es = new THREE.Group(); const eb = block(1.1, 0.85, 0.9, 0xb8ad9f, 0.06); es.add(eb); const glut = rbox(0.7, 0.1, 0.5, 0x3f3c38, 0.03); glut.material = esseM; glut.position.y = 0.88; es.add(glut);
    const ek = rbox(0.5, 1.6, 0.5, 0xb8ad9f, 0.05); ek.position.set(0, 1.6, 0.25); es.add(ek); es.position.set(3.0, 0, 0.6); W.add(es); esseGlut.position.set(3.0, 1.3, 0.6); W.add(esseGlut);
    COLL.push({ x: -0.6, z: -40.7, r: 1.0 }, { x: -1.9, z: -40.7, r: 0.7 }, { x: 0.8, z: -40.7, r: 0.7 }, { x: 1.9, z: -40.8, r: 0.6 }, { x: 3.0, z: -39.9, r: 0.8 });
    /* Windrose im Pflaster */
    const wr = canvasTex(512, 512, (g, Wd) => { const c = Wd / 2; g.fillStyle = '#d8d1c7'; g.fillRect(0, 0, Wd, Wd); g.strokeStyle = '#77716a'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, 236, 0, 7); g.stroke(); g.beginPath(); g.arc(c, c, 150, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2, L = i % 2 ? 120 : 200; g.fillStyle = i % 2 ? '#b8ad9f' : '#77716a'; g.beginPath(); g.moveTo(c + L * Math.cos(a), c + L * Math.sin(a)); g.lineTo(c + 22 * Math.cos(a + 1.57), c + 22 * Math.sin(a + 1.57)); g.lineTo(c + 22 * Math.cos(a - 1.57), c + 22 * Math.sin(a - 1.57)); g.fill(); }
      g.fillStyle = '#3f3c38'; g.font = '800 64px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['N', 0, -1], ['O', 1, 0], ['S', 0, 1], ['W', -1, 0]].forEach(([t, x, y]) => g.fillText(t, c + x * 196, c + y * 196)); });
    const wrm = new THREE.Mesh(new THREE.CircleGeometry(2.4, 48), toon({ map: wr })); wrm.rotation.x = -Math.PI / 2; wrm.position.set(0, hoehe(0, -35) + 0.04, -35); wrm.receiveShadow = true; scene.add(wrm);
    welt.userData.werk = W; }

  /* ---------------- Magnetfelsen */
  { const g = new THREE.Group(); const geoF = new THREE.IcosahedronGeometry(3.2, 1); const pf = geoF.attributes.position; const r = M.rng(5);
    for (let i = 0; i < pf.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pf, i); const k = 0.8 + 0.35 * Math.sin(v.x * 1.7 + v.z) * Math.cos(v.y * 1.3); v.multiplyScalar(k); v.y = v.y * 0.95 + 2.2; v.y = Math.max(v.y, 0); pf.setXYZ(i, v.x, v.y, v.z); }
    geoF.computeVertexNormals(); const fm = new THREE.Mesh(geoF, toon({ color: 0x5a5650 })); fm.castShadow = fm.receiveShadow = true; g.add(fm);
    /* rostige Nägel und ein Hufeisen kleben an zwei Stellen (den Polen des Steins) */
    const pole = [[new THREE.Vector3(2.3, 3.2, 1.0), 1], [new THREE.Vector3(-2.2, 1.4, -1.2), -1]];
    for (const [p, s] of pole) for (let i = 0; i < 7; i++) { const d = new THREE.Vector3(p.x, 0, p.z).normalize(); const q = p.clone().add(new THREE.Vector3((r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9)); const e = q.clone().add(d.clone().multiplyScalar(0.35 + r() * 0.15)).add(new THREE.Vector3(0, -0.12, 0)); g.add(stab([q.x, q.y, q.z], [e.x, e.y, e.z], 0.025, F.rost)); }
    const hf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20, Math.PI * 1.25), mat(F.rost)); hf.position.set(2.75, 2.6, 0.2); hf.rotation.set(0.2, 1.4, 1.2); g.add(hf);
    auf(g, M.FELS.x, M.FELS.z, -0.3); COLL.push({ x: M.FELS.x, z: M.FELS.z, r: 3.4 });
    stein(-39, -18, 0.6); stein(-49, -6, 0.5); stein(-46, -19, 0.4); }

  /* ---------------- Schatzfeld: Dünen, Palmen, drei Startmarken */
  { const st = new THREE.Group(); const r = M.rng(11); for (let i = 0; i < 9; i++) { const s = kugel(0.28 + r() * 0.18, i % 3 ? F.fels : 0x9a948c); s.scale.y = 0.7; const a = r() * 6.28, d = i < 6 ? 0.45 : 0.15; s.position.set(Math.cos(a) * d, i < 6 ? 0.15 : 0.45 + (i - 6) * 0.2, Math.sin(a) * d); st.add(s); }
    st.add(stab([0, 0.2, 0], [0, 2.6, 0], 0.04, F.holzD)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), toon({ color: C.weiss, side: THREE.DoubleSide })); fl.position.set(0.47, 2.3, 0); st.add(fl); const fs_ = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.16), toon({ color: C.rot, side: THREE.DoubleSide })); fs_.position.set(0.47, 2.3, 0.002); st.add(fs_);
    auf(st, 0, 10); COLL.push({ x: 0, z: 10, r: 0.8 });
    const p = palme(-18, -8, 1.15, 0.5); const seil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 6, 18), mat(F.holz)); seil.rotation.x = Math.PI / 2; seil.position.y = 1.2; p.add(seil); p.add(stab([0.2, 1.2, 0.1], [0.5, 0.05, 0.6], 0.03, F.holz));
    const boot = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(-0.9, 0); sh.quadraticCurveTo(-0.9, 1.3, 0, 2.2); sh.quadraticCurveTo(0.9, 1.3, 0.9, 0); sh.closePath();
    const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false }); const bm = new THREE.Mesh(bg, mat(F.holz)); bm.rotation.x = -Math.PI / 2; bm.position.y = 0.0; bm.rotation.z = 0; bm.castShadow = true; boot.add(bm);
    for (let i = 0; i < 3; i++) { const l = rbox(1.7 - i * 0.4, 0.05, 0.08, F.holzD, 0.01); l.position.set(0, 0.25 + i * 0.25, -0.4 - i * 0.5); boot.add(l); }
    boot.rotation.set(-0.35, 0.6, 0.15); auf(boot, 20, -14, -0.2); COLL.push({ x: 20, z: -14, r: 1.4 });
    for (const [x, z, s] of [[-9, -14, 1], [12, 4, 0.9], [-26, 8, 1.1], [24, -26, 1], [-6, -24, 0.95], [30, 22, 1], [-30, -30, 1.05], [16, 34, 0.9], [-12, 30, 1], [34, -10, 0.85], [-50, 18, 0.9], [44, 30, 0.95], [-20, 40, 0.8]]) palme(x, z, s);
    for (const [x, z, s] of [[-14, -2, 0.8], [8, -10, 0.7], [-4, 16, 0.7], [18, 14, 0.9], [-24, -18, 0.8], [26, -2, 0.7], [-36, 4, 0.9], [6, 26, 0.8], [-8, -32, 0.8], [12, -30, 0.7], [36, -24, 0.8], [-28, 20, 0.6]]) busch(x, z, s);
    /* Strandgras-Büschel */
    const gr = (() => { const P = [], I = []; for (let b = 0; b < 3; b++) { const a = b / 3 * Math.PI * 2 + 0.4, ca = Math.cos(a), sa = Math.sin(a), H = [0.4, 0.32, 0.36][b], n = 4, o = P.length / 3;
        for (let i = 0; i <= n; i++) { const t = i / n, w = 0.035 * (1 - t), y = H * t, bog = 0.16 * t * t; P.push(ca * bog - sa * w, y, sa * bog + ca * w, ca * bog + sa * w, y, sa * bog - ca * w); }
        for (let i = 0; i < n; i++) { const q = o + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
    const im = new THREE.InstancedMesh(gr, toon({ color: F.palme, side: THREE.DoubleSide }), 300); im.userData.ohneKontur = true; const d = new THREE.Object3D(); let n = 0; const rr = M.rng(3);
    for (let i = 0; i < 2600 && n < 300; i++) { const x = (rr() - 0.5) * 110, z = (rr() - 0.5) * 110, rad = Math.hypot(x, z); if (rad > 47 || boden(x, z) !== 'sand' && boden(x, z) !== 'gras') continue; if (Math.hypot(x, z + 4) < 9) continue; if (grasFleck(x, z) < 0.3 && boden(x, z) !== 'gras' && rr() > 0.15) continue;
      d.position.set(x, hoehe(x, z), z); d.rotation.set((rr() - 0.5) * 0.4, rr() * 6, (rr() - 0.5) * 0.4); d.scale.setScalar(0.65 + rr() * 0.35); d.updateMatrix(); im.setMatrixAt(n++, d.matrix); }
    im.count = n; im.castShadow = false; im.receiveShadow = true; welt.add(im);
    for (const [x, z, s] of [[52, -22, 1.4], [-55, 8, 1.2], [20, 54, 1.0], [-30, -48, 1.3], [48, 28, 1.1], [-8, -57, 1.0], [56, -8, 0.9]]) stein(x, z, s, F.fels); }

  /* Palmenhaine am Rand und die Küste (kueste.js) */
  for (const [x, z, s] of [[-47, 22, 1.15], [-52, 14, 0.95], [-46, 15, 0.8], [30, -34, 1.2], [36, -30, 0.95], [27, -38, 0.85], [-22, -44, 1.1], [-27, -40, 0.9], [22, 46, 1.05], [28, 43, 0.85], [50, -14, 1.0]]) palme(x, z, s, 0.45);
  for (const [x, z, s] of [[-49, 18, 1.0], [32, -32, 1.1], [-24, -42, 0.9], [25, 44, 0.9], [-40, -28, 1.0]]) busch(x, z, s);
  const KUESTE = kueste(scene, { hoehe, toon, F, stein });

  /* ---------------- Labels, Ringe, eigene Fahne */
  const labels = $('#labels');
  const ringe = [];
  function ringMarke(x, z) { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 40), new THREE.MeshBasicMaterial({ color: C.gelb, transparent: true, opacity: 0.9, fog: false }));
    r.rotation.x = Math.PI / 2; g.add(r); g.userData.modell = true; r.userData.modell = true; g.position.set(x, hoehe(x, z) + 0.25, z); scene.add(g); ringe.push(r); return g; }
  const duMarke = new THREE.Group(); { duMarke.add(rcyl(0.45, 0.12, C.blau, 0.04)); duMarke.add(stab([0, 0, 0], [0, 3.0, 0], 0.06, C.tinte)); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), toon({ color: C.blau, side: THREE.DoubleSide })); fl.position.set(0.62, 2.6, 0); duMarke.add(fl); } scene.add(duMarke);

  /* ---------------- Kamera: Totale und Gehen */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 12; ctl.maxDistance = 240; ctl.maxPolarAngle = 1.32; ctl.minPolarAngle = 0.12; ctl.screenSpacePanning = false;
  const TOTALE_D = [[-54, 54, 116], [0, 4, 0]];   /* flach genug, dass Meer, Horizont und Himmel im Bild sind */
  /* am Handy (hochkant) weiter weg, damit die ganze Insel ins schmale Bild passt */
  const totale = () => innerWidth <= 700 ? [TOTALE_D[0].map((v, i) => TOTALE_D[1][i] + (v - TOTALE_D[1][i]) * 1.55), TOTALE_D[1]] : TOTALE_D;
  const TOTALE = totale();
  ctl.target.set(...TOTALE[1]); cam.position.set(...TOTALE[0]); ctl.update();
  let modus = 'totale';
  const du = { x: SP.du?.x ?? 0, z: SP.du?.z ?? 39, yaw: SP.du?.yaw ?? Math.PI, pitch: -0.12, ziel: null, gehT: 0 };
  const keys = {};
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,button')) { if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || e.target.closest('input,textarea')) return; } keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && modus === 'gehen') e.preventDefault(); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  /* Übergänge laufen nach Uhrzeit, nicht nach Bildern: auch auf langsamen Geräten dauern sie nicht länger */
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, t0: performance.now(), dur, fn, done }); };
  function kameraFlug(p, z, dur = 1.4, done) {
    const p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...p), t1 = new THREE.Vector3(...z);
    ctl.enabled = false; tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); ctl.target.lerpVectors(t0, t1, k); cam.lookAt(ctl.target); }, () => { ctl.enabled = modus === 'totale'; ctl.update(); done?.(); }); }
  let gehenBereit = true, autoZu = false;
  /* Seitenblatt ein- oder ausklappen (am Handy: Blatt von unten) */
  const handy = () => innerWidth <= 700;
  function blattZu(zu) { if (handy()) { OR?.schublade(zu ? 'zu' : 'halb'); return; } $('#ui').classList.toggle('zu', zu); document.body.classList.toggle('ui-zu', zu); setTimeout(groesse, 340); groesse(); }
  const blattOffen = () => handy() ? OR?.schubladeStand !== 'zu' : !$('#ui').classList.contains('zu');
  function setModus(m, sofort, ziel) {
    if (m === modus) return; if (m === 'totale' && nebel.an) { notiz('Im Nebel siehst du nur, was nah ist.'); return; }
    modus = m; document.body.classList.toggle('gehen', m === 'gehen');
    if (innerWidth <= 700) { if (m === 'gehen' && blattOffen()) { blattZu(true); autoZu = true; } else if (m === 'totale' && autoZu) { autoZu = false; if (!offen) blattZu(false); } } $('#b-tot').classList.toggle('on', m === 'totale'); $('#b-geh').classList.toggle('on', m === 'gehen');
    $('#b-tot').setAttribute('aria-pressed', m === 'totale'); $('#b-geh').setAttribute('aria-pressed', m === 'gehen');
    if (m === 'gehen') { ctl.enabled = false; const p0 = cam.position.clone(), q0 = cam.quaternion.clone(); const ziel = new THREE.Vector3(du.x, hoehe(du.x, du.z) + 1.7, du.z);
      const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(du.pitch, du.yaw, 0, 'YXZ'));
      gehenBereit = false; tween(sofort ? 0.01 : 1.4, e => { const k = ease(e); cam.position.lerpVectors(p0, ziel, k); cam.quaternion.slerpQuaternions(q0, q1, k); }, () => { gehenBereit = true; });
      if (!SP.gehtip) { SP.gehtip = 1; sichern(); flou.say(matchMedia('(pointer:coarse)').matches ? 'Zum Umsehen wischen. Zum Hingehen auf den Boden tippen. Mit „Vor“ gehst du Schritt für Schritt.' : 'Mit W A S D oder den Pfeiltasten gehen, mit der Maus ziehen zum Umsehen. Oder auf den Boden klicken.', 'look'); }
    } else { const fx = -Math.sin(du.yaw), fz = -Math.cos(du.yaw); const z = ziel || [[du.x - fx * 40 + 10, 55, du.z - fz * 40 + 20], [du.x + fx * 8, 0, du.z + fz * 8]]; kameraFlug(z[0], z[1], 1.4); panSetzen(z[1], ziel ? 60 : 30); }
    groesse(); }
  function frei(x, z) { if (hoehe(x, z) < -0.55) return false;
    for (const c of COLL) if (Math.hypot(x - c.x, z - c.z) < c.r) return false;
    for (const [a, b] of WAENDE) if (M_seg(x, z, a, b) < 0.45) return false; return true; }
  function M_seg(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; const t = cl(((px - a[0]) * dx + (pz - a[1]) * dz) / L, 0, 1); return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz); }
  const lerpWinkel = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  SP.schritte = SP.schritte || 0; let schrittRest = 0, vorHalt = null, vorSchritt = 0;
  function bewege(mx, mz) {
    if (!mx && !mz) return false; const x0 = du.x, z0 = du.z;
    if (frei(du.x + mx, du.z + mz)) { du.x += mx; du.z += mz; } else if (frei(du.x + mx, du.z)) du.x += mx; else if (frei(du.x, du.z + mz)) du.z += mz; else { du.ziel = null; return false; }
    const d = Math.hypot(du.x - x0, du.z - z0); schrittRest += d; if (schrittRest >= 1) { SP.schritte += Math.floor(schrittRest); schrittRest %= 1; schrittAnzeige(); } spurPunkt(); return d > 0;
  }
  function gehSchritt(dt) {
    let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA) s -= 1; if (keys.KeyD) s += 1;
    if (keys.ArrowLeft) du.yaw += dt * 1.8; if (keys.ArrowRight) du.yaw -= dt * 1.8;
    if (vorHalt === 'lang') f = 1;
    const v = (keys.ShiftLeft || keys.ShiftRight ? 8 : 4) * dt; let mx = 0, mz = 0;
    if (vorSchritt > 0 && !f && !s) { const st = Math.min(vorSchritt, v); vorSchritt -= st; mx = -Math.sin(du.yaw) * st; mz = -Math.cos(du.yaw) * st; du.ziel = null; }
    else if (f || s) { du.ziel = null; vorSchritt = 0; mx = (-Math.sin(du.yaw) * f + Math.cos(du.yaw) * s) * v; mz = (-Math.cos(du.yaw) * f - Math.sin(du.yaw) * s) * v; }
    else if (du.ziel) { const dx = du.ziel[0] - du.x, dz = du.ziel[1] - du.z, d = Math.hypot(dx, dz); if (d < 0.3) du.ziel = null; else { mx = dx / d * Math.min(d, v); mz = dz / d * Math.min(d, v); if (modus === 'gehen' && d > 1) du.yaw = lerpWinkel(du.yaw, Math.atan2(-dx, -dz), 0.12); } }
    const geht = bewege(mx, mz); if (!geht && vorSchritt > 0) vorSchritt = 0;
    du.gehT += geht ? dt : 0;
    if (modus === 'gehen') { cam.position.set(du.x, hoehe(du.x, du.z) + 1.7 + (geht && !RM ? Math.sin(du.gehT * 9) * 0.035 : 0), du.z); cam.rotation.set(du.pitch, du.yaw, 0, 'YXZ'); }
  }
  function schrittAnzeige() { $('#schritte-w').textContent = SP.schritte; }
  /* Zeiger */
  let zg = null; const _v = new THREE.Vector3(), _r = new THREE.Raycaster();
  function strahl(cx, cy) { const r = canvas.getBoundingClientRect(); _v.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1, 0.5); _r.setFromCamera(_v, aktivCam()); return _r; }
  function bodenTreffer(cx, cy) { const rr = strahl(cx, cy), o = rr.ray.origin, d = rr.ray.direction;
    for (let s = 0; s < 400; s += 0.25) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s; if (y < Math.max(hoehe(x, z), -0.4)) { if (Math.hypot(x, z) > 75) return null; return [x, z]; } if (s > 60) s += 0.5; } return null; }
  canvas.addEventListener('pointerdown', e => { zg = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: du.yaw, pitch: du.pitch, weit: false }; if (modus === 'gehen' && !imAll) { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} } });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !zg) { stabZiel(e.clientX, e.clientY, false); if (!imAll) canvas.style.cursor = pola.zeiger(e.clientX, e.clientY, cam, canvas, scene) ? 'pointer' : ''; }
    if (!zg) return; const dx = e.clientX - zg.x, dy = e.clientY - zg.y; if (Math.hypot(dx, dy) > 7) zg.weit = true;
    if (modus === 'gehen' && zg.weit && !imAll) { du.yaw = zg.yaw + dx * 0.006; du.pitch = cl(zg.pitch + dy * 0.004, -1.1, 0.6); } });
  canvas.addEventListener('pointerup', e => { if (!zg) return; const kurz = !zg.weit && performance.now() - zg.t < 500; zg = null; if (!kurz) return; tippen(e.clientX, e.clientY); });
  const zielRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 24), new THREE.MeshBasicMaterial({ color: C.blau, transparent: true, opacity: 0.8, fog: false })); zielRing.rotation.x = -Math.PI / 2; zielRing.userData.modell = true; zielRing.visible = false; scene.add(zielRing);
  const uRing = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 28), new THREE.MeshBasicMaterial({ color: C.lila, transparent: true, opacity: 0.9, fog: false, side: THREE.DoubleSide })); uRing.rotation.x = -Math.PI / 2; uRing.userData.modell = true; uRing.visible = false; scene.add(uRing);
  const uLabel = document.createElement('span'); uLabel.className = 'hs-u'; uLabel.setAttribute('aria-hidden', 'true'); uLabel.style.display = 'none'; $('#labels').appendChild(uLabel);
  function zielMarke(p) { zielRing.position.set(p[0], Math.max(hoehe(p[0], p[1]), 0) + 0.06, p[1]); zielRing.visible = true; }
  function hinGehen(p) { du.ziel = p; zielMarke(p); vorSchritt = 0; }

  /* ---------------- Flou (stadt/orientierung.js) und Notiz der Welt
     Flou spricht nur beim Ankommen (Vermutung), nach dem Tun (Rückblick) und am Abschnittsende (Würdigung), sonst nur auf „Flou fragen“.
     Sachliche Hinweise (Werkzeug, Rucksack, Kompass) stehen als Notiz oben in der Szene, ohne Flou. */
  let OR = null;
  const notizEl = $('#notiz'), notizT = $('#notiz-t'); let notizH = null;
  function notiz(t) { if (!t) return; notizT.textContent = t; notizEl.hidden = false; clearTimeout(notizH); notizH = setTimeout(() => { notizEl.hidden = true; }, Math.max(5500, t.length * 75)); }
  notizEl.addEventListener('click', () => { notizEl.hidden = true; });
  const flou = { say: t => notiz(t), act() {}, zu() {},
    ankommen: (t, ab) => OR?.flou.ankommen(t, ab), rueckblick: (t, ab, gut) => OR?.flou.rueckblick(t, ab, gut), wuerdigung: t => OR?.flou.wuerdigung(t) };

  /* ---------------- Werkzeuge, Magnetstab, Rucksack */
  let werkzeug = 'hand';
  const stabG = new THREE.Group(), stabStock = stab([0, 0, 0], [0, 1, 0], 0.022, F.holz); stabG.add(stabStock);
  const kopf = new THREE.Group(); { const n = rcyl(0.055, 0.05, C.rot, 0.01); n.position.y = -0.025; const s = rcyl(0.055, 0.05, C.gruen, 0.01); s.position.y = 0.025; kopf.add(n, s); const fe = stab([0, 0.05, 0], [0, 0.16, 0], 0.006, C.tinte); kopf.add(fe); } stabG.add(kopf);
  stabG.visible = false; scene.add(stabG);
  const stabZ = { x: 0, z: 0, y: 0, dip: S0(), ziel: null, hatZiel: false, last: 0 };
  function S0() { return { x: 0, v: 0 }; }
  const haengen = [];   /* Fundstücke am Magnetstab */
  function stabZiel(cx, cy, tipp) { if (werkzeug !== 'stab' || modus !== 'gehen' || imAll) return false; const p = bodenTreffer(cx, cy); if (!p) return false; const d = Math.hypot(p[0] - du.x, p[1] - du.z);
    if (d > 2.5) { if (!tipp) { const k = 2.5 / d; stabZ.ziel = [du.x + (p[0] - du.x) * k, du.z + (p[1] - du.z) * k]; stabZ.last = performance.now(); } return false; }
    stabZ.ziel = p; stabZ.last = performance.now(); return true; }
  function rucksackPlatz() { return 6 - SP.rs.length; }
  function inRucksack(id) { if (rucksackPlatz() <= 0) { flou.say('Dein Rucksack ist voll. Bring die Sachen ins Fundbüro.', 'look'); return false; }
    const f = FUNDE[id]; if (f) { welt.remove(f.g); delete FUNDE[id]; } SP.rs.push(id); SP.fund[id] = 'rs'; sichern(); rucksackAnzeige(); return true; }
  function ausRucksack(id, x, z) { SP.rs = SP.rs.filter(r => r !== id); SP.fund[id] = { x, z }; sichern(); const f = fundAnlegen(id, x, z); rucksackAnzeige(); return f; }
  function hinlegen(id) { const fx = -Math.sin(du.yaw), fz = -Math.cos(du.yaw); const x = du.x + fx * 1.2 + (Math.random() - 0.5) * 0.4, z = du.z + fz * 1.2 + (Math.random() - 0.5) * 0.4; ausRucksack(id, x, z); flou.say(ALLE[id].name + ' liegt jetzt vor dir.', 'nod'); }
  function rucksackAnzeige() { $('#b-rs').textContent = 'Rucksack ' + SP.rs.length + '/6'; $('#b-rs2').textContent = 'Rucksack ' + SP.rs.length + '/6'; const l = $('#rs-l'); if (!l) return; l.innerHTML = '';
    if (!SP.rs.length) l.innerHTML = '<li class="leer">Noch leer. Heb etwas mit der Hand auf oder hol es mit dem Magnetstab.</li>';
    SP.rs.forEach(id => { const li = document.createElement('li'); li.innerHTML = '<span>' + ALLE[id].name + '</span>'; const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = 'Hinlegen'; b.onclick = () => { hinlegen(id); }; li.appendChild(b); l.appendChild(li); });
    orte?.rucksack?.(); }
  function setWerkzeug(w) {
    if (imAll) return; if (w !== 'stab' && haengen.length) abfallen();
    werkzeug = w; ['hand', 'stab', 'schaufel'].forEach(k => { const b = $('#w-' + k); b.classList.toggle('on', k === w); b.setAttribute('aria-pressed', k === w); });
    stabG.visible = w === 'stab' && modus === 'gehen';  document.body.classList.toggle('stab-an', w === 'stab');
    if ((w === 'stab' || w === 'schaufel') && modus !== 'gehen') { setModus('gehen'); }
    if ((w === 'stab' || w === 'schaufel') && innerWidth <= 700 && blattOffen()) { blattZu(true); autoZu = true; }
    if (w === 'stab') { du.pitch = Math.min(du.pitch, -0.42); if (!SP.stabtip) { SP.stabtip = 1; sichern(); flou.say('Das ist dein Magnetstab. Halte ihn über ein Fundstück. Springt es an, steckt Eisen darin. Tippen legt es in den Rucksack.', 'look'); }
      if (SP.gebaut && !SP.stoertip) { SP.stoertip = 1; sichern(); setTimeout(() => werkzeug === 'stab' && !imAll && flou.say('Schau auf deinen Kompass: Der Magnet in deiner Hand lenkt die Nadel ab. Wähl „Hand“. Dann steckt der Magnet in einer Hülle aus Eisenblech. Eisen fängt die Wirkung ab.', 'look'), 5600); } }
    if (w === 'schaufel' && !SP.schaufeltip) { SP.schaufeltip = 1; sichern(); flou.say('Mit der Schaufel gräbst du im Sand. Tippe auf eine Stelle vor dir.', 'nod'); }
  }
  function abfallen() { for (const f of haengen.splice(0)) { f.haengt = false; fundSetzen(f, f.g.position.x, f.g.position.z); SP.fund[f.id] = { x: f.x, z: f.z }; } sichern(); }
  /* Kraftsumme am Stab und Anziehen */
  let zugWert = 0, untersucht = null;
  /* Prüfliste: was mit dem Magnetstab geprüft wurde (springt an: ja/nein); Blatt am Strand und im Fundbüro */
  SP.geprueft = SP.geprueft || {};
  function geprueft(id, an) { if (SP.geprueft[id] === an) return; SP.geprueft[id] = an; sichern(); orte?.aktualisiere?.(); }
  function stabSchritt(dt) {
    const an = werkzeug === 'stab' && modus === 'gehen' && !imAll; stabG.visible = an; if (!an) { zugWert = 0; return; }
    const fx = -Math.sin(du.yaw), fz = -Math.cos(du.yaw);
    if (!stabZ.ziel || performance.now() - stabZ.last > 2500 && !matchMedia('(pointer:fine)').matches && false) stabZ.ziel = null;
    let tx, tz; if (stabZ.ziel) { const d = Math.hypot(stabZ.ziel[0] - du.x, stabZ.ziel[1] - du.z); if (d > 2.6 || (du.ziel || vorSchritt > 0 || keys.KeyW || keys.ArrowUp)) stabZ.ziel = null; }
    if (stabZ.ziel) { tx = stabZ.ziel[0]; tz = stabZ.ziel[1]; } else { tx = du.x + fx * 1.5; tz = du.z + fz * 1.5; }
    stabZ.x = lerp(stabZ.x || tx, tx, Math.min(1, dt * 10)); stabZ.z = lerp(stabZ.z || tz, tz, Math.min(1, dt * 10));
    const gy = Math.max(hoehe(stabZ.x, stabZ.z), 0.0);
    /* Zug: alle Eisenteile in der Nähe, auch verborgene; die Schatzkiste zieht nur */
    let z = 0; const kx = stabZ.x, kz = stabZ.z, ky = gy + 0.12 - stabZ.dip.x * 0.08;
    for (const f of Object.values(FUNDE)) { if (f.haengt) continue; const dy = (f.st.versteckt === 'sand' && !SP.versteckt[f.id]) ? f.st.tiefe : (f.st.versteckt === 'wasser' && !SP.versteckt[f.id]) ? Math.max(0, gy - f.y) : 0;
      const d = Math.hypot(kx - f.x, kz - f.z, Math.max(0, ky - gy) + dy); z += M.zug(f.st, d);
      if (M.springtAn(f.st, d)) anziehen(f);
      else if (!M.angezogen(f.st.stoff) && Math.hypot(kx - f.x, kz - f.z) < 0.22 && !f.wackelSperre) { f.wackel = 1; f.wackelSperre = true; if (f.g.visible) geprueft(f.id, false); }
      else if (Math.hypot(kx - f.x, kz - f.z) > 0.4) f.wackelSperre = false; }
    if (!SP.versteckt.klammer) { const p = flasche.position, d = Math.hypot(kx - p.x, kz - p.z, 0.07); z += M.zug(KL, d); if (M.springtAn(KL, d)) { SP.versteckt.klammer = 1; sichern(); flascheZiel.k = 1; flou.say('Die Büroklammer folgt deinem Magneten durch das Glas. Der Korken bleibt drauf.', 'joyHop'); verstecktPruefen(); } }
    /* vergrabene Eisenkiste: Der Stab zuckt im Umkreis von etwa 1,5 m (Konzept 5.5, Auftrag 6) */
    const kz_ = !schatz.kiste && SP.post && !SP.postGefunden ? kursZiel() : null;
    if (kz_) { const d = Math.hypot(kx - kz_[0], kz_[1] - kz, 0.5 + Math.max(0, ky - gy)); z += M.zug({ stoff: 'eisen', greif: 1.5 }, d); }
    if (schatz.kiste && !schatz.offen) { const d = Math.hypot(kx - schatz.x, kz - schatz.z, 0.25 + Math.max(0, ky - gy)); z += M.zug({ stoff: 'eisen', greif: 1.5 }, d); }
    zugWert = Math.min(1, z); M_feder(stabZ.dip, zugWert, 160, 14, dt);
    untersucht = null; let ud = 1.1; for (const f of Object.values(FUNDE)) { if (!f.g.visible || f.haengt) continue; const d = Math.hypot(kx - f.x, kz - f.z); if (d < ud) { ud = d; untersucht = f; } }
    if (!untersucht && !SP.versteckt.klammer && Math.hypot(kx - flasche.position.x, kz - flasche.position.z) < 1.1) untersucht = { id: 'flasche', st: { name: 'Flasche mit Korken' }, x: flasche.position.x, z: flasche.position.z, g: flasche };
    kopf.position.set(kx, gy + 0.12 - stabZ.dip.x * 0.08, kz);
    const hx = cam.position.x + Math.cos(du.yaw) * 0.3 + fx * 0.6, hz = cam.position.z - Math.sin(du.yaw) * 0.3 + fz * 0.6, hy = cam.position.y - 0.5;
    setStab(stabStock, [hx, hy, hz], [kx, kopf.position.y + 0.17, kz]);
    /* hängende Stücke folgen mit Feder */
    haengen.forEach((f, i) => { const ziel = new THREE.Vector3(kx + (i % 2 ? 0.05 : -0.05) * (i > 0 ? 1 : 0), kopf.position.y - 0.05 - 0.02 * i, kz + (i > 1 ? 0.05 : 0));
      f.v.addScaledVector(f.p.clone().sub(ziel), -260 * dt).multiplyScalar(Math.exp(-14 * dt)); f.p.addScaledVector(f.v, dt); f.g.position.copy(f.p); });
    const zb = $('#zug-b'); if (zb) zb.style.width = (zugWert * 100).toFixed(0) + '%';
  }
  const kursCache = {}; function kursZiel() { const k = kursCache[SP.post] ??= M.kurs(SP.post); return k?.ziel; }
  function M_feder(o, ziel, k, d, dt) { let n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; while (n--) { o.v += (-k * (o.x - ziel) - d * o.v) * h; o.x += o.v * h; } }
  function anziehen(f) { if (f.haengt) return; f.haengt = true; f.p.copy(f.g.position); if (f.st.versteckt && !SP.versteckt[f.id]) { f.p.y = Math.max(f.y, hoehe(f.x, f.z) - 0.05); f.g.visible = true; SP.versteckt[f.id] = 1; sichern();
      flou.say(f.st.versteckt === 'sand' ? 'Da kam etwas aus dem Sand. Der Magnet wirkt durch den Sand hindurch.' : 'Aus dem Wasser! Der Magnet wirkt auch durch Wasser hindurch.', 'joyHop'); verstecktPruefen(); }
    f.v.set(0, 2.5, 0); haengen.push(f); klick(); geprueft(f.id, true);
    if (!SP.anTip) { SP.anTip = 1; sichern(); setTimeout(() => flou.say('Es hängt am Magneten. Tipp irgendwo hin, dann kommt es in den Rucksack.', 'nod'), 300); } }
  function verstecktPruefen() { const n = ['schrauben', 'kette', 'klammer'].filter(k => SP.versteckt[k]).length; orte?.aktualisiere?.(); if (n === 3) orte?.bereit?.('versteckt'); }
  function klick() { try { if (!tonAn) return; actx = actx || new AudioContext(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 1400; g.gain.value = 0.08; g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.08); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.09); } catch (e) {} }
  let tonAn = false, actx = null;
  /* Tippen in der Welt */
  function tippen(cx, cy) {
    if (imAll) { const t = spriteTreffer(cx, cy, allScene); if (t) fotoOeffnen(t); return; }
    if (pola.tippe(cx, cy, cam, canvas, scene)) return; /* Polaroid getroffen (nicht verdeckt) */
    const p = bodenTreffer(cx, cy); if (!p) return;
    /* Orte: Tipp nahe am Ring öffnet das Blatt (in der Totale) */
    if (modus === 'totale') { const o = orte.liste.find(o => o.pos && Math.hypot(p[0] - o.pos[0], p[1] - o.pos[1]) < 3.2); if (o) { oeffne(o); return; } hinGehen(p); return; }
    const dDu = Math.hypot(p[0] - du.x, p[1] - du.z);
    if (werkzeug === 'stab') { if (haengen.length) { const n = haengen.length; let k = 0; for (const f of haengen.slice()) { if (rucksackPlatz() <= 0) break; haengen.splice(haengen.indexOf(f), 1); f.haengt = false; inRucksack(f.id); k++; } if (k) flou.say(k === 1 ? 'Im Rucksack.' : k + ' Stücke im Rucksack.', 'nod'); if (k < n) flou.say('Dein Rucksack ist voll. Bring die Sachen ins Fundbüro.', 'look'); return; }
      if (stabZiel(cx, cy, true)) return; hinGehen(p); return; }
    if (werkzeug === 'schaufel') { if (dDu < 3.2) { graben(p[0], p[1]); return; } hinGehen(p); return; }
    /* Hand: nächstes sichtbares Stück am Tippunkt aufheben */
    let best = null, bd = 0.9; for (const f of Object.values(FUNDE)) { if (!f.g.visible || f.haengt) continue; const d = Math.hypot(p[0] - f.x, p[1] - f.z); if (d < bd) { bd = d; best = f; } }
    if (best && Math.hypot(best.x - du.x, best.z - du.z) < 3.6) { const n = best.st.name; if (inRucksack(best.id)) { flou.say(n + ' ist im Rucksack.', 'nod'); if (SP.fund[best.id] === 'tresen') {} } return; }
    if (best) { hinGehen([best.x + (du.x - best.x) * 0.15, best.z + (du.z - best.z) * 0.15]); return; }
    if (Math.hypot(flasche.position.x - p[0], flasche.position.z - p[1]) < 0.8 && dDu < 3.6) { flou.say('Eine verkorkte Flasche. Darin liegt eine Büroklammer. Kommst du an sie heran, ohne den Korken zu ziehen?', 'look'); return; }
    hinGehen(p);
  }

  /* ---------------- Schatz, Graben, Spur */
  const schatz = { kiste: null, x: 0, z: 0, offen: false };
  const loecher = [];
  const lochMat = new THREE.MeshBasicMaterial({ color: 0xcfc6bb, transparent: true, opacity: 0.95 });
  function loch(x, z) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), toon({ color: 0xd8cdbb })); m.rotation.x = -Math.PI / 2; m.position.set(x, hoehe(x, z) + 0.03, z); welt.add(m);
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.1, 6, 20), toon({ color: F.sand })); w.rotation.x = -Math.PI / 2; w.scale.z = 0.6; w.position.set(x, hoehe(x, z) + 0.02, z); welt.add(w); loecher.push(m, w);
    while (loecher.length > 24) welt.remove(loecher.shift()); }
  function graben(x, z) {
    const b = boden(x, z); if (b !== 'sand' || hoehe(x, z) < 0.05) { flou.say(b === 'holz' ? 'Auf dem Holz kann man nicht graben.' : hoehe(x, z) < 0.05 ? 'Im Wasser kann man nicht graben.' : b === 'gras' ? 'Hier ist fester Boden mit Gras. Graben kannst du nur im Sand.' : 'Hier ist Pflaster oder Kies. Graben kannst du nur im Sand.', 'look'); return; }
    loch(x, z); klick();
    const w = FUNDE.schrauben; if (w && !SP.versteckt.schrauben && Math.hypot(w.x - x, w.z - z) < 0.9) { flou.say('Hier steckt etwas aus Eisen im Sand. Für den Auftrag holst du es ohne Graben, nur mit dem Magnetstab.', 'look'); return; }
    if (SP.vergraben && Math.hypot(SP.vergraben.x - x, SP.vergraben.z - z) < 1.5) { const id = SP.vergraben.id; SP.vergraben = null; sichern(); ausRucksack(id, x + 0.6, z); flou.say('Da ist dein vergrabenes Fundstück wieder.', 'joyHop'); orte?.aktualisiere?.(); return; }
    const k = SP.post ? M.kurs(SP.post) : null;
    if (k && !SP.postGefunden) { const d = Math.hypot(k.ziel[0] - x, k.ziel[1] - z);
      if (d < 3) { schatzHeben(k, x, z); return; }
      spurZeigen(true); flou.say('Hier ist nichts. Schau in der Totale: Die gepunktete Linie ist dein Weg, die lila Linie der Kurs. Wo bist du abgebogen?', 'sense'); orte?.aktualisiere?.(); return; }
    if (SP.rs.length) { orte?.vergraben?.(x, z); return; }
    flou.say('Hier ist nur Sand. Hol dir im Fundbüro eine Flaschenpost, dann weißt du, wo du graben musst.', 'nod');
  }
  function schatzHeben(k, x, z) {
    SP.postGefunden = 1; SP.schatzZahl = (SP.schatzZahl || 0) + 1; sichern();
    const g = new THREE.Group(); const kb = rbox(0.7, 0.4, 0.45, F.eisen, 0.04); kb.position.y = 0.2; g.add(kb); const deckel = new THREE.Group(); const dk = rbox(0.72, 0.12, 0.47, F.rost, 0.04); dk.position.set(0, 0.06, 0.225); deckel.add(dk); deckel.position.set(0, 0.4, -0.225); g.add(deckel);
    for (const s of [-1, 1]) { const b = rbox(0.06, 0.42, 0.48, F.rost, 0.01); b.position.set(s * 0.22, 0.2, 0); g.add(b); }
    g.position.set(k.ziel[0], hoehe(k.ziel[0], k.ziel[1]) - 0.5, k.ziel[1]); welt.add(g); schatz.kiste = g; schatz.x = k.ziel[0]; schatz.z = k.ziel[1]; schatz.offen = false;
    const y0 = g.position.y; tween(1.2, e => { g.position.y = y0 + 0.5 * ease(e); }, () => { tween(0.6, e => { deckel.rotation.x = -1.6 * ease(e); }, () => {
      schatz.offen = true; const it = M.SCHATZ[(k.seed - 1) % M.SCHATZ.length]; if (SP.fund[it.id] === undefined || SP.fund[it.id] === null) { if (rucksackPlatz() > 0) { SP.rs.push(it.id); SP.fund[it.id] = 'rs'; sichern(); rucksackAnzeige(); flou.say('Gefunden! In der Kiste liegt: ' + it.name + '. Es ist jetzt in deinem Rucksack. Bring es ins Fundbüro.', 'joyHop'); } else { ausRucksack(it.id, k.ziel[0] + 0.8, k.ziel[1]); flou.say('Gefunden! In der Kiste liegt: ' + it.name + '. Dein Rucksack ist voll, es liegt neben der Kiste.', 'joyHop'); } }
      else flou.say('Gefunden! Die Kiste ist leer, aber du hast den Kurs gehalten.', 'joyHop');
      orte?.bereit?.('schatz'); orte?.aktualisiere?.(); }); });
    spurZeigen(true);
  }
  /* gegangener Weg (gepunktet) und Kurslinie (Modell, lila, flach ohne Kontur) */
  SP.spur = SP.spur || []; let spurAn = false;
  const spurG = new THREE.Group(); spurG.userData.modell = true; scene.add(spurG);
  const punktGeo = new THREE.CircleGeometry(0.16, 10); punktGeo.rotateX(-Math.PI / 2); const punktMat = new THREE.MeshBasicMaterial({ color: C.tinte, transparent: true, opacity: 0.8, fog: false });
  const kursMat = new THREE.MeshBasicMaterial({ color: C.lila, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  function spurPunkt() { const k = SP.post && !SP.postGefunden ? M.kurs(SP.post) : null; if (!k) return; const s0 = M.STARTMARKEN.find(m => m.id === k.start);
    if (Math.hypot(du.x - s0.x, du.z - s0.z) < 2.5) { SP.spur = [[+du.x.toFixed(1), +du.z.toFixed(1)]]; return; }
    if (!SP.spur.length) return; const l = SP.spur[SP.spur.length - 1]; if (Math.hypot(du.x - l[0], du.z - l[1]) >= 1) { SP.spur.push([+du.x.toFixed(1), +du.z.toFixed(1)]); if (SP.spur.length > 400) SP.spur.shift(); if (SP.spur.length % 5 === 0) sichern(); if (spurAn) spurBauen(); } }
  function spurBauen() { while (spurG.children.length) spurG.remove(spurG.children[0]);
    for (const [x, z] of SP.spur) { const m = new THREE.Mesh(punktGeo, punktMat); m.position.set(x, Math.max(hoehe(x, z), 0) + 0.08, z); m.userData.modell = true; spurG.add(m); }
    const k = SP.post ? M.kurs(SP.post) : null; if (!k) return; const P = M.kursPunkte(k);
    for (let i = 0; i < 3; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az); const n = Math.ceil(L / 1.5);
      for (let j = 0; j < n; j++) { const x = lerp(ax, bx, (j + 0.5) / n), z = lerp(az, bz, (j + 0.5) / n); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, L / n * 0.9), kursMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(bx - ax, -(bz - az)); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, 0, 0); m.rotateZ(Math.atan2(-(bx - ax), -(bz - az))); m.position.set(x, Math.max(hoehe(x, z), 0) + 0.1, z); m.userData.modell = true; spurG.add(m); } }
    const zm = new THREE.Mesh(new THREE.RingGeometry(2.2, 3, 32), kursMat); zm.rotation.x = -Math.PI / 2; zm.position.set(P[3][0], hoehe(P[3][0], P[3][1]) + 0.1, P[3][1]); zm.userData.modell = true; spurG.add(zm); }
  function spurZeigen(an) { spurAn = an; spurG.visible = an; if (an) spurBauen(); orte?.aktualisiere?.(); }
  spurG.visible = false;

  /* ---------------- Fähnchen am Magnetfelsen */
  SP.fahnen = SP.fahnen || []; const fahnen = [];
  function fahneBauen(x, z) { const o = new THREE.Group(); o.add(stab([0, 0, 0], [0, 1.8, 0], 0.04, C.tinte)); const fl = rbox(0.7, 0.42, 0.04, C.lila, 0.02); fl.position.set(0.36, 1.58, 0); o.add(fl); auf(o, x, z);
    const el = document.createElement('div'); el.className = 'mf'; labels.appendChild(el); const a = M.abweichung(x, z, SP.pol || 1); el.textContent = Math.round(a) + '°'; fahnen.push({ o, el, x, z }); }
  SP.fahnen.forEach(([x, z]) => fahneBauen(x, z));
  function fahneSetzen() { if (SP.fahnen.length >= 8) { SP.fahnen.shift(); const f = fahnen.shift(); welt.remove(f.o); f.el.remove(); } SP.fahnen.push([+du.x.toFixed(1), +du.z.toFixed(1)]); sichern(); fahneBauen(du.x, du.z); orte?.aktualisiere?.(); return SP.fahnen.length; }
  function fahnenWeg() { fahnen.forEach(f => { welt.remove(f.o); f.el.remove(); }); fahnen.length = 0; SP.fahnen = []; sichern(); orte?.aktualisiere?.(); }

  /* ---------------- Nebel */
  const nebel = { an: false, k: 0 };
  function setNebel(an) { if (imAll) return; nebel.an = an; $('#b-nebel').classList.toggle('on', an); $('#b-nebel').setAttribute('aria-pressed', an); $('#b-tot').disabled = an; $('#b-tot').title = an ? 'Im Nebel siehst du nur, was nah ist.' : '';
    if (an && modus === 'totale') { setModus('gehen'); }
    if (an) { flou.say('Im Nebel siehst du nur, was nah ist. Jetzt hilft nur noch der Kompass.', 'look'); orte?.nebel?.(true); } else orte?.nebel?.(false); }

  /* ---------------- Kompass (2D unten rechts) */
  SP.nadel = Object.assign(M.nadelNeu(), SP.nadel || {}); const N = SP.nadel;
  SP.pol = SP.pol || 1; SP.ablese = SP.ablese ?? true;
  let altHeading = null, kompassSichtbar = false;
  function heading() { if (modus === 'gehen' || imAll) return M.wrap(-du.yaw); const d = new THREE.Vector3(); cam.getWorldDirection(d); return M.azimut(d.x, d.z); }
  const imSpind = () => !!SP.spind?.kompass;
  function kompassSchritt(dt) {
    const sicht = !!SP.gebaut && !imAll; if (sicht !== kompassSichtbar) { kompassSichtbar = sicht; $('#kompass').hidden = !sicht; }
    /* Kran: starker Magnet zu nah verdirbt den Kompass (nicht, wenn er im Spind liegt) */
    const kp = kranPlatteLage(); const kranAktiv = kran.hebel;
    if (SP.gebaut && kranAktiv && !imSpind()) { const d = Math.hypot(kp.x - du.x, kp.y - (hoehe(du.x, du.z) + 1), kp.z - du.z); if (d < 3 && !kran.verdarb) { kran.verdarb = true; M.verderben(N); sichern(); setTimeout(() => flou.say('Dein Kompass war sehr nah an einem starken Magneten. Prüf ihn an der Windrose.', 'sense'), 400); } }
    if (!kranAktiv) kran.verdarb = false;
    if (!SP.gebaut) return;
    const fx = -Math.sin(du.yaw), fz = -Math.cos(du.yaw);
    const B = M.feld(du.x, du.z, SP.pol, { stab: werkzeug === 'stab' && modus === 'gehen' ? { x: du.x + fx * M.STAB.vor, z: du.z + fz * M.STAB.vor } : null, kran: kranAktiv ? { x: kp.x, z: kp.z } : null });
    const h = heading(); if (altHeading !== null) { const dh = M.wrap(h - altHeading); N.theta += 0.15 * dh; } altHeading = h;
    if (!imSpind()) M.nadelSchritt(N, B, dt);
    if (sicht) kompassZeichnen(h);
  }
  /* Kompass wie in n1-kurs: Die Windrose ist eingenordet, ihr N liegt immer unter dem roten Ende der Nadel.
     Oben am Gehäuse ein fester Pfeil: Dort liest man ab, wohin man schaut. Wer das falsche Ende angemalt hat, liest weiter falsch ab. */
  const KZ = { el: null, nd: null, rose: null };
  function kompassZeichnen(h) {
    const svg = $('#k-svg'); if (!KZ.el) {
      svg.innerHTML = '<circle cx="60" cy="60" r="55" fill="#7558cc"/><circle cx="60" cy="60" r="46" fill="#fff" stroke="#3f3c38" stroke-width="2"/>'
        + '<g id="k-rose">' + Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, L = i % 4 ? 4 : 8; return '<line x1="' + (44 * Math.sin(a)).toFixed(1) + '" y1="' + (-44 * Math.cos(a)).toFixed(1) + '" x2="' + ((44 - L) * Math.sin(a)).toFixed(1) + '" y2="' + (-(44 - L) * Math.cos(a)).toFixed(1) + '" stroke="#3f3c38" stroke-width="' + (i % 4 ? 1.2 : 2) + '"/>'; }).join('')
        + '</g>'
        + '<g id="k-nd"><path d="M0 -38 L6.5 0 L-6.5 0 Z" id="k-a" stroke="#3f3c38" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 38 L6.5 0 L-6.5 0 Z" id="k-b" stroke="#3f3c38" stroke-width="1.6" stroke-linejoin="round"/><circle r="3.4" fill="#3f3c38"/></g>'
        /* Buchstaben der Rose über der Nadel, mit weißem Rand: Das N bleibt auf dem roten Ende lesbar */
        + '<g id="k-rose2">' + [['N', 0], ['O', 90], ['S', 180], ['W', 270]].map(([t, a]) => '<g transform="rotate(' + a + ') translate(0 -27)"><text class="k-bu" data-a="' + a + '" text-anchor="middle" dominant-baseline="central" style="font:800 ' + (t === 'N' ? 16 : 14) + 'px Figtree,sans-serif;fill:' + (t === 'N' ? '#de5a3c' : '#3f3c38') + ';stroke:#fff;stroke-width:3.5px;paint-order:stroke">' + t + '</text></g>').join('') + '</g>'
        /* fester Pfeil „dein Blick“ oben am Gehäuse */
        + '<path d="M60 -1 L68 12 L52 12 Z" fill="#fff" stroke="#3f3c38" stroke-width="2" stroke-linejoin="round"/>'
        + '<text x="60" y="-5" text-anchor="middle" style="font:800 12px Figtree,sans-serif;fill:#3f3c38">dein Blick</text>';
      KZ.el = svg; KZ.nd = svg.querySelector('#k-nd'); KZ.rose = svg.querySelector('#k-rose'); KZ.rose2 = svg.querySelector('#k-rose2'); KZ.bu = [...svg.querySelectorAll('.k-bu')]; }
    const im = imSpind(); KZ.nd.style.display = im ? 'none' : '';
    const a = M.grad(M.wrap(N.theta - h)); KZ.nd.setAttribute('transform', 'translate(60 60) rotate(' + a.toFixed(1) + ')');
    /* Rose eingenordet: N unter dem roten Ende. Ohne angemaltes Ende bleibt sie stehen und ist blass. */
    const rRot = N.rot === 0 ? 0 : a + (N.rot > 0 ? 0 : 180);
    for (const r of [KZ.rose, KZ.rose2]) { r.setAttribute('transform', 'translate(60 60) rotate(' + rRot.toFixed(1) + ')'); r.style.opacity = N.rot === 0 || im ? 0.35 : 1; }
    KZ.bu.forEach(b => b.setAttribute('transform', 'rotate(' + (-(+b.dataset.a) - rRot).toFixed(1) + ')'));   /* Buchstaben bleiben aufrecht lesbar */
    svg.querySelector('#k-a').setAttribute('fill', N.rot > 0 ? '#de5a3c' : '#b8bcc4'); svg.querySelector('#k-b').setAttribute('fill', N.rot < 0 ? '#de5a3c' : '#b8bcc4');
    const t = $('#k-t'); let s = '';
    if (im) s = 'Dein Kompass liegt im Spind.'; else if (!SP.ablese) s = ''; else if (N.rot === 0) s = 'Noch kein Ende angemalt.'; else if (Math.abs(N.m) < 0.15) s = 'Die Nadel ist kaum magnetisch.';
    else { const rz = M.rotAzimut(N); s = 'Du schaust nach ' + M.richtungWort(M.wrap(h - rz)) + '.'; }
    if (t.textContent !== s) t.textContent = s;
  }
  $('#k-ab').onclick = () => { SP.ablese = !SP.ablese; sichern(); ablesehilfe(); };
  function ablesehilfe() { $('#k-ab').textContent = SP.ablese ? 'Ablesehilfe an' : 'Ablesehilfe aus'; $('#k-ab').setAttribute('aria-pressed', SP.ablese); $('#k-t').hidden = !SP.ablese && !imSpind(); }
  ablesehilfe();

  /* ---------------- Kran: Lage und Schritt */
  function kranPlatteLage() { const [x, z] = M.kranPlatte(kran.D.dreh, kran.D.aus); return { x, z, y: hoehe(M.KRAN.x, M.KRAN.z) + kran.D.seil }; }
  function kranSchritt(dt) {
    const k = Math.min(1, dt * 3); kran.D.dreh = lerpWinkel(kran.D.dreh, kran.dreh, k); kran.D.aus = lerp(kran.D.aus, kran.aus, k);
    const g0 = hoehe(M.KRAN.x, M.KRAN.z); let [px, pz] = M.kranPlatte(kran.D.dreh, kran.D.aus);
    /* Platte liegt höchstens auf dem auf, was darunter liegt */
    let stuetze = kranBoden(px, pz).y - g0; const unten = kran.haengt.reduce((s, T) => s + T.t.h + (T.mit ? 0.15 : 0), 0);
    for (const T of Object.values(TEILE)) { if (T.an) continue; if (Math.hypot(T.x - px, T.z - pz) < 0.55 + Math.max(T.t.w, T.t.d) * 0.4) stuetze = Math.max(stuetze, T.y + T.t.h - g0); }
    const seilMin = stuetze + unten; kran.D.seil = Math.max(lerp(kran.D.seil, kran.seil, k), seilMin);
    ausleger.rotation.y = -kran.D.dreh; katze.position.z = -kran.D.aus;
    const py = g0 + kran.D.seil; magnet.position.set(px, py, pz); magnet.rotation.y = -kran.D.dreh;
    magnet.userData.hebel.rotation.z = lerp(magnet.userData.hebel.rotation.z, kran.hebel ? -1.4 : 0, k * 2);
    setStab(seilM, [px, g0 + 7.2, pz], [px, py + 0.33, pz]);
    /* Anheben */
    if (kran.hebel) for (const T of Object.values(TEILE)) { if (T.an || kran.haengt.length >= M.KRAN.max) continue; const hz = Math.hypot(T.x - px, T.z - pz);
      if (hz > 0.55 + Math.max(T.t.w, T.t.d) * 0.4) continue; let abst = py - (T.y + T.t.h); if (T.t.unter) { const P = TEILE[T.t.unter]; if (!P.an && Math.hypot(P.x - T.x, P.z - T.z) < 0.3 && P.y > T.y) abst = py - (P.y + P.t.h) + P.t.h; }
      if (M.kranHebt(T.t, abst, true)) { T.an = true; T.ruht = false; kran.haengt.push(T); T.imC = false; if (T.t.unter) { const P = TEILE[T.t.unter]; if (Math.hypot(P.x - T.x, P.z - T.z) < 0.3 && P.y > T.y) { P.an = true; P.mit = true; T.mit = true; P.imC = false; } } klick(); orte?.aktualisiere?.(); } }
    /* hängende Teile unter der Platte */
    let y = py; for (const T of kran.haengt) { if (T.mit && T.t.unter) { const P = TEILE[T.t.unter]; P.x = px; P.z = pz; P.y = y - P.t.h; P.g.position.set(px, P.y, pz); y = P.y; }
      T.x = px; T.z = pz; T.y = y - T.t.h; T.g.position.set(px, T.y, pz); y = T.y; }
    /* fallende Teile */
    for (const T of Object.values(TEILE)) { if (T.an || T.ruht) continue; T.vy -= 9.8 * dt; T.y += T.vy * dt; const b = kranBoden(T.x, T.z); let boden_ = b.y;
      for (const Q of Object.values(TEILE)) if (Q !== T && !Q.an && Q.ruht && Math.hypot(Q.x - T.x, Q.z - T.z) < 0.6) boden_ = Math.max(boden_, Q.y + Q.t.h);
      if (T.y <= boden_) { T.y = boden_; if (T.vy < -1.5) T.vy = -T.vy * 0.28; else { T.vy = 0; T.ruht = true; T.imC = b.imC; orte?.aktualisiere?.(); kranSichern(); pruefeContainer(); } }
      T.g.position.set(T.x, T.y, T.z); }
  }
  function hebel(an) { kran.hebel = an; if (!an) { for (const T of kran.haengt) { T.an = false; T.ruht = false; T.vy = 0; if (T.t.unter && T.mit) { const P = TEILE[T.t.unter]; P.an = false; P.ruht = false; P.vy = 0; P.mit = false; } T.mit = false; } kran.haengt = []; } orte?.aktualisiere?.(); }
  function pruefeContainer() { const n = M.SCHROTT_EISEN.filter(id => TEILE[id].imC && !TEILE[id].an).length; if (n === M.SCHROTT_EISEN.length) orte?.bereit?.('kran'); return n; }

  /* ---------------- Blick aus dem All */
  const allScene = new THREE.Scene(); allScene.background = new THREE.Color(0x1b1838);
  const allCam = new THREE.PerspectiveCamera(40, 1, 1, 2000); allCam.position.set(0, 4, 118); allCam.lookAt(0, 0, 0);
  let imAll = false; const aktivCam = () => imAll ? allCam : cam;
  const erde = new THREE.Group(); allScene.add(erde);
  const nadelnAll = [];
  let erdMagnet, allPol = { x: SP.pol || 1, v: 0 };
  { allScene.add(new THREE.HemisphereLight(0xffffff, 0x38325f, 1.2)); const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(-60, 40, 90); allScene.add(l);
    const tex = canvasTex(1024, 512, (g, W, Hh) => { g.fillStyle = '#9cc3e6'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#c6dba8'; const r = M.rng(21);
      const blob = (cx, cy, s) => { g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.28, k = s * (0.7 + 0.4 * r()); g.lineTo(cx + Math.cos(a) * k * 1.6, cy + Math.sin(a) * k); } g.fill(); };
      for (const [x, y, s] of [[180, 150, 70], [230, 300, 60], [520, 140, 60], [560, 280, 75], [760, 130, 90], [820, 330, 45], [430, 120, 30], [950, 300, 30]]) { blob(x, y, s); blob(x + 30, y + 25, s * 0.7); }
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 26); g.fillRect(0, Hh - 34, W, 34); });
    const ek = new THREE.Mesh(new THREE.SphereGeometry(30, 64, 40), toon({ map: tex, transparent: true, opacity: 0.6, depthWrite: false })); ek.renderOrder = 1; erde.add(ek); ek.rotation.y = -1.2;
    /* Modell: Stabmagnet in der Erde, flach, ohne Kontur */
    erdMagnet = new THREE.Group(); erdMagnet.userData.modell = true;
    /* ohne Tiefentest über der Kugel, damit die Polfarben nicht verwaschen (Nord rot, Süd grün), dazu große Buchstaben */
    const magMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false });
    const oben = new THREE.Mesh(new THREE.BoxGeometry(6, 16, 6), magMat(C.gruen)); oben.position.y = 8; const unten = new THREE.Mesh(new THREE.BoxGeometry(6, 16, 6), magMat(C.rot)); unten.position.y = -8;
    oben.renderOrder = unten.renderOrder = 3; oben.userData.modell = unten.userData.modell = true; erdMagnet.add(oben, unten); erde.add(erdMagnet);
    const buchstabe = t => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g, W) => { g.fillStyle = '#ffffff'; g.font = '800 104px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, W / 2 + 6); }), transparent: true, depthTest: false, depthWrite: false, fog: false }));
      sp.scale.set(7, 7, 1); sp.renderOrder = 4; sp.userData.modell = true; return sp; };
    const bS = buchstabe('S'); bS.position.y = 9; const bN = buchstabe('N'); bN.position.y = -9; erdMagnet.add(bS, bN);
    /* Schilder an der Kugel wie in n1-erde: geografische Pole */
    const schild = (zeilen, y) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(640, 120, (g, W, Hh) => { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(6, 6, W - 12, Hh - 12, 54); g.fill(); g.lineWidth = 6; g.strokeStyle = '#3f3c38'; g.stroke(); g.fillStyle = '#3f3c38'; g.font = '800 50px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(zeilen, W / 2, Hh / 2 + 3); }), transparent: true, depthTest: false, fog: false }));
      sp.scale.set(44, 8.2, 1); sp.position.set(0, y, 0); sp.renderOrder = 4; sp.userData.modell = true; allScene.add(sp); return sp; };
    schild('Nordpol (geografisch)', 51); schild('Südpol (geografisch)', -51);
    const achse = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 74, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); achse.userData.modell = true; erde.add(achse);
    /* die Insel als kleiner Punkt */
    const ins = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), toon({ color: F.sand })); const lat = 0.94; ins.position.set(0, 30 * Math.sin(lat), 30 * Math.cos(lat)); erde.add(ins);
    /* 16 Nadeln auf einem Kreis um die Erde (in der Bildebene) */
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + Math.PI / 16, R = 41; const g = new THREE.Group(); g.position.set(R * Math.cos(a), R * Math.sin(a), 0);
      const shN = new THREE.Shape(); shN.moveTo(0, 0); shN.lineTo(-1.1, 0); shN.lineTo(0, 4); shN.lineTo(1.1, 0); const shS = new THREE.Shape(); shS.moveTo(-1.1, 0); shS.lineTo(0, -4); shS.lineTo(1.1, 0);
      const mN = new THREE.Mesh(new THREE.ShapeGeometry(shN), mat(C.rot)), mS = new THREE.Mesh(new THREE.ShapeGeometry(shS), mat(C.gruen)); g.add(mN, mS); const ax = kugel(0.45, C.tinte); g.add(ax);
      allScene.add(g); nadelnAll.push({ g, x: g.position.x, y: g.position.y, w: { x: Math.PI / 2, v: 0 } }); } }
  function allSchritt(dt) { if (!imAll) return; M_feder(allPol, SP.pol, 30, 9, dt); erdMagnet.rotation.z = (1 - allPol.x) / 2 * Math.PI; erde.rotation.y += dt * 0.03;
    for (const n of nadelnAll) { const ziel = M.erdNadel(n.x, n.y, 30, SP.pol); let d = M.wrap(ziel - n.w.x); n.w.v += (260 * d - 15 * n.w.v) * Math.min(dt, 0.03); n.w.x += n.w.v * Math.min(dt, 0.03); n.g.rotation.z = n.w.x - Math.PI / 2; } }
  /* Abstand der All-Kamera: Kugel, Nadelring, Schilder und Fotokarten (Radius etwa 54) passen in das freie Bild */
  const ALL_R = 56;
  function allAbstand() { const f = freiRaum(), fw = Math.max(160, f.w - f.L - f.R), fh = Math.max(160, f.h - f.T - f.B);
    return ALL_R * f.h / Math.min(fw, fh) / Math.tan(THREE.MathUtils.degToRad(allCam.fov / 2)) * 1.04; }
  function insAll() { if (imAll) return; if (nebel.an) setNebel(false); zeigeUebersicht();
    const ov = $('#blende'); if (modus === 'gehen') { modus = 'totale'; document.body.classList.remove('gehen'); $('#b-tot').classList.add('on'); $('#b-geh').classList.remove('on'); }
    const p0 = cam.position.clone(), t0 = ctl.target.clone(); ctl.enabled = false;
    document.body.classList.add('flug'); $('#mehr').classList.remove('auf');
    tween(1.0, e => { const k = ease(e); cam.position.set(lerp(p0.x, du.x, k), lerp(p0.y, 700, k * k), lerp(p0.z, du.z + 1, k)); ctl.target.lerpVectors(t0, new THREE.Vector3(du.x, 0, du.z), k); cam.lookAt(ctl.target); ov.style.opacity = sm(0.5, 1, e); }, () => {
      imAll = true; document.body.classList.add('im-all'); $('#b-all').textContent = 'Zurück zur Insel'; allCam.position.set(0, 26, 40); allCam.lookAt(0, 18, 0);
      oeffne(orte.liste.find(o => o.id === 'all')); groesse(); const D = allAbstand();
      tween(0.9, e => { const k = ease(e); allCam.position.set(0, lerp(26, 4, k), lerp(40, D, k)); allCam.lookAt(0, lerp(18, 0, k), 0); ov.style.opacity = 1 - e; }, () => { ov.style.opacity = 0; document.body.classList.remove('flug'); allCam.userData.fest = true; groesse(); }); }); }
  function zurueckAusAll() { if (!imAll) return; const ov = $('#blende');
    allCam.userData.fest = false; document.body.classList.add('flug'); const z0 = allCam.position.z;
    tween(0.7, e => { allCam.position.z = lerp(z0, 60, ease(e)); ov.style.opacity = e; }, () => { imAll = false; document.body.classList.remove('flug'); document.body.classList.remove('im-all'); $('#b-all').textContent = 'Weltall'; cam.position.set(du.x - 30, 120, du.z + 60); ctl.target.set(du.x, 0, du.z); ctl.enabled = true; groesse(); zeigeUebersicht();
      kameraFlug(totale()[0], totale()[1], 1.3); tween(0.8, e => { ov.style.opacity = 1 - e; }, () => { ov.style.opacity = 0; });
      if (SP.pol < 0) { SP.polInsel = 1; sichern(); orte.aktualisiere?.(); setTimeout(() => flou.say((SP.gebaut ? 'Schau auf deinen Kompass: ' : '') + 'Alle Kompasse zeigen jetzt nach Süden. Flieg noch einmal ins All und dreh den Magneten zurück.', 'sense'), 1400); } }); }

  /* ---------------- Fotopunkte: kleine weiße Bildkarten, flach, ohne Kontur, drehen sich zur Kamera */
  SP.fotos = SP.fotos || {};
  const fotoSprites = [];
  function kartenTex(fp) { return canvasTex(200, 160, (g, W, Hh) => { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(4, 4, W - 8, Hh - 8, 18); g.fill(); g.strokeStyle = '#4a97f2'; g.lineWidth = 6; g.stroke();
    const ver = g.createLinearGradient(0, 18, 0, 118); const k = { buero: ['#eef3fb', '#b89a74'], strand: ['#eef3fb', '#9cc3e6'], schrott: ['#eef3fb', '#b0683c'], werk: ['#f8f4ef', '#de5a3c'], fels: ['#eef3fb', '#77716a'], schatz: ['#eef3fb', '#c6dba8'], all: ['#38325f', '#2b2838'] }[fp.ort];
    ver.addColorStop(0, k[0]); ver.addColorStop(1, k[1]); g.fillStyle = ver; g.beginPath(); g.roundRect(18, 18, W - 36, 96, 8); g.fill();
    g.fillStyle = '#f6bd3b'; g.beginPath(); g.arc(W - 48, 44, 12, 0, 7); g.fill(); g.fillStyle = 'rgba(63,60,56,.55)'; g.beginPath(); g.moveTo(18, 114); g.lineTo(70, 64); g.lineTo(108, 100); g.lineTo(134, 80); g.lineTo(W - 18, 114); g.fill();
    g.fillStyle = '#3f3c38'; g.font = '800 26px Figtree, sans-serif'; g.textAlign = 'center'; g.fillText('Foto', W / 2, 146); }); }
  function fotoSprite(fp, sc, x, y, z) { const m = new THREE.SpriteMaterial({ map: kartenTex(fp), transparent: true, fog: false, depthWrite: true }); const s = new THREE.Sprite(m); s.scale.set(1.5, 1.2, 1); s.position.set(x, y, z); s.userData.fp = fp; s.userData.modell = true; sc.add(s); fotoSprites.push(s); return s; }
  /* Auf der Insel hängt jedes Foto als Polaroid an einer kurzen Schnur zwischen zwei Pfosten (gemeinsames Modul mit Hütte und Baumhaus),
     im All bleiben die beiden großen Bildkarten. */
  FOTOPUNKTE.forEach((fp, i) => { if (fp.pos) return; const s = fotoSprite(fp, allScene, i % 2 ? 46 : -46, i % 2 ? -18 : 22, 10); s.scale.set(11, 11 * POLAROID_SEITE, 1);
    /* im All: dieselben Sofortbilder, groß und ohne Schnur */
    const pf = { ort: fp.id, n: 1, titel: fp.titel }; let img = null;
    const neu = () => { const t = new THREE.CanvasTexture(polaroidCanvas(pf, img, !!SP.fotos[fp.id])); t.colorSpace = THREE.SRGBColorSpace; s.material.map?.dispose(); s.material.map = t; s.material.needsUpdate = true; };
    s.userData.neu = neu; neu(); const im = new Image(); im.onload = () => { img = im; neu(); }; im.src = fp.datei.replace('.jpg', '-klein.jpg'); });
  const PFP = FOTOPUNKTE.filter(fp => fp.pos), PH = 2.3; /* Schnurhöhe über dem Boden */
  const PBODEN = Object.fromEntries(PFP.map(fp => [fp.id, Math.max(hoehe(fp.pos[0], fp.pos[1]), 0)]));
  const pola = polaroids(THREE, { orte: Object.fromEntries(PFP.map(fp => [fp.id, [fp.pos[0], PBODEN[fp.id] + PH, fp.pos[1]]])), pfosten: PBODEN, groesse: 1.0,
    farben: { pfosten: 0x8a6a4a }, labels, fotos: PFP.map(fp => ({ ort: fp.id, n: 1, titel: fp.titel, datei: fp.datei.replace('.jpg', '-klein.jpg') })),
    ortName: id => ({ buero: 'Fundbüro am Steg', strand: 'Strand', schrott: 'Schrottplatz', werk: 'Leuchtturm mit Werkstatt', fels: 'Magnetfelsen', schatz: 'Schatzfeld' })[FOTOPUNKTE.find(f => f.id === id)?.ort] || '',
    oeffne: id => { const fp = FOTOPUNKTE.find(f => f.id === id); if (fp) { klick(); fotoOeffnen(fp); } }, gesehen: id => !!SP.fotos[id] });
  scene.add(pola.gruppe);
  function spriteTreffer(cx, cy, sc) { const rr = strahl(cx, cy); const h = rr.intersectObjects(fotoSprites.filter(s => s.parent === sc && s.visible), false); return h.length ? h[0].object.userData.fp : null; }
  function fotoOeffnen(fp) { SP.fotos[fp.id] = 1; sichern(); pola.markiere(); fotoSprites.forEach(s => s.userData.fp === fp && s.userData.neu?.()); oeffne({ id: 'foto', name: 'Foto', foto: fp }); }

  /* ---------------- Orte und Aufträge */
  let orte = null;
  const api = { M, SP, sichern, flou, hoehe, get du() { return du; }, get modus() { return modus; }, setModus, fliege: o => fliegeZu(o), uebersicht: () => zeigeUebersicht(), oeffne: (id, bleib) => oeffne(orte.liste.find(o => o.id === id), bleib),
    get werkzeug() { return werkzeug; }, setWerkzeug, rucksackAnzeige, inRucksack, ausRucksack, ALLE, FUNDE, tafelZeichnen,
    kisteLegen, get nadel() { return N; }, kran, TEILE, hebel, pruefeContainer, kranSichern, fahneSetzen, fahnenWeg, get nebel() { return nebel.an; }, setNebel,
    insAll, zurueckAusAll, get imAll() { return imAll; }, spurZeigen, get spurAn() { return spurAn; }, esse: sek => { glutT = sek; }, werkNadel, setAblese: an => { SP.ablese = an; sichern(); ablesehilfe(); },
    fotoOeffnen, FOTOPUNKTE, klick, kompassNeu: () => { altHeading = null; ablesehilfe(); } };
  orte = baueOrte(api);
  const O = orte.liste;
  /* Orte: großer Leuchtpunkt mit Namen; nach dem Besuch nur der Punkt */
  SP.besucht = SP.besucht || {};
  O.forEach(o => { if (!o.pos) return; o.ring = ringMarke(o.pos[0], o.pos[1]); const b = document.createElement('button'); b.type = 'button'; b.className = 'hs'; b.setAttribute('aria-label', 'Ort: ' + o.name); b.innerHTML = '<i aria-hidden="true"></i><span>' + o.name + '</span>'; b.onclick = () => oeffne(o); labels.appendChild(b); o.el = b; });
  /* Verschieben mit Grenzen: um den Blickpunkt der aktuellen Ansicht (Totale oder Ort) */
  const panBasis = new THREE.Vector3(...TOTALE[1]); let panR = 60;
  const panSetzen = (z, r) => { panBasis.set(...z); panR = r; };
  /* Nahansicht am Handy (hochkant) etwas weiter weg, damit der Ort ins schmale Bild passt */
  const blickVon = o => { const [p, t] = o.blick; return handy() ? [p.map((v, i) => t[i] + (v - t[i]) * 1.45), t] : o.blick; };
  function fliegeZu(o) { if (!o.blick) return; if (modus === 'totale') { const b = blickVon(o); kameraFlug(b[0], b[1], 1.5); panSetzen(o.blick[1], 14); if (o.steh) { du.x = o.steh[0]; du.z = o.steh[1]; du.yaw = o.steh[2]; du.ziel = null; } }
    else if (o.steh) { const p0 = { x: du.x, z: du.z, yaw: du.yaw }; const [sx, sz, sy] = o.steh; du.ziel = null; const d = Math.hypot(sx - du.x, sz - du.z);
      if (d < 0.5) return; const zuFuss = d < 40; if (zuFuss) { du.ziel = [sx, sz]; zielMarke([sx, sz]); return; }
      tween(1.4, e => { const k = ease(e); du.x = lerp(p0.x, sx, k); du.z = lerp(p0.z, sz, k); du.yaw = lerpWinkel(p0.yaw, sy, k); }); } }
  let offen = null; const gefragt = {};
  const abVon = o => !o ? null : o.foto ? orte.ABS_VON(o.foto.ort) : orte.ABS_VON(o.id);
  /* bleib: Blatt öffnen, ohne Kamera oder Figur zu bewegen (z. B. Erklärfrage nach dem Nebel) */
  function oeffne(o, bleib, hin) { if (!o) return; offen?.schliesse?.(); offen = o; document.body.classList.add('st-offen'); if (!bleib && o.id !== 'foto' && o.id !== 'all') fliegeZu(o); const inh = $('#st'); inh.innerHTML = ''; inh.classList.remove('or-wartet'); $('#ueb').hidden = true; inh.hidden = false;
    if (!handy()) { $('#ui').classList.remove('zu'); document.body.classList.remove('ui-zu'); } else if (OR && OR.schubladeStand === 'zu' && !(modus === 'gehen' && werkzeug !== 'hand' && !hin)) OR.schublade('halb');
    autoZu = false; document.body.classList.toggle('labor', !!o.labor);
    if (!o.foto && !SP.besucht[o.id]) { SP.besucht[o.id] = 1; sichern(); }
    const ab = abVon(o); if (!hin && ab) delete orte.FOKUS[ab];
    const k = document.createElement('div'); k.className = 'st-kopf'; k.innerHTML = '<button type="button" class="zur2" aria-label="Zurück zu allen Aufträgen">← Alle Aufträge</button><h2>' + (o.foto ? 'Foto: ' + o.foto.titel : o.name) + '</h2>'; inh.appendChild(k);
    k.querySelector('button').onclick = () => { if (o.id === 'all') zurueckAusAll(); zeigeUebersicht(); };
    const ka = document.createElement('div'); ka.id = 'ia-karten'; if (!o.foto) inh.appendChild(ka);
    const body = document.createElement('div'); inh.appendChild(body); if (o.foto) orte.foto(body, o.foto); else { o.oeffne(body); orte.karten(ka, o.id, true); }
    /* Ruhe vor Struktur: unter dem Namen steht der Ort in einem Satz, der Rest der Einführung bleibt beim Labor */
    if (!o.foto) { const p = body.firstElementChild?.matches('.st-p') ? body.firstElementChild : null; const m = p && p.innerHTML.match(/^(.+?[.!?])\s+(\S.*)$/s);
      const satz = document.createElement('p'); satz.className = 'st-p ort-satz'; if (p) { satz.innerHTML = m ? m[1] : p.innerHTML; if (m) p.innerHTML = m[2]; else p.remove(); k.after(satz); } }
    O.forEach(s => s.el?.classList.toggle('akt', s === o)); $('#ui-in').scrollTop = 0; groesse(); window.SIM?.reglerIn(inh);
    OR?.titelSetzen(o.foto ? 'Foto: ' + o.foto.titel : o.name); OR?.flou.ort(ab); OR?.auffrischen();
    /* Flou beim Ankommen: die Vermutungsfrage zum Auftrag hier (einmal je Auftrag und Besuch der Seite) */
    if (!o.foto && OR && document.body.classList.contains('ready')) { const id = orte.fokusIn(o.id); if (id && orte.stufe(id) === 0 && !gefragt[id]) { gefragt[id] = 1; setTimeout(() => { if (offen === o) flou.ankommen(orte.VERM[id].flou, ab); }, hin ? 1900 : 1200); } } }
  function zeigeUebersicht() { offen?.schliesse?.(); offen = null; document.body.classList.remove('st-offen', 'labor'); $('#st').hidden = true; $('#ueb').hidden = false; O.forEach(s => s.el?.classList.remove('akt')); orte.uebersicht($('#auftr'), $('#fort'), $('#fotos-w')); groesse(); OR?.titelSetzen('Aufträge'); OR?.auffrischen(); }
  orte.onAuftrag = () => { if (!offen) orte.uebersicht($('#auftr'), $('#fort'), $('#fotos-w')); O.forEach(o => { if (!o.el) return; const a = orte.auftraege.filter(x => x.ort === o.id); o.el.classList.toggle('fertig', a.length > 0 && a.every(x => SP['m_' + x.id])); }); OR?.auffrischen(); };
  orte.onFokus = () => OR?.auffrischen();
  orte.hinfuehren = id => hinfuehren(id); orte.naechster = () => naechster();

  /* ---------------- Orientierung: der eine nächste Schritt, Hinführen, Totale */
  const AUF = id => orte.auftraege.find(a => a.id === id);
  function naechster() { const A_ = orte.auftraege, hier = offen && !offen.foto ? offen.id : null;
    if (hier) { const ab = orte.ABS_VON(hier), f = orte.fokusIn(hier); if (f && orte.stufe(f) < 3) return { ort: ab, auftrag: f }; const o = A_.find(a => a.ab === ab && orte.stufe(a.id) < 3); if (o) return { ort: ab, auftrag: o.id }; }
    const n = A_.find(a => orte.stufe(a.id) < 3 && !orte.ohneKompass(a)) || A_.find(a => orte.stufe(a.id) < 3);
    return n ? { ort: hier ? orte.ABS_VON(hier) : n.ab, auftrag: n.id } : null; }
  function zielOrt(a, st) { const hier = offen && !offen.foto && orte.ABS_VON(offen.id) === a.ab ? offen.id : null;
    if (st === 1) { if (orte.ohneKompass(a)) { orte.tab('werk', M.klammern(N) < 4 ? 0 : 1); return 'werk'; }
      switch (a.id) { case 'sortieren': return SP.rs.length ? 'buero' : 'strand'; case 'spind': orte.tab('schrott', 0); return 'schrott'; case 'kran': orte.tab('schrott', 1); return 'schrott';
        case 'kompass': orte.tab('werk', M.klammern(N) < 4 ? 0 : 1); return 'werk'; case 'saege': orte.tab('werk', 3); return 'werk'; case 'schatz': return SP.post ? 'schatz' : 'buero'; default: return a.ort; } }
    if (a.id === 'erde') return 'all'; if (hier) return hier;
    if (a.id === 'spind' || a.id === 'kran') orte.tab('schrott', a.id === 'kran' ? 1 : 0); return a.ort; }
  const knopfText = t => [...document.querySelectorAll('#st button')].find(b => b.textContent.trim() === t);
  function zielFuer(id, st) { const card = $('#ia-karten .or-auftrag[data-auftrag="' + id + '"]'), a = AUF(id);
    if (st === 0) return card?.querySelector('.or-verm') || card; if (st >= 2) return card?.querySelector('.fq') || card;
    if (orte.ohneKompass(a)) return $('#st .row .btn') || card;
    switch (id) { case 'sortieren': return SP.rs.length ? ($('#st .sort') || card) : $('#w-stab'); case 'versteckt': return $('#w-stab'); case 'spind': return $('#st .spind') || card;
      case 'kran': return knopfText('Hebel an: festhalten') || knopfText('Hebel ab: loslassen') || card; case 'kompass': case 'saege': return $('#st .row .btn') || card;
      case 'schatz': return (!SP.post ? knopfText('Flaschenpost holen') : knopfText('Zur Startmarke gehen')) || card; case 'nebel': return knopfText('Nebel einschalten') || knopfText('Nebel aus') || card;
      case 'fels': return knopfText('Fähnchen hier setzen') || card; case 'erde': return $('#st .toggle') || card; }
    return card; }
  function hinfuehren(id) { const a = AUF(id); if (!a) return; const st = orte.stufe(id), z = zielOrt(a, st), weit = !offen || offen.id !== z;
    orte.FOKUS[a.ab] = id;
    if (z === 'all') { if (!imAll) insAll(); else oeffne(O.find(o => o.id === 'all'), true, true); }
    else { if (imAll) zurueckAusAll(); oeffne(O.find(o => o.id === z), false, true); }
    orte.FOKUS[a.ab] = id; orte.kartenAuffrischen(); if (handy() && OR.schubladeStand === 'zu') OR.schublade('halb'); OR.auffrischen();
    setTimeout(() => OR.leuchte(zielFuer(id, orte.stufe(id))), weit && !RM ? 1800 : 80); }
  function zurTotale() { if (imAll) { zurueckAusAll(); return; } if (nebel.an) { notiz('Im Nebel siehst du nur, was nah ist. Schalte zuerst den Nebel aus.'); return; }
    zeigeUebersicht(); const T_ = totale(); if (modus === 'gehen') setModus('totale', false, T_); else kameraFlug(T_[0], T_[1], 1.3); panSetzen(T_[1], 60); OR?.auffrischen(); }
  const wo = () => imAll ? 'kompass' : offen ? abVon(offen) : modus === 'totale' ? 'totale' : null;
  orte.onAuftrag();
  /* einsortierte Stücke liegen in den Kisten */
  function kisteLegen(id, wohin) { const k = wohin === 'an' ? kisteAn : kisteNicht; const g = fundMesh(ALLE[id]); const n = k.children.length - 3; g.position.set(-0.55 + (n % 4) * 0.36, 0.83, -0.25 + Math.floor(n / 4) * 0.3); g.rotation.y = n * 1.3; k.add(g); }
  for (const [id, s] of Object.entries(SP.fund)) if (s === 'an' || s === 'nicht') kisteLegen(id, s);
  tafelZeichnen(SP.tafel);
  /* Werkstatt: die eigene Nadel auf dem Korken zeigt dieselbe Richtung wie der Kompass */
  function werkNadel() { const W = welt.userData.werk; W.userData.nadel.visible = true; }

  /* ---------------- Bedienung */
  $('#b-tot').onclick = () => setModus('totale'); $('#b-geh').onclick = () => setModus('gehen');
  ['hand', 'stab', 'schaufel'].forEach(k => $('#w-' + k).onclick = () => setWerkzeug(k));
  $('#b-rs').onclick = $('#b-rs2').onclick = () => { const p = $('#rs'); p.hidden = !p.hidden; $('#b-rs').setAttribute('aria-expanded', !p.hidden); rucksackAnzeige(); };
  $('#rs-x').onclick = () => { $('#rs').hidden = true; $('#b-rs').setAttribute('aria-expanded', 'false'); };
  $('#b-null').onclick = () => { SP.schritte = 0; schrittRest = 0; sichern(); schrittAnzeige(); };
  $('#b-nebel').onclick = () => setNebel(!nebel.an);
  $('#b-all').onclick = () => imAll ? zurueckAusAll() : insAll();
  $('#b-ton').onclick = () => { tonAn = !tonAn; $('#b-ton').classList.toggle('on', tonAn); $('#b-ton').textContent = tonAn ? 'Ton an' : 'Ton aus'; if (tonAn) { try { actx = actx || new AudioContext(); actx.resume(); } catch (e) {} } };
  { const v = $('#vor'); let t0 = 0, th = null;
    v.addEventListener('pointerdown', e => { e.preventDefault(); t0 = performance.now(); clearTimeout(th); th = setTimeout(() => { vorHalt = 'lang'; }, 320); try { v.setPointerCapture(e.pointerId); } catch (x) {} });
    const los = () => { clearTimeout(th); if (vorHalt !== 'lang' && t0) vorSchritt += 1; vorHalt = null; t0 = 0; };
    v.addEventListener('pointerup', los); v.addEventListener('pointercancel', () => { clearTimeout(th); vorHalt = null; t0 = 0; });
    v.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vorSchritt += 1; } }); }
  $('#ui-tab').onclick = () => { autoZu = false; blattZu(!$('#ui').classList.contains('zu')); };
  /* Handy: „Mehr“ öffnet Nebel, Blick aus dem All und Ton */
  $('#b-mehr').onclick = () => { const m = $('#mehr'), a = !m.classList.contains('auf'); m.classList.toggle('auf', a); $('#b-mehr').setAttribute('aria-expanded', a); };
  $('#mehr').addEventListener('click', e => { if (e.target.closest('button')) { $('#mehr').classList.remove('auf'); $('#b-mehr').setAttribute('aria-expanded', 'false'); } });
  $('#auftr-k').onclick = () => { const u = $('#ueb'), a = !u.classList.contains('auf'); u.classList.toggle('auf', a); $('#auftr-k').setAttribute('aria-expanded', a ? 'true' : 'false'); $('#auftr-k').textContent = a ? 'Aufträge verbergen' : 'Aufträge zeigen'; groesse(); };
  window.SIM?.reglerIn($('#ui'));
  rucksackAnzeige(); schrittAnzeige();

  /* ---------------- Start: stiller Kameraflug um die Insel (6 s, überspringbar), die vier Abschnitte leuchten nacheinander auf.
     Danach Totale mit Titel und „Los geht's“ (stadt/orientierung.js). Erst dann stellt Flou Ort und Abschnitte in zwei Sätzen vor. */
  let startflug = false, leuchtAb = null;
  function startFlug(fertig) { const T_ = totale(), p1 = new THREE.Vector3(...T_[0]), t1 = new THREE.Vector3(...T_[1]);
    const ende = () => { startflug = false; leuchtAb = null; cam.position.copy(p1); ctl.target.copy(t1); cam.lookAt(t1); ctl.enabled = modus === 'totale'; ctl.update(); panSetzen(TOTALE[1], 60); fertig(); };
    if (RM) { setTimeout(ende, 30); return () => {}; }
    startflug = true; ctl.enabled = false;
    const r1 = Math.hypot(p1.x - t1.x, p1.z - t1.z), a1 = Math.atan2(p1.z - t1.z, p1.x - t1.x), a0 = a1 - Math.PI * 0.95, r0 = r1 * 0.72;
    const AB = orte.ABSCHNITTE.map(a => a.id);
    const tw = { t: 0, t0: performance.now(), dur: 6, fn: e => { const k = ease(e), a = lerp(a0, a1, k), r = lerp(r0, r1, k); cam.position.set(t1.x + Math.cos(a) * r, lerp(46, p1.y, k), t1.z + Math.sin(a) * r);
      ctl.target.set(lerp(0, t1.x, k), lerp(4, t1.y, k), lerp(0, t1.z, k)); cam.lookAt(ctl.target); leuchtAb = e < 0.97 ? AB[Math.min(AB.length - 1, Math.floor(e * (AB.length + 0.3)))] : null; }, done: ende };
    tweens.push(tw);
    return () => { const i = tweens.indexOf(tw); if (i < 0) return; tweens.splice(i, 1); ende(); }; }

  /* ---------------- Kontur (wie die Labore) */
  const rtColor = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) });   /* 32-Bit-Tiefe: mit 24 Bit stuft sich flacher Sand in der Ferne ab, die Kontur zeichnet dann flackernde Punktlinien */
  const normalMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.2 }, uInk: { value: new THREE.Color(0x3f3c38) }, uN: { value: 0.5 }, uF: { value: 900 }, uFog: { value: new THREE.Vector2(140, 420) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor, tNormal, tDepth; uniform vec2 uRes, uFog; uniform float uW, uN, uF; uniform vec3 uInk; varying vec2 vUv;
      float dep(vec2 uv){ float d = texture2D(tDepth, uv).x; return uN * uF / (uF - d * (uF - uN)); } vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
      void main(){ vec2 px = 1.0 / uRes; vec2 ox = vec2(uW, 0.0) * px, oy = vec2(0.0, uW) * px; float dc = dep(vUv);
        float lap = abs(dep(vUv-ox) + dep(vUv+ox) - 2.0*dc) + abs(dep(vUv-oy) + dep(vUv+oy) - 2.0*dc); float grad = abs(dep(vUv+ox) - dep(vUv-ox)) + abs(dep(vUv+oy) - dep(vUv-oy)); float eD = smoothstep(0.035, 0.09, max(lap - 0.5*grad, 0.0) / max(dc, 0.5) * 6.0);   /* Knicke im flach angeschnittenen Sand sind keine Kanten: nur Sprünge zählen, die größer sind als die Steigung (sonst Punktlinien auf den Dreiecksnähten, die beim Bewegen flackern) */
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
    const sc = imAll ? allScene : scene, kc = aktivCam();
    renderer.setRenderTarget(rtColor); renderer.render(sc, kc);
    versteckt.length = 0; sc.traverse(o => { if ((o.userData.modell || o.userData.ohneKontur || o.isSprite) && o.visible) { versteckt.push(o); o.visible = false; } });
    const bg = sc.background, fg = sc.fog; sc.overrideMaterial = normalMat; sc.background = null; sc.fog = null; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(sc, kc);
    sc.overrideMaterial = null; sc.background = bg; sc.fog = fg; versteckt.forEach(o => o.visible = true);
    post.uniforms.uN.value = kc.near; post.uniforms.uF.value = kc.far;
    renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
  function groesse() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); rtColor.setSize(w * PR, h * PR); rtNormal.setSize(w * PR, h * PR); post.uniforms.uRes.value.set(w * PR, h * PR);
    for (const c of [cam, allCam]) c.aspect = w / h;
    cam.near = modus === 'gehen' ? 0.12 : 0.8; cam.far = 900; cam.fov = modus === 'gehen' ? (w < 700 ? 72 : 62) : 46;
    const de = document.documentElement; de.style.setProperty('--barh', ($('#bar').offsetHeight + (w > 700 ? 12 : 0)) + 'px');
    de.style.setProperty('--or-links', (w > 700 && document.body.classList.contains('ready') && !$('#ui').classList.contains('zu') ? $('#ui').offsetWidth : 0) + 'px');
    de.style.setProperty('--or-rechts-oben', (w > 700 ? $('#werkzeug').offsetWidth + 24 : 8) + 'px');
    /* Bildmitte in die Mitte des freien Bildes legen (Seitenblatt links oder unten, Leiste unten) */
    const f = freiRaum(), ox = (f.L - f.R) / 2, oy = (f.B - f.T) / 2; FR = f;
    for (const c of [cam, allCam]) { const ky = c === cam && modus === 'totale' && w <= 700 ? 0.8 : 1; if (ox || oy) c.setViewOffset(w, h, -ox, oy * ky, w, h); else c.clearViewOffset(); c.updateProjectionMatrix(); }
    if (imAll && allCam.userData.fest) { allCam.position.set(0, 4, allAbstand()); allCam.lookAt(0, 0, 0); }
    post.uniforms.uW.value = Math.min(1.5, 1.05 * PR); }
  /* verdeckte Ränder in px: links (Seitenblatt am Rechner), unten (Leiste, am Handy das Blatt) */
  let FR = { B: 0 };
  function freiRaum() { const w = innerWidth, h = innerHeight, ui = $('#ui'), zu = ui.classList.contains('zu'), bar = $('#bar'), br = bar.getBoundingClientRect();
    let L = 0, B = br.height > 0 ? h - br.top : 0;
    if (w > 700) { if (!zu && document.body.classList.contains('ready')) L = ui.offsetWidth - 30; }
    else { const t = ui.getBoundingClientRect().top; B = Math.max(B, h - t); }
    /* Zeile oben (am Handy auch die Werkzeugreihe) und der Platz von Flous Blase (unten rechts) bleiben frei */
    const lh = $('#or-kopf')?.offsetHeight || 0; let T = imAll ? lh : w > 700 ? lh + 8 : 126, R = 0;
    if (OR && document.body.classList.contains('ready') && !imAll) { const f = OR.frei({ x0: L, y0: T, x1: w, y1: h - B }, w > 700 ? 'rechts' : 'unten'); R = Math.max(0, w - f.x1); B = Math.max(B, h - Math.max(f.y1, T + 160)); }
    return { w, h, L, R, T, B: Math.max(0, Math.min(B, h * 0.62)) }; }
  addEventListener('resize', groesse);
  new ResizeObserver(() => groesse()).observe($('#ui'));

  /* ---------------- Schleife */
  const clock = new THREE.Clock(); let lt = 0;
  const _p = new THREE.Vector3(); const nebelC = new THREE.Color(), himmelC = new THREE.Color(0xeef3fb);
  function schritt(dt) {
    const jetzt = performance.now(); for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t = Math.max(t.t + 1e-4, (jetzt - t.t0) / 1000 / t.dur); t.fn(Math.min(1, t.t)); if (t.t >= 1) { tweens.splice(i, 1); t.done?.(); } }
    lt += dt;
    if ((lt * 4 | 0) !== ((lt - dt) * 4 | 0)) { OR?.auffrischen(); orte.kartenAuffrischen(); werkzeugAnzeige(); }
    if (!imAll) {
      if (modus === 'gehen' && gehenBereit && !tweens.length) gehSchritt(dt); else if (modus === 'gehen' && gehenBereit) { cam.position.set(du.x, hoehe(du.x, du.z) + 1.7, du.z); cam.rotation.set(du.pitch, du.yaw, 0, 'YXZ'); }
      else if (modus === 'totale') gehSchritt(dt);
      if (modus === 'totale' && ctl.enabled) { ctl.update();
        /* Grenzen beim Verschieben: Blickpunkt bleibt im Kreis um den Blickpunkt der Ansicht; die Kamera wandert mit (kein Kippen) */
        const dx = ctl.target.x - panBasis.x, dz = ctl.target.z - panBasis.z, d = Math.hypot(dx, dz), dy = panBasis.y - ctl.target.y;
        if (d > panR || Math.abs(dy) > 0.01) { const k = d > panR ? panR / d : 1, nx = panBasis.x + dx * k, nz = panBasis.z + dz * k; cam.position.x += nx - ctl.target.x; cam.position.z += nz - ctl.target.z; cam.position.y += dy; ctl.target.set(nx, panBasis.y, nz); } }
    }
    stabSchritt(dt); kranSchritt(dt); kompassSchritt(dt); allSchritt(dt); orte.schritt?.(dt);
    /* Fundstücke: Wackeln bei Berührung, Flasche mit Klammer */
    for (const f of Object.values(FUNDE)) if (f.wackel > 0.01 && !f.haengt) { f.wackel *= Math.exp(-dt * 5); f.g.rotation.z = Math.sin(lt * 34) * 0.25 * f.wackel; } else if (!f.haengt) f.g.rotation.z = 0;
    M_feder(flascheZiel, flascheZiel.k, 60, 8, dt); klammerIn.position.x = lerp(-0.05, 0.17, flascheZiel.x);
    /* Esse */
    glutT = Math.max(0, glutT - dt); esseGlut.intensity = glutT > 0 ? 2.4 + Math.random() * 0.4 : 0; esseM.color.setHex(glutT > 0 ? 0xe9602b : F.eisen);
    /* Nebel */
    nebel.k = lerp(nebel.k, nebel.an ? 1 : 0, Math.min(1, dt / 0.5)); const nk = sm(0, 1, nebel.k);
    const dCam = modus === 'gehen' ? 0 : cam.position.distanceTo(ctl.target);
    const fn = modus === 'gehen' ? 60 : dCam * 0.9 + 40, ff = modus === 'gehen' ? 220 : dCam * 2.6 + 160;
    scene.fog.near = lerp(fn, 2, nk); scene.fog.far = lerp(ff, 9, nk); post.uniforms.uFog.value.set(imAll ? 2000 : scene.fog.near, imAll ? 4000 : scene.fog.far);
    if (nk > 0.001) { scene.background = nebelC.copy(himmelC).lerp(NEBELFARBE, nk); scene.fog.color.copy(scene.background); } else { scene.background = HIMMEL; scene.fog.color.setHex(0xeef3fb); }
    KUESTE.bild(dt, cam, scene.fog, nk);
    /* Sonne folgt dem Blick, Schatten nach Norden */
    const z = modus === 'gehen' ? _p.set(du.x, 0, du.z) : ctl.target; sun.target.position.copy(z); sun.position.copy(z).add(SONNE); const e = modus === 'gehen' ? 30 : 75;
    if (sun.shadow.camera.right !== e) { Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 5, far: 260 }); sun.shadow.camera.updateProjectionMatrix(); }
    /* Ringe, eigene Fahne */
    const puls = 1 + 0.08 * Math.sin(lt * 3); ringe.forEach(r => { const g = r.parent; r.scale.setScalar(puls * (modus === 'gehen' ? 0.45 : 1)); r.material.opacity = modus === 'gehen' ? cl((Math.hypot(g.position.x - du.x, g.position.z - du.z) - 4) / 10, 0, 0.9) : 0.9; });
    duMarke.visible = modus === 'totale' && !imAll; duMarke.position.set(du.x, Math.max(hoehe(du.x, du.z), 0), du.z); duMarke.rotation.y = du.yaw + Math.PI / 2;
    zielRing.visible = zielRing.visible && !!du.ziel;
    /* Fotokarten: in der Nähe größer, besuchte blasser */
    /* Polaroids: aus der Ferne größer (wie die Ortsschilder), beim Gehen echte Größe; im Nebel nur ganz nah */
    PFP.forEach(fp => { const O = pola.orte[fp.id]; if (!O) return; const b = PBODEN[fp.id]; const dd = modus === 'gehen' ? Math.hypot(fp.pos[0] - du.x, fp.pos[1] - du.z) : 50;
      const k = modus === 'gehen' ? 1 : cl(Math.hypot(fp.pos[0] - cam.position.x, b - cam.position.y, fp.pos[1] - cam.position.z) / 40, 1, 1.6);
      O.g.scale.setScalar(k); O.g.position.y = b + PH * k; O.g.visible = !imAll && (!nebel.an || dd < 9); });
    pola.update(lt, dt, aktivCam(), innerWidth, innerHeight, { ruhig: RM, weit: 400, wipp: () => 0.03 });
    /* Beschriftungen */
    const W = innerWidth, Hh = innerHeight;
    O.forEach(st => { if (!st.el) return; _p.set(st.pos[0], Math.max(hoehe(st.pos[0], st.pos[1]), 0) + (modus === 'gehen' ? 2.6 : 4), st.pos[1]); const d = _p.distanceTo(cam.position); _p.project(cam);
      const sicht = !imAll && _p.z < 1 && Math.abs(_p.x) < 1.1 && Math.abs(_p.y) < 1.1 && (modus === 'totale' || d < 60) && !(nebel.an && d > 10); st.el.style.display = sicht ? '' : 'none';
      st.sx = (_p.x + 1) / 2 * W; st.sy = (1 - _p.y) / 2 * Hh; st.sicht = sicht; });
    const sicht = O.filter(s => s.sicht).sort((a, b) => b.sy - a.sy), fest = [];
    const yMax = Hh - FR.B - 8;   /* Schilder bleiben über Blatt und Leiste */
    /* Ortspunkte meiden Flou, Zeile, Werkzeugkasten, Leiste und Blatt: lieber seitlich versetzt als verdeckt */
    const weg = [...(OR ? OR.hindernisse() : []), ...['#werkzeug', '#wz-anz', '#bar', '#vor', '#mehr.auf'].map(q => $(q)?.getBoundingClientRect()), blattOffen() ? $('#ui').getBoundingClientRect() : null].filter(q => q && q.width > 0);
    const imWeg = (x, y, w, h) => weg.find(q => x - w / 2 < q.right && x + w / 2 > q.left && y - h < q.bottom && y > q.top);
    for (const st of sicht) { st.el.classList.toggle('besucht', !!SP.besucht[st.id]); st.el.classList.toggle('leuchtet', !!leuchtAb && orte.ABS_VON(st.id) === leuchtAb);
      const w = st.el.offsetWidth || 120, hh = (st.el.offsetHeight || 30) + 6; let y = Math.min(st.sy, yMax); let xs = Math.max((W > 700 && FR.L ? FR.L + 40 : 0) + w / 2 + 6, Math.min(W - w / 2 - 6, st.sx));
      /* Ruhig: Schild steht immer über seinem Ort. Statt seitlich zu springen, blendet es weich aus, wenn es unter Bedienung oder einem näheren Schild läge. */
      const deckt = fest.find(f => Math.abs(f.x - xs) < (f.w + w) / 2 + 4 && Math.abs(f.y - y) < hh) || imWeg(xs, y, w, hh);
      st.el.style.opacity = deckt ? '0' : ''; st.el.style.pointerEvents = deckt ? 'none' : '';
      if (deckt) { st.el.style.transform = 'translate(' + xs.toFixed(0) + 'px,' + y.toFixed(0) + 'px) translate(-50%,-100%)'; continue; }
      fest.push({ x: xs, y, w }); st.el.style.transform = 'translate(' + xs.toFixed(0) + 'px,' + y.toFixed(0) + 'px) translate(-50%,-100%)'; }
    /* untersucht: lila Ring unter dem Fundstück am Magnetstab, Name darüber */
    { const u = werkzeug === 'stab' && modus === 'gehen' && !imAll ? untersucht : null; uRing.visible = !!u; uLabel.style.display = 'none';
      if (u) { const y0 = Math.max(hoehe(u.x, u.z), u.g.position.y) + 0.04; uRing.position.set(u.x, y0, u.z); uRing.scale.setScalar(1 + 0.08 * Math.sin(lt * 5)); _p.set(u.x, y0 + 0.45, u.z).project(cam);
        if (_p.z < 1 && Math.abs(_p.x) < 1 && Math.abs(_p.y) < 1) { const ux = (_p.x + 1) / 2 * W, uy = (1 - _p.y) / 2 * Hh; if (!imWeg(ux, uy, u.st.name.length * 7.5 + 20, 24)) { uLabel.textContent = u.st.name; uLabel.style.display = ''; uLabel.style.transform = 'translate(' + ux.toFixed(0) + 'px,' + uy.toFixed(0) + 'px) translate(-50%,-100%)'; } } } }
    fahnen.forEach(f => { _p.set(f.x, hoehe(f.x, f.z) + 2.1, f.z); _p.project(cam); const s = !imAll && _p.z < 1 && Math.abs(_p.x) < 1.1 && Math.abs(_p.y) < 1.1; f.el.style.display = s ? '' : 'none';
      if (s) f.el.style.transform = 'translate(' + ((_p.x + 1) / 2 * W).toFixed(0) + 'px,' + ((1 - _p.y) / 2 * Hh).toFixed(0) + 'px) translate(-50%,-100%)'; });
    /* Standort merken */
    if ((lt * 2 | 0) !== ((lt - dt) * 2 | 0)) { SP.du = { x: +du.x.toFixed(2), z: +du.z.toFixed(2), yaw: +du.yaw.toFixed(3) }; }
    if ((lt / 3 | 0) !== ((lt - dt) / 3 | 0)) sichern();
  }
  function frame() { const dt = Math.min(clock.getDelta(), 0.05); schritt(dt); render(); requestAnimationFrame(frame); }

  /* ---------------- Orientierung (stadt/orientierung.js) */
  OR = orientierung({ titel: 'Die Fundbüro-Insel', untertitel: 'Hier landet alles, was das Meer verliert. Du hilfst heute im Fundbüro.',
    abschnitte: orte.ABSCHNITTE.map(a => ({ id: a.id, name: a.name, kurz: a.kurz })), auftraege: orte.auftraege.map(a => ({ id: a.id, ort: a.ab, nr: a.nr, titel: a.titel })),
    stufe: id => orte.stufe(id), besucht: ab => (orte.ABSCHNITTE.find(a => a.id === ab)?.orte || []).some(o => SP.besucht[o]), wo, aktuell: naechster,
    naechsterSatz: (id, st) => orte.tuSatz(id, st), schritte: ['Vermuten', 'Ausprobieren', 'Erklären'],
    gehe: ab => { if (ab === 'totale') { zurTotale(); return; } const A_ = orte.ABSCHNITTE.find(a => a.id === ab); const n = naechsterIn(ab), z = n ? zielOrt(AUF(n.id), Math.max(1, orte.stufe(n.id))) : null;
      const o = z && z !== 'all' ? z : A_.orte[0]; if (imAll) zurueckAusAll(); oeffne(O.find(x => x.id === o)); },
    hinfuehren: id => hinfuehren(id), tipp: (id, st) => orte.tipp(id, st), figur: host => window.Wolke ? window.Wolke(host, { char: 'wolke' }) : null,
    blatt: $('#ui'), leiste: $('#bar'), startflug: startFlug, geaendert: () => groesse(),
    kopf: { zurueck: { href: '../dm5.html', text: '← Lernweg' },
      uebersicht: () => { autoZu = false; if (offen || !blattOffen()) { if (offen) zeigeUebersicht(); blattZu(false); } else blattZu(true); },
      schliessen: () => { autoZu = false; blattZu(true); } },
    los: () => { document.body.classList.add('ready'); OR.titelSetzen('Aufträge'); zeigeUebersicht(); blattZu(true); setTimeout(groesse, 30);
      if (!SP.hallo) { SP.hallo = 1; SP.intro = 1; sichern(); setTimeout(() => OR.flou.begruessung('Willkommen auf der Fundbüro-Insel! Unten siehst du vier Abschnitte, oben steht immer dein nächster Schritt.'), 500); } } });
  /* erster offener Auftrag eines Abschnitts und sein Ort (Ortsleiste) */
  function naechsterIn(ab) { const a = orte.auftraege.find(x => x.ab === ab && orte.stufe(x.id) < 3 && !orte.ohneKompass(x)) || orte.auftraege.find(x => x.ab === ab && orte.stufe(x.id) < 3); return a ? { ort: a.ort, id: a.id } : null; }

  /* ---------------- Werkzeugkasten: Gerät → Anzeige → Bedeutung, immer am selben Platz (rechts oben, am Handy unter der Werkzeugreihe) */
  const MG = OR.messgeraet($('#wz-anz'), { name: 'Werkzeug' });
  MG.el.querySelector('.or-mg-k').after($('#zug'), $('#kompass'));
  function werkzeugAnzeige() {
    const gb = !!SP.gebaut && !imAll, stabAn = werkzeug === 'stab';
    MG.el.querySelector('.or-mg-n').textContent = stabAn ? 'Magnetstab' : werkzeug === 'schaufel' ? 'Schaufel' : gb ? 'Kompass' : 'Hand';
    $('#zug').hidden = !stabAn; document.body.classList.toggle('wz-leer', werkzeug === 'hand' && !gb);
    let z;
    if (stabAn) { if (modus !== 'gehen') z = { titel: 'Federzug', anzeige: 'misst, wenn du gehst', bedeutung: 'Der Federzug zeigt, wie stark der Magnet an etwas zieht.' };
      else { const w = zugWert > 0.66 ? 'zieht stark' : zugWert > 0.25 ? 'zieht etwas' : zugWert > 0.04 ? 'zieht schwach' : 'zieht nicht'; const u = untersucht;
        z = { titel: 'Federzug', anzeige: w, wo: u ? 'über: ' + u.st.name : 'über dem Sand', bedeutung: zugWert > 0.04 ? 'In der Nähe steckt Eisen. Je stärker der Zug, desto näher bist du dran.' : 'Der Federzug zeigt, wie stark der Magnet an etwas zieht.' }; } }
    else if (gb) { const t = $('#k-t').textContent; z = { titel: 'Blickrichtung', anzeige: !SP.ablese ? 'Lies selbst ab' : t || 'Lies selbst ab', bedeutung: 'Das rote Ende zeigt nach Norden. Am Pfeil oben liest du ab, wohin du schaust.' }; }
    else if (werkzeug === 'schaufel') z = { titel: 'So geht es', anzeige: 'Tipp auf den Sand', bedeutung: 'Mit der Schaufel gräbst du im Sand vor dir.' };
    else z = { titel: 'So geht es', anzeige: 'Tipp auf ein Fundstück', bedeutung: 'Mit der Hand hebst du Dinge auf, auch wenn sie nicht anspringen.' };
    MG.setze([z]); }

  /* ---------------- los */
  { const b = $('#b-vorn'); let sicher = 0; b.onclick = () => { if (sicher) { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); return; } sicher = 1; b.textContent = 'Wirklich alles löschen?'; setTimeout(() => { sicher = 0; b.textContent = 'Von vorn beginnen'; }, 5000); }; }
  groesse(); zeigeUebersicht(); werkzeugAnzeige(); OR.start();
  /* einmal: Hinweis auf die Sofortbilder */
  if (!SP.polaTip) setTimeout(() => { if (SP.polaTip || !document.body.classList.contains('ready')) return; SP.polaTip = 1; sichern(); notiz('An den Pfosten hängen Sofortbilder. Sie zeigen echte Fotos: Tipp eins an.'); }, 15000);
  requestAnimationFrame(frame);
  window.__insel = { post, scene, sun, renderer, api, SP, M, du, setModus, setWerkzeug, oeffne: (id, b) => oeffne(O.find(s => s.id === id), b), kameraFlug, schritt, render, FUNDE, TEILE, kran, hebel, graben, tippen, insAll, zurueckAusAll, setNebel, fotoOeffnen,
    teleport: (x, z, yaw) => { du.x = x; du.z = z; if (yaw !== undefined) du.yaw = yaw; du.ziel = null; }, get modus() { return modus; }, get imAll() { return imAll; }, stabZ, schatz, cam, ctl,
    OR, orte, hinfuehren, naechster, zurTotale, notiz, werkzeugAnzeige, panBasis, get panR() { return panR; }, get offen() { return offen?.id || null; }, get werkzeug() { return werkzeug; }, get untersucht() { return untersucht?.id || null; },
    mitte: () => { const v = (modus === 'gehen' ? new THREE.Vector3(du.x - Math.sin(du.yaw) * 6, hoehe(du.x, du.z) + 1, du.z - Math.cos(du.yaw) * 6) : ctl.target.clone()).project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; } };
  return window.__insel;
}
