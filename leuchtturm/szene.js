/* Leuchtturm in der Gewitternacht: die Insel (Fels, Turm, Wärterhaus, Steg, Boot), Licht und das Innere für die Nahansichten.
   Nur Bauen, keine Bedienung. 1 Einheit = 1 m. Turm bei (0, 0), Kamera der Totalen im Süden (+z), Blick nach Norden (−z).
   Statische Teile werden je Material verschmolzen. Echte Lichter: Mond (Richtungslicht), Himmel, Blitz (Richtungslicht),
   Laterne und Wärterhaus (je ein Punktlicht). Fenster und Lampe sind leuchtende Flächen. */
import * as THREE from 'three';
import { toon, canvasTex } from '../stadt/lab-core.js';
import { inselR } from './meer.js';

/* Verschmelzen ohne Zusatzmodul: alle Teile nicht-indiziert, nur position, normal, uv */
function mergeGeometries(gs) {
  const teile = gs.map(g => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); return n; });
  const out = new THREE.BufferGeometry();
  for (const [k, d] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const len = teile.reduce((s, g) => s + g.attributes.position.count * d, 0), arr = new Float32Array(len); let o = 0;
    for (const g of teile) { const a = g.attributes[k], c = g.attributes.position.count; if (a) for (let i = 0; i < c; i++) for (let j = 0; j < d; j++) arr[o + i * d + j] = a.array[i * a.itemSize + j]; o += c * d; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, d)); }
  out.computeBoundingSphere(); return out;
}

const FONT = 'Figtree,"Avenir Next","Segoe UI",system-ui,sans-serif';
/* Palette: Labore (Quelle gelb, Messgerät lila, Plus rot, Minus blau, Kupfer) und Szenenfarben (Fels, Backstein, Schiefer, Turmrot) */
export const F = { tinte: 0x3f3c38, grau: 0x77716a, grau2: 0x9a948c, sand: 0xf1ebe3, weiss: 0xf8f4ef, metall: 0xcfd3d9, metall2: 0xb8bcc4, kupfer: 0xc98a4b,
  gelb: 0xf6bd3b, lila: 0x7558cc, rot: 0xde5a3c, blau: 0x4a97f2, warm: 0xffd457, hell: 0xfff6c9, orange: 0xff9f1c, thermisch: 0xd63e3e, gruen: 0x46a35f,
  /* Szenenfarben */
  fels: 0x4b4842, fels2: 0x3a3833, turmRot: 0xc0392f, turmWeiss: 0xefe9e0, backstein: 0x9a4d36, schiefer: 0x353844, holz: 0x6b4e36, holz2: 0x8a6a4a, messing: 0xc9a24e, glas: 0xbfd6e6, putz: 0xe9e1d5, boot: 0x2f5d7c };

export const FUSS = 3.6;                 /* Höhe des Felsplateaus */
export const TURM = { y0: FUSS, y1: FUSS + 30, r0: 3.4, r1: 2.35, wand: 0.42, gal: FUSS + 30, lat0: FUSS + 30.4, lat1: FUSS + 34.6, dach: FUSS + 36.3, spitze: FUSS + 39.4 };
export const LAMPE = new THREE.Vector3(0, TURM.lat0 + 2.0, 0);
export const HAUS = { x: 11, z: 2.2, w: 8, d: 6, h: 3.0 };
export const STEG = { th: 2.18, l: 13 };
const rT = y => THREE.MathUtils.lerp(TURM.r0, TURM.r1, (y - TURM.y0) / (TURM.y1 - TURM.y0));
export const turmRadius = rT;

let seed = 21; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const matC = {}; const m = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return matC[k] || (matC[k] = toon({ color: c, ...o })); };
const leucht = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
export const txt = (g, s, x, y, px, farbe = '#3f3c38', w = 800, al = 'center') => { g.fillStyle = farbe; g.font = w + ' ' + px + 'px ' + FONT; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(0.2, 'rgba(255,226,140,0.6)'); r.addColorStop(0.55, 'rgba(255,180,80,0.14)'); r.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
export const schein = (s, farbe = 0xffffff, o = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: farbe, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(s); return sp; };

/* Statische Teile sammeln und je Material verschmelzen */
function sammler() { const L = new Map(); return { add(geo, mat, mx) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mx) g.applyMatrix4(mx); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.color) { const c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      if (!L.has(mat)) L.set(mat, []); L.get(mat).push(g); },
    fertig(parent) { const out = []; for (const [mat, gs] of L) { const me = new THREE.Mesh(mergeGeometries(gs), mat); parent.add(me); out.push(me); } return out; } }; }
const M4 = (x, y, z, ry = 0, rx = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));

/* Fels: Höhe über dem Wasser (Plateau, dann steil ins Meer) */
export function hFels(x, z) { const r = Math.hypot(x, z), th = Math.atan2(z, x), R = inselR(th), n = r / R;
  const rau = (Math.sin(x * 0.9 + z * 0.4) + Math.sin(z * 1.3 - x * 0.7) + Math.sin(x * 2.3 + z * 1.9) * 0.5) * 0.18;
  if (n < 0.78) return FUSS + rau * 0.3; return FUSS - Math.pow((n - 0.78) / 0.36, 1.35) * (FUSS + 3.2) + rau * (0.6 + (n - 0.78) * 3); }

export function baueWelt(scene, opts = {}) {
  const welt = new THREE.Group(); scene.add(welt); const H = { welt };
  const S = sammler();

  /* ================= Licht ================= */
  const hemi = new THREE.HemisphereLight(0x5a6c96, 0x12151d, 0.7); scene.add(hemi);
  const mond = new THREE.DirectionalLight(0xb4c4e6, 1.35); mond.position.set(150, 120, 170); scene.add(mond); scene.add(mond.target);
  const blitzL = new THREE.DirectionalLight(0xdde2ff, 0); blitzL.position.set(-600, 500, -900); scene.add(blitzL);
  const latL = new THREE.PointLight(0xffc870, 600, 70, 1.6); latL.position.copy(LAMPE); scene.add(latL);
  const hausL = new THREE.PointLight(0xffc27a, 60, 16, 1.4); hausL.position.set(HAUS.x, FUSS + 2.4, HAUS.z); scene.add(hausL);
  H.licht = { hemi, mond, blitz: blitzL, laterne: latL, haus: hausL };

  /* ================= Fels ================= */
  { const NA = 120, NR = 26, pos = [], col = [], idx = [];
    for (let i = 0; i <= NR; i++) for (let j = 0; j < NA; j++) { const th = j / NA * Math.PI * 2, R = inselR(th), r = R * 1.16 * Math.pow(i / NR, 0.8); const x = Math.cos(th) * r, z = Math.sin(th) * r; const y = hFels(x, z);
      pos.push(x, y, z); const k = 0.75 + rnd() * 0.3 - Math.max(0, -y) * 0.08; const nass = y < 0.6 ? 0.7 : 1; col.push(k * nass, k * nass * 0.97, k * nass * 0.92); }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA, c = (i + 1) * NA + j, d = (i + 1) * NA + (j + 1) % NA; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const fels = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: F.fels, vertexColors: true })); welt.add(fels); H.fels = fels;
    /* Brocken am Ufer */
    const bg = new THREE.IcosahedronGeometry(1, 0); for (let i = 0; i < 34; i++) { const th = rnd() * 6.28; if (Math.abs(th - STEG.th) < 0.25) continue; const R = inselR(th) * (0.86 + rnd() * 0.2), x = Math.cos(th) * R, z = Math.sin(th) * R;
      const s = 0.9 + rnd() * 2.2; S.add(bg, m(i % 3 ? F.fels : F.fels2), M4(x, hFels(x, z) - s * 0.3, z, rnd() * 3, rnd(), rnd(), [s * (1 + rnd() * 0.6), s * (0.6 + rnd() * 0.5), s])); } }

  /* ================= Turm ================= */
  const T = TURM; const turm = new THREE.Group(); welt.add(turm); H.turm = { g: turm };
  /* Schaft als Drehkörper mit rot-weißen Ringen (zwei Hälften: die vordere fällt im Schnitt weg) */
  const BANDS = 6; const prof = [], farbe = []; for (let b = 0; b < BANDS; b++) { const ya = T.y0 + b / BANDS * (T.y1 - T.y0), yb = T.y0 + (b + 1) / BANDS * (T.y1 - T.y0);
    prof.push(new THREE.Vector2(rT(ya), ya), new THREE.Vector2(rT(yb), yb)); farbe.push(b % 2 ? F.turmWeiss : F.turmRot, b % 2 ? F.turmWeiss : F.turmRot); }
  const schaft = (phi0, len, innen) => { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p.x - (innen ? T.wand : 0), p.y)), 48, phi0, len); const c = new THREE.Color(); const col = [];
    const n = prof.length; for (let s = 0; s <= 48; s++) for (let i = 0; i < n; i++) { c.set(innen ? 0xb9b0a4 : farbe[i]); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
  const schaftMat = toon({ color: 0xffffff, vertexColors: true });
  const vorn = new THREE.Mesh(schaft(-Math.PI / 2, Math.PI), schaftMat), hinten = new THREE.Mesh(schaft(Math.PI / 2, Math.PI), schaftMat); turm.add(vorn, hinten);
  const innen = new THREE.Mesh(schaft(Math.PI / 2, Math.PI, true), toon({ color: 0xffffff, vertexColors: true, side: THREE.BackSide })); innen.visible = false; turm.add(innen);
  /* Schnittflächen (hell) links und rechts */
  const schnittG = (() => { const p = [], s = 1; for (const sx of [-1, 1]) { const a = [sx * rT(T.y0), T.y0], b = [sx * (rT(T.y0) - T.wand), T.y0], c = [sx * (rT(T.y1) - T.wand), T.y1], d = [sx * rT(T.y1), T.y1];
      p.push(...a, 0.02, ...b, 0.02, ...c, 0.02, ...a, 0.02, ...c, 0.02, ...d, 0.02); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();
  const schnitt = new THREE.Mesh(schnittG, leucht(0xd9d0c3, { side: THREE.DoubleSide })); schnitt.visible = false; turm.add(schnitt);
  /* Boden im Turm und Zwischenboden unter der Laterne */
  const boden = new THREE.Mesh(new THREE.CircleGeometry(rT(T.y0) - T.wand, 40), m(0x8c857b)); boden.rotation.x = -Math.PI / 2; boden.position.y = T.y0 + 0.03; turm.add(boden);
  /* helle Kontur gegen den Himmel: etwas größere Hülle, nur Rückseiten */
  const halo = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(T.r0 + 0.25, T.y0), new THREE.Vector2(T.r1 + 0.22, T.y1), new THREE.Vector2(T.r1 + 1.2, T.gal + 0.3), new THREE.Vector2(2.2, T.lat1), new THREE.Vector2(0.4, T.dach + 0.3)], 40),
    new THREE.MeshBasicMaterial({ color: 0x9fb2d6, side: THREE.BackSide, transparent: true, opacity: 0.28, depthWrite: false })); halo.renderOrder = 2; turm.add(halo); H.turm.halo = halo;
  /* Galerie mit Geländer */
  const gal = new THREE.Mesh(new THREE.CylinderGeometry(T.r1 + 1.15, T.r1 + 0.6, 0.45, 40), m(F.tinte)); gal.position.y = T.gal + 0.1; turm.add(gal);
  /* Geländer in zwei Hälften: die vordere fällt im Schnitt weg, damit nichts vor Lampe und Klemmen steht */
  const gelVorn = new THREE.Group(); turm.add(gelVorn); H.turm.gelVorn = gelVorn;
  const pfosten = new THREE.CylinderGeometry(0.045, 0.045, 1.15, 6); for (let i = 0; i < 28; i++) { const a = (i + 0.5) / 28 * Math.PI * 2, r = T.r1 + 1.05; if (Math.sin(a) > 0) { const p = new THREE.Mesh(pfosten, m(F.tinte)); p.position.set(Math.cos(a) * r, T.gal + 0.9, Math.sin(a) * r); gelVorn.add(p); } else S.add(pfosten, m(F.tinte), M4(Math.cos(a) * r, T.gal + 0.9, Math.sin(a) * r)); }
  const ring = new THREE.TorusGeometry(T.r1 + 1.05, 0.06, 6, 24, Math.PI); S.add(ring, m(F.tinte), M4(0, T.gal + 1.45, 0, 0, -Math.PI / 2)); S.add(ring, m(F.tinte), M4(0, T.gal + 0.9, 0, 0, -Math.PI / 2, 0, [1, 1, 0.7]));
  for (const [y, sz] of [[T.gal + 1.45, 1], [T.gal + 0.9, 0.7]]) { const rv = new THREE.Mesh(ring, m(F.tinte)); rv.position.y = y; rv.rotation.x = Math.PI / 2; rv.scale.z = sz; gelVorn.add(rv); }
  /* Laterne: Sockel, Glas mit Sprossen, Kuppel, Kugel, Fangstange */
  const lsock = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.05, 0.5, 32), m(F.tinte)); lsock.position.y = T.lat0 + 0.25; turm.add(lsock);
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, T.lat1 - T.lat0 - 0.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  glas.position.y = (T.lat0 + 0.5 + T.lat1) / 2; turm.add(glas); H.turm.glas = glas;
  const sprVorn = [];   /* vordere Sprossen: fallen im Schnitt weg */
  const spr = new THREE.BoxGeometry(0.1, T.lat1 - T.lat0 - 0.5, 0.1); for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2, M = M4(Math.cos(a) * 1.9, (T.lat0 + 0.5 + T.lat1) / 2, Math.sin(a) * 1.9, -a); if (Math.sin(a) > 0) { const q = new THREE.Mesh(spr, m(F.tinte)); q.applyMatrix4(M); sprVorn.push(q); } else S.add(spr, m(F.tinte), M); } sprVorn.forEach(q => gelVorn.add(q));
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(2.15, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), m(0x7a2a24)); kuppel.scale.y = 0.78; kuppel.position.y = T.lat1; turm.add(kuppel);
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 10), m(F.tinte)); kugel.position.y = T.dach + 0.1; turm.add(kugel);
  /* Fangstange (Kupfer, überhöht dick) */
  const fang = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, T.spitze - T.dach, 10), m(F.kupfer, { emissive: 0x3a2410 })); fang.position.y = (T.spitze + T.dach) / 2; turm.add(fang);
  const fangSpitze = new THREE.Vector3(0, T.spitze, 0); H.turm.spitze = fangSpitze;
  /* Ableiter: Kupferband außen am Turm herunter bis zum Erder im Fels (auf der Seite zur Kamera der Totalen) */
  const AZ = 0.42; const ax = Math.sin(AZ), az = Math.cos(AZ);
  const abPfad = [new THREE.Vector3(0, T.dach + 0.05, 0.25), new THREE.Vector3(ax * 1.2, T.lat1 + 1.0, az * 1.2), new THREE.Vector3(ax * 2.2, T.lat1 - 0.05, az * 2.2), new THREE.Vector3(ax * 2.2, T.lat0 + 0.05, az * 2.2),
    new THREE.Vector3(ax * (T.r1 + 1.2), T.gal + 0.32, az * (T.r1 + 1.2)), new THREE.Vector3(ax * (T.r1 + 1.2), T.gal - 0.1, az * (T.r1 + 1.2)), new THREE.Vector3(ax * (T.r1 + 0.08), T.gal - 0.5, az * (T.r1 + 0.08))];
  for (let k = 1; k <= 12; k++) { const y = T.gal - 0.5 - k / 12 * (T.gal - 0.5 - T.y0); abPfad.push(new THREE.Vector3(ax * (rT(y) + 0.08), y, az * (rT(y) + 0.08))); }
  const ex = ax * (T.r0 + 1.6), ez = az * (T.r0 + 1.6); abPfad.push(new THREE.Vector3(ax * (T.r0 + 0.5), hFels(ax * (T.r0 + 0.5), az * (T.r0 + 0.5)) + 0.12, az * (T.r0 + 0.5)), new THREE.Vector3(ex, hFels(ex, ez) + 0.12, ez));
  H.ableiterPfad = abPfad;
  const abKurve = new THREE.CatmullRomCurve3(abPfad, false, 'catmullrom', 0.05);
  const ableiter = new THREE.Mesh(new THREE.TubeGeometry(abKurve, 160, 0.09, 6, false), m(F.kupfer, { emissive: 0x4a2c12 })); turm.add(ableiter); H.turm.ableiter = ableiter;
  /* Erder: Klemme und Stab im Fels */
  const erder = new THREE.Group(); erder.position.set(ex, hFels(ex, ez), ez); const ek = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), m(F.metall2)); ek.position.y = 0.15; erder.add(ek);
  const es = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), m(F.kupfer)); es.position.y = -0.3; erder.add(es); turm.add(erder); H.turm.erder = erder;
  /* Lampe in der Laterne: Glaskolben, Sockel, Linse */
  const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshBasicMaterial({ color: F.hell, transparent: true })); lampe.position.copy(LAMPE); lampe.renderOrder = 1; turm.add(lampe);
  /* Glühwendel mit Haltedrähten: bei ausgeschalteter Lampe durch den Glaskolben zu sehen */
  { const w = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 14; w.push(new THREE.Vector3(-0.22 + 0.44 * t, Math.sin(a) * 0.05, Math.cos(a) * 0.05)); }
    const wd = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w), 120, 0.012, 4), new THREE.MeshBasicMaterial({ color: 0x3f3c38 })); wd.position.copy(LAMPE); turm.add(wd);
    for (const sx of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 4), wd.material); d.position.set(sx * 0.22, LAMPE.y - 0.25, 0); turm.add(d); } }
  const lSockel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.3, 16), m(F.tinte)); lSockel.position.set(0, LAMPE.y - 1.05, 0); turm.add(lSockel);
  const lGlow = schein(9, 0xffffff, 0.95); lGlow.position.copy(LAMPE); turm.add(lGlow);
  H.turm.lampe = lampe; H.turm.lampeGlow = lGlow;
  /* Lichtbündel: zwei gegenüberliegende, weich auslaufende Kegel (additiv) */
  const strahlMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uI: { value: 1 } },
    vertexShader: 'varying float vL; varying vec3 vN; varying vec3 vV; void main(){ vL = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uI; varying float vL; varying vec3 vN; varying vec3 vV; void main(){ float kante = pow(abs(dot(vN, vV)), 1.6); float l = 1.0 - vL; float a = uI * kante * pow(1.0 - l, 0.0) * (smoothstep(0.0, 0.08, l)) * pow(1.0 - l, 2.6) * 0.36; gl_FragColor = vec4(vec3(1.0, 0.88, 0.6) * a, 1.0); }' });
  const strahl = new THREE.Group(); strahl.position.copy(LAMPE); turm.add(strahl);
  for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(0.45, 15, 170, 32, 1, true); g.translate(0, -85, 0); g.rotateZ(Math.PI / 2); const k = new THREE.Mesh(g, strahlMat); k.rotation.y = s > 0 ? 0 : Math.PI; k.frustumCulled = false; k.renderOrder = 0.5; strahl.add(k);   /* vor der Wolke gezeichnet: die Wolke deckt den Kegel ab und wird nicht beige */ }
  strahl.rotation.z = -0.03; H.strahl = { g: strahl, mat: strahlMat };

  /* ================= Inneres des Turms (nur im Schnitt sichtbar) ================= */
  const innenG = new THREE.Group(); innenG.visible = false; turm.add(innenG); H.innen = innenG;
  const RI0 = rT(T.y0) - T.wand;
  /* Akkuschrank (Quelle: gelb) an der Rückwand, überhöht groß */
  const akku = new THREE.Group(); akku.position.set(-0.1, T.y0, -RI0 + 1.05); const ak = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 1.5), m(F.gelb)); ak.position.y = 1.7; akku.add(ak);
  const akT = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#fff6c9'; g.fillRect(0, 0, w, h); txt(g, 'Akku', w / 2, 40, 40); txt(g, '24 V', w / 2, 92, 46); txt(g, '+', 44, 38, 56, '#de5a3c'); txt(g, '−', 222, 38, 56, '#4a97f2'); });   /* Pole über den Klemmen A (+) und D (−) */
  const akS = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.15), new THREE.MeshBasicMaterial({ map: akT })); akS.position.set(-0.3, 1.75, 0.76); akku.add(akS);
  const schalter = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.3), m(F.tinte)); schalter.position.set(1.35, 1.6, 0.85); akku.add(schalter); H.schalter = schalter;
  const betrieb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), leucht(0x2a3a2e)); betrieb.position.set(1.35, 2.4, 0.78); akku.add(betrieb); H.betrieb = betrieb;
  innenG.add(akku); H.akku = akku;
  /* Klemmen als große Messinghülsen mit Kappe (Plus rot, Minus blau): A (Akku +), D (Akku −) oben auf dem Schrank, B (Lampe +), C (Lampe −) vor dem Lampensockel */
  const KL = { A: new THREE.Vector3(-1.0, T.y0 + 3.62, -RI0 + 1.55), D: new THREE.Vector3(0.6, T.y0 + 3.62, -RI0 + 1.55), B: new THREE.Vector3(-0.6, LAMPE.y - 1.2, 0.85), C: new THREE.Vector3(0.6, LAMPE.y - 1.2, 0.85) };
  const huelse = new THREE.CylinderGeometry(0.24, 0.24, 0.42, 16), kappe = new THREE.CylinderGeometry(0.26, 0.26, 0.12, 16);
  H.klemmen = {}; for (const [k, p] of Object.entries(KL)) { const c = new THREE.Mesh(huelse, m(F.messing, { emissive: 0x2a1e08 })); c.position.copy(p); const kp = new THREE.Mesh(kappe, m(k === 'A' || k === 'B' ? F.rot : F.blau)); kp.position.y = 0.26; c.add(kp); innenG.add(c); H.klemmen[k] = c; }
  /* Halter der Klemmen B und C am Lampensockel */
  S.add(new THREE.BoxGeometry(1.5, 0.12, 0.9), m(F.tinte), M4(0, LAMPE.y - 1.47, 0.5));
  /* Kabel: Hinleitung (rot) A → Wand → hinauf → B, Rückleitung (blau) C → hinunter → D */
  const wz = y => -(rT(y) - T.wand) + 0.22;
  const hin = [KL.A, new THREE.Vector3(-1.0, T.y0 + 4.0, wz(T.y0 + 4) + 0.45), new THREE.Vector3(-0.7, T.y0 + 4.6, wz(T.y0 + 4.6))]; for (let k = 1; k <= 10; k++) { const y = T.y0 + 4.6 + k / 10 * (T.y1 - 0.6 - T.y0 - 4.6); hin.push(new THREE.Vector3(-0.7, y, wz(y))); }
  hin.push(new THREE.Vector3(-0.7, T.lat0 + 0.3, -0.5), new THREE.Vector3(-0.65, LAMPE.y - 1.55, 0.5), KL.B);
  const rueck = hin.map(p => new THREE.Vector3(-p.x, p.y, p.z)).reverse(); rueck[0] = KL.C.clone(); rueck[rueck.length - 1] = KL.D.clone(); rueck[rueck.length - 2] = new THREE.Vector3(0.6, T.y0 + 4.0, wz(T.y0 + 4) + 0.45);
  H.pfade = { hin: new THREE.CatmullRomCurve3(hin, false, 'catmullrom', 0.1), rueck: new THREE.CatmullRomCurve3(rueck, false, 'catmullrom', 0.1),
    lampe: new THREE.CatmullRomCurve3([KL.B, new THREE.Vector3(-0.3, LAMPE.y - 0.45, 0.45), LAMPE.clone().add(new THREE.Vector3(0, 0.15, 0.4)), new THREE.Vector3(0.3, LAMPE.y - 0.45, 0.45), KL.C]),
    akku: new THREE.CatmullRomCurve3([KL.D, new THREE.Vector3(0.5, T.y0 + 1.0, -RI0 + 2.0), new THREE.Vector3(-0.9, T.y0 + 1.0, -RI0 + 2.0), KL.A]) };
  /* Kabel kupferbraun (hin) und grau (zurück), mit Schildern; Rot und Blau bleiben Plus und Minus vorbehalten */
  const kabelMat = { hin: m(F.kupfer), rueck: m(F.grau2) }; H.kabel = {};
  /* Schilder: Hinleitung hängt am Pluspol (A), Rückleitung am Minuspol (D) */
  for (const [k, x, t, pol, pf] of [['hin', -0.7, 'Hin', '+', '#de5a3c'], ['rueck', 0.7, 'Rück', '−', '#4a97f2']]) { const y = T.y0 + 4.5, tx = canvasTex(192, 64, (g, w, h) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); txt(g, t, 74, h / 2, 34); txt(g, pol, 160, h / 2, 46, pf); });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ map: tx })); sp.position.set(x + (x < 0 ? -0.95 : 0.95), y, wz(y) + 0.55); innenG.add(sp); }
  H.setQuerschnitt = A => { for (const k of ['hin', 'rueck']) { if (H.kabel[k]) { innenG.remove(H.kabel[k]); H.kabel[k].geometry.dispose(); } const r = 0.045 * Math.sqrt(A / 0.75) + 0.03; H.kabel[k] = new THREE.Mesh(new THREE.TubeGeometry(H.pfade[k], 260, r, 8, false), kabelMat[k]); innenG.add(H.kabel[k]); } };
  H.setQuerschnitt(1.5);
  innenG.add(new THREE.Mesh(new THREE.TubeGeometry(H.pfade.lampe, 60, 0.03, 5, false), m(F.tinte)));   /* Zuleitungsdrähte im Lampensockel */
  /* keine Treppe im Schnitt: nichts steht vor Akku und Kabeln */
  /* Kabelrollen am Turmfuß (antippen: Querschnitt wählen) */
  H.rollen = {}; [0.75, 1.5, 4].forEach((A, i) => { const g = new THREE.Group(); g.position.set(1.9, T.y0 + 0.45, -0.45 + i * 0.95); const sch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 20), m(F.holz2));
    const s2 = sch.clone(); sch.position.x = -0.22; s2.position.x = 0.22; sch.rotation.z = s2.rotation.z = Math.PI / 2; const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28 + 0.03 * i, 0.28 + 0.03 * i, 0.38, 16), m(F.tinte)); w.rotation.z = Math.PI / 2; g.add(sch, s2, w);
    g.position.y = T.y0 + 0.45; innenG.add(g); H.rollen[A] = g; });

  /* ================= Wärterhaus ================= */
  const haus = new THREE.Group(); haus.position.set(HAUS.x, FUSS, HAUS.z); welt.add(haus); H.haus = { g: haus };
  const bst = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9a4d36'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) { const o = (y % 2) * 14; g.fillStyle = ['#a65a40', '#8f4632', '#9d533a', '#86412f'][(x * 7 + y * 3) % 4]; g.fillRect(x * 29 - o + 1, y * 16 + 1, 27, 14); } });
  bst.wrapS = bst.wrapT = THREE.RepeatWrapping; bst.repeat.set(2, 1); bst.colorSpace = THREE.SRGBColorSpace;
  const wandM = toon({ map: bst }), putzM = m(F.putz), dachM = m(F.schiefer);
  const { w: HW, d: HD, h: HH } = HAUS;
  /* Wände (außen Backstein, innen Putz). Die Wand zur Kamera der Nahansicht (Süden, +z) ist halbhoch, damit man ins Zimmer sieht, wenn das Dach fehlt. */
  const wand = (w, h, x, z, ry, hoch = h) => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(w, hoch, 0.3), [wandM, wandM, wandM, wandM, putzM, wandM]); a.position.y = hoch / 2; g.add(a); g.position.set(x, 0, z); g.rotation.y = ry; haus.add(g); return g; };
  H.haus.waende = [wand(HW, HH, 0, -HD / 2, 0), wand(HD, HH, -HW / 2, 0, Math.PI / 2), wand(HD, HH, HW / 2, 0, -Math.PI / 2)];
  const sued = wand(HW, HH, 0, HD / 2, Math.PI); H.haus.sued = sued;
  const sockel = new THREE.Mesh(new THREE.BoxGeometry(HW + 0.6, 4, HD + 0.6), m(F.fels2)); sockel.position.y = -2; haus.add(sockel);
  const flur = new THREE.Mesh(new THREE.BoxGeometry(HW - 0.3, 0.1, HD - 0.3), m(F.holz)); flur.position.y = 0.05; haus.add(flur);
  /* Fenster (leuchtend warm) */
  const fensterM = new THREE.MeshBasicMaterial({ color: 0xffc96e }); H.haus.fensterM = fensterM;
  const fenster = (x, y, z, ry) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), fensterM); f.position.set(x, y, z); f.rotation.y = ry; haus.add(f); const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.05), m(F.weiss)); r.position.copy(f.position); r.rotation.y = ry; r.position.add(new THREE.Vector3(0, 0, 0).applyEuler(new THREE.Euler(0, ry, 0))); haus.add(r); return f; };
  const suedTeile = [fenster(-2, 1.7, HD / 2 + 0.17, 0), fenster(2.2, 1.7, HD / 2 + 0.17, 0)]; fenster(HW / 2 + 0.17, 1.7, 0, Math.PI / 2); fenster(-HW / 2 - 0.17, 1.7, -0.5, -Math.PI / 2);
  const tuer = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1), m(F.holz)); tuer.position.set(0.1, 1.05, HD / 2 + 0.16); haus.add(tuer); suedTeile.push(tuer);
  const fglow = [[-2, 1.7, HD / 2 + 0.6], [2.2, 1.7, HD / 2 + 0.6], [HW / 2 + 0.6, 1.7, 0]].map(p => { const s = schein(3.2, 0xffc96e, 0.55); s.position.set(...p); haus.add(s); return s; }); H.haus.fglow = fglow;
  suedTeile.push(fglow[0], fglow[1]); haus.children.forEach(c => { if (c.isMesh && c.geometry.type === 'BoxGeometry' && Math.abs(c.position.z - (HD / 2 + 0.17)) < 0.01) suedTeile.push(c); }); H.haus.suedTeile = suedTeile;
  /* Satteldach (abnehmbar in der Nahansicht) */
  const dach = new THREE.Group(); dach.position.y = HH; haus.add(dach); H.haus.dach = dach;
  const dachH = 2.2, sl = Math.hypot(HD / 2 + 0.4, dachH); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(HW + 0.8, 0.18, sl), dachM); p.position.set(0, dachH / 2, s * (HD / 4 + 0.2)); p.rotation.x = s * Math.atan2(dachH, HD / 2 + 0.4); dach.add(p); }
  const giebel = new THREE.Shape([new THREE.Vector2(-HD / 2, 0), new THREE.Vector2(HD / 2, 0), new THREE.Vector2(0, dachH)]); for (const s of [1, -1]) { const gg = new THREE.Mesh(new THREE.ShapeGeometry(giebel), wandM); gg.rotation.y = s * Math.PI / 2; gg.position.x = s * (HW / 2 + 0.05); dach.add(gg); }
  const kamin = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.7), wandM); kamin.position.set(-2.2, dachH - 0.1, -0.9); dach.add(kamin);
  /* Inneres: Sicherungskasten, Zuleitung, Geräte, Werkbank */
  const innenH = new THREE.Group(); haus.add(innenH); H.haus.innen = innenH;
  const ZY = 0.55, RW = -HD / 2 + 0.22;   /* Höhe der Sammelleitung an der Rückwand, Rückwand innen */
  const sk = new THREE.Group(); sk.position.set(-HW / 2 + 0.9, 1.5, RW + 0.15); const skk = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.25), m(F.metall2)); sk.add(skk);
  const skT = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); txt(g, '16 A', w / 2, h / 2, 34); }); const skS = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshBasicMaterial({ map: skT })); skS.position.set(0, 0.3, 0.13); sk.add(skS);
  const hebel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.16), m(F.tinte)); hebel.position.set(0, -0.15, 0.18); sk.add(hebel); H.haus.hebel = hebel; innenH.add(sk); H.haus.sk = sk;
  /* Zuleitung vom Festlandkabel: kommt durch die linke Wand in den Sicherungskasten */
  const zuP = [new THREE.Vector3(-HW / 2 - 1.6, -1.2, RW + 0.3), new THREE.Vector3(-HW / 2 - 0.4, 0.3, RW + 0.15), new THREE.Vector3(-HW / 2 + 0.4, 0.9, RW + 0.15), new THREE.Vector3(-HW / 2 + 0.75, 0.95, RW + 0.15)];
  const zu = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zuP), 30, 0.07, 6), m(F.tinte)); innenH.add(zu);
  /* Geräte (Positionen im Haus) und ihre Abzweige von der Sammelleitung */
  const GX = { lampe: -1.6, kuehl: -0.3, funk: 0.9, heiz: 2.0, kocher: 3.05 };
  const sammel = [new THREE.Vector3(-HW / 2 + 0.9, 0.95, RW + 0.12), new THREE.Vector3(-HW / 2 + 1.5, ZY, RW + 0.12), new THREE.Vector3(GX.kocher + 0.2, ZY, RW + 0.12)];
  H.haus.sammel = new THREE.CatmullRomCurve3(sammel, false, 'catmullrom', 0.05);
  const smesh = new THREE.Mesh(new THREE.TubeGeometry(H.haus.sammel, 60, 0.07, 6), m(F.tinte)); innenH.add(smesh);
  /* Jedes Gerät hängt mit Hinleiter (dunkel) und Rückleiter (grau) am Netz: Rückleiter 14 cm tiefer bzw. 12 cm daneben */
  const RV = new THREE.Vector3(0, -0.14, 0);
  H.haus.sammelR = new THREE.CatmullRomCurve3(sammel.map(p => p.clone().add(RV)), false, 'catmullrom', 0.05); innenH.add(new THREE.Mesh(new THREE.TubeGeometry(H.haus.sammelR, 60, 0.05, 6), m(F.grau2)));
  H.haus.zweige = {}; H.haus.zweigeR = {}; H.haus.geraete = {};
  const dose = new THREE.BoxGeometry(0.3, 0.3, 0.12);
  const zweig = (id, ziel) => { const x = GX[id]; const pts = [new THREE.Vector3(x, ZY, RW + 0.12), new THREE.Vector3(x, ZY - 0.1, RW + 0.3), ziel]; const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
    innenH.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.05, 6), m(F.tinte))); S.add(dose, m(F.weiss), M4(x + HAUS.x, ZY + FUSS, RW + 0.1 + HAUS.z)); H.haus.zweige[id] = c;
    const cR = new THREE.CatmullRomCurve3([new THREE.Vector3(x + 0.12, ZY - 0.14, RW + 0.12), new THREE.Vector3(x + 0.12, ZY - 0.22, RW + 0.3), ziel.clone().add(new THREE.Vector3(0.12, 0, 0))], false, 'catmullrom', 0.2);
    innenH.add(new THREE.Mesh(new THREE.TubeGeometry(cR, 20, 0.04, 6), m(F.grau2))); H.haus.zweigeR[id] = cR; };
  const geraet = (id, obj, ziel) => { obj.position.x += GX[id]; innenH.add(obj); H.haus.geraete[id] = obj; zweig(id, ziel.clone().add(new THREE.Vector3(GX[id], 0, 0))); };
  /* Deckenlampe: hängt an einem Balken (die Decke ist offen) */
  { const g = new THREE.Group(); const balken = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, HD), m(F.holz)); balken.position.set(0, HH - 0.1, 0); g.add(balken); const sch = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.35, 20, 1, true), m(F.weiss, { side: THREE.DoubleSide })); sch.position.set(0, HH - 0.9, 0.4); g.add(sch);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: F.hell })); bl.position.set(0, HH - 1.05, 0.4); g.add(bl); g.userData.leucht = bl;
    const kab = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8), m(F.tinte)); kab.position.set(0, HH - 0.5, 0.4); g.add(kab); geraet('lampe', g, new THREE.Vector3(0, HH - 0.3, RW + 0.3)); }
  { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.8), m(F.weiss)); k.position.set(0, 0.95, RW + 0.6); g.add(k); const gr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), m(F.grau)); gr.position.set(0.3, 1.25, RW + 1.02); g.add(gr);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.02), m(F.grau2)); l.position.set(0, 1.35, RW + 1.01); g.add(l); geraet('kuehl', g, new THREE.Vector3(0, 0.3, RW + 0.4)); }
  { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.7), m(F.holz2)); t.position.set(0, 0.45, RW + 0.5); g.add(t); const f = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.45), m(0x2c3136)); f.position.set(0, 1.1, RW + 0.45); g.add(f);
    const sk2 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.16), new THREE.MeshBasicMaterial({ color: 0x3a4a3a })); sk2.position.set(-0.12, 1.12, RW + 0.68); g.add(sk2); g.userData.leucht = sk2; const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9), m(F.tinte)); ant.position.set(0.25, 1.7, RW + 0.4); g.add(ant);
    geraet('funk', g, new THREE.Vector3(0, 0.95, RW + 0.3)); }
  { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.38), m(F.weiss)); k.position.set(0, 0.32, RW + 0.9); g.add(k); const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshBasicMaterial({ color: 0x3a2a24 })); gr.position.set(0, 0.34, RW + 1.1); g.add(gr); g.userData.leucht = gr;
    geraet('heiz', g, new THREE.Vector3(0, 0.3, RW + 0.72)); }
  { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.7), m(F.holz2)); t.position.set(0, 0.45, RW + 0.5); g.add(t); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 16), m(F.metall)); k.position.set(0, 1.07, RW + 0.5); g.add(k);
    const kl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2a1e1e })); kl.position.set(0.12, 0.98, RW + 0.66); g.add(kl); g.userData.leucht = kl; geraet('kocher', g, new THREE.Vector3(0, 0.95, RW + 0.4)); }
  H.haus.GX = GX; H.haus.RW = RW; H.haus.ZY = ZY;
  /* Werkbank (vorn rechts): Netzgerät (Quelle gelb), Vielfachmessgerät (lila), Reservelampe und Drahtwendel */
  const wb = new THREE.Group(); wb.position.set(1.6, 0, 1.3); innenH.add(wb); H.haus.werkbank = wb;
  const pl = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.1), m(F.holz2)); pl.position.y = 0.95; wb.add(pl); for (const [x, z] of [[-1.65, -0.45], [1.65, -0.45], [-1.65, 0.45], [1.65, 0.45]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), m(F.holz)); b.position.set(x, 0.45, z); wb.add(b); }
  /* Schaltung (Koordinaten der Werkbank): Netzgerät + → rote Leitung → Prüfling (linke Klemme, rechte Klemme) → schwarze Leitung → Amperemeter (Buchse A, COM)
     → blaue Leitung hinten herum → Netzgerät −. Voltmeter parallel am Prüfling. Der Prüfling sitzt im Prüfplatz PP; der andere steht abgeklemmt rechts (PARK). */
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), kv = pts => new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
  const buchse = (farbe, r = 0.035) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.07, 12), m(farbe)); return b; };
  const ng = new THREE.Group(); ng.position.set(-1.1, 1.01, -0.1); const ngk = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.55), m(F.gelb)); ngk.position.y = 0.25; ng.add(ngk);
  const ngA = canvasTex(192, 96, (g, w, h) => { g.fillStyle = '#e6eedf'; g.fillRect(0, 0, w, h); }); ngA.colorSpace = THREE.SRGBColorSpace; const nga = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22), new THREE.MeshBasicMaterial({ map: ngA })); nga.position.set(-0.08, 0.33, 0.28); ng.add(nga);
  const knopf = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), m(F.tinte)); knopf.rotation.x = Math.PI / 2; knopf.position.set(0.25, 0.15, 0.3); ng.add(knopf); wb.add(ng); H.haus.netzgeraet = { g: ng, anz: ngA, knopf };
  const BS = { ngM: V3(-1.4, 1.13, 0.19), ngP: V3(-1.22, 1.13, 0.19), amA: V3(0.75, 1.12, -0.22), amC: V3(0.95, 1.12, -0.22), vmP: V3(-0.1, 1.16, 0.38), vmM: V3(0.1, 1.16, 0.38) };
  for (const [k, f] of [['ngM', F.blau], ['ngP', F.rot]]) { const b = buchse(f); b.rotation.x = Math.PI / 2; b.position.copy(BS[k]).setZ(BS[k].z - 0.01); wb.add(b); }
  const polT = canvasTex(128, 48, (g, w, h) => { g.fillStyle = '#f6bd3b'; g.fillRect(0, 0, w, h); txt(g, '−', 32, h / 2, 44, '#2c6fc0'); txt(g, '+', 96, h / 2, 44, '#b8402a'); });
  { const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshBasicMaterial({ map: polT })); pp.position.set(-1.31, 1.22, 0.177); wb.add(pp); }
  /* Messgeräte: Amperemeter (lila, „A“) in Reihe, Voltmeter (lila, „V“) parallel am Prüfling */
  const schildT = (b, farbe = '#ffffff') => canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#7558cc'; g.fillRect(0, 0, w, h); txt(g, b, w / 2, h / 2 + 2, 46, farbe); });
  const mg = new THREE.Group(); mg.position.set(0.85, 1.01, 0.05); const mgk = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.62), m(F.lila)); mgk.position.y = 0.05; mg.add(mgk);
  const mgA = canvasTex(192, 96, (g, w, h) => { g.fillStyle = '#e6eedf'; g.fillRect(0, 0, w, h); }); mgA.colorSpace = THREE.SRGBColorSpace; const mga = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), new THREE.MeshBasicMaterial({ map: mgA })); mga.rotation.x = -Math.PI / 2; mga.position.set(0, 0.11, 0.02); mg.add(mga);
  const mgs = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: schildT('A') })); mgs.rotation.x = -Math.PI / 2; mgs.position.set(0, 0.105, 0.2); mg.add(mgs); wb.add(mg); H.haus.messgeraet = { g: mg, anz: mgA };
  for (const [k, f] of [['amA', F.rot], ['amC', F.tinte]]) { const b = buchse(f); b.position.copy(BS[k]); wb.add(b); }
  const vm = new THREE.Group(); vm.position.set(0, 1.01, 0.45); const vmk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.18), m(F.lila)); vmk.position.y = 0.07; vm.add(vmk);
  const vms = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: schildT('V') })); vms.rotation.x = -Math.PI / 2; vms.position.set(0, 0.145, 0.03); vm.add(vms); wb.add(vm); H.haus.voltmeter = vm;
  for (const [k, f] of [['vmP', F.rot], ['vmM', F.blau]]) { const b = buchse(f, 0.028); b.position.copy(BS[k]); wb.add(b); }
  /* Prüflinge: beide mit zwei Messingklemmen bei x = ±0,25 (Höhe 0,08 über der Platte) */
  const PP = V3(0, 1.01, 0.18), PARK = V3(1.47, 1.01, -0.05), KX = 0.25, KY = 0.08;
  const klemmenPaar = g => { const sockel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.2), m(F.weiss)); sockel.position.y = 0.02; g.add(sockel);
    for (const sx of [-1, 1]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12), m(F.messing, { emissive: 0x2a1e08 })); k.position.set(sx * KX, 0.06, 0); g.add(k); } };
  const res = new THREE.Group(); klemmenPaar(res); const fs = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.18, 14), m(F.tinte)); fs.position.y = 0.13; res.add(fs);
  const kb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8a8a80, transparent: true, opacity: 0.85 })); kb.position.y = 0.36; res.add(kb); res.userData.leucht = kb;
  for (const sx of [-1, 1]) res.add(new THREE.Mesh(new THREE.TubeGeometry(kv([V3(sx * KX, KY, 0), V3(sx * 0.18, 0.1, 0.02), V3(sx * 0.12, 0.08, 0)]), 8, 0.014, 5), m(F.tinte)));
  const lampeWeg = kv([V3(-KX, KY, 0), V3(-0.14, 0.09, 0), V3(-0.06, 0.24, 0), V3(-0.04, 0.38, 0), V3(0.04, 0.38, 0), V3(0.06, 0.24, 0), V3(0.14, 0.09, 0), V3(KX, KY, 0)]);
  wb.add(res); H.haus.reserve = res;
  const dw = new THREE.Group(); klemmenPaar(dw); const pfostenG = new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8);
  for (const sx of [-1, 1]) { const pf = new THREE.Mesh(pfostenG, m(F.metall2)); pf.position.set(sx * KX, KY + 0.1, 0); dw.add(pf); }
  const spPts = Array.from({ length: 60 }, (_, i) => V3(-0.19 + i / 59 * 0.38, 0.2 + Math.sin(i * 0.9) * 0.06, Math.cos(i * 0.9) * 0.06));
  const spirale = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spPts), 120, 0.015, 5), m(F.metall2, { emissive: 0x000000 })); dw.add(spirale);
  for (const [a, b] of [[V3(-KX, KY + 0.18, 0), spPts[0]], [V3(KX, KY + 0.18, 0), spPts[59]]]) dw.add(new THREE.Mesh(new THREE.TubeGeometry(kv([a, a.clone().lerp(b, 0.5), b]), 6, 0.012, 5), m(F.metall2)));
  const drahtWeg = new THREE.CatmullRomCurve3([V3(-KX, KY, 0), V3(-KX, KY + 0.18, 0), ...spPts, V3(KX, KY + 0.18, 0), V3(KX, KY, 0)]);
  wb.add(dw); H.haus.wendel = dw; H.haus.spirale = spirale;
  /* Leitungen: fest am Prüfplatz; der eingesetzte Prüfling sitzt mit seinen Klemmen genau an den Kabelenden */
  const KL_L = PP.clone().add(V3(-KX, KY + 0.04, 0)), KL_R = PP.clone().add(V3(KX, KY + 0.04, 0));
  const LT = {
    k1: kv([BS.ngP, V3(-1.22, 1.07, 0.34), V3(-0.75, 1.07, 0.34), V3(-0.42, 1.09, 0.22), KL_L]),
    k2: kv([KL_R, V3(0.45, 1.12, 0.12), V3(0.68, 1.16, -0.12), BS.amA]),
    am: kv([BS.amA, V3(0.85, 1.09, -0.17), BS.amC]),
    k3: kv([BS.amC, V3(0.98, 1.08, -0.4), V3(0.7, 1.05, -0.48), V3(-0.6, 1.05, -0.48), V3(-1.62, 1.05, -0.46), V3(-1.64, 1.05, 0.3), V3(-1.45, 1.06, 0.33), BS.ngM]),
    ng: kv([BS.ngM, V3(-1.33, 1.2, 0.02), BS.ngP]),
    v1: kv([BS.vmP, V3(-0.12, 1.24, 0.34), V3(-0.22, 1.22, 0.24), KL_L]),
    v2: kv([BS.vmM, V3(0.12, 1.24, 0.34), V3(0.22, 1.22, 0.24), KL_R]) };
  for (const [k, f, r] of [['k1', F.rot, 0.024], ['k2', F.tinte, 0.024], ['k3', F.blau, 0.024], ['v1', F.rot, 0.016], ['v2', F.blau, 0.016]]) wb.add(new THREE.Mesh(new THREE.TubeGeometry(LT[k], 48, r, 6), m(f)));
  /* Stromkreis in technischer Stromrichtung (+ → Prüfling → A → COM → −, im Netzgerät von − nach +), Koordinaten der Werkbank */
  const verschiebe = (k, d) => new THREE.CatmullRomCurve3(k.getPoints(60).map(p => p.add(d)));
  const PW = { lampe: verschiebe(lampeWeg, PP), draht: verschiebe(drahtWeg, PP) };
  H.haus.bank = { PP, PARK, LT, kreis: p => [LT.k1, PW[p], LT.k2, LT.am, LT.k3, LT.ng],
    /* Prüfling wechseln: der gewählte gleitet in den Prüfplatz, der andere abgeklemmt zur Seite */
    ziel: p => ({ lampe: p === 'lampe' ? PP : PARK, draht: p === 'draht' ? PP : PARK }) };
  res.position.copy(PARK); dw.position.copy(PP);

  /* ================= Steg und Boot ================= */
  { const th = STEG.th, R = inselR(th), dx = Math.cos(th), dz = Math.sin(th); const y = 2.3; const r0 = R * 0.86;
    const bohle = new THREE.BoxGeometry(2.2, 0.14, 0.32); const n = Math.round(STEG.l / 0.4); for (let i = 0; i < n; i++) { const r = r0 + i * 0.4; S.add(bohle, m(i % 3 ? F.holz : F.holz2), M4(dx * r, y, dz * r, -th + Math.PI / 2)); }
    const pf = new THREE.CylinderGeometry(0.13, 0.15, 5, 8); for (let i = 0; i <= 4; i++) { const r = r0 + 1 + i / 4 * (STEG.l - 1.6); for (const s of [-1, 1]) S.add(pf, m(F.holz), M4(dx * r - dz * s * 1.0, y - 2.2, dz * r + dx * s * 1.0)); }
    const end = r0 + STEG.l; H.bootAnker = new THREE.Vector3(dx * (end - 2.5) + dz * 2.6, 0, dz * (end - 2.5) - dx * 2.6); H.bootDir = th; H.stegEnde = new THREE.Vector3(dx * end, y, dz * end); }
  const boot = new THREE.Group(); { const rumpfS = new THREE.Shape(); rumpfS.moveTo(-2.6, 0.5); rumpfS.quadraticCurveTo(-2.4, -0.6, 0, -0.65); rumpfS.quadraticCurveTo(2.0, -0.6, 2.9, 0.65); rumpfS.lineTo(-2.6, 0.5);
    const rumpf = new THREE.Mesh(new THREE.ExtrudeGeometry(rumpfS, { depth: 1.7, bevelEnabled: false }), m(F.boot)); rumpf.position.z = -0.85; boot.add(rumpf);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 1.6), m(F.holz2)); deck.position.y = 0.35; boot.add(deck); const kab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.2), m(F.weiss)); kab.position.set(-0.6, 0.85, 0); boot.add(kab);
    const lt = schein(1.3, 0xff6655, 0.9); lt.position.set(2.2, 1.0, 0); boot.add(lt); }
  welt.add(boot); H.boot = boot;

  /* ================= Ferne: winzige Lichter am Horizont ================= */
  H.ferne = [[-2300, 6, -3600, 0xffd9a0], [1900, 5, -4200, 0xff7766], [3200, 8, -2600, 0xffffff]].map(([x, y, z, c]) => { const s = schein(70, c, 0.8); s.position.set(x, y, z); scene.add(s); return s; });

  S.fertig(welt);
  return { welt, H };
}
