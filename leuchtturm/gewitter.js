/* Leuchtturm in der Gewitternacht: Himmel, Mond, die große Gewitterwolke, Regenvorhang, Blitze und Ladungen.
   Die Wolke ist statisch: ein großes, beim Start auf Canvas gemaltes Bild (Impostor) aus Hunderten Ballen: Turm, Hals, Amboss, dunkle Basiswalze.
   Kanäle: Deckung, Dicke, Silberrand. Es dreht sich jedes Bild um die Hochachse zur Kamera. Ihr Inneres lebt nur durch Licht: Blitze hellen sie
   von innen auf (uBlitzR, uGlobal). Darunter Regenschleier und, nur am Blitzableiter, eine nahe Wolkenbasis. Kein Raymarching.
   Blitze: prozedurale Kanäle (Hauptkanal mit Seitenästen) als Bänder mit Leuchtsaum. Fotosensibilität: höchstens drei Hellblitze je Sekunde,
   große Flächen nie vollweiß; „sanft“ dämpft stark und lässt das Flackern weg. */
import * as THREE from 'three';

export const MOND_DIR = new THREE.Vector3(0.06, 0.2, -0.98).normalize();
/* Wolke: Mitte des Turms, Höhen (m). Die Basis zieht als flache Schicht bis hinter die Insel (dort startet der Einschlag). */
export const WOLKE = { x: -980, z: -2160, basis: 210, oben: 730, amboss: 830 };
export const SCHELF = new THREE.Vector3(-150, 230, -150);   /* nahe Wolkenbasis über der Insel: hier startet der Einschlag (in der Totalen über dem Bildrand) */

let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- Texturen */
function fbmFeld(N, oktaven, s0) { const f = new Float32Array(N * N); let s = s0;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let o = 0; o < oktaven; o++) { const g = 4 << o, lat = Array.from({ length: (g + 1) * (g + 1) }, r), c = N / g, amp = Math.pow(0.55, o);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const gx = x / c, gy = y / c, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sm = t => t * t * (3 - 2 * t);
      const L = (i, j) => lat[(j % g) * (g + 1) + (i % g)];   /* kachelbar */ f[y * N + x] += amp * (L(x0, y0) * (1 - sm(fx)) * (1 - sm(fy)) + L(x0 + 1, y0) * sm(fx) * (1 - sm(fy)) + L(x0, y0 + 1) * (1 - sm(fx)) * sm(fy) + L(x0 + 1, y0 + 1) * sm(fx) * sm(fy)); } }
  return f; }
function deckTex() { const N = 256, f = fbmFeld(N, 6, 5), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = cl((f[i] / 1.9 - 0.42) * 2.6, 0, 1); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v * 255; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function regenTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.clearRect(0, 0, 128, 256);
  for (let i = 0; i < 160; i++) { const x = rnd() * 128, y = rnd() * 256, l = 20 + rnd() * 60; g.strokeStyle = 'rgba(200,210,230,' + (0.12 + rnd() * 0.3) + ')'; g.lineWidth = 0.6 + rnd() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.08, y + l); g.stroke(); g.beginPath(); g.moveTo(x, y - 256); g.lineTo(x - l * 0.08, y - 256 + l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function zeichenTex(plus) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = plus ? '#de5a3c' : '#4a97f2'; g.globalAlpha = 0.9; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#ffffff';
  g.fillRect(28, 56, 72, 16); if (plus) g.fillRect(56, 28, 16, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function mondTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const h = g.createRadialGradient(128, 128, 10, 128, 128, 128); h.addColorStop(0, 'rgba(220,230,255,0.55)'); h.addColorStop(0.18, 'rgba(190,205,240,0.22)'); h.addColorStop(0.5, 'rgba(150,170,220,0.06)'); h.addColorStop(1, 'rgba(150,170,220,0)'); g.fillStyle = h; g.fillRect(0, 0, 256, 256);
  /* Scheibe mit weichen, unregelmäßigen Maria (Wertrauschen, eine Oktave, etwa 15 % Kontrast), ohne Kraterpunkte */
  const R = 22, img = g.getImageData(0, 0, 256, 256), d = img.data, gr = [], N = 6; for (let i = 0; i < (N + 1) * (N + 1); i++) { const z = Math.sin(i * 12.9898 + 78.233) * 43758.5453; gr.push(z - Math.floor(z)); }
  const rausch = (x, y) => { const fx = x * N, fy = y * N, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, s = t => t * t * (3 - 2 * t), q = (a, b) => gr[Math.min(N, b) * (N + 1) + Math.min(N, a)];
    return (q(ix, iy) * (1 - s(u)) + q(ix + 1, iy) * s(u)) * (1 - s(v)) + (q(ix, iy + 1) * (1 - s(u)) + q(ix + 1, iy + 1) * s(u)) * s(v); };
  for (let y = 100; y < 156; y++) for (let x = 100; x < 156; x++) { const dx = x + 0.5 - 128, dy = y + 0.5 - 128, r = Math.hypot(dx, dy); if (r > R + 1) continue;
    const a = Math.min(1, R + 0.5 - r), m = rausch((dx / R + 1) / 2, (dy / R + 1) / 2), h = 1 - 0.15 * Math.max(0, m - 0.35) / 0.65 - 0.05 * (r / R) ** 2, o = (y * 256 + x) * 4;
    const c = [238 * h, 241 * h, 246 * h]; for (let k = 0; k < 3; k++) d[o + k] = d[o + k] * (1 - a) + c[k] * a; d[o + 3] = Math.max(d[o + 3], 255 * a); }
  g.putImageData(img, 0, 0);
  /* dünnes Wolkenband schneidet den Mond */
  g.globalCompositeOperation = 'destination-out'; const wb = g.createLinearGradient(0, 128, 0, 146); wb.addColorStop(0, 'rgba(0,0,0,0)'); wb.addColorStop(0.5, 'rgba(0,0,0,0.6)'); wb.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = wb; g.save(); g.translate(128, 137); g.rotate(-0.12); g.fillRect(-128, -9, 256, 18); g.restore(); g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ---------- Himmel: dunkel, enger Mondhof, hohe Wolkendecke mit Lücke um den Mond. Hinter dem Kopf der Gewitterwolke ist die hohe Decke
   vom Mond beschienen (Gegenlicht), damit Amboss und Turm sich als dunkle Silhouette abheben. Blitz hellt auf, nie weiß. */
function baueHimmel(scene, kamera) { const k = new THREE.Vector3(...kamera);
  const hinter = new THREE.Vector3(WOLKE.x + 250, WOLKE.amboss + 150, WOLKE.z).sub(k).normalize();
  const U = { uMond: { value: MOND_DIR }, uDeck: { value: deckTex() }, uBlitz: { value: 0 }, uBlitzDir: { value: new THREE.Vector3(-0.5, 0.3, -0.8).normalize() }, uHinter: { value: hinter },
    uHor: { value: new THREE.Color(0x0c111c) }, uZen: { value: new THREE.Color(0x020306) } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uMond, uBlitzDir, uHor, uZen, uHinter; uniform sampler2D uDeck; uniform float uBlitz; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0);
        vec3 c = mix(uHor, uZen, pow(y, 0.4)); float m = max(dot(d, uMond), 0.0);
        c += vec3(0.22, 0.27, 0.38) * pow(m, 40.0) * 0.25 + vec3(0.5, 0.56, 0.7) * pow(m, 400.0) * 0.5;
        /* hohe Wolkendecke */
        vec2 uv = d.xz / (y + 0.09) * 0.22 + vec2(0.31, 0.17); float dk = texture2D(uDeck, uv).r; float dk2 = texture2D(uDeck, uv * 2.3 + 0.4).r; float luecke = smoothstep(0.9, 0.985, m);
        float dicht = dk * (1.0 - luecke) * smoothstep(0.02, 0.14, y);
        /* Gegenlicht: vom Mond beschienene Decke hinter dem Wolkenkopf, nach unten und zu den Seiten auslaufend */
        float hl = exp(-(1.0 - dot(d, uHinter)) * 9.0) * smoothstep(0.08, 0.3, y) + exp(-(1.0 - m) * 14.0) * 0.35 * smoothstep(0.05, 0.25, y);
        vec3 deck = mix(vec3(0.012, 0.015, 0.024), vec3(0.17, 0.2, 0.27), clamp(hl * (0.45 + 0.75 * dk2) + pow(m, 18.0) * 0.5, 0.0, 1.2));
        c = mix(c, deck, clamp(dicht * 1.25 + hl * 0.5, 0.0, 1.0) * smoothstep(0.0, 0.1, y));
        /* heller Streifen über dem Horizont (klare Luft in der Ferne): davor stehen Regen und Basis als Silhouette */
        c += vec3(0.032, 0.038, 0.05) * exp(-y * 28.0) * (0.6 + 0.4 * dk2);
        /* Blitz: Himmel hellt auf, nie weiß */
        float b = max(dot(d, uBlitzDir), 0.0); c += uBlitz * (vec3(0.1, 0.11, 0.17) + vec3(0.25, 0.25, 0.36) * pow(b, 4.0)) * (1.0 - dicht * 0.3);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s);
  /* Sterne nur in der Lücke um den Mond */
  const n = 220, p = []; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.42; const t1 = new THREE.Vector3().crossVectors(MOND_DIR, new THREE.Vector3(0, 1, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(t1, MOND_DIR);
    const d = MOND_DIR.clone().addScaledVector(t1, Math.cos(a) * r).addScaledVector(t2, Math.sin(a) * r).normalize(); if (d.y < 0.06 || d.angleTo(MOND_DIR) < 0.08) continue; p.push(...d.multiplyScalar(8500).toArray()); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const st = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xc8d2e6, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false })); st.renderOrder = -9; st.frustumCulled = false; scene.add(st);
  const mond = new THREE.Sprite(new THREE.SpriteMaterial({ map: mondTex(), transparent: true, depthWrite: false, fog: false })); mond.position.copy(MOND_DIR).multiplyScalar(8000); mond.scale.setScalar(1500); mond.renderOrder = -8; scene.add(mond);
  return { kugel: s, U, sterne: st, mond }; }

/* ---------- Die Wolke: ein großes, gemaltes Bild (Impostor), das zur Kamera schaut (nur um die Hochachse gedreht). Die Wolke ist weit weg
   und die Kamera darf in der Totalen nur wenig schwenken, deshalb reicht eine Fläche. Gemalt wird einmal beim Start auf ein Canvas: viele runde
   Ballen (Turm, Amboss mit scharfer Oberkante, Überschießende Kuppel, dunkle Basis), von der Mondseite (rechts hinten) beleuchtet, darüber
   feines Rauschen. R: Helligkeit, G: Dicke (dünne Ränder leuchten beim Blitz stärker), B: Silberrand zur Mondseite, A: Deckung. */
const WB = { w: 3000, h: 1700, u0: 0.56 };   /* Breite, Höhe der Fläche (m), Lage der Turmachse im Bild (0 bis 1) */
const WY0 = WOLKE.basis - 0.05 * WB.h;        /* Höhe (m) der Unterkante der Fläche */
/* Höhenfeld aus Ballen malen und von der Mondseite beleuchten. hochF(j): 0 unten bis 1 oben; clip(i, j): Deckung beschneiden (Amboss-Oberkante) */
function maleBallen(Wc, Hc, px, B, hochF, clip) {
  /* weiche Vereinigung (Soft-Max), damit die Ballen ineinanderfließen statt Kanten zu bilden; q: Abdeckung (0 am Rand, 1 in der Mitte) */
  const hf = new Float32Array(Wc * Hc), q = new Float32Array(Wc * Hc), flach = new Float32Array(Wc * Hc), ks = 0.12 / px;
  B.forEach(([x, y, r, fl, z0]) => { const ry = r * fl; for (let j = Math.max(0, Math.floor(y - ry)); j < Math.min(Hc, Math.ceil(y + ry)); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(Wc, Math.ceil(x + r)); i++) {
    const dx = (i - x) / r, dy = (j - y) / ry, w = 1 - dx * dx - dy * dy; if (w <= 0) continue; const o = j * Wc + i, z = z0 + ry * Math.sqrt(w), g4 = Math.min(1, w * 4), e = Math.exp(Math.min(ks * z, 30)) * g4 * g4 * (3 - 2 * g4);
    hf[o] += e; flach[o] += e * fl; if (w > q[o]) q[o] = w; } });
  for (let o = 0; o < Wc * Hc; o++) if (hf[o] > 0) { flach[o] /= hf[o]; hf[o] = Math.log(1 + hf[o]) / ks; }
  const N = 512, f = fbmFeld(N, 6, 23), nz = (i, j) => f[(j % N) * N + (i % N)] / 1.8 - 0.5;
  const A = new Float32Array(Wc * Hc);
  for (let o = 0; o < Wc * Hc; o++) if (q[o] > 0) { const i = o % Wc, j = Math.floor(o / Wc); hf[o] += (nz(i, j) * 30 + nz(i * 3 + 101, j * 3 + 57) * 9) * px;
    A[o] = cl(q[o] * 2.2 + nz(i * 2, j * 2) * 1.6 - 0.1, 0, 1) * (clip ? clip(i, j) : 1); }
  const c = document.createElement('canvas'); c.width = Wc; c.height = Hc; const g = c.getContext('2d'), img = g.createImageData(Wc, Hc), d = img.data;
  const L = new THREE.Vector3(0.75, 0.35, -0.55).normalize(), S = new THREE.Vector3(0.25, 0.75, 0.6).normalize();   /* Mond rechts hinten, Fülllicht von der beschienenen hohen Decke */
  /* Wölbung: Höhenfeld gegen sein weichgezeichnetes Mittel; Buckel hell, Spalten zwischen den Ballen dunkel */
  const bl = (src, R) => { const t = new Float32Array(Wc * Hc), o2 = new Float32Array(Wc * Hc);
    for (let j = 0; j < Hc; j++) { let a = 0; for (let i = -R; i < Wc + R; i++) { if (i + R < Wc) a += src[j * Wc + i + R]; if (i - R - 1 >= 0) a -= src[j * Wc + i - R - 1]; if (i >= 0 && i < Wc) t[j * Wc + i] = a / (2 * R + 1); } }
    for (let i = 0; i < Wc; i++) { let a = 0; for (let j = -R; j < Hc + R; j++) { if (j + R < Hc) a += t[(j + R) * Wc + i]; if (j - R - 1 >= 0) a -= t[(j - R - 1) * Wc + i]; if (j >= 0 && j < Hc) o2[j * Wc + i] = a / (2 * R + 1); } } return o2; };
  const hb = bl(hf, 9);
  const aBei = (i, j) => i < 0 || j < 0 || i >= Wc || j >= Hc ? 0 : A[j * Wc + i];
  for (let j = 1; j < Hc - 1; j++) for (let i = 1; i < Wc - 1; i++) { const o = j * Wc + i; if (A[o] <= 0) continue;
    let nx = -(hf[o + 1] - hf[o - 1]) * 0.5, ny = (hf[o + Wc] - hf[o - Wc]) * 0.5; const nl = Math.hypot(nx, ny, 1); nx /= nl; ny /= nl; const nzz = 1 / nl;
    const lam = Math.max(0, nx * L.x + ny * L.y + nzz * L.z), sky = Math.max(0, nx * S.x + ny * S.y + nzz * S.z);
    const hoch = hochF(j), fl = flach[o];
    const wb = cl(0.5 + (hf[o] - hb[o]) / (10 * px * 3), 0, 1);
    let h = (0.05 + 0.45 * Math.pow(sky, 2) * (0.25 + 0.75 * hoch) + 0.9 * Math.pow(lam, 1.6) * (0.25 + 0.75 * hoch) * (fl < 0.9 ? 0.8 : 1)) * (0.35 + 0.9 * wb);
    if (fl < 0.9) h *= 1 - 0.65 * ss(0.0, 0.3, -ny);   /* Unterseiten von Amboss und Basis dunkel */
    /* Silberrand: Pixel, hinter denen zur Mondseite (rechts, rechts oben, oben) keine Wolke mehr kommt */
    let r = 0; for (const s of [2, 5, 9, 14]) r += (1 - aBei(i + s, j)) * 0.4 + (1 - aBei(i + Math.round(s * 0.7), j - Math.round(s * 0.7))) * 0.4 + (1 - aBei(i, j - s)) * 0.2; r /= 4;
    const rand = A[o] * Math.pow(r, 1.2) * (0.2 + 0.8 * hoch) * (0.55 + 0.45 * lam);
    d[o * 4] = cl(h * 255, 0, 255); d[o * 4 + 1] = cl(hf[o] / (120 * px) * 255, 0, 255); d[o * 4 + 2] = cl(rand * 255, 0, 255); d[o * 4 + 3] = A[o] * 255; }
  g.putImageData(img, 0, 0);
  return c; }
const alsTextur = c => { const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
function wolkenBild() { const Wc = 1024, Hc = Math.round(1024 * WB.h / WB.w), px = Wc / WB.w;
  const Y = y => Hc * (1 - (y - WY0) / WB.h), X = u => WB.u0 * Wc + u * px;   /* Höhe (m) -> Bild-y, Abstand von der Turmachse (m) -> Bild-x */
  const B = [];   /* Ballen als Halbkugeln (Ellipsoide): [x, y, r, flach, tiefe] in Pixeln */
  const yb = WOLKE.basis, yo = WOLKE.oben, ya = WOLKE.amboss, lerp = THREE.MathUtils.lerp;
  /* Turm: nach oben etwas breiter, blumenkohlig */
  for (let i = 0; i < 270; i++) { const t = Math.pow(rnd(), 0.8), y = lerp(yb + 50, yo, t), hw = 120 + 100 * t;
    const u = 40 * t + (rnd() * 2 - 1) * hw * (0.45 + 0.55 * rnd()); const gross = rnd() < 0.25; B.push([X(u), Y(y), (gross ? 80 + rnd() * 60 : 35 + rnd() * 50) * px * (0.85 + 0.3 * t), 1, rnd() * 40 * px]); }
  /* Hals: der Turm wächst in den Amboss */
  for (let i = 0; i < 45; i++) { const k = rnd(); B.push([X(-30 + 120 * k + (rnd() - 0.5) * (380 + 600 * k)), Y(lerp(yo - 60, ya + 10, k)), (70 + rnd() * 55) * px, 0.7, 30 * px]); }
  /* Amboss: flacher Keil nach links (von Mond und Leuchtturm weg), dick am Turm, dünn am Ende */
  const ende = -500, rechts = 1150, oben = u => ya + 75 + 20 * cl(u / ende, 0, 1) - 15 * cl(u / rechts, 0, 1);
  const dicke = u => u > 200 ? lerp(250, 45, Math.pow((u - 200) / (rechts - 200), 1.1)) : u > -200 ? 250 : lerp(250, 80, (-200 - u) / (-200 - ende));
  for (let i = 0; i < 420; i++) { const u = lerp(ende, rechts, rnd()), dk = dicke(u);
    const y = oben(u) - 15 - Math.pow(rnd(), 0.7) * dk * 0.8; B.push([X(u), Y(y), (50 + rnd() * 70) * px * (0.5 + 0.5 * dk / 230), 0.45, 10 * px]); }
  /* überschießende Kuppel über der Turmmitte */
  const KU = { u: 60, y: ya + 60, rx: 170, ry: 110 };
  for (let i = 0; i < 12; i++) B.push([X(KU.u + (rnd() - 0.5) * 180), Y(KU.y + rnd() * 40), (50 + rnd() * 40) * px, 0.9, 40 * px]);
  /* Basis: dunkle, flache Walze unter dem Turm, nach links keilförmig; rechts endet sie vor dem Leuchtturm */
  for (let i = 0; i < 170; i++) { const u = lerp(-600, 380, rnd()), keil = u < -200 ? (-200 - u) * 0.09 : 0, dk = 60 - Math.abs(u + 100) * 0.05;
    B.push([X(u), Y(yb + 8 + rnd() * dk + keil), (55 + rnd() * 55) * px * (1 - 0.3 * Math.abs(u) / 720), 0.5, 0]); }
  /* Oberkante des Ambosses scharf beschneiden (außer an der Kuppel) */
  const clip = (i, j) => { const u = (i - X(0)) / px; const jt = Y(oben(u)) + Math.sin(i * 0.11) * 1.2 + Math.sin(i * 0.031 + 1) * 2.5;
    const du = (u - KU.u) / KU.rx, dv = ((Hc - j) / Hc * WB.h + WY0 - KU.y) / KU.ry; if (du * du + dv * dv < 1) return 1; return cl((j - jt) / 2.5, 0, 1); };
  const c = maleBallen(Wc, Hc, px, B, j => cl((Y(yb) - j) / (Y(yb) - Y(ya)), 0, 1), clip);
  /* Stellen für Wolkenblitze: Ballen im Turm und im Amboss nahe am Turm; als [u (m), y (m)] */
  const stellen = B.filter(b => b[3] >= 0.8 || (b[3] > 0.3 && b[0] > X(-500))).filter((_, i) => i % 4 === 0).map(b => [(b[0] - X(0)) / px, (1 - b[1] / Hc) * WB.h + WY0]);
  return { t: alsTextur(c), stellen }; }
function baueWolke(scene, kamera) { const W = WOLKE, bild = wolkenBild();
  const k = new THREE.Vector3(...kamera);
  const geo = new THREE.PlaneGeometry(WB.w, WB.h); geo.translate((0.5 - WB.u0) * WB.w, WY0 + WB.h / 2, 0); const p = new THREE.Mesh(geo);
  /* Fläche: Turmachse bei WOLKE.x/z; dreht sich jedes Bild um die Hochachse zur Kamera (Billboard), damit man nie die Kante sieht */
  p.position.set(W.x, 0, W.z); const ausrichten = c => { p.rotation.set(0, Math.atan2(c.x - W.x, c.z - W.z), 0); p.updateMatrixWorld(); }; ausrichten(k);
  /* Punkt auf der Wolke: u (m rechts der Turmachse, von der Totalen aus), y (m) */
  const welt = (u, y) => new THREE.Vector3(W.x, y, W.z).addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(p.quaternion), u);
  const ballen = bild.stellen;   /* [u, y]; Weltpunkt über welt(u, y) */
  const U = { uTex: { value: bild.t }, uBlitz: { value: 0 }, uBlitzPos: { value: new THREE.Vector3(W.x, 600, W.z) }, uBlitzR: { value: 190 }, uGlobal: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uTex; uniform float uBlitz, uGlobal, uBlitzR; uniform vec3 uBlitzPos; varying vec2 vUv; varying vec3 vW;
      void main(){ vec4 t = texture2D(uTex, vUv); if (t.a < 0.01) discard; float h = t.r;
        vec3 dunkel = vec3(0.004, 0.005, 0.01), mitte = vec3(0.06, 0.07, 0.1), hell = vec3(0.45, 0.5, 0.62);
        vec3 c = h < 0.35 ? mix(dunkel, mitte, h / 0.35) : mix(mitte, hell, (h - 0.35) / 0.65);
        c *= mix(0.22, 1.0, smoothstep(${WOLKE.basis + 20}.0, ${WOLKE.oben + 120}.0, vW.y));   /* Basis fast schwarz, nur der Kopf hell */
        c += vec3(0.62, 0.68, 0.82) * t.b * 1.9;                                                  /* Silberrand zur Mondseite */
        float d = distance(vW, uBlitzPos); float licht = exp(-d * d / (uBlitzR * uBlitzR));
        c += vec3(0.85, 0.88, 1.0) * uBlitz * licht * (0.55 + 0.45 * (1.0 - t.g)) * 1.15 + vec3(0.2, 0.21, 0.27) * uGlobal * (0.5 + 0.5 * (1.0 - t.g));
        gl_FragColor = vec4(c, t.a);
        #include <colorspace_fragment>
      }` });
  p.material = mat; p.frustumCulled = false; p.renderOrder = 1; scene.add(p);
  return { mesh: p, U, ballen, welt, ausrichten }; }

/* ---------- Regenvorhang: drei leicht schräge Schleier links unter der dunklen Basis (nicht hinter dem Leuchtturm, nicht über der Insel).
   Dunkler als der Dunst dahinter; beim Blitz von hinten hell durchleuchtet. */
function baueRegen(scene, wolke) { const tex = regenTex(); const U = { uTex: { value: tex }, uT: { value: 0 }, uBlitz: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform float uT, uBlitz; varying vec2 vUv;
      void main(){ vec2 uv = vec2(vUv.x * 3.0 + vUv.y * 0.25, vUv.y * 1.6 + uT * 1.1); float s = texture2D(uTex, uv).a + texture2D(uTex, uv * vec2(1.7, 0.8) + vec2(0.3, uT * 0.6)).a * 0.7;
        float rand = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x) * smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        float a = rand * (0.42 + s * 0.3) * (1.0 + uBlitz * 0.6);
        gl_FragColor = vec4(vec3(0.004, 0.005, 0.008) + uBlitz * vec3(0.45, 0.48, 0.62) * (0.6 + 0.4 * s), a);
        #include <colorspace_fragment>
      }` });
  const g = new THREE.Group();
  [[-560, 420, 0], [-360, 330, 60], [-170, 300, -50]].forEach(([u, w, dz]) => { const h = WOLKE.basis + 20; const geo = new THREE.PlaneGeometry(w, h); const P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) P.setX(i, P.getX(i) - 70);   /* unten nach links versetzt: Wind */
    const p = new THREE.Mesh(geo, mat); const c = wolke.welt(u, h / 2); p.position.set(c.x, h / 2 - 4, c.z + dz); p.quaternion.copy(wolke.mesh.quaternion); p.renderOrder = 0; g.add(p); });
  scene.add(g); return { gruppe: g, U }; }

/* ---------- Nahe Wolkenbasis über der Insel: eine flache, dunkle Fläche, von unten gesehen. Nur in der Ansicht Blitzableiter sichtbar
   (in der Totalen liegt sie über dem Bildrand). Aus ihr kommt der Einschlag, an ihr sitzen die Minus-Ladungen. */
function baueBasisNah(scene) { const U = { uTex: { value: deckTex() }, uBlitz: { value: 0 }, uBlitzPos: { value: SCHELF.clone() }, uAuf: { value: 0 }, uT: { value: 0 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uTex; uniform float uBlitz, uAuf, uT; uniform vec3 uBlitzPos; varying vec2 vUv; varying vec3 vW;
      void main(){ vec2 q = vUv - 0.5; float r = length(q) * 2.0; float n = texture2D(uTex, vUv * 2.2 + vec2(uT * 0.004, 0.0)).r, n2 = texture2D(uTex, vUv * 5.0 + 0.3).r;
        float a = (1.0 - smoothstep(0.55, 1.0, r + (n - 0.5) * 0.5)) * 0.97;
        vec3 c = mix(vec3(0.008, 0.01, 0.017), vec3(0.05, 0.058, 0.08), n * 0.7 + n2 * 0.3);
        float d = distance(vW, uBlitzPos); c += vec3(0.8, 0.84, 1.0) * uBlitz * exp(-d * d / (90.0 * 90.0)) * (0.6 + 0.6 * n2);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), m); p.rotation.x = Math.PI / 2; p.position.set(-40, SCHELF.y, -400); p.renderOrder = 2; p.visible = false; p.frustumCulled = false; scene.add(p);
  return { mesh: p, U }; }

/* ---------- Ladungen (Modellgrößen: flach, ohne Kontur). Fern (Totale): Plus im Amboss, Minus an der Basis der großen Wolke.
   Nah (Blitzableiter): eine Reihe Minus an der nahen Wolkenbasis direkt über dem Turm; Plus liegt dort weit über dem Bildrand. */
function baueLadungen(scene, wolke) { const tp = zeichenTex(true), tm = zeichenTex(false); const plus = [], minus = [], nah = [];
  const sp = (tex, groesse) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, opacity: 0.92 })); s.scale.setScalar(groesse); s.renderOrder = 30; s.visible = false; s.userData.modell = true; scene.add(s); return s; };
  for (let i = 0; i < 14; i++) { const s = sp(tp, 75); s.position.copy(wolke.welt(-420 + i / 13 * 760 + (rnd() - 0.5) * 60, WOLKE.amboss + 10 + rnd() * 60)); plus.push(s); }
  for (let i = 0; i < 14; i++) { const s = sp(tm, 75); s.position.copy(wolke.welt(-480 + i / 13 * 720 + (rnd() - 0.5) * 60, WOLKE.basis + 25 + rnd() * 30)); minus.push(s); }
  for (let i = 0; i < 14; i++) { const s = sp(tm, 13); const k = i / 13; s.position.set(-150 + k * 210 + (rnd() - 0.5) * 10, SCHELF.y - 14, -190 + (rnd() - 0.5) * 40); nah.push(s); }
  return { plus, minus, nah, tp, tm, setze(q, fern, naheAn) { const n = Math.round(q * 14); plus.forEach((s, i) => s.visible = fern && i < n); minus.forEach((s, i) => s.visible = fern && i < n); nah.forEach((s, i) => s.visible = naheAn && i < Math.max(n, 3)); } }; }

/* ---------- Blitzkanal: Punkte erzeugen (Mittelpunktverschiebung), Seitenäste, Bänder mit Leuchtsaum */
function kanal(a, b, tiefe, rau) { let P = [a.clone(), b.clone()]; for (let d = 0; d < tiefe; d++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], m = p.clone().add(q).multiplyScalar(0.5), L = p.distanceTo(q);
      m.x += (rnd() - 0.5) * L * rau; m.z += (rnd() - 0.5) * L * rau; m.y += (rnd() - 0.5) * L * rau * 0.35; Q.push(m, q); } P = Q; } return P; }
export function blitzPunkte(start, ende, aeste = 3, o = {}) { const haupt = kanal(start, ende, o.tiefe || 7, o.rau || 0.42); const L = [{ pts: haupt, w: 1 }];
  for (let i = 0; i < aeste; i++) { const k = Math.floor((0.12 + rnd() * 0.5) * haupt.length), p = haupt[k]; const runter = p.y - ende.y;
    const z = p.clone().add(new THREE.Vector3((rnd() - 0.5) * runter * 0.9, -runter * (0.25 + rnd() * 0.35), (rnd() - 0.5) * runter * 0.6)); L.push({ pts: kanal(p, z, 5, 0.5), w: 0.45 }); }
  return L; }
function band(pts, breite, kam) { const pos = [], al = [], quer = [], idx = []; const v = new THREE.Vector3(), s = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)]; d.copy(q).sub(r).normalize(); v.copy(kam).sub(p).normalize(); const alt = s.clone(); s.crossVectors(d, v); if (s.lengthSq() < 1e-6) s.copy(alt); s.normalize(); if (i > 0 && s.dot(alt) < 0) s.negate();
    const w = breite * (1 - 0.55 * i / pts.length); pos.push(p.x + s.x * w, p.y + s.y * w, p.z + s.z * w, p.x - s.x * w, p.y - s.y * w, p.z - s.z * w); al.push(i / (pts.length - 1), i / (pts.length - 1)); quer.push(1, -1);
    if (i < pts.length - 1) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(al, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(quer, 1)); g.setIndex(idx); return g; }
const blitzMat = (farbe, alpha, weich) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uI: { value: 0 }, uBis: { value: 1 }, uC: { value: new THREE.Color(farbe) }, uA: { value: alpha }, uW: { value: weich } },
  vertexShader: 'attribute float aT; attribute float aS; varying float vT; varying float vS; void main(){ vT = aT; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uI, uBis, uA, uW; uniform vec3 uC; varying float vT; varying float vS; void main(){ if (vT > uBis) discard; float q = pow(max(1.0 - abs(vS), 0.0), uW); gl_FragColor = vec4(uC * uI * uA * q, 1.0); }' });

/* Verlauf eines Kanalblitzes: Hauptschlag, zwei kurze Nachblitze in 0,2 s, Nachglühen 0,3 s (höchstens drei Hellblitze) */
export function blitzKurve(t, sanft) { if (sanft) return t < 0 ? 0 : 0.35 * Math.exp(-Math.pow((t - 0.15) / 0.16, 2));
  const puls = (t0, d, h) => t < t0 ? 0 : t < t0 + d ? h : h * Math.exp(-(t - t0 - d) / 0.05);
  /* zwischen den Pulsen nie unter 50 %: Hauptschlag und Nachblitze zählen zusammen als ein Hellblitz */
  return Math.max(puls(0, 0.06, 1), puls(0.11, 0.04, 0.85), puls(0.2, 0.035, 0.75), t >= 0 && t < 0.24 ? 0.55 : 0, t >= 0.24 && t < 0.6 ? 0.55 * Math.exp(-(t - 0.24) / 0.1) : 0); }

/* kamera: Position der Totalen (für die Sortierung der Wolke und die Ausrichtung des Regens) */
export function baueGewitter(scene, kamera) {
  const himmel = baueHimmel(scene, kamera), wolke = baueWolke(scene, kamera), regen = baueRegen(scene, wolke), ladung = baueLadungen(scene, wolke), basisNah = baueBasisNah(scene);
  const aktiv = [];
  /* Blitz erzeugen: start/ende (Vector3), o: { aeste, breite, nah, dauer } */
  function blitz(start, ende, o = {}) { const kam = o.kam || new THREE.Vector3(...kamera); const g = new THREE.Group(); const m1 = blitzMat(0xffffff, 1.6, 0.6), m2 = blitzMat(0xc8d4ff, 0.45, 2.6);
    const L = blitzPunkte(start, ende, o.aeste ?? (2 + Math.floor(rnd() * 3)), o); const br = o.breite || 3;
    for (const { pts, w } of L) { g.add(new THREE.Mesh(band(pts, br * w, kam), m1)); g.add(new THREE.Mesh(band(pts, br * w * (o.saum || 6), kam), m2)); }
    g.children.forEach(c => { c.frustumCulled = false; c.renderOrder = 6; }); scene.add(g);
    const b = { g, m1, m2, t: o.verz || 0, dauer: o.dauer || 0.75, start, ende, pts: L[0].pts, sanft: !!o.sanft, I: 0, bis: 1, zeitlupe: !!o.zeitlupe }; aktiv.push(b); return b; }
  function weg(b) { scene.remove(b.g); b.g.children.forEach(c => c.geometry.dispose()); b.m1.dispose(); b.m2.dispose(); const i = aktiv.indexOf(b); if (i >= 0) aktiv.splice(i, 1); }
  return { himmel, wolke, regen, ladung, basisNah, blitz, weg, aktiv,
    /* jeder Bild: hell = Aufhellung der Szene 0 bis 1 (für Licht und Wasser) */
    update(t, dt, o = {}) { regen.U.uT.value = t * (o.ruhig ? 0 : 1); let hell = 0;
      for (const b of aktiv.slice()) { if (b.halten) { b.m1.uniforms.uI.value = b.I; b.m2.uniforms.uI.value = b.I; b.m1.uniforms.uBis.value = b.m2.uniforms.uBis.value = b.bis; hell = Math.max(hell, b.I * 0.6); continue; }
        b.t += dt; const I = blitzKurve(b.t, b.sanft); b.I = I; b.m1.uniforms.uI.value = I; b.m2.uniforms.uI.value = I; hell = Math.max(hell, I * (b.nah ? 1 : 0.75)); if (b.t > b.dauer) weg(b); }
      return hell; } };
}
