/* Nachtzug-Bahnhof: die Welt. Klare Winternacht in den Bergen; der Bahnhof ist die warme Insel darin.
   Nur Bauen, keine Bedienung. 1 Einheit = 1 m, x nach rechts, y nach oben, Kamera der Totalen im Süden (+z).
   Gleis quer durchs Bild mit sanfter Kurve: links Umspannwerk, Mitte Bahnhof und Nachtzug, rechts Tunnelportal; vorn das Bremsgleis, dahinter das Tal mit dem Stausee.
   Berge mit eingerechnetem Mondlicht, statische Teile je Material verschmolzen, Tannen und Flocken als Instanzen. Echte Lichter: Himmel, Mond, drei Punktlichter. Keine Menschen, keine Tiere. */
import * as THREE from 'three';
import { sammler, M4, BOX, CYL, KUGEL, kasten, stab, seil, txt, F, rnd, saat, m, leucht, schein, lichtpunkte, lichtflecken, lichtkegel, himmel, mond, gebirge, rausch, tannen, texStein, texHolz, wrap, gleis, mastFL, drahtFeld, wagen, lok, gittermast, glatt, canvasTex, toon, MONDLICHT, YS, DRAHT } from './bau.js';
import { fern } from './modell.js';

/* ---------- Lage der Dinge */
export const PORTAL = { x: 62, z: -12.12, th: 30 * Math.PI / 180 };
const zg = x => x > 20 ? -0.00687 * (x - 20) ** 2 : x < -34 ? -0.0042 * (x + 34) ** 2 : 0;
/* Hauptgleis als Weg s (Bogenlänge, s = 0 bei x = 0) */
const TAB = (() => { const T = []; let s = 0; for (let x = 0; x <= 62; x += 0.25) { if (x) s += Math.hypot(0.25, zg(x) - zg(x - 0.25)); T.push([s, x]); } let t = 0; for (let x = -0.25; x >= -125; x -= 0.25) { t -= Math.hypot(0.25, zg(x) - zg(x + 0.25)); T.unshift([t, x]); } return T; })();
export const S_PORTAL = TAB[TAB.length - 1][0];
export function weg(s) { if (s > S_PORTAL) { const d = s - S_PORTAL; return { x: PORTAL.x + Math.cos(PORTAL.th) * d, z: PORTAL.z - Math.sin(PORTAL.th) * d, th: PORTAL.th }; }
  let a = 0, b = TAB.length - 1; if (s <= TAB[0][0]) return { x: TAB[0][1], z: zg(TAB[0][1]), th: 0 }; while (b - a > 1) { const c = (a + b) >> 1; if (TAB[c][0] <= s) a = c; else b = c; } const k = (s - TAB[a][0]) / (TAB[b][0] - TAB[a][0]), x = TAB[a][1] + (TAB[b][1] - TAB[a][1]) * k; const dz = (zg(x + 0.1) - zg(x - 0.1)) / 0.2; return { x, z: zg(x), th: Math.atan2(-dz, 1) }; }
export const SPULE = { x: 51, z: 9.5, y: 0.35 };              /* Gleisspule im Nebengleis zwischen Bahnsteig und Tunnel */
export const BREMSE = { x: -6, z: 21 };             /* erstes Magnetpaar am Bremsgleis */
export const WERK = { x: -47.5, z: 9 };               /* Transformator */
export const HAUS = { x: -21, z: -9.5 };            /* Stationsgebäude, Mitte */
export const ZUG_S = -5;                            /* Nase der Lok steht bei x = −5 */
export const STEIG = { x0: -3, x1: 41, z0: 2.1, z1: 7.2, h: 0.75 };
export const DAMM = { x: -112, z: -230, b: 84, h: 30, y: -5 };

/* ---------- Gelände: ebener Bahnhof, rechts der Berg mit dem Tunnel, hinten links fällt es ins Tal */
export function boden(x, z) { const dx = x - PORTAL.x, dz = z - PORTAL.z, c = Math.cos(PORTAL.th), s = Math.sin(PORTAL.th), u = dx * c - dz * s, w = dx * s + dz * c; let h = 0;
  const lx = 1 - glatt((x + 14) / 62);                                                   /* 1 links, 0 rechts */
  h -= 30 * lx * glatt((-z - 24 + (x < -34 ? zg(x) * 0.9 : 0)) / 75);                       /* Tal */
  const r = (1 - lx) * glatt((-z - 16) / 70); h += 17 * r;                               /* Hang hinter dem Zug */
  if (u > 3.2) h = Math.max(h, 10.5 * glatt((15 - Math.abs(w)) / 6)) + 21 * glatt(u / 80) * glatt((40 - w) / 50);
  if (u < 0 || u > 3.2 || Math.abs(w) > 14) h += 6 * glatt((-w - 9) / 13) * glatt((u + 36) / 26) ;
  h += 5 * glatt((w - 11) / 13) * glatt((u + 1) / 16);
  if (z > 26) h += 2.2 * glatt((z - 26) / 26) * (rausch(x * 0.05, z * 0.05) - 0.35) * 2;   /* vorn sanfte Wellen */
  if (x < -72) h += 9 * glatt((-x - 72) / 45) * glatt((z + 22) / 30);
  const eb = Math.min(glatt((Math.abs(z - zg(Math.max(-125, Math.min(62, x)))) - 3) / 8), 1); return h + (rausch(x * 0.11, z * 0.11) - 0.5) * 0.5 * eb * (z > 27 || z < -14 ? 1 : 0.12); }

function gelaende() { const nx = 200, nz = 150, x0 = -230, x1 = 260, z0 = -210, z1 = 180, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, c = new Float32Array(p.count * 3), q = new THREE.Color(), A = new THREE.Color(0xf0f4ff), B = new THREE.Color(0xc9d5f6), D = new THREE.Color(0x8ea3da);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; p.setXYZ(k, x, boden(x, z) - 0.02, z); q.copy(A).lerp(B, rausch(x * 0.06, z * 0.09)).lerp(D, glatt((-z - 60) / 130) * 0.8); c.set([q.r, q.g, q.b], k * 3); }
  /* Loch für die Tunnelröhre */
  { const I = g.index.array, N = [], cc = Math.cos(PORTAL.th), ss = Math.sin(PORTAL.th); for (let i = 0; i < I.length; i += 3) { const mx = (p.getX(I[i]) + p.getX(I[i + 1]) + p.getX(I[i + 2])) / 3 - PORTAL.x, mz = (p.getZ(I[i]) + p.getZ(I[i + 1]) + p.getZ(I[i + 2])) / 3 - PORTAL.z, u = mx * cc - mz * ss, w = mx * ss + mz * cc; if (u > 0.6 && u < 9 && Math.abs(w) < 4.4) continue; N.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(N); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const me = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); me.receiveShadow = true; return me; }

/* ---------- Tunnelportal aus Naturstein */
function portal(scene, H) { const g = new THREE.Group(); g.position.set(PORTAL.x, 0, PORTAL.z); g.rotation.y = PORTAL.th; scene.add(g); const S = sammler();
  /* örtlich: Gleis längs x, Ansichtsfläche bei x = 0 zeigt nach −x */
  const t = wrap(texStein(), 0.16, 0.16), st = toon({ map: t }), bogen = toon({ color: 0xb8b2c2 }); const sh = new THREE.Shape(); sh.moveTo(-9, 0); sh.lineTo(9, 0); sh.lineTo(9, 8.6); sh.lineTo(5.2, 10.4); sh.lineTo(-5.2, 10.4); sh.lineTo(-9, 8.6); sh.closePath();
  const lo = new THREE.Path(); lo.moveTo(-3.1, 0); lo.lineTo(-3.1, 3.9); lo.absarc(0, 3.9, 3.1, Math.PI, 0, true); lo.lineTo(3.1, 0); lo.closePath(); sh.holes.push(lo);
  S.add(new THREE.ExtrudeGeometry(sh, { depth: 4.2, bevelEnabled: false, curveSegments: 18 }).rotateY(Math.PI / 2), st);
  for (let i = 0; i <= 14; i++) { const w = Math.PI * i / 14, r = 3.45; S.add(BOX, i === 7 ? m(0xd2ccd8) : bogen, M4(-0.1, 3.9 + Math.sin(w) * r, -Math.cos(w) * r, 0, -(w - Math.PI / 2) * -1, 0, [0.35, i === 7 ? 1.25 : 0.86, 0.64])); }
  for (const z of [-3.45, 3.45]) for (let y = 0.35; y < 3.9; y += 0.72) S.add(BOX, bogen, M4(-0.1, y, z, 0, 0, 0, [0.35, 0.66, 0.72]));
  kasten(S, m(0xb8b2c2), -0.35, 4.4, 10.35, 10.75, -5.6, 5.6); kasten(S, m(F.schnee), -0.45, 4.6, 10.75, 11.2, -5.7, 5.7); for (const e of [-1, 1]) { S.add(BOX, m(F.schnee), M4(2, 9.75, e * 7.3, 0, e * 0.44, 0, [4.9, 0.4, 4.3])); /* Flügelmauern */
    S.add(new THREE.BoxGeometry(9, 5.6, 1.1), st, M4(e > 0 ? 1.0 : -3.6, 2.4, e * (e > 0 ? 12.6 : 9.6), e > 0 ? 1.35 : -0.42, 0, 0.0)); S.add(BOX, m(F.schnee), M4(e > 0 ? 1.0 : -3.6, 5.35, e * (e > 0 ? 12.6 : 9.6), e > 0 ? 1.35 : -0.42, 0, 0, [9.1, 0.35, 1.4])); }
  S.fertig(g, { schatten: true });
  /* Röhre: innen dunkel, vorn vom Zuglicht beschienen (Helligkeit steuert H.tunnel) */
  const rohr = canvasTex(256, 64, (c, w, h) => { const v = c.createLinearGradient(0, 0, w, 0); v.addColorStop(0, '#6a5a58'); v.addColorStop(0.25, '#2c2838'); v.addColorStop(0.8, '#0b0c18'); c.fillStyle = v; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 40; i++) c.fillRect(i * 11 + (i % 2) * 3, 0, 1.5, h); });
  const rm = new THREE.MeshBasicMaterial({ map: rohr, side: THREE.BackSide, fog: false }); const G = []; const n = 18, L = 60, pt = i => { if (i === 0) return [-3.1, 0]; if (i === n) return [3.1, 0]; const w = Math.PI * (i - 1) / (n - 2); return [-Math.cos(w) * 3.1, 3.9 + Math.sin(w) * 3.1]; };
  const V = [], Uv = []; for (let i = 0; i < n; i++) { const [a, b] = pt(i), [c, d] = pt(i + 1); for (const [x, q] of [[0, 0], [L, 0], [L, 1], [0, 0], [L, 1], [0, 1]]) { const [z, y] = q ? [c, d] : [a, b]; V.push(x, y, z); Uv.push(x / L, (i + q) / n); } }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); ge.computeVertexNormals(); rm.side = THREE.DoubleSide; const ro = new THREE.Mesh(ge, rm); g.add(ro);
  const ende = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateY(-Math.PI / 2).translate(L - 0.5, 3, 0), leucht(0x05060e)); g.add(ende); const bo = new THREE.Mesh(new THREE.PlaneGeometry(L, 6.4).rotateX(-Math.PI / 2).translate(L / 2 + 0.2, 0.06, 0), leucht(0x141522)); g.add(bo);
  H.tunnel = { mat: rm, glanz: schein(13, 0xffdf9a, 0) }; H.tunnel.glanz.position.set(-1.5, 3, 0); g.add(H.tunnel.glanz);
  /* Eiszapfen am Bogen */
  const E = sammler(); saat(3); for (let i = 0; i < 16; i++) { const z = -5 + i * 0.66, l = 0.3 + rnd() * 0.6; E.add(new THREE.ConeGeometry(0.09, l, 6).rotateX(Math.PI), m(0xcfe0ff, { emissive: 0x24385f }), M4(-0.36, 10.35 - l / 2, z)); } E.fertig(g); }

/* ---------- Stationsgebäude: Sockel aus Stein, oben Holz, Schneedach, warme Fenster, Uhr, Vordach */
export function haus(o = {}) { const g = new THREE.Group(), S = sammler(), B = 19, T = 9, h1 = 3.7, h2 = 6.9, first = 11.6; const st = toon({ map: wrap(texStein(['#a49a96', '#8f8686', '#b7aca4', '#9a9090'], '#6a6068'), 0.22, 0.22) }), ho = toon({ map: wrap(texHolz('#9a623c', '#6f4329'), 0.18, 0.3) }), hd = m(F.holz2);
  kasten(S, st, -B / 2, B / 2, 0, h1, -T / 2, T / 2); { const g1 = new THREE.BoxGeometry(B + 0.3, h2 - h1, T + 0.3).translate(0, (h1 + h2) / 2, 0); const uv = g1.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * B, uv.getY(i) * 3.4); S.add(g1, ho); }
  { const s = new THREE.Shape(); s.moveTo(-T / 2 - 0.15, h2); s.lineTo(T / 2 + 0.15, h2); s.lineTo(0, first); s.closePath(); S.add(new THREE.ExtrudeGeometry(s, { depth: B + 0.3, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-B / 2 - 0.15, 0, 0), ho); }
  /* Quergiebel in der Mitte (Uhr) */
  { const s = new THREE.Shape(); s.moveTo(-3.1, h1); s.lineTo(3.1, h1); s.lineTo(3.1, 8.2); s.lineTo(0, 11.2); s.lineTo(-3.1, 8.2); s.closePath(); S.add(new THREE.ExtrudeGeometry(s, { depth: 4.2, bevelEnabled: false }).translate(0, 0, T / 2 - 3.2), ho); }
  const dach = (mt, d, ue, dy) => { const nei = Math.atan2(first - h2, T / 2), L = Math.hypot(first - h2, T / 2) + ue; for (const e of [-1, 1]) S.add(BOX, mt, M4(0, first + dy - Math.sin(nei) * L / 2, e * Math.cos(nei) * L / 2, 0, e * nei, 0, [B + 1.7, d, L])); };
  dach(m(F.dach), 0.22, 1.25, 0.12); dach(m(F.schnee), 0.55, 1.1, 0.5);
  { const nei = Math.atan2(3, 3.1), L = 5.0; for (const e of [-1, 1]) { S.add(BOX, m(F.dach), M4(e * Math.cos(nei) * L / 2, 11.3 - Math.sin(nei) * L / 2, T / 2 - 1.0, 0, 0, -e * nei, [L, 0.2, 5.6])); S.add(BOX, m(F.schnee), M4(e * Math.cos(nei) * L / 2, 11.66 - Math.sin(nei) * L / 2, T / 2 - 1.0, 0, 0, -e * nei, [L - 0.15, 0.5, 5.4])); } S.add(BOX, m(F.schnee), M4(0, 11.55, T / 2 - 1, 0, 0, 0, [0.9, 0.5, 5.3])); }
  S.add(BOX, m(F.schnee), M4(0, first + 0.5, 0, 0, 0, 0, [B + 1.6, 0.55, 1.1]));
  /* Balken, Balkon */
  for (const x of [-B / 2 - 0.1, -3.1, 3.1, B / 2 + 0.1]) kasten(S, hd, x - 0.14, x + 0.14, h1, x > -4 && x < 4 ? 8.2 : h2, T / 2 + 0.1, T / 2 + 0.34 + (Math.abs(x) < 4 ? 0.75 : 0)); kasten(S, hd, -B / 2 - 0.3, B / 2 + 0.3, h1 - 0.12, h1 + 0.16, T / 2, T / 2 + 0.32);
  /* Schornstein */
  kasten(S, st, 5.2, 6.4, 9, 13.2, -1.9, -0.8); kasten(S, m(F.schnee), 5.1, 6.5, 13.2, 13.55, -2, -0.7);
  /* Fenster: warm, Rahmen, Läden */
  const E = sammler(), W = leucht(0xffcf72), W2 = leucht(0xffe3a0); const fe = (x, y, w, h, z, laden = true, dunkel = false) => { E.add(new THREE.PlaneGeometry(w, h), dunkel ? leucht(0x1f2a4e) : W, M4(x, y, z)); if (!dunkel) E.add(new THREE.PlaneGeometry(w * 0.86, h * 0.36), W2, M4(x, y + h * 0.22, z + 0.004)); const r = m(F.weiss); for (const q of [-w / 2, 0, w / 2]) kasten(S, r, x + q - 0.045, x + q + 0.045, y - h / 2, y + h / 2, z, z + 0.09); for (const q of [-h / 2, 0.1, h / 2]) kasten(S, r, x - w / 2 - 0.05, x + w / 2 + 0.05, y + q - 0.045, y + q + 0.045, z, z + 0.09);
    kasten(S, m(F.schnee), x - w / 2 - 0.12, x + w / 2 + 0.12, y - h / 2 - 0.1, y - h / 2 + 0.06, z, z + 0.24); if (laden) for (const e of [-1, 1]) { const c = x + e * (w / 2 + 0.33); kasten(S, m(0x3f6b5c), c - 0.26, c + 0.26, y - h / 2, y + h / 2, z, z + 0.08); } };
  const zu = T / 2 + 0.17, zo = T / 2 + 0.02; for (const x of [-7.7, -5.1, 5.1, 7.7]) { fe(x, 5.3, 1.05, 1.5, zu, true, x === 7.7); } for (const x of [-7.4, -4.9, 4.9, 7.4]) fe(x, 1.95, 1.7, 1.7, zo, false); fe(-1.2, 5.2, 1.15, 1.6, T / 2 + 1.02, false); fe(1.2, 5.2, 1.15, 1.6, T / 2 + 1.02, false);
  kasten(S, hd, -1.3, 1.3, 0, 2.95, T / 2 + 0.9, T / 2 + 1.05); kasten(S, m(0x3f6b5c), -1.15, 1.15, 0.05, 2.8, T / 2 + 1.0, T / 2 + 1.1); for (const e of [-1, 1]) E.add(new THREE.PlaneGeometry(0.72, 1.3), W, M4(e * 0.56, 1.9, T / 2 + 1.13));
  /* Giebelfenster an der Seite zum Zug */
  for (const [z, y] of [[-2, 5.3], [2, 5.3], [-2, 1.95], [2, 1.95]]) { E.add(new THREE.PlaneGeometry(1.2, 1.5).rotateY(Math.PI / 2), W, M4(B / 2 + 0.17, y, z)); kasten(S, m(F.weiss), B / 2 + 0.15, B / 2 + 0.24, y - 0.04, y + 0.04, z - 0.62, z + 0.62); kasten(S, m(F.weiss), B / 2 + 0.15, B / 2 + 0.24, y - 0.75, y + 0.75, z - 0.04, z + 0.04); }
  /* Vordach am Gleis */
  S.add(BOX, m(F.dach), M4(0, 3.35, T / 2 + 1.9, 0, 0.1, 0, [B - 0.5, 0.14, 2.6])); S.add(BOX, m(F.schnee), M4(0, 3.6, T / 2 + 1.9, 0, 0.1, 0, [B - 0.6, 0.38, 2.5])); for (const x of [-9, -5, 5, 9]) { kasten(S, hd, x - 0.11, x + 0.11, 0, 3.2, T / 2 + 2.9, T / 2 + 3.1); stab(S, hd, [x, 2.5, T / 2 + 3], [x + 0.8, 3.2, T / 2 + 3], 0.1); }
  /* Eiszapfen */
  saat(21); const eis = m(0xcfe0ff, { emissive: 0x3a4a70 }); for (let i = 0; i < 40; i++) { const x = -B / 2 - 0.5 + i * (B + 1) / 40 + rnd() * 0.2, l = 0.18 + rnd() * 0.55; S.add(new THREE.ConeGeometry(0.06, l, 5).rotateX(Math.PI), eis, M4(x, 3.18 - l / 2, T / 2 + 3.17)); if (Math.abs(x) > 3.6) S.add(new THREE.ConeGeometry(0.07, l * 1.3, 5).rotateX(Math.PI), eis, M4(x, 5.95 - l * 0.65, T / 2 + 1.28)); }
  S.fertig(g, { schatten: true }); const fen = E.fertig(g);
  /* Uhr im Giebel und Namensschild */
  const uhr = canvasTex(256, 256, c => { c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = '#3f3c38'; c.stroke(); c.lineWidth = 9; for (let i = 0; i < 12; i++) { const w = i * Math.PI / 6; c.beginPath(); c.moveTo(128 + Math.sin(w) * 96, 128 - Math.cos(w) * 96); c.lineTo(128 + Math.sin(w) * 110, 128 - Math.cos(w) * 110); c.stroke(); } const z = (w, l, b) => { c.lineWidth = b; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(w) * l, 128 - Math.cos(w) * l); c.stroke(); }; z((10 + 47 / 60) * Math.PI / 6, 60, 15); z(47 * Math.PI / 30, 90, 10); });
  const u = new THREE.Mesh(new THREE.CircleGeometry(0.98, 36).translate(0, 8.5, T / 2 + 1.06), new THREE.MeshBasicMaterial({ map: uhr, fog: false })); g.add(u); const us = schein(4.2, 0xffe2a0, 0.35); us.position.set(0, 8.5, T / 2 + 1.2); g.add(us);
  if (o.schild !== false) { const sc = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#22336f'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 14); c.fill(); c.lineWidth = 5; c.strokeStyle = '#f8f4ef'; c.stroke(); txt(c, 'Hochtal', w / 2, h / 2 + 4, 62, '#f8f4ef'); }); const sm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.68).translate(0, 6.72, T / 2 + 1.06), new THREE.MeshBasicMaterial({ map: sc, transparent: true, fog: false })); g.add(sm); }
  g.userData = { fenster: [W, W2], schornstein: [5.8, 13.6, -1.35] }; return g; }

/* ---------- Staumauer mit Krone, Lichtern und Kraftwerk am Fuß (Mitte bei 0, Krone bei y = 0) */
export function staumauer(b, h, o = {}) { const g = new THREE.Group(), R = b * 1.15, w0 = Math.asin(b / 2 / R), n = 26, V = [], C = [], c = new THREE.Color(), hell = new THREE.Color(0x8d98bf), dun = new THREE.Color(0x45518a), warm = new THREE.Color(0xffd9a0);
  const P = (i, k) => { const w = -w0 + 2 * w0 * i / n, r = R - k * h * 0.28; return [Math.sin(w) * r, -h * k, R - Math.cos(w) * r - R * (1 - Math.cos(w0)) * 0]; };
  const nk = 9; for (let i = 0; i < n; i++) for (let k = 0; k < nk; k++) { const a = P(i, k / nk), d = P(i + 1, k / nk), e = P(i, (k + 1) / nk), f = P(i + 1, (k + 1) / nk); for (const q of [a, e, f, a, f, d]) { V.push(...q); const t = -q[1] / h; c.copy(hell).lerp(dun, glatt(t * 1.15)); const flut = Math.exp(-(((q[0] / b) * 3.2) ** 2)) * glatt((t - 0.25) / 0.7); c.lerp(warm, flut * 0.75); if (k % 3 === 0) c.multiplyScalar(0.95); C.push(c.r, c.g, c.b); } }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.add(new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
  const S = sammler(), L = []; for (let i = 0; i < n; i++) { const a = P(i, 0), d = P(i + 1, 0); stab(S, leucht(0xb9bfd6), a, d, b * 0.022); stab(S, leucht(0xeef2ff), [a[0], b * 0.016, a[2]], [d[0], b * 0.016, d[2]], b * 0.016); if (i % 2 === 0) L.push([a[0], b * 0.05, a[2]]); }
  const k = b / 82; kasten(S, leucht(0x8d88a0), -13 * k, 13 * k, -h - 1, -h + 6.5 * k, h * 0.34, h * 0.34 + 8 * k); kasten(S, leucht(0xe9efff), -13.6 * k, 13.6 * k, -h + 6.5 * k, -h + 7.4 * k, h * 0.34 - 0.5, h * 0.34 + 8.6 * k); for (let i = 0; i < 7; i++) kasten(S, leucht(0xffd27a), (-11.6 + i * 3.6) * k, (-9.6 + i * 3.6) * k, -h + 1.8 * k, -h + 5 * k, h * 0.34 + 8 * k, h * 0.34 + 8.1 * k); S.fertig(g);
  g.add(lichtpunkte(L, [0xffe0a0], b * 0.11)); return g; }

/* ---------- Transformator mit Kühlrippen und Isolatoren (Mitte bei 0) */
export function trafo(S) { const k = m(0x7f8ba6), d = m(0x5f6a86), iso = m(0x8a4b34); kasten(S, k, -2.3, 2.3, 0.5, 3.6, -1.3, 1.3); kasten(S, m(F.beton), -3, 3, 0, 0.5, -2.2, 2.2); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) kasten(S, d, -2.0 + i * 0.5 - 0.09, -2.0 + i * 0.5 + 0.09, 0.8, 3.3, e > 0 ? 1.3 : -2.0, e > 0 ? 2.0 : -1.3); kasten(S, d, -2.45, 2.45, 3.6, 3.75, -1.45, 1.45);
  S.add(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 16).rotateZ(Math.PI / 2), k, M4(0.4, 4.75, -0.75)); for (const x of [-0.8, 1.6]) kasten(S, d, x - 0.08, x + 0.08, 3.7, 4.5, -0.85, -0.65);
  const T = []; for (const x of [-1.5, 0, 1.5]) { for (let i = 0; i < 7; i++) S.add(CYL, iso, M4(x, 3.95 + i * 0.2, 0.55, 0, 0, 0, [i % 2 ? 0.13 : 0.24, 0.2, i % 2 ? 0.13 : 0.24])); S.add(KUGEL, m(F.metall), M4(x, 5.4, 0.55, 0, 0, 0, [0.14, 0.14, 0.14])); T.push([x, 5.4, 0.55]); } kasten(S, m(F.schnee), -2.3, 2.3, 3.75, 3.92, -1.3, 0.2); return T; }

/* ---------- Umspannwerk mit Zaun, Trafo, Abspannportal und kleinem Schalthaus */
function werk(scene, H) { const g = new THREE.Group(); g.position.set(WERK.x, 0, WERK.z); scene.add(g); const S = sammler(), me = m(F.metall2); const T = trafo(S); const X = 8;
  for (const x of [-X, X]) { stab(S, me, [x, 0, -7], [x, 9.2, -7], 0.34); stab(S, me, [x, 0, -5.6], [x, 9.2, -7], 0.14); } stab(S, me, [-X, 9.1, -7], [X, 9.1, -7], 0.34); stab(S, me, [-X, 8.3, -7], [X, 8.3, -7], 0.16); for (let i = 0; i < 10; i++) stab(S, me, [-X + i * 1.6, 8.3, -7], [-X + i * 1.6 + 0.8 * (i % 2 ? 1 : -1) + 0.8, 9.1, -7], 0.09); kasten(S, m(F.schnee), -X, X, 9.25, 9.42, -7.2, -6.8);
  const A = [-4.5, 0, 4.5].map(x => { stab(S, m(0x8a4b34), [x, 8.9, -7], [x, 7.9, -7], 0.22); return [x, 7.9, -7]; }); A.forEach((a, i) => seil(S, m(F.kupfer), a, T[i], 0.055, 0.35, 6));
  /* Trenner auf Stützen */
  for (const x of [-6, -4.6]) { kasten(S, me, x - 0.1, x + 0.1, 0, 2.6, 2.4, 2.6); for (let i = 0; i < 4; i++) S.add(CYL, m(0x8a4b34), M4(x, 2.7 + i * 0.2, 2.5, 0, 0, 0, [i % 2 ? 0.1 : 0.18, 0.2, i % 2 ? 0.1 : 0.18])); } stab(S, m(F.kupfer), [-6, 3.5, 2.5], [-4.6, 3.5, 2.5], 0.08);
  /* Schalthaus */
  kasten(S, m(0xa59a92), 4.6, 8.4, 0, 2.9, -4.4, -1.4); kasten(S, m(F.dach), 4.3, 8.7, 2.9, 3.1, -4.7, -1.1); kasten(S, m(F.schnee), 4.35, 8.65, 3.1, 3.5, -4.6, -1.2); kasten(S, leucht(0xffcf72), 5.2, 6.2, 1.3, 2.2, -1.4, -1.36); kasten(S, m(0x3f6b5c), 6.9, 7.8, 0.1, 2.2, -1.4, -1.35);
  /* Zaun */
  const za = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; stab(S, me, [x, 0, z], [x, 2.0, z], 0.09); S.add(BOX, m(F.schnee), M4(x, 2.05, z, 0, 0, 0, [0.14, 0.12, 0.14])); } for (const y of [0.35, 1.1, 1.85]) stab(S, me, [x0, y, z0], [x1, y, z1], 0.045); };
  za(-10.5, -8.6, 10.5, -8.6); za(-10.5, -8.6, -10.5, 5.5); za(10.5, -8.6, 10.5, 5.5); za(-10.5, 5.5, -6.5, 5.5); za(6.5, 5.5, 10.5, 5.5);
  S.fertig(g, { schatten: true }); H.werk = { g, trafo: T, portal: A };
  /* Leitung über Masten hinab ins Tal zur Staumauer */
  const L = sammler(), P0 = [A[0], A[2]].map(a => [a[0] + WERK.x, a[1], a[2] + WERK.z]); const Ma = [[-57, -26, 17], [-74, -78, 19], [-90, -140, 20], [-104, -196, 19]]; let vor = null, mt = m(0x8f9cc4, { emissive: 0x1c2648 });
  for (const [x, z, h] of Ma) { const y = boden(x, z) - 0.3, K = gittermast(L, x, y, z, h, 0, mt); if (vor) for (let i = 0; i < 4; i++) seil(L, mt, vor[i], K[i], 0.09, 2.2, 8); else { seil(L, mt, P0[0], K[0], 0.07, 0.8, 8); seil(L, mt, P0[1], K[1], 0.07, 0.8, 8); } vor = K; }
  for (let i = 0; i < 4; i++) seil(L, mt, vor[i], [DAMM.x + (i % 2 ? 6 : -6), DAMM.y - DAMM.h + 9, DAMM.z + 18], 0.09, 1.5, 6); L.fertig(scene); }

/* ---------- Bahnsteig mit Lampen, Bank mit Decke, Gepäckwagen, Koffern, Thermoskanne, Schlitten */
export function lampe(S, E, x, z, h = 4.6, arm = 0) { const me = m(F.eisen); stab(S, me, [x, 0, z], [x, h, z], 0.13); S.add(CYL, me, M4(x, 0.2, z, 0, 0, 0, [0.2, 0.4, 0.2])); if (arm) stab(S, me, [x, h - 0.05, z], [x, h + 0.12, z + arm], 0.1); S.add(new THREE.ConeGeometry(0.5, 0.36, 16, 1, false), me, M4(x, h + 0.15, z + arm)); S.add(new THREE.ConeGeometry(0.42, 0.2, 16), m(F.schnee), M4(x, h + 0.36, z + arm)); E.add(KUGEL, leucht(0xfff0c0), M4(x, h - 0.06, z + arm, 0, 0, 0, [0.2, 0.16, 0.2])); return [x, h - 0.06, z + arm]; }
function bahnsteig(scene, H) { const S = sammler(), E = sammler(), { x0, x1, z0, z1, h } = STEIG; kasten(S, m(0x99949f), x0, x1, 0, h, z0, z1); kasten(S, m(0xc9c4cc), x0, x1, h, h + 0.08, z0 - 0.08, z0 + 0.5); kasten(S, m(0xf8f4ef), x0, x1, h + 0.08, h + 0.09, z0 + 0.75, z0 + 0.88); kasten(S, m(0xb7b2c0), x0, x1, h, h + 0.07, z0 + 0.5, z1 - 1.7); kasten(S, m(F.schnee), x0 - 0.1, x1 + 0.1, h, h + 0.32, z1 - 1.7, z1 + 0.1);
  for (let i = 0; i < 3; i++) kasten(S, m(0x99949f), x0 - 0.45 * (i + 1), x0 - 0.45 * i, 0, h - 0.25 * (i + 1) + 0.001, z0 + 0.6, z1 - 1.6);
  const lp = []; for (const x of [3, 14, 25, 36]) lp.push(lampe(S, E, x, z1 - 1.5, h + 4.3, -0.9)); for (const [x, z] of [[-34, 4.2], [-9.5, 4.2], [-22, 4.4]]) lp.push(lampe(S, E, x, z, 4.4, -0.8));
  /* Bank, Wolldecke, Thermoskanne */
  const bx = 8.2, bz = z1 - 2.4, y = h + 0.07; for (const x of [bx - 1, bx + 1]) kasten(S, m(F.eisen), x - 0.06, x + 0.06, y, y + 0.48, bz - 0.25, bz + 0.25); for (let i = 0; i < 3; i++) kasten(S, m(F.holzH), bx - 1.35, bx + 1.35, y + 0.46, y + 0.53, bz - 0.28 + i * 0.2, bz - 0.12 + i * 0.2); for (let i = 0; i < 2; i++) kasten(S, m(F.holzH), bx - 1.35, bx + 1.35, y + 0.75 + i * 0.24, y + 0.93 + i * 0.24, bz + 0.3, bz + 0.36);
  kasten(S, m(0xb5523c), bx - 1.0, bx - 0.1, y + 0.53, y + 0.62, bz - 0.34, bz + 0.3); kasten(S, m(0xe8dcc0), bx - 0.85, bx - 0.72, y + 0.53, y + 0.63, bz - 0.35, bz + 0.3); kasten(S, m(0xb5523c), bx - 1.0, bx - 0.1, y + 0.1, y + 0.55, bz - 0.36, bz - 0.32); S.add(CYL, m(0x3f8a6b), M4(bx + 0.55, y + 0.7, bz, 0, 0, 0, [0.08, 0.34, 0.08])); S.add(CYL, m(F.metall), M4(bx + 0.55, y + 0.92, bz, 0, 0, 0, [0.07, 0.1, 0.07]));
  /* Gepäckwagen mit Koffern */
  const gx = 19, gz = z1 - 2.6; kasten(S, m(F.holzH), gx - 1.2, gx + 1.2, y + 0.42, y + 0.52, gz - 0.55, gz + 0.55); for (const x of [-0.85, 0.85]) for (const z of [-0.5, 0.5]) S.add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14).rotateX(Math.PI / 2), m(F.tinte), M4(gx + x, y + 0.2, gz + z)); stab(S, m(F.eisen), [gx + 1.2, y + 0.45, gz], [gx + 1.55, y + 1.35, gz], 0.07);
  for (const [x, z, w, hh, d, c, yy] of [[-0.7, 0, 0.75, 0.55, 0.5, 0x9c4a3a, 0], [0.2, -0.05, 0.9, 0.62, 0.55, 0x3d6a8f, 0], [0.15, 0, 0.7, 0.4, 0.42, 0xc99a4b, 0.62], [0.9, 0.1, 0.35, 0.7, 0.4, 0x4d7a5a, 0]]) { kasten(S, m(c), gx + x - w / 2, gx + x + w / 2, y + 0.52 + yy, y + 0.52 + yy + hh, gz + z - d / 2, gz + z + d / 2); kasten(S, m(F.tinte), gx + x - 0.1, gx + x + 0.1, y + 0.52 + yy + hh, y + 0.58 + yy + hh, gz + z - 0.03, gz + z + 0.03); }
  kasten(S, m(0x6b4a7f), 30.2, 30.8, y, y + 0.75, z1 - 2.7, z1 - 2.35); kasten(S, m(0xc99a4b), 31, 31.7, y, y + 0.5, z1 - 2.8, z1 - 2.4);
  /* Schlitten an der Hauswand */
  { const sx = HAUS.x + 6.1, sz = HAUS.z + 4.75; for (const q of [-0.2, 0.2]) { stab(S, m(F.holzH), [sx + q, 0.1, sz + 0.5], [sx + q, 1.5, sz + 0.12], 0.07); stab(S, m(F.eisen), [sx + q, 0.08, sz + 0.62], [sx + q, 1.45, sz + 0.24], 0.04); } for (let i = 0; i < 5; i++) { const k = 0.2 + i * 0.16; stab(S, m(0xb5523c), [sx - 0.3, 0.1 + 1.4 * k, sz + 0.5 - 0.38 * k], [sx + 0.3, 0.1 + 1.4 * k, sz + 0.5 - 0.38 * k], 0.08); } }
  S.fertig(scene, { schatten: true }); E.fertig(scene);
  scene.add(lichtkegel(lp.map(p => [p[0], p[1], p[2], p[1] - (p[0] > 0 ? h : 0), 2.3]), 0xff9a30, 0.3)); scene.add(lichtflecken(lp.map(p => [p[0], (p[0] > 0 ? h + 0.1 : 0.06), p[2], 4.6, p[0] > 0 ? 2.6 : 4.2]), 0xffa94e, 0.55));
  scene.add(lichtpunkte(lp, [0xffd58a], 3.4, 0.9)); H.lampen = lp; }

/* =================================================================== Welt */
export function baueWelt(scene) { const H = {}; scene.fog = new THREE.Fog(0x263a72, 190, 520); H.himmel = himmel(scene, { hell: [-0.35, 0, -1] });
  H.mond = mond(scene, [760, 640, -2400], 120);
  /* Licht */
  const hemi = new THREE.HemisphereLight(0x9fb8ff, 0x4a5788, 0.95); scene.add(hemi); const mo = new THREE.DirectionalLight(0xb9ccff, 0.95); mo.position.copy(MONDLICHT).multiplyScalar(160).add(new THREE.Vector3()); scene.add(mo, mo.target);
  mo.castShadow = true; mo.shadow.mapSize.set(2048, 2048); Object.assign(mo.shadow.camera, { left: -95, right: 95, top: 60, bottom: -60, near: 10, far: 360 }); mo.shadow.bias = -0.0015; mo.shadow.normalBias = 0.12;
  const pA = new THREE.PointLight(0xffb968, 62, 34, 1.5); pA.position.set(HAUS.x + 2, 4.4, -0.5); const pB = new THREE.PointLight(0xffb968, 62, 34, 1.5); pB.position.set(12, 5.2, 7.4); const pN = new THREE.PointLight(0xfff1d8, 0, 26, 1.4); scene.add(pA, pB, pN);
  H.licht = { hemi, mo, pA, pB, pN, basis: { hemi: 0.95, mo: 0.95 } };

  scene.add(gelaende());
  /* Berge in drei Tiefen; links von der Mitte öffnet sich das Tal */
  const tal = (x, x0, b, t) => 1 - t * Math.exp(-(((x - x0) / b) ** 2));
  scene.add(gebirge({ x0: -2100, x1: 2100, z: -1500, tiefe: 620, h: 400, nx: 230, nz: 22, skal: 0.0046, seed: 3.1, dunst: [0x41599f, 0.40], fuss: -60, form: x => 0.72 + 0.4 * Math.exp(-(((x - 260) / 420) ** 2)) + 0.12 * Math.sin(x * 0.006) }));
  scene.add(gebirge({ x0: -1200, x1: 1300, z: -760, tiefe: 380, h: 205, nx: 230, nz: 22, skal: 0.0085, seed: 7.7, dunst: [0x334a8a, 0.26], fuss: -45, form: x => tal(x, -250, 170, 0.8) * (0.78 + 0.25 * Math.sin(x * 0.011 + 1)) }));
  scene.add(gebirge({ x0: -620, x1: 700, z: -330, tiefe: 190, h: 92, nx: 200, nz: 20, skal: 0.018, seed: 12.4, dunst: [0x2a3f7a, 0.12], fuss: -40, form: x => tal(x, -122, 78, 0.97) * (0.72 + 0.3 * Math.sin(x * 0.019 + 0.4)) }));
  /* Stausee hinter der Mauer mit Mondglitzern */
  { const t = canvasTex(256, 256, (g, w, h) => { const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#8ca6dc'); v.addColorStop(0.5, '#3f5da8'); v.addColorStop(1, '#27417f'); g.fillStyle = v; g.fillRect(0, 0, w, h); saat(4); for (let i = 0; i < 420; i++) { const y = rnd() * h, q = Math.exp(-(((rnd() - 0.5) * 3) ** 2)); g.fillStyle = 'rgba(225,235,255,' + (0.1 + 0.5 * rnd() * q) + ')'; g.fillRect(w * (0.55 + (rnd() - 0.5) * 0.5), y, 5 + rnd() * 24, 1.6); } });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(260, 330).rotateX(-Math.PI / 2).translate(DAMM.x - 14, DAMM.y - 1.6, DAMM.z - 168), new THREE.MeshBasicMaterial({ map: t, fog: false })); scene.add(s); }
  { const d = staumauer(DAMM.b, DAMM.h); d.position.set(DAMM.x, DAMM.y, DAMM.z); scene.add(d); H.damm = d; }

  /* Gleise, Fahrleitung */
  const S = sammler(); gleis(S, weg, -118, S_PORTAL + 24); const sg = { x: 0, z: 0 }; const neben = s => ({ x: s, z: SPULE.z, th: 0 }), Y = SPULE.y, L = 0.62; gleis(S, neben, 43, SPULE.x - L, { y: Y }); gleis(S, neben, SPULE.x + L, 59.5, { y: Y });
  /* Nebengleis auf flachem Damm; über der Spule ist der Schotter vorn weggelassen */
  { const so = m(0x868aa6), hell = m(0xa9adc4), z = SPULE.z; for (const [x0, x1] of [[42.5, SPULE.x - L], [SPULE.x + L, 60.2]]) { kasten(S, so, x0, x1, 0, Y + 0.1, z - 1.5, z + 1.35); S.add(BOX, m(F.schnee), M4((x0 + x1) / 2, Y * 0.42, z + 1.6, 0, 0.62, 0, [x1 - x0, 0.16, 0.8])); } kasten(S, hell, SPULE.x - L, SPULE.x + L, 0, Y + 0.1, z - 1.5, z - 0.5); kasten(S, m(F.schiene), SPULE.x - L, SPULE.x + L, Y + 0.21, Y + 0.33, z - 0.81, z - 0.69);
    kasten(S, m(0x6d718c), SPULE.x - L, SPULE.x + L, 0, 0.05, z - 0.5, z + 1.35); }
  kasten(S, m(F.holz), 60, 60.4, 0.3, 1.5, SPULE.z - 1.2, SPULE.z + 1.2); kasten(S, m(F.schnee), 59.95, 60.45, 1.5, 1.65, SPULE.z - 1.25, SPULE.z + 1.25);
  const bett = (s0, s1) => { for (let s = s0; s < s1; s += 3) { const a = weg(s + 1.5); S.add(BOX, m(0x868aa6), M4(a.x, 0.04, a.z, a.th, 0, 0, [3.15, 0.1, 3.5])); } }; bett(-118, S_PORTAL + 20);
  const FL = sammler(), MS = []; for (let s = -114; s < S_PORTAL - 2; s += 18.5) MS.push(s); let vor = null; for (const s of MS) { const a = weg(s); mastFL(FL, a.x, a.z, a.th, 1, 0); if (vor) drahtFeld(FL, vor, a); vor = a; } drahtFeld(FL, vor, weg(S_PORTAL + 4)); FL.fertig(scene, { schatten: false });
  /* Schneestangen (rot-weiß) und Zaunpfosten */
  for (let s = -100; s < S_PORTAL - 4; s += 9) { const a = weg(s), n = [Math.sin(a.th), Math.cos(a.th)], q = -3.6; if (a.x > -34 && a.x < -8) continue; for (let i = 0; i < 5; i++) S.add(CYL, m(i % 2 ? 0xf8f4ef : 0xd6452f), M4(a.x + n[0] * q, 0.2 + i * 0.4, a.z + n[1] * q, 0, 0, 0, [0.05, 0.4, 0.05])); }
  saat(8); const zaun = (x0, x1, z) => { let p = null; for (let x = x0; x <= x1; x += 2.6) { const y = boden(x, z), h = 1.05 + rnd() * 0.12; stab(S, m(F.holz), [x, y - 0.2, z], [x + (rnd() - 0.5) * 0.12, y + h, z], 0.17); S.add(BOX, m(F.schnee), M4(x, y + h + 0.05, z, 0, 0, 0, [0.24, 0.13, 0.24])); if (p) for (const k of [0.45, 0.85]) stab(S, m(F.holzH), [p[0], p[1] + k, z], [x, y + k, z], 0.09); p = [x, y]; } }; zaun(-62, -54, 31); zaun(-40, -27, 31); zaun(13, 47, 31);
  S.fertig(scene, { schatten: true });
  portal(scene, H); bahnsteig(scene, H); werk(scene, H);
  { const h = haus(); h.position.set(HAUS.x, 0, HAUS.z); scene.add(h); H.haus = h; scene.add(lichtflecken([[HAUS.x - 5, 0.07, -0.8, 7, 4], [HAUS.x + 5, 0.07, -0.8, 7, 4], [HAUS.x + 12.5, 0.07, HAUS.z, 4, 6], [WERK.x + 5.8, 0.08, WERK.z + 0.6, 3.4, 3]], 0xff9c40, 0.55)); }
  /* Rauch aus dem Schornstein */
  H.rauch = []; { const [x, y, z] = H.haus.userData.schornstein; for (let i = 0; i < 9; i++) { const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchTex(), color: 0xb9c6ea, transparent: true, opacity: 0, depthWrite: false, fog: false })); t.userData = { k: i / 9, p: [HAUS.x + x, y, HAUS.z + z] }; scene.add(t); H.rauch.push(t); } }

  /* Tannen: Waldkanten hinten und rechts, einzelne vorn an den Rändern (nie vor den Orten) */
  { const P = []; saat(17); const nahG = (x, z) => { const w = zg(Math.max(-125, Math.min(62, x))); if (Math.abs(z - w) < 7) return true; if (x > 40 && x < 74 && z > -16 && z < 24) return true; if (Math.abs(x - WERK.x) < 13.5 && z > -8 && z < 30) return true; if (Math.abs(x - HAUS.x) < 13 && z > -17 && z < 8) return true; if (x > -44 && x < 60 && z > 0) return true; return false; };
    for (let i = 0; i < 900 && P.length < 330; i++) { const x = -150 + rnd() * 300, z = -150 + rnd() * 128; if (nahG(x, z)) continue; if (rausch(x * 0.03 + 4, z * 0.04) < 0.42) continue; if (x < -46 && x > -112 && z < -30) { if (rnd() < 0.75) continue; } P.push([x, boden(x, z), z, 6 + rnd() * 6.5]); }
    for (let x = -14; x < 40; x += 3.4) P.push([x + rnd() * 2, boden(x, -17), -17 - rnd() * 5, 8 + rnd() * 5]); for (let i = 0; i < 26; i++) { const x = 76 + rnd() * 60, z = -2 + rnd() * 60; P.push([x, boden(x, z), z, 6 + rnd() * 6]); } for (let i = 0; i < 26; i++) { const x = -78 - rnd() * 70, z = -8 + rnd() * 70; P.push([x, boden(x, z), z, 7 + rnd() * 6]); }
    for (const [x, z, h] of [[-31, 37, 4.5], [-28, 41, 6], [62, 34, 6.5], [66, 31, 8.5], [70, 28, 9]]) P.push([x, boden(x, z), z, h]); scene.add(tannen(P)); }

  /* Der Nachtzug: E-Lok und drei Schlafwagen */
  H.zug = []; { const l = lok(12); scene.add(l); H.zug.push({ g: l, d: 6, a: 4.2 }); let d = 12.5; for (let i = 0; i < 3; i++) { const w = wagen(i, 13); scene.add(w); H.zug.push({ g: w, d: d + 6.5, a: 4.2 }); d += 13.5; } H.zugLaenge = d; }
  H.zugSetzen = s0 => { for (const w of H.zug) { const a = weg(s0 + w.d - w.a), b = weg(s0 + w.d + w.a); w.g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2); w.g.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); } H.zugS = s0; }; H.zugSetzen(ZUG_S);
  /* Zuglicht: warmer Fleck neben den Wagen */
  { const L = []; for (let i = 0; i < 8; i++) L.push([9 + i * 4.8, STEIG.h + 0.1, 3.1, 3.6, 1.3]); H.zugFleck = lichtflecken(L, 0xffa94e, 0.4); scene.add(H.zugFleck); }

  /* Schneefall */
  { const N = 420, P = new Float32Array(N * 3), g = new THREE.BufferGeometry(); saat(33); for (let i = 0; i < N; i++) P.set([(rnd() - 0.5) * 150, rnd() * 46, -30 + rnd() * 120], i * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.42, map: flockTex(), color: 0xf4f7ff, transparent: true, opacity: 0.85, depthWrite: false, fog: false })); p.frustumCulled = false; scene.add(p); H.schnee = p; }
  return H; }
let rT = null, fT = null; const rund = a => canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,' + a + ')'); r.addColorStop(0.6, 'rgba(255,255,255,' + a * 0.5 + ')'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); const rauchTex = () => rT || (rT = rund(0.5)), flockTex = () => fT || (fT = rund(1));
/* Lebendiges je Bild: Schnee, Rauch, Sterne */
export function weltSchritt(H, zeit, dt, ruhig) { H.himmel.U.uT.value = zeit;
  H.rauch.forEach(t => { const k = (t.userData.k + zeit * 0.06) % 1, [x, y, z] = t.userData.p; t.position.set(x + k * k * 5 + Math.sin(k * 7 + t.userData.k * 9) * 0.35, y + k * 8.5, z); t.scale.setScalar(0.9 + k * 4.2); t.material.opacity = 0.62 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - k * 0.5); });
  H.schnee.visible = !ruhig; if (!ruhig) { const a = H.schnee.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (1.0 + (i % 5) * 0.16); if (y < 0) y += 46; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(zeit * 0.7 + i) * dt * 0.35); } a.needsUpdate = true; } }
