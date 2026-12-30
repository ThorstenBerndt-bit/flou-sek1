/* Die Hütte am Bergsee: die Landschaft. Ein Wintertag von der Dämmerung bis in die Sternennacht.
   Nur Aussehen, keine Physik: Himmel nach Uhrzeit, Bergkette, verschneites Gelände, See mit unregelmäßigem Ufer, Fichten, Rauch und Seerauch.
   Körper mit Temperatur meldet die Landschaft über reg(objekt, () => Temperatur) fürs Wärmebild an. */
import * as THREE from 'three';
import { toon, rcyl, stab, rbox } from '../stadt/lab-core.js';

const cl = (x, a, b) => Math.max(a, Math.min(b, x)), gl = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const rausch = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = gl(x - i), v = gl(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y, n = 4) => { let a = 0.5, s = 0; for (let i = 0; i < n; i++) { s += a * rausch(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a /= 2; } return s; };
let sz = 7; const zufall = () => { sz = (sz * 16807) % 2147483647; return sz / 2147483647; };

/* ---------- Gelände: rund um die Hütte eben, der See als Mulde, dahinter steigt der Hang */
export const SEE = { x: -19.5, z: 7.5, a: 15.5, b: 9.5 };
const uferR = (x, z) => { const dx = (x - SEE.x) / SEE.a, dz = (z - SEE.z) / SEE.b, w = Math.atan2(dz, dx); return Math.hypot(dx, dz) / (1 + 0.07 * Math.sin(w * 3 + 1) + 0.05 * Math.sin(w * 5 + 2.2)); };
export function hoehe(x, z) { const r = Math.hypot(x - 1, z - 1), u = uferR(x, z); let h = 0; const w = gl((r - 10) / 14);
  h += (fbm(x * 0.09, z * 0.09) - 0.42) * 2.2 * w; h += 3.6 * gl((-z - 15) / 40) + 3.2 * gl((x - 20) / 30) + 2.4 * gl((-x - 38) / 25);
  const mulde = gl((1.34 - u) / 0.34); h = lerp(h, 0.0, mulde); h -= 1.1 * gl((1.04 - u) / 0.16); return h; }

export function landschaft(scene, { F, reg, W }) {
  const L = {};
  /* ---------- Himmel: Verlauf, Schein um die Sonne, Sterne */
  const hm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { oben: { value: new THREE.Color() }, unten: { value: new THREE.Color() }, glut: { value: new THREE.Color() }, sonne: { value: new THREE.Vector3(0, 1, 0) }, scheibe: { value: 0 }, sterne: { value: 0 }, wb: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 oben, unten, glut, sonne; uniform float scheibe, sterne, wb; varying vec3 p;
      float h3(vec3 q){ return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ vec3 d = normalize(p); float t = pow(clamp(d.y * 1.55 + 0.02, 0.0, 1.0), 0.62); vec3 c = mix(unten, oben, t);
        float s = max(dot(d, normalize(sonne)), 0.0); c += glut * (pow(s, 5.0) * 0.45 + pow(s, 40.0) * 0.5) * (1.0 - 0.5 * t); c = mix(c, vec3(1.0, 0.97, 0.86), smoothstep(0.9993, 0.9996, s) * scheibe);
        vec3 g = d * 95.0, z = floor(g); float r = h3(z); vec3 o = fract(g) - 0.5; float st = step(0.985, r) * smoothstep(0.24, 0.0, length(o)) * smoothstep(0.08, 0.35, d.y); c += vec3(0.9, 0.94, 1.0) * st * sterne * (0.5 + 0.5 * fract(r * 91.0));
        c = mix(c, vec3(0.011, 0.009, 0.04), wb); gl_FragColor = vec4(c, 1.0); }` });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), hm); himmel.userData.modell = true; himmel.frustumCulled = false; himmel.renderOrder = -10; scene.add(himmel);
  /* Mond: steht nachts über den Bergen */
  const mt = document.createElement('canvas'); mt.width = mt.height = 128; { const c = mt.getContext('2d'); const v = c.createRadialGradient(64, 64, 20, 64, 64, 62); v.addColorStop(0, 'rgba(235,240,255,1)'); v.addColorStop(0.36, 'rgba(235,240,255,1)'); v.addColorStop(0.42, 'rgba(200,214,255,.38)'); v.addColorStop(1, 'rgba(160,180,255,0)'); c.fillStyle = v; c.fillRect(0, 0, 128, 128); }
  const mtx = new THREE.CanvasTexture(mt); mtx.colorSpace = THREE.SRGBColorSpace; const mond = new THREE.Sprite(new THREE.SpriteMaterial({ map: mtx, transparent: true, depthWrite: false, fog: false })); mond.position.set(110, 118, -290); mond.scale.setScalar(46); mond.userData.modell = true; scene.add(mond);

  /* ---------- Gelände */
  { const n = 150, x0 = -105, x1 = 105, z0 = -70, z1 = 80, g = new THREE.PlaneGeometry(1, 1, n, n), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(0xffffff), b = new THREE.Color(0xdbe6fb), k = new THREE.Color(0xc3b6a6), sp = new THREE.Color(0xb9c8e6), q = new THREE.Color();
    const nah = u => Math.sign(u) * Math.pow(Math.abs(u), 1.7);   /* nahe der Hütte dichter */
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const e = j * (n + 1) + i, u = nah(i / n * 2 - 1), v = nah(j / n * 2 - 1), x = u < 0 ? -u * x0 : u * x1, z = v < 0 ? -v * z0 : v * z1, h = hoehe(x, z), f = uferR(x, z); p.setXYZ(e, x, h, z);
      q.copy(a).lerp(b, cl(fbm(x * 0.16, z * 0.16) * 1.5 - 0.3, 0, 1)); q.lerp(k, gl((1.09 - f) / 0.07) * 0.85);
      /* Trampelpfad von der offenen Seite der Hütte zum Steg */
      { const t = cl((x - 1.5) / -7.7, 0, 1), px = lerp(1.5, -6.2, t), pz = lerp(3.2, 5.0, t) + Math.sin(t * 6) * 0.35, d = Math.hypot(x - px, z - pz); q.lerp(sp, gl((0.75 - d) / 0.45) * 0.8); }
      c.set([q.r, q.g, q.b], e * 3); }
    g.setIndex(g.index); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.computeVertexNormals(); }
    /* Dreiecke zeigen nach oben: Umlaufsinn prüfen */
    if (g.attributes.normal.getY(0) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; m.userData.weich = true; scene.add(m); reg(m, () => W().schnee); }

  /* ---------- See: spiegelt den Himmel, kleine Wellen, Glitzern in der Sonne */
  const wm = new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 }, oben: hm.uniforms.oben, unten: hm.uniforms.unten, glut: hm.uniforms.glut, sonne: hm.uniforms.sonne, hell: { value: 1 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `uniform float t, hell; uniform vec3 oben, unten, glut, sonne; varying vec3 w;
      float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 q = w.xz * vec2(0.9, 2.2); float e = 0.05; float a = n2(q + t * 0.25) + 0.5 * n2(q * 2.3 - t * 0.35); float b = n2(q + vec2(e, 0.0) + t * 0.25) + 0.5 * n2((q + vec2(e, 0.0)) * 2.3 - t * 0.35), c = n2(q + vec2(0.0, e) + t * 0.25) + 0.5 * n2((q + vec2(0.0, e)) * 2.3 - t * 0.35);
        vec3 n = normalize(vec3((a - b) * 1.4, 1.0, (a - c) * 1.4)), v = normalize(cameraPosition - w), r = reflect(-v, n); float k = pow(1.0 - max(dot(v, n), 0.0), 3.0);
        vec3 tief = vec3(0.02, 0.10, 0.22) * hell, sp = mix(unten, oben, pow(clamp(r.y * 1.4, 0.0, 1.0), 0.6)); vec3 o = mix(tief, sp, 0.30 + 0.62 * k); o += glut * pow(max(dot(r, normalize(sonne)), 0.0), 90.0) * 1.6; gl_FragColor = vec4(o, 1.0); }` });
  const see = new THREE.Mesh(new THREE.CircleGeometry(1.12, 64), wm); see.rotation.x = -Math.PI / 2; see.scale.set(SEE.a, SEE.b, 1); see.position.set(SEE.x, -0.34, SEE.z); see.userData.modell = true; scene.add(see); reg(see, () => W().Ts);
  /* Steg mit Schnee */
  { const s = new THREE.Group(); s.position.set(-6.4, 0.12, 4.9); s.rotation.y = Math.PI - 0.12; for (let i = 0; i < 12; i++) { const b = rbox(0.36, 0.07, 1.25, i % 3 ? F.holzD : F.holz, 0.02); b.position.set(i * 0.4, 0, 0); s.add(b); } for (const x of [1.6, 3.2, 4.5]) for (const z of [-0.55, 0.55]) { const q = rcyl(0.07, 1.35, F.holzD); q.position.set(x, -0.95, z); s.add(q); const k = rcyl(0.09, 0.07, F.schnee); k.position.set(x, 0.4, z); s.add(k); } scene.add(s); reg(s, () => W().Ta); }

  /* ---------- Bergkette: gefaltete Grate, unten dunkler Fels, oben Schnee, geschlossen rundum (nach Süden niedrig) */
  { const na = 220, nr = 22, V = [], C = [], I = [], c = new THREE.Color(), schnee = new THREE.Color(0xfbfdff), fels = new THREE.Color(0x737b98), wald = new THREE.Color(0x4f6a72);
    const grat = (x, y) => { let s = 0, a = 0.55; for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(2 * rausch(x, y) - 1)); x = x * 2.1 + 31; y = y * 2.1 + 7; a *= 0.46; } return s; };
    const H = (w, r) => { const k = Math.cos(w * 7), x = Math.cos(w) * r, z = Math.sin(w) * r, hinten = gl((-Math.sin(w) + 0.55) / 0.9), e = gl((r - 62) / 95) * (1 - 0.35 * gl((r - 190) / 40)); return -3 + e * (10 + 62 * hinten * Math.pow(grat(x * 0.0125 + 3.3, z * 0.0125 + 1.7), 2.2) + 10 * hinten * k * 0.3) + (r < 80 ? 0 : 0); };
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const jx = j && j < nr ? (hash(i % na, j) - 0.5) : 0, w = (i % na + jx * 0.8) / na * Math.PI * 2, r = 58 + j * 7.6 + (j && j < nr ? (hash(j, i % na) - 0.5) * 5 : 0), h = H(w, r); V.push(Math.cos(w) * r, h, Math.sin(w) * r); }
    for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + nr + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g = g.toNonIndexed(); const p = g.attributes.position; g.computeVertexNormals(); const nn = g.attributes.normal; if (nn.getY(0) < 0) { for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); } g.computeVertexNormals(); }
    for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, x = p.getX(i), z = p.getZ(i), ny = g.attributes.normal.getY(i), f = fbm(x * 0.07, z * 0.07); c.copy(wald).lerp(schnee, cl((y - 7 + f * 14) / 9, 0, 1)); c.lerp(fels, cl((0.66 - ny) * 4.5, 0, 0.85) * cl((y - 8) / 12, 0, 1)); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); m.userData.modell = true; scene.add(m); reg(m, () => W().Ta - 6); }

  /* ---------- Fichten: ein Baum mit Schneelast, viele Instanzen */
  { const teile = (gs) => { const P = [], N = [], C = []; for (const [g0, col] of gs) { const g = g0.toNonIndexed(), c = new THREE.Color(col); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o; };
    const kegel = (r, h, y, seg = 9, dreh = 0) => { const g = new THREE.ConeGeometry(r, h, seg); g.rotateY(dreh); g.translate(0, y, 0); return g; };
    const gs = [[new THREE.CylinderGeometry(0.1, 0.15, 0.9, 7).translate(0, 0.45, 0), F.holzD]];
    [[1.12, 1.35, 1.25], [0.93, 1.2, 1.95], [0.72, 1.1, 2.6], [0.5, 1.0, 3.2], [0.3, 0.85, 3.75]].forEach(([r, h, y], i) => { gs.push([kegel(r, h, y, 9, i), i % 2 ? 0x3d7a5a : 0x2f6a4f]); gs.push([kegel(r * 0.74, h * 0.62, y + h * 0.235, 9, i), 0xf4f8ff]); });
    const geo = teile(gs), stellen = [[-9, -6, 1.15], [-11.5, -1.5, 0.9], [-8.2, 0.9, 0.62], [8.6, -7, 1.05], [12.5, -3, 0.85], [-14, -10, 1.35], [15.5, 5.5, 0.95], [-4, -11.5, 1.2], [5.5, -12.5, 1.0], [18, -9, 1.25], [20, 13.5, 0.9], [13.5, 11, 0.6]];
    for (let v = 0; v < 900 && stellen.length < 190; v++) { const x = -75 + zufall() * 150, z = -52 + zufall() * 100, r = Math.hypot(x - 1, z - 1), hinten = z < -12 ? 1 : 0.28; if (r < 17 || uferR(x, z) < 1.2 || zufall() > hinten * (0.35 + fbm(x * 0.06, z * 0.06))) continue; if (z > 9 && Math.abs(x) < 26 + (z - 9)) continue; if (stellen.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.1)) continue; stellen.push([x, z, 0.75 + zufall() * 0.85]); }
    const nah = stellen.slice(0, 12), weit = stellen.slice(12), mat = toon({ vertexColors: true }), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (const [liste, sch] of [[nah, true], [weit, false]]) { const im = new THREE.InstancedMesh(geo, mat, liste.length); liste.forEach(([x, z, s], i) => { Q.setFromAxisAngle(Y, i * 2.4); im.setMatrixAt(i, M4.compose(P.set(x, hoehe(x, z) - 0.05, z), Q, S.set(s, s * (0.95 + (i % 5) * 0.06), s))); }); im.castShadow = sch; im.frustumCulled = false; scene.add(im); reg(im, () => W().Ta); } }

  /* ---------- weiche Schwaden: Seerauch über dem Wasser, Rauch aus dem Schornstein */
  const wc = document.createElement('canvas'); wc.width = wc.height = 128; { const c = wc.getContext('2d'); const v = c.createRadialGradient(64, 64, 2, 64, 64, 62); v.addColorStop(0, 'rgba(255,255,255,.9)'); v.addColorStop(0.5, 'rgba(255,255,255,.35)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = v; c.fillRect(0, 0, 128, 128); }
  const wt = new THREE.CanvasTexture(wc); const schwade = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: wt, transparent: true, depthWrite: false, opacity: 0 })); s.userData.modell = true; scene.add(s); return s; };
  const nebel = Array.from({ length: 26 }, () => { const w = zufall() * 6.28, r = Math.sqrt(zufall()) * 0.9; return { s: schwade(), x: SEE.x + Math.cos(w) * r * SEE.a, z: SEE.z + Math.sin(w) * r * SEE.b, p: zufall(), g: 3 + zufall() * 3.5 }; });
  const rauch = Array.from({ length: 14 }, (_, i) => ({ s: schwade(), p: i / 14 }));

  /* ---------- Tageslauf: Stützstellen für Himmel und Licht (Uhrzeit, oben, Horizont, Schein, Umgebungslicht, Stärke) */
  const TAG = [[0, 0x0a1130, 0x27366a, 0x000000, 0x8fa4e6, 0.72], [5.6, 0x111a42, 0x3a4680, 0x201028, 0x97a8e6, 0.85], [6.7, 0x32488c, 0xe79a96, 0xff7a3c, 0xb9bdf0, 1.3], [7.4, 0x4a6bb4, 0xffc09a, 0xff9a4a, 0xcfd2f6, 1.4], [8.6, 0x5c92dc, 0xffe3c4, 0xffb060, 0xe6ebfb, 1.35], [10.5, 0x4f94e4, 0xd3e6fb, 0xffe0a8, 0xe4edff, 1.3],
    [14, 0x4f94e4, 0xdbe9fb, 0xffe0a8, 0xe4edff, 1.3], [15.6, 0x5a86cc, 0xffdca8, 0xffa850, 0xf0e4ee, 1.35], [16.6, 0x40559e, 0xf59a7c, 0xff6a3a, 0xc4b8ec, 1.25], [17.8, 0x1c2860, 0x73609c, 0x501830, 0x9aa6e4, 0.95], [19, 0x0d1538, 0x2b3a70, 0x000000, 0x8fa4e6, 0.72], [24, 0x0a1130, 0x27366a, 0x000000, 0x8fa4e6, 0.72]].map(z => [z[0], ...z.slice(1, 5).map(h => new THREE.Color(h)), z[5]]);
  const u = hm.uniforms; L.umgebung = new THREE.Color(); L.staerke = 1; L.horizont = u.unten.value;
  L.tag = (h, sonne, el, wb) => { let i = 0; while (i < TAG.length - 2 && TAG[i + 1][0] <= h) i++; const a = TAG[i], b = TAG[i + 1], k = gl((h - a[0]) / (b[0] - a[0])); u.oben.value.copy(a[1]).lerp(b[1], k); u.unten.value.copy(a[2]).lerp(b[2], k); u.glut.value.copy(a[3]).lerp(b[3], k); L.umgebung.copy(a[4]).lerp(b[4], k); L.staerke = lerp(a[5], b[5], k);
    u.sonne.value.copy(sonne); u.scheibe.value = el > 0.02 ? 1 : 0; u.wb.value = wb ? 1 : 0; const n = Math.max(gl((h - 17.6) / 1.4), 1 - gl((h - 5.2) / 1.3)); L.nacht = n; u.sterne.value = n; mond.material.opacity = n; mond.visible = n > 0.02 && !wb; wm.uniforms.hell.value = 1 - 0.7 * n; };
  let zeit = 0; L.bild = (dt, seerauch, feuer, kamin, wb) => { zeit += dt; wm.uniforms.t.value = zeit; const fa = L.umgebung;
    nebel.forEach((q, i) => { q.p = (q.p + dt * 0.035) % 1; q.s.visible = seerauch > 0.05 && !wb; if (!q.s.visible) return; q.s.position.set(q.x + Math.sin(q.p * 6 + i) * 1.1 + q.p * 1.5, 0.15 + q.p * 1.9, q.z); q.s.scale.set(q.g * 1.5, q.g * 0.6, 1); q.s.material.opacity = 0.42 * seerauch * Math.sin(q.p * Math.PI); q.s.material.color.copy(L.horizont).lerp(fa, 0.6); });
    rauch.forEach((q, i) => { q.p = (q.p + dt * 0.11) % 1; q.s.visible = feuer > 0.02 && !wb; if (!q.s.visible) return; q.s.position.set(kamin[0] + q.p * q.p * 2.6, kamin[1] + q.p * 5.2, kamin[2] + Math.sin(i + q.p * 4) * 0.25 * q.p); q.s.scale.setScalar(0.5 + q.p * 2.5); q.s.material.opacity = 0.62 * feuer * (1 - q.p) * Math.min(1, q.p * 9); q.s.material.color.copy(fa).lerp(L.horizont, 0.35); }); };
  return L;
}
/* Laterne mit warmem Schein */
export function laterne(farbe = 0xffc46a) { const g = new THREE.Group(); const k = rcyl(0.075, 0.03, 0x3f3c38); g.add(k); const d = rcyl(0.08, 0.05, 0x3f3c38); d.position.y = 0.2; g.add(d); const m = new THREE.MeshBasicMaterial({ color: farbe }); const gl_ = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.17, 12), m); gl_.position.y = 0.115; g.add(gl_); g.add(stab([-0.07, 0.24, 0], [0, 0.32, 0], 0.012, 0x3f3c38), stab([0.07, 0.24, 0], [0, 0.32, 0], 0.012, 0x3f3c38));
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), v = x.createRadialGradient(48, 48, 2, 48, 48, 47); v.addColorStop(0, 'rgba(255,205,120,.85)'); v.addColorStop(0.35, 'rgba(255,180,90,.28)'); v.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = v; x.fillRect(0, 0, 96, 96); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.y = 0.12; s.scale.setScalar(1.5); s.userData.modell = true; g.add(s); g.userData.schein = s; g.userData.glas = m; return g; }
