/* Nachtzug-Bahnhof: Werkzeuge zum Bauen (Verschmelzen je Material, Lampenscheine, Texturen, Tannen, Masten, Lok und Wagen).
   Wird von szene.js (Welt) und geraete.js (Versuchsaufbauten, eigene Bühnen) benutzt. 1 Einheit = 1 m. */
import * as THREE from 'three';
import { toon, canvasTex } from '../stadt/lab-core.js';
export { canvasTex, toon };

export function mergeGeometries(gs) {
  const teile = gs.map(g => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); return n; });
  const out = new THREE.BufferGeometry(), farbig = teile.some(g => g.attributes.color);
  for (const [k, d] of [['position', 3], ['normal', 3], ['uv', 2], ...(farbig ? [['color', 3]] : [])]) {
    const len = teile.reduce((s, g) => s + g.attributes.position.count * d, 0), arr = new Float32Array(len); let o = 0;
    for (const g of teile) { const a = g.attributes[k], c = g.attributes.position.count; if (a) for (let i = 0; i < c; i++) for (let j = 0; j < d; j++) arr[o + i * d + j] = a.array[i * a.itemSize + j]; else if (k === 'color') arr.fill(1, o, o + c * d); o += c * d; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, d)); }
  out.computeBoundingSphere(); return out;
}
/* Sammler: Teile je Material, zuletzt je Material eine Zeichnung */
export function sammler() { const L = new Map(); return { add(geo, mat, mx) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mx) g.applyMatrix4(mx); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      if (!L.has(mat)) L.set(mat, []); L.get(mat).push(g); return this; },
    fertig(parent, o = {}) { const out = []; for (const [mat, gs] of L) { const me = new THREE.Mesh(mergeGeometries(gs), mat); if (o.schatten && !mat.isMeshBasicMaterial) { me.castShadow = true; me.receiveShadow = true; } parent.add(me); out.push(me); } L.clear(); return out; } }; }
export const M4 = (x, y, z, ry = 0, rx = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...s));
export const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14), KUGEL = new THREE.SphereGeometry(1, 16, 12), KEGEL = new THREE.ConeGeometry(1, 1, 8);
/* Zylinder längs z (Räder, Achsen, Wellen) */
export const CYLZ = new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2);
export const kasten = (S, mat, x0, x1, y0, y1, z0, z1) => S.add(BOX, mat, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, [x1 - x0, y1 - y0, z1 - z0]));
/* Stab von a nach b mit Querschnitt w × w */
export const stabMx = (a, b, w) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(w, L, w)); };
export const stab = (S, mat, a, b, w) => S.add(BOX, mat, stabMx(a, b, w));
/* durchhängendes Seil */
export const seil = (S, mat, a, b, w, hang = 0, n = 8) => { let p = a; for (let i = 1; i <= n; i++) { const k = i / n, q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - hang * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]; stab(S, mat, p, q, w); p = q; } };
export const FONT = 'Figtree,"Avenir Next","Segoe UI",system-ui,sans-serif';
export const txt = (g, s, x, y, px, farbe = '#3f3c38', w = 800, al = 'center') => { g.fillStyle = farbe; g.font = w + ' ' + px + 'px ' + FONT; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };

/* Palette: Labore (Kupfer, Tinte, Pole), Energieformen nach CLAUDE.md, Szenenfarben der Winternacht */
export const F = { tinte: 0x3f3c38, grau: 0x77716a, weiss: 0xf8f4ef, metall: 0xcfd3d9, metall2: 0x9aa3b4, kupfer: 0xc98a4b, lila: 0x7558cc, feld: 0xb39cff, warm: 0xffd457, licht: 0xffe2a8,
  nord: 0xde5a3c, sued: 0x46a35f, elektron: 0x4a97f2, eElek: 0xff9f1c, eBew: 0x2f8a4a, eHoehe: 0x2e6fdc, eTherm: 0xd63e3e,
  schnee: 0xe6edff, schneeS: 0x9fb2e0, stein: 0x8c8794, holz: 0x7a4e33, holz2: 0x5b3826, holzH: 0xa87348, blau: 0x1f3266, blau2: 0x2b4a8f, eisen: 0x4a4f5e, schiene: 0xb9c2d6, schwelle: 0x5a4a44, dach: 0x3a3f55, beton: 0xa7a9b8 };
let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; export const saat = s => { seed = s; };
const matC = {}; export const m = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return matC[k] || (matC[k] = toon({ color: c, ...o })); };
const leC = {}; export const leucht = c => leC[c] || (leC[c] = new THREE.MeshBasicMaterial({ color: c, fog: false }));
export const cl01 = k => Math.max(0, Math.min(1, k)), glatt = k => { k = cl01(k); return k * k * (3 - 2 * k); };
const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.16, 'rgba(255,255,255,0.5)'); r.addColorStop(0.5, 'rgba(255,255,255,0.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
export const schein = (s, farbe = 0xffffff, o = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: farbe, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.scale.setScalar(s); return sp; };
export function lichtpunkte(P, farben, groesse = 2.2, opacity = 1) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  const c = new Float32Array(P.length * 3); P.forEach((_, i) => { const f = new THREE.Color(farben[i % farben.length]); c.set([f.r, f.g, f.b], i * 3); }); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: groesse, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, opacity, fog: false })); p.frustumCulled = false; return p; }
/* Lichtflecken auf dem Schnee: liegende Scheiben mit weichem Rand, alle in einer Zeichnung */
export function lichtflecken(L, farbe = 0xffb45e, opacity = 0.5) { const gs = L.map(([x, y, z, rx, rz]) => new THREE.PlaneGeometry(rx * 2, rz * 2).rotateX(-Math.PI / 2).translate(x, y, z)); const me = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ map: fleckTex, color: farbe, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); me.renderOrder = 2; return me; }
const fleckTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.62)'); r.addColorStop(0.7, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
/* Lichtkegel unter einer Lampe */
const kegelTex = canvasTex(8, 128, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,0.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
export function lichtkegel(L, farbe = 0xffcf8a, opacity = 0.22) { const gs = L.map(([x, y, z, h, r]) => new THREE.CylinderGeometry(0.12, r, h, 20, 1, true).translate(x, y - h / 2, z)); const me = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ map: kegelTex, color: farbe, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); me.renderOrder = 3; return me; }

/* ---------- Himmel: tiefblaue Winternacht, Sterne, ein Hauch Helligkeit hinter dem Grat */
export function himmel(scene, o = {}) { const U = { uT: { value: 0 }, uAz: { value: new THREE.Vector3(...(o.hell || [-0.25, 0, -1])).normalize() } };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform float uT; uniform vec3 uAz; varying vec3 vD;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){ vec3 d = normalize(vD); float e = max(d.y, 0.0);
        vec3 c = mix(vec3(0.060, 0.115, 0.31), vec3(0.016, 0.036, 0.135), smoothstep(0.0, 0.30, e)); c = mix(c, vec3(0.005, 0.012, 0.058), smoothstep(0.25, 0.85, e));
        float az = max(dot(normalize(d.xz), normalize(uAz.xz)), 0.0);
        c += vec3(0.20, 0.28, 0.36) * exp(-e * 7.0) * pow(az, 5.0) * 0.8; c += vec3(0.34, 0.19, 0.12) * exp(-e * 13.0) * pow(az, 10.0) * 0.55;
        vec2 uv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * 120.0; vec2 id = floor(uv); float s = h21(id); vec2 of = vec2(h21(id + 3.1), h21(id + 7.7)) * 0.5 - 0.25;
        float g = 0.10 + 0.16 * h21(id + 1.3); float stern = step(0.955, s) * smoothstep(g, 0.0, length(fract(uv) - 0.5 + of)) * smoothstep(0.03, 0.2, e) * (0.75 + 0.25 * sin(uT * (0.6 + s) + s * 90.0));
        c += vec3(0.93, 0.96, 1.0) * stern * (0.35 + 0.9 * h21(id + 5.5));
        gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>
      }`.replace('gl_FragColor = vec4(c, 1.0); #include', 'gl_FragColor = vec4(c, 1.0);\n#include') });
  const s = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 24), mat); s.renderOrder = -10; s.frustumCulled = false; scene.add(s); return { mesh: s, U }; }
export const mondTex = canvasTex(256, 256, (g) => { const r = g.createRadialGradient(118, 118, 20, 128, 128, 120); r.addColorStop(0, '#ffffff'); r.addColorStop(0.8, '#eef0fb'); r.addColorStop(1, '#cfd7ee'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill();
  g.fillStyle = 'rgba(150,165,205,0.38)'; for (const [x, y, q] of [[90, 90, 30], [150, 80, 20], [165, 140, 34], [100, 160, 24], [70, 130, 14], [135, 190, 16]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } });
export function mond(parent, pos, s) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mondTex, transparent: true, depthWrite: false, fog: false })); sp.scale.setScalar(s); sp.position.set(...pos); const h = schein(s * 7, 0x9db8ff, 0.55); h.position.set(...pos); h.renderOrder = -9; sp.renderOrder = -8; parent.add(h, sp); return sp; }

/* ---------- Gebirge: Grat aus gefalteten Flächen, Licht vom Mond eingerechnet (keine Lampen nötig) */
const wuerfel = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const rausch = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = glatt(x - xi), v = glatt(y - yi); const a = wuerfel(xi, yi), b = wuerfel(xi + 1, yi), c = wuerfel(xi, yi + 1), d = wuerfel(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const grat = (x, y) => { let s = 0, a = 0.55, f = 1; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(2 * rausch(x * f, y * f) - 1)); a *= 0.48; f *= 2.05; } return s; };
export const MONDLICHT = new THREE.Vector3(-0.62, 0.62, 0.48).normalize();
/* o: x0, x1, z (Grat), tiefe, h (Höhe), nx, nz, form(x) 0 … 1, dunst [Farbe, Anteil], seed, fuss */
export function gebirge(o) { const { x0, x1, z, tiefe, h, nx = 150, nz = 16, form = () => 1, seed: sd = 0, skal = 0.012 } = o, P = [], dunst = new THREE.Color(o.dunst[0]), dA = o.dunst[1];
  const H = (i, j) => { const x = x0 + (x1 - x0) * i / nx, k = j / nz, q = Math.sin(Math.PI * Math.min(1, k * 0.62 + 0.0)) , v = z + tiefe * (0.5 - k); const gr = grat(x * skal + sd, v * skal * 1.2 + sd * 2); const wig = (rausch(i * 0.9 + sd, j * 1.7) - 0.5) * (x1 - x0) / nx * 0.7;
    return [x + wig, (o.fuss || 0) + h * form(x) * Math.pow(q, 1.15) * (0.28 + 0.92 * gr), v]; };
  const G = []; for (let j = 0; j <= nz; j++) { G.push([]); for (let i = 0; i <= nx; i++) G[j].push(H(i, j)); }
  const C = [], A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), hell = new THREE.Color(0xc9d7fb), mittel = new THREE.Color(0x5d78bd), dunkel = new THREE.Color(0x22326b), fels = new THREE.Color(0x27325e), c = new THREE.Color();
  const tri = (a, b, d) => { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); N.crossVectors(A, B).normalize(); if (N.y < 0) N.negate(); const l = Math.max(0, N.dot(MONDLICHT)), hoch = ((a[1] + b[1] + d[1]) / 3 - (o.fuss || 0)) / h;
    c.copy(dunkel).lerp(mittel, glatt(l / 0.62)).lerp(hell, glatt((l - 0.5) / 0.42)); if (N.y < 0.52 && rausch(a[0] * 0.07, a[1] * 0.09) > 0.38) c.lerp(fels, 0.72); c.lerp(dunst, cl01(dA + (0.5 - hoch) * 0.55 * (o.nebel ?? 1)));
    for (const p of [a, b, d]) { P.push(...p); C.push(c.r, c.g, c.b); } };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = G[j][i], b = G[j][i + 1], d = G[j + 1][i], e = G[j + 1][i + 1]; if ((i + j) % 2) { tri(a, b, d); tri(b, e, d); } else { tri(a, b, e); tri(a, e, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); me.frustumCulled = false; return me; }

/* ---------- Tannen mit Schnee: ein Baum als Form, viele Instanzen */
function tannenForm() { const gs = [], farbe = (g, c, c2) => { const n = g.toNonIndexed(), k = n.attributes.position, a = new Float32Array(k.count * 3), A = new THREE.Color(c), B = new THREE.Color(c2 ?? c), q = new THREE.Color(); n.computeBoundingBox(); const y0 = n.boundingBox.min.y, y1 = n.boundingBox.max.y; for (let i = 0; i < k.count; i++) { q.copy(A).lerp(B, (k.getY(i) - y0) / (y1 - y0)); a.set([q.r, q.g, q.b], i * 3); } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; };
  gs.push(farbe(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 6).translate(0, 0.1, 0), 0x4a352c));
  const St = [[0.30, 0.16, 0.40], [0.245, 0.36, 0.36], [0.18, 0.56, 0.32], [0.11, 0.76, 0.25]];
  for (const [r, y, h] of St) { gs.push(farbe(new THREE.ConeGeometry(r, h, 9).translate(0, y + h / 2, 0), 0x1d3a44, 0x2f5a5c)); gs.push(farbe(new THREE.ConeGeometry(r * 0.70, h * 0.70, 9).rotateY(0.3).translate(0.012, y + h * 0.665, 0.015), 0xc9d8fb, 0xf3f7ff)); }
  return mergeGeometries(gs); }
let TF = null; export const tannenMat = new THREE.MeshLambertMaterial({ vertexColors: true });
export function tannen(P, mat = tannenMat) { TF = TF || tannenForm(); const im = new THREE.InstancedMesh(TF, mat, P.length), o = new THREE.Object3D(); P.forEach(([x, y, z, h], i) => { o.position.set(x, y - 0.1, z); o.scale.set(h * (0.85 + rnd() * 0.3), h, h * (0.85 + rnd() * 0.3)); o.rotation.set((rnd() - 0.5) * 0.05, rnd() * 6, (rnd() - 0.5) * 0.05); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.computeBoundingSphere(); return im; }

/* ---------- Texturen */
const wrap = (t, x = 1, y = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
export const texStein = (c = ['#8f8a99', '#7b7686', '#a29dab', '#86808f'], fuge = '#5a5668') => canvasTex(512, 512, (g, w, h) => { g.fillStyle = fuge; g.fillRect(0, 0, w, h); saat(5); let y = 0; while (y < h) { const rh = 44 + Math.floor(rnd() * 26); let x = -rnd() * 60; while (x < w) { const rw = 56 + rnd() * 74; g.fillStyle = c[Math.floor(rnd() * c.length)]; g.beginPath(); g.roundRect(x + 3, y + 3, rw - 6, rh - 6, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 8, y + 6, rw - 20, 5); x += rw; } y += rh; } });
export const texHolz = (c = '#8a5a3a', d = '#6d4329', n = 10) => canvasTex(512, 512, (g, w, h) => { saat(9); for (let i = 0; i < n; i++) { const bh = h / n; g.fillStyle = c; g.fillRect(0, i * bh, w, bh); g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,220,180' : '30,10,0') + ',' + (0.04 + rnd() * 0.1) + ')'; g.fillRect(0, i * bh, w, bh); g.fillStyle = d; g.fillRect(0, i * bh, w, 5); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(40,18,8,0.16)'; g.fillRect(rnd() * w, i * bh + rnd() * bh, 60 + rnd() * 160, 2); } } });
export { wrap };

/* ---------- Gleis: Schienen und Schwellen längs einer Kurve P(s) = { x, z, th } */
export function gleis(S, ort, s0, s1, o = {}) { const d = 1.2, y = o.y ?? 0; for (let s = s0; s < s1; s += d) { const a = ort(s), b = ort(Math.min(s1, s + d)); const nx = Math.sin(a.th), nz = Math.cos(a.th), mx = Math.sin(b.th), mz = Math.cos(b.th);
    for (const q of [-0.75, 0.75]) { if (o.ohneVorn && q > 0 && s + d > o.ohneVorn[0] && s < o.ohneVorn[1]) continue; stab(S, m(F.schiene), [a.x + nx * q, y + 0.27, a.z + nz * q], [b.x + mx * q, y + 0.27, b.z + mz * q], 0.12); } }
  for (let s = s0; s < s1; s += 0.75) { const a = ort(s); S.add(BOX, m(F.schwelle), M4(a.x, y + 0.13, a.z, a.th, 0, 0, [0.28, 0.16, 2.5])); } }

/* ---------- Fahrleitung: Mast mit Ausleger, Fahrdraht und Tragseil */
export const DRAHT = 5.6;
export function mastFL(S, x, z, th, seite = 1, y = 0, seile = true) { const nx = Math.sin(th) * seite, nz = Math.cos(th) * seite, X = q => [x + nx * q, 0, z + nz * q], p = (q, h) => { const a = X(q); return [a[0], y + h, a[2]]; }; const s = m(F.metall2);
  stab(S, s, p(-2.9, 0), p(-2.9, 7.6), 0.24); stab(S, s, p(-2.9, 7.1), p(0.1, DRAHT + 1.25), 0.09); stab(S, s, p(-2.9, DRAHT + 0.25), p(0.05, DRAHT + 1.25), 0.09); stab(S, s, p(-1.3, DRAHT + 0.75), p(0, DRAHT + 0.06), 0.06);
  S.add(CYL, m(0x8a4b34), M4(...p(-2.6, 6.95), 0, 0, 0, [0.12, 0.3, 0.12])); S.add(CYL, m(0x8a4b34), M4(...p(-2.6, DRAHT + 0.36), 0, 0, 0, [0.12, 0.3, 0.12])); S.add(BOX, m(F.schnee), M4(...p(-2.9, 7.65), 0, 0, 0, [0.3, 0.12, 0.3])); }
export function drahtFeld(S, a, b, y = 0) { const mt = m(F.kupfer), A = [a.x, y + DRAHT, a.z], B = [b.x, y + DRAHT, b.z]; stab(S, mt, A, B, 0.05); const n = 8; const T = k => [A[0] + (B[0] - A[0]) * k, y + DRAHT + 1.2 - 0.75 * 4 * k * (1 - k), A[2] + (B[2] - A[2]) * k]; for (let i = 0; i < n; i++) { stab(S, mt, T(i / n), T((i + 1) / n), 0.045); if (i) { const t = T(i / n); stab(S, mt, t, [t[0], y + DRAHT, t[2]], 0.03); } } }
/* Stromabnehmer auf der Lok (Mitte bei 0, oben am Fahrdraht) */
export function stromabnehmer(S, x, yDach, yDraht = DRAHT) { const s = m(F.tinte), h = yDraht - yDach; for (const q of [-0.5, 0.5]) { stab(S, s, [x - 0.8, yDach, q], [x + 0.75, yDach + h * 0.45, q * 0.5], 0.08); stab(S, s, [x + 0.75, yDach + h * 0.45, q * 0.5], [x - 0.35, yDach + h - 0.08, q * 0.7], 0.06); } stab(S, m(F.metall), [x - 0.35, yDach + h - 0.06, -0.9], [x - 0.35, yDach + h - 0.06, 0.9], 0.1); stab(S, s, [x + 0.75, yDach + h * 0.45, -0.3], [x + 0.75, yDach + h * 0.45, 0.3], 0.07); }

/* ---------- Räder: Drehgestell (gibt die drehbaren Räder zurück) */
export const radForm = (() => { const S = sammler(); S.add(CYLZ, m(F.metall2), M4(0, 0, 0, 0, 0, 0, [1, 1, 0.14])); S.add(CYLZ, m(F.eisen), M4(0, 0, 0.03, 0, 0, 0, [0.82, 0.82, 0.14])); for (let i = 0; i < 5; i++) S.add(BOX, m(F.metall2), M4(Math.cos(i * 1.2566) * 0.42, Math.sin(i * 1.2566) * 0.42, 0.09, 0, 0, i * 1.2566, [0.7, 0.13, 0.06])); S.add(CYLZ, m(F.metall), M4(0, 0, 0.1, 0, 0, 0, [0.2, 0.2, 0.12])); return S; })();
export function rad(r) { const g = new THREE.Group(); const S = sammler(); const mm = [[CYLZ, F.metall2, M4(0, 0, 0, 0, 0, 0, [r, r, 0.14])], [CYLZ, F.eisen, M4(0, 0, 0.03, 0, 0, 0, [r * 0.82, r * 0.82, 0.14])], [CYLZ, F.metall, M4(0, 0, 0.09, 0, 0, 0, [r * 0.22, r * 0.22, 0.1])]];
  for (const [a, b, c] of mm) S.add(a, m(b), c); for (let i = 0; i < 5; i++) { const w = i * 1.2566; S.add(BOX, m(F.metall2), M4(Math.cos(w) * r * 0.5, Math.sin(w) * r * 0.5, 0.1, 0, 0, w, [r * 0.62, r * 0.13, 0.04])); } S.fertig(g); return g; }

/* ---------- Schlafwagen und Lok des Nachtzugs (Länge längs x, Mitte bei 0, Schienenoberkante y = 0,33) */
export const YS = 0.33;
const texWagen = nr => canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#1d2f66'; g.fillRect(0, 0, w, h); g.fillStyle = '#263c7d'; g.fillRect(0, 0, w, 34); g.fillStyle = '#e8dcc0'; g.fillRect(0, 196, w, 7); g.fillStyle = '#17264f'; g.fillRect(0, 203, w, 53);
  g.fillStyle = '#e8dcc0'; for (const [x, y, s] of [[960, 150, 5], [975, 120, 3], [945, 175, 3], [64, 150, 4], [48, 172, 3]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } });
const FENSTER = [[1, 2, 1, 0, 1, 3, 1, 2], [2, 1, 3, 1, 1, 0, 1, 1], [1, 1, 2, 1, 0, 1, 3, 1], [3, 1, 1, 2, 1, 1, 0, 1]];
const texLicht = nr => canvasTex(1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h); FENSTER[nr % 4].forEach((a, i) => { const x = 100 + i * 106, y = 62, W = 82, H = 88; g.fillStyle = '#0d1636'; g.beginPath(); g.roundRect(x - 5, y - 5, W + 10, H + 10, 14); g.fill();
    if (a === 0) { g.fillStyle = '#1b2750'; g.beginPath(); g.roundRect(x, y, W, H, 10); g.fill(); return; } g.save(); g.beginPath(); g.roundRect(x, y, W, H, 10); g.clip(); const v = g.createLinearGradient(0, y, 0, y + H); v.addColorStop(0, '#fff0b8'); v.addColorStop(1, '#ffbe55'); g.fillStyle = v; g.fillRect(x, y, W, H);
    g.fillStyle = 'rgba(150,80,30,0.45)'; g.fillRect(x, y + H - 20, W, 20); g.fillStyle = 'rgba(255,250,230,0.9)'; g.fillRect(x + W - 26, y + 12, 9, 9);
    if (a === 2) { g.fillStyle = '#b5523c'; g.fillRect(x, y, 22, H); g.fillRect(x + W - 22, y, 22, H); } if (a === 3) { g.fillStyle = '#e09a45'; g.fillRect(x, y, W, H * 0.62); g.fillStyle = 'rgba(120,60,20,0.25)'; for (let k = 0; k < 6; k++) g.fillRect(x, y + k * 9, W, 2); } g.restore(); });
  for (const x of [28, 954]) { g.fillStyle = '#0d1636'; g.fillRect(x - 5, 58, 52, 150); g.fillStyle = '#ffcf70'; g.fillRect(x + 6, 74, 28, 60); } });
const profil = (w, y0, y1, r) => { const s = new THREE.Shape(); s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, y1 - r); s.quadraticCurveTo(w * 0.94, y1 - r * 0.12, w * 0.45, y1); s.lineTo(-w * 0.45, y1); s.quadraticCurveTo(-w * 0.94, y1 - r * 0.12, -w, y1 - r); s.closePath(); return s; };
export function wagen(nr, L = 13) { const g = new THREE.Group(), S = sammler(), w = 1.42, y0 = 1.0, y1 = 4.15;
  S.add(new THREE.ExtrudeGeometry(profil(w, y0, y1, 0.75), { depth: L, bevelEnabled: false, curveSegments: 6 }).rotateY(Math.PI / 2).translate(-L / 2, 0, 0), m(0x20336e));
  S.add(new THREE.ExtrudeGeometry(profil(w * 0.86, y1 - 0.22, y1 + 0.13, 0.2), { depth: L - 0.3, bevelEnabled: false, curveSegments: 4 }).rotateY(Math.PI / 2).translate(-L / 2 + 0.15, 0, 0), m(F.schnee));
  kasten(S, m(F.eisen), -L / 2 + 0.3, L / 2 - 0.3, 0.78, 1.02, -1.2, 1.2); kasten(S, m(F.tinte), -1.8, 1.8, 0.5, 0.8, -1.15, 1.15);
  for (const x of [-L / 2 + 2.3, L / 2 - 2.3]) { kasten(S, m(F.eisen), x - 1.45, x + 1.45, 0.62, 0.86, 1.0, 1.16); for (const q of [-0.95, 0.95]) for (const z of [-0.75, 0.86]) S.add(CYLZ, m(F.metall2), M4(x + q, YS + 0.42, z, 0, 0, 0, [0.42, 0.42, 0.13])); }
  for (const e of [-1, 1]) kasten(S, m(F.tinte), e * L / 2 - 0.22, e * L / 2 + 0.22, 1.1, 3.7, -0.75, 0.75);
  const pl = z => new THREE.PlaneGeometry(L - 0.1, 2.35).rotateY(z < 0 ? Math.PI : 0).translate(0, 2.2, z);
  const tm = toon({ map: texWagen(nr) }), lm = new THREE.MeshBasicMaterial({ map: texLicht(nr), transparent: true, fog: false }); S.add(pl(w + 0.01), tm); S.add(pl(-w - 0.01), tm); S.fertig(g, { schatten: true });
  const li = new THREE.Mesh(mergeGeometries([pl(w + 0.025), pl(-w - 0.025)]), lm); g.add(li); g.userData = { L, licht: li }; return g; }
/* Lok: Seitenansicht als Umriss, 12 m lang, Führerstand an beiden Enden; vorn zeigt nach −x */
const lokUmriss = (L, y0, y1) => { const s = new THREE.Shape(), h = L / 2; s.moveTo(-h + 0.35, y0); s.lineTo(h - 0.35, y0); s.lineTo(h, y0 + 0.45); s.lineTo(h - 0.05, y0 + 1.35); s.lineTo(h - 0.95, y1 - 0.25); s.lineTo(h - 1.35, y1); s.lineTo(-h + 1.35, y1); s.lineTo(-h + 0.95, y1 - 0.25); s.lineTo(-h + 0.05, y0 + 1.35); s.lineTo(-h, y0 + 0.45); s.closePath(); return s; };
export { lokUmriss };
export const texLok = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#1d2f66'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8dcc0'; g.fillRect(0, 196, w, 7); g.fillStyle = '#17264f'; g.fillRect(0, 203, w, 53); g.fillStyle = '#152350'; for (let i = 0; i < 5; i++) { g.beginPath(); g.roundRect(250 + i * 110, 40, 86, 46, 6); g.fill(); g.fillStyle = '#31498f'; for (let k = 0; k < 5; k++) g.fillRect(256 + i * 110, 47 + k * 8, 74, 3); g.fillStyle = '#152350'; }
  g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(512, 146, 26, 0, 7); g.fill(); g.fillStyle = '#1d2f66'; g.beginPath(); g.arc(524, 138, 24, 0, 7); g.fill(); for (const [x, y, s] of [[430, 140, 4], [458, 164, 3], [590, 136, 4], [620, 160, 3], [566, 168, 2.5]]) { g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } });
export function lok(L = 12) { const g = new THREE.Group(), S = sammler(), w = 1.42, y0 = 0.95, y1 = 4.05; const h = L / 2;
  S.add(new THREE.ExtrudeGeometry(lokUmriss(L, y0, y1), { depth: 2 * w - 0.24, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -w + 0.12), m(0x20336e));
  kasten(S, m(F.schnee), -h + 1.7, h - 1.7, y1 + 0.06, y1 + 0.2, -1.05, 1.05); kasten(S, m(F.metall2), -1.3, 1.6, y1 + 0.18, y1 + 0.42, -0.6, 0.6); kasten(S, m(F.schnee), -1.25, 1.55, y1 + 0.42, y1 + 0.5, -0.55, 0.55);
  kasten(S, m(F.eisen), -h + 0.5, h - 0.5, 0.72, 0.98, -1.2, 1.2); kasten(S, m(F.tinte), -1.4, 1.4, 0.45, 0.85, -1.2, 1.2);
  for (const x of [-h + 2.6, h - 2.6]) { kasten(S, m(F.eisen), x - 1.7, x + 1.7, 0.66, 0.9, 1.0, 1.16); for (const q of [-1.1, 1.1]) for (const z of [-0.75, 0.86]) { S.add(CYLZ, m(F.metall2), M4(x + q, YS + 0.5, z, 0, 0, 0, [0.5, 0.5, 0.13])); S.add(CYLZ, m(F.eisen), M4(x + q, YS + 0.5, z + 0.04, 0, 0, 0, [0.38, 0.38, 0.13])); } }
  for (const e of [-1, 1]) { for (const z of [-0.85, 0.85]) S.add(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 14).rotateZ(Math.PI / 2), m(F.eisen), M4(e * (h + 0.12), 1.12, z)); kasten(S, m(F.eisen), e * h - 0.25, e * h + 0.12, 0.42, 0.95, -1.25, 1.25);
    /* Stirnfenster in der Schräge, Seitenfenster des Führerstands */
    const nei = Math.atan2(0.9, 1.5), gl = new THREE.PlaneGeometry(2.1, 1.22).rotateX(-nei).rotateY(e * Math.PI / 2).translate(e * (h - 0.36), y0 + 2.12, 0); S.add(gl, m(0x16224a, { emissive: 0x4a3a20 }));
    for (const z of [-w - 0.03, w + 0.03]) S.add(new THREE.PlaneGeometry(0.95, 0.85).rotateY(z < 0 ? Math.PI : 0), m(0x16224a, { emissive: 0x6a5024 }), M4(e * (h - 1.75), y0 + 2.05, z)); }
  const pl = z => new THREE.PlaneGeometry(L - 4.6, 2.35).rotateY(z < 0 ? Math.PI : 0).translate(0, 2.15, z), tm = toon({ map: texLok }); S.add(pl(w + 0.03), tm); S.add(pl(-w - 0.03), tm);
  stromabnehmer(S, 2.7, y1 + 0.1); S.fertig(g, { schatten: true });
  const P = [[-h - 0.02, 1.62, 0.95], [-h - 0.02, 1.62, -0.95], [-h + 1.05, y1 - 0.02, 0]]; const L_ = sammler(); P.forEach(p => L_.add(KUGEL, leucht(0xfff4d0), M4(...p, 0, 0, 0, [0.09, 0.15, 0.15]))); L_.fertig(g);
  const sch = P.map(([x, y, z]) => { const s = schein(2.6, 0xfff0c8, 0.9); s.position.set(x - 0.25, y, z); g.add(s); return s; });
  /* Lichtbündel der Scheinwerfer nach vorn (−x) */
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 4.2, 26, 24, 1, true).rotateZ(-Math.PI / 2).translate(-h - 13.2, 1.7, 0), new THREE.MeshBasicMaterial({ map: kegelTex, color: 0xffeec0, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); bd.renderOrder = 3; g.add(bd);
  g.userData = { L, scheine: sch, buendel: bd }; return g; }

/* ---------- Freileitungsmast (Gitterform vereinfacht) mit drei Leitern je Seite; gibt die Aufhängepunkte zurück */
export function gittermast(S, x, y, z, h, th = 0, mt = m(F.metall2)) { const c = Math.cos(th), s = Math.sin(th), p = (q, hh, d = 0) => [x + c * q + s * d, y + hh, z - s * q + c * d], b = h * 0.09, w = Math.max(0.08, h * 0.011);
  for (const a of [-1, 1]) for (const d of [-1, 1]) stab(S, mt, p(a * b, 0, d * b), p(a * b * 0.22, h, d * b * 0.22), w); const n = 6; for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, B = k => b * (1 - 0.78 * k); for (const d of [-1, 1]) { stab(S, mt, p(-B(k0), h * k0, d * B(k0)), p(B(k1), h * k1, d * B(k1)), w * 0.6); stab(S, mt, p(B(k0), h * k0, d * B(k0)), p(-B(k1), h * k1, d * B(k1)), w * 0.6); } }
  const A = []; for (const [hh, q] of [[0.72, 0.24], [0.88, 0.17]]) { stab(S, mt, p(-h * q, h * hh), p(h * q, h * hh), w * 1.1); stab(S, mt, p(-h * q, h * hh), p(0, h * hh + h * 0.05), w * 0.7); stab(S, mt, p(h * q, h * hh), p(0, h * hh + h * 0.05), w * 0.7); for (const e of [-1, 1]) { const a = p(e * h * q, h * hh - h * 0.055); stab(S, m(0x8a4b34), p(e * h * q, h * hh), a, w * 1.8); A.push(a); } } return A; }
