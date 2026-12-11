/* Drei Häuser im Winter: die Welt (Geometrie, Licht, Himmel). Nur Bauen, keine Bedienung.
   1 Einheit = 1 m. Die Häuser stehen mit der Fassade bei z = 0 und schauen nach +z auf die Straße.
   Statische Teile werden je Bereich und Material verschmolzen (wenige Zeichenaufrufe). Jeder Bereich hat eine Art,
   über die haeuser.js im Wärmebild die Temperatur zuordnet. Leuchten ist gebacken: Fenster und Laternen sind
   unbeleuchtete Flächen und Glühbilder, echte Lichter gibt es nur wenige. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toon, canvasTex } from '../stadt/lab-core.js';

const FONT = 'Figtree,"Avenir Next","Segoe UI",system-ui,sans-serif';
/* Palette (nur Farben, die es in den Laboren und der Hütte schon gibt) */
export const F = { schnee: 0xf8f4ef, schneeS: 0xeef3fb, matsch: 0xcfd3d9, asphalt: 0x5a5650, tinte: 0x3f3c38, stein: 0xcfc6bb, sand: 0xf1ebe3, sand2: 0xebe4dc,
  weiss: 0xf8f4ef, holz: 0xb89a74, holzD: 0x8a6a4a, grau: 0x77716a, grau2: 0x9a948c, metall: 0xcfd3d9, apricot: 0xfbb98e, kupfer: 0xc98a4b,
  warm: 0xffd457, warm2: 0xf6bd3b, hell: 0xfff6c9, nacht: 0x0f0e17, nacht2: 0x1b1838, nacht3: 0x2b2838, blau: 0x4a97f2, blau2: 0x2e6fdc, glas: 0xd8e6f0,
  rot: 0xd63e3e, rot2: 0xde5a3c, orange: 0xe9602b, gruen: 0x2f8a4a, gruen2: 0x4f8f5f, petrol: 0x13897a, lila: 0x7558cc, braun: 0xa8763e };

export const BW = 12.5, BT = 11, DT = 5.4;     /* Hausbreite, Haustiefe, Tiefe der offenen Wohnung */
export const HS = {
  gas: { cx: -12.5, sockel: 1.2, gh: 3.4, typ: 'alt', tuer: -3.2 },
  fw: { cx: 0, sockel: 0.6, gh: 2.9, typ: 'mitte', tuer: 4.3 },
  wp: { cx: 12.5, sockel: 0.5, gh: 2.8, typ: 'block', tuer: -4.4 } };
for (const k in HS) { const h = HS[k]; h.fb = h.sockel + h.gh; h.traufe = h.sockel + 4 * h.gh; }
export const KELLER = { fw: [-5.8, 2.2], wp: [10.0, 18.4] };   /* x-Bereiche der aufgeschnittenen Keller (vorn offen) */
export const STR = { geh: 3.6, fahr0: 4.0, fahr1: 10.6, geh2: 13.4 };
export const KT = 2.6, GRUBE = STR.fahr0;                       /* Kellertiefe; der Schnitt vor dem Keller reicht bis zur Bordsteinkante */
export const TRASSE_Z = 6.2, TRASSE_Y = -1.1;
export const KW = { x: 500, z: -440 };                         /* Heizkraftwerk am Horizont, in der Lücke rechts neben Nr. 16 */

/* ---------- Hilfen */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rboxG = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const matC = {}; const m = c => matC[c] || (matC[c] = toon({ color: c }));
/* Innenräume und Keller: Licht gebacken, die Flächen leuchten etwas selbst (statt vieler Punktlichter) */
const matI = {}; const mi = c => matI[c] || (matI[c] = toon({ color: c, emissive: c, emissiveIntensity: 0.34 }));
const matK = {}; const mk = c => matK[c] || (matK[c] = toon({ color: c, emissive: c, emissiveIntensity: 0.3 }));
const bas = {}; const basic = (c, o = {}) => { const k = c + JSON.stringify(o); return bas[k] || (bas[k] = new THREE.MeshBasicMaterial({ color: c, ...o })); };

/* Glühbild (weicher Kreis), additiv */
const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,246,201,1)'); r.addColorStop(0.25, 'rgba(255,212,87,0.55)'); r.addColorStop(0.6, 'rgba(246,189,59,0.12)'); r.addColorStop(1, 'rgba(246,189,59,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const glowTexRot = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,230,220,1)'); r.addColorStop(0.3, 'rgba(214,62,62,0.8)'); r.addColorStop(1, 'rgba(214,62,62,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
export function glow(farbe = 0xffffff, s = 1, tex = glowTex, op = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: farbe, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: true }));
  sp.scale.set(s, s, 1); sp.userData.modell = true; sp.userData.glow = true; return sp; }

/* Sammler: Teile je Bereich (Art) und Material sammeln, am Ende verschmelzen */
function sammler() {
  const B = new Map();
  const add = (art, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(o.matrix);
    const k = art + '|' + mat.uuid; if (!B.has(k)) B.set(k, { art, mat, geos: [] }); B.get(k).geos.push(g); };
  const fertig = (parent, liste) => { for (const { art, mat, geos } of B.values()) {
      let n = 0; geos.forEach(g => n += g.attributes.position.count);
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
      geos.forEach(g => { pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.computeBoundingSphere();
      const me = new THREE.Mesh(geo, mat); me.userData.art = art; if (mat.isMeshBasicMaterial && !mat.userData.kontur) me.userData.modell = true; parent.add(me); liste.push(me); }
    B.clear(); };
  return { add, fertig };
}

/* Schrift auf einer kleinen Tafel (Klingelschild, Energieklasse, Hausnummer) */
function tafel(w, h, zeichne, ppu = 220) {
  const t = canvasTex(Math.round(w * ppu), Math.round(h * ppu), zeichne);
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: true }));
  me.userData.modell = true; return me; }
const txt = (g, s, x, y, px, farbe = '#3f3c38', w = 800, al = 'center') => { g.fillStyle = farbe; g.font = w + ' ' + px + 'px ' + FONT; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };

/* ====================================================================== Aufbau */
export function baueWelt(scene) {
  const S = sammler(), WB = [];   /* WB: Meshes mit userData.art fürs Wärmebild */
  const welt = new THREE.Group(); scene.add(welt);
  const H = { wohnung: {}, keller: {} };   /* Griffe auf bewegliche oder leuchtende Teile */

  /* ---------------- Himmel mit Verlauf, Sterne, Mond */
  const himmelM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uOben: { value: new THREE.Color(F.nacht) }, uMitte: { value: new THREE.Color(F.nacht2) }, uUnten: { value: new THREE.Color(0x2b2838) }, uWB: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uOben, uMitte, uUnten; uniform float uWB; varying vec3 vP; void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(uUnten, uMitte, smoothstep(0.0, 0.16, h)); c = mix(c, uOben, smoothstep(0.12, 0.7, h)); gl_FragColor = vec4(mix(c, vec3(0.0048, 0.0044, 0.008), uWB), 1.0);\n#include <colorspace_fragment>\n}' });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 16), himmelM); himmel.userData.modell = true; himmel.renderOrder = -10; scene.add(himmel); H.himmel = himmel;
  { const N = 1400, p = new Float32Array(N * 3), a = new Float32Array(N), s = new Float32Array(N);
    for (let i = 0; i < N; i++) { const u = rnd() * Math.PI * 2, v = Math.pow(rnd(), 0.75) * 0.95 + 0.06; const r = 2450;
      p.set([Math.cos(u) * Math.cos(v * 1.45) * r, Math.sin(v * 1.45) * r, Math.sin(u) * Math.cos(v * 1.45) * r], i * 3); a[i] = rnd() * 6.28; s[i] = rnd() < 0.06 ? 3.2 : 1.1 + rnd() * 1.4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(a, 1)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT: { value: 0 }, uPR: { value: 1 } },
      vertexShader: 'attribute float aPh; attribute float aS; uniform float uT, uPR; varying float vA; void main(){ vA = 0.55 + 0.45 * sin(uT * (0.8 + fract(aPh) * 1.7) + aPh * 3.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * uPR; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; gl_FragColor = vec4(1.0, 0.97, 0.9, vA * smoothstep(0.5, 0.1, r)); }' });
    const st = new THREE.Points(g, mt); st.userData.modell = true; st.renderOrder = -9; scene.add(st); H.sterne = st; }
  { const mond = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: F.hell, fog: false })); mond.position.set(-500, 1150, -1700); mond.scale.setScalar(4.2); mond.lookAt(0, 0, 0); mond.userData.modell = true; scene.add(mond);
    const mg = glow(0xd8e6f0, 380, glowTex, 0.35); mg.material.fog = false; mg.position.copy(mond.position); scene.add(mg); H.mond = [mond, mg]; }

  /* ---------------- Licht: Himmel, Mond, wenige Punktlichter */
  const hemi = new THREE.HemisphereLight(0x9cc3e6, 0x1b1838, 0.55); scene.add(hemi);
  const mondL = new THREE.DirectionalLight(0xd8e6f0, 0.55); mondL.position.set(60, 90, 80); scene.add(mondL);
  H.licht = { hemi, mondL };

  /* ---------------- Boden: Schnee mit Gruben vor den aufgeschnittenen Kellern, Straße, Gehwege */
  { const sh = new THREE.Shape([new THREE.Vector2(-1400, -1400), new THREE.Vector2(1400, -1400), new THREE.Vector2(1400, 1400), new THREE.Vector2(-1400, 1400)]);
    /* Straße (Fahrbahn) ist ein eigenes Band */
    /* ein einziges Loch: Fahrbahn mit den beiden Schnitten vor den Kellern (sich berührende Löcher zerlegt earcut nicht sauber) */
    const L = [new THREE.Vector2(-900, -STR.fahr0), new THREE.Vector2(-900, -STR.fahr1), new THREE.Vector2(900, -STR.fahr1), new THREE.Vector2(900, -STR.fahr0)];
    Object.values(KELLER).sort((p, q) => q[0] - p[0]).forEach(([a, b]) => L.push(new THREE.Vector2(b, -GRUBE), new THREE.Vector2(b, 0), new THREE.Vector2(a, 0), new THREE.Vector2(a, -GRUBE)));
    sh.holes.push(new THREE.Path(L));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);   /* Shape-y → −z */
    const boden = new THREE.Mesh(g, m(F.schnee)); boden.userData.art = 'schnee'; welt.add(boden); WB.push(boden); }
  /* Fahrbahn: festgefahrener Schnee, darüber der geschmolzene Streifen über der Fernwärmetrasse */
  const strasseM = toon({ color: F.matsch, transparent: true, opacity: 1 });
  const strasse = new THREE.Mesh(new THREE.PlaneGeometry(1800, STR.fahr1 - STR.fahr0).rotateX(-Math.PI / 2), strasseM); strasse.position.set(0, -0.02, (STR.fahr0 + STR.fahr1) / 2); strasse.userData.art = 'strasse'; welt.add(strasse); WB.push(strasse); H.strasse = strasse;
  const streifenM = toon({ color: F.asphalt, transparent: true, opacity: 1 });
  { const st = new THREE.Mesh(boxG(KW.x - 38, 0.02, 2.2), streifenM); st.position.set((KW.x - 38) / 2 - 2.15, -0.01, TRASSE_Z); st.userData.art = 'trasse-boden'; welt.add(st); WB.push(st);
    const st3 = new THREE.Mesh(boxG(1.5, 0.02, TRASSE_Z - STR.fahr0 + 0.75), streifenM); st3.position.set(-1.4, -0.01, (STR.fahr0 + TRASSE_Z + 0.75) / 2); st3.userData.art = 'trasse-boden'; welt.add(st3); WB.push(st3);
    H.streifen = [st, st3];
    /* Reifenspuren: dunklere Bahnen im festgefahrenen Schnee */
    const spurM = toon({ color: F.grau2, transparent: true, opacity: 1 });
    for (const z of [5.0, 7.0, 8.2, 10.0]) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(1800, 0.38).rotateX(-Math.PI / 2), spurM); sp.position.set(0, -0.012, z); sp.userData.art = 'strasse'; welt.add(sp); WB.push(sp); H.streifen.push(sp); } }
  /* Reifenspuren und Bordsteine */
  for (const z of [STR.fahr0, STR.fahr1]) S.add('schnee', boxG(1800, 0.18, 0.28), m(F.stein), 0, -0.03, z);
  /* Gehweg: Platten unter dünnem Schnee, Schneewälle an der Bordsteinkante */
  /* Schneewall an der Bordsteinkante: ein langer, weicher Wall mit Lücken an den Laternen und Einfahrten */
  for (const [a, b] of [[-90, -26], [-23, -7.5], [3.0, 5.2], [7.5, 9.4], [19.2, 21.5], [23.5, 44], [46, 120]]) S.add('schnee', rboxG(b - a, 0.38, 0.75, 0.18), m(F.schnee), (a + b) / 2, 0.08, STR.fahr0 - 0.5);
  for (const [a, b] of [[-90, -16], [-14, 13], [15, 120]]) S.add('schnee', rboxG(b - a, 0.32, 0.6, 0.15), m(F.schnee), (a + b) / 2, 0.08, STR.fahr1 + 0.45);
  /* Schnitt vor den Kellern: Gehwegplatte und Erdreich bis zur Bordsteinkante weggeschnitten (kein Geländer).
     Seitenwände und eine Erdschnittfläche links und rechts zeigen den Boden im Querschnitt. */
  for (const k in KELLER) { const [a, b] = KELLER[k], cx = (a + b) / 2, w = b - a, L = GRUBE + 2.5;
    for (const x of [a, b]) { S.add('erde', boxG(0.12, KT + 0.3, L), m(F.holzD), x, -KT / 2 - 0.15, L / 2 - 0.05);
      S.add('erde', boxG(0.14, 0.22, L), m(F.stein), x, -0.11, L / 2 - 0.05);
      for (const y of [-0.6, -1.35, -2.1]) S.add('erde', boxG(0.13, 0.05, L), m(F.kupfer), x, y, L / 2 - 0.05); }
    S.add('erde', boxG(w, 0.08, L), m(F.grau), cx, -KT - 0.04, L / 2);
    /* Erdschnitt quer zur Straße, links und rechts der Öffnung (Blick aus dem Schnitt) */
    for (const [x0, x1] of [[a - 9, a], [b, b + 9]]) { const ww = x1 - x0, xm = (x0 + x1) / 2;
      S.add('erde', boxG(ww, KT + 0.3, 0.1), m(F.holzD), xm, -KT / 2 - 0.15, GRUBE); S.add('erde', boxG(ww, 0.22, 0.12), m(F.stein), xm, -0.11, GRUBE);
      for (const y of [-0.6, -1.35, -2.1]) S.add('erde', boxG(ww, 0.05, 0.11), m(F.kupfer), xm, y, GRUBE + 0.005); }
    S.add('erde', boxG(w + 0.2, 0.2, 0.14), m(F.stein), cx, -0.1, GRUBE); }

  /* ---------------- Fernwärmetrasse: zwei Rohre unter der Straße (Röntgenblick), Abzweig in den Keller von Nr. 14 */
  const trasse = new THREE.Group(); welt.add(trasse); H.trasse = trasse;
  { const rohrM = { vor: toon({ color: F.rot2 }), rueck: toon({ color: F.blau }) }; const daemm = toon({ color: F.metall });
    const lang = KW.x - 40; const zx = -1.4;
    [['vor', TRASSE_Z - 0.32, zx - 0.32], ['rueck', TRASSE_Z + 0.32, zx + 0.32]].forEach(([k, z, x]) => {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, lang, 14), daemm); r.rotation.z = Math.PI / 2; r.position.set(zx + lang / 2 - 0.3, TRASSE_Y, z); trasse.add(r);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.3, 14), rohrM[k]); s.rotation.z = Math.PI / 2; s.position.set(zx - 0.2, TRASSE_Y, z); trasse.add(s);
      /* Abzweig unter dem Gehweg zur Grube */
      const ab = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, z - GRUBE + 0.3, 12), rohrM[k]); ab.rotation.x = Math.PI / 2; ab.position.set(x, TRASSE_Y, (z + GRUBE - 0.3) / 2); trasse.add(ab);
      /* durch die Grube in den Keller */
      const kr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, GRUBE + 2.25, 12), rohrM[k]); kr.rotation.x = Math.PI / 2; kr.position.set(x, TRASSE_Y, (GRUBE - 2.25) / 2); welt.add(kr); kr.userData.art = 'fw-rohr-' + k; WB.push(kr); });
    trasse.children.forEach(c => { c.userData.art = 'trasse'; WB.push(c); }); }

  /* ---------------- Die drei Häuser */
  const fensterLicht = []; const innenLichter = [];
  for (const k in HS) baueHaus(k);
  function baueHaus(k) {
    const h = HS[k], cx = h.cx, x0 = cx - BW / 2, x1 = cx + BW / 2, fb = h.fb, fo = fb + h.gh, top = h.traufe;
    const fass = { alt: F.stein, mitte: F.apricot, block: F.sand2 }[h.typ], fass2 = { alt: F.sand, mitte: F.sand, block: F.metall }[h.typ];
    const sockelF = { alt: F.grau, mitte: F.holzD, block: F.grau2 }[h.typ];
    const A = 'fassade:' + k;
    /* Baukörper: unter und über der offenen Wohnung massiv, in der Wohnung nur Hülle */
    S.add(A, boxG(BW, fb, BT), m(fass), cx, fb / 2, -BT / 2);
    S.add(A, boxG(BW, top - fo, BT), m(fass), cx, (top + fo) / 2, -BT / 2);
    S.add(A, boxG(BW, h.gh, BT - DT), m(fass), cx, fb + h.gh / 2, -DT - (BT - DT) / 2);
    S.add(A, boxG(0.35, h.gh, DT), m(fass), x0 + 0.175, fb + h.gh / 2, -DT / 2); S.add(A, boxG(0.35, h.gh, DT), m(fass), x1 - 0.175, fb + h.gh / 2, -DT / 2);
    /* Sockel */
    S.add(A, boxG(BW + 0.02, h.sockel, 0.12), m(sockelF), cx, h.sockel / 2, 0.06);
    /* Gesimse und Bänder */
    if (h.typ === 'alt') { for (let i = 0; i <= 4; i++) { if (i === 1 || i === 2) { S.add(A, boxG(BW, 0.22, 0.3), m(fass2), cx, h.sockel + i * h.gh - 0.02, 0.15); continue; }
        S.add(A, boxG(BW + 0.1, i === 4 ? 0.5 : 0.24, i === 4 ? 0.55 : 0.3), m(fass2), cx, h.sockel + i * h.gh + (i === 4 ? 0.1 : -0.04), i === 4 ? 0.27 : 0.15); }
      for (const xs of [x0 + 0.25, x1 - 0.25]) S.add(A, boxG(0.5, top - h.sockel, 0.18), m(fass2), xs, (top + h.sockel) / 2, 0.09); }
    if (h.typ === 'mitte') S.add(A, rboxG(BW + 0.2, 0.18, 0.5, 0.04), m(F.sand), cx, top + 0.05, 0.2);
    if (h.typ === 'block') { for (let i = 1; i <= 4; i++) if (i !== 1 && i !== 2) S.add(A, boxG(BW, 0.28, 0.12), m(fass2), cx, h.sockel + i * h.gh - 0.14, 0.06);
      S.add(A, boxG(BW + 0.1, 0.5, 0.3), m(F.grau2), cx, top + 0.25, 0.1); }
    /* Fenster der geschlossenen Wohnungen */
    const fe = { alt: { n: 4, w: 1.25, hh: 2.1, y: 0.75 }, mitte: { n: 5, w: 1.25, hh: 1.4, y: 0.85 }, block: { n: 4, w: 2.0, hh: 1.45, y: 0.8 } }[h.typ];
    for (let st = 0; st < 4; st++) { if (st === 1) continue; const yb = h.sockel + st * h.gh + fe.y;
      for (let i = 0; i < fe.n; i++) { const x = cx - BW / 2 + (i + 0.5) * BW / fe.n; if (st === 0 && Math.abs(x - (cx + h.tuer)) < fe.w * 0.9) continue;
        fenster(k, x, yb, fe.w, fe.hh, h.typ, st, true); } }
    /* Dachgauben, Dach */
    if (h.typ === 'alt') {
      const dh = 5.6, dt = BT + 0.6;
      const dachG = new THREE.BufferGeometry(); const zf = 0.45, zb = -BT - 0.15, zm = -BT / 2, yr = top + dh;
      const P = [x0 - 0.05, top, zf, x1 + 0.05, top, zf, x1 + 0.05, yr, zm, x0 - 0.05, top, zf, x1 + 0.05, yr, zm, x0 - 0.05, yr, zm,
        x0 - 0.05, top, zb, x0 - 0.05, yr, zm, x1 + 0.05, yr, zm, x0 - 0.05, top, zb, x1 + 0.05, yr, zm, x1 + 0.05, top, zb];
      dachG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dachG.computeVertexNormals();
      S.add('dach:' + k, dachG, m(F.schnee), 0, 0.12, 0);
      const dachU = dachG.clone(); S.add('dach:' + k, dachU, m(F.holzD), 0, 0, 0);
      /* Giebelwände */
      const gs = new THREE.Shape([new THREE.Vector2(-zf, top), new THREE.Vector2(-zm, yr), new THREE.Vector2(-zb, top)]);
      for (const xs of [x0, x1]) { const gg = new THREE.ExtrudeGeometry(gs, { depth: 0.2, bevelEnabled: false }); gg.rotateY(Math.PI / 2); S.add(A, gg, m(fass), xs - 0.1, 0, 0); }
      /* zwei Gauben mit Licht */
      for (const gx of [cx - 3.1, cx + 3.1]) { const gz = -1.7, gy = top + 1.6;
        S.add('dach:' + k, rboxG(1.9, 1.7, 1.6, 0.05), m(fass), gx, gy, gz); S.add('dach:' + k, rboxG(2.2, 0.25, 2.0, 0.06), m(F.schnee), gx, gy + 1.0, gz - 0.1);
        fensterFlaeche(k, gx, gy - 0.55, gz + 0.81, 1.0, 1.1, rnd() < 0.6, 'dach'); }
      /* Schornsteine mit Schnee */
      for (const sx of [cx - 4.6, cx + 1.2]) { S.add('schlot:' + k, rboxG(0.8, 2.6, 0.8, 0.04), m(F.holzD), sx, yr - 0.6, zm + 0.9); S.add('schlot:' + k, rboxG(0.95, 0.18, 0.95, 0.05), m(F.schnee), sx, yr + 0.75, zm + 0.9); }
      /* Abgasrohr der Gastherme über Dach */
      S.add('abgasrohr', new THREE.CylinderGeometry(0.13, 0.13, 2.2, 12), m(F.metall), cx - 1.6, top + 2.6, -2.9); S.add('abgasrohr', new THREE.CylinderGeometry(0.2, 0.2, 0.18, 12), m(F.tinte), cx - 1.6, top + 3.7, -2.9);
      H.abgasPunkt = new THREE.Vector3(cx - 1.6, top + 3.85, -2.9);
      h.dachTop = yr;
    } else if (h.typ === 'mitte') {
      const dh = 2.8, zf = 0.5, zb = -BT - 0.3, zm = -BT / 2, yr = top + dh + 0.1;
      const dachG = new THREE.BufferGeometry();
      const P = [x0 - 0.1, top + 0.1, zf, x1 + 0.1, top + 0.1, zf, x1 + 0.1, yr, zm, x0 - 0.1, top + 0.1, zf, x1 + 0.1, yr, zm, x0 - 0.1, yr, zm,
        x0 - 0.1, top + 0.1, zb, x0 - 0.1, yr, zm, x1 + 0.1, yr, zm, x0 - 0.1, top + 0.1, zb, x1 + 0.1, yr, zm, x1 + 0.1, top + 0.1, zb];
      dachG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dachG.computeVertexNormals();
      S.add('dach:' + k, dachG, m(F.schnee), 0, 0.12, 0); S.add('dach:' + k, dachG.clone(), m(F.grau), 0, 0, 0);
      const gs = new THREE.Shape([new THREE.Vector2(-zf, top), new THREE.Vector2(-zm, yr), new THREE.Vector2(-zb, top)]);
      for (const xs of [x0, x1]) { const gg = new THREE.ExtrudeGeometry(gs, { depth: 0.2, bevelEnabled: false }); gg.rotateY(Math.PI / 2); S.add(A, gg, m(fass), xs - 0.1, 0.1, 0); }
      S.add('schlot:' + k, rboxG(0.7, 1.8, 0.7, 0.04), m(F.grau), cx + 3.5, yr - 0.2, zm - 1); S.add('schlot:' + k, rboxG(0.85, 0.16, 0.85, 0.05), m(F.schnee), cx + 3.5, yr + 0.72, zm - 1);
      h.dachTop = yr;
    } else {
      S.add('dach:' + k, boxG(BW - 0.2, 0.3, BT - 0.2), m(F.schnee), cx, top + 0.62, -BT / 2);
      S.add('dach:' + k, rboxG(2.2, 1.6, 2.2, 0.05), m(F.grau2), cx + 3, top + 1.2, -6); S.add('dach:' + k, rboxG(2.3, 0.2, 2.3, 0.06), m(F.schnee), cx + 3, top + 2.05, -6);
      h.dachTop = top + 2.1;
    }
    /* Balkone am Wohnblock (rechts, nicht an der offenen Wohnung) */
    if (h.typ === 'block') for (const st of [2, 3]) { const y = h.sockel + st * h.gh + (st === 0 ? 0.25 : 0) ;
      for (const bx of [cx - 3.1, cx + 3.1]) { if (st === 0 && Math.abs(bx - (cx + h.tuer)) < 2) continue;
        S.add('balkon:' + k, boxG(3.4, 0.18, 1.4), m(F.stein), bx, y, 0.7); S.add('balkon:' + k, boxG(3.4, 0.95, 0.1), m(F.grau2), bx, y + 0.55, 1.37);
        S.add('balkon:' + k, boxG(0.1, 0.95, 1.4), m(F.grau2), bx - 1.65, y + 0.55, 0.7); S.add('balkon:' + k, boxG(0.1, 0.95, 1.4), m(F.grau2), bx + 1.65, y + 0.55, 0.7);
        S.add('schnee', boxG(3.4, 0.1, 0.16), m(F.schnee), bx, y + 1.08, 1.37); S.add('schnee', boxG(3.1, 0.08, 1.1), m(F.schnee), bx, y + 0.12, 0.65); } }
    /* Haustür mit Vordach, Stufen, Klingelschild, Energieklasse */
    const tx = cx + h.tuer;
    S.add('tuer:' + k, rboxG(1.3, 2.3, 0.2, 0.04), m(h.typ === 'alt' ? F.holzD : h.typ === 'mitte' ? F.petrol : F.grau), tx, 2.3 / 2 + 0.25, 0.02);
    S.add('tuer:' + k, boxG(0.12, 1.0, 0.06), m(F.metall), tx + 0.4, 1.3, 0.15);
    fensterFlaeche(k, tx, 2.75, 0.16, 1.1, 0.35, true, 'tuer');
    S.add(A, rboxG(2.2, 0.16, 1.2, 0.04), m(F.grau), tx, 3.2, 0.6); S.add('schnee', rboxG(2.2, 0.16, 1.2, 0.06), m(F.schnee), tx, 3.33, 0.6);
    for (let i = 0; i < 2; i++) { S.add(A, boxG(2.0, 0.13, 0.4 + 0.35 * (2 - i)), m(F.stein), tx, 0.065 + i * 0.13, 0.2 + 0.18 * (2 - i)); }
    S.add('schnee', boxG(2.0, 0.05, 0.3), m(F.schnee), tx - 0.1, 0.29, 0.75);
    const klingel = tafel(0.36, 0.5, (g, W, Hh) => { g.fillStyle = '#cfd3d9'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#f8f4ef'; for (let i = 0; i < 4; i++) g.fillRect(6, 8 + i * 25, W - 12, 18);
      txt(g, { gas: 'Aydın', fw: 'Petersen', wp: 'Nowak' }[k], W / 2, 8 + 1 * 25 + 9, 12, '#3f3c38', 800); });
    klingel.position.set(tx + 1.0, 1.4, 0.04); welt.add(klingel);
    const ek = tafel(0.56, 0.4, (g, W, Hh) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#13897a'; g.fillRect(0, 0, W, 22); txt(g, 'Wärmebedarf', W / 2, 11, 13, '#ffffff', 800); txt(g, '75 kWh', W / 2, 46, 26, '#13897a', 800); txt(g, 'je m² im Jahr', W / 2, 74, 12, '#3f3c38', 700); });
    ek.position.set(tx - 1.1, 1.6, 0.04); welt.add(ek); H.schildEK = H.schildEK || {}; H.schildEK[k] = new THREE.Vector3(tx - 1.1, 1.9, 0.1);
    const nr = tafel(0.6, 0.36, (g, W, Hh) => { g.fillStyle = '#2e6fdc'; g.beginPath(); g.roundRect(0, 0, W, Hh, 10); g.fill(); txt(g, { gas: '12', fw: '14', wp: '16' }[k], W / 2, Hh / 2 + 2, 52, '#ffffff', 800); });
    nr.position.set(tx, 3.0, 0.14); welt.add(nr);
    h.tx = tx;
    /* Die offene Wohnung */
    baueWohnung(k);
  }

  /* Fenster: Rahmen, Sims mit Schnee, Scheibe hell (Vorhang) oder dunkel */
  function fenster(k, x, yb, w, hh, typ, st, dunkel) {
    const art = 'fenster:' + k;
    S.add('fassade:' + k, boxG(w + 0.16, 0.08, 0.3), m(F.stein), x, yb - 0.04, 0.12); S.add('schnee', boxG(w + 0.1, 0.09, 0.24), m(F.schnee), x, yb + 0.04, 0.14);
    if (typ === 'alt') { S.add('fassade:' + k, boxG(w + 0.36, 0.16, 0.22), m(F.sand), x, yb + hh + 0.2, 0.1); S.add('schnee', boxG(w + 0.3, 0.06, 0.18), m(F.schnee), x, yb + hh + 0.31, 0.11);
      S.add('fassade:' + k, boxG(w + 0.3, 0.08, 0.06), m(F.sand), x, yb - 0.25, 0.03); }
    S.add(art, boxG(w + 0.08, hh + 0.08, 0.06), m(F.weiss), x, yb + hh / 2, 0.01);
    const an = rnd() < (st === 0 ? 0.45 : 0.6);
    fensterFlaeche(k, x, yb + hh / 2, 0.05, w - 0.08, hh - 0.08, an, typ, w > 1.6, dunkel);
  }
  function fensterFlaeche(k, x, y, z, w, hh, an, typ, breit, dunkel) {
    const art = 'fenster:' + k;
    if (an) { const c = dunkel ? (rnd() < 0.5 ? F.warm2 : F.kupfer) : rnd() < 0.5 ? F.warm : F.hell;
      S.add(art, new THREE.PlaneGeometry(w, hh), basic(c), x, y, z);
      /* Vorhänge links und rechts */
      const vh = basic(dunkel ? F.holz : rnd() < 0.5 ? F.warm2 : F.apricot);
      S.add(art, new THREE.PlaneGeometry(w * 0.22, hh), vh, x - w * 0.39, y, z + 0.005); S.add(art, new THREE.PlaneGeometry(w * 0.22, hh), vh, x + w * 0.39, y, z + 0.005);
      fensterLicht.push([x, y, z + 0.3, Math.max(w, hh) * (dunkel ? 0.6 : 1)]); }
    else { S.add(art, new THREE.PlaneGeometry(w, hh), basic(F.nacht3), x, y, z);
      S.add(art, new THREE.PlaneGeometry(w * 0.18, hh * 0.9), basic(0x2e6fdc, { transparent: true, opacity: 0.35 }), x - w * 0.18, y + hh * 0.02, z + 0.004, 0, 0, 0.35); }
    if (typ !== 'tuer') { S.add(art, boxG(0.05, hh, 0.04), m(F.weiss), x, y, z + 0.02); if (typ === 'alt' || typ === 'dach') S.add(art, boxG(w, 0.05, 0.04), m(F.weiss), x, y + hh * 0.22, z + 0.02);
      if (breit) S.add(art, boxG(0.05, hh, 0.04), m(F.weiss), x - w / 4, y, z + 0.02); }
  }

  /* ---------------- Wohnungen (aufgeschnitten wie ein Puppenhaus, ca. 80 m²: Wohnküche links, Zimmer rechts).
     Die Front ist ganz offen; links bleibt ein Stück Außenwand mit Fenster stehen, durch das der Wärmestrom nach draußen läuft.
     Heizkörper und Thermostat sind bewusst überhöht (Versuchsobjekt vergrößert) und hängen an der Rückwand mit Blick zur Straße. */
  function baueWohnung(k) {
    const h = HS[k], cx = h.cx, fb = h.fb, gh = h.gh, x0 = cx - BW / 2, xl = x0 + 0.35, xr = cx + BW / 2 - 0.35, I = 'innen:' + k, hi = gh - 0.3;
    const W = { heiz: null }; H.wohnung[k] = W;
    const tw = cx + 2.6;   /* Trennwand zwischen Wohnküche und Zimmer */
    S.add(I, boxG(xr - xl, 0.06, DT), mi(F.holz), cx, fb + 0.03, -DT / 2);                               /* Dielenboden */
    for (let x = xl + 0.3; x < xr; x += 0.45) S.add(I, boxG(0.015, 0.065, DT), mi(F.holzD), x, fb + 0.03, -DT / 2);
    S.add(I, boxG(xr - xl, hi, 0.08), mi(F.weiss), cx, fb + hi / 2, -DT + 0.04);                          /* Rückwand */
    S.add(I, boxG(0.05, hi, DT), mi(F.sand), xl + 0.03, fb + hi / 2, -DT / 2); S.add(I, boxG(0.05, hi, DT), mi(F.sand), xr - 0.03, fb + hi / 2, -DT / 2);
    S.add(I, boxG(xr - xl, 0.05, DT), mi(F.weiss), cx, fb + gh - 0.32, -DT / 2);                          /* Decke */
    /* Schnitt: Decken- und Wandquerschnitt als helle Fläche rundum (Front offen) */
    S.add('schnitt:' + k, boxG(BW + 0.02, 0.34, 0.05), m(F.sand), cx, fb - 0.13, 0.025); S.add('schnitt:' + k, boxG(BW + 0.02, 0.34, 0.05), m(F.sand), cx, fb + gh - 0.13, 0.025);
    S.add('schnitt:' + k, boxG(0.37, gh, 0.05), m(F.sand), x0 + 0.175, fb + gh / 2 - 0.13, 0.025); S.add('schnitt:' + k, boxG(0.37, gh, 0.05), m(F.sand), cx + BW / 2 - 0.175, fb + gh / 2 - 0.13, 0.025);
    /* stehen gebliebene Außenwand links mit Fenster; Schnittfläche zeigt Mauer und Dämmung */
    const sw0 = xl, sw1 = xl + 1.3, swc = (sw0 + sw1) / 2, fy = fb + 1.45, fwB = 0.78, fhB = 1.36, fass = { alt: F.stein, mitte: F.apricot, block: F.sand2 }[h.typ];
    S.add('fassade:' + k, boxG(sw1 - sw0, fy - fhB / 2 - fb, 0.36), m(fass), swc, (fb + fy - fhB / 2) / 2, -0.18);
    S.add('fassade:' + k, boxG(sw1 - sw0, fb + hi - (fy + fhB / 2), 0.36), m(fass), swc, (fy + fhB / 2 + fb + hi) / 2, -0.18);
    S.add('fassade:' + k, boxG((sw1 - sw0 - fwB) / 2, fhB, 0.36), m(fass), sw0 + (sw1 - sw0 - fwB) / 4, fy, -0.18); S.add('fassade:' + k, boxG((sw1 - sw0 - fwB) / 2, fhB, 0.36), m(fass), sw1 - (sw1 - sw0 - fwB) / 4, fy, -0.18);
    S.add('schnitt:' + k, boxG(0.04, hi, 0.24), m(F.sand), sw1 + 0.02, fb + hi / 2, -0.24); S.add('daemm:' + k, boxG(0.045, hi, 0.12), m(F.hell), sw1 + 0.022, fb + hi / 2, -0.06);
    S.add('fenster:' + k, boxG(fwB, fhB, 0.05), m(F.weiss), swc, fy, -0.16); S.add('fenster:' + k, new THREE.PlaneGeometry(fwB - 0.12, fhB - 0.12), basic(F.nacht3), swc, fy, -0.13);
    S.add('fenster:' + k, boxG(0.05, fhB - 0.1, 0.04), m(F.weiss), swc, fy, -0.11); S.add('fassade:' + k, boxG(fwB + 0.16, 0.07, 0.3), m(F.stein), swc, fy - fhB / 2 - 0.03, 0.05);
    S.add('schnee', boxG(fwB + 0.1, 0.07, 0.24), m(F.schnee), swc, fy - fhB / 2 + 0.03, 0.07);
    W.fenster = new THREE.Vector3(swc, fy, 0);
    /* Trennwand mit Durchgang zwischen Wohnküche (links) und Zimmer (rechts) */
    S.add(I, boxG(0.12, hi, DT - 1.6), mi(F.sand2), tw, fb + hi / 2, -DT / 2 - 0.8); S.add(I, boxG(0.12, 0.6, 1.15), mi(F.sand2), tw, fb + gh - 0.6, -1.03);
    /* Zimmer rechts: Teppich, Sofa, Regal, Pflanze */
    const sofa = k === 'gas' ? F.petrol : k === 'fw' ? F.kupfer : F.gruen2;
    S.add(I, boxG(2.4, 0.02, 1.8), mi(k === 'fw' ? F.petrol : k === 'gas' ? F.rot2 : F.blau2), cx + 4.3, fb + 0.07, -2.7);
    S.add(I, rboxG(2.2, 0.45, 0.9, 0.1), mi(sofa), cx + 4.3, fb + 0.3, -4.6); S.add(I, rboxG(2.2, 0.5, 0.25, 0.1), mi(sofa), cx + 4.3, fb + 0.75, -5.0);
    S.add(I, rboxG(0.3, 0.6, 0.9, 0.1), mi(sofa), cx + 3.2, fb + 0.4, -4.6); S.add(I, rboxG(0.3, 0.6, 0.9, 0.1), mi(sofa), cx + 5.4, fb + 0.4, -4.6);
    S.add(I, rboxG(0.5, 0.4, 0.4, 0.06), mi(F.weiss), cx + 3.7, fb + 0.75, -4.7);
    S.add(I, boxG(0.35, 2.0, 1.6), mi(F.holzD), tw + 0.25, fb + 1.0, -3.4);
    const buch = [F.rot2, F.blau2, F.warm2, F.petrol, F.apricot, F.grau, F.gruen2, F.kupfer];
    for (let r = 0; r < 4; r++) { S.add(I, boxG(0.36, 0.04, 1.6), mi(F.holz), tw + 0.25, fb + 0.3 + r * 0.48, -3.4);
      let z = -4.1; while (z < -2.75) { const bw = 0.06 + rnd() * 0.07, bh = 0.26 + rnd() * 0.14; S.add(I, boxG(0.28, bh, bw), mi(buch[Math.floor(rnd() * buch.length)]), tw + 0.25, fb + 0.33 + r * 0.48 + bh / 2, z + bw / 2); z += bw + 0.01; } }
    S.add(I, new THREE.CylinderGeometry(0.16, 0.12, 0.3, 14), mi(F.kupfer), xr - 0.5, fb + 0.15, -1.2); S.add(I, new THREE.IcosahedronGeometry(0.35, 0), mi(F.gruen2), xr - 0.5, fb + 0.6, -1.2);
    /* Wohnküche: Küchenzeile an der Rückwand, Herd mit Topf, Tisch mit Stühlen, Schulranzen */
    const k0 = cx - 5.0, k1 = cx - 1.9, kx = (k0 + k1) / 2;
    S.add(I, rboxG(k1 - k0, 0.9, 0.62, 0.03), mi(F.weiss), kx, fb + 0.45, -DT + 0.4); S.add(I, boxG(k1 - k0 + 0.1, 0.05, 0.66), mi(F.grau), kx, fb + 0.92, -DT + 0.4);
    for (let i = 0; i < 4; i++) S.add(I, boxG(0.03, 0.8, 0.01), mi(F.metall), k0 + 0.4 + i * 0.78, fb + 0.45, -DT + 0.715);
    S.add(I, rboxG(k1 - (cx - 3.6), 0.7, 0.36, 0.03), mi(F.weiss), (k1 + cx - 3.6) / 2, fb + 1.95, -DT + 0.26);
    const hx0 = cx - 2.5;
    S.add(I, boxG(0.6, 0.02, 0.5), mi(F.tinte), hx0, fb + 0.955, -DT + 0.4);
    S.add(I, new THREE.CylinderGeometry(0.15, 0.14, 0.2, 18), mi(F.metall), hx0, fb + 1.07, -DT + 0.4); S.add(I, new THREE.CylinderGeometry(0.16, 0.16, 0.02, 18), mi(F.metall), hx0, fb + 1.18, -DT + 0.4);
    const tx = cx - 3.3, tz = -2.2;
    S.add(I, rboxG(1.5, 0.06, 0.85, 0.02), mi(F.holz), tx, fb + 0.76, tz);
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) S.add(I, boxG(0.05, 0.74, 0.05), mi(F.holzD), tx + dx * 1.1, fb + 0.38, tz + dz * 0.6);
    for (const dx of [-0.45, 0.45]) { S.add(I, rboxG(0.42, 0.05, 0.42, 0.02), mi(F.holzD), tx + dx, fb + 0.46, tz + 0.75); S.add(I, rboxG(0.42, 0.45, 0.05, 0.02), mi(F.holzD), tx + dx, fb + 0.7, tz + 0.95); }
    S.add(I, new THREE.CylinderGeometry(0.06, 0.05, 0.1, 12), mi(F.weiss), tx - 0.3, fb + 0.84, tz); S.add(I, new THREE.CylinderGeometry(0.06, 0.05, 0.1, 12), mi(F.apricot), tx + 0.3, fb + 0.84, tz - 0.1);
    S.add(I, rboxG(0.38, 0.42, 0.22, 0.06), mi(F.rot2), cx - 1.8, fb + 0.27, -1.0); S.add(I, rboxG(0.38, 0.2, 0.24, 0.05), mi(F.warm2), cx - 1.8, fb + 0.4, -0.99);   /* Schulranzen */
    /* Teppich vor dem Heizkörper */
    S.add(I, boxG(2.6, 0.02, 1.7), mi(F.apricot), cx - 0.1, fb + 0.07, -3.0);
    /* Deckenlampen (leuchten, sind aber Gegenstände) */
    for (const lx of [cx - 3.0, cx + 4.3]) { S.add(I, new THREE.CylinderGeometry(0.01, 0.01, 0.4, 6), mi(F.tinte), lx, fb + gh - 0.55, -2.6);
      S.add('lampe:' + k, new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), basic(F.hell), lx, fb + gh - 0.85, -2.6, Math.PI, 0, 0); }
    /* Heizkörper an der Rückwand (überhöht: 2,4 m × 0,9 m), färbt sich mit seiner Temperatur. Eigenes Material. */
    const hw = 2.4, hh = 0.9, hx = cx - 0.1, hy = fb + 0.17 + hh / 2, hz = -DT + 0.2;
    const hm = toon({ color: F.weiss, emissive: F.weiss, emissiveIntensity: 0.18 });
    const heiz = new THREE.Mesh(rboxG(hw, hh, 0.12, 0.04), hm); heiz.position.set(hx, hy, hz); welt.add(heiz);
    for (let i = 1; i < 16; i++) S.add('innen-rille:' + k, boxG(0.02, hh - 0.12, 0.02), m(F.grau2), hx - hw / 2 + i * hw / 16, hy, hz + 0.065);
    heiz.userData.art = 'heizkoerper:' + k; WB.push(heiz); W.heiz = heiz; W.heizMat = hm;
    for (const dx of [-hw / 2 + 0.15, hw / 2 - 0.15]) S.add(I, boxG(0.06, 0.17, 0.06), mi(F.weiss), hx + dx, fb + 0.09, hz);
    S.add(I, new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), mi(F.weiss), hx + hw / 2 + 0.15, hy + hh / 2 - 0.12, hz, 0, 0, Math.PI / 2);
    /* Thermostat: großer Drehkopf mit Blick zur Straße, Zahl auf der Stirnseite; blauer Ring = bedienbar */
    const th = new THREE.Group(); th.position.set(hx + hw / 2 + 0.38, hy + hh / 2 - 0.1, hz + 0.05); th.scale.setScalar(1.5); welt.add(th);
    const ventil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 14), mi(F.metall)); ventil.rotation.x = Math.PI / 2; ventil.position.z = 0.08; th.add(ventil);
    const kopf = new THREE.Group(); kopf.position.z = 0.28; th.add(kopf);
    const knopf = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 24), toon({ color: F.weiss, emissive: F.weiss, emissiveIntensity: 0.2 })); knopf.rotation.x = Math.PI / 2; kopf.add(knopf);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const rp = new THREE.Mesh(boxG(0.03, 0.03, 0.24), m(F.grau2)); rp.position.set(Math.cos(a) * 0.158, Math.sin(a) * 0.158, 0); kopf.add(rp); }
    const zahlC = document.createElement('canvas'); zahlC.width = zahlC.height = 128; const zahlT = new THREE.CanvasTexture(zahlC); zahlT.colorSpace = THREE.SRGBColorSpace;
    const zeichneZahl = s => { const g = zahlC.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = '#f8f4ef'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); txt(g, String(s), 64, 70, 84, '#3f3c38', 800); zahlT.needsUpdate = true; };
    zeichneZahl(3); W.zeichneZahl = zeichneZahl;
    const stirn = new THREE.Mesh(new THREE.CircleGeometry(0.15, 32), new THREE.MeshBasicMaterial({ map: zahlT, fog: true })); stirn.position.z = 0.42; stirn.userData.modell = true; th.add(stirn);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 36), basic(F.blau)); ring.position.z = 0.36; ring.userData.modell = true; th.add(ring);
    W.thermo = th; W.knopf = kopf; W.ring = ring; W.heizPos = new THREE.Vector3(hx, hy, hz); W.heizB = hw;
    /* Trefferfläche (unsichtbar); in haeuser.js zusätzlich in Bildschirmpixeln */
    const treff = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); treff.position.z = 0.3; th.add(treff); W.treff = treff;
    W.thermoPos = new THREE.Vector3(th.position.x, th.position.y, th.position.z + 0.63);
    /* Raumlicht: ein warmes Punktlicht je Wohnung, dazu leuchten die Innenflächen selbst (emissiv) */
    const pl = new THREE.PointLight(0xffd457, 7, 12, 1.2); pl.position.set(cx - 0.5, fb + gh - 0.9, -1.8); welt.add(pl); innenLichter.push(pl); W.licht = pl;
    const gl = glow(0xffd457, 7, glowTex, 0.18); gl.position.set(cx - 1.5, fb + gh * 0.6, -1.5); welt.add(gl); W.glow = gl;
    W.mitte = new THREE.Vector3(cx - 1.5, fb + gh / 2, -DT / 2);
    W.raum = { x0: xl + 0.25, x1: tw - 0.25, y0: fb + 0.12, y1: fb + gh - 0.45, z0: -DT + 0.45, z1: -0.3 };
    /* Achse der Luftwalze: vom Heizkörper (warm, steigt auf) zum Fenster in der Außenwand (kalt, sinkt ab) */
    W.walze = { a: new THREE.Vector2(hx, hz + 0.35), b: new THREE.Vector2(swc + 0.5, -0.5) };
    /* Steigleitung bzw. Heizwasserleitung: links unter dem Heizkörper */
    W.steig = new THREE.Vector3(hx - hw / 2 - 0.25, fb, -DT + 0.15);

    if (k === 'gas') {
      /* Gastherme an der Küchenwand (vergrößert), Abgasrohr nach oben, Gaszähler links an der Rückwand */
      const t = new THREE.Group(); t.position.set(cx - 4.35, fb + 1.65, -DT + 0.34); welt.add(t);
      const kasten = new THREE.Mesh(rboxG(0.66, 1.0, 0.46, 0.06), mi(F.weiss)); t.add(kasten);
      const fen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), basic(F.nacht2)); fen.position.set(0, -0.16, 0.235); t.add(fen);
      const flamme = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.13), basic(F.blau, { transparent: true })); flamme.position.set(0, -0.19, 0.238); t.add(flamme);
      const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.08), basic(0xe6eedf)); lcd.position.set(0, 0.22, 0.235); t.add(lcd);
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, gh - 2.15, 12), mi(F.metall)); ar.position.set(0, (gh - 2.15) / 2 + 0.5, 0); t.add(ar);
      t.traverse(c => { if (c.isMesh && c !== flamme) { c.userData.art = 'therme'; WB.push(c); } }); flamme.userData.modell = true;
      W.therme = t; W.flamme = flamme; W.flammeG = glow(F.blau, 0.8, glowTex, 0.6); W.flammeG.position.set(t.position.x, t.position.y - 0.19, t.position.z + 0.35); welt.add(W.flammeG);
      W.thermePos = t.position.clone();
      /* Gasleitung gelb vom Zähler zur Therme, Heizwasser zum Heizkörper an der Wand */
      const gz = new THREE.Group(); gz.position.set(cx - 5.45, fb + 1.45, -DT + 0.26); welt.add(gz);
      const gk = new THREE.Mesh(rboxG(0.34, 0.5, 0.3, 0.04), mi(F.warm2)); gz.add(gk); const gd = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.09), basic(0xe6eedf)); gd.position.set(0, 0.08, 0.155); gz.add(gd);
      S.add('gasleitung', new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), m(F.warm2), cx - 5.45, fb + 0.75, -DT + 0.2); S.add('gasleitung', new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), m(F.warm2), cx - 4.85, fb + 0.32, -DT + 0.2, 0, 0, Math.PI / 2);
      S.add('gasleitung', new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), m(F.warm2), cx - 4.25, fb + 0.73, -DT + 0.2);
      W.zaehler = gz; W.zaehlerPos = gz.position.clone();
      S.add('steig:gas', new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8), m(F.rot2), cx - 2.75, fb + 0.12, -DT + 0.12, 0, 0, Math.PI / 2);
    }
    if (k === 'fw' || k === 'wp') {
      /* Steigleitung vom Keller zum Heizkörper */
      const sx = W.steig.x;
      S.add('steig:' + k, new THREE.CylinderGeometry(0.045, 0.045, fb + KT, 8), m(F.rot2), sx, (fb - KT) / 2, -DT + 0.15);
      S.add('steig:' + k, new THREE.CylinderGeometry(0.045, 0.045, fb + KT, 8), m(F.blau), sx - 0.14, (fb - KT) / 2, -DT + 0.15);
      S.add('steig:' + k, new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), m(F.rot2), sx + 0.14, fb + 0.15, -DT + 0.15, 0, 0, Math.PI / 2);
      /* Wärmemengen- bzw. Stromzähler links an der Rückwand */
      const z = new THREE.Group(); z.position.set(cx - 5.45, fb + 1.5, -DT + 0.24); welt.add(z);
      const zk = new THREE.Mesh(rboxG(0.32, 0.46, 0.26, 0.04), m(F.lila)); z.add(zk); const zd = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.09), basic(0xe6eedf)); zd.position.set(0, 0.08, 0.135); z.add(zd);
      W.zaehler = z; W.zaehlerPos = z.position.clone();
      baueKeller(k);
    }
  }

  /* ---------------- Keller als Schnitt: vorn offen zur Straße, davor ist das Erdreich bis zur Bordsteinkante weggeschnitten.
     Geräte 1,5-fach überhöht. Licht ist gebacken (Flächen leuchten selbst), keine Punktlichter. */
  function baueKeller(k) {
    const h = HS[k], [a, b] = KELLER[k], cx = (a + b) / 2, w = b - a, Kt = 'keller:' + k, y0 = -KT, y1 = 0, D = 6.0;
    const Kc = {}; H.keller[k] = Kc;
    S.add(Kt, boxG(w, 0.06, D), mk(F.grau2), cx, y0 + 0.03, -D / 2);
    S.add(Kt, boxG(w, KT, 0.1), mk(F.stein), cx, y0 + KT / 2, -D);
    S.add(Kt, boxG(0.1, KT, D), mk(F.stein), a, y0 + KT / 2, -D / 2); S.add(Kt, boxG(0.1, KT, D), mk(F.stein), b, y0 + KT / 2, -D / 2);
    S.add(Kt, boxG(w, 0.06, D), mk(F.weiss), cx, y1 - 0.32, -D / 2);
    S.add('schnitt:' + k, boxG(w + 0.1, 0.32, 0.05), m(F.sand), cx, y1 - 0.16, 0.025);
    S.add('lampe:' + k, new THREE.SphereGeometry(0.14, 12, 8), basic(F.hell), cx, y1 - 0.5, -3.0);
    if (k === 'fw') {
      /* Übergabestation: Plattenwärmeübertrager mit zwei Kreisen (1,5-fach) */
      const st = new THREE.Group(); st.position.set(-1.4, y0 + 0.06, -2.2); st.scale.setScalar(1.35); welt.add(st);
      const rahmen = new THREE.Mesh(rboxG(1.3, 1.5, 0.7, 0.04), mk(F.weiss)); rahmen.position.y = 0.75; st.add(rahmen);
      for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(boxG(0.05, 0.75, 0.5), mk(F.metall)); p.position.set(-0.3 + i * 0.075, 0.95, 0.36); st.add(p); }
      const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.12), basic(0xe6eedf)); lcd.position.set(0.4, 1.25, 0.36); st.add(lcd);
      const ventil = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 14), m(F.tinte)); ventil.position.set(0.42, 0.55, 0.42); ventil.rotation.x = Math.PI / 2; st.add(ventil);
      st.traverse(c => { if (c.isMesh) { c.userData.art = 'uebergabe'; WB.push(c); } }); Kc.station = st; Kc.ventil = ventil; Kc.stationPos = new THREE.Vector3(-1.4, y0 + 1.3, -1.6);
      /* Primärkreis aus der Trasse kommt von vorn, Sekundärkreis geht hoch zur Steigleitung */
      const sx = HS.fw.cx - 0.1 - 1.2 - 0.25;
      S.add('steig:fw', new THREE.CylinderGeometry(0.06, 0.06, Math.abs(sx + 1.4) + 0.4, 8), m(F.rot2), (sx - 1.4) / 2, y0 + 2.25, -DT + 0.15, 0, 0, Math.PI / 2);
      S.add('steig:fw', new THREE.CylinderGeometry(0.06, 0.06, 2.9, 8), m(F.rot2), -1.4, y0 + 2.25, -DT / 2 - 1.2, Math.PI / 2, 0, 0);
      const wz = new THREE.Mesh(rboxG(0.36, 0.45, 0.27, 0.04), m(F.lila)); wz.position.set(0.3, y0 + 1.5, -0.9); welt.add(wz);
    } else {
      /* Wärmepumpe: Pufferspeicher, Inneneinheit (1,5-fach), Kältemittelleitungen zum Außengerät */
      const sp = new THREE.Group(); sp.position.set(cx - 2.0, y0, -2.4); sp.scale.setScalar(1.4); welt.add(sp);
      const sz = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.0, 24), mk(F.weiss)); sz.position.y = 0.52; sp.add(sz);
      const sk = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mk(F.weiss)); sk.position.y = 1.02; sp.add(sk);
      const ie = new THREE.Group(); ie.position.set(cx + 1.4, y0 + 1.25, -3.4); ie.scale.setScalar(1.5); welt.add(ie);
      const iek = new THREE.Mesh(rboxG(0.7, 1.0, 0.45, 0.05), mk(F.weiss)); ie.add(iek);
      const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), basic(0xe6eedf)); lcd.position.set(0, 0.2, 0.23); ie.add(lcd);
      [sz, sk, iek].forEach(c => { c.userData.art = 'speicher'; WB.push(c); }); Kc.speicher = sp;
      Kc.speicherPos = new THREE.Vector3(cx - 2.0, y0 + 1.2, -2.4); Kc.innenPos = new THREE.Vector3(cx + 1.4, y0 + 1.25, -3.0);
      S.add('steig:wp', new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), m(F.rot2), cx - 0.3, y0 + 2.2, -3.6, 0, 0, Math.PI / 2);
      S.add('kaeltemittel', new THREE.CylinderGeometry(0.05, 0.05, b - cx + 0.6, 8), m(F.metall), (cx + b) / 2 + 0.3, y0 + 2.1, -3.0, 0, 0, Math.PI / 2);
    }
  }

  /* ---------------- Außengerät der Wärmepumpe (seitlich im Hof rechts von Nr. 16) */
  { const g = new THREE.Group(); g.position.set(HS.wp.cx + BW / 2 + 1.7, 0, -0.4); g.rotation.y = -0.3; g.scale.setScalar(1.5); welt.add(g);
    const sockel = new THREE.Mesh(rboxG(1.5, 0.3, 0.7, 0.03), m(F.grau)); sockel.position.y = 0.15; g.add(sockel);
    const k = new THREE.Mesh(rboxG(1.35, 1.05, 0.55, 0.05), m(F.weiss)); k.position.y = 0.85; g.add(k);
    const gitter = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 30), m(F.grau)); gitter.position.set(-0.2, 0.85, 0.28); g.add(gitter);
    const schw = new THREE.Mesh(new THREE.CircleGeometry(0.34, 30), basic(F.nacht3)); schw.position.set(-0.2, 0.85, 0.276); g.add(schw);
    const lam = new THREE.Mesh(boxG(0.32, 0.8, 0.02), m(F.metall)); lam.position.set(0.45, 0.85, 0.28); g.add(lam);
    const sch = new THREE.Mesh(rboxG(1.4, 0.12, 0.6, 0.05), m(F.schnee)); sch.position.y = 1.43; g.add(sch);
    const fan = new THREE.Group(); fan.position.set(-0.2, 0.85, 0.29); g.add(fan);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(boxG(0.09, 0.3, 0.01), m(F.grau2)); b.position.y = 0.14; const p = new THREE.Group(); p.rotation.z = i * 2.094; p.add(b); fan.add(p); }
    g.traverse(c => { if (c.isMesh && !fan.children.includes(c.parent)) { c.userData.art = c === sch ? 'schnee' : 'wp-aussen'; WB.push(c); } });
    fan.traverse(c => { if (c.isMesh) { c.userData.art = 'wp-aussen'; WB.push(c); } });
    H.aussen = g; H.fan = fan; H.aussenPos = new THREE.Vector3(HS.wp.cx + BW / 2 + 1.7, 1.3, -0.4);
    S.add('kaeltemittel', new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8), m(F.metall), HS.wp.cx + BW / 2 + 0.9, 0.35, -0.3, 0, 0, Math.PI / 2);
    S.add('kaeltemittel', new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), m(F.metall), HS.wp.cx + BW / 2 + 0.05, -0.9, -0.3); }

  /* ---------------- Nachbarhäuser: links ein schlecht gedämmter Altbau (Dach ohne Schnee), rechts ein Wohnhaus */
  function nachbar(cx, w, hoch, schnee, art, stock) {
    const top = hoch;
    const fc = art === 'nachbarL' ? F.sand2 : F.stein;
    S.add('fassade:' + art, boxG(w, top, BT), m(fc), cx, top / 2, -BT / 2 - 0.4);
    for (let st = 0; st < stock; st++) for (let i = 0; i < 4; i++) { const x = cx - w / 2 + (i + 0.5) * w / 4, y = 0.6 + st * (top - 0.6) / stock + 0.5;
      S.add('fenster:' + art, boxG(1.1, 1.5, 0.06), m(F.weiss), x, y + 0.6, -0.37); fensterFlaeche(art, x, y + 0.6, -0.33, 1.0, 1.4, rnd() < 0.45, 'mitte');
      S.add('schnee', boxG(1.2, 0.08, 0.2), m(F.schnee), x, y - 0.12, -0.3); }
    const dh = stock > 2 ? 5 : 4.6, zf = 0.1, zb = -BT - 0.7, zm = -BT / 2 - 0.4, yr = top + dh;
    const geo = new THREE.BufferGeometry(); const x0 = cx - w / 2, x1 = cx + w / 2;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([x0, top, zf, x1, top, zf, x1, yr, zm, x0, top, zf, x1, yr, zm, x0, yr, zm, x0, top, zb, x0, yr, zm, x1, yr, zm, x0, top, zb, x1, yr, zm, x1, top, zb], 3)); geo.computeVertexNormals();
    S.add('dach:' + art, geo, m(schnee ? F.schnee : F.holzD), 0, schnee ? 0.1 : 0, 0);
    const gs = new THREE.Shape([new THREE.Vector2(-zf, top), new THREE.Vector2(-zm, yr), new THREE.Vector2(-zb, top)]);
    for (const xs of [x0, x1]) { const gg = new THREE.ExtrudeGeometry(gs, { depth: 0.2, bevelEnabled: false }); gg.rotateY(Math.PI / 2); S.add('fassade:' + art, gg, m(fc), xs - 0.1, 0, 0); }
    if (!schnee) { /* nur am Rand noch Schneereste: Ziegelreihen sichtbar */
      for (let r = 0; r < 7; r++) { const t = (r + 0.5) / 7; S.add('dach:' + art, boxG(w, 0.06, 0.08), m(F.kupfer), cx, top + 0.05 + t * dh, zf + (zm - zf) * t); }
      S.add('schnee', boxG(w + 0.2, 0.2, 0.5), m(F.schnee), cx, top + 0.15, zf - 0.1); }
    S.add('schlot:' + art, rboxG(0.8, 2.2, 0.8, 0.04), m(F.holzD), cx + 2, yr - 0.4, zm + 1);
    return yr; }
  nachbar(-33.5, 12, 13.6, true, 'nachbarL', 4);
  H.nachbarR = new THREE.Vector3(35.5, nachbar(35.5, 11, 6.8, false, 'nachbarR', 2) - 1.5, -3);

  /* ---------------- Laternen mit Lichtkegel und Lichtfleck auf dem Schnee */
  const poolTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,212,87,0.55)'); r.addColorStop(0.5, 'rgba(246,189,59,0.22)'); r.addColorStop(1, 'rgba(246,189,59,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const kegelM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: 0.16 } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 p = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float uO; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = abs(dot(vN, vV)); gl_FragColor = vec4(1.0, 0.83, 0.34, uO * vY * vY * f); }' });
  H.laternen = []; H.kegelM = kegelM;
  const laterne = (x, z, licht) => { const g = new THREE.Group(); g.position.set(x, 0, z); welt.add(g);
    S.add('laterne', new THREE.CylinderGeometry(0.09, 0.13, 4.6, 10), m(F.tinte), x, 2.3, z); S.add('laterne', new THREE.CylinderGeometry(0.2, 0.22, 0.5, 10), m(F.tinte), x, 0.25, z);
    S.add('laterne', new THREE.CylinderGeometry(0.05, 0.3, 0.3, 4), m(F.tinte), x, 4.75, z, 0, Math.PI / 4, 0); S.add('laterne', new THREE.CylinderGeometry(0.34, 0.05, 0.28, 4), m(F.tinte), x, 5.55, z, 0, Math.PI / 4, 0);
    S.add('schnee', new THREE.CylinderGeometry(0.2, 0.36, 0.12, 8), m(F.schnee), x, 5.72, z);
    S.add('laterne-licht', new THREE.CylinderGeometry(0.28, 0.2, 0.5, 4, 1, true), basic(F.hell, { side: THREE.DoubleSide }), x, 5.15, z, 0, Math.PI / 4, 0);
    const gl = glow(0xffd457, 3.4, glowTex, 0.9); gl.position.set(x, 5.15, z); welt.add(gl);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.03, z); pool.userData.modell = true; pool.renderOrder = 2; welt.add(pool);
    const kegel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 3.0, 4.9, 24, 1, true), kegelM); kegel.position.set(x, 2.5, z); kegel.userData.modell = true; welt.add(kegel);
    H.laternen.push({ gl, pool, kegel, x, z }); };
  laterne(-24.5, STR.geh - 0.5, true); laterne(-6.25, STR.geh - 0.5, true); laterne(6.25, STR.geh - 0.5, false); laterne(22.5, STR.geh - 0.5, true);
  laterne(-45, STR.geh - 0.5, false); laterne(45, STR.geh - 0.5, false); laterne(-29, STR.fahr1 + 1.3, false); laterne(31, STR.fahr1 + 1.3, false); laterne(-70, STR.geh - 0.5, false); laterne(-95, STR.geh - 0.5, false);

  /* ---------------- Dinge auf der Straße: Fahrräder mit Schnee, Schlitten, Zeitungskasten, Briefkästen, Litfaßsäule, Autos, Bäume */
  const rad = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; welt.add(g);
    const reif = new THREE.TorusGeometry(0.33, 0.035, 8, 24);
    [[-0.52, 0], [0.52, 0]].forEach(([dx]) => { const r = new THREE.Mesh(reif, m(F.tinte)); r.position.set(dx, 0.34, 0); g.add(r); });
    const bar = (a, b, f = F.petrol) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, v.length(), 6), m(f)); c.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); g.add(c); };
    bar([-0.52, 0.34, 0], [-0.05, 0.36, 0]); bar([-0.05, 0.36, 0], [-0.15, 0.85, 0]); bar([-0.15, 0.85, 0], [0.42, 0.82, 0]); bar([0.42, 0.82, 0], [-0.05, 0.36, 0]); bar([0.52, 0.34, 0], [0.42, 0.95, 0]); bar([-0.52, 0.34, 0], [-0.15, 0.85, 0]);
    bar([0.32, 1.0, -0.25], [0.5, 1.0, 0.25], F.tinte);
    const sattel = new THREE.Mesh(rboxG(0.26, 0.06, 0.12, 0.03), m(F.tinte)); sattel.position.set(-0.17, 0.9, 0); g.add(sattel);
    const ss = new THREE.Mesh(rboxG(0.28, 0.07, 0.14, 0.035), m(F.schnee)); ss.position.set(-0.17, 0.95, 0); g.add(ss);
    const gp = new THREE.Mesh(rboxG(0.42, 0.04, 0.22, 0.02), m(F.tinte)); gp.position.set(-0.45, 0.72, 0); g.add(gp); const gs = new THREE.Mesh(rboxG(0.42, 0.07, 0.22, 0.035), m(F.schnee)); gs.position.set(-0.45, 0.77, 0); g.add(gs);
    g.traverse(c => { if (c.isMesh) { c.userData.art = c === ss || c === gs ? 'schnee' : 'aussen'; WB.push(c); } }); };
  rad(-10.6, 2.3, 0.12); rad(-9.1, 2.5, 0.08);
  S.add('aussen', new THREE.TorusGeometry(0.45, 0.04, 8, 20, Math.PI), m(F.metall), -10.1, 0, 2.75); S.add('aussen', new THREE.TorusGeometry(0.45, 0.04, 8, 20, Math.PI), m(F.metall), -8.6, 0, 2.95);
  /* Schlitten vor Nr. 16 */
  { const x = HS.wp.cx + HS.wp.tuer - 1.5, z = 1.4; S.add('aussen', rboxG(0.5, 0.05, 1.0, 0.02), m(F.holz), x, 0.32, z); for (const dx of [-0.2, 0.2]) { S.add('aussen', boxG(0.04, 0.04, 1.15), m(F.rot2), x + dx, 0.06, z); S.add('aussen', boxG(0.04, 0.26, 0.04), m(F.holzD), x + dx, 0.19, z - 0.35); S.add('aussen', boxG(0.04, 0.26, 0.04), m(F.holzD), x + dx, 0.19, z + 0.35); }
    S.add('schnee', rboxG(0.48, 0.06, 0.9, 0.03), m(F.schnee), x, 0.37, z); }
  /* Zeitungskasten an der Laterne zwischen Nr. 12 und Nr. 14 */
  { const x = -6.25 - 0.6, z = STR.geh - 0.5; const g = new THREE.Group(); g.position.set(x, 0, z); welt.add(g);
    const k = new THREE.Mesh(rboxG(0.6, 0.8, 0.45, 0.04), m(F.rot2)); k.position.y = 1.05; g.add(k); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.3), basic(F.hell)); f.position.set(0, 1.15, 0.23); g.add(f);
    const zl = tafel(0.4, 0.26, (gg, Wd, Hh) => { gg.fillStyle = '#fff6c9'; gg.fillRect(0, 0, Wd, Hh); txt(gg, 'ZEITUNG', Wd / 2, 14, 14, '#3f3c38', 800); for (let i = 0; i < 4; i++) { gg.fillStyle = '#9a948c'; gg.fillRect(8, 28 + i * 7, Wd - 16 - (i % 2) * 20, 3); } }); zl.position.set(0, 1.15, 0.232); g.add(zl);
    const s = new THREE.Mesh(boxG(0.08, 0.65, 0.08), m(F.tinte)); s.position.y = 0.33; g.add(s); const sch = new THREE.Mesh(rboxG(0.64, 0.1, 0.5, 0.04), m(F.schnee)); sch.position.y = 1.5; g.add(sch);
    g.traverse(c => { if (c.isMesh) { c.userData.art = c === sch ? 'schnee' : 'aussen'; WB.push(c); } }); H.zeitung = new THREE.Vector3(x, 1.6, z); }
  /* Briefkastenanlage neben der Tür von Nr. 12 */
  { const x = HS.gas.cx + HS.gas.tuer + 1.7; for (let i = 0; i < 4; i++) { S.add('aussen', rboxG(0.42, 0.28, 0.2, 0.03), m(F.grau), x + (i % 2) * 0.45, 1.1 + Math.floor(i / 2) * 0.31, 0.12); S.add('aussen', boxG(0.25, 0.03, 0.01), m(F.tinte), x + (i % 2) * 0.45, 1.15 + Math.floor(i / 2) * 0.31, 0.225); }
    const brief = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), basic(0xffffff)); brief.position.set(x, 1.27, 0.23); brief.rotation.z = 0.15; welt.add(brief); brief.userData.modell = true;
    H.briefkasten = new THREE.Vector3(x + 0.22, 1.9, 0.2); }
  /* Litfaßsäule links (Klimabilanz) */
  { const x = 25.6, z = 2.3; S.add('aussen', new THREE.CylinderGeometry(0.75, 0.75, 2.8, 24), m(F.sand), x, 1.6, z); S.add('aussen', new THREE.CylinderGeometry(0.85, 0.85, 0.3, 24), m(F.gruen), x, 3.15, z); S.add('aussen', new THREE.CylinderGeometry(0.85, 0.85, 0.2, 24), m(F.gruen), x, 0.1, z);
    S.add('aussen', new THREE.SphereGeometry(0.85, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), m(F.gruen), x, 3.3, z); S.add('schnee', new THREE.SphereGeometry(0.72, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), m(F.schnee), x, 3.6, z);
    const pl = tafel(1.3, 1.6, (g, Wd, Hh) => { g.fillStyle = '#fff6c9'; g.fillRect(0, 0, Wd, Hh); txt(g, 'Hausversammlung', Wd / 2, 40, 30, '#3f3c38', 800); txt(g, 'Wie heizen wir', Wd / 2, 110, 34, '#d63e3e', 800); txt(g, 'in Zukunft?', Wd / 2, 152, 34, '#d63e3e', 800);
      g.fillStyle = '#9a948c'; for (let i = 0; i < 5; i++) g.fillRect(30, 200 + i * 22, Wd - 60 - (i % 3) * 30, 8); });
    const plg = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.6, 24, 1, true, -0.7, 1.4), pl.material); plg.position.set(x, 1.8, z); welt.add(plg); plg.userData.modell = true;
    H.litfass = new THREE.Vector3(x, 3.9, z); }
  /* Autos unter Schnee auf der Gegenseite */
  const auto = (x, farbe) => { const z = STR.fahr1 - 1.2; S.add('auto', rboxG(4.2, 0.75, 1.75, 0.3), m(farbe), x, 0.62, z); S.add('auto', rboxG(2.3, 0.6, 1.6, 0.25), m(farbe), x - 0.2, 1.2, z);
    S.add('schnee', rboxG(2.4, 0.22, 1.66, 0.11), m(F.schnee), x - 0.2, 1.55, z); S.add('schnee', rboxG(1.0, 0.14, 1.7, 0.07), m(F.schnee), x + 1.55, 1.02, z); S.add('schnee', rboxG(0.8, 0.14, 1.7, 0.07), m(F.schnee), x - 1.75, 1.02, z);
    S.add('auto', new THREE.PlaneGeometry(2.0, 0.42), basic(F.nacht3), x - 0.2, 1.2, z + 0.81); S.add('auto', new THREE.PlaneGeometry(2.0, 0.42), basic(F.nacht3), x - 0.2, 1.2, z - 0.81, 0, Math.PI, 0);
    for (const dx of [-1.35, 1.35]) for (const dz of [-0.8, 0.8]) S.add('auto', new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14), m(F.tinte), x + dx, 0.34, z + dz, Math.PI / 2, 0, 0); };
  auto(-30, F.blau2); auto(8.5, F.rot2); auto(60, F.grau);
  /* Bäume: kahle Straßenbäume mit Schnee auf den Ästen, Nadelbäume im Hof */
  const kahl = (x, z, s = 1) => { const st = 'baum'; S.add(st, new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 4 * s, 8), m(F.holzD), x, 2 * s, z);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd(), l = (1.6 + rnd()) * s, y = (2.6 + rnd() * 1.6) * s, ti = 0.55 + rnd() * 0.3;
      const dx = Math.cos(a) * Math.sin(ti) * l / 2, dz = Math.sin(a) * Math.sin(ti) * l / 2, dy = Math.cos(ti) * l / 2;
      const ax = new THREE.Vector3(Math.cos(a) * Math.sin(ti), Math.cos(ti), Math.sin(a) * Math.sin(ti)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax), e = new THREE.Euler().setFromQuaternion(q);
      S.add(st, new THREE.CylinderGeometry(0.03 * s, 0.07 * s, l, 6), m(F.holzD), x + dx, y + dy, z + dz, e.x, e.y, e.z);
      S.add('schnee', new THREE.CylinderGeometry(0.035 * s, 0.06 * s, l * 0.7, 6), m(F.schnee), x + dx * 1.05, y + dy + 0.06 * s, z + dz * 1.05, e.x, e.y, e.z); } };
  [[-20.6, 2.6], [-40, 2.6], [40, 2.6], [-60, 2.6], [-85, 2.6], [70, 2.6], [-34, STR.fahr1 + 1.6], [36, STR.fahr1 + 1.6], [-50, STR.fahr1 + 1.6], [56, STR.fahr1 + 1.6]].forEach(([x, z]) => kahl(x, z, 1 + rnd() * 0.3));
  const tanne = (x, z, s = 1) => { S.add('baum', new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 1 * s, 8), m(F.holzD), x, 0.5 * s, z);
    for (let j = 0; j < 3; j++) { S.add('baum', new THREE.ConeGeometry((1.3 - j * 0.33) * s, 1.5 * s, 9), m(j % 2 ? F.gruen : F.gruen2), x, (1.3 + j * 0.85) * s, z); S.add('schnee', new THREE.ConeGeometry((1.0 - j * 0.27) * s, 0.5 * s, 9), m(F.schnee), x, (1.75 + j * 0.85) * s, z); } };
  tanne(-25.5, -3, 1.5); tanne(24, -4, 1.3); tanne(-27, -8, 1.8);

  /* ---------------- Ferne Stadt: Silhouetten mit Fenstern (Bildflächen, unbeleuchtet) */
  const stadtTex = (n) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1b1838'; g.fillRect(0, 0, w, h);
    for (let y = 18; y < h - 10; y += 26) for (let x = 12; x < w - 10; x += 24) { const r = rnd(); g.fillStyle = r < 0.16 ? (r < 0.06 ? '#ffd457' : '#c98a4b') : '#2b2838'; g.fillRect(x, y, 12, 14); } });
  const tx = [stadtTex(1), stadtTex(2), stadtTex(3)];
  /* alle Blöcke in wenige Zeichenaufrufe verschmelzen: Seiten je Fenstertextur, Deckflächen, Dachkanten */
  const FS = [[], [], []], FT = [], FD = [];
  const teil = (g, a, b) => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const at = g.attributes[k]; o.setAttribute(k, new THREE.BufferAttribute(at.array.slice(a * at.itemSize, b * at.itemSize), at.itemSize)); } return o; };
  const block = (x, z, w, hh, d) => { const g = boxG(w, hh, d).toNonIndexed(); g.translate(x, hh / 2, z);
    const uv = g.attributes.uv, rx = Math.max(1, w / 10), ry = Math.max(1, hh / 10); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry);
    const f = FS[Math.floor(rnd() * 3)]; f.push(teil(g, 0, 12), teil(g, 24, 36)); FT.push(teil(g, 12, 24)); g.dispose();
    const da = boxG(w + 0.4, 0.4, d + 0.4).toNonIndexed(); da.translate(x, hh + 0.2, z); FD.push(da); };
  const verschmolzen = (geos, mat, modell) => { if (!geos.length) return; const n = geos.reduce((a, g) => a + g.attributes.position.count, 0), geo = new THREE.BufferGeometry();
    for (const [k, sz] of [['position', 3], ['normal', 3], ['uv', 2]]) { const arr = new Float32Array(n * sz); let o = 0; geos.forEach(g => { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }); geo.setAttribute(k, new THREE.BufferAttribute(arr, sz)); }
    geos.forEach(g => g.dispose()); geo.computeBoundingSphere(); const me = new THREE.Mesh(geo, mat); me.userData.art = 'ferne'; if (modell) me.userData.modell = true; welt.add(me); WB.push(me); };
  for (let x = -48; x > -260; x -= 16 + rnd() * 8) { block(x, -8, 13 + rnd() * 4, 11 + rnd() * 6, 12); if (x < -70) block(x - 4, STR.geh2 + 9, 13, 10 + rnd() * 6, 10); }
  for (let x = 52; x < 420; x += 16 + rnd() * 8) { block(x, -8, 13 + rnd() * 4, 5 + rnd() * 3, 12); if (x > 70) block(x + 4, STR.geh2 + 9, 13, 10 + rnd() * 6, 10); }
  for (let i = 0; i < 70; i++) { const x = -400 + rnd() * 1000, z = -40 - rnd() * 420; { const a = Math.atan2(x + 34, 50 - z), ak = Math.atan2(KW.x + 34, 50 - KW.z); if (Math.abs(a - ak) < 0.16) continue; } if (Math.abs(x - KW.x) < 120 && z < -250) continue; block(x, z, 14 + rnd() * 16, 8 + rnd() * 22, 12 + rnd() * 10); }
  tx.forEach((t, i) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; verschmolzen(FS[i], new THREE.MeshBasicMaterial({ map: t, fog: true })); });
  verschmolzen(FT, basic(F.nacht2)); verschmolzen(FD, basic(0x77716a, { fog: true }), true);

  /* ---------------- Heizkraftwerk am Horizont: Kesselhaus, Maschinenhaus, Schornstein mit Warnlichtern, Dampffahne, Kühlturm */
  const kw = new THREE.Group(); kw.position.set(KW.x, 0, KW.z); welt.add(kw); H.kw = kw;
  { const bau = (w, hh, d, x, z, f = F.metall) => { const b = new THREE.Mesh(rboxG(w, hh, d, 0.3), m(f)); b.position.set(x, hh / 2, z); b.userData.art = 'kw-bau'; kw.add(b); WB.push(b); return b; };
    bau(30, 48, 24, 0, 0, F.sand2); bau(40, 22, 20, -32, 8, F.stein); bau(14, 30, 14, 22, 4, F.grau2);
    const dachS = new THREE.Mesh(boxG(30, 0.8, 24), m(F.schnee)); dachS.position.set(0, 48.3, 0); kw.add(dachS); const dachS2 = new THREE.Mesh(boxG(40, 0.8, 20), m(F.schnee)); dachS2.position.set(-32, 22.3, 8); kw.add(dachS2);
    /* Fensterbänder, leuchtend */
    for (let r = 0; r < 6; r++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.4), basic(r % 2 ? F.warm : F.hell, { fog: true })); f.position.set(0, 8 + r * 7, 12.05); kw.add(f); f.userData.modell = true; f.userData.art = 'kw-fenster'; WB.push(f); }
    for (let r = 0; r < 2; r++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(36, 1.8), basic(F.warm, { fog: true })); f.position.set(-32, 7 + r * 7, 18.05); kw.add(f); f.userData.modell = true; f.userData.art = 'kw-fenster'; WB.push(f); }
    const sch = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.4, 130, 20), m(F.sand2)); sch.position.set(10, 65, -16); sch.userData.art = 'kw-schlot'; kw.add(sch); WB.push(sch);
    for (const y of [86, 118]) { const rr = 2.8 + (130 - y) / 130 * 1.6 + 0.06; const r = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 5, 20), m(F.rot2)); r.position.set(10, y, -16); kw.add(r); r.userData.art = 'kw-schlot'; WB.push(r); }
    H.warn = []; for (const y of [70, 129]) for (const a of [0.6, 2.7, 4.8]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), basic(F.rot, { fog: false })); const r = 2.8 + (130 - y) / 130 * 1.6;
      l.position.set(10 + Math.cos(a) * r, y, -16 + Math.sin(a) * r); l.userData.modell = true; kw.add(l); const gg = glow(0xffffff, 12, glowTexRot, 1); gg.material.fog = false; gg.position.copy(l.position); kw.add(gg); H.warn.push(l, gg); }
    /* Kühlturm (für die Ansicht ohne Fernwärme) */
    const prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = t * 48; prof.push(new THREE.Vector2(15 - 6.5 * Math.sin(t * Math.PI * 0.85), y)); }
    const kt = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), m(F.stein)); kt.position.set(-62, 0, -30); kt.userData.art = 'kw-bau'; kw.add(kt); WB.push(kt); H.kuehlturm = kt;
    H.schlotPunkt = new THREE.Vector3(KW.x + 10, 132, KW.z - 16); H.kuehlPunkt = new THREE.Vector3(KW.x - 62, 50, KW.z - 30);
    /* Trasse vom Kraftwerk: Rohrbrücke über dem Boden bis zur Straße */
    const rb = new THREE.Mesh(boxG(2, 1.2, 420), m(F.metall)); rb.position.set(-40, 4.5, 222); kw.add(rb); rb.userData.art = 'trasse'; WB.push(rb);
    /* Umfeld: Rücksprung auf dem Kesselhaus, Wärmespeicher, Zaun, Rohre auf der Brücke, Brennstofflager im Schnee */
    const auf = new THREE.Mesh(rboxG(20, 9, 16, 0.3), m(F.sand)); auf.position.set(-2, 52.5, -2); auf.userData.art = 'kw-bau'; kw.add(auf); WB.push(auf);
    const aufS = new THREE.Mesh(boxG(20, 0.6, 16), m(F.schnee)); aufS.position.set(-2, 57.2, -2); kw.add(aufS);
    const spch = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 34, 28), m(F.weiss)); spch.position.set(44, 17, 18); spch.userData.art = 'kw-bau'; kw.add(spch); WB.push(spch);
    const spS = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 0.8, 28), m(F.schnee)); spS.position.set(44, 34.3, 18); kw.add(spS);
    for (const y of [8, 26]) { const bnd = new THREE.Mesh(new THREE.CylinderGeometry(9.1, 9.1, 1.2, 28), m(F.rot2)); bnd.position.set(44, y, 18); kw.add(bnd); }
    const zaun = new THREE.Mesh(boxG(170, 2.2, 0.3), m(F.grau)); zaun.position.set(-10, 1.1, 46); zaun.userData.art = 'kw-bau'; kw.add(zaun); WB.push(zaun);
    for (let x = -94; x <= 74; x += 12) { const pf = new THREE.Mesh(boxG(0.5, 2.6, 0.5), m(F.tinte)); pf.position.set(x, 1.3, 46); kw.add(pf); }
    for (const [dz, f] of [[-0.45, F.rot2], [0.45, F.blau]]) { const ro = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 420, 10), m(f)); ro.rotation.x = Math.PI / 2; ro.position.set(-40 + dz, 5.5, 222); kw.add(ro); ro.userData.art = 'trasse'; WB.push(ro); }
    for (const [x, z] of [[-70, 30], [-82, 22], [-60, 20]]) { const hf = new THREE.Mesh(new THREE.ConeGeometry(7, 5, 8), m(F.schnee)); hf.position.set(x, 2.5, z); kw.add(hf); }
    H.kwMitte = new THREE.Vector3(KW.x, 30, KW.z); }

  /* ---------------- Schneeglitzern am Boden und feiner Eisnebel im Laternenlicht */
  { const N = 900, p = new Float32Array(N * 3), a = new Float32Array(N);
    for (let i = 0; i < N; i++) { const l = H.laternen[Math.floor(rnd() * 6)]; const r = Math.sqrt(rnd()) * 6.5, w = rnd() * 6.28; let x = l.x + Math.cos(w) * r, z = l.z + Math.sin(w) * r;
      if (z > STR.fahr0 - 0.2 && z < STR.fahr1 + 0.2) z = rnd() < 0.5 ? STR.fahr0 - 0.4 - rnd() : STR.fahr1 + 0.3 + rnd(); if (z < 0.2 && z > -0.2) z = 0.4; if (z < 0) z = 0.3 + rnd();
      p.set([x, 0.06 + rnd() * 0.04, z], i * 3); a[i] = rnd() * 100; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(a, 1));
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPR: { value: 1 } },
      vertexShader: 'attribute float aPh; uniform float uT, uPR; varying float vA; void main(){ float s = sin(uT * 2.3 + aPh * 7.1) * sin(uT * 1.3 + aPh * 3.7); vA = smoothstep(0.55, 0.95, s); vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = (2.0 + 3.0 * vA) * uPR * clamp(18.0 / -mv.z, 0.4, 2.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = abs(gl_PointCoord - 0.5); float k = max(1.0 - (d.x + d.y) * 2.2, 0.0) + max(1.0 - length(d) * 3.5, 0.0); gl_FragColor = vec4(1.0, 0.98, 0.9, vA * min(k, 1.0)); }' });
    const gl = new THREE.Points(g, mt); gl.userData.modell = true; gl.userData.glow = true; welt.add(gl); H.glitzer = gl; }
  { const N = 260, p = new Float32Array(N * 3), a = new Float32Array(N);
    for (let i = 0; i < N; i++) { const l = H.laternen[Math.floor(rnd() * 4)]; const r = Math.sqrt(rnd()) * 2.6, w = rnd() * 6.28; p.set([l.x + Math.cos(w) * r, rnd() * 5, l.z + Math.sin(w) * r], i * 3); a[i] = rnd() * 100; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(a, 1));
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPR: { value: 1 } },
      vertexShader: 'attribute float aPh; uniform float uT, uPR; varying float vA; void main(){ vec3 q = position; q.y = mod(q.y - uT * (0.15 + fract(aPh) * 0.2), 5.0); q.x += sin(uT * 0.4 + aPh) * 0.3; float h = q.y / 5.0; vA = (0.3 + 0.7 * smoothstep(0.6, 1.0, sin(uT * 3.0 + aPh * 5.0))) * smoothstep(0.0, 0.2, h) * smoothstep(1.0, 0.7, h) * (0.4 + 0.6 * h); vec4 mv = modelViewMatrix * vec4(q,1.0); gl_PointSize = 2.4 * uPR * clamp(14.0 / -mv.z, 0.4, 2.2); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; gl_FragColor = vec4(1.0, 0.95, 0.8, vA * (1.0 - r * 2.0)); }' });
    const ei = new THREE.Points(g, mt); ei.userData.modell = true; ei.userData.glow = true; welt.add(ei); H.eisnebel = ei; }

  /* Glühen hinter hellen Fenstern (wenige, große Bildpunkte) */
  { const N = fensterLicht.length, p = new Float32Array(N * 3), s = new Float32Array(N);
    fensterLicht.forEach((f, i) => { p.set([f[0], f[1], f[2]], i * 3); s[i] = f[3]; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPR: { value: 1 }, uH: { value: 800 } },
      vertexShader: 'attribute float aS; uniform float uPR, uH; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aS * 2.6 * uH / -mv.z * 0.62; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(1.0, 0.83, 0.34, 0.16 * pow(max(1.0 - r, 0.0), 2.0)); }' });
    const fg = new THREE.Points(g, mt); fg.userData.modell = true; fg.userData.glow = true; welt.add(fg); H.fensterGlow = fg; }

  S.fertig(welt, WB);
  return { welt, WB, H };
}
