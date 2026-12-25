/* Leuchtturm in der Gewitternacht: das Meer.
   Gerstner-Wellen im Vertex-Shader (vier Wellenzüge, Hauptrichtung auf die Insel zu), feines Gekräusel als Normalenkarte im Fragment-Shader,
   Schaumkronen auf steilen Kämmen, Schaumring um die Insel, Glanz von Mond, Laterne, Leuchtfeuer und Blitz (Fresnel).
   Dieselbe Wellenfunktion in JS (hoehe), damit das Boot am Steg mitschaukelt. Gischt an drei Felsen als wenige weiche Partikel.
   1 Einheit = 1 m. Insel um den Ursprung, Turm bei (0, 0). */
import * as THREE from 'three';

/* ---------- Wellenzüge: Richtung (Winkel in Grad, 0 = +x), Wellenlänge L in m, Amplitude A in m (halbe Höhe), Phase */
export const WELLEN = [
  { w: 68, L: 46, A: 1.0, ph: 0.0 },
  { w: 50, L: 27, A: 0.6, ph: 1.7 },
  { w: 205, L: 15, A: 0.34, ph: 4.1 },   /* Kreuzsee: läuft schräg gegen die Hauptrichtung */
  { w: 35, L: 8.5, A: 0.14, ph: 2.6 }];
const G = 9.81;
WELLEN.forEach(v => { const r = v.w * Math.PI / 180; v.dx = Math.cos(r); v.dz = Math.sin(r); v.k = 2 * Math.PI / v.L; v.c = Math.sqrt(G / v.k); v.Q = Math.min(0.24 / (v.k * v.A), 1); });

/* Insel: Uferlinie als Radius je Winkel (auch im Shader für den Schaumring) */
export const inselR = th => 17 + 3.2 * Math.sin(3 * th + 1.0) + 2.0 * Math.sin(5 * th + 2.3) + 1.1 * Math.sin(8 * th + 0.4);
const INSEL_GLSL = 'float inselR(float th){ return 17.0 + 3.2*sin(3.0*th+1.0) + 2.0*sin(5.0*th+2.3) + 1.1*sin(8.0*th+0.4); }';

/* Kurze Wellen laufen in der Ferne aus (sonst flimmert das Gitter) */
const fade = (r, L) => 1 - Math.min(1, Math.max(0, (r - L * 14) / (L * 26)));
function versatz(x, z, t, see) { let dx = 0, dz = 0, y = 0; const r = Math.hypot(x, z);
  for (const v of WELLEN) { const a = v.A * see * fade(r, v.L), f = v.k * (v.dx * x + v.dz * z - v.c * t) + v.ph, Qa = Math.min(v.Q * a, 0.24 / v.k);
    dx += Qa * v.dx * Math.cos(f); dz += Qa * v.dz * Math.cos(f); y += a * Math.sin(f); }
  return [dx, y, dz]; }
/* Höhe der Wasseroberfläche an (x, z) zur Zeit t: den Ausgangspunkt suchen, der durch die Wellen nach (x, z) wandert */
export function hoehe(x, z, t, see = 1) { let px = x, pz = z; for (let i = 0; i < 4; i++) { const d = versatz(px, pz, t, see); px = x - d[0]; pz = z - d[2]; } return versatz(px, pz, t, see)[1]; }

/* Tileable Rauschen als Normalenkarte (Gekräusel) */
function normalKarte(N = 256) { const h = new Float32Array(N * N); const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (const [g, amp] of [[8, 1], [16, 0.5], [32, 0.25], [64, 0.12]]) { const lat = Array.from({ length: g * g }, rnd); const c = N / g;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const gx = x / c, gy = y / c, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const s = t => t * t * (3 - 2 * t), L = (i, j) => lat[((j % g + g) % g) * g + ((i % g + g) % g)];
      const v = L(x0, y0) * (1 - s(fx)) * (1 - s(fy)) + L(x0 + 1, y0) * s(fx) * (1 - s(fy)) + L(x0, y0 + 1) * (1 - s(fx)) * s(fy) + L(x0 + 1, y0 + 1) * s(fx) * s(fy); h[y * N + x] += v * amp; } }
  const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const H = (i, j) => h[((j + N) % N) * N + ((i + N) % N)];
    const nx = (H(x - 1, y) - H(x + 1, y)) * 2.2, nz = (H(x, y - 1) - H(x, y + 1)) * 2.2, i = (y * N + x) * 4; d[i] = 128 + 127 * Math.max(-1, Math.min(1, nx)); d[i + 1] = 128 + 127 * Math.max(-1, Math.min(1, nz)); d[i + 2] = Math.min(255, h[y * N + x] / 1.9 * 255); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

/* Polargitter: dicht an der Insel, nach außen wachsender Abstand */
function gitter(fein) { const ra = [0]; const dr = fein ? 1.0 : 1.3; let r = 0; while (r < 170) { r += dr; ra.push(r); } while (r < 7000) { r *= fein ? 1.04 : 1.06; ra.push(r); }
  const NA = fein ? 320 : 220; const pos = new Float32Array(ra.length * NA * 3); let k = 0;
  for (const rr of ra) for (let j = 0; j < NA; j++) { const a = j / NA * Math.PI * 2; pos[k++] = Math.cos(a) * rr; pos[k++] = 0; pos[k++] = Math.sin(a) * rr; }
  const idx = []; for (let i = 0; i < ra.length - 1; i++) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA, c = (i + 1) * NA + j, d = (i + 1) * NA + (j + 1) % NA; idx.push(a, b, c, b, d, c); }   /* Umlaufsinn so, dass die Oberseite zur Kamera zeigt (sonst fällt das Meer der Rückseitenprüfung zum Opfer) */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8000); return g; }

const W_GLSL = WELLEN.map((v, i) => `W(${v.dx.toFixed(5)}, ${v.dz.toFixed(5)}, ${v.k.toFixed(5)}, ${v.c.toFixed(5)}, ${v.A.toFixed(4)}, ${v.Q.toFixed(5)}, ${v.ph.toFixed(4)}, ${v.L.toFixed(3)});`).join('\n');

/* opts: { fein, mondDir (Vector3), laterne (Vector3) } */
export function baueMeer(scene, opts = {}) {
  const U = { uT: { value: 0 }, uSee: { value: 1 }, uNm: { value: normalKarte() }, uMond: { value: (opts.mondDir || new THREE.Vector3(0.5, 0.3, -0.8)).clone().normalize() },
    uLat: { value: opts.laterne || new THREE.Vector3(0, 40, 0) }, uLampe: { value: 1 }, uBeam: { value: 0 }, uBlitz: { value: 0 }, uBlitzDir: { value: new THREE.Vector3(-0.5, 0.6, -0.6).normalize() },
    uHorizont: { value: new THREE.Color(0x0c111c) }, uZenit: { value: new THREE.Color(0x020306) }, uTief: { value: new THREE.Color(0x02090f) }, uSchaum: { value: new THREE.Color(0xc4d2de) },
    uFuss: { value: new THREE.Vector3(0, 0, -3000) }, uFussI: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `
    uniform float uT, uSee; varying vec3 vW; varying vec3 vN; varying float vKamm; varying float vH;
    void main(){ vec3 p = position; float r = length(p.xz); vec3 P = p; vec3 N = vec3(0.0, 1.0, 0.0); float J = 0.0, hsum = 0.0, h = 0.0;
      #define W(dx, dz, k, c, A, Q, ph, L) { float a = A * uSee * (1.0 - clamp((r - L*14.0)/(L*26.0), 0.0, 1.0)); float f = k*(dx*p.x + dz*p.z - c*uT) + ph; float Qa = min(Q*a, 0.24/k); float cf = cos(f), sf = sin(f); P.x += Qa*dx*cf; P.z += Qa*dz*cf; P.y += a*sf; N.x -= dx*k*a*cf; N.z -= dz*k*a*cf; N.y -= Qa*k*sf; J += Qa*k*sf; h += a*sf; hsum += a; }
      ${W_GLSL}
      vW = (modelMatrix * vec4(P, 1.0)).xyz; vN = normalize(N); vKamm = J; vH = h / max(hsum, 0.001);
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `
    uniform float uT, uSee, uLampe, uBeam, uBlitz, uFussI; uniform sampler2D uNm; uniform vec3 uMond, uLat, uBlitzDir, uHorizont, uZenit, uTief, uSchaum, uFuss;
    varying vec3 vW; varying vec3 vN; varying float vKamm; varying float vH;
    ${INSEL_GLSL}
    vec3 himmel(vec3 R){ float y = max(R.y, 0.0); vec3 c = mix(uHorizont, uZenit, pow(y, 0.45)); float m = max(dot(R, uMond), 0.0); c += vec3(0.32, 0.38, 0.5) * pow(m, 30.0) * 0.4; return c; }
    void main(){ vec3 Vd = cameraPosition - vW; float dist = length(Vd); vec3 V = Vd / dist;
      float nah = 1.0 - smoothstep(150.0, 900.0, dist);
      vec2 u1 = vW.xz / 7.0 + uT * vec2(0.021, 0.034), u2 = vW.xz / 19.0 - uT * vec2(0.012, -0.017), u3 = vW.xz / 110.0 + uT * vec2(0.004, 0.006);
      vec4 t1 = texture2D(uNm, u1), t2 = texture2D(uNm, u2), t3 = texture2D(uNm, u3);
      vec2 dn = (t1.xy - 0.5) + (t2.xy - 0.5) * 0.8;
      /* kurzer Wellenzug nur als Normale (läuft nicht aus) und eine grobe Lage für die Ferne, damit dort keine glatten Bahnen entstehen */
      float fk = 6.2832 / 5.5; vec2 fd = vec2(-0.77, 0.64); float ff = fk * dot(fd, vW.xz) - sqrt(9.81 * fk) * uT; dn += fd * cos(ff) * 0.22;
      vec3 n = normalize(vN + vec3(dn.x, 0.0, dn.y) * (0.4 * nah + 0.1) + vec3(t3.x - 0.5, 0.0, t3.y - 0.5) * 0.35 * (1.0 - nah * 0.6));
      if (dot(n, V) < 0.02) n = normalize(n + V * (0.02 - dot(n, V)));
      vec3 R = reflect(-V, n); R.y = abs(R.y);
      float fres = 0.025 + 0.975 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
      vec3 col = uTief * (0.75 + 0.5 * vH) + vec3(0.0, 0.012, 0.016) * max(vH, 0.0);
      col += himmel(R) * fres * 0.45;
      /* Relief: dem Mond zugewandte Flanken etwas heller, damit die Wellen auch fern zu sehen sind */
      col += vec3(0.015, 0.024, 0.04) * pow(max(dot(n, normalize(uMond * vec3(1.0, 0.6, 1.0))), 0.0), 2.0) * (0.5 + 0.5 * nah);
      /* Mondglanz: scharfer Spiegel und breiter Glitzerpfad */
      float m = max(dot(R, uMond), 0.0); col += vec3(0.75, 0.82, 0.95) * (pow(m, mix(450.0, 900.0, nah)) * mix(1.5, 2.2, nah) + pow(m, mix(110.0, 220.0, nah)) * 0.1 + pow(m, 12.0) * 0.02) * (0.3 + 0.7 * fres);
      /* Laterne: warmer Spiegel */
      vec3 Ld = normalize(uLat - vW); float l = max(dot(R, Ld), 0.0); col += vec3(1.0, 0.78, 0.4) * uLampe * (pow(l, 400.0) * 0.12 + pow(l, 60.0) * 0.04);
      /* Leuchtfeuer: das Bündel streift über das Wasser (zwei gegenüberliegende Kegel) */
      vec2 rel = vW.xz - uLat.xz; float rd = length(rel); vec2 bd = vec2(cos(uBeam), sin(uBeam));
      float cw = dot(rel / max(rd, 0.001), bd); float quer = sqrt(max(0.0, 1.0 - cw * cw));
      float strahl = exp(-pow(quer * rd / (5.0 + rd * 0.11), 2.0)) * smoothstep(20.0, 70.0, rd) * exp(-rd / 700.0);
      col += vec3(1.0, 0.86, 0.55) * strahl * uLampe * (0.1 + 0.45 * fres + 0.08 * max(n.y - 0.9, 0.0) * 10.0);
      /* Blitz: der Himmel im Wasser hellt auf */
      float b = max(dot(R, uBlitzDir), 0.0); col += uBlitz * (vec3(0.55, 0.6, 0.8) * fres * 0.75 + vec3(0.8, 0.85, 1.0) * pow(b, 40.0) * 0.8 + vec3(0.03, 0.04, 0.06));
      /* Fußpunkt eines Kanalblitzes: kurzer heller Fleck auf dem Wasser */
      vec2 fu = vW.xz - uFuss.xz; col += vec3(0.75, 0.8, 1.0) * uFussI * exp(-dot(fu, fu) / (140.0 * 140.0)) * (0.5 + fres);
      /* Schaum: steile Kämme und Brandung um die Insel */
      float tex = t1.z * 0.6 + t2.z * 0.6;
      float fern = 1.0 - smoothstep(900.0, 2600.0, dist);
      float kamm = smoothstep(mix(0.66, 0.46, nah), mix(0.86, 0.78, nah), vKamm + tex * 0.2 + t3.z * 0.15 * (1.0 - nah)) * smoothstep(0.15, 0.65, vH) * mix(0.4, 1.0, nah) * fern;
      /* Brandung: gezackter Schaumring um die Insel (8 bis 12 m), pulsiert mit den Wellen */
      float th = atan(vW.z, vW.x); float d = length(vW.xz) - inselR(th);
      float puls = 0.5 + 0.5 * sin(uT * 1.25 - length(vW.xz) * 0.35 + th * 2.0);
      float breite = 6.0 + 4.0 * puls + 3.0 * vH + (t2.z - 0.5) * 6.0;
      float ring = (1.0 - smoothstep(0.0, breite, d)) * smoothstep(-2.0, 0.3, d);
      ring *= smoothstep(0.3, 0.62, tex * 0.8 + 0.3 * vH + 0.25 * puls + (1.0 - smoothstep(0.0, 3.0, d)) * 0.7);
      float sch = clamp(max(kamm, ring), 0.0, 1.0);
      col = mix(col, uSchaum * (0.72 + 0.28 * fres) * (0.85 + 0.3 * tex) + uBlitz * 0.5 + vec3(0.3, 0.24, 0.12) * uLampe * strahl * 2.0, sch * 0.9);
      /* Ferne: in den Dunst */
      float nebel = 1.0 - exp(-dist / 4200.0);
      col = mix(col, uHorizont * 0.85 + uBlitz * vec3(0.25, 0.28, 0.38), nebel);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }` });
  const meer = new THREE.Mesh(gitter(opts.fein !== false), mat); meer.frustumCulled = false; meer.renderOrder = -1; scene.add(meer);

  /* ---------- Gischt: an drei Felsen steigen in Abständen weiche Partikel auf */
  const gtex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(230,240,250,0.35)'); r.addColorStop(1, 'rgba(230,240,250,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const NG = 3 * 26; const gmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTex: { value: gtex }, uHell: { value: 0.7 } },
    vertexShader: 'attribute float aA; varying float vA; varying vec2 vUv; void main(){ vUv = uv; vA = aA; vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[0].xyz); mv.xy += position.xy * s; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uTex; uniform float uHell; varying float vA; varying vec2 vUv; void main(){ vec4 t = texture2D(uTex, vUv); gl_FragColor = vec4(vec3(0.75, 0.82, 0.9) * (0.5 + uHell), t.a * vA); }' });
  const gis = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), gmat, NG); gis.count = 0; gis.frustumCulled = false; gis.renderOrder = 5; const aA = new Float32Array(NG); gis.geometry.setAttribute('aA', new THREE.InstancedBufferAttribute(aA, 1)); scene.add(gis);
  const STELLEN = [1.45, 2.75, 5.95].map(th => { const r = inselR(th) + 0.5; return { x: Math.cos(th) * r, z: Math.sin(th) * r, th, t: -1, zuletzt: 0 }; });
  const P = Array.from({ length: NG }, (_, i) => ({ s: Math.floor(i / 26), t: 9, vx: 0, vy: 0, vz: 0, x: 0, y: 0, z: 0 }));
  const _o = new THREE.Object3D();
  let zeit = 0;
  return { meer, U, hoehe, STELLEN,
    update(t, dt, o = {}) { zeit = t; U.uT.value = t; U.uSee.value = o.see ?? 1; U.uBeam.value = o.beam ?? 0; U.uLampe.value = o.lampe ?? 1; U.uBlitz.value = o.blitz ?? 0; if (o.blitzDir) U.uBlitzDir.value.copy(o.blitzDir);
      gmat.uniforms.uHell.value = 0.7 + (o.blitz ?? 0) * 0.8; U.uFussI.value = o.fussI ?? 0; if (o.fuss) U.uFuss.value.copy(o.fuss);
      /* Gischt auslösen, wenn am Fels ein hoher Kamm ankommt (höchstens alle 2,5 s je Stelle) */
      if (!o.ruhig) for (const [k, s] of STELLEN.entries()) { const h = hoehe(s.x, s.z, t, o.see ?? 1); if (h > 0.55 * (o.see ?? 1) && t - s.zuletzt > 2.5) { s.zuletzt = t;
          const nx = Math.cos(s.th), nz = Math.sin(s.th); P.filter(p => p.s === k).forEach(p => { p.t = 0; p.x = s.x + (Math.random() - 0.5) * 3; p.z = s.z + (Math.random() - 0.5) * 3; p.y = h;
            const v = 3 + Math.random() * 4.5 * (o.see ?? 1); p.vx = nx * (0.6 + Math.random()) + (Math.random() - 0.5); p.vz = nz * (0.6 + Math.random()) + (Math.random() - 0.5); p.vy = v; p.d = 1.2 + Math.random() * 1.0; }); } }
      let n = 0; for (const p of P) { if (p.t > p.d) continue; p.t += dt; p.vy -= 9.81 * dt * 0.8; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = p.t / p.d;
        _o.position.set(p.x, p.y, p.z); _o.scale.setScalar(1.5 + k * 4.5); _o.updateMatrix(); gis.setMatrixAt(n, _o.matrix); aA[n] = Math.max(0, (1 - k) * 0.7); n++; }
      gis.count = n; gis.instanceMatrix.needsUpdate = true; gis.geometry.attributes.aA.needsUpdate = true; } };
}
