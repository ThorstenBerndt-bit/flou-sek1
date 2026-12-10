/* Das Baumhaus (Sek I, Klasse 5, Stromkreise): offene Umgebung.
   Ein Baumhaus in einer alten Eiche, aufgeschnitten wie ein Puppenhaus. Nichts ist angeschlossen.
   Wer die Kabel auf dem Schaltbrett richtig verlegt, sieht das Baumhaus im selben Moment lebendig werden.
   Rendering wie die Hütte: Toon-Shading mit Kontur (Perspektivkamera), Modellgrößen flach ohne Kontur.
   1 Einheit = 1 m, die offene Seite des Hauses zeigt nach +z. Konzept: konzept/sk5_konzept.md, Abschnitt 6. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { C, rbox, rcyl, kugel, stab, mat, toon, canvasTex } from '../stadt/lab-core.js';
import * as M from './modell.js';
import { brett as brettBauen } from './brett.js';
import { auftraege, AUFTRAEGE, A as AUF, PLAN_PIN } from './auftraege.js';
import { ORTE as FORTE, FOTOS, fotoKarte, fotosVon } from './fotos.js';
import { polaroids } from '../stadt/polaroid.js';

const $ = s => document.querySelector(s);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = e => 1 - Math.pow(1 - cl(e, 0, 1), 3), sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sek1-baumhaus-v1';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uhrText = h => { const x = ((h % 24) + 24) % 24; return String(Math.floor(x)).padStart(2, '0') + ':' + String(Math.floor((x % 1) * 60 + 1e-6)).padStart(2, '0'); };

/* Farben der Umgebung (gedämpft, aus der Palette; Wiese als helle Mischung aus Grün und Sand) */
const mixHex = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const F = { holz: 0xb89a74, holzD: 0x8a6a4a, holzH: 0xd8c3a2, laub: 0x4f8f5f, laub2: 0x2f8a4a, laubH: 0x46a35f, wiese: mixHex(0x46a35f, 0xf1ebe3, 0.42), erde: 0xa8763e,
  stamm: 0x8a6a4a, birke: 0xfbf6ef, wasser: 0x9cc3e6, tinte: 0x3f3c38, mech: 0x5a5650, sand: 0xf1ebe3, glas: 0xd8e6f0, licht: 0xffd457, rot: 0xde5a3c, blau: 0x4a97f2, gelb: 0xf6bd3b, lila: 0x7558cc, kupfer: 0xc98a4b, metall: 0xb8bcc4, weiss: 0xffffff };

export default function start() {
  let dirty = 1;
  /* ================================================================ Speicher und gemeinsamer Zustand */
  const SP = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
  let speichernT = null; const sichern = () => { clearTimeout(speichernT); speichernT = setTimeout(() => { try { SP.S = app.S; localStorage.setItem(KEY, JSON.stringify(SP)); } catch (e) {} }, 250); };
  const S0 = SP.S && SP.S.kabel && SP.S.lampe ? Object.assign(M.neu(), SP.S) : M.neu();
  const hoerer = {};
  const app = { S: S0, SP, R: null, druck: new Set(), anz: { lampe: {}, hebel: {}, riegel: 0, motorWinkel: 0, waerme: 0, korb: 0 }, hitze: {}, sichern,
    on(e, f) { (hoerer[e] = hoerer[e] || []).push(f); }, emit(e, d) { (hoerer[e] || []).forEach(f => { try { f(d); } catch (x) { console.error(x); } }); } };
  [...M.LAMPEN, ...M.KETTE].forEach(id => app.anz.lampe[id] = { x: 0, v: 0 });
  const undo = [];
  app.loese = () => (app.R = M.loese(app.S, { druck: app.druck }));
  app.loese();
  let pruefT = null;
  function nachAenderung(info = {}) { app.loese(); brett.zeichne(); welt.aenderung(); clearTimeout(pruefT); pruefT = setTimeout(() => auftr.pruefe(), 120); sichern(); app.emit('aenderung', info); }
  app.aendern = (fn, info = {}) => { if (!info.keinUndo) { undo.push(JSON.stringify(app.S)); if (undo.length > 60) undo.shift(); } const vorher = { zellen: app.S.zellen, hell: [...M.LAMPEN, ...M.KETTE].some(l => app.R.lampe[l].h > 0.5) };
    fn(app.S); nachAenderung(info);
    if (app.S.zellen < vorher.zellen && !app.S.block && vorher.hell && !SP.fl_wenig) setTimeout(() => { if (app.S.zellen < 4 && [...M.LAMPEN, ...M.KETTE].some(l => app.R.lampe[l].h > M.DUNKEL && app.R.lampe[l].h < 0.6)) { SP.fl_wenig = 1; sichern(); flou.say('Alles ist richtig verbunden, und trotzdem tut sich wenig. Was fehlt dem Antrieb?', 'look'); } }, 900); };
  app.zurueck = () => { if (!undo.length) return false; const Q = JSON.parse(undo.pop()); Object.keys(app.S).forEach(k => delete app.S[k]); Object.assign(app.S, Q); nachAenderung({ was: 'undo' }); return true; };
  app.umlegen = id => { app.aendern(S => { if (id === 'hs') S.hs = !S.hs; else if (S.platz[id]) S.platz[id].zu = !S.platz[id].zu; }, { keinUndo: true, was: 'schalter', id }); };
  app.drueck = (id, an) => { const war = app.druck.has(id); if (an) app.druck.add(id); else app.druck.delete(id); if (war !== an) nachAenderung({ keinUndo: true, was: 'taster', id, an, stumm: true }); };

  /* ================================================================ Flou */
  const flou = (() => { const box = $('#sag'), txt = $('#sag-t'); let Wo = null, h = null;
    try { if (window.Wolke) Wo = window.Wolke($('#sag-f'), { char: 'wolke' }); } catch (e) {}
    return { say(t, g = 'nod') { txt.textContent = t; box.classList.remove('weg'); try { Wo?.act(g); } catch (e) {} clearTimeout(h); h = setTimeout(() => box.classList.add('weg'), Math.max(6000, t.length * 80)); },
      zu() { box.classList.add('weg'); } }; })();
  $('#sag').addEventListener('click', () => flou.zu());
  app.flou = flou;

  /* ================================================================ Schaltbrett, Aufträge, Fotos */
  const brett = brettBauen(app, $('#brett-w'));
  const auftr = auftraege(app, $('#p-in'));
  const fotos = fotoKarte(app, $('#foto'));

  /* ================================================================ Die Welt */
  const canvas = $('#c'), weltEl = $('#welt');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!window.__probe });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const HIMMEL = new THREE.Color(0xd6e3f3); scene.background = HIMMEL; scene.fog = new THREE.Fog(0xd6e3f3, 70, 190);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e0d2, 1.6), sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.intensity = 0.5;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 140 }); scene.add(hemi, sun, sun.target);
  const ohneKontur = o => { o.traverse(c => { c.userData.modell = true; c.castShadow = false; }); return o; };
  const pickbar = []; const pick = (o, p) => { o.userData.pick = p; pickbar.push(o); return o; };
  const at = (o, x, y, z, parent = scene) => { o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, c, x, y, z, parent = scene, r = 0.02) => at(rbox(w, h, d, c, r), x, y, z, parent);
  /* Schein einer Lampe: weiche Scheibe, immer zur Kamera, ohne Kontur */
  const scheinTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,230,150,1)'); gr.addColorStop(0.35, 'rgba(255,212,87,.55)'); gr.addColorStop(1, 'rgba(255,212,87,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const schein = (r) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.scale.set(r, r, 1); s.userData.modell = true; return s; };

  /* ---------- Gelände */
  const boden = new THREE.Mesh(new THREE.CircleGeometry(90, 64), toon({ color: F.wiese })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; scene.add(boden);
  for (let i = 0; i < 9; i++) { const s = rcyl(0.42, 0.04, F.sand, 0.02); s.scale.set(1, 1, 0.75); at(s, 4.4 - i * 0.12 + Math.sin(i) * 0.35, 0.02, 11.5 - i * 1.15); }
  /* Gemüsebeet */
  const beet = new THREE.Group(); at(beet, -5.2, 0, 5);
  box(2.6, 0.26, 1.4, F.holzD, 0, 0.13, 0, beet); box(2.4, 0.06, 1.2, F.erde, 0, 0.27, 0, beet);
  for (let i = 0; i < 10; i++) { const p = kugel(0.13 + (i % 3) * 0.03, i % 2 ? F.laubH : F.laub); at(p, -1.0 + (i % 5) * 0.5, 0.36, -0.3 + Math.floor(i / 5) * 0.6, beet); }
  /* Regentonne */
  const tonne = new THREE.Group(); at(tonne, -6.6, 0, 0.6);
  { const t = rcyl(0.45, 1.0, F.holzD, 0.03); tonne.add(t); [0.2, 0.8].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.02, 6, 30), mat(F.mech)); r.rotation.x = Math.PI / 2; r.position.y = y; tonne.add(r); });
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), toon({ color: F.wasser })); w.rotation.x = -Math.PI / 2; w.position.y = 0.97; tonne.add(w); }
  /* Zaun und Fahrrad */
  for (let x = -14; x <= 14; x += 1.6) at(rbox(0.1, 1.0, 0.1, F.holz, 0.02), x, 0.5, -7.5);
  [0.35, 0.8].forEach(y => at(stab([-14, y, -7.45], [14, y, -7.45], 0.04, F.holz), 0, 0, 0));
  const rad = new THREE.Group(); at(rad, 8.5, 0, -6.9); rad.rotation.y = 0.05;
  { [-0.55, 0.55].forEach(x => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 30), mat(F.tinte)); w.position.set(x, 0.36, 0); rad.add(w); });
    [[[-0.55, 0.36, 0], [-0.05, 0.36, 0]], [[-0.05, 0.36, 0], [0.3, 0.72, 0]], [[-0.55, 0.36, 0], [-0.2, 0.72, 0]], [[-0.2, 0.72, 0], [0.3, 0.72, 0]], [[-0.05, 0.36, 0], [-0.25, 0.82, 0]], [[0.55, 0.36, 0], [0.3, 0.72, 0]], [[0.3, 0.72, 0], [0.36, 0.92, 0]]].forEach(([a, b]) => rad.add(stab(a, b, 0.022, F.rot)));
    rad.add(stab([-0.33, 0.84, 0], [-0.15, 0.84, 0], 0.03, F.tinte)); rad.add(stab([0.28, 0.94, -0.18], [0.42, 0.94, 0.18], 0.02, F.tinte)); }
  /* Horizont: Strommast, Häuser mit Fenstern */
  const mast = new THREE.Group(); at(mast, -34, 0, -52);
  { const H = 18; [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([x, z]) => mast.add(stab([x, 0, z], [x * 0.25, H, z * 0.25], 0.12, F.tinte)));
    for (let y = 3; y < H; y += 3) { const k = 1 - y / H * 0.75; mast.add(stab([-2 * k, y, -2 * k], [2 * k, y + 1.5, 2 * k], 0.06, F.tinte)); mast.add(stab([2 * k, y, -2 * k], [-2 * k, y + 1.5, 2 * k], 0.06, F.tinte)); }
    [H - 4, H - 1].forEach((y, i) => mast.add(stab([-6 + i, y, 0], [6 - i, y, 0], 0.1, F.tinte))); }
  const leitungen = new THREE.Group(); scene.add(leitungen);
  [[-6, 14], [6, 14], [-5, 17], [5, 17]].forEach(([dx, y]) => { const a = new THREE.Vector3(-34 + dx, y - 0.6, -52), b = new THREE.Vector3(30 + dx, y - 0.6, -70), m = a.clone().lerp(b, 0.5); m.y -= 3;
    const c = new THREE.QuadraticBezierCurve3(a, m, b); const t = new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.04, 4), mat(F.tinte)); leitungen.add(t);
    const a2 = new THREE.Vector3(-34 + dx, y - 0.6, -52), b2 = new THREE.Vector3(-90, y - 0.6, -40), m2 = a2.clone().lerp(b2, 0.5); m2.y -= 3; leitungen.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a2, m2, b2), 30, 0.04, 4), mat(F.tinte))); });
  const fensterH = []; const fensterMat = new THREE.MeshBasicMaterial({ color: 0x5a5650 });
  [[-18, -48, 4], [-10, -55, 5], [12, -50, 4.5], [22, -58, 5], [32, -46, 4], [-26, -62, 6]].forEach(([x, z, h], i) => { const g = new THREE.Group(); at(g, x, 0, z);
    g.add(at(rbox(5, h, 4, i % 2 ? F.sand : F.holzH, 0.05), 0, h / 2, 0, g)); const dach = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 4), toon({ color: i % 2 ? F.holzD : F.rot })); dach.rotation.y = Math.PI / 4; dach.position.y = h + 1.1; dach.scale.set(1, 1, 0.75); g.add(dach);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), (k + i) % 3 ? fensterMat.clone() : fensterMat); f.position.set(-1.5 + k * 1.0, h * 0.55 + (k % 2) * 0.2, 2.01); g.add(f); fensterH.push(f); } });
  /* Himmel: Sterne, Mond */
  const sterne = (() => { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.35; p[i * 3] = Math.cos(a) * Math.cos(e) * 170; p[i * 3 + 1] = Math.sin(e) * 170; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 170 - 40; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
    const o = new THREE.Points(g, m); o.userData.modell = true; scene.add(o); return o; })();
  const mond = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfbf6ef, fog: false, transparent: true, opacity: 0 })); mond.position.set(70, 75, -130); mond.userData.modell = true; scene.add(mond);

  /* ---------- Die Eiche */
  const TZ = -2.3;
  const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 10, 14), toon({ color: F.stamm })); stamm.position.set(0, 5, TZ); stamm.castShadow = true; scene.add(stamm);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.4; const w = kugel(0.4, F.stamm); w.scale.set(1.5, 0.45, 0.8); w.rotation.y = -a; at(w, Math.cos(a) * 0.6, 0.12, TZ + Math.sin(a) * 0.6); }
  [[[0, 2.1, TZ], [-1.9, 2.84, -0.4], 0.2], [[0, 2.5, TZ], [2.0, 3.44, -0.4], 0.2], [[0.2, 2.9, TZ], [4.6, 3.44, -0.6], 0.17], [[0, 7.2, TZ], [-2.6, 9.0, -2.6], 0.18], [[0, 7.6, TZ], [2.6, 9.4, -2.8], 0.18], [[0, 8.2, TZ], [0.6, 10.4, -1.4], 0.15]].forEach(([a, b, r]) => scene.add(stab(a, b, r, F.stamm)));
  const laub = new THREE.Group(); scene.add(laub);
  [[0, 10.6, -2.6, 3.0, 0], [-2.8, 9.4, -2.6, 2.3, 1], [2.9, 9.8, -2.9, 2.5, 2], [-1.4, 11.8, -2.0, 2.1, 1], [1.6, 11.6, -1.4, 2.0, 0], [0.4, 9.2, -4.4, 2.6, 2], [-3.8, 8.0, -3.6, 1.7, 0], [4.0, 8.4, -3.4, 1.8, 1], [-0.6, 9.0, -0.6, 1.6, 2]].forEach(([x, y, z, r, k]) => {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), toon({ color: [F.laub, F.laub2, F.laubH][k] })); b.position.set(x, y, z); b.castShadow = true; b.userData.p = Math.random() * 6; laub.add(b); });
  /* Die Birke nebenan mit Plattform */
  const BX = 14.8, BZ = -0.6;
  const birke = new THREE.Group(); at(birke, BX, 0, BZ);
  { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 9, 10), toon({ color: F.birke })); s.position.y = 4.5; s.castShadow = true; birke.add(s);
    for (let i = 0; i < 12; i++) { const m = rbox(0.16, 0.05, 0.05, F.tinte, 0.01); m.position.set(Math.cos(i * 2.1) * 0.22, 0.6 + i * 0.7, Math.sin(i * 2.1) * 0.22); m.rotation.y = -i * 2.1; birke.add(m); }
    [[0, 9.4, 0, 1.8], [-1, 8.2, 0.3, 1.3], [1.1, 8.6, -0.4, 1.4]].forEach(([x, y, z, r]) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), toon({ color: F.laubH })); b.position.set(x, y, z); b.castShadow = true; birke.add(b); });
    const p = rbox(1.8, 0.14, 1.8, F.holz, 0.02); p.position.set(-0.8, 3.4, 0); birke.add(p); birke.add(stab([-1.7, 3.4, 0.9], [-1.7, 0, 1.2], 0.07, F.holzD)); birke.add(stab([-1.7, 3.4, -0.9], [-1.7, 0, -1.2], 0.07, F.holzD));
    [[-1.7, 0.9], [-1.7, -0.9], [0.1, 0.9], [0.1, -0.9]].forEach(([x, z]) => birke.add(stab([x, 3.45, z], [x, 4.3, z], 0.035, F.holzD))); birke.add(stab([-1.7, 4.3, 0.9], [0.1, 4.3, 0.9], 0.03, F.holzD)); birke.add(stab([-1.7, 4.3, -0.9], [0.1, 4.3, -0.9], 0.03, F.holzD)); }

  /* ---------- Das Baumhaus */
  const HAUS = new THREE.Group(); scene.add(HAUS);
  const planken = (x0, x1, y0, y1, z, n) => { for (let k = 1; k < n; k++) { const y = y0 + (y1 - y0) * k / n; HAUS.add(stab([x0, y, z], [x1, y, z], 0.012, F.holzD)); } };
  /* Werkstatt (unten links, Boden 3,0 m) */
  const WY = 3.0, ZY = 3.6, AY = 5.18;
  box(3.7, 0.18, 2.9, F.holz, -1.65, WY - 0.09, 0, HAUS);
  for (let i = -3; i <= 0; i++) HAUS.add(stab([i + 0.15, WY + 0.005, -1.42], [i + 0.15, WY + 0.005, 1.42], 0.01, F.holzD));
  box(3.7, 2.18, 0.12, F.holz, -1.65, WY + 1.09, -1.39, HAUS); planken(-3.45, 0.15, WY, WY + 2.15, -1.32, 6);
  box(0.12, 2.18, 2.9, F.holz, -3.44, WY + 1.09, 0, HAUS);
  /* Ausguck-Boden ist die Decke der Werkstatt, vorn offen */
  box(3.5, 0.14, 2.0, F.holz, -1.75, AY, -0.42, HAUS);
  /* Wohnraum (halbe Treppe höher, Boden 3,6 m) */
  box(3.5, 0.18, 2.9, F.holz, 1.95, ZY - 0.09, 0, HAUS);
  for (let i = 0; i <= 3; i++) HAUS.add(stab([i + 0.5, ZY + 0.005, -1.42], [i + 0.5, ZY + 0.005, 1.42], 0.01, F.holzD));
  [[0.6, 3.6 - 3.0 - 0.0]].forEach(() => {});
  box(0.8, 0.3, 0.9, F.holzD, 0.35, WY + 0.15, 0.6, HAUS); box(0.8, 0.3, 0.6, F.holzD, 0.35, WY + 0.45, 0.45, HAUS);   /* Stufen */
  /* Rückwand mit Fenster (Fenster 1,1 × 1,0 m, Mitte x = 1,7, y = 4,8) */
  const RW = (w, h, x, y) => box(w, h, 0.12, F.holz, x, y, -1.39, HAUS);
  RW(0.95, 2.3, 0.675, ZY + 1.15); RW(1.3, 2.3, 2.9, ZY + 1.15); RW(1.1, 0.7, 1.7, ZY + 0.35); RW(1.1, 0.6, 1.7, ZY + 2.0);
  planken(0.2, 3.6, ZY, ZY + 2.3, -1.32, 6);
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), mat(C.glas, 'glas')); g.position.set(1.7, 4.8, -1.38); HAUS.add(g);
    [[1.7, 4.3, 1.16, 0.07], [1.7, 5.3, 1.16, 0.07]].forEach(([x, y, w, h]) => box(w, h, 0.14, C.weiss, x, y, -1.36, HAUS)); [[1.13, 4.8], [2.27, 4.8], [1.7, 4.8]].forEach(([x, y]) => box(0.07, 1.04, 0.14, C.weiss, x, y, -1.36, HAUS)); }
  /* Seitenwand rechts mit Tür zur Veranda (Tür 1,0 m breit, z = −0,5 … 0,5) */
  const SW = (d, h, z, y) => box(0.12, h, d, F.holz, 3.64, y, z, HAUS);
  SW(0.9, 2.3, -0.95, ZY + 1.15); SW(0.9, 2.3, 0.95, ZY + 1.15); SW(1.0, 0.4, 0, ZY + 2.1);
  const tuerG = new THREE.Group(); tuerG.position.set(3.64, ZY, -0.5); HAUS.add(tuerG);
  { const t = rbox(0.08, 1.88, 1.0, F.holzD, 0.02); t.position.set(0, 0.94, 0.5); tuerG.add(t); for (let k = 0; k < 4; k++) tuerG.add(stab([-0.045, 0.1, 0.12 + k * 0.25], [-0.045, 1.8, 0.12 + k * 0.25], 0.008, F.tinte));
    const knauf = kugel(0.045, F.metall); knauf.position.set(0.07, 0.95, 0.85); tuerG.add(knauf); }
  pick(tuerG, { typ: 'geraet', id: 'tuer' });
  /* Türschloss innen: Riegel aus Eisen, Feder, Spule daneben */
  const riegel = box(0.05, 0.06, 0.34, F.metall, 3.55, ZY + 1.0, 0.38, HAUS); pick(riegel, { typ: 'geraet', id: 'tuer' });
  const riegelBock = box(0.08, 0.16, 0.12, F.mech, 3.56, ZY + 1.0, 0.62, HAUS);
  const spuleW = new THREE.Group(); spuleW.position.set(3.53, ZY + 1.0, 0.86); HAUS.add(spuleW); pick(spuleW, { typ: 'geraet', id: 'tuer' });
  const spuleK = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 18), toon({ color: F.kupfer })); spuleK.rotation.x = Math.PI / 2; spuleW.add(spuleK);
  const kernW = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 10), toon({ color: F.metall })); kernW.rotation.x = Math.PI / 2; spuleW.add(kernW);
  /* Dach über dem Wohnraum: nur die hintere Hälfte, Holzschindeln, Solarzelle */
  const dach = new THREE.Group(); dach.position.set(1.95, ZY + 2.75, -0.75); dach.rotation.x = 0.34; HAUS.add(dach);
  { const d = rbox(3.9, 0.12, 1.95, F.holzD, 0.02); dach.add(d); for (let k = 0; k < 6; k++) { const s = rbox(3.92, 0.04, 0.3, k % 2 ? F.holz : F.holzD, 0.01); s.position.set(0, 0.08, -0.8 + k * 0.32); dach.add(s); }
    const sol = rbox(1.3, 0.05, 0.8, F.tinte, 0.01); sol.position.set(0.8, 0.14, 0.1); dach.add(sol); pick(sol, { typ: 'geraet', id: 'solar' });
    for (let k = 1; k < 4; k++) dach.add(stab([0.15 + k * 0.325, 0.17, -0.3], [0.15 + k * 0.325, 0.17, 0.5], 0.006, F.blau)); dach.add(stab([0.15, 0.17, 0.1], [1.45, 0.17, 0.1], 0.006, F.blau)); }
  const giebel = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.9, 0), new THREE.Vector2(0, 0.66)]);
  [0.2, 3.58].forEach(x => { const g = new THREE.Mesh(new THREE.ExtrudeGeometry(giebel, { depth: 0.12, bevelEnabled: false }), toon({ color: F.holz })); g.rotation.y = Math.PI / 2; g.position.set(x - 0.06, ZY + 2.3, 0.2); g.castShadow = true; HAUS.add(g); });
  HAUS.add(stab([-1.2, AY + 0.2, -1.2], [1.0, ZY + 2.6, -1.3], 0.012, F.tinte));   /* Kabel von der Solarzelle zur Werkstatt */
  /* Veranda */
  const VX0 = 3.7, VX1 = 5.95;
  box(2.3, 0.16, 2.9, F.holz, 4.82, ZY - 0.08, 0, HAUS);
  const gel = (a, b) => HAUS.add(stab(a, b, 0.035, F.holzD));
  [[VX0, 1.38], [4.8, 1.38], [VX1, 1.38], [VX1, 0.2], [VX1, -1.38], [VX0, -1.38]].forEach(([x, z]) => gel([x, ZY, z], [x, ZY + 1.0, z]));
  gel([VX0, ZY + 1.0, 1.38], [VX1, ZY + 1.0, 1.38]); gel([VX0, ZY + 0.5, 1.38], [VX1, ZY + 0.5, 1.38]); gel([VX1, ZY + 1.0, -1.38], [VX1, ZY + 1.0, 1.38]); gel([VX0, ZY + 1.0, -1.38], [VX1, ZY + 1.0, -1.38]);
  /* Ausguck: Geländer, Laterne, Fernrohr, Leiter */
  [[-3.4, 0.55], [-1.75, 0.55], [-0.1, 0.55], [-0.1, -1.38], [-3.4, -1.38]].forEach(([x, z]) => gel([x, AY, z], [x, AY + 0.9, z]));
  gel([-3.4, AY + 0.9, 0.55], [-0.1, AY + 0.9, 0.55]); gel([-0.1, AY + 0.9, -1.38], [-0.1, AY + 0.9, 0.55]); gel([-3.4, AY + 0.9, -1.38], [-3.4, AY + 0.9, 0.55]); gel([-3.4, AY + 0.9, -1.38], [-0.1, AY + 0.9, -1.38]);
  for (let k = 0; k < 7; k++) { const y = WY + 0.3 + k * 0.32; HAUS.add(stab([-0.35, y, 0.95], [0.05, y, 0.95], 0.025, F.holzD)); } HAUS.add(stab([-0.35, WY, 0.95], [-0.35, AY + 0.8, 0.6], 0.04, F.holzD)); HAUS.add(stab([0.05, WY, 0.95], [0.05, AY + 0.8, 0.6], 0.04, F.holzD));
  const fernrohr = new THREE.Group(); fernrohr.position.set(-2.4, AY, -0.6); HAUS.add(fernrohr); pick(fernrohr, { typ: 'geraet', id: 'fernrohr' });
  { [[0.3, 0], [-0.15, 0.26], [-0.15, -0.26]].forEach(([x, z]) => fernrohr.add(stab([x, 0.05, z], [0, 1.0, 0], 0.02, F.tinte)));
    const r = rcyl(0.07, 0.75, F.weiss, 0.02); r.rotation.z = Math.PI / 2 - 0.2; r.rotation.y = 0.9; r.position.set(0, 1.08, 0); fernrohr.add(r); const o = rcyl(0.09, 0.12, F.tinte, 0.02); o.rotation.copy(r.rotation); o.position.set(-0.24, 1.14, -0.32); fernrohr.add(o); }
  /* Werkstatt: Werkbank, Schaltbrett, Batteriekasten, Kiste, Pinnwand, Kabelrolle */
  const bank = new THREE.Group(); bank.position.set(-2.35, WY, -0.95); HAUS.add(bank);
  { const p = rbox(1.7, 0.07, 0.75, F.holzH, 0.02); p.position.y = 0.88; bank.add(p); [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]].forEach(([x, z]) => { const b = rbox(0.07, 0.86, 0.07, F.holzD, 0.01); b.position.set(x, 0.43, z); bank.add(b); }); }
  /* Schaltbrett an der Rückwand: Bild aus dem Zustand */
  const brettCv = document.createElement('canvas'); brettCv.width = 708; brettCv.height = 360; const brettTex = new THREE.CanvasTexture(brettCv); brettTex.colorSpace = THREE.SRGBColorSpace; brettTex.anisotropy = 4;
  const brettM = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.814), new THREE.MeshBasicMaterial({ map: brettTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); brettM.position.set(-1.35, WY + 1.45, -1.29); /* 2 cm vor der Trägerplatte (Vorderseite -1.31), sonst flackert es (z-fighting) */ HAUS.add(brettM);
  box(1.7, 0.9, 0.04, F.holzD, -1.35, WY + 1.45, -1.33, HAUS); pick(brettM, { typ: 'geraet', id: 'brett' });
  /* Batteriekasten auf der Werkbank: gelb, Sichtfenster, Füllstand (lila Anzeige), Thermometer, Deckel */
  const batG = new THREE.Group(); batG.position.set(-2.85, WY + 0.92, -1.0); HAUS.add(batG); pick(batG, { typ: 'geraet', id: 'batterie' });
  const batTex = canvasTex(256, 160, () => {}); const batCv = batTex.image;
  { const k = rbox(0.5, 0.3, 0.32, F.gelb, 0.03); k.position.y = 0.15; batG.add(k);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.22), new THREE.MeshBasicMaterial({ map: batTex })); f.position.set(0, 0.15, 0.172); f.userData.modell = false; batG.add(f); }
  const deckel = new THREE.Group(); deckel.position.set(0, 0.3, -0.16); batG.add(deckel); { const d = rbox(0.52, 0.04, 0.34, F.gelb, 0.015); d.position.set(0, 0.02, 0.17); deckel.add(d); }
  const zellenW = []; for (let i = 0; i < 4; i++) { const z = rcyl(0.035, 0.16, F.gelb, 0.01); z.rotation.z = Math.PI / 2; z.position.set(0, 0.26, -0.1 + i * 0.065); z.visible = false; batG.add(z); zellenW.push(z); }
  const fuellG = new THREE.Group(); fuellG.position.set(0.33, 0.16, 0.02); batG.add(fuellG);
  { const g = rbox(0.1, 0.26, 0.06, F.lila, 0.015); fuellG.add(g); const l = rbox(0.06, 0.2, 0.01, 0xe6eedf, 0.005); l.position.z = 0.03; fuellG.add(l); }
  const fuellBar = rbox(0.045, 0.18, 0.012, 0x203020, 0.004); fuellBar.position.set(0, -0.09, 0.037); fuellBar.geometry.translate(0, 0.09, 0); fuellG.add(fuellBar);
  const thermoW = new THREE.Group(); thermoW.position.set(-0.3, 0.17, 0.06); batG.add(thermoW);
  { const t = rbox(0.04, 0.26, 0.03, C.weiss, 0.01); thermoW.add(t); }
  const thermoS = rbox(0.016, 0.2, 0.012, F.rot, 0.004); thermoS.geometry.translate(0, 0.1, 0); thermoS.position.set(0, -0.11, 0.02); thermoW.add(thermoS);
  const rauchW = []; { const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }); for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), rm.clone()); b.visible = false; b.userData.modell = true; batG.add(b); rauchW.push({ m: b, p: i / 10 }); } }
  const kiste = new THREE.Group(); kiste.position.set(-1.1, WY, 0.45); kiste.rotation.y = 0.25; HAUS.add(kiste); pick(kiste, { typ: 'geraet', id: 'kiste' });
  { const k = rbox(0.8, 0.36, 0.5, F.holzD, 0.02); k.position.y = 0.18; kiste.add(k); [[F.gelb, -0.2, 0.05], [F.metall, 0.1, -0.1], [F.kupfer, 0.25, 0.1], [F.rot, -0.05, 0.12], [F.glas, 0.0, -0.05]].forEach(([c, x, z], i) => { const b = rbox(0.14, 0.08, 0.1, c, 0.02); b.position.set(x, 0.38 + (i % 2) * 0.03, z); b.rotation.y = i; kiste.add(b); }); }
  const pinnTex = canvasTex(320, 240, g => { g.fillStyle = '#b89a74'; g.fillRect(0, 0, 320, 240); g.fillStyle = '#fff'; g.save(); g.translate(30, 26); g.rotate(-0.03); g.fillRect(0, 0, 170, 130);
    g.strokeStyle = '#3f3c38'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 65); g.lineTo(30, 25); g.lineTo(70, 25); g.moveTo(95, 25); g.lineTo(140, 25); g.lineTo(140, 55); g.moveTo(140, 85); g.lineTo(140, 105); g.lineTo(30, 105); g.lineTo(30, 80); g.stroke();
    g.beginPath(); g.arc(140, 70, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(130, 60); g.lineTo(150, 80); g.moveTo(150, 60); g.lineTo(130, 80); g.stroke(); g.beginPath(); g.moveTo(70, 25); g.lineTo(92, 12); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(18, 65); g.lineTo(42, 65); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(23, 78); g.lineTo(37, 78); g.stroke(); g.restore();
    g.fillStyle = '#fbf6ef'; g.save(); g.translate(205, 120); g.rotate(0.06); g.fillRect(0, 0, 95, 100); g.strokeStyle = '#77716a'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(10, 16 + i * 14); g.lineTo(80 - (i % 3) * 12, 16 + i * 14); g.stroke(); } g.restore();
    [[115, 30], [250, 128], [45, 30]].forEach(([x, y]) => { g.fillStyle = '#de5a3c'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }); });
  const pinn = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.82), new THREE.MeshBasicMaterial({ map: pinnTex })); pinn.rotation.y = Math.PI / 2; pinn.position.set(-3.355, WY + 1.35, 0.35); HAUS.add(pinn); pick(pinn, { typ: 'geraet', id: 'pinnwand' });
  box(0.03, 0.88, 1.16, F.holzD, -3.39, WY + 1.35, 0.35, HAUS);
  const rolle = new THREE.Group(); rolle.position.set(-2.7, WY + 0.25, 0.85); HAUS.add(rolle); pick(rolle, { typ: 'geraet', id: 'kabelrolle' });
  { const t = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.08, 10, 24), toon({ color: F.mech })); t.rotation.y = 0.4; rolle.add(t); [-0.12, 0.12].forEach(z => { const s = rcyl(0.26, 0.03, F.holzD, 0.01); s.rotation.x = Math.PI / 2; s.position.z = z; s.rotation.y = 0; rolle.add(s); }); rolle.rotation.y = 0.4; }
  /* Wohnraum: Hängematte, Tisch, Regal */
  { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector3(0.5 + u * 2.6, ZY + 1.1 - Math.sin(u * Math.PI) * 0.55, -1.0 + u * 0.15)); } const c = new THREE.CatmullRomCurve3(pts);
    const hm = new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.18, 8), toon({ color: F.rot })); hm.scale.set(1, 1, 1); hm.castShadow = true; HAUS.add(hm); HAUS.add(stab([0.3, ZY + 1.5, -1.25], [0.5, ZY + 1.1, -1.0], 0.012, F.tinte)); HAUS.add(stab([3.3, ZY + 1.5, -1.25], [3.1, ZY + 1.1, -0.85], 0.012, F.tinte)); }
  const tisch = new THREE.Group(); tisch.position.set(1.6, ZY, 0.3); HAUS.add(tisch);
  { const p = rcyl(0.42, 0.05, F.holzH, 0.02); p.position.y = 0.6; tisch.add(p); const b = rcyl(0.05, 0.6, F.holzD, 0.01); tisch.add(b); const f = rcyl(0.25, 0.04, F.holzD, 0.01); tisch.add(f); }
  const regal = new THREE.Group(); regal.position.set(3.2, ZY, -1.05); HAUS.add(regal);
  { [0.35, 0.85, 1.35].forEach(y => { const b = rbox(0.6, 0.04, 0.3, F.holzH, 0.01); b.position.y = y; regal.add(b); }); [-0.29, 0.29].forEach(x => { const s = rbox(0.03, 1.4, 0.3, F.holzD, 0.01); s.position.set(x, 0.7, 0); regal.add(s); });
    [[F.rot, -0.15], [F.blau, -0.05], [F.gelb, 0.05]].forEach(([c, x], i) => { const b = rbox(0.07, 0.3, 0.22, c, 0.01); b.position.set(x, 1.02, 0); b.rotation.z = i === 2 ? 0.2 : 0; regal.add(b); }); }

  /* ---------- Lampen */
  const LW = {}; const pointL = [];
  function lampeBauen(id, x, y, z, art) { const g = new THREE.Group(); g.position.set(x, y, z); HAUS.add(g); pick(g, { typ: 'geraet', id });
    if (art === 'haengend') { g.add(stab([0, 0, 0], [0, 0.55, 0], 0.01, F.tinte)); const sch = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 20, 1, true), toon({ color: F.weiss, side: THREE.DoubleSide })); sch.position.y = 0.06; g.add(sch); }
    if (art === 'laterne') { g.add(stab([0, -0.95, 0], [0, 0.35, 0], 0.03, F.holzD)); g.add(stab([0, 0.35, 0], [0, 0.35, 0.25], 0.02, F.holzD)); const r = rbox(0.18, 0.04, 0.18, F.tinte, 0.01); r.position.set(0, 0.24, 0.25); g.add(r);
      const r2 = r.clone(); r2.position.y = -0.02; g.add(r2); [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]].forEach(([a, b]) => g.add(stab([a, -0.02, 0.25 + b], [a, 0.24, 0.25 + b], 0.008, F.tinte))); }
    const off = art === 'laterne' ? [0, 0.1, 0.25] : [0, -0.06, 0];
    const fass = rcyl(0.035, 0.05, F.metall, 0.01); fass.position.set(off[0], off[1] + 0.05, off[2]); g.add(fass);
    const bm = new THREE.MeshBasicMaterial({ color: F.glas }); const birne = new THREE.Mesh(new THREE.SphereGeometry(0.065, 18, 12), bm); birne.position.set(...off); g.add(birne);
    const sc = schein(0.9); sc.position.set(...off); g.add(sc);
    const pl = new THREE.PointLight(0xffd9a0, 0, 7, 1.6); pl.position.set(off[0], off[1] - 0.05, off[2]); g.add(pl); pointL.push(pl);
    LW[id] = { g, birne, bm, sc, pl }; }
  lampeBauen('lw', -1.6, AY - 0.62, 0.1, 'haengend'); lampeBauen('lz', 1.9, ZY + 2.05, -0.1, 'haengend'); lampeBauen('la', -0.55, AY + 0.95, 0.35, 'laterne');
  /* Lichterkette am Geländer der Veranda */
  const KW = []; const kettePts = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20; kettePts.push(new THREE.Vector3(VX0 + 0.05 + u * (VX1 - VX0 - 0.1), ZY + 1.0 - Math.sin(u * Math.PI * 5) ** 2 * 0.0 - Math.sin(u * Math.PI) * 0.12 - 0.04, 1.42)); }
  HAUS.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kettePts), 60, 0.008, 4), mat(F.tinte)));
  const ketteLicht = new THREE.PointLight(0xffd9a0, 0, 6, 1.6); ketteLicht.position.set(4.8, ZY + 0.8, 1.7); HAUS.add(ketteLicht); pointL.push(ketteLicht);
  M.KETTE.forEach((id, i) => { const u = (i + 0.5) / 5, x = VX0 + 0.05 + u * (VX1 - VX0 - 0.1), y = ZY + 1.0 - Math.sin(u * Math.PI) * 0.12 - 0.1; const g = new THREE.Group(); g.position.set(x, y, 1.42); HAUS.add(g); pick(g, { typ: 'kette', id });
    const bm = new THREE.MeshBasicMaterial({ color: F.glas }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), bm); b.scale.set(1, 1.4, 1); b.position.y = -0.05; g.add(b); const f = rcyl(0.025, 0.04, F.mech, 0.005); f.position.y = -0.005; g.add(f);
    const sc = schein(0.55); sc.position.y = -0.05; g.add(sc); KW.push({ id, g, b, bm, sc }); });
  /* Klingel über der Tür, außen */
  const klingel = new THREE.Group(); klingel.position.set(3.76, ZY + 2.05, 0); HAUS.add(klingel); pick(klingel, { typ: 'geraet', id: 'klingel' });
  const schale = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon({ color: F.metall, side: THREE.DoubleSide })); schale.rotation.z = -Math.PI / 2; klingel.add(schale);
  const kloeppel = new THREE.Group(); klingel.add(kloeppel); kloeppel.add(stab([0.02, -0.18, 0], [0.12, -0.04, 0], 0.012, F.tinte)); { const k = kugel(0.025, F.tinte); k.position.set(0.12, -0.04, 0); kloeppel.add(k); }
  /* Strickleiter und Taster */
  { const x0 = 5.15, z0 = 1.45; [-0.18, 0.18].forEach(d => scene.add(stab([x0 + d, ZY, z0], [x0 + d, 0.05, z0 + 0.25], 0.018, F.holzH))); for (let y = 0.3; y < ZY; y += 0.33) { const u = y / ZY; scene.add(stab([x0 - 0.18, y, z0 + 0.25 * (1 - u)], [x0 + 0.18, y, z0 + 0.25 * (1 - u)], 0.025, F.holzD)); } }
  const TW = {};
  function tasterBauen(id, x, y, z, ry, parent = scene) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); pick(g, { typ: 'taster', id });
    const p = rbox(0.12, 0.16, 0.04, C.weiss, 0.015); g.add(p); const k = rcyl(0.035, 0.04, F.blau, 0.01); k.rotation.x = Math.PI / 2; k.position.z = 0.03; g.add(k); TW[id] = { g, k }; return g; }
  scene.add(stab([5.9, 0, 1.95], [5.9, 1.0, 1.95], 0.05, F.holzD)); tasterBauen('tu', 5.9, 1.05, 2.0, 0);
  tasterBauen('to', 3.72, ZY + 1.05, 0.75, Math.PI / 2, HAUS);
  tasterBauen('tg', 3.2, ZY + 0.2, -0.86, 0, HAUS); TW.tg.g.scale.setScalar(0.7);
  /* Seilbahn: Motor mit Seilrolle an der Veranda, Seil zur Birke, Korb mit Apfel */
  const motorG = new THREE.Group(); motorG.position.set(5.55, ZY + 0.25, -0.6); HAUS.add(motorG); pick(motorG, { typ: 'geraet', id: 'motor' });
  { const k = rbox(0.4, 0.34, 0.3, F.metall, 0.04); k.position.y = 0.17; motorG.add(k); motorG.add(stab([0.2, 0.17, 0], [0.4, 0.17, 0], 0.03, F.tinte)); }
  const rolleS = new THREE.Group(); rolleS.position.set(5.85, ZY + 0.72, -0.6); HAUS.add(rolleS); { const r = rcyl(0.14, 0.06, F.tinte, 0.01); r.rotation.x = Math.PI / 2; rolleS.add(r); rolleS.add(stab([0, 0, -0.04], [0.12, 0, -0.04], 0.012, F.weiss)); }
  HAUS.add(stab([5.75, ZY + 0.42, -0.6], [5.85, ZY + 0.62, -0.6], 0.02, F.tinte));
  const SA = new THREE.Vector3(5.95, ZY + 0.86, -0.6), SB = new THREE.Vector3(BX - 0.35, 4.45, BZ);
  const seilPunkt = (u, out) => out.copy(SA).lerp(SB, u).add(new THREE.Vector3(0, -Math.sin(u * Math.PI) * 0.45, 0));
  { const pts = []; for (let i = 0; i <= 30; i++) pts.push(seilPunkt(i / 30, new THREE.Vector3())); scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.015, 5), mat(F.tinte))); }
  /* Ein Eichhörnchen als schlichte Silhouette (ohne Gesicht), läuft ab und zu über das Seil, nur wenn die Zeit läuft */
  const hoernchen = new THREE.Group(); hoernchen.visible = false; scene.add(hoernchen);
  { const fell = 0xa8763e; const k = kugel(0.07, fell); k.scale.set(1.5, 0.9, 0.8); hoernchen.add(k); const kp = kugel(0.045, fell); kp.position.set(0.1, 0.05, 0); hoernchen.add(kp);
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.035, 8, 16, Math.PI * 1.3), toon({ color: fell })); sw.position.set(-0.12, 0.08, 0); sw.rotation.z = -0.4; hoernchen.add(sw);
    [[0.06, -0.05], [-0.05, -0.05]].forEach(([x, y]) => { const b = rbox(0.02, 0.05, 0.02, fell, 0.008); b.position.set(x, y, 0); hoernchen.add(b); }); }
  const hoern = { t: 8, u: -1 };
  const korb = new THREE.Group(); scene.add(korb); pick(korb, { typ: 'geraet', id: 'korb' });
  { const k = rbox(0.42, 0.26, 0.32, F.holzH, 0.04); k.position.y = -0.62; korb.add(k); korb.add(stab([-0.18, -0.5, 0], [0, 0, 0], 0.012, F.tinte)); korb.add(stab([0.18, -0.5, 0], [0, 0, 0], 0.012, F.tinte)); const r = rcyl(0.05, 0.03, F.tinte, 0.01); r.rotation.x = Math.PI / 2; korb.add(r);
    const ap = kugel(0.09, F.rot); ap.position.set(0.05, -0.43, 0); korb.add(ap); korb.add(stab([0.05, -0.35, 0], [0.07, -0.3, 0], 0.01, F.holzD)); }
  /* Hauptschalter an der Veranda und Taster am Korb */
  const SWW = {};
  function schalterBauen(id, x, y, z, ry, parent = HAUS) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); pick(g, { typ: 'schalter', id });
    const p = rbox(0.14, 0.18, 0.04, C.weiss, 0.015); g.add(p); const h = new THREE.Group(); h.position.z = 0.03; g.add(h); const hb = stab([0, 0, 0], [0, 0.08, 0.02], 0.012, F.kupfer); h.add(hb); const kk = kugel(0.022, F.tinte); kk.position.set(0, 0.08, 0.02); h.add(kk);
    SWW[id] = { g, h }; return g; }
  schalterBauen('hs', VX1 - 0.03, ZY + 0.85, -1.15, Math.PI / 2);
  tasterBauen('kt', VX1 - 0.03, ZY + 0.85, -0.2, Math.PI / 2, HAUS);
  /* Plätze für Schalter und Taster aus der Kiste: dort erscheinen sie im Baumhaus */
  const PLATZ_W = { p1: [-0.2, WY + 1.3, -1.31, 0], p2: [0.75, ZY + 1.2, -1.31, 0], p3: [-0.12, AY + 0.55, 0.0, -Math.PI / 2], p4: [0.75, WY + 1.25, 1.2, 0], p5: [3.56, ZY + 1.2, -0.75, -Math.PI / 2], p6: [VX1 - 0.03, ZY + 0.85, 1.1, Math.PI / 2], p7: [VX1 - 0.03, ZY + 0.85, -0.65, Math.PI / 2] };
  const platzW = {};
  /* ---------- Fundstücke */
  const FUND_W = { schluessel: [3.9, 0.06, 7.6], muenze: [-5.6, 0.33, 4.8], nagel: [-2.0, WY + 0.95, -0.8], alu: [1.65, ZY + 0.66, 0.35], bleistift: [3.15, ZY + 0.9, -1.0], stiefel: [-7.3, 0.14, 1.2],
    murmel: [1.4, 0.07, 8.6], loeffel: [-4.5, 0.33, 5.2], stock: [7.2, 0.05, 4.8], kastanie: [-1.3, 0.07, 1.4] };
  const fundW = {};
  M.FUNDE.forEach(f => { const [x, y, z] = FUND_W[f.id]; const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); pick(g, { typ: 'fund', id: f.id }); let m;
    if (f.id === 'schluessel') { m = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 14), toon({ color: F.metall })); r.rotation.x = Math.PI / 2; m.add(r); const s = rbox(0.16, 0.02, 0.03, F.metall, 0.005); s.position.x = 0.13; m.add(s); }
    else if (f.id === 'muenze') { m = rcyl(0.06, 0.015, F.kupfer, 0.005); }
    else if (f.id === 'nagel') { m = stab([0, 0.01, 0], [0.2, 0.01, 0.05], 0.01, F.metall); }
    else if (f.id === 'alu') { m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), toon({ color: F.metall })); }
    else if (f.id === 'bleistift') { m = stab([0, 0.01, 0], [0.22, 0.01, 0.03], 0.012, F.gelb); }
    else if (f.id === 'stiefel') { m = new THREE.Group(); const s = rbox(0.14, 0.34, 0.14, F.mech, 0.04); s.position.y = 0.17; m.add(s); const fu = rbox(0.26, 0.1, 0.14, F.mech, 0.04); fu.position.set(0.06, 0.05, 0); m.add(fu); }
    else if (f.id === 'murmel') { m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), mat(C.glas, 'glas')); }
    else if (f.id === 'loeffel') { m = new THREE.Group(); const k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), toon({ color: C.weiss })); k.scale.set(1, 0.4, 1.3); m.add(k); const st = stab([0, 0.01, 0.05], [0, 0.03, 0.22], 0.012, C.weiss); m.add(st); }
    else if (f.id === 'stock') { m = stab([0, 0.03, 0], [0.6, 0.03, 0.12], 0.025, F.holzD); }
    else { m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), toon({ color: F.erde })); }
    g.add(m); const hit = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial()); hit.visible = false; g.add(hit);
    /* kleiner Glanz, damit man es findet */
    const gl = schein(0.5); gl.position.y = 0.1; gl.material.opacity = 0.0; g.add(gl); fundW[f.id] = { g, gl }; });
  /* ---------- Fotopunkte: Polaroids an einer Schnur, je Foto eins (stadt/polaroid.js) */
  const FOTO_W = { batterie: [-2.8, WY + 1.7, -0.7], laterne: [-0.95, AY + 1.25, 0.4], kette: [5.2, ZY + 1.25, 1.55], schalter: [-0.15, WY + 2.12, -1.27], sicherung: [-2.75, WY + 2.12, -1.27],
    kabelrolle: [-2.35, WY + 0.75, 1.05], klingel: [5.45, ZY + 0.4, 1.75], tuer: [3.1, ZY + 1.6, 0.25], motor: [5.4, ZY + 0.95, -0.95], pinnwand: [-3.3, WY + 2.14, 0.35], fernrohr: [-2.0, AY + 1.45, -0.4] };
  /* An Wänden hängen die Schnüre fest (Winkel um y), sonst drehen sie sich zur Kamera und stechen durch die Wand (das flackerte über dem Schaltbrett).
     Schalter und Sicherung hängen neben dem Schaltbrett, nicht davor. */
  const FOTO_R = { schalter: 0, sicherung: 0, pinnwand: Math.PI / 2 };
  const labels = $('#labels');
  const pol = polaroids(THREE, { orte: FOTO_W, richtung: FOTO_R, fotos: FOTOS, basis: '', labels, farben: { schnur: F.holzD }, groesse: 0.26,
    oeffne: (ort, n) => fotos.oeffne(ort, fotosVon(ort).findIndex(f => f.n === n)), gesehen: (ort, n) => fotos.istGesehen(ort, n), geaendert: () => { dirty = 1; } });
  scene.add(pol.gruppe);
  /* Glühwürmchen und fallende Blätter */
  const gluehw = (() => { const n = 34, p = new Float32Array(n * 3), D = []; for (let i = 0; i < n; i++) D.push({ x: -8 + Math.random() * 18, y: 0.4 + Math.random() * 2.2, z: -4 + Math.random() * 12, ph: Math.random() * 9 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.PointsMaterial({ color: F.licht, size: 5, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const o = new THREE.Points(g, m); o.userData.modell = true; scene.add(o); return { o, D, p }; })();
  const blaetter = []; for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), toon({ color: i % 3 ? F.laubH : F.erde, side: THREE.DoubleSide })); b.visible = false; scene.add(b); blaetter.push({ b, t: Math.random() * 10, x: 0, z: 0, y: 0 }); }

  /* ================================================================ Kamera */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 3; ctl.maxDistance = 28; ctl.maxPolarAngle = 1.40; ctl.minPolarAngle = 0.35;
  ctl.minAzimuthAngle = -1.31; ctl.maxAzimuthAngle = 1.31; ctl.enablePan = false;
  const BLICK = { total: [[8, 8.5, 20], [2.4, 3.8, 0]], werkstatt: [[-1.4, 4.7, 4.3], [-1.6, 4.0, -0.7]], wohnraum: [[2.4, 5.2, 4.6], [1.9, 4.4, -0.5]], ausguck: [[-1.0, 7.6, 4.0], [-1.6, 6.0, -0.4]],
    veranda: [[6.4, 5.4, 5.8], [4.7, 4.4, 0.5]], tuer: [[2.2, 5.0, 3.2], [3.5, 4.5, 0.2]], leiter: [[8.5, 3.6, 8.5], [5.3, 2.0, 1.4]], seilbahn: [[10.2, 6.6, 10.0], [10.2, 4.0, -0.5]], garten: [[3.5, 7.5, 17], [0, 0.4, 4]],
    dach: [[3.0, 9.0, 4.8], [2.2, 6.4, -0.8]], fernrohr: [[-1.2, AY + 1.6, 1.2], [-12, 8, -30]], brett: [[-1.35, 4.5, 1.9], [-1.35, 4.45, -1.3]], batterie: [[-2.4, 4.6, 1.2], [-2.8, 4.0, -1.0]] };
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, dur, fn, done }); };
  let flugAktiv = false;
  function kameraFlug(name, dur = 0.9) { const b = BLICK[name] || name; const p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...b[0]), t1 = new THREE.Vector3(...b[1]);
    ctl.maxDistance = Math.max(28, p1.distanceTo(t1) + 1); ctl.enabled = false; flugAktiv = true;
    tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); ctl.target.lerpVectors(t0, t1, k); cam.lookAt(ctl.target); }, () => { flugAktiv = false; ctl.enabled = true; const az = Math.atan2(cam.position.x - ctl.target.x, cam.position.z - ctl.target.z);
      if (az < ctl.minAzimuthAngle || az > ctl.maxAzimuthAngle) { ctl.minAzimuthAngle = -Math.PI; ctl.maxAzimuthAngle = Math.PI; } else { ctl.minAzimuthAngle = -1.31; ctl.maxAzimuthAngle = 1.31; } ctl.update(); }); }
  cam.position.set(...BLICK.total[0]); ctl.target.set(...BLICK.total[1]); ctl.update();
  ctl.addEventListener('change', () => { dirty = 1; });

  /* ================================================================ Zustand der Welt aus dem Netz */
  let brettBildDirty = true;
  function brettBild() { const g = brettCv.getContext('2d'), s = brettCv.width / M.BW, S = app.S; g.setTransform(s, 0, 0, s, 0, 0);
    g.fillStyle = '#f1ebe3'; g.fillRect(0, 0, M.BW, M.BH); g.strokeStyle = '#3f3c38'; g.lineWidth = 6; g.strokeRect(3, 3, M.BW - 6, M.BH - 6);
    g.fillStyle = '#c98a4b'; [M.SCHIENE.o, M.SCHIENE.u].forEach(y => { g.fillRect(M.SCHIENE.x0, y - 8, M.SCHIENE.x1 - M.SCHIENE.x0, 16); });
    M.FELDER.forEach(f => { const y = M.REIHE[f.r]; if (f.typ === 'platz' && !S.platz[f.id]) { g.strokeStyle = 'rgba(90,86,80,.5)'; g.lineWidth = 3; g.setLineDash([8, 8]); g.strokeRect(f.x - 35, y - 49, 70, 98); g.setLineDash([]); return; }
      g.fillStyle = f.typ === 'quelle' ? '#f6bd3b' : '#fbf6ef'; g.strokeStyle = '#3f3c38'; g.lineWidth = 3; g.beginPath(); g.roundRect(f.x - 35, y - 49, 70, 98, 12); g.fill(); g.stroke();
      if (f.typ === 'lampe' || f.typ === 'kette') { const h = app.anz.lampe[f.id].x; g.fillStyle = h > 0.05 ? '#ffd457' : '#d8e6f0'; g.beginPath(); g.arc(f.x, y - 12, f.typ === 'lampe' ? 18 : 13, 0, 7); g.fill(); g.stroke(); }
      else if (f.typ === 'motor' || f.typ === 'klingel') { g.fillStyle = '#b8bcc4'; g.beginPath(); g.arc(f.x, y - 8, 20, 0, 7); g.fill(); g.stroke(); }
      else if (f.typ === 'spule' && S.spule) { g.fillStyle = '#c98a4b'; g.fillRect(f.x - 20, y - 30, 40, 36); }
      else if (f.typ === 'taster' || (S.platz[f.id] && S.platz[f.id].typ === 'taster')) { g.fillStyle = '#4a97f2'; g.beginPath(); g.arc(f.x, y - 14, 10, 0, 7); g.fill(); }
      else if (f.typ === 'schalter' || S.platz[f.id]) { g.strokeStyle = '#c98a4b'; g.lineWidth = 7; g.beginPath(); g.moveTo(f.x - 18, y); g.lineTo(f.x + 18, M.zuIst(S, f.id) ? y : y - 22); g.stroke(); } });
    g.lineWidth = 7; g.lineCap = 'round'; S.kabel.forEach(k => { const a = M.KLEMMEN[k.a], b = M.KLEMMEN[k.b], d = Math.hypot(b.x - a.x, b.y - a.y), sag = Math.min(70, 14 + d * 0.16), w = app.hitze[k.id] || 0;
      g.strokeStyle = w > 0.05 ? (w > 0.5 ? '#ffd457' : '#e9602b') : '#5a5650'; g.beginPath(); g.moveTo(a.x, a.y); g.bezierCurveTo(a.x + (b.x - a.x) * 0.22, a.y + sag, b.x - (b.x - a.x) * 0.22, b.y + sag, b.x, b.y); g.stroke(); });
    brettTex.needsUpdate = true; }
  function batBild() { const g = batCv.getContext('2d'), S = app.S; g.fillStyle = '#fbf6ef'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#3f3c38'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 154);
    for (let i = 0; i < 4; i++) { const da = !S.block && !S.notaus && i < S.zellen; g.fillStyle = da ? '#f6bd3b' : '#f1ebe3'; g.fillRect(24, 16 + i * 22, 150, 16); g.lineWidth = 2; g.strokeRect(24, 16 + i * 22, 150, 16); }
    g.fillStyle = '#3f3c38'; g.font = '800 26px Figtree, sans-serif'; g.fillText(S.block ? 'Block 9 V' : (S.notaus ? 0 : S.zellen) + ' × 1,5 V', 22, 140); batTex.needsUpdate = true; }
  const welt = {
    aenderung() { brettBildDirty = true; batBild(); dirty = 1;
      /* Plätze in der Welt */
      M.PLAETZE.forEach(p => { const t = app.S.platz[p], w = platzW[p];
        if (t && (!w || w.typ !== t.typ)) { if (w) w.g.parent.remove(w.g); const [x, y, z, ry] = PLATZ_W[p]; const g = t.typ === 'schalter' ? schalterBauen(p, x, y, z, ry) : tasterBauen(p, x, y, z, ry, HAUS); platzW[p] = { g, typ: t.typ }; if (!RM) { g.scale.setScalar(0.01); tween(0.4, e => g.scale.setScalar(Math.max(0.01, ease(e)))); } }
        if (!t && w) { w.g.parent.remove(w.g); const i = pickbar.indexOf(w.g); if (i >= 0) pickbar.splice(i, 1); delete platzW[p]; delete SWW[p]; delete TW[p]; } });
      spuleW.visible = !!app.S.spule; kernW.visible = !!(app.S.spule && app.S.spule.kern); if (app.S.spule) { kernW.material = toon({ color: app.S.spule.kern === 'holz' ? F.holz : F.metall }); spuleK.scale.set(1, 0.6 + app.S.spule.n / 120 * 0.7, 1); }
      M.FUNDE.forEach(f => { fundW[f.id].g.visible = !SP.funde?.[f.id]; }); }
  };
  welt.aenderung();

  /* ================================================================ Tageszeit */
  let stunde = SP.stunde ?? 19, zeitLaeuft = false;
  const uhrR = $('#uhr-r');
  function himmel() { const h = stunde % 24; const el = Math.sin(Math.PI * (h - 5.5) / 16);   /* Sommer: Aufgang 5:30, Untergang 21:30 */
    const tag = sm(-0.05, 0.25, el), daemm = Math.max(0, 1 - Math.abs(el) / 0.22) * (el > -0.2 ? 1 : 0);
    const az = Math.PI * (h - 13.5) / 10; sun.position.set(-Math.sin(az) * 45, 5 + Math.max(0, el) * 50, 30 * Math.cos(az) + 10); sun.target.position.set(1, 0, 0);
    sun.intensity = 1.6 * tag; hemi.intensity = 0.42 + 1.18 * tag; hemi.color.setHex(tag > 0.5 ? 0xffffff : 0xc6d4f0); hemi.groundColor.setHex(tag > 0.5 ? 0xe8e0d2 : 0x6b6880);
    const nacht = 1 - tag; HIMMEL.setHex(0x2b2838).lerp(new THREE.Color(0xd6e3f3), tag).lerp(new THREE.Color(0xf6bd3b), daemm * 0.35); scene.fog.color.copy(HIMMEL);
    sterne.material.opacity = sm(0.5, 0.95, nacht); mond.material.opacity = sm(0.5, 0.9, nacht); gluehw.o.material.opacity = sm(0.6, 0.95, nacht);
    fensterH.forEach((f, i) => f.material.color.setHex(nacht > 0.6 && (i % 3) ? 0xffd457 : 0x5a5650));
    welt.nacht = nacht; welt.tag = tag; dirty = 1; }
  function zeitAnzeige() { $('#uhr-t').textContent = uhrText(stunde); if (Math.abs(+uhrR.value - stunde) > 0.2 && !uhrZieht) { uhrR.value = stunde; uhrR.dispatchEvent(new Event('sync')); } const pz = $('#p-uhr'); if (pz) pz.textContent = uhrText(stunde); }
  let uhrZieht = false;
  uhrR.addEventListener('input', () => { uhrZieht = true; stunde = +uhrR.value; verstellt = true; himmel(); zeitAnzeige(); setTimeout(() => uhrZieht = false, 200); });
  let verstellt = false;
  const zeitKnopf = () => { ['#b-zeit', '#p-zeit'].forEach(s => { const b = $(s); if (b) { b.classList.toggle('on', zeitLaeuft); b.setAttribute('aria-pressed', zeitLaeuft); } }); };
  $('#b-zeit').onclick = () => { zeitLaeuft = !zeitLaeuft; zeitKnopf(); };
  window.SIM?.reglerIn($('#l-uhr'));
  himmel(); zeitAnzeige();

  /* ================================================================ Karte zum Gegenstand */
  const ortEl = $('#ort'); let ortId = null;
  const GER = {
    lw: { name: 'Lampe Werkstatt', blick: 'werkstatt', platz: 'p1', bereich: 'licht', foto: null }, lz: { name: 'Lampe Wohnraum', blick: 'wohnraum', platz: 'p2', bereich: 'licht' }, la: { name: 'Laterne im Ausguck', blick: 'ausguck', platz: 'p3', bereich: 'licht', foto: 'laterne' },
    kette: { name: 'Lichterkette', blick: 'veranda', bereich: 'kette', foto: 'kette' }, klingel: { name: 'Klingel', blick: 'tuer', bereich: 'tuer', foto: 'klingel' }, tuer: { name: 'Tür mit Türschloss', blick: 'tuer', bereich: 'tuer', foto: 'tuer' },
    motor: { name: 'Seilbahn-Motor', blick: 'veranda', bereich: 'bahn', foto: 'motor' }, korb: { name: 'Korb der Seilbahn', blick: 'seilbahn', bereich: 'bahn', foto: 'motor' }, batterie: { name: 'Batteriekasten', blick: 'batterie', bereich: 'quelle', foto: 'batterie' },
    brett: { name: 'Schaltbrett', blick: 'brett', bereich: 'alle', foto: 'schalter' }, pinnwand: { name: 'Pinnwand mit Schaltplan', blick: 'werkstatt', bereich: 'licht', foto: 'pinnwand' }, fernrohr: { name: 'Fernrohr', blick: 'ausguck', foto: 'fernrohr' },
    kabelrolle: { name: 'Kabelrolle', blick: 'werkstatt', foto: 'kabelrolle' }, kiste: { name: 'Bauteilkiste', blick: 'werkstatt', bereich: 'alle' }, solar: { name: 'Solarzelle', blick: 'dach' },
    tu: { name: 'Taster unten am Stamm', blick: 'leiter', bereich: 'tuer', foto: 'klingel' }, to: { name: 'Taster oben an der Tür', blick: 'tuer', bereich: 'tuer', foto: 'klingel' }, tg: { name: 'Ein Astloch unter dem Regal', blick: 'wohnraum', bereich: 'tuer' },
    kt: { name: 'Taster am Korb', blick: 'veranda', bereich: 'bahn', foto: 'motor' }, hs: { name: 'Hauptschalter Veranda', blick: 'veranda', bereich: 'bahn' } };
  M.PLAETZE.forEach(p => GER[p] = { name: M.FELD[p].name, blick: { p1: 'werkstatt', p2: 'wohnraum', p3: 'ausguck', p4: 'werkstatt', p5: 'tuer', p6: 'veranda', p7: 'veranda' }[p], bereich: M.FELD[p].b });
  const lampText = id => { const L = app.S.lampe[id], r = app.R.lampe[id]; if (L.kaputt) return 'durchgebrannt'; if (L.locker) return 'herausgedreht'; if (r.h >= 1.3) return 'leuchtet viel zu hell'; if (r.h >= 0.9) return 'leuchtet hell'; if (r.h >= M.GLIMMT) return 'leuchtet schwach'; if (r.h >= M.DUNKEL) return 'glimmt nur'; return 'aus'; };
  function zustand(id) { const S = app.S, R = app.R;
    if (M.LAMPEN.includes(id) || M.KETTE.includes(id)) return lampText(id) + (M.FELD[id].typ === 'kette' ? '' : '');
    if (id === 'kette') return M.KETTE.map(k => M.FELD[k].name + ': ' + lampText(k)).join(' · ');
    if (id === 'klingel') return R.klingel.laeutet ? 'läutet' : R.klingel.klickt ? 'klickt nur leise' : 'still';
    if (id === 'tuer') return (R.riegel.offen ? 'Riegel offen' : R.riegel.zuckt ? 'Riegel zuckt, bleibt aber zu' : 'Riegel zu') + ' · ' + (S.spule ? 'Spule mit ' + S.spule.n + ' Windungen, ' + (S.spule.kern === 'eisen' ? 'Eisenkern' : S.spule.kern === 'holz' ? 'Holzkern' : 'ohne Kern') : 'noch keine Spule eingebaut');
    if (id === 'motor' || id === 'korb') return R.motor.dreht ? 'fährt ' + (Math.abs(R.motor.dreht) > 0.85 ? 'zügig' : 'langsam') + (R.motor.dreht < 0 ? ', rückwärts' : '') : R.motor.brummt ? 'brummt, bewegt sich aber nicht' : 'steht still';
    if (id === 'batterie') return S.block ? 'Blockbatterie 9 V' : S.notaus ? 'Not-Aus: Die Zellen sind herausgesprungen' : S.zellen + ' Zellen, ' + M.fmtV(S.zellen * 1.5) + ' · Füllstand ' + Math.round(S.soc * 100) + ' %';
    if (id === 'solar') return welt.tag > 0.3 && stunde % 24 >= 8 && stunde % 24 < 18 ? 'lädt die Batterie' : 'lädt gerade nicht';
    if (id === 'hs' || (S.platz[id] && S.platz[id].typ === 'schalter')) return M.zuIst(S, id) ? 'zu (an)' : 'offen (aus)';
    if (M.FTASTER.includes(id) || (S.platz[id] && S.platz[id].typ === 'taster')) return app.druck.has(id) ? 'gedrückt' : 'nicht gedrückt';
    if (id === 'brett') return S.kabel.length + ' Kabel verlegt'; if (id === 'kiste') return 'Schalter, Taster, Sicherungen, Spulen und mehr';
    if (id === 'pinnwand') return 'Plan für den Ausguck: Quelle, Schalter, Lampe'; if (id === 'fernrohr') return 'Blick bis zum Strommast'; if (id === 'kabelrolle') return 'Kabel: innen Kupfer, außen Kunststoff'; return ''; }
  function zeigeOrt(id, sub) { ortId = id; const g = GER[id] || { name: id }; const S = app.S; let b = '';
    const knopf = (t, a, cls = 'btn soft') => '<button type="button" class="' + cls + '" data-a="' + a + '">' + t + '</button>';
    if (M.LAMPEN.includes(id)) { b += knopf(S.lampe[id].locker ? 'Lämpchen eindrehen' : 'Lämpchen herausdrehen', 'dreh'); if (S.lampe[id].kaputt) b += knopf('Lämpchen ersetzen', 'ersetz'); if (S.platz[g.platz] && S.platz[g.platz].typ === 'schalter') b += knopf('Schalter umlegen', 'schalt:' + g.platz); }
    if (id === 'kette') { const k = sub || 'k3'; b += knopf((S.lampe[k].locker ? 'Eindrehen: ' : 'Herausdrehen: ') + M.FELD[k].name, 'drehK:' + k); if (S.lampe[k].kaputt) b += knopf('Ersetzen: ' + M.FELD[k].name, 'ersetzK:' + k); }
    if (M.FTASTER.includes(id) || (S.platz[id] && S.platz[id].typ === 'taster')) b += '<button type="button" class="btn" data-halt="' + id + '">Drücken und halten</button>';
    if (id === 'hs' || (S.platz[id] && S.platz[id].typ === 'schalter')) b += knopf('Umlegen', 'schalt:' + id, 'btn');
    if (id === 'tuer' && app.R.riegel.offen) b += knopf(tuerAuf ? 'Tür schließen' : 'Tür öffnen', 'tuer');
    if (id === 'korb') b += knopf('Fundstück in den Korb legen', 'korb');
    if (id === 'fernrohr') b += knopf('Durchschauen', 'fern');
    if (id === 'pinnwand') b += knopf('Plan ansehen', 'plan');
    if (g.bereich) b += knopf('Zum Schaltbrett', 'brett');
    if (g.foto) b += knopf('Foto ansehen', 'foto');
    ortEl.innerHTML = '<button type="button" class="zur x" data-a="zu">Schließen</button><h3 id="ort-h">' + esc(id === 'kette' && sub ? 'Lichterkette · ' + M.FELD[sub].name : g.name) + '</h3><p class="zu" id="ort-z">' + esc(zustand(sub || id)) + '</p>' + (id === 'pinnwand' ? '<div id="ort-plan" hidden>' + PLAN_PIN + '</div>' : '') + '<div class="row">' + b + '</div>';
    ortEl.hidden = false; document.body.classList.add('ort-offen'); ortEl.dataset.sub = sub || '';
    ortEl.querySelectorAll('[data-halt]').forEach(h => { const id2 = h.dataset.halt; const an = e => { e.preventDefault(); app.drueck(id2, true); h.classList.add('on'); }, aus = () => { app.drueck(id2, false); h.classList.remove('on'); };
      h.addEventListener('pointerdown', an); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => h.addEventListener(ev, aus)); h.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) an(e); }); h.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') aus(); }); }); }
  ortEl.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = ortId, g = GER[id] || {};
    if (a === 'zu') { ortEl.hidden = true; ortId = null; document.body.classList.remove('ort-offen'); return; }
    if (a === 'dreh') app.aendern(S => { S.lampe[id].locker = !S.lampe[id].locker; });
    if (a === 'ersetz') app.aendern(S => { S.lampe[id].kaputt = false; });
    if (a.startsWith('drehK:')) { const k = a.slice(6); app.aendern(S => { S.lampe[k].locker = !S.lampe[k].locker; }); }
    if (a.startsWith('ersetzK:')) { const k = a.slice(8); app.aendern(S => { S.lampe[k].kaputt = false; }); }
    if (a.startsWith('schalt:')) app.umlegen(a.slice(7));
    if (a === 'brett') zumBrett(g.bereich);
    if (a === 'foto') fotoOeffnen(g.foto);
    if (a === 'tuer') { tuerAuf = !tuerAuf; }
    if (a === 'fern') kameraFlug('fernrohr', 1.2);
    if (a === 'plan') { const p = ortEl.querySelector('#ort-plan'); p.hidden = !p.hidden; return; }
    if (a === 'korb') { const f = M.FUNDE.filter(x => SP.funde?.[x.id]); if (!f.length) flou.say('Sammle erst Fundstücke im Garten. Dann kannst du sie mit der Seilbahn hinüberschicken.', 'look'); else { SP.korb = f[(f.findIndex(x => x.id === SP.korb) + 1) % f.length].id; sichern(); flou.say('Im Korb liegt jetzt: ' + M.fund(SP.korb).name + '.', 'nod'); korbInhalt(); } }
    zeigeOrt(id, ortEl.dataset.sub || undefined); });
  let tuerAuf = false;
  const korbObj = new THREE.Group(); korb.add(korbObj);
  function korbInhalt() { korbObj.clear(); if (!SP.korb) return; const m = kugel(0.07, { schluessel: F.metall, muenze: F.kupfer, nagel: F.metall, alu: F.metall, bleistift: F.gelb, stiefel: F.mech, murmel: F.glas, loeffel: C.weiss, stock: F.holzD, kastanie: F.erde }[SP.korb] || F.metall); m.position.set(-0.1, -0.45, 0.05); korbObj.add(m); }
  korbInhalt();

  /* ================================================================ Auswahl in der Welt */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => { if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null; if (d > 8) return;
    if (document.body.classList.contains('m-brett')) { modus('welt'); return; }
    if (pol.tippe(e.clientX, e.clientY, cam, canvas, scene)) return; /* Polaroid ist das erste sichtbare Ding unter dem Finger */
    const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam);
    const hits = ray.intersectObjects(pickbar, true); for (const h of hits) { let o = h.object; while (o && !o.userData.pick) o = o.parent; if (!o || !o.visible || !sichtbar(o)) continue; waehle(o.userData.pick); return; } });
  const sichtbar = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  /* Maus über einem Polaroid: anheben, Titel zeigen (verdeckte zählen nicht) */
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || document.body.classList.contains('m-brett')) return; canvas.style.cursor = pol.zeiger(e.clientX, e.clientY, cam, canvas, scene) ? 'pointer' : ''; });
  canvas.addEventListener('pointerleave', () => { pol.zeiger(null); canvas.style.cursor = ''; });
  function waehle(p) {
    if (p.typ === 'fund') { SP.funde = SP.funde || {}; SP.funde[p.id] = 1; sichern(); const g = fundW[p.id].g; tween(0.45, e => { g.scale.setScalar(Math.max(0.01, 1 - e)); g.position.y += 0.01; }, () => { g.visible = false; g.scale.setScalar(1); });
      const n = Object.keys(SP.funde).length; flou.say('Eingesammelt: ' + M.fund(p.id).name + '. Das sind ' + n + ' von 10. Es liegt jetzt in der Kiste.', n === 10 ? 'cheer' : 'nod'); brett.kisteZeichnen(); auftr.pruefe(); return; }
    if (p.typ === 'schalter') { app.umlegen(p.id); zeigeOrt(p.id); return; }
    if (p.typ === 'taster') { zeigeOrt(p.id); kameraFlug(GER[p.id]?.blick || 'total', 0.6); return; }
    if (p.typ === 'kette') { zeigeOrt('kette', p.id); kameraFlug('veranda', 0.6); return; }
    const g = GER[p.id]; if (!g) return; zeigeOrt(p.id); if (g.blick) kameraFlug(g.blick, 0.6); }

  /* ================================================================ Fotos, Album, Panel */
  function fotoOeffnen(ort) { const L = fotosVon(ort); let n = L.findIndex(f => !fotos.istGesehen(f.ort, f.n)); if (n < 0) n = 0; fotos.oeffne(ort, n); }
  app.on('foto', () => { pol.markiere(); $('#l-fotos').textContent = fotos.gesehen() + ' von ' + FOTOS.length; if (panelArt === 'album') album(); });
  $('#l-fotos').textContent = fotos.gesehen() + ' von ' + FOTOS.length;
  const panel = $('#panel'), pin = $('#p-in'); let panelArt = null, testerLoop = null;
  function panelAuf(art) { if (panelArt === art && !panel.hidden) { panelZu(); return; } panelArt = art; panel.hidden = false; document.body.classList.add('panel-offen'); testerLoop = null;
    $('#p-h').textContent = { auftr: 'Aufträge', album: 'Fotoalbum', tester: 'Prüfkabel', zeit: 'Tageszeit und Batterie' }[art];
    if (art === 'auftr') { pin.innerHTML = '<div id="a-liste"><p class="mini">Löse sie in beliebiger Reihenfolge. Geprüft wird, ob alles tut, was es soll.</p><ol id="auftr" class="auftr"></ol><div class="row"><a class="zur" href="../sk5.html">← Zum Lernweg</a><button type="button" class="zur" id="p-intro">Einführung noch einmal</button></div></div><div id="a-det" hidden></div>'; auftr.liste(); $('#p-intro').onclick = () => { panelZu(); introStart(); }; }
    if (art === 'album') album();
    if (art === 'tester') { pin.innerHTML = '<div id="pk-box"></div>'; testerLoop = auftr.tester($('#pk-box')); }
    if (art === 'zeit') { pin.innerHTML = '<div class="uhr" style="justify-content:space-between"><b id="p-uhr">' + uhrText(stunde) + '</b><button type="button" class="pill' + (zeitLaeuft ? ' on' : '') + '" id="p-zeit" aria-pressed="' + zeitLaeuft + '">Zeit läuft</button></div><div class="rgw" style="margin:10px 4px"><input type="range" id="p-r" min="6" max="30" step="0.25" value="' + stunde + '" data-art="gewicht" aria-label="Tageszeit"></div><p class="mini">Ein ganzer Tag dauert vier Minuten, wenn die Zeit läuft. Die Solarzelle lädt zwischen 8 und 18 Uhr.</p><p class="st-p" id="p-bat"></p><div class="row"><button type="button" class="zur" id="p-intro2">Einführung noch einmal</button><a class="zur" href="../sk5.html">← Zum Lernweg</a></div>';
      window.SIM?.reglerIn(pin); $('#p-r').addEventListener('input', e => { stunde = +e.target.value; verstellt = true; himmel(); zeitAnzeige(); }); $('#p-zeit').onclick = () => { zeitLaeuft = !zeitLaeuft; zeitKnopf(); }; $('#p-intro2').onclick = () => { panelZu(); introStart(); }; }
    pin.scrollTop = 0; }
  function panelZu() { panel.hidden = true; document.body.classList.remove('panel-offen'); panelArt = null; testerLoop = null; }
  $('#p-x').onclick = panelZu;
  $('#l-auftr').onclick = () => panelAuf('auftr'); $('#l-album').onclick = () => panelAuf('album'); $('#l-flou').onclick = () => introStart();
  $('#l-uhr').addEventListener('click', e => { if (innerWidth < 900 && !e.target.closest('#b-zeit')) panelAuf('zeit'); });
  function schnappschuss() { render(); let url = ''; try { const c = document.createElement('canvas'), w = 560, h = Math.round(w * canvas.height / Math.max(1, canvas.width)); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0, w, h); url = c.toDataURL('image/jpeg', 0.82); } catch (e) {}
    if (!url) return; const nacht = (welt.nacht || 0) > 0.5; SP.schnapp = { url, zeit: uhrText(stunde), nacht }; sichern();
    flou.say(nacht ? 'Dein Baumhaus bei Nacht. Alles, was hier leuchtet, hast du selbst verdrahtet.' : 'Gespeichert. Warte die Nacht ab: Dann leuchtet, was du gebaut hast.', nacht ? 'cheer' : 'nod'); if (panelArt === 'album') album(); }
  function album() { const sn = SP.schnapp;
    pin.innerHTML = '<div class="schnapp">' + (sn ? '<figure><img src="' + sn.url + '" alt="Schnappschuss vom eigenen Baumhaus um ' + sn.zeit + ' Uhr"><figcaption>' + (sn.nacht ? 'Mein Baumhaus bei Nacht' : 'Mein Baumhaus') + ' · ' + sn.zeit + ' Uhr</figcaption></figure>' : '<p class="mini">Mach einen Schnappschuss von deinem Baumhaus. Am schönsten ist er bei Nacht.</p>')
      + '<div class="row"><button type="button" class="btn" id="al-sn">Schnappschuss machen</button>' + (sn ? '<a class="btn soft" id="al-dl" download="mein-baumhaus.jpg" href="' + sn.url + '">Bild speichern</a>' : '') + '</div></div>'
      + '<p class="mini">An elf Stellen im Baumhaus hängen Kärtchen mit Fotos aus der echten Welt. ' + fotos.gesehen() + ' von ' + FOTOS.length + ' angesehen.</p><div class="album">' + FORTE.map(o => { const L = fotosVon(o.id), n = L.filter(f => fotos.istGesehen(f.ort, f.n)).length;
      return '<button type="button" data-o="' + o.id + '" class="' + (n === L.length ? 'alle' : '') + '"><span>' + o.nr + '. ' + esc(o.name) + '</span><span>' + n + ' von ' + L.length + '</span></button>'; }).join('') + '</div>';
    $('#al-sn').onclick = () => { if (innerWidth < 900) { panelZu(); modus('welt'); setTimeout(schnappschuss, 400); } else schnappschuss(); };
    pin.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = b.dataset.o; const ziel = { batterie: 'batterie', laterne: 'ausguck', kette: 'veranda', schalter: 'brett', sicherung: 'brett', kabelrolle: 'werkstatt', klingel: 'leiter', tuer: 'tuer', motor: 'veranda', pinnwand: 'werkstatt', fernrohr: 'ausguck' }[o]; if (innerWidth < 900) panelZu(); modus('welt'); kameraFlug(ziel, 0.6); fotoOeffnen(o); }); }
  app.on('fortschritt', n => { $('#l-n').textContent = n + '/' + AUFTRAEGE.length; });
  app.on('tester', () => panelAuf('tester'));
  app.on('zumOrt', o => { const z = { pinnwand: 'werkstatt', kette: 'veranda', tuer: 'tuer', klingel: 'leiter', motor: 'veranda', garten: 'garten', fernrohr: 'ausguck', batterie: 'batterie', schaltbrett: 'brett', solar: 'dach' }[o] || 'total';
    if (innerWidth < 900) { panelZu(); modus('welt'); } kameraFlug(z, 0.8); });
  app.on('zumBrett', b => zumBrett(b));
  app.on('geloest', id => { const a = AUF[id]; const o = { raeume: 'pinnwand', kette: 'kette', schloss: 'tuer', klingel: 'klingel', seilbahn: 'motor', sicher: 'sicherung', bruecke: 'laterne' }[id]; if (o) { welt.geloestOrt = welt.geloestOrt || {}; welt.geloestOrt[o] = 1; setTimeout(() => flou.say('Das hast du gerade gebaut. Schau, wo es das in groß gibt: das Kärtchen bei ' + FORTE.find(x => x.id === o).name + '.', 'look'), 7000); } });
  app.on('mausBiss', () => { brett.zeichne(); });
  auftr.liste();

  /* ================================================================ Handy: Umschalter, Trenner auf dem Desktop */
  function modus(m) { document.body.classList.toggle('m-welt', m === 'welt'); document.body.classList.toggle('m-brett', m === 'brett'); $('#modus').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); setTimeout(() => { groesse(); brett.passe(); }, 30); }
  $('#modus').onclick = e => { const b = e.target.closest('button'); if (b) modus(b.dataset.m); };
  function zumBrett(bereich) { if (innerWidth < 900) { modus('brett'); panelZu(); } if (bereich) setTimeout(() => brett.zeigeBereich(bereich), 60); const z = { quelle: 'batterie', licht: 'wohnraum', tuer: 'tuer', kette: 'veranda', bahn: 'seilbahn' }[bereich]; if (z && innerWidth < 900) kameraFlug(z, 0.6); }
  app.on('bereich', b => { const z = { quelle: 'batterie', licht: 'total', tuer: 'tuer', kette: 'veranda', bahn: 'seilbahn', alle: 'total' }[b]; if (z && (innerWidth < 900 || b !== 'alle')) kameraFlug(z, 0.7); });
  { const t = $('#teiler'); let zieh = false; t.addEventListener('pointerdown', e => { zieh = true; t.setPointerCapture(e.pointerId); });
    t.addEventListener('pointermove', e => { if (!zieh) return; const p = cl(e.clientX / innerWidth * 100, 30, 72); document.documentElement.style.setProperty('--sp', p + '%'); groesse(); });
    t.addEventListener('pointerup', () => { zieh = false; brett.zeigeBereich(brett.st.bereich, true); });
    t.addEventListener('keydown', e => { const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sp')) || 52; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { document.documentElement.style.setProperty('--sp', cl(cur + (e.key === 'ArrowLeft' ? -3 : 3), 30, 72) + '%'); groesse(); } }); }

  /* ================================================================ Einführung mit Flou (sechs Schritte) */
  const INTRO = [
    ['Willkommen im Baumhaus', 'Willkommen im Baumhaus. Es hat alles, was man sich wünscht. Nur: Noch ist nichts angeschlossen.', () => kameraFlug('total', 0.01), 'welcome'],
    ['Drei Räume und mehr', 'Drei Räume, jeder mit einer Lampe. Draußen eine Klingel, eine Lichterkette, eine Seilbahn und eine Tür mit Schloss.', () => { kameraFlug('werkstatt', 1.3); setTimeout(() => ii === 1 && kameraFlug('wohnraum', 1.3), 1500); setTimeout(() => ii === 1 && kameraFlug('veranda', 1.3), 3000); }, 'look'],
    ['Das Schaltbrett', 'Hier laufen alle Kabel zusammen: das Schaltbrett. Links die Batterie, oben und unten zwei Schienen aus Kupfer, dazwischen die Geräte.', () => { kameraFlug('brett', 1.4); if (innerWidth >= 900) brett.zeigeBereich('alle'); }, 'look'],
    ['Ein Kabel legen', 'Ein Kabel legst du mit zwei Tipps: erst eine Klemme, dann die andere. Probier es: vom Pluspol zur oberen Schiene.', () => { if (innerWidth < 900) modus('brett'); setTimeout(() => { brett.zeigeBereich('quelle'); brett.pulsKlemmen(['bat.a', 'so.0', 'so.1']); }, 120); }, 'nod'],
    ['Kiste und Werkzeuge', 'In der Kiste liegen Schalter, Taster und mehr. „Rundgang“ zeigt dir, wo ein Weg endet. „Schaltplan“ zeichnet deine Schaltung als Plan.', () => { ['#kiste', '#b-rund', '.b-ans'].forEach(s => { const e = $(s); if (e && !RM) e.animate([{ boxShadow: '0 0 0 0 rgba(74,151,242,0)' }, { boxShadow: '0 0 0 6px rgba(74,151,242,.55)' }, { boxShadow: '0 0 0 0 rgba(74,151,242,0)' }], { duration: 1100, iterations: 2 }); }); }, 'look'],
    ['Los geht’s', 'Du kannst Aufträge lösen oder frei bauen. Manches klappt nicht beim ersten Versuch, das gehört dazu. Und schau dich um: An elf Stellen hängen Fotos aus der echten Welt.', () => { if (innerWidth < 900) modus('welt'); kameraFlug('total', 1.3); welt.introWipp = 4; }, 'smile']];
  let ii = 0; const hin = $('#hinweis'); let flouIntro = null; try { if (window.Wolke) flouIntro = window.Wolke($('#hin-f'), { char: 'wolke' }); } catch (e) {}
  function introZeigen() { const [t, x, fn, g] = INTRO[ii]; $('#hin-l').textContent = t; $('#hin-t').textContent = x; $('#hin-n').textContent = (ii + 1) + ' von ' + INTRO.length; $('#hin-w').textContent = ii === INTRO.length - 1 ? 'Los geht’s' : 'Weiter';
    hin.hidden = false; fn(); try { flouIntro?.act(g); } catch (e) {} $('#hin-w').focus({ preventScroll: true }); }
  function introStart() { ii = 0; document.body.classList.add('intro'); ortEl.hidden = true; introZeigen(); }
  $('#hin-w').onclick = () => { ii++; if (ii >= INTRO.length) introEnde(); else introZeigen(); };
  $('#hin-x').onclick = () => introEnde();
  app.on('aenderung', info => { if (!hin.hidden && ii === 3 && info.was === 'kabel' && ((info.a === 'bat.a' && info.b.startsWith('so.')) || (info.b === 'bat.a' && info.a.startsWith('so.')))) { try { flouIntro?.act('cheer'); } catch (e) {} $('#hin-t').textContent = 'Genau so. Das Kabel liegt. Jetzt hat die obere Schiene Verbindung zum Pluspol.'; setTimeout(() => { if (ii === 3) { ii++; introZeigen(); } }, 2200); } });
  function introEnde() { hin.hidden = true; SP.intro = 1; sichern(); document.body.classList.remove('intro'); brett.pulsKlemmen([]); if (ii < 5) { if (innerWidth < 900) modus('welt'); kameraFlug('total', 1.0); }
    if (!fertigAuftrag('raeume') && innerWidth >= 900) { panelAuf('auftr'); auftr.detail('raeume'); } }
  const fertigAuftrag = id => auftr.fertig(id);

  /* ================================================================ Kontur (wie die Hütte) */
  const rtColor = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  const normalMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.2 }, uInk: { value: new THREE.Color(0x3f3c38) }, uN: { value: 0.1 }, uF: { value: 600 }, uFog: { value: new THREE.Vector2(70, 190) } },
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
    versteckt.length = 0; scene.traverse(o => { if ((o.userData.modell || o.isSprite || o.isPoints) && o.visible) { versteckt.push(o); o.visible = false; } });
    const bg = scene.background, fg = scene.fog; scene.overrideMaterial = normalMat; scene.background = null; scene.fog = null; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = null; scene.background = bg; scene.fog = fg; versteckt.forEach(o => o.visible = true);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
  let W = 1, H = 1;
  function groesse() { const r = weltEl.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height)); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(); rtColor.setSize(W * pr, H * pr); rtNormal.setSize(W * pr, H * pr); post.uniforms.uRes.value.set(W * pr, H * pr); dirty = 1; }
  new ResizeObserver(groesse).observe(weltEl); groesse();

  /* ================================================================ Physik pro Bild: Sicherung, Kurzschluss, Durchbrennen, Batterie */
  let sichT = 0, kurzT = 0, brennT = {}, kurzGemeldet = false, leerGemeldet = false, letzteSich = 0;
  function physik(dt, dtSim) { const S = app.S; let R = app.R, neu = false;
    /* Sicherung: über 2 A länger als 0,25 s schmilzt sie */
    if (S.sich === 'ok' && R.Isich > M.SICH_A) { sichT += dt; if (sichT >= M.SICH_T) { sichT = 0; const kurz = R.Iq > 2.5; S.sich = 'leer'; SP.sichGebraucht = (SP.sichGebraucht || 0) + 1; if (kurz) SP.sichAusgeloest = 1; sichern(); neu = true;
      const wieder = performance.now() - (app.sichEingesetzt || 0) < 3000 && letzteSich; letzteSich = 1;
      flou.say(wieder ? 'Sie zeigt dir: Der Fehler ist noch da. Nimm den Rundgang.' : 'Die Sicherung war zuerst da. Nichts ist heiß geworden. Bevor du eine neue einsetzt: Wo ist der Weg ohne Gerät?', 'look'); welt.sichHuepf = 1; } } else sichT = 0;
    /* Kurzschluss ohne Sicherung: die Kabel des Weges glühen, nach 4 s Not-Aus */
    if (R.Iq > 2.5 && !S.notaus) { kurzT += dt; app.anz.waerme = Math.min(1, app.anz.waerme + dt / 3); if (!S.block) S.soc = Math.max(0.2, S.soc - dt * 0.06);
      if (kurzT > 0.3) S.kabel.forEach(k => { if (Math.abs(R.kabel[k.id] || 0) > 2) app.hitze[k.id] = Math.min(1, (app.hitze[k.id] || 0) + dt / 2); });
      if (kurzT > 4.3) { const spur = S.kabel.filter(k => (app.hitze[k.id] || 0) > 0.3).map(k => ({ id: 's' + k.id, a: k.a, b: k.b })); S.schmor = (S.schmor || []).concat(spur); S.notaus = true; if (!S.block) S.soc = 0.2; neu = true; kurzT = 0;
        flou.say('Das war ein Kurzschluss. Schau, welche Kabel geglüht haben: Das ist der Weg ohne Gerät. In einem echten Haus hätte es jetzt gebrannt. Wie verhindert man das?', 'look'); welt.notaus = 1; } }
    else { kurzT = 0; app.anz.waerme = Math.max(0, app.anz.waerme - dt / 6); for (const k in app.hitze) { app.hitze[k] = Math.max(0, app.hitze[k] - dt / 1.6); if (!app.hitze[k]) delete app.hitze[k]; } }
    /* Lampen: zu viel Volt brennt sie durch */
    [...M.LAMPEN, ...M.KETTE].forEach(id => { const u = Math.abs(R.lampe[id].u); const grenze = u >= 1.7 ? 0.5 : u >= 1.4 ? 2 : 0; if (grenze) { brennT[id] = (brennT[id] || 0) + dt; if (brennT[id] > grenze) { S.lampe[id].kaputt = true; brennT[id] = 0; neu = true; welt.blitz = { id, t: 0 };
      if (!SP.fl_volt) { SP.fl_volt = 1; flou.say('Lies das Schild am Lämpchen und das an der Batterie.', 'look'); } } } else brennT[id] = 0; });
    /* Batterie: Ladung sinkt mit der Summe der Ströme, die Solarzelle lädt am Tag */
    if (dtSim > 0 && !S.block && !S.notaus) { const hh = stunde % 24, solar = hh >= 8 && hh < 18 ? M.SOLAR_A * Math.max(0, welt.tag) : 0;
      const vor = S.soc; S.soc = cl(S.soc + (solar - Math.max(0, R.Iq)) * dtSim / 3600 / M.KAP_AH, 0, 1); if (Math.abs(S.soc - vor) > 0.002 || (S.soc < 0.12 && S.soc !== vor)) neu = true;
      if (S.soc < 0.02 && !leerGemeldet && R.Iq > 0.01) { leerGemeldet = true; flou.say('Die Batterie hat ihre Energie abgegeben. Die Kabel und Lampen sind alle noch heil. Was könntest du nachts ausschalten?', 'sense'); } if (S.soc > 0.2) leerGemeldet = false; }
    if (R.motor.dreht < 0 && !SP.umgepolt) { SP.umgepolt = 1; sichern(); flou.say('Der Korb fährt rückwärts. Du hast etwas entdeckt, das gar nicht im Lernweg stand.', 'cheer'); }
    if (neu) { nachAenderung({ keinUndo: true, was: 'physik' }); }
    else if (dtSim > 0) app.loese(); }

  /* ================================================================ Ablauf */
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(); let t = 0, last = performance.now(), brettT = 0, ortT = 0, zeigT = 0;
  function federn(dt) { let bewegt = false;
    [...M.LAMPEN, ...M.KETTE].forEach(id => { const o = app.anz.lampe[id], z = Math.min(2.6, app.R.lampe[id].h); if (RM) { o.x = z; o.v = 0; return; } const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { o.v += (-260 * (o.x - z) - 15 * o.v) * h; o.x += o.v * h; } o.x = Math.max(0, o.x); if (Math.abs(o.x - z) > 0.002 || Math.abs(o.v) > 0.01) bewegt = true; });
    [...M.PLAETZE, 'hs'].forEach(id => { const zu = id === 'hs' ? app.S.hs : app.S.platz[id] && M.zuIst(app.S, id); if (id !== 'hs' && !(app.S.platz[id] && app.S.platz[id].typ === 'schalter')) return; const z = zu ? 0 : 1; const o = app.anz['hv_' + id] || (app.anz['hv_' + id] = { x: z, v: 0 });
      if (RM) o.x = z; else { o.v += (-700 * (o.x - z) - 24 * o.v) * dt; o.x += o.v * dt; } app.anz.hebel[id] = o.x; if (Math.abs(o.x - z) > 0.002) bewegt = true; });
    const rz = app.R.riegel.offen ? 1 : app.R.riegel.zuckt ? 0.18 + Math.sin(t * 40) * 0.08 : 0; const ro = app.anz.rv || (app.anz.rv = { x: 0, v: 0 }); if (RM) ro.x = rz; else { ro.v += (-260 * (ro.x - rz) - 15 * ro.v) * dt; ro.x += ro.v * dt; } app.anz.riegel = ro.x; if (Math.abs(ro.x - rz) > 0.003 || app.R.riegel.zuckt) bewegt = true;
    const d = app.R.motor.dreht; if (d) { app.anz.motorWinkel += d * dt * 10; app.anz.korb = cl(app.anz.korb + d * dt * 0.07, 0, 1); bewegt = true; }
    if (app.R.klingel.laeutet || app.R.klingel.klickt) bewegt = true;
    return bewegt; }
  function schritt() { const now = performance.now(), dtEcht = Math.min(0.25, (now - last) / 1000), dt = Math.min(0.05, dtEcht); last = now; t += dt;
    const dtSim = zeitLaeuft ? dtEcht * 360 : 0;
    if (zeitLaeuft) { const vor = stunde; stunde += dtSim / 3600; if (stunde >= 30) stunde -= 24; if (Math.floor(vor * 4) !== Math.floor(stunde * 4)) { SP.stunde = stunde; sichern(); } himmel(); zeitAnzeige(); }
    auftr.nacht(stunde % 24, zeitLaeuft, verstellt); verstellt = false;
    physik(document.hidden ? dt : dtEcht, dtSim);
    const bewegt = federn(dt); auftr.tick(dt);
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt; w.fn(Math.min(1, w.t / w.dur)); if (w.t >= w.dur) { tweens.splice(i, 1); w.done?.(); } }
    brett.tick(dt); if (testerLoop && !testerLoop(dt)) testerLoop = null;
    /* Batterieanzeige in der Leiste */
    const S = app.S, soc = S.block ? 1 : S.soc; $('#bat-s').style.width = Math.round(soc * 100) + '%'; const bt = S.block ? '9 V' : Math.round(soc * 100) + ' %'; if ($('#bat-t').textContent !== bt) $('#bat-t').textContent = bt; $('#l-bat').classList.toggle('leer', soc < 0.15);
    $('#l-bat').setAttribute('aria-label', 'Batterie: ' + (S.block ? 'Blockbatterie 9 V' : Math.round(soc * 100) + ' Prozent'));
    const pb = $('#p-bat'); if (pb) pb.textContent = 'Batterie: ' + zustand('batterie') + '.';
    ortT += dt; if (ortT > 0.25 && ortId) { ortT = 0; const z = $('#ort-z'); if (z) { const s = zustand(ortEl.dataset.sub || ortId); if (z.textContent !== s) z.textContent = s; } }
    /* ---------- Welt aus dem Zustand */
    if (document.hidden) { requestAnimationFrame(schritt); return; }
    const nacht = welt.nacht || 0;
    M.LAMPEN.forEach(id => { const L = LW[id], h = app.anz.lampe[id].x, kap = S.lampe[id].kaputt; L.bm.color.setHex(kap ? 0x9a948c : F.glas).lerp(new THREE.Color(F.licht), kap ? 0 : cl(h * 1.1, 0, 1)); L.sc.material.opacity = kap ? 0 : cl((h - 0.12) / 0.8, 0, 1) * (0.55 + 0.45 * nacht); L.sc.scale.setScalar(0.6 + 0.6 * cl(h, 0, 1.6));
      L.pl.intensity = (kap ? 0 : cl(h, 0, 1.8)) * (0.4 + 4.5 * nacht); L.birne.position.y = (S.lampe[id].locker ? 0.04 : 0) + (id === 'la' ? 0.1 : -0.06); });
    let kh = 0; KW.forEach(k => { const h = app.anz.lampe[k.id].x, kap = S.lampe[k.id].kaputt; kh += h; k.bm.color.setHex(kap ? 0x9a948c : F.glas).lerp(new THREE.Color(F.licht), kap ? 0 : cl(h * 1.1, 0, 1)); k.sc.material.opacity = kap ? 0 : cl((h - 0.12) / 0.8, 0, 1) * (0.5 + 0.5 * nacht); k.b.position.y = S.lampe[k.id].locker ? -0.01 : -0.05; k.b.rotation.z = S.lampe[k.id].locker ? 0.5 : 0; });
    ketteLicht.intensity = cl(kh / 5, 0, 1.5) * (0.2 + 3 * nacht);
    if (welt.blitz) { const b = welt.blitz; b.t += dt; const L = LW[b.id] || KW.find(k => k.id === b.id); if (L) { L.sc.material.opacity = Math.max(0, 1 - b.t * 3); L.sc.scale.setScalar(1.6); } if (b.t > 0.4) welt.blitz = null; }
    /* Klingel, Riegel, Tür, Motor, Korb */
    const kl = app.R.klingel; kloeppel.rotation.z = kl.laeutet && !RM ? Math.sin(t * 70) * 0.35 : kl.klickt ? Math.sin(t * 9) * 0.08 : 0; klingel.position.x = 3.76 + (kl.laeutet && !RM ? Math.sin(t * 90) * 0.004 : 0);
    riegel.position.z = 0.38 - app.anz.riegel * 0.22; riegelBock.position.z = 0.62;
    if (!app.R.riegel.offen && tuerAuf) tuerAuf = false; const tz = tuerAuf ? -1.25 : 0; tuerG.rotation.y += (tz - tuerG.rotation.y) * Math.min(1, dt * 6);
    rolleS.rotation.z = -app.anz.motorWinkel; motorG.position.x = 5.55 + (app.R.motor.dreht || app.R.motor.brummt ? Math.sin(t * 80) * 0.003 : 0);
    if (zeitLaeuft && !RM && (welt.tag || 0) > 0.5) { if (hoern.u < 0) { hoern.t -= dt; if (hoern.t < 0) hoern.u = 0; } else { hoern.u += dt / 5; if (hoern.u > 1) { hoern.u = -1; hoern.t = 20 + Math.random() * 25; } } } else if (hoern.u >= 0 && !zeitLaeuft) hoern.u = -1;
    hoernchen.visible = hoern.u >= 0; if (hoernchen.visible) { const u = hoern.u; seilPunkt(u, _v); hoernchen.position.copy(_v); hoernchen.position.y += 0.1 + Math.abs(Math.sin(u * 60)) * 0.04; seilPunkt(Math.min(1, u + 0.01), _w); hoernchen.rotation.y = Math.atan2(-(_w.z - _v.z), _w.x - _v.x); }
    seilPunkt(app.anz.korb, _v); korb.position.copy(_v); korb.rotation.z = app.R.motor.dreht ? Math.sin(t * 3) * 0.03 : 0;
    if (app.anz.korb >= 1 && SP.korb && !SP.korbDrueben) { SP.korbDrueben = 1; sichern(); flou.say('Angekommen. ' + M.fund(SP.korb).name + ' ist drüben in der Birke.', 'nod'); } if (app.anz.korb < 0.5) SP.korbDrueben = 0;
    /* Schalter und Taster in der Welt */
    Object.entries(SWW).forEach(([id, w]) => { w.h.rotation.x = 0.35 + 0.9 * (app.anz.hebel[id] ?? 1) - 0.6; });
    Object.entries(TW).forEach(([id, w]) => { w.k.position.z = app.druck.has(id) ? 0.012 : 0.03; });
    /* Batteriekasten: Füllstand, Thermometer, Rauch, Not-Aus */
    fuellBar.scale.y = Math.max(0.02, S.block ? 1 : S.soc); thermoS.scale.y = 0.2 + 0.8 * app.anz.waerme;
    rauchW.forEach(r => { const an = app.anz.waerme > 0.25; r.m.visible = an; if (an) { r.p = (r.p + dt * 0.5) % 1; r.m.position.set(Math.sin(r.p * 9) * 0.04, 0.35 + r.p * 0.7, 0); r.m.material.opacity = 0.5 * (1 - r.p) * app.anz.waerme; r.m.scale.setScalar(0.6 + r.p * 1.6); } });
    const dz = S.notaus ? -1.1 : 0; deckel.rotation.x += (dz - deckel.rotation.x) * Math.min(1, dt * 8); zellenW.forEach((z, i) => { z.visible = !!S.notaus; z.position.y = 0.26 + (S.notaus ? 0.12 + i * 0.02 : 0); z.rotation.y = S.notaus ? i * 0.4 : 0; });
    /* Schaltbrett-Bild in der Werkstatt, Fundstücke glänzen, Fotokärtchen wippen */
    brettT += dt; if (brettT > 0.25 && (brettBildDirty || bewegt || Object.keys(app.hitze).length)) { brettT = 0; brettBildDirty = false; brettBild(); }
    M.FUNDE.forEach(f => { const w = fundW[f.id]; if (!w.g.visible) return; w.gl.material.opacity = 0.18 + 0.18 * Math.sin(t * 3 + f.id.length); });
    zeigT += dt; const wipp = welt.introWipp > 0; if (wipp) welt.introWipp -= dt;
    const polLauf = pol.update(t, dt, cam, W, H, { weit: 30, ruhig: RM, wipp: ort => (welt.geloestOrt?.[ort] ? 0.25 : null) ?? ((wipp && ort === 'pinnwand') ? 0.25 : undefined) });
    /* Glühwürmchen, Laub, Blätter */
    if (nacht > 0.5) { const p = gluehw.p; gluehw.D.forEach((f, i) => { p[i * 3] = f.x + Math.sin(t * 0.4 + f.ph) * 0.8; p[i * 3 + 1] = f.y + Math.sin(t * 0.7 + f.ph * 2) * 0.3; p[i * 3 + 2] = f.z + Math.cos(t * 0.3 + f.ph) * 0.8; }); gluehw.o.geometry.attributes.position.needsUpdate = true; gluehw.o.material.size = 4 + Math.sin(t * 3) * 1.2; }
    const wind = zeitLaeuft || bewegt; if (wind && !RM) laub.children.forEach(b => { b.rotation.z = Math.sin(t * 0.8 + b.userData.p) * 0.025; b.rotation.x = Math.cos(t * 0.6 + b.userData.p) * 0.02; });
    blaetter.forEach(l => { if (!zeitLaeuft || RM) { l.b.visible = false; return; } l.t -= dt; if (l.t < 0 && !l.b.visible) { l.b.visible = true; l.x = -3 + Math.random() * 6; l.z = -3 + Math.random() * 3; l.y = 8.5; }
      if (l.b.visible) { l.y -= dt * 0.7; l.b.position.set(l.x + Math.sin(l.y * 2) * 0.4, l.y, l.z + Math.cos(l.y * 1.5) * 0.3); l.b.rotation.set(l.y * 2, l.y, l.y * 3); if (l.y < 0.05) { l.b.visible = false; l.t = 2 + Math.random() * 8; } } });
    ctl.update();
    const aktiv = dirty || polLauf || bewegt || zeitLaeuft || tweens.length || flugAktiv || nacht > 0.5 || app.anz.waerme > 0 || Object.keys(app.hitze).length || zeigT > 0.5 || wipp;
    if (aktiv) { render(); dirty = 0; if (zeigT > 0.5) zeigT = 0; }
    requestAnimationFrame(schritt); }

  /* ================================================================ Start */
  document.body.classList.remove('intro');
  if (!SP.intro) introStart(); else { document.body.classList.remove('intro'); if (innerWidth >= 900) brett.zeigeBereich('alle', true); }
  if (innerWidth >= 900) setTimeout(() => brett.zeigeBereich('alle', true), 50);
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (fotos.offen()) fotos.zu(); else if (!panel.hidden) panelZu(); else if (!ortEl.hidden) { ortEl.hidden = true; ortId = null; document.body.classList.remove('ort-offen'); } } });
  window.__baumhaus = { pol, cam, app, brett, auftr, kameraFlug, modus, panelAuf, setStunde: h => { stunde = h; himmel(); zeitAnzeige(); }, zeit: v => { zeitLaeuft = v; zeitKnopf(); }, waehle, fotoOeffnen, zeigeOrt };
  requestAnimationFrame(schritt);
}
