/* Der Planetenhafen: die Welt (Geometrie, Licht, Himmel, drei Hafen-Themen). Nur Bauen, keine Bedienung.
   1 Einheit = 1 m. Die Kamera der Totalen schaut von Süden (+z) nach Norden (−z). Gleicher Grundriss in allen drei Häfen:
   es wechseln Himmel, Boden, Licht, Ferne (setzeHafen). Statische Teile werden je Material verschmolzen (wenige Zeichenaufrufe).
   Hafenlichter sind unbeleuchtete, warme Flächen und Glühbilder; echte Lichter: Sonne (mit Schatten), Himmel, Arbeitslicht. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toon, canvasTex } from '../stadt/lab-core.js';

const FONT = 'Figtree,"Avenir Next","Segoe UI",system-ui,sans-serif';
/* Palette: Farben der Labore und der Häuser, dazu die Szenenfarben aus dem Bauauftrag (Regolith, Mars, Erdhimmel, Eis, Pfeile) */
export const F = { tinte: 0x3f3c38, tinte2: 0x5a5650, grau: 0x77716a, grau2: 0x9a948c, stein: 0xcfc6bb, sand: 0xf1ebe3, sand2: 0xebe4dc, weiss: 0xf8f4ef,
  metall: 0xcfd3d9, metall2: 0xb8bcc4, apricot: 0xfbb98e, kupfer: 0xc98a4b, warm: 0xffd457, warm2: 0xf6bd3b, hell: 0xfff6c9, orange: 0xff9f1c, orange2: 0xe9602b,
  nacht: 0x0f0e17, nacht2: 0x1b1838, blau: 0x4a97f2, blau2: 0x2e6fdc, glas: 0xd8e6f0, rot: 0xd63e3e, rot2: 0xde5a3c, gruen: 0x46a35f, petrol: 0x13897a, lila: 0x7558cc,
  /* Szenenfarben */
  regolith: 0x8e8a84, rost: 0xb5653a, rost2: 0x8f4a2c, butter: 0xd9b48f, beton: 0xa9a49c, eis: 0xbfe3f5, pfeil: 0x2b2f36, ersatz: 0xff9f1c, partner: 0x2e6fdc, gummi: 0x34312e };

/* ---------- Grundriss (x nach Osten, z nach Süden) */
export const ORT = {
  foerderband: { x: -40, z: -27 },   /* Messstrecke 0 m bei x = −45, 10 m bei x = −35 */
  shuttle: { x: -42, z: 8 },          /* Bahn von x = −62 (0 m) bis −22 (40 m) */
  rampe: { x: 6, z: 9 },              /* Rampe von x = −10 (Start) bis 20 (Prellbock) */
  kran: { x: -8, z: -24 },
  waage: { x: 24, z: -24 },
  schlepper: { x: 54, z: 6 },
  portal: { x: 80, z: -26 },
  strasse: { x: 0, z: 30 },
  schiff: { x: 4, z: -62 } };
export const BAND0 = -45, BAHN0 = -62, BAHN_Z = [5.6, 10.4], RAMPE0 = -10, STRASSE_Z = 30;
export const GRENZE = { x0: -86, x1: 86, z0: -78, z1: 42 };   /* begehbares Gelände */

/* ---------- Hilfen */
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rboxG = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const matC = {}; const m = c => matC[c] || (matC[c] = toon({ color: c }));
const basC = {}; const leucht = (c, o = {}) => { const k = c + JSON.stringify(o); return basC[k] || (basC[k] = new THREE.MeshBasicMaterial({ color: c, ...o })); };
export const txt = (g, s, x, y, px, farbe = '#3f3c38', w = 800, al = 'center') => { g.fillStyle = farbe; g.font = w + ' ' + px + 'px ' + FONT; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };

const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,246,201,1)'); r.addColorStop(0.25, 'rgba(255,212,87,0.55)'); r.addColorStop(0.6, 'rgba(255,159,28,0.12)'); r.addColorStop(1, 'rgba(255,159,28,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const weissTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.7)'); r.addColorStop(0.45, 'rgba(255,246,220,0.16)'); r.addColorStop(1, 'rgba(255,246,220,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
export function glow(farbe = 0xffffff, s = 1, tex = glowTex, op = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: farbe, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: true }));
  sp.scale.set(s, s, 1); sp.userData.modell = true; sp.userData.glow = true; return sp; }

/* Sammler: Teile je Material sammeln, am Ende verschmelzen (ein Zeichenaufruf je Material) */
function sammler() {
  const B = new Map();
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(o.matrix); geo.dispose();
    if (!B.has(mat.uuid)) B.set(mat.uuid, { mat, geos: [] }); B.get(mat.uuid).geos.push(g); };
  const fertig = parent => { for (const { mat, geos } of B.values()) {
      let n = 0; geos.forEach(g => n += g.attributes.position.count);
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
      geos.forEach(g => { pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.computeBoundingSphere();
      const me = new THREE.Mesh(geo, mat); if (mat.isMeshBasicMaterial) me.userData.modell = true; else { me.castShadow = true; me.receiveShadow = true; } parent.add(me); }
    B.clear(); };
  return { add, fertig };
}

/* Schild mit Schrift (Leinwand), unbeleuchtet hell, damit es auch im Mondschatten lesbar bleibt */
export function tafel(w, h, zeichne, ppu = 128, o = {}) {
  const t = canvasTex(Math.round(w * ppu), Math.round(h * ppu), zeichne);
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: true, transparent: !!o.transparent, side: o.doppelt ? THREE.DoubleSide : THREE.FrontSide }));
  me.userData.modell = true; me.userData.tex = t; return me; }

/* Gelände: dichtes Gitter in der Mitte, nach außen weit (bis 1,5 km) */
const GN = 181;
const gridC = u => u * 150 + u * u * u * 1350;

/* ====================================================================== Aufbau */
export function baueWelt(scene) {
  const S = sammler();
  const welt = new THREE.Group(); scene.add(welt);
  const H = { thema: {}, bewegt: {} };
  const B = (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) => S.add(boxG(w, h, d), typeof c === 'number' ? m(c) : c, x, y, z, rx, ry, rz);
  const R = (w, h, d, c, x, y, z, ry = 0, r = 0.12) => S.add(rboxG(w, h, d, r), typeof c === 'number' ? m(c) : c, x, y, z, 0, ry, 0);
  const Z = (rt, rb, h, c, x, y, z, seg = 16, rx = 0, rz = 0, ry = 0) => S.add(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'number' ? m(c) : c, x, y, z, rx, ry, rz);

  /* ---------------- Licht */
  const sonne = new THREE.DirectionalLight(0xffffff, 2.4); sonne.castShadow = true;
  const mob = matchMedia('(max-width: 700px)').matches;
  sonne.shadow.mapSize.set(mob ? 1024 : 2048, mob ? 1024 : 2048); sonne.shadow.bias = -0.0005; sonne.shadow.normalBias = 0.06;
  Object.assign(sonne.shadow.camera, { left: -110, right: 110, top: 80, bottom: -80, near: 10, far: 600 });
  scene.add(sonne, sonne.target);
  const himmelL = new THREE.HemisphereLight(0x9cc3e6, 0x1b1838, 0.2); scene.add(himmelL);
  /* Arbeitslicht: kommt aus Richtung der Kamera, wird in der Nahansicht hochgefahren (nichts verschwindet im harten Schatten) */
  const arbeit = new THREE.DirectionalLight(0xfff6c9, 0); scene.add(arbeit, arbeit.target);
  H.licht = { sonne, himmelL, arbeit };

  /* ---------------- Himmel: Verlauf, Sonnenschein, Dunst am Horizont */
  const himmelM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uOben: { value: new THREE.Color() }, uMitte: { value: new THREE.Color() }, uUnten: { value: new THREE.Color() }, uSonne: { value: new THREE.Vector3(1, 0.1, 0) }, uSF: { value: new THREE.Color() }, uSG: { value: 0 }, uH: { value: 0.18 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uOben, uMitte, uUnten, uSonne, uSF; uniform float uSG, uH; varying vec3 vP;
      void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(uMitte, uOben, smoothstep(0.0, 0.55, pow(max(y, 0.0), 0.7))) : mix(uMitte, uUnten, smoothstep(0.0, 0.1, -y));
        c = mix(c, uUnten, smoothstep(uH, 0.0, abs(y)) * 0.35);
        float s = max(dot(normalize(vP), normalize(uSonne)), 0.0); c += uSF * (pow(s, 6.0) * 0.45 + pow(s, 60.0) * 0.5) * uSG;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 18), himmelM); himmel.userData.modell = true; himmel.frustumCulled = false; himmel.renderOrder = -10; scene.add(himmel); H.himmel = himmel;

  /* Sterne (ein Zeichenaufruf, Größe je Stern, kein Funkeln: auf dem Mond gibt es keine Luft) */
  { const N = 2600, p = new Float32Array(N * 3), s = new Float32Array(N), c = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const u = rnd() * 2 - 1, w = rnd() * Math.PI * 2; let y = Math.abs(u) * 0.98 + 0.02; const r = Math.sqrt(1 - y * y);
      p.set([Math.cos(w) * r * 2400, y * 2400, Math.sin(w) * r * 2400], i * 3); const k = rnd(); s[i] = k < 0.92 ? 1 + rnd() * 1.4 : 2.4 + rnd() * 2.2;
      const f = rnd(); c.set(f < 0.15 ? [1, 0.93, 0.8] : f < 0.3 ? [0.82, 0.88, 1] : [1, 1, 1], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3));
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uPR: { value: 1 } },
      vertexShader: 'attribute float aS; attribute vec3 aC; uniform float uPR; varying vec3 vC; varying float vA; void main(){ vC = aC; vA = min(1.0, 0.35 + aS * 0.22); gl_PointSize = aS * uPR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r * r)); }' });
    const st = new THREE.Points(g, mt); st.userData.modell = true; st.frustumCulled = false; scene.add(st); H.sterne = st; }

  /* Die Erde am Mondhimmel: halb beleuchtet, Ozeane, Land, Wolken, Lufthülle */
  { const mt = new THREE.ShaderMaterial({ fog: false, uniforms: { uSonne: { value: new THREE.Vector3(1, 0, 0) } },
      vertexShader: 'varying vec3 vN; varying vec3 vO; varying vec3 vV; void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform vec3 uSonne; varying vec3 vN; varying vec3 vO; varying vec3 vV;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }
        void main(){ vec3 p = vO * 2.2; float land = smoothstep(0.52, 0.56, fbm(p + vec3(3.1, 0.7, 1.9)));
          float wolke = smoothstep(0.5, 0.75, fbm(p * 1.7 + vec3(9.0, 2.0, 4.0))); float pol = smoothstep(0.78, 0.9, abs(vO.y));
          vec3 c = mix(vec3(0.10, 0.32, 0.72), mix(vec3(0.42, 0.52, 0.32), vec3(0.74, 0.62, 0.44), smoothstep(0.55, 0.7, fbm(p * 3.0))), land);
          c = mix(c, vec3(0.97), max(wolke * 0.85, pol));
          float l = dot(normalize(vN), normalize(uSonne)); float tag = smoothstep(-0.08, 0.22, l);
          float rand = pow(1.0 - max(dot(normalize(vN), vV), 0.0), 2.5);
          vec3 col = c * (0.04 + 0.96 * tag) + vec3(0.45, 0.7, 1.0) * rand * (0.15 + 0.85 * tag);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }` });
    const erde = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 32), mt); erde.position.set(-230, 200, -1500); erde.rotation.z = 0.4; erde.userData.modell = true; scene.add(erde); H.erdkugel = erde; }

  /* Sonne: Scheibe und Schein (Sprite) */
  const sonnenSchein = glow(0xffffff, 420, weissTex, 1); sonnenSchein.material.fog = false; scene.add(sonnenSchein); H.sonnenSchein = sonnenSchein;

  /* ---------------- Boden: ein Gitter, Höhe und Farbe je Hafen (setzeHafen) */
  const bodenTex = canvasTex(512, 512, (g, w, h) => { const id = g.createImageData(w, h); let s = 3;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < w * h; i++) { const v = 200 + (r() - 0.5) * 70; id.data.set([v, v, v, 255], i * 4); } g.putImageData(id, 0, 0);
    for (let k = 0; k < 70; k++) { const x = r() * w, y = r() * h, rr = 2 + r() * r() * 26; g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 1 + rr * 0.12; g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(x + rr * 0.15, y + rr * 0.15, rr * 0.8, 0, 7); g.fill(); }
    for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.22)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } });
  bodenTex.wrapS = bodenTex.wrapT = THREE.RepeatWrapping; bodenTex.repeat.set(1, 1); bodenTex.colorSpace = THREE.SRGBColorSpace;
  const bodenM = toon({ color: 0xffffff, vertexColors: true, map: bodenTex });
  const bodenG = new THREE.BufferGeometry(); { const pos = new Float32Array(GN * GN * 3), uv = new Float32Array(GN * GN * 2), col = new Float32Array(GN * GN * 3), idx = [];
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = gridC(i / (GN - 1) * 2 - 1), z = gridC(j / (GN - 1) * 2 - 1) - 20, k = j * GN + i; pos.set([x, 0, z], k * 3); uv.set([x / 26, z / 26], k * 2); }
    for (let j = 0; j < GN - 1; j++) for (let i = 0; i < GN - 1; i++) { const a = j * GN + i, b = a + 1, c = a + GN, d = c + 1; idx.push(a, c, b, b, c, d); }
    bodenG.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bodenG.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bodenG.setAttribute('color', new THREE.BufferAttribute(col, 3)); bodenG.setIndex(idx); }
  const boden = new THREE.Mesh(bodenG, bodenM); boden.receiveShadow = true; welt.add(boden); H.boden = boden;
  /* Krater im Mondboden und Dünen auf dem Mars (außerhalb der Hafenfläche) */
  const KRATER = []; for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = 110 + Math.pow(rnd(), 0.8) * 520; KRATER.push([Math.cos(a) * d, Math.sin(a) * d - 20, 6 + rnd() * rnd() * 46]); }
  [[-74, 30, 5], [70, -70, 6], [-80, -66, 4.5], [40, 38, 3.5], [-20, 40, 3], [86, 28, 4]].forEach(k => KRATER.push(k));
  const MESA = []; for (let i = 0; i < 14; i++) { const a = -2.4 + rnd() * 3.2, d = 520 + rnd() * 600; MESA.push([Math.cos(a) * d, Math.sin(a) * d - 20, 60 + rnd() * 140, 40 + rnd() * 80]); }
  const hafenMaske = (x, z) => { const dx = Math.max(0, Math.abs(x) - 92), dz = Math.max(0, z > 0 ? z - 46 : -84 - z); return Math.min(1, Math.hypot(dx, dz) / 40); };
  function hoehe(h, x, z) { const mk = hafenMaske(x, z), r = Math.hypot(x, z + 20);
    if (h === 'mond') { let y = Math.sin(x * 0.013) * Math.cos(z * 0.011) * 2.2 * mk;
      for (const [cx, cz, kr] of KRATER) { const d = Math.hypot(x - cx, z - cz) / kr; if (d < 1.5) { const t = d < 1 ? -(1 - d * d) * 0.32 + 0.12 * d * d * d * d : 0.12 * Math.exp(-((d - 1) * (d - 1)) * 22); y += t * kr * (kr > 7 ? Math.max(mk, 0.25) : 1) * (kr < 7 ? 0.25 : 1); } }
      const a = Math.atan2(z, x), rim = Math.exp(-Math.pow((r - 1150 - 60 * Math.sin(a * 3)) / 140, 2)); y += rim * (34 + 16 * Math.sin(a * 7) + 9 * Math.sin(a * 17 + 1) + 5 * Math.sin(a * 41 + 2)) + Math.max(0, r - 900) / 600 * 6 * Math.sin(x * 0.02) * Math.cos(z * 0.017); return y; }
    if (h === 'mars') { let y = (Math.sin(x * 0.045 + z * 0.02) * 0.7 + Math.sin(x * 0.011 - z * 0.017) * 2.4) * mk;
      for (const [cx, cz, hh, rr] of MESA) { const d = Math.hypot(x - cx, (z - cz) * 1.3) / rr; y += hh * (1 - THREE.MathUtils.smoothstep(d, 0.75, 1.05)); }
      return y; }
    /* Erde: Kai mit Beton; nördlich davon der Hafen (Wasser), am Horizont Hügel der Küste */
    if (z < -82 && Math.abs(x) < 3000) return z < -84 ? -4 + Math.exp(-Math.pow((z + 1200) / 160, 2)) * (60 + 30 * Math.sin(x * 0.006)) : -1;
    return mk * (Math.sin(x * 0.01) * 3 + Math.exp(-Math.pow((r - 900) / 200, 2)) * 50); }
  H.hoehe = (x, z) => hoehe(H.akt || 'mond', x, z);
  const _cA = new THREE.Color(), _cB = new THREE.Color();
  function bodenSetzen(h) { const pos = bodenG.attributes.position, col = bodenG.attributes.color;
    const BF = { mond: [0x9a948c, 0x77716a], mars: [F.rost, F.rost2], erde: [F.beton, 0x4f5a4a] }[h];
    for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), z = pos.getZ(k), y = hoehe(h, x, z); pos.setY(k, y); const mk = hafenMaske(x, z);
      const n = 0.5 + 0.5 * Math.sin(x * 0.031 + Math.sin(z * 0.023) * 2) * Math.cos(z * 0.027);
      if (h === 'erde') { _cA.setHex(mk > 0.5 || z < -84 ? BF[1] : BF[0]); if (z < -82 && z > -84) _cA.setHex(F.stein); }
      else _cA.setHex(BF[0]).lerp(_cB.setHex(BF[1]), n * 0.6 + (h === 'mars' ? Math.min(1, Math.max(0, y / 80)) * 0.5 : 0));
      col.setXYZ(k, _cA.r, _cA.g, _cA.b); }
    pos.needsUpdate = true; col.needsUpdate = true; bodenG.computeVertexNormals(); bodenG.computeBoundingSphere(); }
  H.bodenSetzen = bodenSetzen;

  /* ---------------- Platten des Hafens (Beton) und Fahrweg */
  const pl = (w, d, x, z, c = F.stein) => B(w, 0.16, d, c, x, 0.08, z);
  pl(32, 32, ORT.schiff.x, ORT.schiff.z, F.sand2);
  pl(26, 12, -42, -27); pl(48, 10, -42, 8); pl(38, 12, 5, 9); pl(22, 16, -8, -24); pl(20, 16, 24, -24); pl(36, 18, 54, 6); pl(16, 14, ORT.portal.x, ORT.portal.z);
  B(150, 0.12, 7, F.tinte2, 0, 0.06, STRASSE_Z);
  for (let x = -72; x < 74; x += 6) B(3, 0.14, 0.25, F.weiss, x, 0.08, STRASSE_Z);
  /* Landekreuz auf der Plattform */
  { const t = tafel(30, 30, (g, w, h) => { g.strokeStyle = 'rgba(255,212,87,0.9)'; g.lineWidth = 26; g.beginPath(); g.arc(w / 2, h / 2, w * 0.42, 0, 7); g.stroke(); g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w * 0.36, 0, 7); g.stroke(); }, 24, { transparent: true });
    t.rotation.x = -Math.PI / 2; t.position.set(ORT.schiff.x, 0.18, ORT.schiff.z); welt.add(t); }

  /* ---------------- Hafenlichter: Masten mit warmen Leuchten (unbeleuchtet hell, Glühbild, Lichtfleck am Boden) */
  const lampen = []; const poolTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,159,28,0.55)'); r.addColorStop(0.5, 'rgba(255,159,28,0.18)'); r.addColorStop(1, 'rgba(255,159,28,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const poolM = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const lampe = (x, z, hoch = 7) => { Z(0.12, 0.16, hoch, F.tinte, x, hoch / 2, z, 8); B(1.1, 0.25, 0.5, F.tinte, x, hoch, z); B(0.9, 0.08, 0.35, leucht(F.orange), x, hoch - 0.14, z);
    const gl = glow(F.orange, 4.5, glowTex, 0.9); gl.position.set(x, hoch - 0.3, z); welt.add(gl); const p = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), poolM); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.2, z); p.userData.modell = true; welt.add(p); lampen.push(gl, p); };
  /* keine Masten vor den Orten (Nahansichten frei), an der Straße nur zwei */
  [[-56, -16], [-28, -16], [-16, -8], [-74, 18], [30, -6], [36, -12], [12, -12], [80, 4], [70, -16], [-12, -46], [20, -46], [-70, -48], [52, -34], [-16, 24], [30, 24]].forEach(([x, z]) => lampe(x, z));
  H.lampen = lampen;
  /* Grenze des Geländes: niedrige Pfosten mit kleinen Leuchten */
  for (let x = GRENZE.x0; x <= GRENZE.x1; x += 8) for (const z of [GRENZE.z0, GRENZE.z1]) { if (z === GRENZE.z1 && (x + 86) % 48 !== 0) continue;   /* vorn nur wenige Pfosten: freier Vordergrund */
    Z(0.18, 0.22, 1.1, F.tinte2, x, 0.55, z, 8); B(0.3, 0.12, 0.3, leucht(F.orange), x, 1.15, z); }
  for (let z = GRENZE.z0 + 8; z < GRENZE.z1; z += 8) for (const x of [GRENZE.x0, GRENZE.x1]) { Z(0.18, 0.22, 1.1, F.tinte2, x, 0.55, z, 8); B(0.3, 0.12, 0.3, leucht(F.orange), x, 1.15, z); }

  /* ---------------- Kuppelhallen */
  const kuppel = (x, z, r, tor) => {
    S.add(new THREE.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), m(F.sand), x, 1.2, z);
    Z(r + 0.4, r + 0.6, 1.2, F.stein, x, 0.6, z, 40);
    for (let k = 0; k < 10; k++) S.add(new THREE.TorusGeometry(r + 0.05, 0.14, 6, 40, Math.PI / 2), m(F.stein), x, 1.2, z, 0, k * Math.PI / 5, Math.PI / 2);
    S.add(new THREE.TorusGeometry(r * 0.72, 0.16, 6, 48), m(F.stein), x, 1.2 + r * 0.69, z, Math.PI / 2);
    /* leuchtendes Fensterband */
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - tor), Math.cos(a - tor))) < 0.35) continue;
      B(1.6, 0.5, 0.2, leucht(F.warm), x + Math.cos(a) * (r * 0.93), 1.2 + r * 0.36, z + Math.sin(a) * (r * 0.93), -a + Math.PI / 2); }
    /* Tor mit warmem Licht */
    const tx = x + Math.cos(tor) * (r - 0.2), tz = z + Math.sin(tor) * (r - 0.2);
    B(6.4, 5.4, 2.4, F.stein, tx, 2.7, tz, -tor + Math.PI / 2); B(5.2, 4.4, 2.6, leucht(F.warm2), tx, 2.3, tz, -tor + Math.PI / 2);
    const gl = glow(F.orange, 9, glowTex, 0.7); gl.position.set(tx + Math.cos(tor) * 1.6, 2.6, tz + Math.sin(tor) * 1.6); welt.add(gl); lampen.push(gl); };
  kuppel(-62, -36, 12, 0.35); kuppel(56, -46, 11, Math.PI * 0.62);
  /* kleine Nebengebäude und Tanks */
  R(10, 4, 6, F.weiss, -30, 2, -50, 0.1); B(9.4, 0.6, 0.15, leucht(F.warm), -30, 2.9, -46.9, 0.1);
  for (const [x, z] of [[34, -60], [40, -60], [37, -66]]) { Z(2.4, 2.4, 7, F.weiss, x, 3.5, z, 20); Z(2.5, 2.5, 0.5, F.grau, x, 7.1, z, 20); Z(2.5, 2.5, 0.4, F.rot2, x, 2.4, z, 20); }
  /* Regale mit Frachtkisten (Kisten instanziert) */
  const KI = []; const regal = (x, z, ry, ln = 8) => { for (let i = 0; i <= ln; i += 2) for (const s of [-0.9, 0.9]) { const px = x + Math.cos(ry) * (i - ln / 2) + Math.sin(ry) * s, pz = z - Math.sin(ry) * (i - ln / 2) + Math.cos(ry) * s; B(0.16, 5.2, 0.16, F.tinte, px, 2.6, pz); }
    for (const y of [0.3, 2.0, 3.7, 5.2]) for (const s of [-0.9, 0.9]) B(ln + 0.3, 0.14, 0.14, F.tinte, x + Math.sin(ry) * s, y, z + Math.cos(ry) * s, ry);
    for (const y of [0.4, 2.1, 3.8]) for (let i = 0; i < ln; i += 1.4) if (rnd() < 0.8) KI.push([x + Math.cos(ry) * (i - ln / 2 + 0.7), y + 0.6, z - Math.sin(ry) * (i - ln / 2 + 0.7), ry, 1.1 + rnd() * 0.15]); };
  regal(-30, -40, 0.1); regal(-18, -55, 0.1, 10); regal(36, -52, -0.15); regal(-72, -14, Math.PI / 2, 6);
  for (let i = 0; i < 14; i++) KI.push([-6 + (i % 5) * 1.5, 0.65 + Math.floor(i / 10) * 1.3, -40 - Math.floor(i / 5) * 1.6, rnd() * 0.2, 1.2]);
  { const KF = [F.sand, F.apricot, F.stein, F.weiss, F.kupfer, F.grau2]; const im = new THREE.InstancedMesh(rboxG(1, 1, 1, 0.06), toon({ color: 0xffffff }), KI.length); const o = new THREE.Object3D(), c = new THREE.Color();
    KI.forEach((k, i) => { o.position.set(k[0], k[1], k[2]); o.rotation.set(0, k[3], 0); o.scale.setScalar(k[4]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(KF[i % KF.length])); });
    im.castShadow = im.receiveShadow = true; welt.add(im); }

  /* ---------------- Frachtschiff auf der Landeplattform: stumpf, Beine, vier Düsen, Ladeluke mit Licht */
  { const SS = sammler(), sg = new THREE.Group(); sg.position.set(ORT.schiff.x, 0, ORT.schiff.z); welt.add(sg); const x = 0, z = 0, y0 = 4.2;
    const ZS = (rt, rb, h, c, x, y, z, seg = 16, rx = 0, rz = 0, ry = 0) => SS.add(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'number' ? m(c) : c, x, y, z, rx, ry, rz);
    const BS = (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) => SS.add(boxG(w, h, d), typeof c === 'number' ? m(c) : c, x, y, z, rx, ry, rz);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, lx = x + Math.cos(a) * 7.4, lz = z + Math.sin(a) * 7.4;
      SS.add(new THREE.CylinderGeometry(0.35, 0.35, 6.4, 8), m(F.grau), (x + lx) / 2 + Math.cos(a) * 0.4, y0 - 1.0, (z + lz) / 2 + Math.sin(a) * 0.4, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      ZS(1.1, 1.3, 0.3, F.tinte, lx, 0.3, lz, 12); }
    ZS(5.6, 6.2, 7.2, F.weiss, x, y0 + 3.6, z, 8, 0, 0, Math.PI / 8);
    ZS(3.2, 5.6, 3.2, F.weiss, x, y0 + 8.8, z, 8, 0, 0, Math.PI / 8);
    ZS(3.2, 3.2, 0.6, F.stein, x, y0 + 10.7, z, 8, 0, 0, Math.PI / 8);
    ZS(6.25, 6.25, 0.5, F.rot2, x, y0 + 1.3, z, 8, 0, 0, Math.PI / 8);
    ZS(5.7, 5.7, 0.9, F.tinte, x, y0 + 6.2, z, 8, 0, 0, Math.PI / 8);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; BS(1.4, 0.35, 0.1, leucht(F.warm), x + Math.cos(a) * 5.75, y0 + 6.2, z + Math.sin(a) * 5.75, -a + Math.PI / 2); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ZS(0.6, 1.3, 1.8, F.grau, x + Math.cos(a) * 2.6, y0 - 0.9, z + Math.sin(a) * 2.6, 14); }
    for (const s of [-1, 1]) { ZS(1.4, 1.4, 6, F.stein, x + s * 6.8, y0 + 3.4, z - 1, 14); SS.add(new THREE.SphereGeometry(1.4, 14, 8), m(F.stein), x + s * 6.8, y0 + 6.4, z - 1); SS.add(new THREE.SphereGeometry(1.4, 14, 8), m(F.stein), x + s * 6.8, y0 + 0.4, z - 1); }
    /* Luke nach Süden, Rampe zum Boden */
    BS(3.6, 3.4, 0.4, leucht(F.warm2), x, y0 + 2.4, z + 5.85);
    BS(3.4, 0.25, 7.4, F.stein, x, y0 / 2 + 0.3, z + 9.1, 0, -0.62);
    const gl = glow(F.orange, 10, glowTex, 0.7); gl.position.set(x, y0 + 2.4, z + 7); sg.add(gl); lampen.push(gl);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), leucht(F.rot)); bl.position.set(x, y0 + 11.2, z); bl.userData.modell = true; sg.add(bl); H.blinker = bl;
    const bg = glow(0xffffff, 4, weissTex, 0.9); bg.material.color.setHex(F.rot); bg.position.copy(bl.position); sg.add(bg); H.blinkerG = bg;
    /* Düsenwolke beim Ablegen (Lieferung 1): Staub und heller Schein unter dem Schiff */
    const wolke = new THREE.Group(); for (let k = 0; k < 9; k++) { const w = glow(0xffffff, 6, weissTex, 0.5); const a = k / 9 * Math.PI * 2; w.position.set(Math.cos(a) * 3.5, 0.8, Math.sin(a) * 3.5); w.material.color.setHex(k % 2 ? F.stein : F.hell); wolke.add(w); }
    wolke.visible = false; wolke.position.set(ORT.schiff.x, 0, ORT.schiff.z); welt.add(wolke);
    SS.fertig(sg); H.schiff = sg; H.schiffWolke = wolke; }

  /* ---------------- Vordergrund der Totalen: Frachtstapel mit Plane und Arbeitslicht, geparkter Zubringer */
  { const fx = -26, fzz = 47; for (const [dx, dy, dz, c] of [[0, 0, 0, F.apricot], [1.3, 0, 0.1, F.sand], [2.6, 0, -0.1, F.kupfer], [0.6, 1.25, 0, F.stein], [1.95, 1.25, 0.05, F.apricot], [1.3, 2.5, 0, F.sand], [-1.6, 0, 1.4, F.weiss], [-0.3, 0, 1.6, F.grau2]])
      { const k = kisteMesh(1.2, c); k.position.set(fx + dx, 0.6 + dy, fzz + dz); k.rotation.y = (dx * 7 % 3) * 0.04; welt.add(k); }
    B(4.6, 0.12, 2.0, F.rost2, fx + 1.3, 3.2, fzz, 0.06);
    Z(0.1, 0.12, 5.2, F.tinte, fx - 2.4, 2.6, fzz - 1.2, 8); B(0.8, 0.2, 0.4, F.tinte, fx - 2.4, 5.2, fzz - 1.2); B(0.6, 0.06, 0.3, leucht(F.warm), fx - 2.4, 5.08, fzz - 1.2);
    const gl = glow(F.orange, 5, glowTex, 0.9); gl.position.set(fx - 2.4, 4.9, fzz - 1.2); welt.add(gl); lampen.push(gl);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), poolM); pool.rotation.x = -Math.PI / 2; pool.position.set(fx, 0.2, fzz - 0.5); pool.userData.modell = true; welt.add(pool); lampen.push(pool); }

  /* ================= Die sechs Orte ================= */
  /* ---------- Förderband: kommt aus der Halle, 10 m Messstrecke, Lichtschranken alle 2 m, Stoppuhr-Pfosten */
  { const z = ORT.foerderband.z, x0 = -53, x1 = -29, L = x1 - x0, xm = (x0 + x1) / 2;
    B(L, 0.7, 2.0, F.tinte, xm, 0.55, z); for (let x = x0 + 1; x < x1; x += 3) for (const s of [-0.8, 0.8]) B(0.2, 0.6, 0.2, F.tinte2, x, 0.3, z + s);
    Z(0.45, 0.45, 2.0, F.metall2, x1, 0.9, z, 14, Math.PI / 2); Z(0.45, 0.45, 2.0, F.metall2, x0, 0.9, z, 14, Math.PI / 2);
    /* Lichtschranken (lila: Messgerät) bei 0, 2, …, 10 m */
    H.schranken = []; for (let k = 0; k <= 5; k++) { const x = BAND0 + 2 * k; B(0.22, 2.2, 0.22, F.lila, x, 1.1, z - 1.25); B(0.22, 2.2, 0.22, F.lila, x, 1.1, z + 1.25);
      const s = new THREE.Mesh(boxG(0.05, 0.05, 2.5), leucht(F.rot2, { transparent: true, opacity: 0.55 })); s.position.set(x, 1.65, z); s.userData.modell = true; welt.add(s); H.schranken.push(s); }
    /* Stoppuhr-Pfosten bei 0 m und 10 m */
    for (const x of [BAND0, BAND0 + 10]) { B(0.3, 3.6, 0.3, F.tinte, x, 1.8, z - 2.2); }
    const uhr = tafel(2.6, 1.2, () => {}, 100); uhr.position.set(BAND0 + 10, 4.2, z - 2.05); welt.add(uhr); R(2.9, 1.5, 0.3, F.lila, BAND0 + 10, 4.2, z - 2.3);
    H.uhr = uhr;
    const uhr0 = tafel(1.3, 0.7, (g, w, h) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3f3c38'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); txt(g, 'Start', w / 2, h / 2 + 2, 46, '#3f3c38'); }, 100); uhr0.position.set(BAND0, 3.9, z - 2.05); welt.add(uhr0);
    /* Messband vor dem Band (vor den Pfosten der Lichtschranken, damit nichts die Zahlen verdeckt): Striche jeden Meter, Zahlen alle 2 m */
    const mb = tafel(12.4, 1.2, (g, w, h) => { g.fillStyle = '#fff6c9'; g.fillRect(0, 0, w, h); const px = w / 12.4;
      for (let i = 0; i <= 10; i++) { const x = (i + 0.2) * px; g.fillStyle = '#3f3c38'; g.fillRect(x - 3, 0, 6, i % 2 ? h * 0.24 : h * 0.34); if (i % 2 === 0) txt(g, i + ' m', x, h * 0.68, 60); }
      for (let i = 0; i < 100; i++) { const x = (i / 10 + 0.2) * px; g.fillRect(x - 1, 0, 2, h * 0.12); } }, 100);
    mb.position.set(BAND0 + 4.8, 0.82, z + 2.05); mb.rotation.x = -0.75; welt.add(mb); B(12.6, 0.12, 0.8, F.tinte, BAND0 + 4.8, 0.7, z + 2.1);
    /* Hebel für die Bandstufe am Anfang */
    R(1.2, 1.4, 1.0, F.tinte2, x0 + 3, 0.7, z + 2.2); const hebel = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 8), m(F.tinte)); st.position.y = 0.65; const kg = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), m(F.tinte)); kg.position.y = 1.3; hebel.add(st, kg);
    hebel.position.set(x0 + 3, 1.4, z + 2.2); [st, kg].forEach(o => o.castShadow = true); welt.add(hebel); H.bandHebel = hebel;
    const hs = tafel(1.5, 0.5, (g, w, h) => { txt(g, '1', w * 0.18, h / 2, 40, '#fff'); txt(g, '2', w * 0.5, h / 2, 40, '#fff'); txt(g, '3', w * 0.82, h / 2, 40, '#fff'); }, 100, { transparent: true }); hs.position.set(x0 + 3, 1.42, z + 2.72); hs.rotation.x = -0.6; welt.add(hs);
    /* Bandoberfläche mit laufenden Streifen */
    const bt = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#5a5650'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f3c38'; g.fillRect(0, 0, 12, h); }); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(L / 1.2, 1);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.7), toon({ map: bt })); belt.rotation.x = -Math.PI / 2; belt.position.set(xm, 0.92, z); belt.receiveShadow = true; welt.add(belt); H.bandTex = bt;
    /* Kiste */
    const kiste = kisteMesh(1.1, F.apricot); kiste.position.set(BAND0 - 2, 1.5, z); welt.add(kiste); H.bandKiste = kiste;
    H.bandY = 0.92; }

  /* ---------- Shuttle-Bahn: zwei Gleise, 40 m, Meterskala, zwei Frachtshuttles */
  { const L = 44;
    for (const zg of BAHN_Z) { for (const s of [-0.7, 0.7]) B(L + 4, 0.18, 0.16, F.metall2, BAHN0 + L / 2 - 2, 0.3, zg + s); for (let x = BAHN0 - 3; x <= BAHN0 + L; x += 1.2) B(0.35, 0.14, 2.0, F.tinte2, x, 0.18, zg); }
    for (const zg of BAHN_Z) { R(0.8, 1.2, 2.2, F.warm2, BAHN0 + 43, 0.6, zg); }
    /* Skala am Rand: Striche jeden Meter, Tafeln alle 10 m */
    const sk = tafel(42, 0.8, (g, w, h) => { const px = w / 42; g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f3c38';
      for (let i = 0; i <= 40; i++) { const x = (i + 1) * px; g.fillRect(x - 2, 0, 4, i % 10 === 0 ? h : i % 5 === 0 ? h * 0.6 : h * 0.35); } }, 24);
    sk.rotation.x = -Math.PI / 2; sk.position.set(BAHN0 + 20, 0.2, BAHN_Z[1] + 1.9); welt.add(sk);
    for (let i = 0; i <= 40; i += 10) { const t = tafel(2.2, 1.1, (g, w, h) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); txt(g, i + ' m', w / 2, h / 2 + 2, 64); }, 90);
      t.position.set(BAHN0 + i, 1.6, BAHN_Z[1] + 2.5); welt.add(t); B(0.12, 1.1, 0.12, F.tinte, BAHN0 + i, 0.55, BAHN_Z[1] + 2.45); }
    B(0.25, 0.05, 4.4, leucht(F.weiss), BAHN0, 0.32, (BAHN_Z[0] + BAHN_Z[1]) / 2);
    const shuttle = (buch, farbe) => { const g = new THREE.Group(); const k = new THREE.Mesh(rboxG(3.4, 1.5, 1.9, 0.3), m(F.weiss)); k.position.y = 1.15; const s = new THREE.Mesh(boxG(3.42, 0.3, 1.92), m(farbe)); s.position.y = 0.75;
      const f = new THREE.Mesh(boxG(0.6, 0.45, 1.6), leucht(F.glas)); f.position.set(1.45, 1.5, 0); const d = new THREE.Mesh(rboxG(2.2, 0.5, 1.5, 0.15), m(F.stein)); d.position.set(-0.4, 2.1, 0);
      const t = tafel(0.9, 0.9, (gg, w, h) => { gg.fillStyle = '#3f3c38'; gg.beginPath(); gg.arc(w / 2, h / 2, w / 2, 0, 7); gg.fill(); txt(gg, buch, w / 2, h / 2 + 3, 70, '#fff'); }, 90, { transparent: true }); t.position.set(-0.3, 1.2, 0.96);
      const r = new THREE.Mesh(boxG(3.0, 0.3, 1.6), m(F.tinte)); r.position.y = 0.42; g.add(k, s, f, d, t, r); g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; }); welt.add(g); return g; };
    H.shuttleA = shuttle('A', F.tinte); H.shuttleB = shuttle('B', F.orange2);
    H.shuttleA.position.set(BAHN0, 0, BAHN_Z[0]); H.shuttleB.position.set(BAHN0, 0, BAHN_Z[1]);
    /* Marker für die Vermutung: blaue Fahne */
    const mk = new THREE.Group(); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 8), m(F.tinte)); st.position.y = 1.5; mk.add(st); }
    const fa = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ color: F.blau, side: THREE.DoubleSide })); fa.position.set(0.6, 2.6, 0); mk.add(fa); mk.position.set(BAHN0 + 20, 0, BAHN_Z[1] + 1.3); mk.visible = false; welt.add(mk); H.marker = mk; }

  /* ---------- Andockrampe: ebene Fläche mit drei Untergründen, Schubhebel, weicher Prellbock bei 30 m */
  { const z = ORT.rampe.z, L = 34, xm = RAMPE0 + L / 2 - 2;
    B(L, 0.5, 5.4, F.stein, xm, 0.25, z);
    const tex = {}; tex.gummi = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#34312e'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1838'; for (let y = 4; y < h; y += 12) g.fillRect(0, y, w, 4); });
    tex.eis = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#bfe3f5'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); } });
    tex.luft = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#cfd3d9'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a5650'; for (let x = 8; x < w; x += 16) for (let y = 8; y < h; y += 16) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); } });
    for (const k in tex) { tex[k].wrapS = tex[k].wrapT = THREE.RepeatWrapping; tex[k].repeat.set(k === 'eis' ? L / 6 : L / 1.2, k === 'eis' ? 1 : 4); }
    const MU = { gummi: toon({ map: tex.gummi }), eis: new THREE.MeshPhongMaterial({ map: tex.eis, shininess: 90, specular: 0xffffff, emissive: 0x2e6fdc, emissiveIntensity: 0.08 }), luft: toon({ map: tex.luft }) };
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.6, 4.8), MU.luft); fl.rotation.x = -Math.PI / 2; fl.position.set(xm, 0.51, z); fl.receiveShadow = true; welt.add(fl); H.rampeFlaeche = fl; H.rampeMU = MU;
    /* Abstandsmarken alle 5 m */
    for (let i = 0; i <= 30; i += 5) { B(0.12, 0.04, 5.0, leucht(F.weiss), RAMPE0 + i, 0.53, z);
      const t = tafel(1.6, 0.8, (g, w, h) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); txt(g, i + ' m', w / 2, h / 2 + 2, 56); }, 90); t.position.set(RAMPE0 + i, 0.95, z + 3.0); t.rotation.x = -0.5; welt.add(t); }
    /* Schubhebel (Kolben) am Start */
    R(1.6, 1.4, 2.0, F.tinte2, RAMPE0 - 2.6, 1.2, z); const kol = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 12), m(F.metall2)); kol.rotation.z = Math.PI / 2; kol.position.set(RAMPE0 - 1.4, 1.1, z); kol.castShadow = true; welt.add(kol); H.kolben = kol;
    const pl2 = new THREE.Mesh(boxG(0.2, 1.0, 1.4), m(F.tinte)); pl2.position.set(RAMPE0 - 0.6, 1.1, z); welt.add(pl2); H.kolbenPlatte = pl2;
    /* Prellbock: weiches Polster */
    R(1.2, 1.6, 4.6, F.tinte, RAMPE0 + 31, 1.3, z); R(0.5, 1.2, 4.2, F.warm2, RAMPE0 + 30.25, 1.2, z, 0, 0.2);
    /* Kisten: leer (offen, klein) und voll */
    const leer = kisteMesh(1.0, F.sand), voll = kisteMesh(1.4, F.kupfer, true); leer.position.set(RAMPE0 + 0.5, 1.0, z); voll.position.set(RAMPE0 + 0.7, 1.2, z); voll.visible = false; welt.add(leer, voll);
    H.rampeKiste = { leer, voll };
    /* Spur mit Zeitmarken (instanziert) */
    const sp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12), new THREE.MeshBasicMaterial({ color: F.blau2 }), 80); sp.count = 0; sp.userData.modell = true; sp.frustumCulled = false; welt.add(sp); H.spur = sp;
    /* Geschwindigkeitsanzeige über der Rampe (lila) */
    R(3.2, 1.4, 0.3, F.lila, RAMPE0 + 15, 4.0, z - 3.3); B(0.2, 3.4, 0.2, F.tinte, RAMPE0 + 15, 1.7, z - 3.3);
    const va = tafel(2.9, 1.1, () => {}, 100); va.position.set(RAMPE0 + 15, 4.0, z - 3.13); welt.add(va); H.rampeAnz = va; }

  /* ---------- Lastenkran: Portal, Laufkatze, große Schraubenfeder zwischen Haken und Last, Messlatte */
  { const { x, z } = ORT.kran, hoch = 9.5;
    for (const s of [-4.5, 4.5]) { B(0.6, hoch, 0.6, F.warm2, x + s, hoch / 2, z - 1); B(0.6, hoch, 0.6, F.warm2, x + s, hoch / 2, z + 1); B(0.5, 0.5, 2.6, F.warm2, x + s, 0.25, z); }
    B(10.2, 0.9, 2.6, F.warm2, x, hoch + 0.2, z); for (let k = -4; k <= 4; k += 1) B(0.12, 0.8, 0.12, F.tinte, x + k, hoch + 0.2, z + 1.32);
    R(1.6, 0.8, 2.0, F.tinte, x, hoch - 0.6, z); H.kranTop = hoch - 1.0;
    /* Messlatte (cm) rechts neben der Feder */
    const lat = tafel(0.9, 7.4, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const ppcm = h / 74; g.fillStyle = '#3f3c38';
      for (let c = 0; c <= 70; c++) { const y = (c + 2) * ppcm; g.fillRect(0, y - 1, c % 10 === 0 ? w * 0.55 : c % 5 === 0 ? w * 0.4 : w * 0.25, 2); if (c % 10 === 0) txt(g, String(c), w * 0.78, y, 22); } }, 40);
    H.latte = lat; welt.add(lat); B(0.3, 9.6, 0.3, F.tinte, x + 1.75, 4.8, z - 0.25);
    /* Federsystem als Gruppe: Seil, Feder, Haken, Last; die Länge wird je Bild gesetzt */
    const seil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), m(F.tinte)); welt.add(seil);
    const federG = (() => { const pts = []; const n = 12; for (let i = 0; i <= n * 24; i++) { const t = i / (n * 24); pts.push(new THREE.Vector3(Math.cos(t * n * Math.PI * 2) * 0.42, -t, Math.sin(t * n * Math.PI * 2) * 0.42)); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 24, 0.06, 6, false); })();
    const feder = new THREE.Mesh(federG, m(F.metall2)); feder.castShadow = true; welt.add(feder);
    const haken = new THREE.Group(); { const ha = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 8, 16, Math.PI * 1.5), m(F.tinte)); ha.position.y = -0.3; const st = new THREE.Mesh(boxG(0.16, 0.4, 0.16), m(F.tinte)); st.position.y = -0.05;
      const zeig = new THREE.Mesh(boxG(1.25, 0.05, 0.05), leucht(F.orange2)); zeig.position.set(0.62, 0, 0.05); haken.add(ha, st, zeig); } welt.add(haken);
    const stuecke = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20), m(F.grau)); s.castShadow = true; s.visible = false; welt.add(s); stuecke.push(s); }
    const fracht = kisteMesh(0.9, F.petrol); fracht.visible = false; welt.add(fracht);
    const frachtT = tafel(0.6, 0.6, (g, w, h) => { txt(g, '?', w / 2, h / 2 + 4, 58, '#fff'); }, 100, { transparent: true }); fracht.add(frachtT); frachtT.position.set(0, 0, 0.46);
    /* Stapel der freien Massestücke neben dem Kran */
    const lager = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20), m(F.grau)); s.position.set(x - 2.6, 0.3 + i * 0.3, z + 0.6); s.castShadow = true; welt.add(s); lager.push(s); }
    const fl = tafel(1.2, 0.5, (g, w, h) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); txt(g, 'je 10 kg', w / 2, h / 2 + 2, 34); }, 100); fl.position.set(x - 2.6, 0.32, z + 1.25); welt.add(fl);
    const schild = tafel(3.2, 0.9, (g, w, h) => { g.fillStyle = '#fff6c9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3f3c38'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); txt(g, 'Seilkraft höchstens 20 kN', w / 2, h / 2 + 2, 30); }, 100); schild.position.set(x, hoch + 0.2, z + 1.34); welt.add(schild);
    const lampe2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), leucht(F.rot)); lampe2.position.set(x + 4.5, hoch + 0.9, z + 1); lampe2.visible = false; lampe2.userData.modell = true; welt.add(lampe2);
    const lg = glow(0xffffff, 3, weissTex, 1); lg.material.color.setHex(F.rot); lg.position.copy(lampe2.position); lg.visible = false; welt.add(lg);
    /* Schwere Kiste (3 t) für Lieferung 2 */
    const schwer = kisteMesh(2.2, F.rot2, true); schwer.position.set(x, 1.1, z); schwer.visible = false; welt.add(schwer);
    const st3 = tafel(1.4, 0.6, (g, w, h) => { txt(g, '3 t', w / 2, h / 2 + 3, 50, '#fff'); }, 100, { transparent: true }); st3.position.set(0, 0, 1.12); schwer.add(st3);
    H.kran = { x, z, seil, feder, haken, stuecke, fracht, lager, lampe: [lampe2, lg], schwer, top: hoch - 1.0, latteX: x + 1.25 }; }

  /* ---------- Frachtwaage: Balkenwaage und großer Federkraftmesser nebeneinander */
  { const { x, z } = ORT.waage, xb = x - 4, xf = x + 4.5;
    /* Balkenwaage */
    R(2.2, 0.5, 2.2, F.tinte, xb, 0.4, z); Z(0.25, 0.32, 4.2, F.tinte, xb, 2.5, z, 12); const balken = new THREE.Group(); balken.position.set(xb, 4.7, z); welt.add(balken);
    const bm = new THREE.Mesh(rboxG(6.4, 0.32, 0.4, 0.1), m(F.weiss)); bm.castShadow = true; balken.add(bm); const zg = new THREE.Mesh(boxG(0.1, 1.2, 0.06), m(F.orange2)); zg.position.y = 0.7; balken.add(zg);
    const sk = tafel(1.6, 0.5, (g, w, h) => { g.fillStyle = '#f8f4ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f3c38'; for (let i = -4; i <= 4; i++) g.fillRect(w / 2 + i * w / 10 - 2, i === 0 ? 0 : h * 0.35, 4, h); }, 100); sk.position.set(xb, 6.2, z + 0.1); welt.add(sk);
    const schale = () => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.0, 0.18, 24), m(F.metall2)); t.castShadow = true; g.add(t);
      for (const a of [0, 2.1, 4.2]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), m(F.tinte)); k.position.set(Math.cos(a) * 0.5, 1.2, Math.sin(a) * 0.5); k.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); g.add(k); } welt.add(g); return g; };
    const sL = schale(), sR = schale();
    /* Gegenmassen: Klötze, die sich auf der rechten Schale stapeln */
    const klotz = []; for (let i = 0; i < 12; i++) { const k = new THREE.Mesh(rboxG(1, 1, 1, 0.05), m(F.grau)); k.castShadow = true; k.visible = false; welt.add(k); klotz.push(k); }
    /* Federkraftmesser (lila: Messgerät), Skala in N */
    R(1.6, 7.6, 1.0, F.lila, xf, 4.6, z - 0.4); Z(0.18, 0.18, 1.0, F.tinte, xf, 8.6, z - 0.4);
    const skf = tafel(1.1, 6.6, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const pp = h / 880; g.fillStyle = '#3f3c38';
      for (let n = 0; n <= 800; n += 10) { const y = 40 * pp + n * pp; g.fillRect(0, y - 1, n % 100 === 0 ? w * 0.5 : n % 50 === 0 ? w * 0.35 : w * 0.18, 2); if (n % 100 === 0) txt(g, String(n), w * 0.75, y, 20); } }, 40);
    skf.position.set(xf, 4.6, z + 0.11); welt.add(skf);
    const zeiger = new THREE.Mesh(boxG(1.3, 0.06, 0.06), leucht(F.orange2)); zeiger.position.set(xf, 7.8, z + 0.2); welt.add(zeiger);
    const anz = tafel(1.5, 0.7, () => {}, 100); anz.position.set(xf, 9.6, z - 0.2); welt.add(anz); R(1.8, 0.95, 0.3, F.lila, xf, 9.6, z - 0.42);
    const hakenF = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), m(F.tinte)); welt.add(hakenF);
    const kiste = kisteMesh(1.3, F.apricot); welt.add(kiste); const kt = tafel(0.9, 0.5, (g, w, h) => { txt(g, '50 kg', w / 2, h / 2 + 2, 40, '#3f3c38'); }, 100, { transparent: true }); kt.position.set(0, 0.1, 0.66); kiste.add(kt);
    const ausr = new THREE.Group(); { const t = new THREE.Mesh(rboxG(1.2, 1.5, 0.9, 0.25), m(F.weiss)); const h = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), m(F.weiss)); h.position.y = 1.05; const r = new THREE.Mesh(rboxG(1.0, 1.1, 0.5, 0.12), m(F.stein)); r.position.z = -0.6; ausr.add(t, h, r); ausr.traverse(o => o.castShadow = true); } ausr.visible = false; welt.add(ausr);
    H.waage = { xb, xf, z, balken, sL, sR, klotz, zeiger, anz, hakenF, kiste, ausr, oben: 8.1 }; }

  /* ---------- Schlepperfeld: Container auf Luftkissen, zwei Schlepper, Seile */
  { const { x, z } = ORT.schlepper;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), toon({ map: (() => { const t = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#cfd3d9'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a5650'; for (let xx = 8; xx < w; xx += 16) for (let y = 8; y < h; y += 16) { g.beginPath(); g.arc(xx, y, 3.2, 0, 7); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 4); return t; })() }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.18, z); pad.receiveShadow = true; welt.add(pad);
    const cont = new THREE.Group(); { const k = new THREE.Mesh(boxG(6, 2.6, 2.5), m(F.petrol)); k.position.y = 1.6; k.castShadow = k.receiveShadow = true; cont.add(k);
      for (let i = -2.7; i <= 2.71; i += 0.45) { const r = new THREE.Mesh(boxG(0.1, 2.4, 2.56), m(0x0f6f63 === 0 ? F.petrol : F.petrol)); r.position.set(i, 1.6, 0); cont.add(r); }
      const s = new THREE.Mesh(boxG(6.1, 0.3, 2.6), m(F.tinte)); s.position.y = 0.3; cont.add(s); }
    /* Halteklammer: hält den Container, solange die Kräfte eingestellt werden */
    const klammer = new THREE.Group(); for (const sx of [-1, 1]) { const b = new THREE.Mesh(boxG(0.5, 0.9, 3.0), m(F.tinte)); b.position.set(sx * 3.3, 0.45, 0); b.castShadow = true; const l = new THREE.Mesh(boxG(0.52, 0.16, 3.02), m(F.warm2)); l.position.set(sx * 3.3, 0.7, 0); klammer.add(b, l); } cont.add(klammer);
    cont.position.set(x, 0, z); welt.add(cont);
    const schlepper = farbe => { const g = new THREE.Group(); const k = new THREE.Mesh(rboxG(4.2, 1.4, 2.4, 0.2), m(F.warm2)); k.position.y = 1.2; const c = new THREE.Mesh(rboxG(1.8, 1.4, 2.0, 0.2), m(F.weiss)); c.position.set(-0.8, 2.5, 0);
      const f = new THREE.Mesh(boxG(1.84, 0.5, 1.7), leucht(F.glas)); f.position.set(-0.8, 2.75, 0); const st = new THREE.Mesh(boxG(4.25, 0.3, 2.45), m(farbe)); st.position.y = 0.95;
      g.add(k, c, f, st); const raeder = []; for (const rx of [-1.4, 0, 1.4]) for (const rz of [-1.25, 1.25]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 14), m(F.tinte)); r.rotation.x = Math.PI / 2; r.position.set(rx, 0.55, rz); g.add(r); raeder.push(r);
        const sp = new THREE.Mesh(boxG(0.9, 0.12, 0.52), m(F.grau2)); r.add(sp); }
      const du = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 1.0, 14), m(F.metall2)); du.rotation.z = Math.PI / 2; du.position.set(2.6, 1.6, 0); du.visible = false; g.add(du);
      const hk = new THREE.Mesh(boxG(0.4, 0.4, 0.4), m(F.tinte)); hk.position.set(-2.2, 1.1, 0); g.add(hk);
      g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; }); welt.add(g); return { g, raeder, duese: du }; };
    const s1 = schlepper(F.tinte), s2 = schlepper(F.blau2);
    const seilM = m(F.tinte); const seil1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), seilM), seil2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), seilM); welt.add(seil1, seil2);
    /* Kraftmesser an den Seilenden (kleine lila Kästen mit Anzeige) */
    const km = () => { const g = new THREE.Group(); const k = new THREE.Mesh(rboxG(0.9, 0.5, 0.5, 0.1), m(F.lila)); g.add(k); const t = tafel(1.8, 0.7, () => {}, 100); t.position.set(0, 1.0, 0); g.add(t); g.userData.tafel = t; welt.add(g); return g; };
    /* Staub an den Rädern und Gas aus der Düse (instanziert) */
    const staub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }), 60); staub.userData.modell = true; staub.frustumCulled = false; staub.count = 0; welt.add(staub);
    H.schlepper = { x, z, cont, s1, s2, seil1, seil2, km1: km(), km2: km(), staub, klammer }; }

  /* ---------- Fahrweg für Lieferung 3: Zubringer mit Ladung, Kiste auf der Fahrbahn */
  { const zub = new THREE.Group(); const k = new THREE.Mesh(rboxG(4.6, 0.9, 2.2, 0.15), m(F.weiss)); k.position.y = 0.95; const c = new THREE.Mesh(rboxG(1.5, 1.4, 2.0, 0.2), m(F.warm2)); c.position.set(1.4, 2.0, 0);
    const f = new THREE.Mesh(boxG(0.3, 0.6, 1.7), leucht(F.glas)); f.position.set(2.15, 2.2, 0); zub.add(k, c, f);
    for (const rx of [-1.5, 1.5]) for (const rz of [-1.1, 1.1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.4, 12), m(F.tinte)); r.rotation.x = Math.PI / 2; r.position.set(rx, 0.45, rz); zub.add(r); }
    const ladung = kisteMesh(1.3, F.apricot); ladung.position.set(-0.8, 2.05, 0); zub.add(ladung);
    const gurt = new THREE.Group(); for (const dx of [-1.2, -0.4]) { const gg = new THREE.Mesh(boxG(0.12, 1.45, 2.24), m(F.orange2)); gg.position.set(dx, 2.0, 0); gurt.add(gg); } zub.add(gurt);
    zub.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = true; }); zub.position.set(34, 0, STRASSE_Z - 1.6); welt.add(zub);   /* geparkt zwischen Rampe und Schlepperfeld, nicht vor einem Ort */
    const hind = kisteMesh(1.0, F.sand); hind.position.set(0, 0.6, STRASSE_Z - 1.6); hind.visible = false; welt.add(hind);
    /* Messband am Fahrbahnrand: 0 bis 20 m ab der Bremsmarke, Zahlen alle 2 m */
    const X0 = -16; const mbs = tafel(20.8, 1.0, (g, w, h) => { g.fillStyle = '#fff6c9'; g.fillRect(0, 0, w, h); const px = w / 20.8;
      for (let i = 0; i <= 20; i++) { const x = (i + 0.4) * px; g.fillStyle = '#3f3c38'; g.fillRect(x - 2, 0, 4, i % 2 ? h * 0.25 : h * 0.36); if (i % 2 === 0) txt(g, i + ' m', x, h * 0.68, 34); }
      for (let i = 0; i < 200; i++) { const x = (i / 10 + 0.4) * px; g.fillRect(x - 1, 0, 2, h * 0.12); } }, 40);
    mbs.position.set(X0 + 10, 0.2, STRASSE_Z + 4.1); mbs.rotation.x = -Math.PI / 2 + 0.45; welt.add(mbs); B(21.2, 0.12, 1.1, F.tinte, X0 + 10, 0.1, STRASSE_Z + 4.1);
    B(0.2, 0.03, 7, leucht(F.weiss), X0, 0.14, STRASSE_Z);
    H.zub = { g: zub, ladung, gurt, hind }; }

  /* ---------- Portal: leuchtender Torbogen am Rand */
  { const { x, z } = ORT.portal; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -0.9; welt.add(g);
    const bog = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.55, 14, 48, Math.PI), m(F.tinte)); bog.position.y = 1.2; bog.castShadow = true; g.add(bog);
    for (const s of [-4.2, 4.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 1.2, 14), m(F.tinte)); p.position.set(s, 0.6, 0); g.add(p); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.22, 10, 64, Math.PI), leucht(F.blau)); ring.position.set(0, 1.2, 0.5); ring.userData.modell = true; g.add(ring);
    const tor = new THREE.Mesh(new THREE.CircleGeometry(3.7, 48, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color(F.blau) }, uB: { value: new THREE.Color(F.hell) } },
      vertexShader: 'varying vec2 vU; void main(){ vU = position.xy / 3.7; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT; uniform vec3 uA, uB; varying vec2 vU; void main(){ float r = length(vU); float w = sin(r * 14.0 - uT * 1.6 + atan(vU.y, vU.x) * 3.0) * 0.5 + 0.5; vec3 c = mix(uA, uB, w * 0.5 + (1.0 - r) * 0.4); gl_FragColor = vec4(c, (0.55 + 0.25 * w) * smoothstep(1.0, 0.85, r));\n#include <colorspace_fragment>\n}' }));
    tor.position.y = 1.2; tor.userData.modell = true; g.add(tor);
    const gl = glow(F.blau, 16, weissTex, 0.55); gl.material.color.setHex(F.blau); gl.position.set(0, 3.8, 0.8); g.add(gl);
    H.portal = { g, tor, ring, x, z }; }

  /* ---------------- Ferne je Hafen: Erde (Wasser, Kaimauer, Lichter an der Küste), Mars (Staub) */
  { const g = new THREE.Group(); welt.add(g); H.thema.erde = g;
    const wasser = new THREE.Mesh(new THREE.PlaneGeometry(6000, 2400), new THREE.MeshPhongMaterial({ color: 0x1b3a5c, shininess: 120, specular: 0xffc27a, emissive: 0x0f1a2c })); wasser.rotation.x = -Math.PI / 2; wasser.position.set(0, -1.3, -1284); wasser.receiveShadow = true; g.add(wasser); H.wasser = wasser;
    const kai = new THREE.Mesh(boxG(600, 3, 1.4), m(F.stein)); kai.position.set(0, -1.0, -82.7); kai.receiveShadow = true; g.add(kai);
    for (let x = -80; x <= 80; x += 10) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.8, 10), m(F.tinte)); p.position.set(x, 0.4, -81.4); g.add(p); }
    const N = 140, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([-1400 + rnd() * 2800, 2 + rnd() * 18, -1080 - rnd() * 80], i * 3);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(p, 3)); const lp = new THREE.Points(lg, new THREE.PointsMaterial({ color: F.warm, size: 3, sizeAttenuation: false, fog: false })); lp.userData.modell = true; g.add(lp);
    /* Leuchtturm auf der Mole */
    const lt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 16, 14), m(F.weiss)); lt.position.set(-140, 8, -150); g.add(lt); const ltr = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2, 14), m(F.rot2)); ltr.position.set(-140, 12, -150); g.add(ltr);
    const lk = glow(F.warm, 16, glowTex, 1); lk.position.set(-140, 17, -150); g.add(lk); H.leuchtturm = lk;
    const mole = new THREE.Mesh(boxG(8, 3, 80), m(F.stein)); mole.position.set(-140, -0.5, -112); g.add(mole); }
  { const g = new THREE.Group(); welt.add(g); H.thema.mars = g;
    const N = 500, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([-120 + rnd() * 240, rnd() * 14, -100 + rnd() * 160], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uPR: { value: 1 } },
      vertexShader: 'uniform float uT, uPR; varying float vA; void main(){ vec3 q = position; q.x = mod(q.x + uT * 1.6 + 120.0, 240.0) - 120.0; q.y += sin(uT * 0.7 + position.x) * 0.6; vec4 mv = modelViewMatrix * vec4(q, 1.0); vA = 0.35; gl_PointSize = clamp(60.0 / -mv.z, 1.0, 4.0) * uPR; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(0.85, 0.7, 0.55, vA * (1.0 - r)); }' });
    const st = new THREE.Points(sg, sm); st.userData.modell = true; st.frustumCulled = false; g.add(st); H.marsStaub = st; }
  H.thema.mond = new THREE.Group(); welt.add(H.thema.mond);

  S.fertig(welt);
  return { welt, H };
}

/* Kiste mit Rahmen (leer: offen, voll: mit Ladung) */
export function kisteMesh(s, farbe, voll) { const g = new THREE.Group(); const k = new THREE.Mesh(rboxG(s, s, s, s * 0.06), m(farbe)); k.castShadow = k.receiveShadow = true; g.add(k);
  for (const y of [-1, 1]) for (const z of [-1, 1]) { const r = new THREE.Mesh(boxG(s * 1.02, s * 0.1, s * 0.1), m(F.tinte2)); r.position.set(0, y * s * 0.45, z * s * 0.46); g.add(r); }
  for (const x of [-1, 1]) { const r = new THREE.Mesh(boxG(s * 0.1, s * 0.92, s * 1.02), m(F.tinte2)); r.position.set(x * s * 0.46, 0, 0); g.add(r); }
  if (voll) { const b = new THREE.Mesh(boxG(s * 0.7, s * 0.08, s * 0.7), m(F.tinte2)); b.position.y = s * 0.5; g.add(b); }
  return g; }

/* ---------------- Drei Häfen: Himmel, Boden, Licht, Ferne, Dunst */
export const THEMEN = {
  mond: { oben: 0x000000, mitte: 0x05050a, unten: 0x0f0e17, sonne: [0.86, 0.13, -0.38], sf: 0xffffff, sg: 0.0, sonnenFarbe: 0xffffff, sonnenI: 3.1, hemi: [0x9cc3e6, 0x0f0e17, 0.16], nebel: null, schein: 330, scheinOp: 1, bg: 0x000000 },
  erde: { oben: 0x2e6fdc, mitte: 0xf6bd3b, unten: 0xff9f1c, sonne: [-0.8, 0.07, -0.55], sf: 0xff9f1c, sg: 1.0, sonnenFarbe: 0xffc27a, sonnenI: 2.0, hemi: [0x9cc3e6, 0x5a5650, 0.75], nebel: [0xe9b07a, 120, 1500], schein: 520, scheinOp: 0.9, bg: 0x2e6fdc },
  mars: { oben: 0xc79a73, mitte: 0xd9b48f, unten: 0xe6c7a4, sonne: [0.45, 0.55, -0.7], sf: 0xfff6c9, sg: 0.55, sonnenFarbe: 0xfff0dc, sonnenI: 1.8, hemi: [0xd9b48f, 0x8f4a2c, 0.7], nebel: [0xd9b48f, 90, 900], schein: 140, scheinOp: 0.9, bg: 0xd9b48f } };
export function setzeHafen(scene, H, h) { const T = THEMEN[h]; H.akt = h;
  const u = H.himmel.material.uniforms; u.uOben.value.setHex(T.oben); u.uMitte.value.setHex(T.mitte); u.uUnten.value.setHex(T.unten); u.uSF.value.setHex(T.sf); u.uSG.value = T.sg;
  const sd = new THREE.Vector3(...T.sonne).normalize(); u.uSonne.value.copy(sd); u.uH.value = h === 'mond' ? 0.02 : 0.2;
  const L = H.licht; L.sonne.color.setHex(T.sonnenFarbe); L.sonne.intensity = T.sonnenI; L.sonne.userData.dir = sd;
  L.himmelL.color.setHex(T.hemi[0]); L.himmelL.groundColor.setHex(T.hemi[1]); L.himmelL.intensity = T.hemi[2];
  H.sonnenSchein.position.copy(sd).multiplyScalar(2300); H.sonnenSchein.scale.setScalar(T.schein); H.sonnenSchein.material.opacity = T.scheinOp; H.sonnenSchein.material.color.setHex(h === 'erde' ? 0xffd9a8 : 0xffffff);
  H.sterne.visible = h === 'mond'; H.erdkugel.visible = h === 'mond'; H.erdkugel.material.uniforms.uSonne.value.copy(sd);
  for (const k in H.thema) H.thema[k].visible = k === h;
  scene.fog = T.nebel ? new THREE.Fog(T.nebel[0], T.nebel[1], T.nebel[2]) : null; scene.background = new THREE.Color(T.bg);
  H.lampen.forEach(l => { if (l.isSprite) l.material.opacity = h === 'mond' ? 0.9 : h === 'erde' ? 0.75 : 0.5; else l.material.opacity = h === 'mond' ? 1 : 0.6; });
  H.bodenSetzen(h); }
