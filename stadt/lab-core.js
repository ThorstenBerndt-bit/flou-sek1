/* Labor-Basis: Kopie aus dem Lernpfad (labor/lab-core.js, Stand 06.12.2026) für die Sek-I-Skizzen.
   Sek-I-Änderungen: lab.licht (Lichter für Tageszeit und Wetter), def.versuchWort (z. B. 'Mission '), zeit.tFmt / zeit.tLabel / zeit.step für eine Uhrzeit-Achse.
   Labor-Basis: gemeinsame Welt für alle 3D-Labore (Thorsten 27.11.2026).
   Ein Renderweg, eine Palette, eine Geräte-Bibliothek, ein Satz Greif-Zustände.
   Gestaltung: themen/Labor_Designsprache.md. Einheit: 1 = 10 cm. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const C = { sand: 0xf1ebe3, weiss: 0xffffff, tinte: 0x3f3c38, gelb: 0xf6bd3b, lila: 0x7558cc, kupfer: 0xc98a4b,
  metall: 0xcfd3d9, rot: 0xde5a3c, blau: 0x4a97f2, orange: 0xe9602b, gruen: 0x46a35f, glas: 0xd8e6f0, feld: 0x7558cc };
const FONT = 'Figtree,"Avenir Next","Segoe UI",system-ui,sans-serif';
const INK = '#3f3c38';
export const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',').replace(/^-0(,0*)?$/, '0$1').replace(/^-/, '−');   // Minuszeichen statt Bindestrich
const ease = e => 1 - Math.pow(1 - Math.min(1, Math.max(0, e)), 3);
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* Brüche als echte Brüche: {{Zähler//Nenner}} wird zu gestapeltem Bruch (HTML). */
/* Indizes: U_R, U_ind, R_{ges} werden zu tiefgestellten Zeichen. */
const index = s => s.replace(/_\{([^}]+)\}|_([A-Za-z0-9]+)/g, (m, a, b) => '<sub>' + (a || b) + '</sub>');
/* Canvas-Text mit Index („U_B“ setzt das B tiefer und kleiner), beachtet textAlign, gibt die Breite zurück. Text ohne Index wie fillText. */
function fillIdx(g, t, x, y) {
  t = String(t); const teile = []; let last = 0;
  t.replace(/_\{([^}]+)\}|_([A-Za-z0-9]+)/g, (m, a, b, i) => { if (i > last) teile.push([t.slice(last, i), 0]); teile.push([a || b, 1]); last = i + m.length; return m; });
  if (!teile.length) { g.fillText(t, x, y); return g.measureText(t).width; } if (last < t.length) teile.push([t.slice(last), 0]);
  const f0 = g.font, px = parseFloat((f0.match(/([\d.]+)px/) || [0, 12])[1]), fk = f0.replace(/[\d.]+px/, Math.round(px * 0.72) + 'px');
  let w = 0; for (const [s, k] of teile) { g.font = k ? fk : f0; w += g.measureText(s).width; }
  const al = g.textAlign; let x0 = al === 'right' || al === 'end' ? x - w : al === 'center' ? x - w / 2 : x; g.textAlign = 'left';
  for (const [s, k] of teile) { g.font = k ? fk : f0; g.fillText(s, x0, y + (k ? px * 0.28 : 0)); x0 += g.measureText(s).width; }
  g.font = f0; g.textAlign = al; return w;
}
export const bruch = s => index(esc(s).replace(/\{\{(.+?)\/\/(.+?)\}\}/g, '<span class="fr"><span>$1</span><span>$2</span></span>')
  /* Wurzel und Bruch bleiben zusammen: √( Bruch ) bricht nicht um */
  .replace(/√\((<span class="fr">(?:(?!<\/span><\/span>).)*<\/span><\/span>)\)/g, '<span style="white-space:nowrap">√($1)</span>'));

/* ------------------------------------------------------------------ Materialien */
const matCache = {}, GLAS = [];
const STUFEN = (() => { const t = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]), 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: STUFEN, ...o });
export function mat(color, kind = 'matt') {
  const k = color + kind;
  if (matCache[k]) return matCache[k];
  let m;
  if (kind === 'metall') m = toon({ color });
  else if (kind === 'glas') { m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color(color) }, uRand: { value: new THREE.Color(0x3f3c38) }, uD: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 uC; uniform vec3 uRand; uniform float uD; varying vec3 vN; varying vec3 vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float r = smoothstep(0.82, 0.93, f); float a = mix(0.16 + 0.35 * f * f, 0.95, r) * (1. - 0.45 * uD); gl_FragColor = vec4(mix(uC * (1. - 0.8 * uD), mix(uRand, vec3(0.55, 0.6, 0.75), uD), r), a); }' });
    m.userData.glas = true; GLAS.push(m); }
  else if (kind === 'modell') m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false });
  else m = toon({ color });
  return matCache[k] = m;
}
const shadowed = m => { m.castShadow = true; m.receiveShadow = true; return m; };

/* ------------------------------------------------------------------ Grundformen */
export function rbox(w, h, d, color, r = 0.06, kind) {
  return shadowed(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat(color, kind)));
}
export function rcyl(r, h, color, b = 0.03, kind, seg = 36) {
  b = Math.min(b, r * 0.6, h * 0.45);
  const p = [[0, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b], [r, h - b], [r - b * 0.3, h - b * 0.3], [r - b, h], [0, h]].map(q => new THREE.Vector2(q[0], q[1]));
  return shadowed(new THREE.Mesh(new THREE.LatheGeometry(p, seg), mat(color, kind)));
}
export function kugel(r, color, kind) { return shadowed(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), mat(color, kind))); }
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
export function setStab(m, a, b) {
  _a.set(...(a.isVector3 ? a.toArray() : a)); _b.set(...(b.isVector3 ? b.toArray() : b));
  _d.subVectors(_b, _a); const L = Math.max(1e-4, _d.length());
  m.position.copy(_a).addScaledVector(_d, 0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UP, _d.normalize());
}
export function stab(a, b, r, color, kind) {
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat(color, kind))); setStab(m, a, b); return m;
}
export function rohr(pts, r, color, kind, seg = 140) {
  const raw = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal', 0.5);
  const smp = raw.getSpacedPoints(70); smp.forEach(p => { p.y = Math.max(p.y, r + 0.008); });
  const curve = new THREE.CatmullRomCurve3(smp, false, 'centripetal', 0.5);
  const m = shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 10, false), mat(color, kind))); m.userData.curve = curve; return m;
}
export function modell(o) { o.traverse(c => { c.userData.modell = true; c.castShadow = false; c.receiveShadow = false; }); return o; }

/* ------------------------------------------------------------------ Schrift, Schilder, Anzeigen */
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = fn => { g.clearRect(0, 0, w, h); (fn || draw)(g, w, h); t.needsUpdate = true; }; t.redraw(); return t;
}
export function schild(w, h, draw, ppu = 256) {
  const t = canvasTex(Math.round(w * ppu), Math.round(h * ppu), draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t, transparent: true, alphaTest: 0.5,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; m.userData.tex = t; m.userData.modell = true; return m;
}
export function text(str, w, h, o = {}) {
  return schild(w, h, (g, W, H) => { g.fillStyle = o.color || INK; g.font = `${o.weight || 700} ${Math.round(H * (o.size || 0.62))}px ${FONT}`;
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillText(str, o.align === 'left' ? 4 : W / 2, H / 2 + 1); }, o.ppu || 256);
}
export function flach(m) { m.rotation.x = -Math.PI / 2; return m; }
const glows = [];
export function anzeige(w, h) {
  const t = canvasTex(Math.round(w * 300), Math.round(h * 300), () => {});
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.userData.modell = true; glows.push({ m: m.material, on: 0.25, off: 0.3 });
  let last = null;
  m.set = (big, small) => { const k = big + '|' + (small || ''); if (k === last) return; last = k;
    t.redraw((g, W, H) => { g.fillStyle = '#e6eedf'; g.beginPath(); g.roundRect(0, 0, W, H, H * 0.16); g.fill(); g.fillStyle = '#203020'; g.textBaseline = 'middle';
      /* Text wird kleiner gesetzt, bis er in die Anzeige passt (nie abgeschnitten) */
      const passe = (t, f0) => { let f = Math.round(f0); g.font = `800 ${f}px ${FONT}`; const w = g.measureText(t).width, frei = W - 2 * H * 0.16; if (w > frei) { f = Math.floor(f * frei / w); g.font = `800 ${f}px ${FONT}`; } };
      g.textAlign = 'right'; passe(big, H * (small ? 0.46 : 0.56)); g.fillText(big, W - H * 0.16, H * (small ? 0.4 : 0.54));
      if (small) { g.font = `600 ${Math.round(H * 0.24)}px ${FONT}`; const w = g.measureText(small).width, frei = W - 2 * H * 0.16; if (w > frei) g.font = `600 ${Math.floor(H * 0.24 * frei / w)}px ${FONT}`; g.fillText(small, W - H * 0.16, H * 0.8); } }); };
  m.set('', ''); return m;
}
/* Schwebendes Etikett. o.breit: doppelt so breite Fläche. Zu lange Texte werden kleiner gesetzt, nie abgeschnitten.
   Indizes: „F_G“ setzt das G tiefer und kleiner. */
export function etikett(str, color = INK, o = {}) {
  const t = canvasTex(o.breit ? 512 : 256, 96, () => {});
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(o.breit ? 1.6 : 0.8, 0.3, 1); s.renderOrder = 20; s.userData.modell = true;
  let last = null;
  s.set = (str2, col = color) => { str2 = String(str2); if (str2 + col === last) return; last = str2 + col; t.redraw((g, W, H) => {
    const teile = str2.split(/_([A-Za-z0-9]+)/), F = 54; let fs = F;
    const breite = f => teile.reduce((b, x, i) => { g.font = `800 ${Math.round(i % 2 ? f * 0.62 : f)}px ${FONT}`; return b + g.measureText(x).width; }, 0);
    const w0 = breite(F); if (w0 > W - 20) fs = F * (W - 20) / w0;
    let x = (W - breite(fs)) / 2; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    teile.forEach((x2, i) => { const f = Math.round(i % 2 ? fs * 0.62 : fs), y = H / 2 + (i % 2 ? fs * 0.22 : 0); g.font = `800 ${f}px ${FONT}`;
      g.lineWidth = Math.max(4, f * 0.19); g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(x2, x, y); g.fillStyle = col; g.fillText(x2, x, y); x += g.measureText(x2).width; }); }); };
  s.set(str);
  /* o.groesse: [Breite, Höhe] in Einheiten. o.minPx: Mindesthöhe auf dem Bildschirm in Pixeln, unabhängig vom Zoom (ud.k: aktueller Faktor ≥ 1). */
  if (o.groesse) s.scale.set(o.groesse[0], o.groesse[1], 1);
  const basis = [s.scale.x, s.scale.y]; s.userData.k = 1;
  if (o.minPx) mindestPx(s, basis, o.minPx);
  return s;
}
function mindestPx(s, basis, minPx) { const v2 = new THREE.Vector2();
  s.onBeforeRender = (r, sc, cam) => { if (!cam.isOrthographicCamera) return; r.getSize(v2); const wpp = (cam.top - cam.bottom) / cam.zoom / Math.max(1, v2.y);
    const k = Math.max(1, minPx * wpp / basis[1]); s.userData.k = k; s.scale.set(basis[0] * k, basis[1] * k, 1); s.updateMatrix(); if (s.parent) s.matrixWorld.multiplyMatrices(s.parent.matrixWorld, s.matrix); else s.matrixWorld.copy(s.matrix); }; }
/* Schwebende Tafel (Einblendung, Modell): zeigt immer zur Kamera, mindestens o.minPx hoch (Standard 150 px).
   Mit lab.vorn(tafel) liegt sie über allem, auch über den Konturen der Szene. Zeichnen: tafel.userData.tex.redraw(fn). */
export function tafel(w, h, draw = () => {}, o = {}) {
  const ppu = o.ppu || 300, t = canvasTex(Math.round(w * ppu), Math.round(h * ppu), draw);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true })); s.scale.set(w, h, 1); s.renderOrder = 21;
  s.userData.modell = true; s.userData.tex = t; s.userData.k = 1; mindestPx(s, [w, h], o.minPx ?? 150); return s;
}
/* Pfeil mit Etikett. Das Etikett bleibt bei jedem Zoom mindestens 24 px hoch. Kurze Pfeile bekommen eine kleinere Spitze. */
export function pfeil(color = C.tinte, label) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 10), m), tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 14), m);
  sh.renderOrder = tip.renderOrder = 18; g.add(sh, tip);
  const lab = label ? etikett(label, '#' + color.toString(16).padStart(6, '0'), { groesse: [0.6, 0.225], minPx: 24 }) : null; if (lab) g.add(lab);
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  g.set = (from, vec, on = true) => { v.set(...(vec.isVector3 ? vec.toArray() : vec)); const L = v.length(); g.visible = on && L > 0.03; if (!g.visible) return;
    g.position.set(...(from.isVector3 ? from.toArray() : from)); q.setFromUnitVectors(UP, v.clone().normalize());
    const ts = Math.min(1, L / 0.27); tip.scale.setScalar(ts);
    const ls = Math.max(0.01, L - 0.18 * ts); sh.scale.set(1, ls, 1); sh.quaternion.copy(q); sh.position.copy(v).multiplyScalar(ls / 2 / L);
    tip.quaternion.copy(q); tip.position.copy(v).multiplyScalar((L - 0.09 * ts) / L); if (lab) { const k = lab.userData.k; lab.position.copy(v).multiplyScalar((L + 0.22 * k) / L).add(new THREE.Vector3(0, 0.12 * k, 0)); } };
  g.visible = false; return modell(g);
}
/* o.mm: Millimeterteilung mit Zahlen je o.zahlen mm (Standard 10). o.zahlen (Zentimeter-Skala): Zahlen je so viele cm (Standard 10). */
export function skala(len, breite = 0.22, o = {}) {
  if (o.mm) return flach(schild(len, breite, (g, W, H) => { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, W, H, H * 0.12); g.fill(); g.strokeStyle = INK; g.fillStyle = INK;
    const n = Math.round(len * 100), z = o.zahlen || 10; g.font = `700 ${Math.round(H * 0.36)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (let i = 0; i <= n; i++) { const x = 4 + i / n * (W - 8), lang = i % 10 === 0, mitte = i % 5 === 0; g.lineWidth = lang ? 3 : mitte ? 2 : 1.2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * (lang ? 0.4 : mitte ? 0.3 : 0.18)); g.stroke();
      if (i % z === 0) g.fillText(String(i), Math.min(W - 14, Math.max(14, x)), H * 0.86); } }, o.ppu || 600));
  return flach(schild(len, breite, (g, W, H) => { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, W, H, H * 0.18); g.fill(); g.strokeStyle = INK; g.fillStyle = INK;
    const n = Math.round(len * 10), off = o.null ?? 0; g.font = `700 ${Math.round(H * 0.42)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (let i = 0; i <= n; i++) { const x = i / n * W, cm = i - Math.round(off * 10), big = cm % 5 === 0; g.lineWidth = big ? 3 : 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * (big ? 0.42 : 0.26)); g.stroke();
      if (cm % (o.zahlen || 10) === 0 && i > 0 && i < n) g.fillText(String(Math.abs(cm)), x, H * 0.9); } }, 200));
}

/* ------------------------------------------------------------------ Geräte */
export function knopf(r = 0.15) {
  const g = new THREE.Group(), k = rcyl(r, 0.13, C.tinte, 0.035); k.rotation.x = Math.PI / 2; g.add(k);
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.035, r * 0.75, 0.02), mat(C.weiss)); p.position.set(0, r * 0.52, 0.135); g.add(p); return g;
}
export function griff(r = 0.085) { return kugel(r, C.tinte); }
export function buchse(color) {
  const g = new THREE.Group(), a = rcyl(0.085, 0.05, color, 0.015); a.rotation.x = Math.PI / 2; g.add(a);
  const b = rcyl(0.04, 0.06, C.tinte, 0.01); b.rotation.x = Math.PI / 2; g.add(b); return g;
}
export function geraet(color, w, h, d, titel) {
  const g = new THREE.Group(), body = rbox(w, h, d, color, 0.11); body.position.y = h / 2; g.add(body);
  const pw = w - 0.2, ph = h - 0.2;
  const front = schild(pw, ph, (c, W, H) => { c.fillStyle = '#fbf8f3'; c.beginPath(); c.roundRect(0, 0, W, H, 26); c.fill();
    c.fillStyle = INK; c.font = `800 ${Math.round(256 * 0.125)}px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(titel, 256 * 0.1, 256 * 0.14); });
  front.position.set(0, h / 2, d / 2 + 0.004); g.add(front);
  const led = kugel(0.04, C.gruen); led.material = toon({ color: C.gruen, emissive: 0x46e06f, emissiveIntensity: 0.5 });
  glows.push({ m: led.material, on: 0.5, off: 1.2 }); led.position.set(w / 2 - 0.2, h - 0.23, d / 2 + 0.01); g.add(led);
  g.userData = { w, h, d }; return g;
}
export function netz(titel, o = {}) {
  const w = o.w || 1.9, h = 1.3, d = 1.2, g = geraet(o.farbe || C.gelb, w, h, d, titel);
  const k = knopf(); k.position.set(-w / 2 + 0.42, 0.36, d / 2 + 0.01); g.add(k);
  const disp = anzeige(0.86, 0.36); disp.position.set(-w / 2 + 0.6, 0.83, d / 2 + 0.012); g.add(disp);
  const bp = buchse(C.rot), bm = buchse(C.blau); bp.position.set(w / 2 - 0.36, 0.72, d / 2 + 0.01); bm.position.set(w / 2 - 0.36, 0.34, d / 2 + 0.01); g.add(bp, bm);
  const s1 = text('+', 0.16, 0.16), s2 = text('−', 0.16, 0.16); s1.position.set(w / 2 - 0.6, 0.72, d / 2 + 0.008); s2.position.set(w / 2 - 0.6, 0.34, d / 2 + 0.008); g.add(s1, s2);
  Object.assign(g.userData, { knob: k, disp, plus: new THREE.Vector3(w / 2 - 0.36, 0.72, d / 2 + 0.03), minus: new THREE.Vector3(w / 2 - 0.36, 0.34, d / 2 + 0.03) });
  return g;
}
export function messgeraet(titel, o = {}) {
  const w = o.w || 1.7, h = 1.05, d = 1.0, g = geraet(C.lila, w, h, d, titel);
  const disp = anzeige(w - 0.6, 0.36); disp.position.set(-0.08, 0.6, d / 2 + 0.012); g.add(disp);
  const b = buchse(C.tinte); b.position.set(-w / 2 + 0.24, 0.24, d / 2 + 0.01); g.add(b);
  const b2 = buchse(C.tinte); b2.position.set(w / 2 - 0.24, 0.24, d / 2 + 0.01); g.add(b2);
  Object.assign(g.userData, { disp, ein: new THREE.Vector3(-w / 2 + 0.24, 0.24, d / 2 + 0.03), aus: new THREE.Vector3(w / 2 - 0.24, 0.24, d / 2 + 0.03) }); return g;
}
export function stativ(h) {
  const g = new THREE.Group(); g.add(rcyl(0.5, 0.1, C.tinte, 0.04)); g.add(stab([0, 0.08, 0], [0, h, 0], 0.04, C.metall, 'metall'));
  const cap = kugel(0.045, C.metall, 'metall'); cap.position.y = h; g.add(cap); return g;
}
export function muffe() { const g = new THREE.Group(); g.add(rbox(0.17, 0.17, 0.17, C.tinte, 0.04)); const s = rcyl(0.04, 0.09, C.tinte, 0.012); s.rotation.z = -Math.PI / 2; s.position.x = 0.08; g.add(s); return g; }

export function baustein(w, d, titel, o = {}) {
  const g = new THREE.Group(), b = rbox(w, 0.3, d, C.weiss, 0.1); b.position.y = 0.15; g.add(b);
  if (titel) { const t = flach(text(titel, Math.min(w - 0.16, 1.6), 0.2, { size: 0.7 })); t.position.set(0, 0.303, d / 2 - 0.17); g.add(t); }
  g.userData.buchsen = {}; g.kontakt = (name, x, z, color = C.tinte) => { const k = rcyl(0.12, 0.13, color, 0.03); k.position.set(x, 0.3, z); g.add(k); const m = rcyl(0.07, 0.03, C.metall, 0.01, 'metall'); m.position.set(x, 0.43, z); g.add(m); g.userData.buchsen[name] = new THREE.Vector3(x, 0.46, z); return g; };
  return g;
}
export function umschalter(titel, links, rechts) {
  const g = baustein(1.9, 1.7, titel); g.kontakt('l', -0.5, -0.5).kontakt('r', 0.5, -0.5).kontakt('m', 0, 0.42);
  const hebel = new THREE.Group(); hebel.position.set(0, 0.5, 0.42); const arm = rbox(0.11, 0.07, 1.0, C.tinte, 0.03); arm.position.z = -0.44; hebel.add(arm); hebel.add(stab([0, 0, -0.52], [0, 0.26, -0.52], 0.04, C.tinte));
  const gk = griff(0.11); gk.position.set(0, 0.32, -0.52); hebel.add(gk); g.add(hebel);
  for (const [x, t] of [[-0.62, links], [0.62, rechts]]) { const l = flach(text(t, 0.6, 0.17, { size: 0.72 })); l.position.set(x, 0.303, 0.02); g.add(l); }
  const W = Math.atan2(0.5, 0.92); let ziel = W, akt = W; g.userData.hebel = hebel; g.userData.griff = gk; g.userData.stell = l => { ziel = l ? W : -W; }; g.userData.schritt = dt => { akt += (ziel - akt) * Math.min(1, dt * 14); hebel.rotation.y = akt; };
  hebel.rotation.y = akt; return g;
}
/* Ein-Aus-Schalter mit zwei Buchsen (Hebelschalter). Buchsen 'm' und 'r' liegen wie beim Umschalter, so passen dieselben Kabel.
   ud.stell(offen): true = aus (Hebel hochgeklappt), false = ein. */
export function schalter(titel = 'Schalter') {
  const g = baustein(1.9, 1.7, titel); g.kontakt('m', 0, 0.42).kontakt('r', 0.5, -0.5);
  const dx = 0.5, dz = -0.92, len = Math.hypot(dx, dz), hebel = new THREE.Group(); hebel.position.set(0, 0.5, 0.42); hebel.rotation.order = 'YXZ'; hebel.rotation.y = Math.atan2(-dx, -dz);
  const L2 = len - 0.3, arm = rbox(0.11, 0.07, L2, C.tinte, 0.03); arm.position.z = -L2 / 2; hebel.add(arm);
  const gk = griff(0.11); gk.position.set(0, 0.22, -L2 + 0.12); hebel.add(gk, stab([0, 0, -L2 + 0.12], [0, 0.22, -L2 + 0.12], 0.04, C.tinte));
  const zunge = rbox(0.16, 0.12, 0.16, C.metall, 0.02, 'metall'); zunge.position.set(dx / len * (L2 + 0.02), 0.4, 0.42 + dz / len * (L2 + 0.02)); g.add(zunge); g.add(hebel);
  for (const [x, z, t] of [[-0.55, -0.35, 'aus'], [0.75, 0.15, 'ein']]) { const l = flach(text(t, 0.5, 0.17, { size: 0.72 })); l.position.set(x, 0.303, z); g.add(l); }
  const OFFEN = 0.75; let ziel = OFFEN, akt = OFFEN;
  Object.assign(g.userData, { hebel, griff: gk, stell: offen => { ziel = offen ? OFFEN : 0; }, schritt: dt => { akt += (ziel - akt) * Math.min(1, dt * 14); hebel.rotation.x = akt; } });
  hebel.rotation.x = akt; return g;
}
export function stoppuhr() {
  const g = new THREE.Group(), b = rbox(0.8, 0.16, 1.0, C.lila, 0.08); b.position.y = 0.08; g.add(b);
  const d = anzeige(0.62, 0.3); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.163, 0.12); g.add(d);
  const k = rcyl(0.11, 0.1, C.tinte, 0.03); k.position.set(0, 0.16, -0.3); g.add(k); Object.assign(g.userData, { disp: d, knopf: k }); return g;
}

/* ------------------------------------------------------------------ Labor */
export function createLab(def) {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const PR = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(PR);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(); const BG_HELL = canvasTex(4, 256, (g, W, H) => { const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, '#eef3fb'); r.addColorStop(1, '#d6e3f3'); g.fillStyle = r; g.fillRect(0, 0, W, H); }), BG_DUNKEL = new THREE.Color(0x0f0e17); scene.background = BG_HELL;
  const tw = def.tisch?.w || 11, td = def.tisch?.d || 7;
  const target = new THREE.Vector3(0, 0.9, 0), DIR = new THREE.Vector3(0.55, 0.75, 1).normalize();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80); cam.position.copy(target).addScaledVector(DIR, 30);
  const ctl = new OrbitControls(cam, canvas); ctl.target.copy(target); ctl.enableDamping = true; ctl.enablePan = true; ctl.screenSpacePanning = true; ctl.minPolarAngle = 0.25; ctl.maxPolarAngle = 1.35; ctl.minZoom = 0.6; ctl.maxZoom = 4; ctl.update();
  const hemi = new THREE.HemisphereLight(0xffffff, 0xf1ebe3, 1.9), sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-5.5, 9, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 1.5; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.intensity = 0.42;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(hemi, sun);

  /* Tisch: weißer Experimentiertisch mit Beinen */
  const LH = 3.2, tg = new THREE.Group(); scene.add(tg);
  const platte = rbox(tw, 0.36, td, C.weiss, 0.16); platte.position.y = -0.18; platte.castShadow = false; tg.add(platte);
  const zarge = rbox(tw - 0.9, 0.5, td - 0.9, 0xf1ebe3, 0.06); zarge.position.y = -0.55; zarge.castShadow = false; tg.add(zarge);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = rbox(0.42, LH, 0.42, 0xf1ebe3, 0.12); b.position.set(sx * (tw / 2 - 0.55), -0.2 - LH / 2, sz * (td / 2 - 0.55)); b.castShadow = false; tg.add(b); }
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: 0x3a4f7a, opacity: 0.12 })); boden.rotation.x = -Math.PI / 2; boden.position.y = -0.2 - LH; boden.receiveShadow = true; boden.userData.modell = true; scene.add(boden);
  for (const o of tg.children) o.castShadow = true;
  const raster = flach(schild(tw - 0.6, td - 0.6, (g, W, H) => { const u = W / (tw - 0.6); g.strokeStyle = 'rgba(63,60,56,.05)'; g.lineWidth = 2;
    for (let x = -Math.ceil(tw); x <= tw; x++) { const px = W / 2 + x * u; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke(); }
    for (let z = -Math.ceil(td); z <= td; z++) { const py = H / 2 + z * u; g.beginPath(); g.moveTo(0, py); g.lineTo(W, py); g.stroke(); } }, 64));
  raster.material.alphaTest = 0; raster.material.depthWrite = false; raster.position.y = 0.003; scene.add(raster);
  /* Zettel, Stift und zwei Hocker */
  const deko = new THREE.Group(); scene.add(deko);
  { const [zx, zz, zr] = def.zettel || [tw / 2 - 1.05, td / 2 - 0.85, -0.18], zg = new THREE.Group(); zg.position.set(zx, 0, zz); zg.rotation.y = zr; deko.add(zg);
    const blatt = rbox(1.05, 0.025, 1.4, C.weiss, 0.01); blatt.position.y = 0.0125; zg.add(blatt);
    const lin = flach(schild(0.95, 1.3, (g, W, H) => { g.strokeStyle = 'rgba(74,151,242,.28)'; g.lineWidth = 3; for (let y = 0.14; y < 1; y += 0.075) { g.beginPath(); g.moveTo(W * 0.06, y * H); g.lineTo(W * 0.94, y * H); g.stroke(); }
      g.strokeStyle = 'rgba(63,60,56,.55)'; g.lineWidth = 4; g.lineCap = 'round'; for (const [y, l] of [[0.215, 0.62], [0.29, 0.48], [0.44, 0.7], [0.515, 0.36]]) { g.beginPath(); g.moveTo(W * 0.1, y * H - 4); for (let x = 0.1; x < l; x += 0.03) g.lineTo(W * x, y * H - 4 - 5 * Math.sin(x * 61)); g.stroke(); } }, 160));
    lin.position.y = 0.027; zg.add(lin);
    const stift = new THREE.Group(); stift.position.set(0.62, 0.05, 0.1); stift.rotation.y = 0.5; zg.add(stift);
    const sch = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 6), mat(C.gelb)); sch.rotation.z = Math.PI / 2; sch.castShadow = true; stift.add(sch);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), mat(0xf1d6b0)); sp.rotation.z = -Math.PI / 2; sp.position.x = 0.57; stift.add(sp);
    const mi = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 6), mat(C.tinte)); mi.rotation.z = -Math.PI / 2; mi.position.x = 0.655; stift.add(mi);
    const gu = rcyl(0.047, 0.12, 0xf3a3a0, 0.02); gu.rotation.z = Math.PI / 2; gu.position.x = -0.5; stift.add(gu);
    deko.userData.zettel = zg; }
  const HH = 2.1, hocker = [];
  for (const hz of [-td * 0.25, td * 0.12]) { const h = new THREE.Group(); h.position.set(tw / 2 + 1.2, -0.2 - LH, hz); h.rotation.y = hz * 0.4;
    const sitz = rcyl(0.62, 0.22, 0xf1ebe3, 0.09, undefined, 40); sitz.position.y = HH - 0.22; h.add(sitz);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; h.add(stab([0.34 * Math.cos(a), HH - 0.2, 0.34 * Math.sin(a)], [0.5 * Math.cos(a), 0, 0.5 * Math.sin(a)], 0.06, C.weiss)); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 32), mat(C.weiss)); ring.rotation.x = Math.PI / 2; ring.position.y = HH * 0.38; h.add(ring);
    deko.add(h); hocker.push(h); }
  const FIT = [];
  for (const h of hocker) FIT.push(Object.assign(h.position.clone().add(new THREE.Vector3(0.7, HH, 0)), { bein: true }));
  for (const x of [-tw / 2, tw / 2]) for (const z of [-td / 2, td / 2]) FIT.push(new THREE.Vector3(x, 0, z), Object.assign(new THREE.Vector3(x * 0.92, -0.2 - LH, z * 0.92), { bein: true }), new THREE.Vector3(x * 0.6, def.hoehe || 2.4, z * 0.6));

  /* ---------------- Teile und Aufbau */
  const parts = {}, frames = [], tweens = [];
  function part(name, obj, o = {}) {
    scene.add(obj); obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj), p = { name, obj, home: obj.position.clone(), t: 0, label: o.label || name, text: o.text || '', box, cable: false, plan: o.plan || {} };
    if (o.blob === true && isFinite(box.min.x)) {
      const w = box.max.x - box.min.x, d = box.max.z - box.min.z;
      const b = new THREE.Mesh(new THREE.PlaneGeometry((w + 0.3) * 1.5, (d + 0.3) * 1.5), new THREE.MeshBasicMaterial({ map: null, transparent: true, opacity: 0.34, depthWrite: false }));
      b.rotation.x = -Math.PI / 2; b.userData.modell = true; b.renderOrder = 2;
      b.position.set((box.min.x + box.max.x) / 2 - p.home.x, 0.007 - p.home.y, (box.min.z + box.max.z) / 2 - p.home.z); p.blob = b; p.blobY = b.position.y; obj.add(b);
    }
    obj.visible = false; return parts[name] = p;
  }
  function kabel(name, pts, color, o = {}) {
    const g = new THREE.Group(), r = o.r || 0.06; let tube, pa, pb;
    const build = P => { if (tube) { g.remove(tube, pa, pb); tube.geometry.dispose(); }
      tube = rohr(P, r, color); g.add(tube); const cv = tube.userData.curve;
      const plug = (u, s) => { const m = rcyl(r * 1.45, 0.24, color === C.tinte ? 0x5b5751 : color, 0.03); const tg = cv.getTangentAt(u).multiplyScalar(s); m.quaternion.setFromUnitVectors(UP, tg);
        m.position.copy(cv.getPointAt(u)).addScaledVector(tg, -0.22); const h = new THREE.Group(); h.add(m); return h; };
      pa = plug(0, -1); pb = plug(1, 1); g.add(pa, pb); p.tube = tube; p.pa = pa; p.pb = pb; p.pts = P; p.count = tube.geometry.index.count; };
    scene.add(g); const p = { name, obj: g, home: g.position.clone(), t: 0, label: o.label || 'Kabel', text: o.text || '', cable: true, color, plan: {} };
    build(pts); p.setPts = P => { build(P); setT(p, p.t); }; g.visible = false; return parts[name] = p;
  }
  function setT(p, t) {
    p.t = t; const e = ease(t); p.obj.visible = t > 0;
    if (p.cable) { p.tube.geometry.setDrawRange(0, Math.floor(p.count * t / 6) * 6); p.pa.scale.setScalar(Math.max(0.001, Math.min(1, t * 8))); p.pb.scale.setScalar(Math.max(0.001, Math.min(1, (t - 0.88) / 0.12))); return; }
    const dy = 2.8 * (1 - e); p.obj.position.y = p.home.y + dy; p.obj.scale.setScalar(0.94 + 0.06 * e);
    if (p.blob) { p.blob.position.y = p.blobY - dy / (0.94 + 0.06 * e); p.blob.scale.setScalar(Math.max(0.001, e)); }
  }
  const V = []; let vi = 0, ops = [], cur = null, wait = 0, ready = false, firstBuild = true, halt = false, bauN = 0, bauI = 0, gezeigt = null;
  function wanted() { const v = V[vi]; return typeof v.parts === 'function' ? v.parts() : v.parts; }
  function rebuild() {
    const want = wanted(), slow = firstBuild; ops = []; cur = null; wait = slow ? 0.6 : 0; gezeigt = null; bauI = 0;
    const outs = Object.values(parts).filter(p => p.t > 0 && !want.includes(p.name)); if (outs.length) ops.push({ out: outs, dur: 0.32, t: 0 });
    for (const n of want) { const p = parts[n]; if (!p) throw new Error('Teil fehlt: ' + n); if (p.t < 1) ops.push({ in: p, dur: slow ? (p.cable ? 1.3 : 1.15) : (p.cable ? 0.45 : 0.4), pause: slow ? 0.3 : 0.05, t: 0 }); }
    /* Erster Aufbau (Thorsten 30.11.2026): Teil für Teil im Dialog, weiter geht es erst nach einem Klick. Beim Versuchswechsel fliegen die Teile wie bisher von selbst. */
    bauN = ops.filter(o => o.in).length; halt = slow && bauN > 0;
    ready = false; document.body.classList.remove('ready'); hinweis(); if (!ops.length) becameReady();
  }
  function becameReady() { const erst = firstBuild; ready = true; firstBuild = false; halt = false; V[vi].enter?.(); hintAt = performance.now() + 400; document.body.classList.add('ready'); hinweis(); resize(); dispatchEvent(new CustomEvent('labor:bereit', { detail: { vi, n: V.length, erst } })); }
  function stepOps(dt) {
    if (ready || halt) return;
    if (!cur) { if (wait > 0) { wait -= dt; return; } cur = ops.shift(); if (!cur) { becameReady(); return; } if (cur.in) { gezeigt = cur.in; bauI++; } hinweis(); }
    cur.t += dt / cur.dur; const e = Math.min(1, cur.t);
    if (cur.out) cur.out.forEach(p => setT(p, 1 - e)); else setT(cur.in, e);
    if (e >= 1) { const dialog = firstBuild && cur.in; wait = cur.pause || 0; cur = null; if (dialog) { halt = true; wait = 0; hinweis(); } else if (!ops.length && wait <= 0) becameReady(); }
  }
  function skip() { if (cur?.out) cur.out.forEach(p => setT(p, 0)); if (cur?.in) setT(cur.in, 1); for (const o of ops) { if (o.out) o.out.forEach(p => setT(p, 0)); else setT(o.in, 1); } ops = []; cur = null; wait = 0; becameReady(); }
  /* „Weiter“ im Aufbau-Dialog: Ein Teil im Flug setzt sofort auf, dann kommt das nächste. Nach dem letzten Teil ist das Labor bereit. */
  function weiter() { if (ready) return; if (cur?.in) { setT(cur.in, 1); cur = null; } halt = false; wait = 0; if (!ops.length && !cur) becameReady(); }
  function hinweis() { const el = $('#hinweis'); if (!el) return; el.hidden = ready || !firstBuild; if (el.hidden) return;
    const p = gezeigt, letzter = p && !ops.length;
    $('#hin-l').textContent = p ? p.label : def.titel; $('#hin-n').textContent = p ? `${bauI} von ${bauN}` : '';
    $('#hin-t').innerHTML = bruch(p ? (p.text || p.label) : (def.intro || 'Wir bauen den Versuch Teil für Teil auf.'));
    $('#hin-w').textContent = !p ? 'Aufbau starten' : letzter ? 'Los geht’s' : 'Weiter'; $('#hin-x').hidden = !!letzter; }

  /* ---------------- Größen, Regler, Einblendungen */
  const P = {}, toggles = {};
  function param(key, o) { const fs = []; const p = P[key] = { key, dec: 1, unit: '', ...o, v: o.value, on: f => { fs.push(f); return p; },
    set(v) { v = Math.round(v / p.step) * p.step; v = Math.min(p.max, Math.max(p.min, +v.toFixed(6))); if (v === p.v) return false; p.v = v; fs.forEach(f => f(v)); return true; }, txt: () => fmt(p.v, p.dec) + (p.unit ? ' ' + p.unit : '') }; return p; }
  function toggle(key, label, fn, o = {}) { toggles[key] = { key, label, fn, on: false, wenn: o.wenn }; }
  const tLabel = t => (typeof t.label === 'function' ? t.label() : t.label);
  /* Einblendungen, die im neuen Versuch nicht angeboten werden, gehen aus. */
  const togglesAufraeumen = () => Object.values(toggles).forEach(t => { if (t.on && t.wenn && !t.wenn()) { t.on = false; t.fn?.(false); } });
  const isOn = k => !!toggles[k]?.on;

  /* ---------------- Greifen */
  const handles = []; let hov = null, grab = null, hintAt = 0, hintI = -1;
  const ringM = new THREE.MeshBasicMaterial({ color: C.blau, transparent: true, opacity: 0, depthTest: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 10, 48), ringM); ring.renderOrder = 30; ring.userData.modell = true; ring.visible = false; scene.add(ring);
  const ringS = { o: 0, k: 1, pulse: 0 };
  function handle(h) {
    h.active = h.active || (() => true); h.pick = [].concat(h.pick); h.pick.forEach(o => o.userData.h = h);
    if (h.guide) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: C.blau, transparent: true, opacity: 0.55, depthTest: false });
      const bar = (a, b) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), m); setStab(s, a, b); s.renderOrder = 28; g.add(s); };
      if (h.kind === 'achse') { const [a, b] = h.guide; bar(a, b); const n = new THREE.Vector3(b[2] - a[2], 0, -(b[0] - a[0])).normalize().multiplyScalar(0.09);
        for (const q of [a, b]) bar([q[0] - n.x, q[1], q[2] - n.z], [q[0] + n.x, q[1], q[2] + n.z]); }
      else { const [x0, x1, z0, z1, y] = h.guide; bar([x0, y, z0], [x1, y, z0]); bar([x1, y, z0], [x1, y, z1]); bar([x1, y, z1], [x0, y, z1]); bar([x0, y, z1], [x0, y, z0]); }
      g.visible = false; modell(g); scene.add(g); h.guideObj = g; }
    handles.push(h); return h;
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3(), plane = new THREE.Plane();
  const setRay = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam); };
  function pickHandle(e) {
    if (!ready) return null; setRay(e); const act = handles.filter(h => h.active());
    const hit = ray.intersectObjects(act.flatMap(h => h.pick), true)[0];
    if (hit) { let o = hit.object; while (o && !o.userData.h) o = o.parent; if (o && o.userData.h.active()) return o.userData.h; }
    let best = null, bd = e.pointerType === 'touch' ? 44 : 22; const r = canvas.getBoundingClientRect();
    for (const h of act) { tmp.copy(h.ring.pos()).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * r.width + r.left - e.clientX, (1 - tmp.y) / 2 * r.height + r.top - e.clientY); if (d < bd) { bd = d; best = h; } }
    return best;
  }
  function axisT(h, p0) { const d = h.axis, o = ray.ray.origin, r = ray.ray.direction; tmp.subVectors(p0, o);
    const a = d.dot(d), b = d.dot(r), c = r.dot(r), dd = d.dot(tmp), ee = r.dot(tmp), den = a * c - b * b; return Math.abs(den) < 1e-6 ? 0 : (b * ee - c * dd) / den; }
  canvas.addEventListener('pointerdown', e => { const h = pickHandle(e); if (!h) return; e.preventDefault(); grab = { h, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; ctl.enabled = false; canvas.setPointerCapture(e.pointerId);
    if (h.kind === 'achse') { grab.v0 = h.get(); grab.o = h.ring.pos().clone(); grab.t0 = axisT(h, grab.o); }
    if (h.kind === 'flaeche') { plane.set(UP, -h.y); ray.ray.intersectPlane(plane, tmp); grab.p0 = tmp.clone(); grab.v0 = h.get().slice(); }
    if (h.kind === 'knopf') grab.v0 = h.get();
    hov = h; ringS.k = 1.18; if (h.guideObj) h.guideObj.visible = true; document.body.classList.add('greift'); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => {
    if (grab) { const h = grab.h; setRay(e); grab.moved = grab.moved || Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 4; let ch = false;
      if (h.kind === 'achse') ch = h.set(grab.v0 + (axisT(h, grab.o) - grab.t0) * (h.scale || 1));
      if (h.kind === 'flaeche' && ray.ray.intersectPlane(plane, tmp)) ch = h.set([grab.v0[0] + tmp.x - grab.p0.x, grab.v0[1] + tmp.z - grab.p0.z]);
      if (h.kind === 'knopf') ch = h.set(grab.v0 + ((e.clientX - grab.x) - (e.clientY - grab.y)) * (h.max - h.min) / (h.weg || 240));
      if (ch && h.kind !== 'flaeche') ringS.pulse = 1; return; }
    if (e.pointerType === 'touch') return; const h = pickHandle(e); if (h !== hov) { hov = h; ringS.k = 1; } canvas.style.cursor = h ? (h.kind === 'tipp' ? 'pointer' : 'grab') : ''; });
  const drop = e => { if (!grab) return; const h = grab.h; if (h.kind === 'tipp' && !grab.moved) h.tap(); h.drop?.(); if (h.guideObj) h.guideObj.visible = false; ringS.k = 1; ringS.pulse = 1; grab = null; ctl.enabled = true; document.body.classList.remove('greift'); canvas.style.cursor = '';
    if (e.pointerType === 'touch') hov = null; };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  function stepRing(dt) {
    if (hov && !grab && !hov.active()) hov = null; if (ringS.hint && !ringS.hint.active()) { ringS.hint = null; }
    let h = hov;
    if (!h && ready && hintAt && performance.now() > hintAt) { const act = handles.filter(x => x.active() && x.hinweis !== false); hintI++; if (hintI < act.length) { h = act[hintI]; hintAt = performance.now() + 520; ringS.pulse = 1; ringS.hint = h; } else { hintAt = 0; hintI = -1; ringS.hint = null; } }
    if (!h && ringS.hint && hintAt) h = ringS.hint;
    const goal = h ? (grab ? 1 : 0.85) : 0; ringS.o += (goal - ringS.o) * Math.min(1, dt * 14); ringS.pulse = Math.max(0, ringS.pulse - dt * 4.5);
    ring.visible = ringS.o > 0.02; ringM.opacity = ringS.o; if (!h) return;
    ring.position.copy(h.ring.pos()); if (h.ring.face === 'vorn') ring.rotation.set(0, 0, 0); else ring.rotation.set(Math.PI / 2, 0, 0);
    ring.scale.setScalar(h.ring.r * ringS.k * (1 + 0.16 * ringS.pulse));
  }
  function bindNetz(dev, getP) {
    const k = dev.userData.knob, w = new THREE.Vector3();
    handle({ kind: 'knopf', pick: k, get: () => getP().v, set: v => getP().set(v), get min() { return getP().min; }, get max() { return getP().max; }, active: () => parts[dev.userData.part]?.t >= 1 && !!getP(),
      ring: { pos: () => k.getWorldPosition(w).add(_d.set(0, 0, 0.1)), r: 0.25, face: 'vorn' } });
    frames.push(() => { const p = getP(); if (!p) { dev.userData.disp.set('—'); return; } k.rotation.z = 2.3 - 4.6 * (p.v - p.min) / (p.max - p.min); dev.userData.disp.set(ready ? p.txt() : '0'); });
  }
  const welt = (dev, v) => v.clone().add(dev.position);

  /* ---------------- Oberfläche: Bedienfeld als Seitenblatt, Diagramm und Messwerte als Blatt von unten */
  document.body.insertAdjacentHTML('beforeend', `
<section class="panel" id="ui"><button id="ui-tab" type="button" aria-label="Bedienfeld ein- und ausklappen" aria-expanded="true"><span></span></button><div id="ui-in">
  <div class="kopf"><h1>${esc(def.titel)}</h1><div class="labs" id="labs"></div></div>
  <div class="toggle" id="vs" role="group" aria-label="Versuch"></div><div class="vk"><h2 id="vname"></h2><button id="f-mehr" type="button" hidden aria-expanded="false">mehr</button></div><p class="frage" id="frage"></p>
  <div id="wahl"></div><div id="regler"></div><div class="row" id="knoepfe"></div><div class="gauges" id="gauges"></div>
  <div class="row" id="mrow"><button class="chip" id="b-mess" type="button">Messwert festhalten</button><button class="chip" id="b-licht" type="button" hidden>Licht aus</button></div></div></section>
<div id="hinweis" class="panel" role="dialog" aria-label="Aufbau" hidden><div class="hin-k"><b id="hin-l"></b><span id="hin-n"></span></div><p id="hin-t" aria-live="polite"></p><div class="hin-b"><button id="hin-x" type="button">Überspringen</button><button id="hin-w" type="button">Weiter</button></div></div>
<section class="panel" id="sheet" aria-hidden="true"><button id="sh-griff" type="button" aria-label="Blatt schließen"><span></span></button><b id="sh-t"></b>
  <div id="sh-diag"><canvas id="diag"></canvas><p class="cap" id="diag-cap"></p><div class="row" id="diag-row"></div></div>
  <div id="sh-plan"><div id="plan"></div><p class="cap" id="plan-cap"></p></div>
  <div id="sh-schirm"><div id="schirm"></div><p class="cap" id="schirm-cap"></p></div>
  <div id="sh-mess"><div class="tabw"><table id="mtab"></table></div><div class="row"><button class="chip" id="m-last" type="button">Letzte Zeile löschen</button><button class="chip" id="m-clr" type="button">Alles löschen</button></div></div>
</section>
<nav id="bar" aria-label="Einblendungen"></nav>`);
  let sheet = null, dark = false, diagAlt = false, fitOn = true, uiZu = false, zeitAn = true;
  const zs = []; let zt = 0, zLast = -1;
  const wahlen = () => [].concat(V[vi].wahl || []).filter(w => !w.hidden);
  function openSheet(k) { sheet = sheet === k ? null : k; const s = $('#sheet'); s.classList.toggle('auf', !!sheet); s.setAttribute('aria-hidden', !sheet); renderBar();
    if (sheet) { $('#sh-diag').hidden = sheet !== 'diag'; $('#sh-mess').hidden = sheet !== 'mess'; $('#sh-plan').hidden = sheet !== 'plan'; $('#sh-schirm').hidden = sheet !== 'schirm'; $('#sh-t').textContent = { diag: 'Diagramm', mess: 'Messwerte', plan: V[vi].planName || 'Schaltplan', schirm: V[vi].schirmName || 'Oszilloskop' }[sheet];
      if (sheet === 'plan') { const pl = V[vi].plan; $('#plan').innerHTML = typeof pl.svg === 'function' ? pl.svg() : pl.svg; $('#plan-cap').innerHTML = bruch(pl.text || ''); }
      if (sheet === 'schirm') renderSchirm(); if (sheet === 'mess') renderMess(); else renderDiagRow(); }
    resize(); }
  /* Oszilloskop-Schirm als Blatt: dasselbe Canvas wie auf dem Gerät, groß und lesbar.
     Andere Blätter mit eigenem Bild (z. B. Papierstreifen): v.schirmName, v.schirmText (Text oder Funktion). */
  const schirmVon = v => (typeof v.schirm === 'function' ? v.schirm() : v.schirm);
  function renderSchirm() { const v = V[vi], o = schirmVon(v), c = o?.userData?.tex?.image; const el = $('#schirm'); if (!c) { el.replaceChildren(); return; } if (c.parentNode !== el) el.replaceChildren(c);
    const t = typeof v.schirmText === 'function' ? v.schirmText() : v.schirmText; $('#schirm-cap').innerHTML = bruch(t ?? 'Ein Kästchen heißt DIV. Unten steht, was ein Kästchen bedeutet.'); }
  $('#sh-griff').onclick = () => openSheet(sheet); $('#hin-x').onclick = skip; $('#hin-w').onclick = weiter;
  $('#ui-tab').onclick = () => { uiZu = !uiZu; $('#ui').classList.toggle('zu', uiZu); document.body.classList.toggle('ui-zu', uiZu); $('#ui-tab').setAttribute('aria-expanded', !uiZu); resize(); };
  function renderBar() {
    const v = V[vi], fix = [...(v.plan ? [['plan', v.planName || 'Schaltplan']] : []), ...(v.schirm ? [['schirm', v.schirmName || 'Oszilloskop']] : []), ...(v.diag || v.zeit ? [['diag', 'Diagramm']] : []), ...(v.mess ? [['mess', 'Messwerte' + (v.rows.length ? ' · ' + v.rows.length : '')]] : [])];
    const tg = Object.values(toggles).filter(t => !t.wenn || t.wenn());
    $('#bar').innerHTML = fix.map(([k, l]) => `<button class="pill${sheet === k ? ' on' : ''}" data-s="${k}" type="button">${l}</button>`).join('') + `<button class="pill" data-z="1" type="button">Zentrieren</button>` + (tg.length ? '<i></i>' : '') +
      tg.map(t => `<button class="pill ein${t.on ? ' on' : ''}" data-t="${t.key}" type="button" aria-pressed="${t.on}">${esc(tLabel(t))}</button>`).join('');
  }
  /* Start-Ansicht je Versuch: v.ansicht = { ziel: [x, y, z], zoom, handy: { ziel, zoom } }. Das Ziel rückt in die Mitte der freien Fläche.
     Ohne v.ansicht bleibt alles wie bisher (Zentrieren = ganzer Tisch). */
  let frei = null;
  function blickAuf(a) {
    ctl.target.copy(target); cam.position.copy(target).addScaledVector(DIR, 30); cam.zoom = a?.zoom || 1; cam.updateProjectionMatrix(); ctl.update();
    if (a?.ziel && frei) { const v = new THREE.Vector3(...a.ziel).sub(target).applyQuaternion(cam.quaternion.clone().invert()), z = cam.zoom;
      const hw = (cam.right - cam.left) / 2 / z, hh = (cam.top - cam.bottom) / 2 / z, cx = (cam.left + cam.right) / 2, cy = (cam.top + cam.bottom) / 2;
      const d = new THREE.Vector3(v.x - (cx - hw + frei.rx / frei.w * 2 * hw), v.y - (cy + hh - frei.ry / frei.h * 2 * hh), 0).applyQuaternion(cam.quaternion);
      ctl.target.add(d); cam.position.add(d); ctl.update(); } }
  const ansicht = () => { const a = V[vi].ansicht; return a && HANDY.matches && a.handy ? a.handy : a; };
  const zentrieren = () => blickAuf(ansicht());
  $('#bar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) openSheet(b.dataset.s); else if (b.dataset.z) zentrieren(); else { const t = toggles[b.dataset.t]; t.on = !t.on; t.fn?.(t.on); renderBar(); } });
  function renderPanel() {
    const v = V[vi];
    $('#vs').innerHTML = V.map((x, i) => `<button class="${i === vi ? 'on' : ''}" data-i="${i}" type="button" aria-label="${def.versuchWort || 'Versuch '}${i + 1}">${def.versucheKurz ? 'V' : (def.versuchWort || 'Versuch ')}${i + 1}</button>`).join(''); $('#vs').hidden = V.length < 2;
    $('#vname').textContent = v.name; $('#frage').innerHTML = bruch(v.frage || ''); $('#frage').classList.remove('auf'); $('#f-mehr').setAttribute('aria-expanded', 'false'); $('#f-mehr').textContent = 'mehr';
    renderWahl();
    $('#regler').innerHTML = (v.params || []).map(k => { const p = P[k]; return `<div class="sl"><div class="slt"><label for="r-${k}">${p.label}</label><b id="rv-${k}">${p.txt()}</b></div><input id="r-${k}" data-k="${k}" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.v}"></div>`; }).join('');
    $('#mrow').prepend($('#b-mess'), $('#b-licht')); $('#knoepfe').innerHTML = (v.buttons || []).map((b, i) => `<button class="chip" data-i="${i}" type="button">${esc(b.label)}</button>`).join(''); $('#knoepfe').hidden = !(v.buttons || []).length;
    $('#gauges').innerHTML = (v.gauges || []).map((g, i) => `<div class="gauge ${g.cls || ''}"><span>${String(g.label).includes('{{') ? bruch(g.label) : g.label}</span><b id="g-${i}"></b></div>`).join(''); $('#gauges').hidden = !(v.gauges || []).length;
    $('#b-mess').hidden = !v.mess || v.mess.knopf === false; $('#b-licht').hidden = !def.licht || v.licht === false; kompakt(); renderBar();
  }
  function renderWahl() { $('#wahl').innerHTML = wahlen().map((w, wi) => `<div class="wr"><div class="wl">${esc(w.label)}</div><div class="toggle" role="group" aria-label="${esc(w.label)}">${w.opts.map(([k, l]) => `<button class="${String(w.get()) === String(k) ? 'on' : ''}" data-w="${wi}" data-k="${k}" type="button">${esc(l)}</button>`).join('')}</div></div>`).join(''); }
  /* Messwert festhalten: über den Knopf oder lab.messen() */
  function festhalten() { const v = V[vi]; if (!ready || !v.mess) return false; const r = v.mess.get(); if (!r) return false; v.rows.push(r); renderBar(); if (sheet === 'mess') renderMess(); if (sheet === 'diag') drawDiag(); return true; }
  /* Nach Änderungen aus dem Labor heraus neu zeichnen. teil: 'wahl' (nur Wahlknöpfe), 'zeilen' (Leiste, Tabelle, Diagramm), sonst das ganze Bedienfeld. */
  function aktualisiere(teil) { if (teil === 'wahl') renderWahl(); else if (teil !== 'zeilen') renderPanel(); renderBar(); if (sheet === 'mess') renderMess(); if (sheet === 'diag') { renderDiagRow(); drawDiag(); } if (sheet === 'schirm') renderSchirm(); }
  /* Handy: Messwert-Knopf in die Knopfzeile, Leitfrage auf zwei Zeilen mit „mehr“ */
  const HANDY = matchMedia('(max-width:700px)');
  function kompakt() { const h = HANDY.matches, kn = $('#knoepfe'), mr = $('#mrow');
    for (const id of ['#b-mess', '#b-licht']) { const b = $(id); if (h && b.parentNode !== kn) kn.appendChild(b); if (!h && b.parentNode !== mr) mr.appendChild(b); }
    kn.hidden = ![...kn.children].some(b => !b.hidden);
    requestAnimationFrame(() => { const f = $('#frage'); $('#f-mehr').hidden = !h || (!f.classList.contains('auf') && f.scrollHeight <= f.clientHeight + 2); }); }
  HANDY.addEventListener?.('change', () => { kompakt(); resize(); });
  $('#f-mehr').onclick = () => { const f = $('#frage'), auf = f.classList.toggle('auf'); $('#f-mehr').textContent = auf ? 'weniger' : 'mehr'; $('#f-mehr').setAttribute('aria-expanded', auf); resize(); };
  $('#vs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || +b.dataset.i === vi) return; V[vi].leave?.(); vi = +b.dataset.i; dispatchEvent(new CustomEvent('labor:wechsel', { detail: { vi } })); togglesAufraeumen(); if (sheet) { const k = sheet; sheet = null; if ((k === 'plan' && V[vi].plan) || (k === 'schirm' && V[vi].schirm) || (k === 'diag' && (V[vi].diag || V[vi].zeit)) || (k === 'mess' && V[vi].mess)) openSheet(k); else openSheet(null); } zs.length = 0; zt = 0; zLast = -1; zKreuz = null; renderPanel(); rebuild(); resize(); if (V[vi].ansicht) zentrieren(); });
  $('#wahl').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const w = wahlen()[+b.dataset.w]; w.set(isNaN(+b.dataset.k) ? b.dataset.k : +b.dataset.k); renderPanel(); if (w.umbau) rebuild(); });
  $('#regler').addEventListener('input', e => { const k = e.target.dataset.k; if (k) P[k].set(+e.target.value); });
  $('#knoepfe').addEventListener('click', e => { const b = e.target.closest('button'); if (b && ready && b.dataset.i != null) V[vi].buttons[+b.dataset.i].fn(); });
  $('#b-mess').onclick = () => { if (!festhalten()) return; $('#b-mess').classList.add('blitz'); setTimeout(() => $('#b-mess').classList.remove('blitz'), 260); };
  $('#m-last').onclick = () => { V[vi].rows.pop(); renderMess(); renderBar(); }; $('#m-clr').onclick = () => { V[vi].rows.length = 0; renderMess(); renderBar(); };
  function renderMess() { const v = V[vi]; if (!v.mess) return; const c = v.mess.cols;
    $('#mtab').innerHTML = `<thead><tr><th>Nr.</th>${c.map(x => `<th>${x.label}</th>`).join('')}</tr></thead><tbody>${v.rows.map((r, i) => `<tr><td>${i + 1}</td>${c.map(x => `<td>${x.txt ? esc(x.txt(r)) : fmt(r[x.k], x.dec ?? 1)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${c.length + 1}" class="leer">${esc(v.mess.leer || 'Noch keine Messwerte. Stelle etwas ein und tippe auf „Messwert festhalten“.')}</td></tr>`}</tbody>`; }
  const zeigtZeit = () => { const v = V[vi]; return !!v.zeit && (zeitAn || !v.diag); };
  /* Ausgleichskurve: d.kurve (bzw. d.alt.kurve) = 'wurzel' für y = k · √x, sonst Ursprungsgerade */
  const fitArt = d => (diagAlt && d.alt ? d.alt.kurve : d.kurve);
  function renderDiagRow() { const v = V[vi], d = v.diag; let h = '';
    if (v.zeit && d) h += `<button class="chip${zeitAn ? ' on' : ''}" data-d="zeit" type="button">Zeitverlauf</button><button class="chip${!zeitAn ? ' on' : ''}" data-d="xy" type="button">Auswertung</button>`;
    if (d && !zeigtZeit()) h += (d.alt ? `<button class="chip${!diagAlt ? ' on' : ''}" data-d="0" type="button">${d.x.kurz}</button><button class="chip${diagAlt ? ' on' : ''}" data-d="1" type="button">${d.alt.kurz}</button>` : '') + ((diagAlt ? d.alt?.fit : d.fit) ? `<button class="chip${fitOn ? ' on' : ''}" data-d="fit" type="button">${fitArt(d) === 'wurzel' ? 'Ausgleichskurve' : 'Ausgleichsgerade'}</button>` : '');
    $('#diag-row').innerHTML = h; }
  $('#diag-row').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.d; if (k === 'fit') fitOn = !fitOn; else if (k === 'zeit') zeitAn = true; else if (k === 'xy') zeitAn = false; else diagAlt = k === '1'; renderDiagRow(); drawDiag(); });
  const C_CSS = { orange: '#e9602b', blau: '#4a97f2', tinte: INK, gruen: '#46a35f' };
  /* Spurfarben im Zeitverlauf: 'u' blau, 'i' orange, 't' Tinte */
  const spurFarbe = f => (f === 'i' ? C_CSS.orange : f === 't' ? (dark ? '#e8e2f0' : C_CSS.tinte) : C_CSS.blau);
  /* Zeitverlauf: Gitter je Sekunde (bei kurzem Fenster je 0,5 s). Ein Tipp ins Diagramm setzt eine Ablesemarke mit t und den Werten. */
  let zKreuz = null, zAnsicht = null;
  function drawZeit(g, W, H) {
    const z = V[vi].zeit, n = z.spuren.length, dk = dark, L = 46, R = W - 10, tEnd = Math.max(z.fenster, zs.length ? zs[zs.length - 1][0] : 0), t0 = tEnd - z.fenster, X = t => L + (t - t0) / z.fenster * (R - L), bh = (H - 24) / n;
    const step = z.step || (z.fenster <= 3 ? 0.5 : z.fenster <= 15 ? 1 : 5), gitter = dk ? '#38325f' : '#ebe4dc', grau = dk ? '#bcb4d2' : '#77716a';
    zAnsicht = { t0, tEnd, L, R };
    const kreuz = zKreuz != null && zKreuz >= t0 && zKreuz <= tEnd ? zKreuz : null; let kq = null;
    if (kreuz != null) { let bd = 1e9; for (const q of zs) { const d = Math.abs(q[0] - kreuz); if (d < bd) { bd = d; kq = q; } } }
    g.font = `600 11px ${FONT}`; g.lineWidth = 1;
    z.spuren.forEach((sp, k) => { const T = 6 + k * bh, B = T + bh - 10, Y = y => B - (y - sp.min) / (sp.max - sp.min) * (B - T), col = spurFarbe(sp.farbe);
      g.strokeStyle = gitter; g.strokeRect(L, T, R - L, B - T);
      g.globalAlpha = 0.7; for (let t = Math.ceil(t0 / step - 1e-9) * step; t <= tEnd + 1e-9; t += step) { const x = X(t); g.beginPath(); g.moveTo(x, T); g.lineTo(x, B); g.stroke(); } g.globalAlpha = 1;
      g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(R, Y(0)); g.stroke();
      g.fillStyle = grau; g.textAlign = 'right'; g.fillText(fmt(sp.max, sp.dec ?? 0), L - 5, T + 9); g.fillText(fmt(sp.min, sp.dec ?? 0), L - 5, B);
      const pts = zs.filter(q => q[0] >= t0);
      if (pts.length >= 2) {
        if (sp.flaeche) { g.fillStyle = col + '33'; g.beginPath(); g.moveTo(X(pts[0][0]), Y(0)); for (const q of pts) g.lineTo(X(q[0]), Y(q[k + 1])); g.lineTo(X(pts[pts.length - 1][0]), Y(0)); g.fill(); }
        g.strokeStyle = col; g.lineWidth = 2.2; g.lineJoin = 'round'; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[k + 1])) : g.moveTo(X(q[0]), Y(q[k + 1]))); g.stroke(); g.lineWidth = 1; }
      /* Spurname auf hellem Grund, damit die Kurve ihn nicht verdeckt */
      g.textAlign = 'left'; const tw = g.measureText(sp.label).width; g.fillStyle = dk ? 'rgba(27,24,56,.88)' : 'rgba(255,255,255,.88)'; g.fillRect(L + 2, T + 2, tw + 8, 15); g.fillStyle = col; g.fillText(sp.label, L + 6, T + 13);
      if (kq) { const x = X(kq[0]), val = kq[k + 1], txt = fmt(val, sp.dec ?? 1); g.strokeStyle = dk ? '#f6f1ea' : INK; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, T); g.lineTo(x, B); g.stroke(); g.setLineDash([]);
        g.fillStyle = col; g.beginPath(); g.arc(x, Y(val), 3.5, 0, 6.3); g.fill(); const w2 = g.measureText(txt).width + 8, xl = x + 6 + w2 > R ? x - 6 - w2 : x + 6;
        g.fillStyle = dk ? 'rgba(27,24,56,.9)' : 'rgba(255,255,255,.9)'; g.fillRect(xl, Math.min(B - 16, Math.max(T + 2, Y(val) - 8)), w2, 15); g.fillStyle = col; g.fillText(txt, xl + 4, Math.min(B - 16, Math.max(T + 2, Y(val) - 8)) + 11); } });
    g.fillStyle = grau; g.textAlign = 'center'; const lstep = step < 1 && (R - L) / z.fenster * step < 26 ? 1 : step;
    for (let t = Math.ceil(t0 / lstep - 1e-9) * lstep; t <= tEnd + 1e-9; t += lstep) { const x = X(t); if (x < L + 4 || x > R - 4) continue; g.fillText(z.tFmt ? z.tFmt(t) : fmt(t, lstep < 1 ? 1 : 0), x, H - 4); }
    g.textAlign = 'right'; g.fillText(z.tLabel || 't in s', L - 5, H - 4);
    if (kq) { g.textAlign = 'center'; g.fillStyle = dk ? '#f6f1ea' : INK; const x = Math.min(R - 24, Math.max(L + 24, X(kq[0]))); g.fillStyle = dk ? 'rgba(27,24,56,.95)' : 'rgba(255,255,255,.95)'; g.fillRect(x - 26, H - 16, 52, 15); g.fillStyle = dk ? '#f6f1ea' : INK; g.fillText(z.tFmt ? z.tFmt(kq[0]) : fmt(kq[0], 2) + ' s', x, H - 4); }
    $('#diag-cap').innerHTML = bruch(z.text ? z.text() : '');
  }
  $('#diag').addEventListener('click', e => { if (!zeigtZeit() || !zAnsicht) return; const r = $('#diag').getBoundingClientRect(), x = e.clientX - r.left, a = zAnsicht;
    if (x < a.L || x > a.R) { zKreuz = null; drawDiag(); return; } const t = a.t0 + (x - a.L) / (a.R - a.L) * (a.tEnd - a.t0);
    zKreuz = zKreuz != null && Math.abs(t - zKreuz) < (a.tEnd - a.t0) * 0.015 ? null : t; drawDiag(); });
  function drawDiag() {
    const v = V[vi], cv = $('#diag'); if (sheet !== 'diag' || !(v.diag || v.zeit)) return;
    const W = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d'); if (!W) return; cv.width = W * PR; cv.height = H * PR; g.setTransform(PR, 0, 0, PR, 0, 0);
    if (zeigtZeit()) return drawZeit(g, W, H);
    const d = v.diag, ax = diagAlt && d.alt ? d.alt : d.x, fit = diagAlt && d.alt ? d.alt.fit : d.fit, kurve = fitArt(d);
    /* Live-Punkt: mess.live() ohne Nebenwirkung; live: false = keiner; fehlt live, gilt mess.get() (ältere Labore) */
    const lf = v.mess ? (v.mess.live === undefined ? v.mess.get : v.mess.live) : null;
    const lr = ready && lf ? lf() : null, pts = v.rows.map(r => [ax.get(r), d.y.get(r), d.serie ? d.serie(r) : 0]), live = lr ? [ax.get(lr), d.y.get(lr)] : null;
    const all = live ? [...pts, live] : pts, xm = d.xmax ? d.xmax() : Math.max(1e-9, ...all.map(p => p[0])) * 1.12, ym = d.ymax ? d.ymax() : Math.max(1e-9, ...all.map(p => p[1])) * 1.15; // d.xmax, d.ymax: feste Achsen (optional)
    const nice = m => { const e = Math.pow(10, Math.floor(Math.log10(m / 4))), f = m / 4 / e; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e; };
    const x0 = d.xmin ? d.xmin() : 0, sx = nice(xm - x0), sy = nice(ym), dec = s => Math.max(0, -Math.floor(Math.log10(s) + 1e-9));
    g.font = `600 11px ${FONT}`; let yw = 0; for (let y = 0; y <= ym; y += sy) yw = Math.max(yw, g.measureText(fmt(y, dec(sy))).width);
    /* breite Zahlen an der y-Achse (z. B. 1000) rücken das Diagramm nach rechts, damit der Achsentitel frei bleibt */
    const L = Math.max(46, Math.ceil(yw) + 26), R = W - 12, T = 10, B = H - 30, X = x => L + (x - x0) / (xm - x0) * (R - L), Y = y => B - y / ym * (B - T), dk = dark;
    g.strokeStyle = dk ? '#38325f' : '#ebe4dc'; g.fillStyle = dk ? '#bcb4d2' : '#77716a'; g.lineWidth = 1;
    g.textAlign = 'center'; for (let x = Math.ceil(x0 / sx - 1e-9) * sx; x <= xm + 1e-9; x += sx) { g.beginPath(); g.moveTo(X(x), T); g.lineTo(X(x), B); g.stroke(); g.fillText(fmt(x, dec(sx)), X(x), B + 14); } // d.xmin: Achse beginnt links davon (z. B. negative Winkel)
    g.textAlign = 'right'; for (let y = 0; y <= ym; y += sy) { g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(R, Y(y)); g.stroke(); g.fillText(fmt(y, dec(sy)), L - 6, Y(y) + 4); }
    g.textAlign = 'right'; fillIdx(g, ax.label, R, H - 3); g.save(); g.translate(11, T); g.rotate(-Math.PI / 2); fillIdx(g, d.y.label, 0, 0); g.restore();
    let cap = pts.length < 2 ? 'Halte mindestens zwei Messwerte fest.' : d.text ? d.text() : ''; // d.text: Deutung ohne Ausgleichsgerade
    if (fit && fitOn && pts.length >= 2) { g.strokeStyle = dk ? '#bcb4d2' : INK; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath();
      if (kurve === 'wurzel') { const m = pts.reduce((s, p) => s + p[1] * Math.sqrt(p[0]), 0) / pts.reduce((s, p) => s + p[0], 0); const xe = Math.min(xm, (ym / m) ** 2);
        for (let i = 0; i <= 60; i++) { const x = xe * i / 60; i ? g.lineTo(X(x), Y(m * Math.sqrt(x))) : g.moveTo(X(x), Y(m * Math.sqrt(x))); } g.stroke(); g.setLineDash([]); cap = fit(m); }
      else if (kurve === 'gerade') { /* Ausgleichsgerade mit Achsenabschnitt y = a + m · x (z. B. ln-Auftragung); cap = fit(m, a) */
        const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0), sxx = pts.reduce((s, p) => s + p[0] * p[0], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0), den = n * sxx - sx * sx;
        const m = den ? (n * sxy - sx * sy) / den : 0, a = (sy - m * sx) / n, ya = x => Math.min(ym, Math.max(0, a + m * x)); let x0 = 0, x1 = xm;
        if (m < 0) x1 = Math.min(xm, a / -m); else if (m > 0 && a < 0) x0 = -a / m; g.moveTo(X(x0), Y(ya(x0))); g.lineTo(X(x1), Y(ya(x1))); g.stroke(); g.setLineDash([]); cap = fit(m, a); }
      else { const m = pts.reduce((s, p) => s + p[0] * p[1], 0) / pts.reduce((s, p) => s + p[0] * p[0], 0);
        g.moveTo(X(0), Y(0)); const xe = Math.min(xm, ym / m); g.lineTo(X(xe), Y(m * xe)); g.stroke(); g.setLineDash([]); cap = fit(m); } }
    if (d.zeichne) d.zeichne(g, { X, Y, xm, ym, L, R, T, B, dark: dk, pts }); // eigene Kurven unter den Messpunkten (z. B. Modellkurve), optional
    if (d.serie) { /* Messreihen: eigene Farbe, Punkte nach x verbunden, Legende oben rechts */
      const keys = [...new Set(pts.map(p => p[2]))], farben = [C_CSS.orange, C_CSS.blau, dk ? '#e8e2f0' : INK, C_CSS.gruen];
      keys.forEach((k, i) => { const col = farben[i % 4], ps = pts.filter(p => p[2] === k).sort((a, b) => a[0] - b[0]);
        g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); ps.forEach((p, j) => j ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); g.lineWidth = 1;
        g.fillStyle = col; for (const p of ps) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 4.5, 0, 6.3); g.fill(); }
        const t = d.serieName ? d.serieName(k) : String(k); g.textAlign = 'right'; const tw = fillIdx(g, t, R - 4, T + 12 + i * 14); g.beginPath(); g.arc(R - 10 - tw, T + 8 + i * 14, 4, 0, 6.3); g.fill(); }); }
    else { g.fillStyle = C_CSS.orange; for (const p of pts) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 4.5, 0, 6.3); g.fill(); } }
    if (live) { g.strokeStyle = C_CSS.blau; g.lineWidth = 2; g.beginPath(); g.arc(X(live[0]), Y(live[1]), 6, 0, 6.3); g.stroke(); }
    $('#diag-cap').innerHTML = bruch(cap);
  }
  $('#b-licht').onclick = () => { dark = !dark; $('#b-licht').textContent = dark ? 'Licht an' : 'Licht aus'; $('#b-licht').classList.toggle('on', dark); applyLook(); drawDiag(); };
  function applyLook() { scene.background = dark ? BG_DUNKEL : BG_HELL; boden.visible = !dark; hemi.intensity = dark ? 0.24 : 1.9; sun.intensity = dark ? 0.22 : 1.5; sun.color.set(dark ? 0x8a9bd6 : 0xffffff);
    for (const g of glows) g.m.emissiveIntensity = dark ? g.off : g.on; for (const g of GLAS) g.uniforms.uD.value = dark ? 1 : 0; document.body.classList.toggle('dark', dark); def.onLicht?.(dark); }

  /* ---------------- Renderwege */
  const rtColor = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  const normalMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.3 }, uInk: { value: new THREE.Color(0x3f3c38) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor, tNormal, tDepth; uniform vec2 uRes; uniform float uW; uniform vec3 uInk; varying vec2 vUv;
      float dep(vec2 uv){ return texture2D(tDepth, uv).x * 79.9; } vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
      void main(){ vec2 px = 1.0 / uRes; vec2 ox = vec2(uW, 0.0) * px, oy = vec2(0.0, uW) * px; float dc = dep(vUv);
        float lap = abs(dep(vUv-ox) + dep(vUv+ox) - 2.0*dc) + abs(dep(vUv-oy) + dep(vUv+oy) - 2.0*dc); float eD = smoothstep(0.05, 0.12, lap);
        vec3 nc = nrm(vUv); float nd = (1.0-dot(nc, nrm(vUv+ox))) + (1.0-dot(nc, nrm(vUv-ox))) + (1.0-dot(nc, nrm(vUv+oy))) + (1.0-dot(nc, nrm(vUv-oy)));
        float edge = max(eD, smoothstep(0.4, 0.75, nd)); vec3 col = mix(texture2D(tColor, vUv).rgb, uInk, edge);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` });
  const postScene = new THREE.Scene(), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const pm = new THREE.Mesh(tri, post); pm.frustumCulled = false; postScene.add(pm); const postCam = new THREE.Camera();
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.45, 0.6); composer.addPass(bloom); composer.addPass(new OutputPass());
  const hidden = [], vorne = new THREE.Scene();
  function render(dt) {
    renderer.shadowMap.needsUpdate = true;
    if (dark) { composer.render(dt); renderVorn(); return; }
    renderer.setRenderTarget(rtColor); renderer.render(scene, cam);
    hidden.length = 0; scene.traverse(o => { if (o.userData.modell && o.visible) { hidden.push(o); o.visible = false; } });
    scene.overrideMaterial = normalMat; scene.background = null; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = null; scene.background = dark ? BG_DUNKEL : BG_HELL; hidden.forEach(o => o.visible = true);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam); renderVorn();
  }
  /* Tafeln über allem: Ragt eine Tafel oben aus dem Bild (z. B. wenn ein Blatt offen ist und die Szene nach oben rückt), wird sie nur für dieses Bild
     so weit nach unten geschoben, dass sie ganz zu sehen ist (Review K, 30.11.2026). Tafeln, die ins Bild passen, bleiben, wo sie sind. */
  const _vu = new THREE.Vector3(), _vp = new THREE.Vector3(), _verschoben = [];
  function renderVorn() { if (!vorne.children.some(o => o.visible)) return;
    const hW = (cam.top - cam.bottom) / cam.zoom, grenze = 1 - 24 / Math.max(1, innerHeight); _vu.set(0, 1, 0).applyQuaternion(cam.quaternion); _verschoben.length = 0;
    for (const o of vorne.children) { if (!o.visible || !o.isSprite) continue; const top = _vp.copy(o.position).project(cam).y + o.scale.y / hW;
      if (top > grenze) { _verschoben.push([o, o.position.clone()]); o.position.addScaledVector(_vu, -(top - grenze) * hW / 2); } }
    renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(vorne, cam); renderer.autoClear = true;
    for (const [o, p] of _verschoben) o.position.copy(p); }
  let pxu = 60;
  /* Konturbreite in Pixeln: 28.11.2026 etwas dünner, 30.11.2026 noch einen Tick dünner (Thorsten). Unter 0,9 px beginnt die Linie zu flimmern. */
  const konturBreite = () => Math.min(1.5, Math.max(0.9, 1.1 * pxu * cam.zoom / 62)) * PR;
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h); composer.setPixelRatio(PR); composer.setSize(w, h); rtColor.setSize(w * PR, h * PR); rtNormal.setSize(w * PR, h * PR); post.uniforms.uRes.value.set(w * PR, h * PR);
    const ui = $('#ui'); let x0 = 0, x1 = w, y0 = 0, y1 = h - 70;
    if (w > 700) x0 = uiZu ? 0 : ui.offsetWidth - 40; else y0 = uiZu ? 30 : ui.offsetHeight + 4;
    if (sheet) y1 = Math.max(y0 + 120, h - $('#sheet').offsetHeight + 8);
    const aw = Math.max(160, x1 - x0 - 20), ah = Math.max(140, y1 - y0 - 16), q = cam.quaternion.clone().invert();
    let mx = 1e9, Mx = -1e9, my = 1e9, My = -1e9; for (const p of FIT) { if (p.bein && w <= 700) continue; const v = p.clone().sub(target).applyQuaternion(q); mx = Math.min(mx, v.x); Mx = Math.max(Mx, v.x); my = Math.min(my, v.y); My = Math.max(My, v.y); }
    pxu = Math.min(aw / (Mx - mx), ah / (My - my)); const rx = (x0 + x1) / 2, ry = (y0 + y1) / 2, cx = (mx + Mx) / 2, cy = (my + My) / 2; frei = { rx, ry, w, h };
    Object.assign(cam, { left: cx - rx / pxu, right: cx + (w - rx) / pxu, top: cy + ry / pxu, bottom: cy - (h - ry) / pxu }); cam.updateProjectionMatrix();
    post.uniforms.uW.value = konturBreite(); drawDiag();
  }
  addEventListener('resize', resize);

  /* ---------------- Schleife */
  const clock = new THREE.Clock(); let gT = 0, uhr = 0;
  /* Ein Simulationsschritt: Laufzeituhr, Takt der Labore, Zeitverlauf. Auch für den Selbsttest mit festem dt. */
  function sim(dt) {
    uhr += dt; for (const f of frames) f(dt); V[vi].update?.(dt);
    /* zeit.lauf(): false hält den Zeitverlauf an (z. B. während das Pendel angehalten ist) */
    if (ready && V[vi].zeit && (V[vi].zeit.lauf ? V[vi].zeit.lauf() : true)) { zt += dt; if (zt - zLast > 0.04) { zLast = zt; zs.push([zt, ...V[vi].zeit.spuren.map(s => s.get())]); if (zs.length > 4000) zs.splice(0, 1000); } }
  }
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt / t.dur; t.fn(Math.min(1, t.t)); if (t.t >= 1) { tweens.splice(i, 1); t.done?.(); } }
    stepOps(dt); sim(dt); stepRing(dt);
    _a.copy(ctl.target); ctl.target.set(Math.max(-tw / 2, Math.min(tw / 2, _a.x)), Math.max(0, Math.min(2.5, _a.y)), Math.max(-td / 2, Math.min(td / 2, _a.z))); cam.position.add(ctl.target).sub(_a);
    gT += dt; if (gT > 0.12) { gT = 0; (V[vi].gauges || []).forEach((g, i) => { const el = $('#g-' + i); if (el) el.textContent = ready ? g.get() : '–'; }); for (const k of V[vi].params || []) { const el = $('#rv-' + k), r = $('#r-' + k); if (el) el.textContent = P[k].txt(); if (r && (+r.min !== P[k].min || +r.max !== P[k].max)) { r.min = P[k].min; r.max = P[k].max; } if (r && +r.value !== P[k].v) r.value = P[k].v; } if (sheet === 'diag') drawDiag(); }
    ctl.update(); post.uniforms.uW.value = konturBreite(); render(dt); requestAnimationFrame(frame);
  }
  const lab = { licht: { hemi, sun }, scene, cam, renderer, parts, P, C, part, kabel, param, toggle, isOn, handle, bindNetz, welt, rebuild,
    versuch: v => { v.rows = []; V.push(v); return v; }, zeitNeu: () => { zs.length = 0; zt = 0; zLast = -1; zKreuz = null; }, get zeit() { return zt; }, get uhr() { return uhr; }, onFrame: f => frames.push(f), tween: (dur, fn, done) => tweens.push({ t: 0, dur, fn, done }),
    /* Für die Labore: Einblendung schalten, Messwert festhalten, Bedienfeld neu zeichnen, offenes Blatt abfragen */
    setToggle: (k, an) => { const t = toggles[k]; if (!t || t.on === !!an) return; t.on = !!an; t.fn?.(t.on); renderBar(); }, messen: () => festhalten(), aktualisiere, get sheet() { return sheet; },
    get ready() { return ready; }, get dark() { return dark; }, glow: (m, on, off) => glows.push({ m, on, off }), built: n => parts[n].t >= 1, get vi() { return vi; },
    start() { for (const n in parts) if (parts[n].obj.userData) parts[n].obj.userData.part = n; renderPanel(); resize(); applyLook(); rebuild(); resize(); if (V[vi].ansicht) zentrieren(); requestAnimationFrame(frame); },
    /* Einblendung über allem (auch über den Konturen), z. B. eine tafel() */
    vorn: o => { vorne.add(o); return o; },
    test: { kabel: () => { const out = []; const boxes = []; Object.values(parts).filter(p => !p.cable && p.t >= 1).forEach(p => p.obj.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.modell && !o.userData.huelle && o.visible && o.geometry) { o.geometry.computeBoundingBox(); boxes.push([p.name, o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)]); } }));
      deko.updateMatrixWorld(true); const zb = new THREE.Box3().setFromObject(deko.userData.zettel); boxes.push(['zettel', zb]); for (const [nm, b] of boxes) if (nm !== 'zettel' && b.intersectsBox(zb.clone().expandByScalar(0.05))) out.push(['zettel', [nm], 0]);
      for (const p of Object.values(parts)) { if (!p.cable || p.t < 1) continue; const cv = p.tube.userData.curve, L = cv.getLength(), n = Math.ceil(L / 0.05), hits = new Set(); let rand = 0;
        for (let i = 0; i <= n; i++) { const u = i / n, pt = cv.getPointAt(u), s = u * L, e = (1 - u) * L; if (Math.abs(pt.x) > tw / 2 - 0.05 || Math.abs(pt.z) > td / 2 - 0.05) rand++; if (s < 0.5 || e < 0.5) continue; for (const [nm, b] of boxes) if (b.clone().expandByScalar(-0.03).distanceToPoint(pt) < 0.045) hits.add(nm); }
        out.push([p.name, [...hits], rand]); } return out; }, ui: () => $('#ui-tab').click(), handles: () => handles.map(h => { tmp.copy(h.ring.pos()).project(cam); return [Math.round((tmp.x + 1) / 2 * innerWidth), Math.round((1 - tmp.y) / 2 * innerHeight), h.kind, h.active()]; }), skip, versuch: i => $('#vs').querySelectorAll('button')[i].click(), sheet: openSheet, toggle: k => { toggles[k].on = !toggles[k].on; toggles[k].fn?.(toggles[k].on); renderBar(); }, an: k => !!toggles[k]?.on,
      /* Selbsttest: n Schritte mit festem dt rechnen, ohne zu zeichnen. So lässt sich das Verhalten bei 60 und bei 20 Bildern/s vergleichen. */
      takt: (dt, n = 1) => { for (let i = 0; i < n; i++) sim(dt); }, gauges: () => (V[vi].gauges || []).map(g => [String(g.label), String(g.get())]), knopf: i => $('#knoepfe').querySelectorAll('button')[i].click(), wahl: (w, k) => document.querySelector(`#wahl [data-w="${w}"][data-k="${k}"]`).click(), licht: () => $('#b-licht').click(), mess: () => $('#b-mess').click() } };
  return lab;
}
