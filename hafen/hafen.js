/* Der Planetenhafen (Sek I, Klasse 7/8, Bewegung und Kräfte): offene Umgebung.
   Ein kleiner Frachthafen am Rand eines Mondkraters. Durch das Portal derselbe Hafen auf der Erde und auf dem Mars.
   Sechs Orte: Förderband, Shuttle-Bahn, Andockrampe (Teil 1), Lastenkran, Frachtwaage, Schlepperfeld (Teil 2); dazu drei Lieferungen (Teil 3).
   Szene: szene.js. Rechnung: modell.js (Zahlen aus zahlen.js). Seitenblätter: blaetter.js, blaetter3.js.
   Hier: Renderer, Kamera (Totale, Nahansicht, Gehen), Portal, Kraftpfeile, Griffe, Abläufe der Orte, Flou, Fortschritt. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { baueWelt, setzeHafen, ORT, BAND0, BAHN0, BAHN_Z, RAMPE0, STRASSE_Z, GRENZE, F, txt } from './szene.js';
import { ORTE as FORTE, FOTOS, fotosVon, fotoKarte } from './fotos.js';
import * as M from './modell.js';
import { macheBlaetter, AUFTR, VERM } from './blaetter.js';

const $ = s => document.querySelector(s);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = e => { e = cl(e, 0, 1); return e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sek1-hafen';
const SP = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(SP)); } catch (e) {} };
const handy = () => innerWidth <= 700;
const TOUCH = matchMedia('(pointer: coarse)').matches;

export default function start() {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: !!window.__probe, powerPreference: 'high-performance' });
  const PR = Math.min(devicePixelRatio || 1, handy() ? 1.5 : 2); renderer.setPixelRatio(PR);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 1, 0.3, 6000);
  const { welt, H } = baueWelt(scene);

  /* ================= Zustand ================= */
  const Z = { hafen: M.HAEFEN.includes(SP.hafen) ? SP.hafen : 'mond', ansicht: 'totale', tempo: 1, pfeile: false, gehen: false, lief: null,
    band: { stufe: 1, lauf: null, auto: true, letzte: {} },
    bahn: { lauf: null, kurven: null },
    rampe: { m: M.MASSEN[0], u: 'luft', lauf: null, schub: 0 },
    kran: { n: 0, fracht: false, bleibend: SP.kran?.bleibend || 0, s: 0, v: 0, modus: 'feder', schwer: null },
    waage: { gegen: [], ort: 'balken', ausr: false, neig: 0, F: 0 },
    schl: { phase: 'A', F1: 0, F2: 0, w: 0, x: 0, z: 0, vx: 0, vz: 0, m1: 12, m2: 8, duese: false, zug: null, dx: 0, klammer: true, losT: 0 } };
  SP.v = SP.v || {}; SP.erl = SP.erl || {};
  const g = () => M.g(Z.hafen);
  const blockiert = o => !!Z.lief && (Z.lief.ort === o || Z.lief.ort2 === o);

  /* ================= Flou ================= */
  const hin = $('#hinweis');
  const flou = (() => { const box = $('#sag'), t = $('#sag-t'); let Wo = null; const Q = []; let akt = null, seit = 0;
    const kn = document.createElement('button'); kn.type = 'button'; kn.className = 'btn soft sag-k'; kn.hidden = true; t.after(kn);
    const mehr = document.createElement('button'); mehr.type = 'button'; mehr.className = 'sag-mehr'; mehr.textContent = 'mehr'; mehr.hidden = true; t.after(mehr);
    mehr.onclick = ev => { ev.stopPropagation(); box.classList.add('lang'); mehr.hidden = true; seit = performance.now(); };
    try { if (window.Wolke) Wo = window.Wolke($('#sag-f'), { char: 'wolke' }); } catch (e) {}
    const zeige = () => { akt = Q.shift() || null; if (!akt) { box.classList.add('weg'); return; }
      t.textContent = akt.t; kn.hidden = !akt.o.knopf; if (akt.o.knopf) { kn.textContent = akt.o.knopf[0]; kn.onclick = ev => { ev.stopPropagation(); const f = akt?.o.knopf[1]; weiter(); f?.(); }; }
      box.hidden = false; box.classList.remove('weg', 'lang'); seit = performance.now(); try { Wo?.act(akt.g); } catch (e) {}
      mehr.hidden = true; requestAnimationFrame(() => { mehr.hidden = !(t.scrollHeight > t.clientHeight + 2); }); };
    const weiter = () => { akt = null; zeige(); };
    /* o.ersetzt: Sätze, die einen Zustand beschreiben (Hafengruß, laufende Lieferung). Ein neuer Satz derselben Gruppe verdrängt wartende und den aktuellen. */
    return { say(text, gest = 'nod', o = {}) { if (akt?.t === text || Q.some(q => q.t === text)) return;
        if (o.ersetzt) { for (let i = Q.length - 1; i >= 0; i--) if (Q[i].o.ersetzt === o.ersetzt) Q.splice(i, 1); if (akt?.o.ersetzt === o.ersetzt) { Q.unshift({ t: text, g: gest, o }); weiter(); return; } }
        Q.push({ t: text, g: gest, o }); if (Q.length > 4) Q.splice(0, Q.length - 4); if (!akt) zeige(); },
      zurueck(gruppe) { for (let i = Q.length - 1; i >= 0; i--) if (Q[i].o.ersetzt === gruppe) Q.splice(i, 1); if (akt?.o.ersetzt === gruppe) weiter(); },
      zu() { weiter(); }, text: () => akt?.t || '',
      bedienung(e) { if (!akt || e.target.closest?.('#sag')) return; if (performance.now() - seit > Math.max(2500, akt.t.length * 28)) weiter(); } }; })();
  $('#sag').addEventListener('click', () => flou.zu());
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, e => flou.bedienung(e), { capture: true, passive: true }));

  /* ================= Fortschritt ================= */
  const erledigtN = teil => AUFTR.filter(a => a.teil === teil && SP.erl[a.id]).length;
  const offenTeil = teil => teil < 3 || !!SP.alle || erledigtN(1) + erledigtN(2) >= 3;
  function erledigt(id) { if (SP.erl[id]) return; const vor3 = offenTeil(3); SP.erl[id] = 1; sichern(); const a = AUFTR.find(x => x.id === id);
    flou.say('Auftrag erledigt: ' + a.titel + '. ' + a.kompetenz, 'cheer');
    if (!vor3 && offenTeil(3)) flou.say('Teil 3 ist offen: Fracht pünktlich zustellen. Drei Lieferungen warten. Vorher rechnest du, dann geht es los.', 'cheer', { knopf: ['Zu Lieferung 1', () => oeffne('l1')] });
    uebersichtAuffrischen(); }

  /* ================= Kamera ================= */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.rotateSpeed = 0.55; ctl.zoomSpeed = 0.8; ctl.screenSpacePanning = true;
  const P = (x, y, z) => [x, y, z];
  /* Rahmen je Ansicht: Punkte (Kasten aus Ecken), die ganz im freien Bildteil liegen müssen, und die Blickrichtung [Azimut, Höhenwinkel] in Grad
     (Azimut 0: Kamera im Süden, Blick nach Norden). Kamera und Abstand werden daraus gerechnet: Desktop rechts vom Blatt, Handy zwischen Blatt und Leiste. */
  const kasten = (x0, x1, y0, y1, z0, z1) => { const r = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) r.push([x, y, z]); return r; };
  const fz = ORT.foerderband.z, rz = ORT.rampe.z, sx = ORT.schlepper.x, sz = ORT.schlepper.z, kx = ORT.kran.x, kz = ORT.kran.z;
  const RAHMEN = {
    totale: { p: [[-66, 0, -30], [-66, 0, 13], [-52, 6, -27], [-8, 11, -24], [24, 11, -24], [82, 8, -27], [70, 3, 8], [22, 0, 13], [-6, 18, -62], [-28.5, 0, 48.5], [-22, 4, 47]], d: [6, 13], dH: [58, 24], unten: !handy(), randH: 26,
      pH: [[-66, 0, -30], [-66, 0, 13], [-52, 6, -27], [-8, 11, -24], [24, 11, -24], [82, 8, -27], [70, 3, 8], [22, 0, 13], [-6, 18, -62]] },
    foerderband: { p: kasten(BAND0 - 5.8, BAND0 + 12.4, 0, 5.6, fz - 2.6, fz + 2.9), d: [0, 22], dH: [0, 16] },
    shuttle: { p: kasten(BAHN0 - 4.5, BAHN0 + 43.5, 0, 3.2, BAHN_Z[0] - 1.3, BAHN_Z[1] + 2.8), d: [0, 26], dH: [0, 15] },
    rampe: { p: kasten(RAMPE0 - 5.8, RAMPE0 + 31.8, 0, 4.8, rz - 3.4, rz + 3.3), d: [0, 22], dH: [0, 14] },
    schlepper: { p: kasten(sx - 15.2, sx + 15.2, 0, 4.4, sz - 2.2, sz + 2.2), d: [0, 24], dH: [0, 16] },
    schlepperOben: { p: kasten(sx - 15.2, sx + 4.5, 0, 3.6, sz - 3, sz + 14.5), d: [0, 62], dH: [0, 66] },
    l1: { p: [...kasten(BAND0 - 4, BAND0 + 13, 0, 3, fz - 2, fz + 2), ...kasten(BAHN0 - 2, BAHN0 + 43, 0, 3, BAHN_Z[0] - 1, BAHN_Z[1] + 2.6), [ORT.schiff.x - 6, 0, ORT.schiff.z + 6], [ORT.schiff.x + 6, 16, ORT.schiff.z]], d: [14, 30], dH: [8, 40] },
    l2: { p: kasten(kx - 5.2, kx + 5.2, -1.9, 10.8, kz - 1.3, kz + 1.6), d: [0, 8], dH: [0, 8] },
    l3: { p: kasten(-27, 13, 0, 3.4, STRASSE_Z - 3.2, STRASSE_Z + 3.6), d: [0, 13], dH: [0, 12] } };
  const BLICK = {
    kran: () => handy() ? [P(-6.8, 5.2, -2), P(-7, 4.4, -24)] : [P(-6.6, 5.5, -9), P(-7, 4.6, -24)],
    waage: () => handy() ? [P(24.5, 9, 12), P(24, 3.6, -24)] : [P(24.5, 7.5, -2), P(24, 3.8, -24)],
    portal: () => handy() ? [P(60, 7, 4), P(80, 3, -26)] : [P(64, 6, 0), P(80, 3.5, -26)] };
  for (const k in RAHMEN) BLICK[k] = () => rahmenBlick(k);
  /* freier Bildteil (Pixel): rechts vom Blatt bzw. unter dem Blatt, über Leiste und Hafenanzeige */
  function freiRect(an = Z.ansicht) { const w = innerWidth, h = innerHeight, ui = $('#ui'); if (Z.gehen) return { x0: 0, y0: 0, x1: w, y1: h };
    const da = !ui.classList.contains('zu') && document.body.classList.contains('ready');
    if (handy()) { const oben = da ? ui.offsetHeight + 30 : 64; return { x0: 8, y0: Math.min(oben, h * 0.62), x1: w - 8, y1: h - (document.body.classList.contains('kompakt') ? 118 : an === 'totale' ? 205 : 136) }; }
    const links = da ? (document.body.classList.contains('st-offen') ? 440 : 360) : 0; return { x0: links + 16, y0: 70, x1: w - 16, y1: h - 96 }; }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.PerspectiveCamera();
  /* Kamera so setzen, dass alle Punkte des Rahmens im freien Bildteil liegen (Abstand per Halbierung, danach Mitte nachführen) */
  function rahmenBlick(k) { const R0 = RAHMEN[k], R = { ...R0, p: handy() && R0.pH || R0.p }, [az, el] = (handy() ? R.dH : R.d).map(a => a * Math.PI / 180), w = innerWidth, h = innerHeight, fr = { ...freiRect(k) };
    if (handy() && R.randH) { fr.x0 += R.randH; fr.x1 -= R.randH; }
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const c = new THREE.Vector3(); R.p.forEach(q => c.add(_v.set(...q))); c.multiplyScalar(1 / R.p.length);
    _c.fov = fovFuer(k); _c.aspect = w / h; _c.near = 0.3; _c.far = 6000; const cx = (fr.x0 + fr.x1) / 2, cy = (fr.y0 + fr.y1) / 2; _c.setViewOffset(w, h, -(cx - w / 2), -(cy - h / 2), w, h); _c.updateProjectionMatrix();
    const bild = D => { _c.position.copy(c).addScaledVector(dir, D); _c.lookAt(c); _c.updateMatrixWorld(); let a = [1e9, 1e9, -1e9, -1e9];
      for (const q of R.p) { _v.set(...q).project(_c); const x = (_v.x + 1) / 2 * w, y = (1 - _v.y) / 2 * h; if (_v.z > 1) return null; a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; } return a; };
    const passt = a => a && a[0] >= fr.x0 && a[1] >= fr.y0 && a[2] <= fr.x1 && a[3] <= fr.y1;
    let D = 30;
    for (let it = 0; it < 3; it++) { let lo = 2, hi = 400; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (passt(bild(m))) hi = m; else lo = m; } D = hi;
      const a = bild(D); if (!a) break; const dx = (a[0] + a[2]) / 2 - cx, dy = (a[1] + a[3]) / 2 - cy; if (Math.abs(dx) + Math.abs(dy) < 2) break;
      const proPx = 2 * D * Math.tan(_c.fov * Math.PI / 360) / h; _f.copy(dir).negate(); _r.crossVectors(_f, _u.set(0, 1, 0)).normalize(); _u.crossVectors(_r, _f).normalize();
      c.addScaledVector(_r, dx * proPx).addScaledVector(_u, -dy * proPx); }
    const pos = c.clone().addScaledVector(dir, D);
    /* unten: das Bild nach unten setzen (Blick etwas heben), damit über dem Hafen viel Himmel bleibt */
    if (R.unten) { const a = bild(D); if (a) { const proPx = 2 * D * Math.tan(_c.fov * Math.PI / 360) / h; _f.copy(dir).negate(); _r.crossVectors(_f, _u.set(0, 1, 0)).normalize(); _u.crossVectors(_r, _f).normalize(); let L = (fr.y1 - a[3] - 4) * proPx; if (_u.y > 0) L = Math.min(L, ((handy() ? 120 : 14) - c.y) / _u.y); c.addScaledVector(_u, Math.max(0, L)); } }
    return [pos.toArray(), c.toArray()]; }
  window.__rahmen = { freiRect, RAHMEN, blick: k => BLICK[k]() };
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, dur, fn, done }); };
  let flug = false;
  function kameraFlug(pos, ziel, dur = 1.6, fov = cam.fov) { const f0 = cam.fov, p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...ziel);
    tweens.length = 0; ctl.enabled = false; flug = true; const weit = p0.distanceTo(p1), hub = Math.min(22, weit * 0.22);
    tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); cam.position.y += Math.sin(Math.PI * k) * hub; ctl.target.lerpVectors(t0, t1, k); if (f0 !== fov) { cam.fov = lerp(f0, fov, k); cam.updateProjectionMatrix(); } cam.lookAt(ctl.target); },
      () => { ctl.enabled = !Z.gehen; flug = false; ctl.update(); }); }
  function grenzen(an) { const tot = an === 'totale';
    ctl.minDistance = tot ? 40 : 3; ctl.maxDistance = tot ? 420 : 160; ctl.enablePan = !tot; ctl.minPolarAngle = 0.25; ctl.maxPolarAngle = 1.5;
    const b = BLICK[an] ? BLICK[an]() : BLICK.totale(); const az = Math.atan2(b[0][0] - b[1][0], b[0][2] - b[1][2]); ctl.minAzimuthAngle = az - (tot ? 0.9 : 1.0); ctl.maxAzimuthAngle = az + (tot ? 0.9 : 1.0); }
  function fovFuer(an) { const hoch = innerWidth / innerHeight < 0.8; return Z.gehen ? (hoch ? 72 : 60) : hoch ? 52 : an === 'totale' ? 50 : 40; }
  function geheZu(an, dur, bk = an) { if (Z.gehen) setGehen(false, true); Z.ansicht = an; grenzen(bk); const b = BLICK[bk](); versatz(); kameraFlug(b[0], b[1], dur, fovFuer(an)); document.body.dataset.ansicht = an; }
  const schlBlick = () => Z.schl.phase === 'A' && Z.schl.w > 0 ? 'schlepperOben' : 'schlepper';
  function versatz() { const w = innerWidth, h = innerHeight; if (Z.gehen) { cam.clearViewOffset(); return; } const fr = freiRect();
    cam.setViewOffset(w, h, -((fr.x0 + fr.x1) / 2 - w / 2), -((fr.y0 + fr.y1) / 2 - h / 2), w, h); }

  /* ================= Hafenwechsel (Portal) ================= */
  function hafenAnzeige() { $('#hafen-w').textContent = M.hafenText(Z.hafen); document.body.dataset.hafen = Z.hafen; }
  function hafenSetzen(h) { Z.hafen = h; SP.hafen = h; sichern(); setzeHafen(scene, H, h); hafenAnzeige();
    Z.band.lauf = null; Z.bahn.lauf = null; Z.rampe.lauf = null; Z.schl.zug = null; Z.schl.vx = Z.schl.vz = 0; A.hafenSync?.(); A.nachHafen?.(); gezeichnet = false; }
  function wechsle(h, fertig) { if (h === Z.hafen) { fertig?.(); return; } const bl = $('#blende'); bl.style.background = { mond: '#0f0e17', erde: '#f6bd3b', mars: '#d9b48f' }[h];
    if (RM) { hafenSetzen(h); fertig?.(); flou.say('Willkommen im ' + M.HAFEN[h] + '. Hier gilt g = ' + M.mit(M.g(h), 2, 'N/kg') + '.', 'look', { ersetzt: 'hafen' }); return; }
    bl.classList.add('an'); setTimeout(() => { hafenSetzen(h); setTimeout(() => { bl.classList.remove('an'); fertig?.(); flou.say('Willkommen im ' + M.HAFEN[h] + '. Hier gilt g = ' + M.mit(M.g(h), 2, 'N/kg') + '. Die Anlagen sind dieselben.', 'look', { ersetzt: 'hafen' }); }, 120); }, 380); }

  /* ================= Schilder und Griffe in der Welt ================= */
  const labels = $('#labels'); const SCHILDER = [];
  function schild(text, anker, fn, o = {}) { const b = document.createElement('button'); b.type = 'button'; b.className = o.cls || 'hs'; b.innerHTML = o.html || '<span>' + text + '</span>';
    if (o.aria) b.setAttribute('aria-label', o.aria); b.onclick = e => { e.stopPropagation(); fn(); }; labels.appendChild(b);
    const s = { el: b, anker, wenn: o.wenn || (() => true), prio: o.prio || 1, wo: o.wo }; SCHILDER.push(s); return s; }
  const ORTE = {
    foerderband: { name: 'Förderband', anker: () => [-41, 5.5, ORT.foerderband.z], teil: 1 },
    shuttle: { name: 'Shuttle-Bahn', anker: () => [-42, 3.5, 8], teil: 1 },
    rampe: { name: 'Andockrampe', anker: () => [5, 3.5, 9], teil: 1 },
    kran: { name: 'Lastenkran', anker: () => [ORT.kran.x, 11.6, ORT.kran.z], teil: 2 },
    waage: { name: 'Frachtwaage', anker: () => [ORT.waage.x, 11, ORT.waage.z], teil: 2 },
    schlepper: { name: 'Schlepperfeld', anker: () => [ORT.schlepper.x, 5, ORT.schlepper.z], teil: 2 },
    portal: { name: 'Portal', anker: () => [ORT.portal.x, 7.5, ORT.portal.z] },
    l1: { name: 'Lieferung 1', nurBlatt: true, teil: 3 }, l2: { name: 'Lieferung 2', nurBlatt: true, teil: 3 }, l3: { name: 'Lieferung 3', nurBlatt: true, teil: 3 },
    zahlen: { name: 'Woher die Zahlen kommen', nurBlatt: true } };
  for (const k in ORTE) { const o = ORTE[k]; if (o.nurBlatt) continue; o.s = schild(o.name, o.anker, () => oeffne(k), { prio: 3, wenn: () => !Z.gehen && (Z.ansicht === 'totale' || Z.ansicht === k) }); }
  /* Griffe: große Tippflächen an Hebeln, Knöpfen, Haken. Nur in der Nahansicht ihres Orts (oder beim Gehen in der Nähe). */
  const GRIFFE = [];
  /* Während ein Ablauf läuft, verschwinden die Griffe (sie würden das Versuchsobjekt verdecken); nur die Stoppuhr bleibt (waehrend) */
  function griff(ort, label, anker, fn, aria, waehrend) { const s = schild('', anker, () => bedien(ort, fn), { cls: 'gr', html: '<b aria-hidden="true">' + label[0] + '</b><span>' + label[1] + '</span>', aria: aria || label[1], prio: 2,
    wenn: () => !flug && (Z.gehen ? nahAn(ort, 12) : Z.ansicht === ort) && !Z.lief && (waehrend || !ablauf()) }); s.ort = ort; GRIFFE.push(s); return s; }
  const nahAn = (ort, r) => Math.hypot(du.x - ORT[ort].x, du.z - ORT[ort].z) < r;

  /* ================= Vermutung vor der ersten Bedienung je Ort ================= */
  let vermutung = null;
  function bedien(ort, fn) { if (SP.v[ort] != null || !VERM[ort]) { fn(); gezeichnet = false; return true; } vermutungFragen(ort, fn); return false; }
  function vermutungFragen(ort, fn) { if (hin.dataset.modus === 'intro') introEnde(true); const V = VERM[ort];
    vermutung = { ort, fn }; hin.dataset.modus = 'vermutung'; hin.hidden = false; $('#hin-l').textContent = 'Erst vermuten, dann ausprobieren'; $('#hin-n').textContent = ''; $('#hin-t').textContent = V.frage;
    const o = $('#hin-o'); o.hidden = false; $('#hin-b').hidden = true;
    if (V.fahne) { o.innerHTML = '<div class="sl"><div class="slt"><label for="vm-f">Fahne bei</label><b id="vm-fw">20 m</b></div><input type="range" id="vm-f" min="1" max="40" step="1" value="20" aria-label="Fahne auf der Bahn in Metern"></div>'
        + '<button type="button" class="fq-o" data-i="0">Fahne hier setzen</button><button type="button" class="fq-o" data-i="1">B überholt auf der Bahn gar nicht</button>';
      const r = o.querySelector('#vm-f'); window.SIM?.reglerIn(o); H.marker.visible = true; const setz = () => { $('#vm-fw').textContent = r.value + ' m'; H.marker.position.x = BAHN0 + +r.value; gezeichnet = false; }; r.oninput = setz; setz(); }
    else o.innerHTML = V.o.map((t, i) => '<button type="button" class="fq-o" data-i="' + i + '">' + t + '</button>').join('');
    o.querySelector('button, input').focus({ preventScroll: true });
    o.onclick = e => { const b = e.target.closest('.fq-o'); if (!b) return; const i = +b.dataset.i;
      SP.v[ort] = V.fahne ? (i === 0 ? +o.querySelector('#vm-f').value : -1) : i; sichern(); hin.hidden = true; hin.dataset.modus = ''; o.hidden = true; $('#hin-b').hidden = false;
      if (V.fahne) H.marker.visible = SP.v[ort] > 0;
      flou.say(V.danach || 'Gemerkt. Jetzt probier es aus.', 'nod'); const v = vermutung; vermutung = null; v.fn(); A.blattNeu?.(); gezeichnet = false; }; }
  /* Rückblick: einmal je Ort, wenn der Ablauf das erste Mal gezeigt hat, was passiert */
  function rueckblick(ort) { if (SP.v[ort] == null || SP.rb?.[ort]) return; SP.rb = SP.rb || {}; SP.rb[ort] = 1; sichern(); const V = VERM[ort]; const t = V.rueck(SP.v[ort]); flou.say(t[0], t[1] ? 'cheer' : 'look'); }

  /* ================= Abläufe der Orte ================= */
  const bandV = () => M.BAND[Z.band.stufe];
  const AKT = {
    bandStufe(i) { Z.band.stufe = cl(i, 0, 2); Z.band.lauf = null; },
    bandKiste() { Z.band.lauf = { v: bandV(), x: -2.2, t: 0, t0: null, punkte: [], uhr: { start: null, stop: null }, fertig: false, auto: Z.band.auto, stufe: Z.band.stufe }; },
    uhr() { const L = Z.band.lauf; if (!L || L.auto) return; if (L.uhr.start == null) L.uhr.start = L.t; else if (L.uhr.stop == null) L.uhr.stop = L.t; },
    bahnLos() { Z.bahn.lauf = { t: -2, A: [], B: [] }; },
    rampeU(u) { Z.rampe.u = u; Z.rampe.lauf = null; },
    rampeM(m) { Z.rampe.m = m; Z.rampe.lauf = null; },
    rampeSchub() { Z.rampe.lauf = { t: -0.35, m: Z.rampe.m, u: Z.rampe.u, h: Z.hafen, spur: [], gezaehlt: false }; },
    kranN(n) { Z.kran.n = cl(n, 0, M.STUECK_MAX); if (Z.kran.n) Z.kran.fracht = false; },
    kranFracht(an) { Z.kran.fracht = an; if (an) Z.kran.n = 0; },
    kranNeu() { Z.kran.bleibend = 0; SP.kran = SP.kran || {}; SP.kran.bleibend = 0; sichern(); },
    waageGegen(kg) { if (kg > 0 && Z.waage.gegen.length < 12) Z.waage.gegen.push(kg); else if (kg < 0) Z.waage.gegen.pop(); else Z.waage.gegen = []; },
    waageKiste(ort) { Z.waage.ort = ort || (Z.waage.ort === 'balken' ? 'feder' : 'balken'); },
    waageAusr(an) { Z.waage.ausr = an; },
    schlZug(i, F) { const s = Z.schl; s['F' + i] = cl(Math.round(F / M.ZUG_SCHRITT) * M.ZUG_SCHRITT, 0, M.ZUG_MAX); },
    schlWinkel(w) { const vor = schlBlick(); Z.schl.w = w; AKT.schlZurueck(); if (Z.ansicht === 'schlepper' && schlBlick() !== vor) geheZu('schlepper', RM ? 0.01 : 0.4, schlBlick()); },
    schlZurueck() { const s = Z.schl; s.x = s.z = s.vx = s.vz = 0; s.zug = null; s.dx = 0; s.klammer = true; s.losT = 0; },
    schlKlammer(an) { Z.schl.klammer = an; Z.schl.losT = 0; },
    schlPhase(p) { const vor = schlBlick(); Z.schl.phase = p; AKT.schlZurueck(); if (Z.ansicht === 'schlepper' && schlBlick() !== vor) geheZu('schlepper', RM ? 0.01 : 0.4, schlBlick()); },
    tauziehen() { const s = Z.schl; s.zug = { t: 0, r: M.tauziehen(Z.hafen, s.m1, s.m2, s.duese) }; s.dx = 0; SP.schl = SP.schl || {}; },
    schlBallast(i, m) { Z.schl['m' + i] = m; AKT.schlZurueck(); },
    schlDuese(an) { Z.schl.duese = an; AKT.schlZurueck(); } };
  /* Griffe der sechs Orte */
  griff('foerderband', ['H', 'Hebel'], () => [BAND0 - 5, 3.0, ORT.foerderband.z + 2.2], () => { AKT.bandStufe((Z.band.stufe + 1) % 3); A.blattNeu?.(); }, 'Hebel: Bandstufe wechseln');
  griff('foerderband', ['K', 'Kiste aufs Band'], () => [BAND0 - 3, 2.6, ORT.foerderband.z], () => { AKT.bandKiste(); A.blattNeu?.(); });
  griff('foerderband', ['U', 'Uhr: Start / Stopp'], () => [BAND0 + 10, 5.4, ORT.foerderband.z - 2.2], () => AKT.uhr(), 'Stoppuhr starten oder stoppen', true);
  griff('shuttle', ['▶', 'Los'], () => [BAHN0 - 3, 3, 8], () => AKT.bahnLos(), 'Beide Shuttles starten');
  griff('rampe', ['S', 'Anschieben'], () => [RAMPE0 - 2.6, 2.8, ORT.rampe.z], () => AKT.rampeSchub(), 'Kiste anschieben');
  griff('rampe', ['U', 'Untergrund'], () => [RAMPE0 - 4.6, 1.2, ORT.rampe.z + 2.4], () => { const L = ['gummi', 'eis', 'luft']; AKT.rampeU(L[(L.indexOf(Z.rampe.u) + 1) % 3]); A.blattNeu?.(); }, 'Untergrund wechseln');
  griff('rampe', ['M', 'Leer / voll'], () => [RAMPE0 + 0.5, 3.0, ORT.rampe.z - 1.5], () => { AKT.rampeM(Z.rampe.m === M.MASSEN[0] ? M.MASSEN[1] : M.MASSEN[0]); A.blattNeu?.(); }, 'Kiste leer oder voll');
  griff('kran', ['+', 'Stück anhängen'], () => [ORT.kran.x - 2.6, 2.6, ORT.kran.z + 0.6], () => { AKT.kranN(Z.kran.n + 1); A.blattNeu?.(); }, 'Ein Massestück anhängen');
  griff('kran', ['−', 'Stück abnehmen'], () => [ORT.kran.x - 1.0, H.kran.haken.position.y - 1.6, ORT.kran.z], () => { AKT.kranN(Z.kran.n - 1); A.blattNeu?.(); }, 'Ein Massestück abnehmen');
  griff('waage', ['+', '10 kg auflegen'], () => [ORT.waage.x - 1.2, 3.2, ORT.waage.z + 0.5], () => { AKT.waageGegen(10); A.blattNeu?.(); }, '10 kg Gegenmasse auflegen');
  griff('waage', ['K', 'Kiste umhängen'], () => [ORT.waage.x + 1.4, 2.0, ORT.waage.z + 0.5], () => { AKT.waageKiste(); A.blattNeu?.(); }, 'Kiste zwischen Waage und Kraftmesser umsetzen');
  griff('schlepper', ['+', 'Zug 1'], () => [H.schlepper.s1.g.position.x, 4.4, H.schlepper.s1.g.position.z], () => { AKT.schlZug(1, Z.schl.F1 + M.ZUG_SCHRITT); A.blattNeu?.(); }, 'Schlepper 1 zieht stärker');
  griff('schlepper', ['L', 'Loslassen'], () => [H.schlepper.cont.position.x, 0.9, H.schlepper.cont.position.z + 2.2], () => { AKT.schlKlammer(!Z.schl.klammer); A.blattNeu?.(); }, 'Halteklammer lösen oder schließen');
  griff('schlepper', ['+', 'Zug 2'], () => [H.schlepper.s2.g.position.x, 4.4, H.schlepper.s2.g.position.z], () => { AKT.schlZug(2, Z.schl.F2 + M.ZUG_SCHRITT); A.blattNeu?.(); }, 'Schlepper 2 zieht stärker');

  /* Zeitraffer: Der Faktor steht am Gerät (an der Stoppuhr bzw. Anzeige des Orts), solange er gilt */
  const ZR_ANKER = { foerderband: () => [BAND0 + 10, 5.9, ORT.foerderband.z - 2.05], l1: () => [BAND0 + 10, 5.9, ORT.foerderband.z - 2.05], shuttle: () => [BAHN0 + 20, 4.4, BAHN_Z[1] + 2.5],
    rampe: () => [RAMPE0 + 15, 5.4, ORT.rampe.z - 3.3], schlepper: () => [ORT.schlepper.x, 5.2, ORT.schlepper.z], kran: () => [ORT.kran.x, 11.4, ORT.kran.z + 1.3], waage: () => [ORT.waage.x + 4.5, 10.6, ORT.waage.z], l3: () => [-6, 3.6, STRASSE_Z + 4] };
  const zrFaktor = () => Z.lief?.ort === 'foerderband' ? 4 : Z.tempo;
  const zr = schild('', () => (ZR_ANKER[Z.ansicht] || ZR_ANKER.foerderband)(), () => {}, { cls: 'mw zr', html: 'Zeitraffer <b>4-fach</b>', prio: 2, wenn: () => !flug && !Z.gehen && zrFaktor() > 1 && !!ZR_ANKER[Z.ansicht] });
  zr.el.tabIndex = -1; zr.el.setAttribute('aria-hidden', 'true');

  /* ================= Kraftpfeile (Modell: flach, ohne Kontur, heller Rand) ================= */
  const PFEILE = new Map(); const pfeilGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.09); s.lineTo(0.78, -0.09); s.lineTo(0.78, -0.22); s.lineTo(1, 0); s.lineTo(0.78, 0.22); s.lineTo(0.78, 0.09); s.lineTo(0, 0.09); s.lineTo(0, -0.09); return s; })();
  const FARBE = { k: F.pfeil, e: F.ersatz, p: F.partner };
  function pfeilObj(art) { const gr = new THREE.Group(); const rand = new THREE.Mesh(new THREE.ShapeGeometry(pfeilGeo), new THREE.MeshBasicMaterial({ color: 0xf8f4ef, depthTest: false, transparent: true, side: THREE.DoubleSide }));
    const kern = new THREE.Mesh(new THREE.ShapeGeometry(pfeilGeo), new THREE.MeshBasicMaterial({ color: FARBE[art], depthTest: false, transparent: true, side: THREE.DoubleSide })); kern.position.z = 0.002; kern.renderOrder = 21; rand.renderOrder = 20;
    gr.add(rand, kern); gr.userData = { rand, kern, modell: true }; rand.userData.modell = kern.userData.modell = true; welt.add(gr);
    const l = document.createElement('div'); l.className = 'kl' + (art === 'e' ? ' e' : art === 'p' ? ' p' : ''); labels.appendChild(l); return { gr, l, art }; }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0), _n = new THREE.Vector3();
  let pfeilBild = 0;
  /* Pfeil von p (Anfang) mit Vektor v (in m, schon maßstäblich), Art k (Kraft), e (Ersatzkraft), p (Partner); Text als HTML */
  function pfeil(id, p, v, art, text) { let o = PFEILE.get(id); if (!o || o.art !== art) { if (o) { welt.remove(o.gr); o.l.remove(); } o = pfeilObj(art); PFEILE.set(id, o); }
    const L = Math.hypot(v[0], v[1], v[2]); o.bild = pfeilBild; if (L < 0.05) { o.gr.visible = false; o.l.style.display = 'none'; o.aus = true; return; } o.aus = false;
    o.gr.visible = true; o.gr.position.set(...p); _a.set(v[0] / L, v[1] / L, v[2] / L);
    /* Fläche des Pfeils zur Kamera drehen (um die Pfeilachse) */
    _q.setFromUnitVectors(_x, _a); o.gr.quaternion.copy(_q); _n.set(0, 0, 1).applyQuaternion(_q); _b.copy(cam.position).sub(o.gr.position); _b.addScaledVector(_a, -_b.dot(_a)).normalize();
    const ang = Math.atan2(_n.clone().cross(_b).dot(_a), _n.dot(_b)); o.gr.rotateX(ang);
    const breite = Math.max(0.6, Math.min(1.6, L * 0.25)) * (Z.gehen ? 0.6 : 1); o.gr.scale.set(L, breite, 1); o.gr.userData.rand.scale.set(1.0 + 0.12 / L, 1.6, 1); o.gr.userData.rand.position.x = -0.06 / L;
    o.text = text; o.mitte = [p[0] + v[0] * 0.55, p[1] + v[1] * 0.55, p[2] + v[2] * 0.55]; }
  function pfeileAufraeumen() { for (const o of PFEILE.values()) if (o.bild !== pfeilBild || o.aus) { o.gr.visible = false; o.l.style.display = 'none'; } }
  const massstab = t => { const e = $('#massstab'); e.hidden = !t; if (t) $('#massstab-t').textContent = t; };

  /* ================= Seitenblätter ================= */
  let offen = null, blatt = null;
  const setz = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  const A = { Z, M, SP, sichern, flou, erledigt, setz, H, offenTeil, geheZu, oeffne: k => oeffne(k), handy, RM, AKT, bedien, rueckblick, wechsle, uebersicht: () => uebersicht(),
    fotoReihe: (el, ort) => fotoReihe(el, ort), get offen() { return offen; }, K: { BAND0, BAHN0, BAHN_Z, ORT, STRASSE_Z } };
  const BLATT = macheBlaetter(A);
  const fk = fotoKarte({ SP, sichern, emit: () => { fotoAlbum(); if (offen) fotoReihe(null, offen); } }, $('#foto'));
  function fotoReihe(el, ort) { const L = fotosVon(ort); if (!L.length) return; let d = $('#st .fr');
    if (!d) { if (!el) return; d = document.createElement('div'); d.className = 'fr'; el.appendChild(d); d.onclick = e => { const b = e.target.closest('.fr-b'); if (b) fk.oeffne(ort, +b.dataset.i); }; }
    d.innerHTML = '<span class="wl">Aus der echten Welt · ' + L.filter(f => fk.istGesehen(f.ort, f.n)).length + ' von ' + L.length + ' angesehen</span><div class="fr-l">' + L.map((f, i) => '<button type="button" class="fr-b' + (fk.istGesehen(f.ort, f.n) ? ' ges' : '') + '" data-i="' + i + '">' + (f.platzhalter ? '' : '<img src="' + f.datei.replace('.jpg', '-klein.jpg') + '" alt="" loading="lazy" onerror="this.remove()">') + '<span>' + f.titel + '</span></button>').join('') + '</div>'; }
  function fotoAlbum() { const a = $('#album'); const n = FOTOS.filter(f => fk.istGesehen(f.ort, f.n)).length; $('#fotos-n').textContent = n + ' von ' + FOTOS.length; $('#fotos-k').textContent = ($('#ueb').classList.contains('fauf') ? 'Fotos verbergen · ' : 'Fotos ') + n + '/' + FOTOS.length;
    a.innerHTML = FORTE.map(o => { const L = fotosVon(o.id), gg = L.filter(f => fk.istGesehen(f.ort, f.n)).length; return '<button type="button" data-o="' + o.id + '"' + (gg === L.length ? ' class="alle"' : '') + '><span>' + o.name + '</span><span>' + gg + ' von ' + L.length + '</span></button>'; }).join(''); }
  $('#fotos-k').onclick = () => { const u = $('#ueb'), auf = !u.classList.contains('fauf'); u.classList.toggle('fauf', auf); $('#fotos-k').setAttribute('aria-expanded', auf ? 'true' : 'false'); fotoAlbum(); };
  $('#album').onclick = e => { const b = e.target.closest('button'); if (b) fk.oeffne(b.dataset.o, 0); };
  /* Fotopunkte (gestrichelt): je Ort einer, in der Nahansicht sichtbar */
  const FANKER = { foerderband: [-49, 3.2, -24.5], shuttle: [-60, 3.4, 12], rampe: [-12, 3.2, 12], kran: [-12.5, 6.5, -23], waage: [17.5, 4.5, -23], schlepper: [62, 4.5, 4] };
  FORTE.forEach(o => { const a = FANKER[o.id]; if (!a) return; schild(o.name, () => a, () => fk.oeffne(o.id), { cls: 'hs fp', prio: 1, aria: o.name + ': drei Fotos aus der echten Welt', wenn: () => !flug && (Z.gehen ? nahAn(o.id, 14) : Z.ansicht === o.id) }); });

  function oeffne(k, ohneFlug) { const o = ORTE[k]; if (o.teil && !offenTeil(o.teil)) { flou.say('Teil 3 öffnet sich, wenn du drei Aufträge aus Teil 1 oder 2 erledigt hast. Du bist auf dem Weg.', 'sense'); return; }
    if (offen !== k) { flou.zurueck('lauf'); flou.zurueck('lieferung'); }   /* Sätze zur vorigen Lieferung gelten hier nicht mehr */
    if (offen && offen !== k) BLATT[offen]?.weg?.(); offen = k; document.body.classList.add('st-offen');
    const inh = $('#st'); inh.innerHTML = ''; $('#ueb').hidden = true; inh.hidden = false; $('#ui').classList.remove('zu');
    const kp = document.createElement('div'); kp.className = 'st-kopf'; kp.innerHTML = '<button type="button" class="zur2">← Übersicht</button><h2>' + (BLATT[k].titel || o.name) + '</h2>'; inh.appendChild(kp); kp.querySelector('button').onclick = () => uebersicht();
    const body = document.createElement('div'); inh.appendChild(body); blatt = BLATT[k].baue(body) || null; if (fotosVon(k).length) fotoReihe(body, k);
    for (const q in ORTE) ORTE[q].s?.el.classList.toggle('akt', q === k); $('#ui-in').scrollTop = 0;
    if (!ohneFlug && BLICK[k]) geheZu(k, undefined, k === 'schlepper' ? schlBlick() : k); setTimeout(versatz, 30); gezeichnet = false; }
  A.blattNeu = () => { if (offen && BLATT[offen].neu) BLATT[offen].neu(); };
  function uebersicht() { if (offen) BLATT[offen]?.weg?.(); offen = null; blatt = null; document.body.classList.remove('st-offen'); $('#st').hidden = true; $('#ueb').hidden = false; for (const q in ORTE) ORTE[q].s?.el.classList.remove('akt'); uebersichtAuffrischen(); setTimeout(versatz, 30); }
  const TEILE = ['Bewegung messen', 'Kräfte untersuchen', 'Fracht pünktlich zustellen'];
  function uebersichtAuffrischen() { const ul = $('#auftr'); ul.innerHTML = '';
    [1, 2, 3].forEach(teil => { const auf = offenTeil(teil); const kopf = document.createElement('li'); kopf.className = 'teil' + (auf ? '' : ' zu');
      kopf.innerHTML = '<b>Teil ' + teil + ' · ' + TEILE[teil - 1] + '</b>' + (auf ? '' : '<span>öffnet sich nach drei erledigten Aufträgen aus Teil 1 oder 2</span>'); ul.appendChild(kopf); if (!auf) return;
      AUFTR.filter(a => a.teil === teil).forEach(a => { const li = document.createElement('li'); const ok = !!SP.erl[a.id]; li.className = ok ? 'ok' : ''; li.tabIndex = 0; li.setAttribute('role', 'button');
        li.innerHTML = '<span class="no">' + a.nr + '</span><div><b>' + a.titel + '</b><p>' + a.text + '</p><i class="kb">' + a.kompetenz + '</i></div>' + (ok ? '<span class="erl">erledigt</span>' : '');
        li.onclick = () => oeffne(a.ort); li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffne(a.ort); } }; ul.appendChild(li); }); });
    const n = AUFTR.filter(a => SP.erl[a.id]).length; $('#fort').textContent = n + ' von ' + AUFTR.length; $('#auftr-k').textContent = ($('#ueb').classList.contains('auf') ? 'Aufträge verbergen · ' : 'Alle Aufträge ') + n + '/' + AUFTR.length;
    const na = AUFTR.find(a => !SP.erl[a.id] && offenTeil(a.teil)), ne = $('#naechst');
    ne.innerHTML = na ? '<button type="button" class="nae" data-o="' + na.ort + '"><span>Nächster Auftrag · ' + na.nr + '</span><b>' + na.titel + '</b><p>' + na.text + '</p><i>' + na.kompetenz + '</i></button>' : '<p class="merk">Alle Aufträge sind erledigt. Stark, wie ausdauernd du drangeblieben bist.</p>';
    ne.querySelectorAll('[data-o]').forEach(b => b.onclick = () => oeffne(b.dataset.o)); $('#b-alle').hidden = !!SP.alle; $('#mehr [data-k="b-alle"]').hidden = !!SP.alle; }
  $('#auftr-k').onclick = () => { const u = $('#ueb'), auf = !u.classList.contains('auf'); u.classList.toggle('auf', auf); $('#auftr-k').setAttribute('aria-expanded', auf ? 'true' : 'false'); uebersichtAuffrischen(); };
  $('#b-zahlen').onclick = () => oeffne('zahlen');
  $('#b-alle').onclick = () => { SP.alle = 1; sichern(); uebersichtAuffrischen(); flou.say('Alle drei Teile sind offen. Die Aufträge zählen trotzdem einzeln.', 'nod'); };
  $('#b-neu').onclick = () => { if (!confirm('Neu beginnen? Aufträge, Vermutungen und Notizen auf diesem Gerät werden gelöscht.')) return; try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
  $('#ui-tab').onclick = () => { $('#ui').classList.toggle('zu'); setTimeout(versatz, 340); };
  $('#b-portal').onclick = () => oeffne('portal');
  $('#b-mehr').onclick = () => { const m = $('#mehr'), auf = m.hidden; m.hidden = !auf; $('#b-mehr').setAttribute('aria-expanded', auf ? 'true' : 'false'); setTimeout(versatz, 30); };
  $('#mehr').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; $('#mehr').hidden = true; $('#b-mehr').setAttribute('aria-expanded', 'false'); $('#' + b.dataset.k).click(); };

  /* ================= Leiste ================= */
  $('#b-totale').onclick = () => { if (Z.gehen) setGehen(false); else geheZu('totale'); };
  $('#b-pfeile').onclick = () => { Z.pfeile = !Z.pfeile; $('#b-pfeile').classList.toggle('on', Z.pfeile); $('#b-pfeile').setAttribute('aria-pressed', Z.pfeile);
    if (Z.pfeile && !SP.pfeilTipp) { SP.pfeilTipp = 1; sichern(); flou.say('Kraftpfeile sind ein Modell: In echt sieht man sie nicht. Dunkle Pfeile sind Kräfte, der orange Pfeil ist die Ersatzkraft, blaue Pfeile wirken auf den Partner. Die Länge zeigt, wie groß die Kraft ist.', 'look'); }
    if (Z.pfeile && !['kran', 'waage', 'schlepper', 'rampe', 'l2', 'l3'].includes(Z.ansicht)) flou.say('Kraftpfeile zeigen sich an der Andockrampe, am Kran, an der Waage und am Schlepperfeld.', 'nod'); gezeichnet = false; };
  $('#b-tempo').onclick = () => { Z.tempo = Z.tempo === 1 ? 4 : 1; $('#b-tempo').textContent = Z.tempo === 1 ? 'Zeit 1-fach' : 'Zeitraffer 4-fach'; $('#b-tempo').classList.toggle('on', Z.tempo > 1); };
  $('#b-gehen').onclick = () => setGehen(!Z.gehen);

  /* ================= Gehen ================= */
  const du = { x: 20, z: 34, yaw: 0, pitch: -0.08, bob: 0 };
  const keys = {};
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; keys[e.code] = true;
    if (Z.gehen && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  /* Hindernisse: Kreise [x, z, r] und Kästen [x0, z0, x1, z1] (grob) */
  const KREISE = [[-62, -36, 13.2], [56, -46, 12.2], [ORT.schiff.x, ORT.schiff.z, 8.5], [34, -60, 2.8], [40, -60, 2.8], [37, -66, 2.8], [ORT.portal.x, ORT.portal.z, 0]];
  const KAESTEN = [[-53.5, -28.5, -28.5, -25.5], [-13, -26, -3, -22], [19, -26, 29.5, -22.5], [RAMPE0 - 4, 6, RAMPE0 + 32, 12], [-35.5, -41.5, -24.5, -38.5], [-24, -56.5, -12, -53.5], [31, -54, 41, -50], [-73.5, -18, -70.5, -10], [-35.5, -53.5, -24.5, -46.5], [-7, -44, 1, -38]];
  const frei = (x, z) => { if (x < GRENZE.x0 + 1 || x > GRENZE.x1 - 1 || z < GRENZE.z0 + 1 || z > GRENZE.z1 - 1) return false;
    for (const [cx, cz, r] of KREISE) if (r && Math.hypot(x - cx, z - cz) < r) return false;
    for (const [a, b, c, d] of KAESTEN) if (x > a - 0.4 && x < c + 0.4 && z > b - 0.4 && z < d + 0.4) return false;
    const s = Z.schl, sc = H.schlepper; for (const o of [sc.cont, sc.s1.g, sc.s2.g]) if (Math.abs(x - o.position.x) < 3.6 && Math.abs(z - o.position.z) < 2.2) return false; return true; };
  const BOB = { mond: [0.7, 0.14], mars: [1.3, 0.07], erde: [1.9, 0.04] };   /* Schritte je Sekunde, Hub in m */
  function setGehen(an, still) { if (an === Z.gehen) return; Z.gehen = an; document.body.classList.toggle('gehen', an); $('#b-gehen').classList.toggle('on', an); $('#b-gehen').setAttribute('aria-pressed', an);
    $('#joy').hidden = !(an && TOUCH); $('#gehtip').hidden = !an; $('#unters').hidden = true;
    if (an) { if (offen) uebersicht(); $('#ui').classList.add('zu'); ctl.enabled = false;
      /* Startpunkt: in der Nahansicht vor dem Ort; aus der Totalen fest an der Straße mit Blick auf Frachtschiff und Erde */
      const t = ctl.target, tot = Z.ansicht === 'totale'; let sx = tot ? 2 : cl(t.x, GRENZE.x0 + 4, GRENZE.x1 - 4), sz = tot ? 38 : cl(t.z + 14, GRENZE.z0 + 4, GRENZE.z1 - 4); for (let k = 0; k < 40 && !frei(sx, sz); k++) sz = Math.min(GRENZE.z1 - 2, sz + 1.5);
      du.x = sx; du.z = sz; du.yaw = tot ? 0.03 : Math.atan2(-(t.x - sx), -(t.z - sz)); du.pitch = tot ? 0.02 : -0.05;
      const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), ziel = new THREE.Vector3(du.x, 1.6 + H.hoehe(du.x, du.z), du.z), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(du.pitch, du.yaw, 0, 'YXZ'));
      cam.clearViewOffset(); gehBereit = false; flug = true; const f0 = cam.fov, f1 = fovFuer(); tween(still ? 0.01 : 1.4, e => { const k = ease(e); cam.position.lerpVectors(p0, ziel, k); cam.quaternion.slerpQuaternions(q0, q1, k); cam.fov = lerp(f0, f1, k); cam.updateProjectionMatrix(); }, () => { gehBereit = true; flug = false; });
      $('#gehtip').textContent = TOUCH ? 'Joystick links: gehen · Wischen: umsehen' : 'W A S D oder Pfeiltasten: gehen · Maus ziehen: umsehen';
      if (!SP.gehTipp) { SP.gehTipp = 1; sichern(); flou.say('Du gehst jetzt selbst durch den ' + M.HAFEN[Z.hafen] + '. Achte darauf, wie sich dein Schritt anfühlt. Kommst du an einen Ort, erscheint „Hier untersuchen“.', 'look'); } }
    else { Z.ansicht = 'totale'; grenzen('totale'); const vorn = [Math.sin(du.yaw) * -30, Math.cos(du.yaw) * -30]; if (!still) { ctl.target.set(du.x + vorn[0] * 0.3, 2, du.z + vorn[1] * 0.3); const b = BLICK.totale(); kameraFlug(b[0], b[1], 1.4, fovFuer('totale')); $('#ui').classList.remove('zu'); } versatz(); }
    groesse(); gezeichnet = false; }
  let gehBereit = true; const joy = { x: 0, y: 0, id: null };
  { const j = $('#joy'), kn = j.querySelector('i'); const setz = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } joy.x = x; joy.y = y; kn.style.transform = 'translate(' + x * 36 + 'px,' + y * 36 + 'px)'; };
    j.addEventListener('pointerdown', e => { joy.id = e.pointerId; j.setPointerCapture(e.pointerId); setz(e); }); j.addEventListener('pointermove', e => { if (joy.id === e.pointerId) setz(e); });
    const los = () => { joy.id = null; joy.x = joy.y = 0; kn.style.transform = ''; }; j.addEventListener('pointerup', los); j.addEventListener('pointercancel', los); }
  let nahOrt = null;
  function gehSchritt(dt) { let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA) s -= 1; if (keys.KeyD) s += 1;
    if (keys.ArrowLeft) du.yaw += dt * 1.7; if (keys.ArrowRight) du.yaw -= dt * 1.7; if (joy.id != null) { f -= joy.y; s += joy.x * 0.8; }
    const v = (keys.ShiftLeft || keys.ShiftRight ? 9 : 4.5) * dt; let mx = 0, mz = 0; const n = Math.hypot(f, s);
    if (n > 0.05) { const k = Math.min(1, n) / n; mx = (-Math.sin(du.yaw) * f + Math.cos(du.yaw) * s) * v * k; mz = (-Math.cos(du.yaw) * f - Math.sin(du.yaw) * s) * v * k; }
    if (mx || mz) { if (frei(du.x + mx, du.z + mz)) { du.x += mx; du.z += mz; } else if (frei(du.x + mx, du.z)) du.x += mx; else if (frei(du.x, du.z + mz)) du.z += mz; }
    const geht = !!(mx || mz); const [fq, hub] = BOB[Z.hafen]; if (geht && !RM) du.bob += dt * fq * Math.PI; else du.bob = du.bob % Math.PI > 0.05 && !RM ? du.bob + dt * fq * Math.PI : 0;
    const wipp = RM ? 0 : Math.abs(Math.sin(du.bob)) * hub;
    cam.position.set(du.x, 1.6 + wipp + H.hoehe(du.x, du.z), du.z); cam.rotation.set(du.pitch, du.yaw, 0, 'YXZ');
    /* Nähe zu einem Ort: „Hier untersuchen“; ins Portal hineingehen öffnet die Auswahl */
    let best = null, bd = 11; for (const k of ['foerderband', 'shuttle', 'rampe', 'kran', 'waage', 'schlepper', 'portal']) { const d = Math.hypot(du.x - ORT[k].x, du.z - ORT[k].z); if (d < (k === 'shuttle' || k === 'rampe' ? 16 : bd) && (!best || d < best[1])) best = [k, d]; }
    const k = best?.[0] || null; if (k !== nahOrt) { nahOrt = k; const b = $('#unters'); b.hidden = !k; if (k) b.textContent = k === 'portal' ? 'Portal: Hafen wählen' : 'Hier untersuchen: ' + ORTE[k].name; }
    if (k === 'portal' && best[1] < 3.2 && !SP.imPortal) { SP.imPortal = 1; setGehen(false, true); oeffne('portal'); } else if (k !== 'portal' || best[1] > 5) SP.imPortal = 0; }
  $('#unters').onclick = () => { const k = nahOrt; if (!k) return; setGehen(false, true); oeffne(k); };
  /* Umsehen beim Gehen: Ziehen dreht den Blick */
  let zg = null;
  canvas.addEventListener('pointerdown', e => { if (!Z.gehen) return; zg = { x: e.clientX, y: e.clientY, yaw: du.yaw, pitch: du.pitch }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  canvas.addEventListener('pointermove', e => { if (!zg || !Z.gehen) return; du.yaw = zg.yaw + (e.clientX - zg.x) * 0.005; du.pitch = cl(zg.pitch + (e.clientY - zg.y) * 0.004, -0.9, 0.6); });
  addEventListener('pointerup', () => { zg = null; });

  /* ================= Tippen auf Orte in der Szene ================= */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); const PICK = [];
  const pickBox = (k, x, y, z, w, h, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(x, y, z); b.userData.ort = k; welt.add(b); PICK.push(b); };
  pickBox('foerderband', -41, 1.5, ORT.foerderband.z, 26, 4, 6); pickBox('shuttle', -42, 1.5, 8, 46, 3, 8); pickBox('rampe', 5, 1, 9, 38, 3, 7); pickBox('kran', ORT.kran.x, 5, ORT.kran.z, 11, 11, 4);
  pickBox('waage', ORT.waage.x, 5, ORT.waage.z, 12, 10, 4); pickBox('schlepper', ORT.schlepper.x, 2, ORT.schlepper.z, 30, 4, 8); pickBox('portal', ORT.portal.x, 4, ORT.portal.z, 10, 8, 4);
  let druck = null;
  canvas.addEventListener('pointerdown', e => { druck = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => { if (!druck || Z.gehen) { druck = null; return; } const d = Math.hypot(e.clientX - druck.x, e.clientY - druck.y);
    if (d < 8 && performance.now() - druck.t < 600) { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
      const hit = ray.intersectObjects(PICK, false)[0]; if (hit && hit.object.userData.ort !== Z.ansicht) oeffne(hit.object.userData.ort); } druck = null; });

  /* ================= Einführung mit Flou ================= */
  const INTRO = [
    ['Willkommen im Planetenhafen', 'Hallo, ich bin Flou. Das hier ist ein kleiner Frachthafen am Rand eines Mondkraters. Hier kommt Fracht an und geht weiter. Dort oben siehst du die Erde.', 'totale', 'welcome'],
    ['Sechs Orte', 'Am Förderband, an der Shuttle-Bahn und an der Andockrampe misst du Bewegungen. Am Lastenkran, an der Frachtwaage und auf dem Schlepperfeld untersuchst du Kräfte.', 'totale', 'look'],
    ['Das Portal', 'Am Rand steht ein Portal. Durch das Portal kommst du in denselben Hafen auf der Erde und auf dem Mars. Gleiche Anlagen, anderer Himmel, anderer Ortsfaktor.', 'portal', 'look'],
    ['Dein Ziel', 'Am Ende stellst du Fracht pünktlich zu. Dafür misst und rechnest du vorher. Tipp einen Ort an oder schalte unten auf „Gehen“.', 'totale', 'nod']];
  let ii = 0; let flouIntro = null; try { if (window.Wolke) flouIntro = window.Wolke($('#hin-f'), { char: 'wolke' }); } catch (e) {}
  function introZeigen() { const [t, x, k, gest] = INTRO[ii]; hin.dataset.modus = 'intro'; $('#hin-l').textContent = t; $('#hin-t').textContent = x; $('#hin-n').textContent = (ii + 1) + ' von ' + INTRO.length;
    $('#hin-w').textContent = ii === INTRO.length - 1 ? 'Los geht’s' : 'Weiter'; hin.hidden = false; if (k !== Z.ansicht || ii === 0) geheZu(k, ii ? 2.2 : 0.01); try { flouIntro?.act(gest); } catch (e) {} }
  $('#hin-w').onclick = () => { if (hin.dataset.modus !== 'intro') return; ii++; if (ii >= INTRO.length) introEnde(); else introZeigen(); };
  $('#hin-x').onclick = () => { if (hin.dataset.modus === 'intro') introEnde(); };
  function introEnde(still) { hin.hidden = true; hin.dataset.modus = ''; SP.intro = 1; sichern(); document.body.classList.add('ready'); if (!still) geheZu('totale', 1.2); if (still) return;
    setTimeout(() => (window.FLOU_HOEREN ? window.FLOU_HOEREN.danach : f => f())(() => flou.say('Fang an, wo du magst. Ein Vorschlag: das Förderband links. Dort misst du, wie schnell eine Kiste fährt.', 'nod', { knopf: ['Zum Förderband', () => oeffne('foerderband')] })), 400); }

  /* ================= Kontur wie in den Laboren (Normalen und Tiefe) ================= */
  const rtColor = new THREE.WebGLRenderTarget(1, 1, { samples: handy() ? 0 : 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  const normalMat = new THREE.MeshNormalMaterial();
  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.0 }, uInk: { value: new THREE.Color(0x1b1838) }, uN: { value: cam.near }, uF: { value: cam.far }, uFog: { value: new THREE.Vector2(60, 220) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tColor, tNormal, tDepth; uniform vec2 uRes, uFog; uniform float uW, uN, uF; uniform vec3 uInk; varying vec2 vUv;
      float dep(vec2 uv){ float d = texture2D(tDepth, uv).x; return uN * uF / (uF - d * (uF - uN)); } vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }
      void main(){ vec2 px = 1.0 / uRes; vec2 ox = vec2(uW, 0.0) * px, oy = vec2(0.0, uW) * px; float dc = dep(vUv);
        float lap = abs(dep(vUv-ox) + dep(vUv+ox) - 2.0*dc) + abs(dep(vUv-oy) + dep(vUv+oy) - 2.0*dc); float eD = smoothstep(0.035, 0.09, lap / max(dc, 0.5) * 6.0);
        vec3 nc = nrm(vUv); float nd = (1.0-dot(nc, nrm(vUv+ox))) + (1.0-dot(nc, nrm(vUv-ox))) + (1.0-dot(nc, nrm(vUv+oy))) + (1.0-dot(nc, nrm(vUv-oy)));
        float edge = max(eD, smoothstep(0.5, 0.9, nd)) * (1.0 - smoothstep(uFog.x, uFog.y, dc));
        vec3 col = mix(texture2D(tColor, vUv).rgb, uInk, edge * 0.8); gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` });
  const postScene = new THREE.Scene(), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const pmesh = new THREE.Mesh(tri, post); pmesh.frustumCulled = false; postScene.add(pmesh); const postCam = new THREE.Camera();
  const versteckt = []; let MODL = null;
  function render() {
    renderer.setRenderTarget(rtColor); renderer.render(scene, cam);
    if (!MODL) { MODL = []; scene.traverse(o => { if (o.userData.modell) MODL.push(o); }); }
    versteckt.length = 0; for (const o of MODL) if (o.visible) { versteckt.push(o); o.visible = false; }
    for (const o of PFEILE.values()) if (o.gr.visible) { versteckt.push(o.gr); o.gr.visible = false; }
    const bg = scene.background, fg = scene.fog; scene.overrideMaterial = normalMat; scene.background = null; scene.fog = null; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = null; scene.background = bg; scene.fog = fg; versteckt.forEach(o => o.visible = true);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam); }
  function groesse() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = fovFuer(Z.ansicht); cam.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(); rtColor.setSize(w * pr, h * pr); const nf = handy() && pr >= 1.5 ? 0.5 : 1; rtNormal.setSize(Math.round(w * pr * nf), Math.round(h * pr * nf)); post.uniforms.uRes.value.set(w * pr * nf, h * pr * nf);
    post.uniforms.uW.value = 1; H.sterne.material.uniforms.uPR.value = pr; if (H.marsStaub) H.marsStaub.material.uniforms.uPR.value = pr; if (!Z.gehen) versatz(); gezeichnet = false; }
  addEventListener('resize', groesse);

  /* ================= Ablauf je Bild ================= */
  const _p = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _o = new THREE.Object3D();
  let zeit = 0, drift = 0;
  const mass = el => { const t = el.textContent; if (el._t !== t || !el._w) { el._t = t; el._w = el.offsetWidth; el._h = el.offsetHeight; } return [el._w, el._h]; };
  /* LCD-Tafeln in der Szene (Stoppuhr, Rampe, Kraftmesser, Seile): nur neu zeichnen, wenn sich der Text ändert (höchstens zehnmal je Sekunde) */
  const lcd = (tafel, zeilen, titel) => { const k = zeilen.join('|') + titel; if (tafel.userData.k === k) return; if (tafel.userData.t && performance.now() - tafel.userData.t < 100) return; tafel.userData.k = k; tafel.userData.t = performance.now();
    tafel.userData.tex.redraw((gg, w, h) => { gg.fillStyle = '#7558cc'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#e6eedf'; gg.beginPath(); gg.roundRect(w * 0.05, h * 0.3, w * 0.9, h * 0.62, 10); gg.fill();
      txt(gg, titel, w / 2, h * 0.16, Math.round(h * 0.17), '#ffffff'); txt(gg, zeilen[0], w / 2, h * 0.62, Math.round(h * 0.4), '#203020'); }); };

  function bandSchritt(dt) { const B = Z.band, L = B.lauf, z = ORT.foerderband.z; H.bandTex.offset.x -= bandV() * dt / 1.2 * (RM ? 0 : 1);
    H.bandHebel.rotation.z = lerp(H.bandHebel.rotation.z, (1 - B.stufe) * 0.5, 1 - Math.exp(-dt * 14));
    if (!blockiert('foerderband')) { if (L && !L.fertig) { const x0 = L.x; L.t += dt; L.x += L.v * dt;
        for (const s of M.SCHRANKEN) if (x0 < s && L.x >= s) { const ts = L.t - (L.x - s) / L.v; if (s === 0) { L.t0 = ts; if (L.auto) L.uhr.start = ts; } if (L.t0 != null) L.punkte.push([ts - L.t0, s]); H.schranken[s / 2].userData.blitz = 0.4;
          if (s === 10 && L.auto) L.uhr.stop = ts; }
        if (L.x >= 14.5) { L.fertig = true; B.letzte[L.stufe] = L.punkte.slice(); A.bandFertig?.(L); } }
      H.bandKiste.position.set(BAND0 + (L ? L.x : -2.2), H.bandY + 0.56, z); }
    H.schranken.forEach(s => { const b = s.userData.blitz || 0; s.userData.blitz = Math.max(0, b - dt); s.material.opacity = 0.35 + 0.65 * (b > 0 ? 1 : 0); s.scale.set(b > 0 ? 3 : 1, b > 0 ? 3 : 1, 1); });
    const u = L?.uhr; const tu = u?.start == null ? 0 : (u.stop ?? L.t) - u.start; lcd(H.uhr, [M.fmt(M.uhrAnzeige(tu), 1) + ' s'], u?.start != null && u.stop == null ? 'Stoppuhr läuft' : 'Stoppuhr'); }

  function bahnSchritt(dt) { const L = Z.bahn.lauf; if (blockiert('shuttle')) return; let sa = 0, sb = 0;
    if (L) { L.t += dt; const t = Math.max(0, L.t); sa = L.t < 0 ? -4 + (L.t + 2) * M.VA : Math.min(41, M.sA(t)); sb = L.t < 0 ? 0 : Math.min(41, M.sB(t));
      if (L.t >= 0) { const tk = Math.floor(t * 4) / 4; if (!L.A.length || L.A[L.A.length - 1][0] < tk - 1e-6) if (tk <= M.ankunftA() + 1e-6) { if (M.sA(tk) <= 40) L.A.push([tk, M.sA(tk), M.VA]); if (M.sB(tk) <= 40) L.B.push([tk, M.sB(tk), M.vB(tk)]); } }
      if (L.t >= M.ankunftA() + 0.6 && !L.fertig) { L.fertig = true; A.bahnFertig?.(L); } }
    H.shuttleA.position.x = BAHN0 + sa; H.shuttleB.position.x = BAHN0 + sb; H.marker.visible = SP.v.shuttle > 0; if (SP.v.shuttle > 0) H.marker.position.x = BAHN0 + SP.v.shuttle; }

  function rampeSchritt(dt) { const R = Z.rampe, L = R.lauf, z = ORT.rampe.z; const voll = (L ? L.m : R.m) === M.MASSEN[1]; H.rampeKiste.leer.visible = !voll; H.rampeKiste.voll.visible = voll;
    const fl = H.rampeFlaeche, mu = H.rampeMU[L ? L.u : R.u]; if (fl.material !== mu) fl.material = mu;
    let s = 0, v = 0; if (L) { L.t += dt; if (L.t >= 0) { const r = M.rampe(L.m, L.u, L.h, L.t); s = r.s; v = r.v; const k = Math.floor(L.t); if (k >= L.spur.length && L.spur.length < 80 && !(r.steht && k > L.spur.length)) L.spur.push(s); if (L.t > 2 && !L.gezaehlt) { L.gezaehlt = true; A.rampeGezaehlt?.(L); } if (r.steht && !L.fertig) { L.fertig = true; A.rampeFertig?.(L); } } }
    const k = voll ? H.rampeKiste.voll : H.rampeKiste.leer; k.position.x = RAMPE0 + (voll ? 0.7 : 0.5) + s;
    /* Kolben stößt kurz vor */
    const schub = L && L.t < 0.3 ? Math.sin(cl((L.t + 0.35) / 0.65, 0, 1) * Math.PI) : 0; H.kolben.position.x = RAMPE0 - 1.4 + schub * 0.6; H.kolbenPlatte.position.x = RAMPE0 - 0.6 + schub * 0.6;
    const sp = H.spur; const n = L ? L.spur.length : 0; sp.count = n; for (let i = 0; i < n; i++) { _o.position.set(RAMPE0 + (voll ? 0.7 : 0.5) + L.spur[i], 0.54, z - 1.6); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); sp.setMatrixAt(i, _o.matrix); } sp.instanceMatrix.needsUpdate = true;
    lcd(H.rampeAnz, [M.mit(Math.round(v * 100) / 100, 2, 'm/s')], 'Geschwindigkeit');
    /* Kraftpfeil: Reibung bremst die Kiste (auf dem Luftkissen keine) */
    if (Z.pfeile && (Z.ansicht === 'rampe' || Z.gehen && nahAn('rampe', 20))) { const m = L ? L.m : R.m, u = L ? L.u : R.u, Fr = M.reibung(m, u, L ? L.h : Z.hafen), gleitet = L && v > 0;
      const yk = voll ? 1.2 : 1.0, sc = 1 / 250; massstab('Pfeillänge: 1 m ≙ 250 N');
      pfeil('rReib', [k.position.x - 0.3, yk, z + 0.8], gleitet ? [-Fr * sc, 0, 0] : [0, 0, 0], 'k', 'F_R = ' + M.mit(Fr, 0, 'N'));
      pfeil('rG', [k.position.x - 0.25, yk, z + 0.9], [0, -m * g() * sc, 0], 'k', 'F_G = ' + M.mit(m * g(), 0, 'N'));
      pfeil('rB', [k.position.x + 0.25, yk, z + 0.9], [0, m * g() * sc, 0], 'k', 'Boden trägt: ' + M.mit(m * g(), 0, 'N')); } }

  function kranSchritt(dt) { const K = Z.kran, k = H.kran; if (blockiert('kran')) return;
    const m = K.n * M.STUECK + (K.fracht ? M.FRACHT : 0), F = m * g(); K.bleibend = M.bleibendNeu(F, K.bleibend); if (SP.kran?.bleibend !== K.bleibend && K.bleibend > 0) { SP.kran = SP.kran || {}; SP.kran.bleibend = K.bleibend; sichern(); }
    const ziel = M.federS(F, K.bleibend); K.F = F; K.ziel = ziel;
    /* gedämpfte Schwingung zur neuen Länge (Feder) */
    if (RM) { K.s = ziel; K.v = 0; } else { let n = Math.ceil(dt / 0.008), h = dt / n; while (n--) { K.v += (-40 * (K.s - ziel) - 3.2 * K.v) * h; K.s += K.v * h; } }
    const top = k.top, seilL = 1.6, federL0 = 1.3, federL = federL0 + K.s, yH = top - seilL - federL;
    k.seil.position.set(k.x, top - seilL / 2, k.z); k.seil.scale.y = seilL; k.feder.position.set(k.x, top - seilL, k.z); k.feder.scale.set(1, federL, 1); k.haken.position.set(k.x, yH, k.z);
    k.stuecke.forEach((s, i) => { s.visible = i < K.n; s.position.set(k.x, yH - 0.75 - i * 0.3, k.z); }); k.lager.forEach((s, i) => s.visible = i < M.STUECK_MAX - K.n);
    k.fracht.visible = K.fracht; k.fracht.position.set(k.x, yH - 1.1, k.z); k.schwer.visible = false; k.lampe.forEach(l => l.visible = false); k.feder.visible = true;
    /* Messlatte: Null auf Höhe des Zeigers ohne Last (ohne bleibende Verlängerung) */
    const y0 = top - seilL - federL0; H.latte.position.set(k.latteX + 0.5, y0 - 7.4 / 2 + 7.4 * 2 / 74, k.z + 0.05); A.kranSAnzeige = M.cmAnzeige(ziel);
    if (Z.pfeile && (Z.ansicht === 'kran' || Z.gehen && nahAn('kran', 14))) { const sc = 1 / 200; massstab('Pfeillänge: 1 m ≙ 200 N'); const yl = yH - 0.75 - Math.max(0, K.n - 1) * 0.15 - (K.fracht ? 0.35 : 0);
      if (m > 0) { pfeil('kG', [k.x - 0.9, yl, k.z + 0.6], [0, -F * sc, 0], 'k', 'F_G = ' + M.mit(F, 0, 'N')); pfeil('kF', [k.x - 0.9, yl, k.z + 0.6], [0, F * sc, 0], 'k', 'F_Feder = ' + M.mit(F, 0, 'N')); } } }

  function waageSchritt(dt) { const W = Z.waage, w = H.waage; const mK = W.ausr ? M.AUSRUESTUNG : M.KISTE; const links = W.ort === 'balken' ? mK : 0, rechts = W.gegen.reduce((s, x) => s + x, 0);
    const ziel = M.balken(links, rechts) * 0.22; W.zielNeig = ziel; W.neig = RM ? ziel : lerp(W.neig, ziel, 1 - Math.exp(-dt * 2.2)); w.balken.rotation.z = W.neig;
    const ende = s => [w.xb + Math.cos(W.neig) * 3.0 * s, 4.7 + Math.sin(W.neig) * 3.0 * s];
    const [lx, ly] = ende(-1), [rx, ry] = ende(1); w.sL.position.set(lx, ly - 2.45, w.z); w.sR.position.set(rx, ry - 2.45, w.z);
    let y = ry - 2.35; const sz = { 20: 0.62, 10: 0.5, 5: 0.4, 1: 0.24 }; w.klotz.forEach((k, i) => { const kg = W.gegen[i]; k.visible = kg != null; if (!k.visible) return; const s = sz[kg]; k.scale.set(s * 1.4, s, s * 1.4); k.position.set(rx, y + s / 2, w.z); y += s; });
    const F = W.ort === 'feder' ? mK * g() : 0; W.F = F; const yHaken = w.oben - 0.6 - F / 800 * 0.9; w.zeiger.position.y = 4.6 + 3.3 - 40 / 880 * 6.6 - F / 880 * 6.6; w.hakenF.position.set(w.xf, (w.oben + yHaken) / 2 + 0.2, w.z + 0.35); w.hakenF.scale.y = Math.max(0.2, w.oben - yHaken + 0.4);
    const o = W.ausr ? w.ausr : w.kiste; w.kiste.visible = !W.ausr; w.ausr.visible = W.ausr;
    if (W.ort === 'balken') o.position.set(lx, ly - 2.35 + (W.ausr ? 0.75 : 0.65), w.z); else o.position.set(w.xf, yHaken - (W.ausr ? 1.4 : 0.9), w.z + 0.35);
    lcd(w.anz, [W.ort === 'feder' ? M.mit(M.newtonAnzeige(F), 0, 'N') : '0' + M.SP + 'N'], 'Kraftmesser');
    if (Z.pfeile && (Z.ansicht === 'waage' || Z.gehen && nahAn('waage', 14))) { const sc = 1 / 250; massstab('Pfeillänge: 1 m ≙ 250 N'); const Fg = mK * g();
      pfeil('wG', [o.position.x + 0.85, o.position.y, w.z + 0.9], [0, -Fg * sc, 0], 'k', 'F_G = ' + M.mit(Fg, 0, 'N'));
      pfeil('wT', [o.position.x + 1.35, o.position.y, w.z + 0.9], [0, Fg * sc, 0], 'k', (W.ort === 'feder' ? 'Feder zieht: ' : 'Schale trägt: ') + M.mit(Fg, 0, 'N')); } }

  function schlepperSchritt(dt) { const S = Z.schl, h = H.schlepper; if (blockiert('schlepper')) return; const c = h.cont;
    let staub1 = 0, staub2 = 0;
    if (S.phase === 'A') { const R = M.ersatz(S.F1, S.F2, S.w), mC = 20; if (S.klammer) { S.vx = S.vz = 0; } else { S.losT += dt; S.vx += R.x / mC * dt; S.vz += R.z / mC * dt; } S.x += S.vx * dt; S.z += S.vz * dt;
      h.klammer.visible = S.klammer;
      if (Math.hypot(S.x, S.z) > 5) { const k = 5 / Math.hypot(S.x, S.z); S.x *= k; S.z *= k; S.vx = S.vz = 0; S.amRand = true; } else S.amRand = false;
      c.visible = true; c.position.set(h.x + S.x, 0, h.z + S.z); const r = S.w * Math.PI / 180;
      const a1 = [c.position.x - 3.2, c.position.z], a2 = [c.position.x + 3.2 * Math.cos(r), c.position.z + 3.2 * Math.sin(r)];
      h.s1.g.position.set(a1[0] - 9, 0, a1[1]); h.s1.g.rotation.y = 0; h.s2.g.position.set(a2[0] + 9 * Math.cos(r), 0, a2[1] + 9 * Math.sin(r)); h.s2.g.rotation.y = Math.PI - r;
      seil(h.seil1, [a1[0], 1.4, a1[1]], [a1[0] - 6.8, 1.1, a1[1]]); seil(h.seil2, [a2[0], 1.4, a2[1]], [a2[0] + 6.8 * Math.cos(r), 1.1, a2[1] + 6.8 * Math.sin(r)]);
      h.s1.duese.visible = false; h.km1.position.set(a1[0] - 1.2, 1.4, a1[1]); h.km2.position.set(a2[0] + 1.2 * Math.cos(r), 1.4, a2[1] + 1.2 * Math.sin(r));
      lcd(h.km1.userData.tafel, [M.mit(S.F1, 1, 'kN')], 'Seil 1'); lcd(h.km2.userData.tafel, [M.mit(S.F2, 1, 'kN')], 'Seil 2');
      [h.s1, h.s2].forEach(s => s.raeder.forEach(rr => rr.rotation.y = 0));
      if (Z.pfeile && (Z.ansicht === 'schlepper' || Z.gehen && nahAn('schlepper', 22))) { const sc = 1, y = 4.2, cp = c.position; massstab('Pfeillänge: 1 m ≙ 1 kN');
        pfeil('s1', [cp.x, y, cp.z], [-S.F1 * sc, 0, 0], 'k', 'F_1 = ' + M.mit(S.F1, 1, 'kN')); pfeil('s2', [cp.x, y, cp.z], [S.F2 * Math.cos(r) * sc, 0, S.F2 * Math.sin(r) * sc], 'k', 'F_2 = ' + M.mit(S.F2, 1, 'kN'));
        pfeil('sE', [cp.x, y + 0.3, cp.z], [R.x * sc, 0, R.z * sc], 'e', R.F < 0.05 ? '' : A.ersatzVerdeckt?.() ? 'F_ers = ?' : 'F_ers = ' + M.mit(R.F, 1, 'kN'));
        if (S.parallel && S.w > 0) { pfeil('sP1', [cp.x - S.F1 * sc, y, cp.z], [S.F2 * Math.cos(r) * sc, 0, S.F2 * Math.sin(r) * sc], 'k', ''); pfeil('sP2', [cp.x + S.F2 * Math.cos(r) * sc, y, cp.z + S.F2 * Math.sin(r) * sc], [-S.F1 * sc, 0, 0], 'k', ''); } } }
    else { c.visible = false; h.klammer.visible = false; const Zg = S.zug, r = Zg?.r || M.tauziehen(Z.hafen, S.m1, S.m2, S.duese);
      if (Zg) { Zg.t += dt; const t = Math.min(Zg.t, 6); S.dx = -0.5 * r.a * t * t; if (Zg.t > 6.5 && !Zg.fertig) { Zg.fertig = true; A.zugFertig?.(Zg); } }
      const xm = h.x + S.dx; h.s1.g.position.set(xm - 7, 0, h.z); h.s1.g.rotation.y = 0; h.s2.g.position.set(xm + 7, 0, h.z); h.s2.g.rotation.y = Math.PI;
      seil(h.seil1, [xm - 4.8, 1.1, h.z], [xm + 4.8, 1.1, h.z]); h.seil2.visible = false; h.s1.duese.visible = S.duese;
      h.km1.position.set(xm - 3.6, 1.4, h.z); h.km2.position.set(xm + 3.6, 1.4, h.z); const T = Zg ? r.T : 0;
      lcd(h.km1.userData.tafel, [M.mit(T, 1, 'kN')], 'Seilende 1'); lcd(h.km2.userData.tafel, [M.mit(T, 1, 'kN')], 'Seilende 2');
      const dreh = (s, durch, an) => s.raeder.forEach(rr => rr.rotation.y += an ? dt * (durch ? 14 : 3) : 0);
      dreh(h.s1, r.durch1, Zg && !S.duese && Zg.t < 6); dreh(h.s2, r.durch2, Zg && Zg.t < 6); if (Zg && Zg.t < 6) { staub1 = r.durch1 && !S.duese ? 1 : 0; staub2 = r.durch2 ? 1 : 0; }
      if (Z.pfeile && (Z.ansicht === 'schlepper' || Z.gehen && nahAn('schlepper', 22)) && Zg) { const sc = 0.12, y = 3.2; massstab('Pfeillänge: 1 m ≙ 8,3 kN');
        pfeil('b1', [xm - 5.2, y, h.z], [T * sc, 0, 0], 'k', 'Seil zieht 1: ' + M.mit(T, 1, 'kN')); pfeil('b2', [xm + 5.2, y, h.z], [-T * sc, 0, 0], 'p', 'Seil zieht 2: ' + M.mit(T, 1, 'kN'));
        if (S.duese) { pfeil('bD', [xm - 9.5, 1.6, h.z + 1.6], [-r.p1 * sc, 0, 0], 'k', 'Gas drückt Schlepper 1: ' + M.mit(r.p1, 0, 'kN')); pfeil('bG', [xm - 9.8, 1.0, h.z - 1.6], [r.p1 * sc, 0, 0], 'p', 'Schlepper drückt Gas: ' + M.mit(r.p1, 0, 'kN')); }
        else pfeil('bB1', [xm - 7, 0.4, h.z + 1.8], [-r.p1 * sc, 0, 0], 'k', 'Boden schiebt 1: ' + M.mit(r.p1, 1, 'kN'));
        pfeil('bB2', [xm + 7, 0.4, h.z + 1.8], [r.p2 * sc, 0, 0], 'k', 'Boden schiebt 2: ' + M.mit(r.p2, 1, 'kN')); } }
    /* Staub der durchdrehenden Räder (Gas aus der Düse als hellere Wolke) */
    const st = h.staub; let n = 0; const P = (S._staub = S._staub || Array.from({ length: 60 }, () => ({ t: Math.random(), a: Math.random() * 6.28, r: Math.random() })));
    P.forEach((p, i) => { p.t = (p.t + dt * 0.9) % 1; const quelle = i < 30 ? (S.duese && S.phase === 'B' && S.zug && S.zug.t < 6 ? 'd' : staub1 ? 1 : 0) : staub2 ? 2 : 0; if (!quelle) return;
      const sch = quelle === 2 ? h.s2.g : h.s1.g, dir = quelle === 2 ? 1 : -1; const x = quelle === 'd' ? sch.position.x + 3 + p.t * 6 : sch.position.x - dir * (1.2 + p.t * 2.5), y = quelle === 'd' ? 1.6 + Math.sin(p.a) * p.t * 0.8 : 0.3 + p.t * (Z.hafen === 'mond' ? 2.2 : 1.1) * (0.5 + p.r);
      _o.position.set(x, y, sch.position.z + Math.cos(p.a) * (quelle === 'd' ? p.t * 0.8 : 1.3)); _o.scale.setScalar(0.12 + p.t * 0.35); _o.rotation.set(p.a, p.a, 0); _o.updateMatrix(); st.setMatrixAt(n++, _o.matrix); });
    st.count = n; st.instanceMatrix.needsUpdate = true; }
  const _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3();
  function seil(me, a, b) { me.visible = true; _s1.set(...a); _s2.set(...b); me.position.copy(_s1).add(_s2).multiplyScalar(0.5); me.scale.set(1, _s1.distanceTo(_s2), 1); me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _s2.sub(_s1).normalize()); }
  A.seil = seil; A.pfeil = pfeil; A.massstab = massstab; A.lcd = lcd;
  /* Anzeigen in der Szene (LCD-Tafeln): in der Nahansicht ihres Orts mindestens LCD_PX hoch auf dem Bildschirm (Wert dann ≥ 10 px),
     dafür wachsen sie als Ganzes, zeigen zur Kamera und liegen über allem. In der Totalen bleiben sie Teil der Geräte. */
  const LCD_PX = 30, _w = new THREE.Vector3(), _pq = new THREE.Quaternion();
  const LCDS = [[H.uhr, 'foerderband'], [H.rampeAnz, 'rampe'], [H.waage.anz, 'waage'], [H.schlepper.km1.userData.tafel, 'schlepper'], [H.schlepper.km2.userData.tafel, 'schlepper']];
  const lcdPx = t => { t.getWorldPosition(_w); const d = Math.max(0.5, _w.distanceTo(cam.position)); return t.geometry.parameters.height * t.scale.y / (2 * d * Math.tan(cam.fov * Math.PI / 360)) * innerHeight; };
  function lcdGroesse() { for (const [t, ort] of LCDS) { const b = t.userData.basis || (t.userData.basis = { s: t.scale.clone(), q: t.quaternion.clone() });
      const aktiv = t.parent.visible !== false && (Z.gehen ? nahAn(ort, 22) : Z.ansicht === ort || ort === 'foerderband' && Z.ansicht === 'l1');
      t.scale.copy(b.s); let k = 1; if (aktiv) { k = Math.max(1, LCD_PX / lcdPx(t)); }
      if (k > 1.01) { t.scale.multiplyScalar(k); t.parent.getWorldQuaternion(_pq).invert(); t.quaternion.copy(_pq.multiply(cam.quaternion)); t.material.depthTest = false; t.renderOrder = 22; }
      else { t.quaternion.copy(b.q); t.material.depthTest = true; t.renderOrder = 0; } } }
  A.lcdPx = () => LCDS.filter(([t, ort]) => Z.ansicht === ort && t.visible && t.parent.visible !== false).map(([t]) => Math.round(lcdPx(t)));

  function schritt(dt0) { const dt = dt0 * Z.tempo; zeit += dt0;
    if (!RM) H.portal.tor.material.uniforms.uT.value = zeit; if (H.marsStaub) H.marsStaub.material.uniforms.uT.value = zeit;
    const bl = Math.sin(zeit * 2.4) > 0.6; H.blinker.visible = bl; H.blinkerG.visible = bl; if (H.leuchtturm) H.leuchtturm.material.opacity = 0.5 + 0.5 * Math.max(0, Math.sin(zeit * 1.3));
    pfeilBild++; massstab('');
    bandSchritt(dt); bahnSchritt(dt); rampeSchritt(dt); kranSchritt(dt); waageSchritt(dt); schlepperSchritt(dt);
    blatt?.(dt, dt0); A.lief?.(dt);
    pfeileAufraeumen(); lcdGroesse(); }

  /* Schilder, Griffe, Pfeiltexte projizieren; ausblenden unter Bedienfeldern, Überlappung vermeiden */
  function schilder() { const r = canvas.getBoundingClientRect(), uiR = $('#ui').classList.contains('zu') ? null : $('#ui').getBoundingClientRect(), barR = $('#bar').getBoundingClientRect(), hR = $('#hafen').getBoundingClientRect(), tabR = $('#ui-tab').getBoundingClientRect();
    const belegt = []; const frei = (x, y, w, hh) => !belegt.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + hh > b[1]);
    const imWeg = (x, y, w, hh) => [uiR, barR, hR, tabR].some(q => q && q.width > 0 && x < q.right && x + w > q.left && y < q.bottom && y + hh > q.top);
    /* Kraftpfeil-Texte zuerst (gehören zum Bild) */
    for (const o of PFEILE.values()) { if (!o.gr.visible || !o.text) { o.l.style.display = 'none'; continue; } _p.set(...o.mitte).project(cam); if (_p.z > 1) { o.l.style.display = 'none'; continue; }
      if (o.l._t !== o.text) { o.l.innerHTML = o.text.replace(/_(\w+)/g, '<sub>$1</sub>'); } o.l.style.display = ''; const [w, hh] = mass(o.l); let lx = (_p.x + 1) / 2 * r.width + 8, ly = (1 - _p.y) / 2 * r.height - hh / 2;
      const pos = [[0, 0], [0, -hh - 4], [0, hh + 4], [-w - 16, 0]].find(([dx, dy]) => frei(lx + dx, ly + dy, w, hh) && !imWeg(lx + dx, ly + dy, w, hh));
      if (!pos) { o.l.style.display = 'none'; continue; } lx += pos[0]; ly += pos[1]; o.l.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly.toFixed(0) + 'px)'; belegt.push([lx, ly, w, hh]); }
    const sortiert = SCHILDER.slice().sort((a, b) => b.prio - a.prio);
    for (const o of sortiert) { let vis = o.wenn(); if (vis) { _p.set(...o.anker()).project(cam); vis = _p.z < 1 && Math.abs(_p.x) < 1.05 && Math.abs(_p.y) < 1.05; }
      if (!vis) { o.el.style.display = 'none'; continue; } o.el.style.display = '';
      const [w, hh] = mass(o.el), gr = o.el.classList.contains('gr'); const lx = (_p.x + 1) / 2 * r.width - w / 2, ly = (1 - _p.y) / 2 * r.height - (gr ? hh / 2 : hh + 8);
      const hoch = gr ? hh + 22 : hh; let ly2 = ly;
      /* Ortsschilder weichen einander nach oben aus (eine Stufe, zwei Stufen), statt zu verschwinden */
      if (o.prio === 3 && !frei(lx, ly, w, hoch)) { const alt = [-(hoch + 6), -2 * (hoch + 6), hoch + 6].map(d => ly + d).find(y => frei(lx, y, w, hoch) && !imWeg(lx, y, w, hoch) && y > 2); if (alt != null) ly2 = alt; }
      if (imWeg(lx, ly2, w, hoch) || lx < 2 || lx + w > r.width - 2 || ly2 < 2 || !frei(lx, ly2, w, hoch)) { o.el.style.display = 'none'; continue; }
      o.el.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly2.toFixed(0) + 'px)'; belegt.push([lx - 4, ly2 - 4, w + 8, hoch + 8]); } }

  /* Kamera: Tweens, sehr langsame Fahrt in der Totalen, Grenzen, nie durch Geometrie */
  const XA = new THREE.Vector3(0, 1, 0);
  function kamera(dt) { for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt; const e = Math.min(1, t.t / t.dur); t.fn(e); if (e >= 1) { tweens.splice(i, 1); t.done?.(); } }
    if (Z.gehen) { if (gehBereit && !tweens.length) gehSchritt(dt); }
    else { const ruhe = performance.now() - letzteEingabe;
      if (!flug && Z.ansicht === 'totale' && !RM && ruhe > 4000 && ruhe < 90000) { drift += dt; const w = Math.sin(drift * 0.04) * 0.0007; const o = cam.position.clone().sub(ctl.target); o.applyAxisAngle(XA, w); cam.position.copy(ctl.target).add(o); }
      if (!flug) { ctl.target.x = cl(ctl.target.x, -80, 82); ctl.target.y = cl(ctl.target.y, 0, Z.ansicht === 'totale' && handy() ? 120 : 14); ctl.target.z = cl(ctl.target.z, -70, 40); }
      if (ctl.enabled) ctl.update();
      if (!flug) { cam.position.x = cl(cam.position.x, -260, 260); cam.position.z = cl(cam.position.z, -110, 330); const yb = H.hoehe(cam.position.x, cam.position.z) + 1.4; if (cam.position.y < yb) cam.position.y = yb; } }
    /* Schatten folgen dem Blick; Arbeitslicht in der Nahansicht */
    const fokus = Z.gehen ? _p.set(du.x, 0, du.z) : ctl.target; const sd = H.licht.sonne.userData.dir || XA; const ext = Z.gehen ? 60 : Z.ansicht === 'totale' ? 110 : 45;
    H.licht.sonne.target.position.copy(fokus); H.licht.sonne.position.copy(fokus).addScaledVector(sd, 300);
    const sc = H.licht.sonne.shadow.camera; if (sc.right !== ext) { Object.assign(sc, { left: -ext, right: ext, top: ext * 0.75, bottom: -ext * 0.75 }); sc.updateProjectionMatrix(); }
    const nah = !Z.gehen && Z.ansicht !== 'totale' && Z.ansicht !== 'portal'; const ziel = nah ? (Z.hafen === 'mond' ? 1.25 : 0.55) : Z.gehen && Z.hafen === 'mond' ? 0.35 : 0; const al = H.licht.arbeit;
    al.intensity = lerp(al.intensity, ziel, 1 - Math.exp(-dt * 3)); al.position.copy(cam.position).add(_p.set(0, 6, 0)); al.target.position.copy(Z.gehen ? cam.position.clone().add(new THREE.Vector3(-Math.sin(du.yaw) * 10, -1, -Math.cos(du.yaw) * 10)) : ctl.target);
    const d = Z.gehen ? 30 : cam.position.distanceTo(Z.gehen ? cam.position : ctl.target); post.uniforms.uFog.value.set(d * 1.1 + 20, d * 3 + 80); }
  let letzteEingabe = 0; ['pointerdown', 'pointermove', 'wheel', 'keydown'].forEach(ev => addEventListener(ev, () => { letzteEingabe = performance.now(); gezeichnet = false; }, { passive: true }));
  const clock = new THREE.Clock(); let gezeichnet = false;
  const laeuft = () => !!(Z.band.lauf && !Z.band.lauf.fertig || Z.bahn.lauf && !Z.bahn.lauf.fertig || Z.rampe.lauf && !Z.rampe.lauf.fertig || Z.schl.zug && !Z.schl.zug.fertig || Z.lief || Math.abs(Z.kran.v) > 0.001
    || Z.schl.phase === 'A' && !Z.schl.klammer && (M.ersatz(Z.schl.F1, Z.schl.F2, Z.schl.w).F > 0 && !Z.schl.amRand || Z.schl.losT < 1.2) || Math.abs(Z.waage.neig - (Z.waage.zielNeig ?? 0)) > 0.0005);
  /* Handy: während eines Ablaufs das Blatt auf Messwerte und ein Diagramm einklappen, danach wieder öffnen */
  const ablauf = () => !!(Z.band.lauf && !Z.band.lauf.fertig || Z.bahn.lauf && !Z.bahn.lauf.fertig || Z.rampe.lauf && !Z.rampe.lauf.fertig || Z.schl.zug && !Z.schl.zug.fertig || Z.lief);
  let kompaktBis = 0;
  function kompakt() { const an = handy() && !Z.gehen && !!offen && ablauf(); if (an) kompaktBis = performance.now() + 1500;
    const soll = an || performance.now() < kompaktBis; if (soll !== document.body.classList.contains('kompakt')) { document.body.classList.toggle('kompakt', soll); versatz(); gezeichnet = false; } }
  function frame() { requestAnimationFrame(frame); kompakt(); const dt = Math.min(clock.getDelta(), 0.05); const ruhe = performance.now() - letzteEingabe;
    const still = ruhe > 2000 && !flug && !tweens.length && !laeuft() && !(Z.gehen && (Object.values(keys).some(Boolean) || joy.id != null)) && !(Z.ansicht === 'totale' && ruhe < 90000 && !RM);
    if (still && gezeichnet) return;   /* Stillstand: nicht neu zeichnen */
    kamera(dt); schritt(dt); render(); schilder(); gezeichnet = true; }

  /* ================= Start ================= */
  setzeHafen(scene, H, Z.hafen); hafenAnzeige(); groesse();
  if (SP.intro) document.body.classList.add('ready');
  uebersichtAuffrischen(); fotoAlbum(); geheZu('totale', 0.01); if (!SP.intro) introZeigen();
  window.__hafen = { scene, H, Z, SP, M, oeffne, uebersicht, geheZu, setGehen, wechsle, hafenSetzen, erledigt, AKT, A, cam, ctl, renderer, keys, du, fk, BLATT, frei, kameraFlug, bedien, get ruhig() { return !flug && !tweens.length; } };
  requestAnimationFrame(frame);
}
