/* Nachtzug-Bahnhof in den Bergen (Klasse 9/10, elektromagnetische Induktion): offene Umgebung.
   Ein kleiner Bahnhof im Schnee, der Nachtzug fährt ein. Vier Orte: Gleisspule, Bremsgleis, Lok von innen, Umspannwerk.
   Szene: szene.js. Versuchsaufbauten und die beiden Bühnen (Bergstrecke, Fernleitung): geraete.js. Rechnung: modell.js (Zahlen aus zahlen.js).
   Seitenblätter und Aufträge: blaetter.js. Fotos: fotos.js.
   Hier: Renderer, Kamera (Totale, Nahansichten), Einfahrt des Zugs, Überblenden zwischen den Szenen, Griffe, Abläufe je Ort, Fortschritt.
   Orientierung (Start, Zeile oben, Ortsleiste, Dreischritt, Flou unten rechts, Messgerät, Schublade am Handy): ../stadt/orientierung.js. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { baueWelt, weltSchritt, boden, SPULE, BREMSE, WERK, S_PORTAL, ZUG_S, PORTAL } from './szene.js';
import { baueSpule, baueBremse, baueBerg, baueTrafo, baueTal, anlauf, MA } from './geraete.js';
import { F, sammler } from './bau.js';
import { FOTOS, fotosVon, fotoKarte } from './fotos.js';
import { polaroids } from '../stadt/polaroid.js';
import * as M from './modell.js';
import { macheBlaetter, AUFTR, VERM, ORTE as ORTLISTE, stufe, getan, tipp, SCHWELLE, N_WARM } from './blaetter.js';
import { orientierung } from '../stadt/orientierung.js';

const $ = s => document.querySelector(s);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = e => { e = cl(e, 0, 1); return e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sek1-bahnhof';
const SP = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(SP)); } catch (e) {} };
const handy = () => innerWidth <= 700;
const ORT_NAMEN = Object.fromEntries(ORTLISTE.map(o => [o.id, o.name]));
const DEF = { N: 100, vz: 20, pol: 1, n: 2, platte: 'cu', v0: 3, geneigt: false, I: 200, richtung: 1, pole: 1, komm: true, Ib: 200, N2: 200, U: 15000 };
const ZEITLUPE = 10;   /* Prüffahrten an der Gleisspule: eine feste Zeitlupe, damit man das Tempo sieht */
const GEN_LANGSAM = 8, FAHR_RAFF = 3, FAHRT_S = 10;   /* Generatorbild 8-mal langsamer, Fahrzeit 3-mal schneller, Bilanzfahrt 10 s */

export default function start() {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !handy(), preserveDrawingBuffer: !!window.__probe, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, handy() ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const schatten = () => { renderer.shadowMap.needsUpdate = true; };
  const scene = new THREE.Scene(); scene.background = new THREE.Color(F.nacht || 0x0b1a3f);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.3, 9000);
  const H = baueWelt(scene), GS = baueSpule(scene), GB = baueBremse(scene), GT = baueTrafo(scene);
  /* Drei Szenen (Bahnhof, Bergstrecke, Fernleitung), immer nur eine wird gezeichnet */
  const BERG = baueBerg(), TAL = baueTal(handy()); const SZENE = { welt: scene, berg: BERG.scene, tal: TAL.scene }; let bild = 'welt';

  /* ================= Zustand ================= */
  SP.v = SP.v || {}; SP.erl = SP.erl || {}; SP.besucht = SP.besucht || {}; SP.a = SP.a || {}; SP.rb = SP.rb || {}; SP.z = SP.z || {};
  const zs = (k) => SP.z[k] ?? DEF[k];
  const Z = { ansicht: 'totale',
    spule: { x: -0.9, ziel: -0.9, v: zs('vz'), N: zs('N'), pol: zs('pol'), feld: false, U: 0, uhr: [], zeit: 0, lauf: null, signal: 'frei', zieh: false, zp: null, still: 0, stand: false, rotT: 0 },
    bremse: { n: zs('n'), platte: M.PLATTEN[zs('platte')] ? zs('platte') : 'cu', v0: zs('v0'), geneigt: zs('geneigt'), stroeme: false, nah: false, lauf: null },
    lok: { I: zs('I'), an: false, richtung: zs('richtung'), pole: zs('pole'), komm: zs('komm'), m: M.motorStart(), dreh: 0, ruht: 0, Ib: zs('Ib'), zu: false, tal: null, halte: 0, offenT: 0, fahrt: null },
    werk: { art: 'wechsel', an: false, N2: zs('N2'), U: zs('U'), wt: 0, u1: 0, phi: 0, dphi: 0, uhr: [], zeit: 0, steht: 0, anT: 0 } };
  const zSichern = () => { const { spule: s, bremse: b, lok: l, werk: w } = Z; SP.z = { N: s.N, vz: s.v, pol: s.pol, n: b.n, platte: b.platte, v0: b.v0, geneigt: b.geneigt, I: l.I, richtung: l.richtung, pole: l.pole, komm: l.komm, Ib: l.Ib, N2: w.N2, U: w.U }; sichern(); zustandAnzeige(); };

  /* ================= Flou: gemeinsames Modul (fester Platz unten rechts). Spricht nur beim Ankommen (Vermutung), nach dem Tun (Rückblick)
     und am Abschnittsende (Würdigung); sonst Hilfe über „Flou fragen“. Sachliche Hinweise stehen als Satz im Blatt (A.notiz). */
  let OR = null;
  const flou = { ankommen: (t, o) => OR?.flou.ankommen(t, o), rueckblick: (t, o, g) => OR?.flou.rueckblick(t, o, g), wuerdigung: t => OR?.flou.wuerdigung(t), ort: k => OR?.flou.ort(k) };

  /* ================= Fortschritt ================= */
  const WUERDIG = { spule: 'Abschnitt Gleisspule geschafft. Du hast gemessen, wann eine Spannung entsteht, und dein Signal bemerkt jeden Zug. Genau so arbeiten Ingenieurinnen und Ingenieure.',
    bremse: 'Abschnitt Bremsgleis geschafft. Du hast unsichtbare Ringströme aufgespürt und die Energie bis in die Platte verfolgt. Das war echte Denkarbeit.',
    lok: 'Abschnitt Lok von innen geschafft. Du hast gezeigt, dass eine Maschine Motor und Generator sein kann, und eine Energiebilanz aufgestellt.',
    werk: 'Abschnitt Umspannwerk geschafft. Du hast mit Messwerten argumentiert und andere Sichtweisen ernst genommen. So entstehen gute Entscheidungen.' };
  const FOKUS = {};
  /* Nur Auftrag 12 (Bewertung) öffnet erst nach sechs erledigten Aufträgen */
  const nErl = () => AUFTR.filter(a => a.id !== 'leitung' && SP.erl[a.id]).length;
  const offen12 = () => !!SP.alle || !!SP.erl.leitung || nErl() >= SCHWELLE;
  const frei = a => a.id !== 'leitung' || offen12();
  const offeneIn = o => AUFTR.filter(a => a.ort === o && !SP.erl[a.id] && frei(a));
  function erledigt(id) { if (SP.erl[id]) return; const vorher = offen12(); SP.erl[id] = 1; sichern(); const a = AUFTR.find(x => x.id === id);
    if (AUFTR.filter(x => x.ort === a.ort).every(x => SP.erl[x.id])) flou.wuerdigung(WUERDIG[a.ort]);
    if (!FOKUS[a.ort] || FOKUS[a.ort] === id) FOKUS[a.ort] = id;   /* der fertige Auftrag bleibt offen, bis man weitergeht */
    if (!vorher && offen12()) A.notiz?.('Auftrag 12 im Umspannwerk ist jetzt offen: Eine neue Leitung durchs Tal?');
    uebersichtAuffrischen(); einbinden(true); pillen(); }

  /* ================= Kamera ================= */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.rotateSpeed = 0.5; ctl.zoomSpeed = 0.8;
  ctl.enablePan = true; ctl.screenSpacePanning = true; ctl.panSpeed = 0.8;
  const kasten = (x0, x1, y0, y1, z0, z1) => { const r = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) r.push([x, y, z]); return r; };
  /* Rahmen je Nahansicht: Punkte, die ganz im freien Bildteil liegen; Blickrichtung [Azimut, Höhenwinkel] in Grad (Azimut 0: Kamera im Süden, 90: im Osten) */
  const sp = b => kasten(SPULE.x - b, SPULE.x + b, 0, handy() ? 2.4 : 2.75, SPULE.z, SPULE.z + 1.9), bx = (a, b, y0, y1) => kasten(BREMSE.x + a, BREMSE.x + b, y0, y1, BREMSE.z, BREMSE.z + 1.4);
  const RAHMEN = {
    spule: { p: () => sp(handy() ? 1.3 : 1.85), d: [4, 7], dH: [4, 7] },
    bremse: { p: () => handy() ? bx(-14.5, 11.5, 0, 2.6) : bx(-15.5, 11.8, 0, 2.6), d: [36, 13], dH: [64, 19] },
    bremseNah: { p: () => handy() ? bx(-0.9, 2.7, 0, 2) : bx(-1.4, 2.7, 0, 2), d: [32, 19], dH: [32, 19] },
    lok: { p: () => [...kasten(MA.x - 1.75, MA.x + 1.75, MA.y - 1.2, MA.y + 1.5, -0.3, 0.6), ...kasten(MA.x - 0.7, MA.x + 0.7, MA.y - 1.42, MA.y - 0.82, 0.84, 1.28)], d: [26, 30], dH: [24, 30] },
    lokGanz: { p: () => kasten(-4.7, 4.7, -0.4, 6.2, -1, 0.6), d: [13, 7], dH: [10, 6] },
    werk: { p: () => kasten(WERK.x - 3.5, WERK.x + 3.5, 0, 4.7, WERK.z + 7.4, WERK.z + 8.4), d: [3, 4], dH: [3, 4] },
    fern: { p: () => handy() ? kasten(-12.5, 18, 0, 12, -4, 0) : kasten(-22, 24, 0, 12.5, -4, 0), d: [-26, 11], dH: [-48, 14] } };
  /* Handy: schräg von Südosten, so liegen alle vier Orte im schmalen Bild */
  const BLICK = { totale: () => handy() ? [[112, 40, 82], [2, 3, 0]] : [[0, 17, 111], [1, 17.5, 0]] };
  for (const k in RAHMEN) BLICK[k] = () => rahmenBlick(k);
  const SCHUB = { zu: 52, halb: 0.30, voll: 0.5 };
  /* Platz für Flou bleibt nur frei, solange die Blase offen ist */
  const blase = () => !!OR && Z.ansicht !== 'totale' && OR.flou.offen;
  function freiRect() { const w = innerWidth, h = innerHeight, ui = $('#ui');
    const da = document.body.classList.contains('ready');
    if (handy()) { const st = OR?.schubladeStand || 'halb', L = 66, unten = !da ? L : st === 'zu' ? L + SCHUB.zu : st === 'halb' ? L + h * SCHUB.halb : h * SCHUB.voll;
      const r = { x0: 8, y0: 64, x1: w - 8, y1: h - unten - 8 }; const f = da && blase() ? OR.frei(r, 'unten') : r; f.y1 = Math.max(f.y1, f.y0 + 160); return f; }
    const links = da && !blattIstZu() ? (document.body.classList.contains('st-offen') ? 450 : 410) : 0; const r = { x0: links + 16, y0: 74, x1: w - 16, y1: h - 74 };
    const f = da && blase() ? OR.frei(r, 'unten') : r; f.y1 = Math.max(f.y1, f.y0 + 200); f.x1 = Math.max(f.x1, f.x0 + 240); return f; }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.PerspectiveCamera();
  function rahmenBlick(k) { const R = RAHMEN[k], P = typeof R.p === 'function' ? R.p() : R.p, [az, el] = (handy() ? R.dH : R.d).map(a => a * Math.PI / 180), w = innerWidth, h = innerHeight, fr = freiRect();
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const c = new THREE.Vector3(); P.forEach(q => c.add(_v.set(...q))); c.multiplyScalar(1 / P.length);
    _c.fov = fovFuer(k); _c.aspect = w / h; _c.near = 0.3; _c.far = 9000; const cx = (fr.x0 + fr.x1) / 2, cy = (fr.y0 + fr.y1) / 2; _c.setViewOffset(w, h, -(cx - w / 2), -(cy - h / 2), w, h); _c.updateProjectionMatrix();
    const bild = D => { _c.position.copy(c).addScaledVector(dir, D); _c.lookAt(c); _c.updateMatrixWorld(); let a = [1e9, 1e9, -1e9, -1e9];
      for (const q of P) { _v.set(...q).project(_c); const x = (_v.x + 1) / 2 * w, y = (1 - _v.y) / 2 * h; if (_v.z > 1) return null; a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; } return a; };
    const passt = a => a && a[0] >= fr.x0 && a[1] >= fr.y0 && a[2] <= fr.x1 && a[3] <= fr.y1;
    let D = 30;
    for (let it = 0; it < 3; it++) { let lo = 1, hi = 600; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (passt(bild(m))) hi = m; else lo = m; } D = hi;
      const a = bild(D); if (!a) break; const dx = (a[0] + a[2]) / 2 - cx, dy = (a[1] + a[3]) / 2 - cy; if (Math.abs(dx) + Math.abs(dy) < 2) break;
      const proPx = 2 * D * Math.tan(_c.fov * Math.PI / 360) / h; _f.copy(dir).negate(); _r.crossVectors(_f, _u.set(0, 1, 0)).normalize(); _u.crossVectors(_r, _f).normalize();
      c.addScaledVector(_r, dx * proPx).addScaledVector(_u, -dy * proPx); }
    return [c.clone().addScaledVector(dir, D).toArray(), c.toArray()]; }
  window.__rahmen = { freiRect, RAHMEN, blick: k => BLICK[k]() };
  /* Pan-Grenzen je Ansicht: [waagerecht (m), senkrecht (m)] um den Blickpunkt der Ansicht */
  const panBasis = new THREE.Vector3(...BLICK.totale()[1]), PAN_R = { totale: [40, 14], spule: [3, 1.6], bremse: [9, 2.5], lok: [4, 2.5], werk: [4, 2.5], fern: [24, 8] };
  const panTasten = new Set();
  function panBy(dx, dy) { if (flug) return; selbst = true; const d = cam.position.distanceTo(ctl.target); cam.updateMatrixWorld(); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    _v.copy(_r).multiplyScalar(dx * d).addScaledVector(_u, dy * d); cam.position.add(_v); ctl.target.add(_v); panGrenze(); }
  function panGrenze() { const [R, V] = PAN_R[rahmenJetzt === 'fern' ? 'fern' : Z.ansicht] || PAN_R.totale; const d = _f.copy(ctl.target).sub(panBasis); const k = _v.copy(d);
    const h = Math.hypot(k.x, k.z); if (h > R) { k.x *= R / h; k.z *= R / h; } k.y = cl(k.y, -V, V);
    if (k.distanceToSquared(d) > 1e-10) { k.sub(d); ctl.target.add(k); cam.position.add(k); }
    /* nie unter den Boden */
    const yb = bild === 'welt' ? Math.max(0, boden(cam.position.x, cam.position.z)) + 0.9 : 0.5; if (cam.position.y < yb) cam.position.y = yb; }
  const PAN_K = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd', A: 'l', D: 'r', W: 'u', S: 'd' };
  const eingabe = e => { const t = e.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
  addEventListener('keydown', e => { const k = PAN_K[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey || eingabe(e) || !$('#foto').hidden) return;
    if (e.key.startsWith('Arrow') && document.activeElement && ($('#ui').contains(document.activeElement) || document.activeElement.closest?.('#labels'))) return;
    panTasten.add('k' + k); e.preventDefault?.(); });
  addEventListener('keyup', e => { const k = PAN_K[e.key]; if (k) panTasten.delete('k' + k); });
  addEventListener('blur', () => panTasten.clear());
  document.querySelectorAll('#pan [data-d]').forEach(b => { const k = 'b' + b.dataset.d; let lang = 0;
    b.addEventListener('pointerdown', e => { e.preventDefault(); panTasten.add(k); lang = performance.now(); b.setPointerCapture?.(e.pointerId); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { if (panTasten.has(k) && performance.now() - lang < 160) panSchritt(b.dataset.d, 0.06); panTasten.delete(k); }));
    b.addEventListener('click', e => { if (e.detail === 0) panSchritt(b.dataset.d, 0.08); }); });
  const panSchritt = (d, a) => panBy(d === 'l' ? -a : d === 'r' ? a : 0, d === 'u' ? a : d === 'd' ? -a : 0);
  function panTick(dt) { if (!panTasten.size || flug) return; let x = 0, y = 0; for (const t of panTasten) { const d = t[1]; if (d === 'l') x--; if (d === 'r') x++; if (d === 'u') y++; if (d === 'd') y--; }
    if (x || y) { panBy(x * dt * 0.55, y * dt * 0.55); letzteEingabe = performance.now(); } }
  /* selbst: Die Kamera wurde von Hand bewegt (dann rahmt nichts mehr von allein neu); folg: Versatz beim Mitfahren mit dem Bremswagen */
  let selbst = false, folg = 0; ctl.addEventListener('start', () => { selbst = true; });
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, dur, fn, done }); };
  let flug = false;
  function kameraFlug(pos, ziel, dur = 1.6, fov = cam.fov) { const f0 = cam.fov, p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...ziel);
    tweens.length = 0; ctl.enabled = false; flug = true; const weit = p0.distanceTo(p1), hub = Math.min(18, weit * 0.12);
    tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); cam.position.y += Math.sin(Math.PI * k) * hub; ctl.target.lerpVectors(t0, t1, k); if (f0 !== fov) { cam.fov = lerp(f0, fov, k); cam.updateProjectionMatrix(); } cam.lookAt(ctl.target); },
      () => { ctl.enabled = true; flug = false; ctl.update(); }); }
  function grenzen(an) { const tot = an === 'totale', b = BLICK[an](), D = Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1], b[0][2] - b[1][2]);
    ctl.minDistance = D * 0.45; ctl.maxDistance = D * (tot ? 1.35 : 1.8); ctl.minPolarAngle = tot ? 1.0 : 0.5; ctl.maxPolarAngle = tot ? 1.6 : 1.56;
    const az = Math.atan2(b[0][0] - b[1][0], b[0][2] - b[1][2]), w = tot ? 0.42 : 0.7; ctl.minAzimuthAngle = az - w; ctl.maxAzimuthAngle = az + w; }
  function fovFuer(an) { const hoch = innerWidth / innerHeight < 0.8; return an === 'totale' ? (hoch ? 62 : 40) : hoch ? 42 : 32; }
  let rahmenJetzt = 'totale';
  /* Ort 3 und 4 haben je nach Auftrag eine andere Aufgabe: Motor / Talfahrt / Bilanz bzw. Transformator / Fernleitung */
  const modusLok = () => { const f = fokusVon('lok'); return f === 'generator' || f === 'bilanz' ? f : 'motor'; };
  const fernModus = () => ['hochspannung', 'leitung'].includes(fokusVon('werk'));
  function bkFuer(an) { return an === 'bremse' && Z.bremse.nah ? 'bremseNah' : an === 'lok' && modusLok() === 'bilanz' ? 'lokGanz' : an === 'werk' && fernModus() ? 'fern' : an; }
  const bildFuer = bk => bk.startsWith('lok') ? 'berg' : bk === 'fern' ? 'tal' : 'welt';
  function geheZu(an, dur, bk = bkFuer(an)) { selbst = false; folg = 0; Z.ansicht = an; rahmenJetzt = bk; grenzen(bk); const neu = bildFuer(bk); document.body.dataset.ansicht = an;
    const setzen = () => { const b = BLICK[bk](); panBasis.set(...b[1]); return b; };
    if (neu !== bild || blendeAktiv()) blenden(() => { tweens.length = 0; bild = neu; const b = setzen(); versatz(); cam.fov = fovFuer(an); cam.position.set(...b[0]); ctl.target.set(...b[1]); cam.updateProjectionMatrix(); cam.lookAt(ctl.target); ctl.update(); ansichtSetzen(true); });
    else { const b = setzen(); kameraFlug(b[0], b[1], dur, fovFuer(an)); versatz(true); ansichtSetzen(); }
    zustandAnzeige(); pillen(); einbinden(); }
  /* Überblenden: Fläche in Nachtblau zu, Szene wechseln, wieder auf (je etwa 0,3 s) */
  const blendeEl = $('#blende'); let bl = null; const blendeAktiv = () => !!bl && !bl.fn2;
  function blenden(fn) { if (RM) { fn(); return; } flug = true; ctl.enabled = false; if (bl && !bl.fn2) { bl.fn = fn; return; } bl = { t: bl ? bl.t : 0, fn, auf: false }; blendeEl.hidden = false; }
  function blendeSchritt(dt) { if (!bl) return; bl.t = cl(bl.t + (bl.auf ? -1 : 1) * Math.min(dt, 0.1) / 0.3, 0, 1); blendeEl.style.opacity = ease(bl.t).toFixed(3);
    if (!bl.auf && bl.t >= 1) { bl.fn(); bl.auf = true; bl.fn2 = true; flug = false; ctl.enabled = true; } else if (bl.auf && bl.t <= 0) { bl = null; blendeEl.hidden = true; } }
  /* Versatz der Kamera: Mitte der freien Fläche neben dem Blatt (Desktop) bzw. über der Schublade (Handy); weich = gleitet in etwa 0,6 s */
  const off = { x: 0, y: 0 };
  let vt = null;
  function versatz(weich) { if (vt) { const i = tweens.indexOf(vt); if (i >= 0) tweens.splice(i, 1); vt = null; } const w = innerWidth, h = innerHeight, fr = freiRect(), de = document.documentElement.style;
    de.setProperty('--or-links', (!handy() && document.body.classList.contains('ready') && !blattIstZu() ? (document.body.classList.contains('st-offen') ? 450 : 410) : 0) + 'px');
    const x1 = -((fr.x0 + fr.x1) / 2 - w / 2), y1 = -((fr.y0 + fr.y1) / 2 - h / 2);
    const setze = (x, y) => { off.x = x; off.y = y; cam.setViewOffset(w, h, x, y, w, h); };
    if (!weich || RM || Math.abs(x1 - off.x) + Math.abs(y1 - off.y) < 1) { setze(x1, y1); return; } const x0 = off.x, y0 = off.y; tween(0.6, e => { const k = ease(e); setze(lerp(x0, x1, k), lerp(y0, y1, k)); }); vt = tweens[tweens.length - 1]; }
  /* Blatt offen oder zu (Desktop: Panel links und Pille am Rand; Handy: Schublade zu / halb / voll, nie ganz weg) */
  const blattIstZu = () => !handy() && $('#ui').classList.contains('zu');
  function lasche() { const l = $('#ui-lasche'); if (!l) return; const zu = blattIstZu() && document.body.classList.contains('ready');
    const t = (ORT_NAMEN[offen] || (offen === 'zahlen' ? 'Woher die Zahlen kommen' : 'Orte')) + ' · Blatt öffnen'; if (l.textContent !== t) l.textContent = t; l.hidden = !zu;
    l.setAttribute('aria-label', 'Blatt öffnen: ' + (ORT_NAMEN[offen] || 'Orte')); $('#ui').setAttribute('aria-hidden', zu ? 'true' : 'false'); }
  /* Nahansicht neu rahmen, wenn sich die freie Fläche ändert (Blatt auf/zu, Schublade): kurze Fahrt, Versatz gleitet mit */
  function umrahmen() { if (!document.body.classList.contains('ready')) return; const nah = Z.ansicht !== 'totale' && !flug && !startflug && !bl;
    if (nah) { selbst = false; folg = 0; grenzen(rahmenJetzt); const b = BLICK[rahmenJetzt](); panBasis.set(...b[1]); kameraFlug(b[0], b[1], 0.7); } versatz(true); }
  function blattAuf() { if (handy()) { if (OR && OR.schubladeStand === 'zu') schubladeHalb(); return; } const ui = $('#ui'); if (!ui.classList.contains('zu')) { lasche(); return; } ui.classList.remove('zu'); lasche(); umrahmen(); }
  function blattZu() { if (handy()) { OR?.schublade('zu'); return; } const ui = $('#ui'); if (ui.classList.contains('zu')) return; ui.classList.add('zu'); lasche(); umrahmen(); }
  /* In der Nahansicht wird es heller und ein warmes Ortslicht beleuchtet den Aufbau (in schritt weich gesetzt) */
  const ORTSLICHT = { spule: [SPULE.x + 1.5, 4, SPULE.z + 5, 17], bremse: [BREMSE.x + 1.5, 4.5, BREMSE.z + 5, 16], werk: [WERK.x + 1, 5.5, WERK.z + 14, 22] };
  function ansichtSetzen(sofort) { const o = ORTSLICHT[Z.ansicht]; if (o) H.licht.pN.position.set(o[0], o[1], o[2]); if (sofort) lichtSetzen(1); schatten(); }
  function lichtSetzen(k) { const L = H.licht, o = ORTSLICHT[Z.ansicht], f = o ? 1.42 : 1; L.hemi.intensity += (L.basis.hemi * f - L.hemi.intensity) * k; L.mo.intensity += (L.basis.mo * f - L.mo.intensity) * k; L.pN.intensity += ((o ? o[3] : 0) - L.pN.intensity) * k; }

  /* ================= Schilder, Ortspunkte, Griffe ================= */
  const labels = $('#labels'); const SCHILDER = [];
  function schild(text, anker, fn, o = {}) { const b = document.createElement(o.tag || 'button'); if (b.tagName === 'BUTTON') b.type = 'button'; b.className = o.cls || 'hs'; b.innerHTML = o.html || '<span>' + text + '</span>';
    if (o.aria) b.setAttribute('aria-label', o.aria); if (fn) b.onclick = e => { e.stopPropagation(); fn(); }; labels.appendChild(b);
    const s = { el: b, anker, ziel: o.ziel, wenn: o.wenn || (() => true), prio: o.prio || 1, frei: o.frei }; SCHILDER.push(s); return s; }
  const ORTE = { spule: { anker: () => [SPULE.x - 1.5, 2.6, SPULE.z], ziel: () => [33.5, 6.6, SPULE.z] }, bremse: { anker: () => [BREMSE.x - 9, 1.2, BREMSE.z + 1], ziel: () => [-28, -1.6, BREMSE.z] }, lok: { anker: () => [1.5, 4.5, 1.4], ziel: () => [-12, 9, 0] }, werk: { anker: () => [WERK.x + 1, 4.6, WERK.z + 7], ziel: () => [-57, 11.5, WERK.z] } };
  const leuchtOrt = {};
  for (const k in ORTE) { ORTE[k].s = schild(ORT_NAMEN[k], ORTE[k].anker, () => oeffne(k), { cls: 'hs op', prio: 3, ziel: handy() ? { spule: () => [SPULE.x + 6, 0, SPULE.z + 16], bremse: () => [BREMSE.x + 1, 0, BREMSE.z + 17], lok: () => [2, 19, 0], werk: () => [WERK.x + 14, 20, WERK.z] }[k] : ORTE[k].ziel, aria: ORT_NAMEN[k] + ' ansehen',
    html: '<i aria-hidden="true"></i><span>' + ORT_NAMEN[k] + '</span>', wenn: () => !flug || startflug, frei: true }); }
  const GRIFFE = [];
  function griff(ort, label, anker, fn, o = {}) { const s = schild('', anker, () => bedien(ort, fn), { cls: 'gr' + (o.cls ? ' ' + o.cls : ''), html: '<b aria-hidden="true">' + label[0] + '</b><span>' + label[1] + '</span>', aria: o.aria || label[1], prio: 2, ziel: o.ziel,
    wenn: () => !flug && Z.ansicht === ort && (!o.wenn || o.wenn()) }); s.ort = ort; s.id = o.id; GRIFFE.push(s); return s; }

  /* ================= Vermutung vor der ersten Bedienung je Auftrag ================= */
  let vermutung = null;
  function fokusVon(o) { const f = FOKUS[o]; if (f && AUFTR.find(a => a.id === f)?.ort === o) return f; return offeneIn(o)[0]?.id || null; }
  function bedien(ort, fn, o = {}) { if (!o.ohneBlatt) blattAuf(); const id = fokusVon(ort); if (!id || SP.erl[id] || !VERM[id] || SP.v[id] != null) { fn(); A.blattNeu?.(); einbinden(); zustandAnzeige(); return true; } vermutungFragen(ort, id, fn); return false; }
  function vermutungFragen(ort, id, fn) { vermutung = { ort, id, fn }; if (offen !== ort) oeffne(ort, Z.ansicht === ort); blattZeigen(); einbinden(true); OR?.leuchte($('#st .or-verm'), 60); }
  function vermutet(id, i) { SP.v[id] = i; sichern(); if (OR?.flou.offen && OR.flou.art === 'ankommen') OR.flou.zu(); const v = vermutung; vermutung = null; if (v && v.id === id) v.fn(); A.blattNeu?.(); uebersichtAuffrischen(); einbinden(true); pillen(); }
  function blattZeigen() { blattAuf(); }
  /* Schublade halb öffnen und ihre Oberkante sofort setzen (das Modul misst erst im nächsten Bild), damit Flou und der Kamerarahmen schon stimmen */
  function schubladeHalb() { OR.schublade('halb'); document.documentElement.style.setProperty('--or-unten', Math.max(0, innerHeight - $('#ui').getBoundingClientRect().top) + 'px'); }
  function rueckblicke() { for (const a of AUFTR) { if (SP.v[a.id] == null || SP.rb[a.id] || !VERM[a.id] || !getan(SP, a.id)) continue; SP.rb[a.id] = 1; sichern(); const t = VERM[a.id].rueck(SP.v[a.id], SP); flou.rueckblick(t[0], a.ort, t[1]); return; } }

  /* ================= Seitenblätter ================= */
  let offen = null, blatt = null;
  const setz = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  const A = { Z, M, SP, sichern, flou, erledigt, setz, H, geheZu, oeffne: k => oeffne(k), handy, RM, bedien, uebersicht: () => uebersicht(), text: '',
    get offen() { return offen; }, get OR() { return OR; }, fokus: () => fokusVon(offen) || (offen === 'lok' ? 'motor' : offen === 'werk' ? 'trafo' : null) };

  /* ---------- Abläufe: Aktionen aus Blatt und Griffen */
  const S = k => (SP.a[k] = SP.a[k] || {});
  const bFrei = () => { const l = Z.bremse.lauf; if (l && !l.fertig) { A.notiz('Der Wagen rollt gerade. Warte, bis er steht, oder lass ihn neu los.'); return false; } Z.bremse.lauf = null; return true; };
  const motorNeu = () => { Z.lok.dreh = 0; Z.lok.ruht = 0; };
  const AKT = {
    /* Gleisspule */
    schieben(x) { const s = Z.spule; if (s.lauf) s.lauf = null; s.stand = false; s.zp = null; s.ziel = cl(x, -M.X_FAHRT, M.X_FAHRT); },
    feld(an) { Z.spule.feld = an; },
    windungen(N) { if (Z.spule.lauf) return; Z.spule.N = N; Z.spule.stand = false; Z.spule.zp = null; zSichern(); },
    tempo(v) { Z.spule.v = v; zSichern(); },
    pol(p) { if (Z.spule.lauf) return; Z.spule.pol = p; Z.spule.stand = false; Z.spule.zp = null; zSichern(); },
    fahren(v, langsam = ZEITLUPE) { const s = Z.spule; if (s.lauf) return; if (s.signal === 'schutz') { A.notiz('Der Schutz hat ausgelöst. Setz ihn zuerst zurück, dann kann das Relais wieder schalten.'); return; }
      if (!(v > 0)) { A.notiz('Bei 0 km/h bewegt sich die Lok nicht. Das Magnetfeld in der Spule ändert sich nicht, die Spannung bleibt 0 V.'); return; }
      const T = M.fahrtDauer(v); s.lauf = { v, t: 0, T, langsam }; s.x = s.ziel = -M.X_FAHRT; s.signal = 'frei'; s.stand = false; s.zp = null; },
    zeitpunkt(k) { const s = Z.spule; if (s.lauf) return; const v = M.ms(20); s.zp = k; s.x = s.ziel = -M.X_FAHRT + v * M.fahrtDauer(20) * k; s.U = M.uSpule(s.x, v, s.N, s.pol); s.stand = true; if (s.pol > 0 ? S('spule').normal : S('spule').um) S('spule').zeit = 1; sichern(); },
    schutzZurueck() { Z.spule.signal = 'frei'; A.blattNeu?.(); },
    /* Bremsgleis */
    platte(k) { if (bFrei()) { Z.bremse.platte = k; zSichern(); } },
    paare(n) { if (bFrei()) { Z.bremse.n = cl(Math.round(n), 0, M.N_MAG); zSichern(); } },
    v0(v) { if (bFrei()) { Z.bremse.v0 = v; zSichern(); } },
    geneigt(an) { if (bFrei()) { Z.bremse.geneigt = an; zSichern(); } },
    stroeme(an) { Z.bremse.stroeme = an; if (an && !Z.bremse.nah) AKT.nah(true); },
    nah(an) { Z.bremse.nah = an; if (Z.ansicht === 'bremse') geheZu('bremse', 0.9); },
    loslassen() { const B = Z.bremse, an = anlauf(B.v0); B.lauf = { an, phase: 'anlauf', t: 0, s: an.s0, v: 0, z: M.bremsStart(B.n, B.platte, B.v0, B.geneigt), n: B.n, platte: B.platte, v0: B.v0, geneigt: B.geneigt, P: [], kr: 0, fertig: false, nach: 0 }; if (Z.ansicht !== 'bremse' && offen === 'bremse') geheZu('bremse'); },
    /* Lok: Motor, Talfahrt, Bilanz */
    strom(k) { const L = Z.lok; L.an = k !== 0; if (k) L.richtung = k; motorNeu(); zSichern(); },
    stromstaerke(I) { Z.lok.I = I; zSichern(); },
    pole(p) { Z.lok.pole = p; motorNeu(); zSichern(); },
    komm(an) { Z.lok.komm = an; motorNeu(); zSichern(); },
    anstossen() { Z.lok.m.w += 3 * (Z.lok.m.w < 0 ? -1 : 1); },
    talfahrt() { const L = Z.lok; L.tal = { z: M.talStart(), fertig: false }; L.halte = 0; L.offenT = 0; },
    kreis(zu) { Z.lok.zu = zu; },
    bremsstrom(I) { Z.lok.Ib = I; zSichern(); },
    strecke(r) { const L = Z.lok; if (L.fahrt && !L.fahrt.fertig) return; if (S('lok').pAbgabe == null) { A.notiz('Schätze zuerst: Wie viel Prozent der Energie kommen zurück?'); return; } L.fahrt = { richtung: r, s: 0, fertig: false }; },
    /* Umspannwerk */
    art(k) { const w = Z.werk; if (w.art === 'wechsel' || k === 'wechsel') w.uhr.length = 0; if (k === 'aus') { w.an = false; if (w.art === 'wechsel') { w.phi = 0; w.dphi = 0; w.u1 = 0; } } else { if (k === 'wechsel') w.wt = 0; else if (w.art === 'wechsel') { w.phi = 0; } w.art = k; w.an = true; } w.steht = 0; w.anT = 0; zustandAnzeige(); },
    n2(N) { Z.werk.N2 = N; zSichern(); },
    fernU(U) { Z.werk.U = U; const a = S('werk'); a.u = a.u || {}; a.u[U] = 1; zSichern(); } };
  A.AKT = AKT;
  const BLATT = macheBlaetter(A);
  const fk = fotoKarte({ SP, sichern, emit: () => { pol.forEach(p => p.markiere()); if (offen) fotoReihe(null, offen); } }, $('#foto'));
  function fotoReihe(el, ort) { const L = fotosVon(ort); if (!L.length) return; let d = $('#st .fr');
    if (!d) { if (!el) return; d = document.createElement('div'); d.className = 'fr'; el.appendChild(d); d.onclick = e => { const b = e.target.closest('.fr-b'); if (b) fk.oeffne(ort, +b.dataset.i); }; }
    d.innerHTML = '<span class="wl">Aus der echten Welt · ' + L.filter(f => fk.istGesehen(f.ort, f.n)).length + ' von ' + L.length + ' angesehen</span><div class="fr-l">' + L.map((f, i) => '<button type="button" class="fr-b' + (fk.istGesehen(f.ort, f.n) ? ' ges' : '') + '" data-i="' + i + '">' + (f.platzhalter ? '' : '<img src="' + f.datei.replace('.jpg', '-klein.jpg') + '" alt="" loading="lazy" onerror="this.remove()">') + '<span>' + f.titel + '</span></button>').join('') + '</div>'; }
  /* Polaroids: je Ort eine Schnur mit drei Fotos an zwei Pfosten; Ort 3 hängt in der Bergszene */
  const polaro = (orte, sz) => { const p = polaroids(THREE, { orte, fotos: FOTOS.filter(f => orte[f.ort]).map(f => ({ ...f, datei: f.platzhalter ? '' : f.datei.replace('.jpg', '-klein.jpg') })), basis: '', labels, groesse: 0.62, pfosten: Object.fromEntries(Object.keys(orte).map(k => [k, true])),
    oeffne: (ort, n) => fk.oeffne(ort, fotosVon(ort).findIndex(f => f.n === n)), gesehen: (ort, n) => fk.istGesehen(ort, n), geaendert: () => {} }); sz.add(p.gruppe); p.war = true; return p; };
  const polW = polaro({ spule: [SPULE.x + 3.9, 1.5, SPULE.z - 0.9], bremse: [BREMSE.x + 14.4, 1.6, BREMSE.z - 0.6], werk: [WERK.x + 5.6, 1.6, WERK.z + 7.2] }, scene), polB = polaro({ lok: [6.4, 1.5, 2.2] }, BERG.scene), pol = [polW, polB];


  function oeffne(k, ohneFlug) { if (!BLATT[k]) return; if (OR?.flou.offen && OR.flou.art === 'begruessung') OR.flou.zu();
    const neuHier = offen !== k; if (ORT_NAMEN[k]) flou.ort(k); offen = k; document.body.classList.add('st-offen');
    { const f0 = fokusVon(k); if (ORT_NAMEN[k] && handy() && OR && OR.schubladeStand === 'zu' && f0 && VERM[f0] && SP.v[f0] == null) schubladeHalb(); }
    if (ORT_NAMEN[k] && !SP.besucht[k]) { SP.besucht[k] = 1; sichern(); }
    const inh = $('#st'); inh.innerHTML = ''; $('#ueb').hidden = true; inh.hidden = false; const warZu = blattIstZu(); $('#ui').classList.remove('zu'); if (handy() && OR?.schubladeStand === 'zu') schubladeHalb();
    const kp = document.createElement('div'); kp.className = 'st-kopf'; kp.innerHTML = '<button type="button" class="zur2" aria-label="Zurück zur Übersicht">← Alle Orte</button><h2>' + BLATT[k].titel + '</h2>'; inh.appendChild(kp); kp.querySelector('button').onclick = () => uebersicht();
    if (BLATT[k].satz) { const p = document.createElement('p'); p.className = 'st-p ort-satz'; p.textContent = BLATT[k].satz; inh.appendChild(p); }
    if (ORT_NAMEN[k]) inh.appendChild(ZS_EL);   /* Zustand des Ortes als Abschnitt oben im Blatt */
    const ob = document.createElement('div'); ob.className = 'or-oben'; inh.appendChild(ob); ob.onclick = e => { const b = e.target.closest('.fq-o'); if (b && ob.dataset.auftrag) vermutet(ob.dataset.auftrag, +b.dataset.i); };
    const body = document.createElement('div'); body.className = 'st-body'; inh.appendChild(body); blatt = BLATT[k].baue(body) || null; if (fotosVon(k).length) fotoReihe(body, k);
    body.querySelectorAll('.or-auftrag > .or-kopf').forEach(b => b.onclick = () => { const id = b.parentElement.dataset.auftrag; if (!frei(AUFTR.find(a => a.id === id))) { A.notiz('Auftrag 12 öffnet nach ' + SCHWELLE + ' erledigten Aufträgen. Es fehlen noch ' + (SCHWELLE - nErl()) + '.'); return; } FOKUS[k] = id; fokusNeu(k); einbinden(true); OR?.auffrischen(); });
    const fok = fokusVon(k); if (ORT_NAMEN[k] && neuHier && fok && VERM[fok] && SP.v[fok] == null) { flou.ankommen(handy() ? 'Erst vermuten: Wähl deine Antwort im Blatt.' : 'Was vermutest du? Die Antworten stehen im Blatt.', k);
      if (handy()) { clearTimeout(oeffne.zu); oeffne.zu = setTimeout(() => { if (OR?.flou.offen && OR.flou.art === 'ankommen') OR.flou.zu(); }, 4000); } }
    for (const q in ORTE) ORTE[q].s.el.classList.toggle('akt', q === k); $('#ui-in').scrollTop = 0;
    OR?.titelSetzen(BLATT[k].titel); zustandAnzeige(); lasche(); einbinden(true);
    { const v = $('#st .or-verm'), sc = $('#ui-in'); if (v && handy()) sc.scrollTop += v.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8; } if (!ohneFlug && ORT_NAMEN[k]) geheZu(k); else { pillen(); if (warZu) umrahmen(); } setTimeout(versatz, 30); }
  A.blattNeu = () => { if (offen && BLATT[offen].neu) BLATT[offen].neu(); };
  function uebersicht() { offen = null; blatt = null; document.body.classList.remove('st-offen'); $('#st').hidden = true; $('#ueb').hidden = false; for (const q in ORTE) ORTE[q].s.el.classList.remove('akt'); OR?.titelSetzen('Orte'); uebersichtAuffrischen(); zustandAnzeige(); lasche(); setTimeout(versatz, 30); }
  /* Übersicht: die vier Orte; Aufträge eines Ortes erscheinen erst, wenn man dort war (entdecken statt abarbeiten) */
  function uebersichtAuffrischen() { const ul = $('#auftr'); ul.innerHTML = '';
    ORTLISTE.forEach((o, i) => { const L = AUFTR.filter(a => a.ort === o.id), n = L.filter(a => SP.erl[a.id]).length;
      const li = document.createElement('li'); li.className = n === L.length ? 'ok' : ''; li.tabIndex = 0; li.setAttribute('role', 'button'); li.dataset.ort = o.id;
      li.innerHTML = '<span class="no">' + (i + 1) + '</span><div><b>' + o.name + '</b><p>' + (SP.besucht[o.id] ? L.map(a => a.titel + (SP.erl[a.id] ? ' (erledigt)' : '')).join(' · ') : 'noch nicht besucht') + '</p></div>' + (n ? '<span class="erl">' + n + '/' + L.length + '</span>' : '');
      const los = () => oeffne(o.id); li.onclick = los; li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); los(); } }; ul.appendChild(li); });
    pillen(); }
  $('#b-zahlen').onclick = () => oeffne('zahlen');
  $('#b-neu').onclick = () => { if (!confirm('Neu beginnen? Aufträge, Vermutungen und Antworten auf diesem Gerät werden gelöscht.')) return; try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
  $('#b-alle').onclick = () => { SP.alle = 1; sichern(); uebersichtAuffrischen(); A.notiz?.('Alle Aufträge sind freigeschaltet (Lehrkraft).'); };
  $('#mehr').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; $('#mehr').hidden = true; $('#b-mehr').setAttribute('aria-expanded', 'false'); $('#' + b.dataset.k).click(); };
  $('#b-mehr').onclick = () => { const m = $('#mehr'), auf = m.hidden; m.hidden = !auf; $('#b-mehr').setAttribute('aria-expanded', auf ? 'true' : 'false'); };

  /* Wechselt an Ort 3 oder 4 der Auftrag, wechselt das Bild mit (Motor / Bergstrecke, Transformator / Fernleitung) */
  function fokusNeu(ort) { if (Z.ansicht === ort && bkFuer(ort) !== rahmenJetzt) geheZu(ort, 0.9); A.blattNeu?.(); }
  function pillen() { OR?.auffrischen(); }
  function zurTotale() { flou.ort('totale'); geheZu('totale'); if (offen && ORT_NAMEN[offen]) uebersicht(); }

  /* ================= Zustand oben im Blatt: alles sichtbar und zurücksetzbar ================= */
  const ZS_ORT = { N: 'spule', pol: 'spule', platte: 'bremse', n: 'bremse', gleis: 'bremse', strom: 'lok', brems: 'lok', trafo: 'werk', fern: 'werk' };
  const an = { strom: () => modusLok() === 'motor', brems: () => modusLok() === 'generator', trafo: () => !fernModus(), fern: () => fernModus() };
  const ZS = [['N', 'Spule', () => M.fmt(Z.spule.N) + ' Windungen', () => Z.spule.N !== DEF.N],
    ['pol', 'Magnet', () => Z.spule.pol > 0 ? 'Nordpol unten' : 'Südpol unten', () => Z.spule.pol !== DEF.pol],
    ['platte', 'Platte', () => M.PLATTEN[Z.bremse.platte].name, () => Z.bremse.platte !== DEF.platte],
    ['n', 'Magnetpaare', () => M.fmt(Z.bremse.n) + ' ausgefahren', () => Z.bremse.n !== DEF.n],
    ['gleis', 'Gleis', () => (Z.bremse.geneigt ? 'leicht geneigt' : 'eben') + ' · v₀ = ' + M.mit(Z.bremse.v0, 1, 'm/s'), () => Z.bremse.geneigt !== DEF.geneigt || Z.bremse.v0 !== DEF.v0],
    ['strom', 'Motor', () => (Z.lok.an ? M.mit(Z.lok.I, 0, 'A') + (Z.lok.richtung > 0 ? '' : ', umgepolt') : 'Strom aus') + ' · Nordpol ' + (Z.lok.pole > 0 ? 'links' : 'rechts') + (Z.lok.komm ? '' : ' · ohne Kommutator'), () => Z.lok.an || Z.lok.I !== DEF.I || Z.lok.richtung !== 1 || Z.lok.pole !== 1 || !Z.lok.komm],
    ['brems', 'Generator', () => 'Stromkreis ' + (Z.lok.zu ? 'geschlossen · ' + M.mit(Z.lok.Ib, 0, 'A') : 'offen'), () => Z.lok.zu || Z.lok.Ib !== DEF.Ib],
    ['trafo', 'Transformator', () => (Z.werk.an ? Z.werk.art === 'gleich' ? 'Gleichspannung' : 'Wechselspannung' : 'aus') + ' · N₂ = ' + M.fmt(Z.werk.N2), () => Z.werk.an || Z.werk.N2 !== DEF.N2],
    ['fern', 'Fernleitung', () => M.mit(Z.werk.U / 1000, 0, 'kV'), () => Z.werk.U !== DEF.U]];
  const ZS_EL = document.getElementById('zustand');
  ZS_EL.innerHTML = '<p class="wl">Eingestellt</p>' + ZS.map(([k, n]) => '<span data-z="' + k + '">' + n + '</span><b id="zs-' + k + '" data-z="' + k + '"></b><button type="button" class="zur zs-r" data-r="' + k + '" hidden aria-label="' + n + ' zurücksetzen">zurücksetzen</button>').join('');
  /* nur die Zustände des Orts, dessen Blatt offen ist (ein Ort, eine Sache); in der Übersicht ist der Abschnitt weg */
  const zsOrt = () => ORT_NAMEN[offen] ? offen : null;
  /* Schalter, die der offene Auftrag selbst zeigt, stehen hier nicht noch einmal; sonst nur, was vom Startwert abweicht */
  const HAT = { N: ['relais'], pol: ['wechsel'], platte: ['platte', 'sanft', 'wohin'], n: ['platte', 'sanft', 'wohin'], gleis: ['sanft'], strom: ['motor'], brems: ['generator'], trafo: ['trafo'], fern: ['hochspannung'] };
  let zsLeer = true;
  function zustandAnzeige() { const o = zsOrt(), fok = o && fokusVon(o); zsLeer = true; for (const [k, , t, ab] of ZS) { const hier = ZS_ORT[k] === o && (!an[k] || an[k]()) && !HAT[k].includes(fok) && ab(); if (hier) zsLeer = false; const w = ZS_EL.querySelector('#zs-' + k), v = t(); if (w.textContent !== v) w.textContent = v; const b = ZS_EL.querySelector('[data-r="' + k + '"]'); const x = ab();
      ZS_EL.querySelectorAll('[data-z="' + k + '"]').forEach(e => { e.hidden = !hier; }); if (b) b.hidden = !x || !hier; }
    kopfModus(); }
  const vermOffen = o => { const f = fokusVon(o); return !!(f && VERM[f] && SP.v[f] == null && !SP.erl[f]); };
  function kopfModus() { const o = zsOrt(), h = !o || zsLeer || vermOffen(o); if (ZS_EL.hidden !== h) ZS_EL.hidden = h; }
  function zuruecksetzen(k) { const s = Z.spule, L = Z.lok;
    if (k === 'N') AKT.windungen(DEF.N); if (k === 'pol') AKT.pol(1); if (k === 'platte') AKT.platte(DEF.platte); if (k === 'n') AKT.paare(DEF.n); if (k === 'gleis') { AKT.v0(DEF.v0); AKT.geneigt(false); }
    if (k === 'strom') { AKT.strom(0); L.richtung = 1; AKT.pole(1); AKT.komm(true); AKT.stromstaerke(DEF.I); } if (k === 'brems') { AKT.kreis(false); AKT.bremsstrom(DEF.Ib); } if (k === 'trafo') { AKT.art('aus'); AKT.n2(DEF.N2); } if (k === 'fern') Z.werk.U = DEF.U;
    zSichern(); A.blattNeu?.(); }
  ZS_EL.onclick = e => { const b = e.target.closest('[data-r]'); if (b) zuruecksetzen(b.dataset.r); };

  /* ================= Griffe der vier Orte ================= */
  const inW = (g, x, y, z) => [g.position.x + x, y, g.position.z + z], inB = (x, y, z) => BERG.G.localToWorld(new THREE.Vector3(x, y, z)).toArray();
  /* Lok am blauen Punkt waagerecht ziehen oder mit Pfeiltasten schieben */
  { const g = griff('spule', ['L', 'Lok ziehen'], () => inW(GS.g, Z.spule.x + (handy() ? 0.55 : 0.8), 1.75, 0.95), () => {}, { id: 'lok', aria: 'Lok über die Spule ziehen: ziehen oder Pfeiltasten links und rechts' });
    let zieh = null; const ebene = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(SPULE.z + 0.95)), ray = new THREE.Raycaster(), p = new THREE.Vector2(), hit = new THREE.Vector3();
    const xBei = e => { const r = canvas.getBoundingClientRect(); p.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(p, cam); return ray.ray.intersectPlane(ebene, hit) ? hit.x - SPULE.x : null; };
    g.el.style.touchAction = 'none';
    g.el.addEventListener('pointerdown', e => { if (!bedien('spule', () => {}, { ohneBlatt: true })) return; const x = xBei(e); if (x == null) return; zieh = { id: e.pointerId, d: Z.spule.x - x }; Z.spule.zieh = true; g.el.setPointerCapture?.(e.pointerId); e.preventDefault(); });
    g.el.addEventListener('pointermove', e => { if (!zieh || zieh.id !== e.pointerId) return; const x = xBei(e); if (x != null) AKT.schieben(x + zieh.d); });
    ['pointerup', 'pointercancel'].forEach(ev => g.el.addEventListener(ev, () => { if (zieh) blattAuf(); zieh = null; Z.spule.zieh = false; }));
    g.el.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); bedien('spule', () => AKT.schieben(Z.spule.ziel + (e.key === 'ArrowLeft' ? -0.1 : 0.1))); }); }
  griff('bremse', ['W', 'Wagen loslassen'], () => inW(GB.g, (Z.bremse.lauf ? Z.bremse.lauf.s : anlauf(Z.bremse.v0).s0) - 4, 2.6 + (Z.bremse.lauf ? 0 : 0.5), 1.4), () => AKT.loslassen(), { id: 'los', wenn: () => !Z.bremse.lauf || Z.bremse.lauf.fertig });
  griff('bremse', ['M', 'Magnetpaar aus- oder einfahren'], () => inW(GB.g, 1.1, 0.25, 1.95), () => AKT.paare((Z.bremse.n + 1) % (M.N_MAG + 1)), { id: 'paar', wenn: () => !Z.bremse.lauf || Z.bremse.lauf.fertig });
  griff('lok', ['S', 'Strom umpolen'], () => inB(MA.x + 0.95, MA.y - 0.66, 1.06), () => AKT.strom(Z.lok.an ? -Z.lok.richtung : Z.lok.richtung), { id: 'strom', wenn: () => modusLok() === 'motor' });
  griff('lok', ['P', 'Magnetpole tauschen'], () => inB(MA.x - 1.42, MA.y + 0.46, 0.2), () => AKT.pole(-Z.lok.pole), { id: 'pole', wenn: () => modusLok() === 'motor' });
  griff('lok', ['K', 'Stromkreis schließen oder öffnen'], () => inB(MA.x + 0.95, MA.y - 0.66, 1.06), () => AKT.kreis(!Z.lok.zu), { id: 'kreis', wenn: () => modusLok() === 'generator' });
  griff('werk', ['U', 'Spannung umschalten'], () => inW(GT.g, -3.0, 2.0, 0.6), () => AKT.art(!Z.werk.an ? 'gleich' : Z.werk.art === 'gleich' ? 'wechsel' : 'aus'), { id: 'art', wenn: () => rahmenJetzt === 'werk' });
  griff('werk', ['U', 'Spannung der Fernleitung umschalten'], () => TAL.kw, () => AKT.fernU(M.U_FERN[(M.U_FERN.indexOf(Z.werk.U) + 1) % 3]), { id: 'fern', wenn: () => rahmenJetzt === 'fern' });

  /* ================= Schilder an Kräften, Messwert in der Szene, gemessener Abschnitt leuchtet ================= */
  const pfl = (k, anker, wenn) => schild('', anker, null, { tag: 'span', cls: 'pfl', prio: 2, wenn });
  const PFL = { kraft: pfl('kraft', () => inW(GB.g, (GB.kraft.spitze?.[0] ?? 0) + 0.3, 1.45, 1.5), () => Z.ansicht === 'bremse' && !flug && GB.kraft.visible) };
  const pflText = (k, t) => { const e = PFL[k].el; if (e.textContent !== t) e.textContent = t; };
  const hlM = new THREE.MeshBasicMaterial({ color: F.lila, transparent: true, opacity: 0.3, depthWrite: false }); const hl = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), hlM); hl.visible = false; scene.add(hl);
  const mwS = schild('', () => mwAnker, null, { tag: 'span', cls: 'mw zr', prio: 2, wenn: () => !!mwText && !flug && Z.ansicht !== 'totale' }); let mwText = '', mwAnker = [0, 0, 0];
  const messSzene = (t, anker) => { mwAnker = anker; if (t === mwText) return; mwText = t; mwS.el.innerHTML = t ? 'Messgerät<b>' + t + '</b>' : ''; };

  /* ================= Start: Der Nachtzug fährt aus dem Tunnel ein (7 s, überspringbar), dann leuchten die Orte nacheinander auf ================= */
  let startflug = false;
  function startFlug(fertig) { const b = BLICK.totale(), ziel = new THREE.Vector3(...b[1]), p1 = new THREE.Vector3(...b[0]), glanz = H.tunnel.glanz.material, mat0 = H.tunnel.mat.color.clone();
    const ende = () => { startflug = false; flug = false; ctl.enabled = true; for (const q in ORTE) leuchtOrt[q] = false; H.zugSetzen(ZUG_S); H.zugFleck.visible = true; glanz.opacity = 0; H.tunnel.mat.color.copy(mat0); schatten(); cam.position.copy(p1); ctl.target.copy(ziel); panBasis.copy(ziel); grenzen('totale'); ctl.update(); fertig(); };
    cam.fov = fovFuer('totale'); cam.updateProjectionMatrix(); if (RM) { setTimeout(ende, 30); return () => {}; }
    startflug = true; flug = true; ctl.enabled = false; H.zugFleck.visible = false;
    const p0 = p1.clone().add(new THREE.Vector3(handy() ? 20 : 16, -6, -26)), z0 = new THREE.Vector3(handy() ? 34 : 30, 9, -4), s0 = S_PORTAL + 5, licht = new THREE.Color(0xffe0a0);
    const tw = { t: 0, dur: 7, fn: e => { const k = ease(cl((e - 0.12) / 0.88, 0, 1)), f = cl((e - 0.08) / 0.8, 0, 1), s = lerp(s0, ZUG_S, 1 - Math.pow(1 - f, 2)); H.zugSetzen(s); schatten(); if (f >= 1) H.zugFleck.visible = true;
      const g = s > S_PORTAL - 40 ? cl(1 - (S_PORTAL - s) / 40, 0, 1) : 0; glanz.opacity = 0.9 * g * cl(e / 0.05, 0, 1); H.tunnel.mat.color.copy(mat0).lerp(licht, 0.6 * g);
      cam.position.lerpVectors(p0, p1, k); ctl.target.lerpVectors(z0, ziel, k); cam.lookAt(ctl.target);
      const o = e < 0.62 ? null : ['spule', 'bremse', 'lok', 'werk'][Math.min(3, Math.floor((e - 0.62) / 0.09))]; for (const q in ORTE) leuchtOrt[q] = q === o && e < 0.985; }, done: ende };
    tw.fn(0); tweens.push(tw);
    return () => { const i = tweens.indexOf(tw); if (i < 0) return; tweens.splice(i, 1); tw.fn(1); ende(); }; }

  /* ================= Aufträge im Blatt: nur der aktuelle Auftrag ist aufgeklappt; vorn die Vermutung, solange sie fehlt ================= */
  function naechster() { const hier = ORT_NAMEN[offen] ? offen : ORT_NAMEN[Z.ansicht] ? Z.ansicht : null;
    if (hier) { const f = fokusVon(hier); if (f && !SP.erl[f]) return { ort: hier, auftrag: f }; }
    const n = AUFTR.find(a => !SP.erl[a.id] && frei(a)); return n ? { ort: hier || n.ort, auftrag: n.id } : null; }
  /* Beginnt an einem Ort ein anderer Auftrag, stellt die Welt den Aufbau dafür bereit: kein Auftrag darf von Resten des vorigen blockiert sein */
  const begonnen = {};
  function auftragBeginn(ort, id) { if (!id || begonnen[ort] === id) return; begonnen[ort] = id;
    if (ort === 'spule') { const s = Z.spule; if (s.signal === 'schutz') { s.signal = 'frei'; s.uhr.length = 0; } }
    if (id === 'wohin' && !SP.erl.wohin) { const B = Z.bremse, schief = B.geneigt; B.lauf = null; Object.assign(B, { geneigt: false, v0: DEF.v0, platte: 'cu', n: SP.erl.sanft ? 4 : 3 }); zSichern(); if (schief) A.notiz('Das Gleis ist wieder eben.'); }
    if (id === 'platte' && !SP.erl.platte && Z.bremse.geneigt) { const B = Z.bremse; B.lauf = null; B.geneigt = false; zSichern(); A.notiz('Das Gleis ist wieder eben.'); }
    A.blattNeu?.(); }
  let einKey = '';
  function einbinden(immer) { const st = $('#st'); if (!offen || !ORT_NAMEN[offen] || st.hidden) { st.classList.remove('or-wartet'); return; }
    const fok = fokusVon(offen); const key = offen + '|' + fok + '|' + AUFTR.map(a => stufe(SP, a.id)).join('') + '|' + (vermutung ? 1 : 0) + offen12();
    auftragBeginn(offen, fok);
    if (!immer && key === einKey) return; einKey = key; let vZeigen = false;
    for (const w of st.querySelectorAll('.or-auftrag')) { const id = w.dataset.auftrag, a = AUFTR.find(x => x.id === id), st0 = stufe(SP, id), akt = id === fok || (!fok && a === AUFTR.filter(x => x.ort === offen && frei(x)).slice(-1)[0]);
      w.classList.toggle('or-akt', akt); w.classList.toggle('or-zu', !akt); w.classList.toggle('or-fertig', st0 >= 3);
      const k = w.querySelector('.or-kopf'); k.setAttribute('aria-expanded', akt ? 'true' : 'false');
      const kh = '<span class="or-k-t"><b>' + a.nr + ' · ' + a.titel + '</b>' + (st0 === 0 && !VERM[id] ? '' : OR.dreischritt(st0)) + '</span>' + (akt ? '' : '<span class="or-k-auf">' + (!frei(a) ? 'öffnet nach ' + SCHWELLE + ' Aufträgen' : st0 >= 3 ? 'erledigt' : st0 > 0 ? 'angefangen' : 'noch offen') + '</span>');
      if (k.innerHTML !== kh) k.innerHTML = kh;
      if (akt && st0 === 0 && VERM[id]) { vZeigen = true; const ob = st.querySelector('.or-oben'); if (ob.dataset.auftrag !== id || !ob.firstChild) { ob.dataset.auftrag = id; const V = VERM[id];
        ob.innerHTML = '<div class="or-verm"><p class="or-k-t"><b>' + a.nr + ' · ' + a.titel + '</b>' + OR.dreischritt(0) + '</p><p class="fq-t">' + V.frage + '</p>' + V.o.map((t, i) => '<button type="button" class="fq-o" data-i="' + i + '">' + t + '</button>').join('') + '<p class="mini">Danach probierst du es selbst aus. Danebenliegen ist erlaubt.</p></div>'; } } }
    if (!vZeigen) { const ob = st.querySelector('.or-oben'); if (ob) { ob.innerHTML = ''; delete ob.dataset.auftrag; } }
    { const p = st.querySelector('.ort-satz'); if (p) p.hidden = !vZeigen; }   /* der Ortssatz steht nur beim Ankommen da */
    st.classList.toggle('or-wartet', vZeigen); }
  A.fokusSetzen = id => { const a = AUFTR.find(x => x.id === id); if (!a) return; FOKUS[a.ort] = id; einbinden(true); OR?.auffrischen(); };

  /* ================= Hinführen: Kamera fährt zum Ort, das Blatt zeigt den Auftrag, das Bedienelement leuchtet kurz auf ================= */
  const gEl = id => { const g = GRIFFE.find(x => x.id === id); return g && g.el.style.display !== 'none' ? g.el : null; };
  function zielFuer(a, st) { const w = $('#st .or-auftrag[data-auftrag="' + a.id + '"]'), bl = sel => w?.querySelector(sel);
    if (st === 0) return $('#st .or-verm') || bl('textarea') || w;
    if (st >= 2) return w?.querySelector('.erk .fq:not(:has(.fq-o.r)), .erk .fq') || w;
    const X = SP.a, s = X.spule || {}, br = X.bremse || {}, l = X.lok || {}, wk = X.werk || {};
    const z = { park: () => s.geschoben ? bl('.b-rollen') : bl('.b-lage'), relais: () => (s.mess || []).length ? bl('.b-n, .sl') : bl('.b-p10'), wechsel: () => s.normal && s.um ? bl('.b-zeit') : s.normal ? bl('.b-pol') : bl('.b-fahr'),
      platte: () => (br.fahrten || []).length ? bl('.b-platte') : bl('.b-los'), sanft: () => bl('.b-n'), wohin: () => br.dTAbgabe == null ? bl('.zf') : bl('.b-los'),
      motor: () => bl('.b-strom'), generator: () => Z.lok.tal ? bl('.b-kreis') : bl('.b-tal'), bilanz: () => l.pAbgabe == null ? bl('.zf') : l.berg ? bl('.b-talf') : bl('.b-berg'),
      trafo: () => wk.gleich && wk.wechsel ? (wk.n2Ok ? bl('.b-n2') : bl('.zf')) : bl('.b-art'), hochspannung: () => M.U_FERN.every(u => (wk.u || {})[u]) ? bl('.zf') : bl('.b-u'), leitung: () => bl('textarea') }[a.id];
    return z?.() || w; }
  function hinfuehren(id, st) { const a = AUFTR.find(x => x.id === id); if (!a) return; FOKUS[a.ort] = id; const weit = Z.ansicht !== a.ort;
    if (offen !== a.ort) oeffne(a.ort); else if (weit) geheZu(a.ort); else fokusNeu(a.ort);
    blattZeigen(); einbinden(true); uebersichtAuffrischen();
    setTimeout(() => OR.leuchte(zielFuer(a, stufe(SP, id))), weit && !RM ? 1800 : 80); }
  /* Hinweis der Welt: sachlicher Satz ohne Flou, in derselben Schrift oben im Blatt */
  A.notiz = t => { const ui = $('#ui'); const ziel = !$('#st').hidden ? $('#st') : $('#ueb'); let n = ziel.querySelector('.notiz'); if (!n) { n = document.createElement('p'); n.className = 'notiz'; n.setAttribute('role', 'status'); (ziel.querySelector('.st-kopf') || ziel.firstElementChild).after(n); }
    n.textContent = t; clearTimeout(n._t); n._t = setTimeout(() => n.remove(), 12000); if (ui.classList.contains('zu')) blattZeigen(); };

  /* ================= Tippen auf Orte in der Szene (Totale) ================= */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); const PICK = [];
  const pickBox = (k, x, y, z, w, h, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(x, y, z); b.userData.ort = k; scene.add(b); PICK.push(b); };
  pickBox('spule', SPULE.x, 2, SPULE.z, 18, 6, 6); pickBox('bremse', BREMSE.x - 6, 1.6, BREMSE.z, 28, 5, 5); pickBox('lok', 1, 2.6, 0, 12, 5.4, 4); pickBox('werk', WERK.x, 3, WERK.z + 3, 16, 8, 14);
  let druck = null;
  canvas.addEventListener('pointerdown', e => { druck = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => { if (!druck) return; const d = Math.hypot(e.clientX - druck.x, e.clientY - druck.y);
    if (d < 8 && performance.now() - druck.t < 600) { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
      if (polAktiv()?.tippe?.(e.clientX, e.clientY, cam, canvas, SZENE[bild])) { druck = null; return; }
      if (Z.ansicht === 'totale') { const hit = ray.intersectObjects(PICK, false)[0]; if (hit) oeffne(hit.object.userData.ort); } } druck = null; });

  const polAktiv = () => Z.ansicht === 'totale' ? null : bild === 'welt' ? polW : bild === 'berg' ? polB : null;

  /* ================= Größe ================= */
  function groesse() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = fovFuer(Z.ansicht); cam.updateProjectionMatrix(); versatz(); }
  addEventListener('resize', () => { groesse(); if (!flug) { const b = BLICK[rahmenJetzt](); cam.position.set(...b[0]); ctl.target.set(...b[1]); panBasis.set(...b[1]); grenzen(rahmenJetzt); ctl.update(); } });

  /* ================= Ablauf je Bild ================= */
  let zeit = 0; const _p = new THREE.Vector3(); const kurz = (P, t) => { while (P.length > 2 && P[0][0] < t - 8) P.shift(); };

  /* ---------- Gleisspule: Die Spannung wird in jedem Schritt aus Lage und Tempo der Lok berechnet, von Hand wie bei der Fahrt */
  function spuleSchritt(dt) { const s = Z.spule, a = S('spule'), x0 = s.x;
    const merk = () => { s.uhr.push([s.zeit, s.U]); kurz(s.uhr, s.zeit); };
    if (s.lauf) { const l = s.lauf, v = M.ms(l.v), n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n / l.langsam; for (let i = 0; i < n && l.t < l.T; i++) { l.t += h; s.zeit += h; s.x = Math.min(M.X_FAHRT, -M.X_FAHRT + v * l.t); s.U = M.uSpule(s.x, v, s.N, s.pol); merk();
        if (Math.abs(s.U) > M.U_SCHUTZ) s.signal = 'schutz'; else if (Math.abs(s.U) >= M.U_RELAIS && s.signal !== 'schutz') s.signal = 'erkannt'; }
      if (l.t >= l.T) { s.x = s.ziel = M.X_FAHRT; s.U = 0; s.lauf = null; const u = M.uAnzeige(s.N, l.v); a.mess = a.mess || []; a.mess.push({ v: l.v, N: s.N, u, pol: s.pol }); if (a.mess.length > 40) a.mess.shift(); a.gerollt = 1; if (l.v === 20) a[s.pol > 0 ? 'normal' : 'um'] = 1;
        s.signal = M.schutz(u) ? 'schutz' : M.schaltet(u) ? 'erkannt' : 'frei'; s.rotT = 0; sichern(); A.blattNeu?.(); einbinden(); } }
    else if (!s.stand) { const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { let x = s.x + (s.ziel - s.x) * (1 - Math.exp(-h / 0.12)); if (Math.abs(s.ziel - x) < 0.0008) x = s.ziel; const v = (x - s.x) / h; s.x = x; s.U = M.uSpule(x, v, s.N, s.pol); if (Math.abs(s.U) < 0.0005) s.U = 0; s.zeit += h; merk();
        if (!a.geschoben && Math.abs(s.U) >= 0.05) { a.geschoben = 1; sichern(); A.blattNeu?.(); }
        s.still = Math.abs(x) <= 0.05 && Math.abs(v) < 0.005 ? s.still + h : 0; if (!a.geparkt && s.still >= 1.5) { a.geparkt = 1; sichern(); A.blattNeu?.(); }
        if (Math.abs(s.U) >= M.U_RELAIS && s.signal !== 'schutz') { s.signal = 'erkannt'; s.rotT = 0; } }
      if (s.signal === 'erkannt') { s.rotT += dt; if (s.rotT > 6) { s.signal = 'frei'; A.blattNeu?.(); } } }
    if (Z.ansicht === 'spule' || x0 !== s.x) { GS.setze({ x: s.x, U: s.U, N: s.N, pol: s.pol, feld: s.feld && Z.ansicht === 'spule', signal: s.signal }, dt); if (x0 !== s.x) schatten(); }
    if (Z.ansicht === 'spule') { hl.visible = true; hl.scale.set(0.86, 0.03, 0.8); hl.position.set(SPULE.x, 0.075, SPULE.z + 0.02); messSzene('U = ' + M.mit(M.r2(s.U), 2, 'V'), handy() ? inW(GS.g, -0.8, 2.62, 0) : inW(GS.g, -1.25, 0.28, 0.9)); } }

  /* Auftrag 6: Warum zählt diese Fahrt nicht? null = sie zählt */
  const wohinFehlt = (l, a) => a.dTAbgabe == null ? 'Schätze zuerst, wie viel wärmer die Platte wird. Dann lass den Wagen noch einmal los.' : l.platte !== 'cu' ? 'Diese Fahrt zählt noch nicht: Nimm die volle Kupferplatte, für sie hast du geschätzt.'
    : l.geneigt || l.v0 !== 3 ? 'Diese Fahrt zählt noch nicht: Das Gleis soll eben sein und der Wagen mit 3,0 m/s anrollen.' : l.n < N_WARM ? 'Der Wagen ist noch zu flott. Fahr mehr Magnetpaare aus.' : null;
  /* ---------- Bremsgleis: Rampe hinunter (Energieerhaltung), dann Bremskraft aus Magnetpaaren, Platte und Tempo */
  function bremseSchritt(dt) { const B = Z.bremse, l = B.lauf, a = S('bremse'); let feder = 0, F = 0;
    if (l) { if (!l.fertig) { l.t += dt;
        if (l.phase === 'anlauf') { const s = l.an.bei(Math.min(l.t, l.an.T)); l.v = cl((s - l.s) / dt, 0, l.v0); l.s = s; if (l.t >= l.an.T) { l.phase = 'mag'; l.v = l.v0; l.P = [[0, l.v0]]; } }
        else { const z = l.z; M.bremsSchritt(z, dt); l.s = z.s; l.v = z.v; F = z.F; if (z.s - l.P[l.P.length - 1][0] > 0.05) l.P.push([z.s, z.v]);
          if (B.stroeme && !a.stroeme && M.PLATTEN[l.platte].faktor > 0 && z.F < -50) { a.stroeme = 1; sichern(); A.blattNeu?.(); }
          l.kr = M.kriecht(z) ? l.kr + dt : 0; if (l.kr >= 2 && !a.kriech) { a.kriech = 1; sichern(); A.blattNeu?.(); }
          if (z.fertig) { l.fertig = true; l.P.push([z.s, z.v]); a.fahrten = a.fahrten || []; a.fahrten.push({ platte: l.platte, n: l.n, v0: l.v0, geneigt: l.geneigt, v: M.r2(z.v), steht: z.steht, s: M.r1(z.s) }); if (a.fahrten.length > 40) a.fahrten.shift();
            if (fokusVon('bremse') === 'wohin') { const warum = wohinFehlt(l, a); if (!warum) a.warm = { n: l.n, v0: l.v0 }; else if (!a.warm) A.notiz(warum); } sichern(); A.blattNeu?.(); einbinden(); } } schatten(); }
      else if (l.z.angekommen && l.nach < 1.6) { l.nach += dt; feder = l.z.v * 0.1 * Math.exp(-l.nach * 3) * Math.sin(Math.min(Math.PI, l.nach * 8)); schatten(); } }
    if (Z.ansicht === 'bremse' || (l && !l.fertig) || GB.neu !== [B.n, B.platte, B.v0, B.geneigt].join()) { GB.neu = [B.n, B.platte, B.v0, B.geneigt].join(); const s = l ? l.s : anlauf(B.v0).s0;
      GB.setze({ s, v: l && !l.fertig && l.phase === 'mag' ? l.v : 0, n: B.n, platte: B.platte, F, stroeme: B.stroeme, feder, ruhig: RM, dT: fokusVon('bremse') === 'wohin' && SP.v.wohin != null ? l ? M.erwaermung(l.z.eBrems, l.platte) : 0 : null }, dt); GB.g.rotation.z = B.geneigt ? -M.NEIGUNG * Math.PI / 180 : 0; GB.g.position.y = B.geneigt ? 0.1 : 0; }
    if (GB.kraft.visible) pflText('kraft', 'Bremskraft ' + M.mit(M.r0(Math.abs(F)), 0, 'N'));
    if (Z.ansicht === 'bremse') { hl.visible = B.n > 0; hl.scale.set(M.N_MAG * M.D_MAG + 0.2, 0.03, 1.12); hl.position.set(BREMSE.x + M.N_MAG * M.D_MAG / 2 - 0.05, 0.105, BREMSE.z + 1.41);
      messSzene(!l ? '' : fokusVon('bremse') === 'wohin' && l.phase === 'mag' ? 'ΔT = ' + M.mit(M.r2(M.erwaermung(l.z.eBrems, l.platte)), 2, 'K') : 'v = ' + M.mit(M.r2(l.v), 2, 'm/s'), rahmenJetzt === 'bremseNah' ? inW(GB.g, 1.1, -0.15, 2.3) : inW(GB.g, 1.1, -0.2, 3.6)); } }

  /* ---------- Lok: Motor (Kräfte auf die Schleife), Talfahrt (Generator), Bilanzfahrt */
  let gPhi = 0;
  function lokSchritt(dt) { const L = Z.lok, a = S('lok'), mo = modusLok(); if (Z.ansicht !== 'lok') return; const B = { phi: 0, I: 0, pole: L.pole, komm: L.komm, v: 0, netz: 0, neigung: 0, klotz: 0, ruhig: RM, ganz: rahmenJetzt === 'lokGanz', offen: false };
    if (mo === 'motor') { const I = L.an ? L.I * L.richtung : 0, p0 = L.m.phi, w0 = L.m.w; M.motorSchritt(L.m, I, L.pole, L.komm, dt);
      if (Math.sign(w0) !== Math.sign(L.m.w)) L.dreh = 0; L.dreh += L.m.phi - p0; a.dreh = a.dreh || {}; const k = L.richtung + '|' + L.pole;
      if (L.an && L.komm && Math.abs(L.dreh) >= 2 * Math.PI && Math.sign(L.m.w) === M.drehsinn(I, L.pole) && !a.dreh[k]) { a.dreh[k] = Math.sign(L.m.w); sichern(); A.blattNeu?.(); }
      L.ruht = L.an && !L.komm && Math.abs(L.m.w) < 0.05 ? L.ruht + dt : 0; if (L.ruht >= 1 && !a.ohneKomm) { a.ohneKomm = 1; sichern(); A.blattNeu?.(); }
      Object.assign(B, { phi: L.m.phi, I: M.stromSchleife(I, L.m.phi, L.komm), v: L.m.w / 3 * 1.25, netz: L.an ? 0.12 + 0.2 * L.I / M.I_MAX : 0, offen: !L.an }); messSzene('F = ' + M.mit(M.r0(Math.abs(M.kraftSeite(I, 1, 1)[1])), 0, 'N'), inB(MA.x - 1.2, MA.y + 1.2, 0)); }
    else if (mo === 'generator') { const l = L.tal; let v = 0; if (l && !l.fertig) { const z = l.z, I = L.zu ? L.Ib : 0; M.talSchritt(z, I, dt * FAHR_RAFF); v = z.v;
          if (!L.zu) { L.offenT += dt * FAHR_RAFF; if (L.offenT >= 5 && !a.offen) { a.offen = 1; sichern(); A.blattNeu?.(); } }
          L.halte = L.zu && I > 0 && z.Fk === 0 && Math.abs(M.r1(M.kmh(z.v)) - 70) <= 2 ? L.halte + dt * FAHR_RAFF : 0; if (L.halte >= 20 && !a.halt) { a.halt = 1; sichern(); A.blattNeu?.(); }
          if (z.s >= M.STRECKE || z.v < 0.05) { l.fertig = true; } }
        const w = v / GEN_LANGSAM / 1.25 * 3;   /* Bild: Rad 1,25 m, Zahnräder 14 und 42 Zähne; das Diagramm im Blatt rechnet mit UEBER */ gPhi += w * dt; const Ib = L.zu ? M.iWirklich(L.Ib, v) : 0; Object.assign(B, { phi: gPhi, I: v > 0 ? Math.sign(M.genStromSeite(Math.max(w, 0.01), L.pole, gPhi, 1)) * Math.abs(Math.cos(gPhi)) * Ib / M.I_GENMAX * M.I_MAX : 0, v: v / GEN_LANGSAM, netz: -(L.zu ? M.pNetz(L.Ib, v) : 0) / 2.2e6, neigung: -5, klotz: l && !l.fertig ? cl(l.z.Fk / 90000, 0, 1) : 0, komm: false, offen: !L.zu });
        messSzene(l ? 'v = ' + M.mit(M.r1(M.kmh(l.z.v)), 1, 'km/h') : '', inB(MA.x - 1.2, MA.y + 1.2, 0)); }
    else { const f = L.fahrt, berg = !f || f.richtung === 'berg'; let v = 0; if (f && !f.fertig) { f.s = Math.min(M.STRECKE, f.s + M.STRECKE / FAHRT_S * dt); v = 2.6; if (f.s >= M.STRECKE) { f.fertig = true; a[f.richtung] = 1; sichern(); A.blattNeu?.(); einbinden(); } }
        const w = v / 1.25 * 3; gPhi += w * dt; const q = v ? 1 : 0; Object.assign(B, { phi: gPhi, v, komm: berg, neigung: berg ? 5 : -5, netz: q * (berg ? 1 : -0.45), I: !q ? 0 : berg ? M.stromSchleife(260 * L.pole, gPhi, true) : Math.sign(M.genStromSeite(w, L.pole, gPhi, 1)) * Math.abs(Math.cos(gPhi)) * 220 });
        messSzene(f ? 'E = ' + M.mit(M.r0(M.kWh(M.fahrtEnergie(f.richtung, f.s).netz)), 0, 'kWh') : '', inB(MA.x - 1.2, MA.y + 1.2, 0)); }
    BERG.himmel.U.uT.value = zeit; BERG.setze(B, dt); }

  /* ---------- Umspannwerk: Das Feld im Kern folgt der Spannung, U₂ entsteht aus seiner Änderung. Fernleitung: Verlust aus I = P : U */
  function werkSchritt(dt) { const w = Z.werk, a = S('werk'); if (Z.ansicht !== 'werk') { if (!GT.da) { GT.da = 1; GT.setze({ N2: w.N2, art: 'wechsel', an: false, phi: 0, u2: 0, i1: 0 }, dt); } return; }
    if (rahmenJetzt === 'fern') { const f = M.fern(w.U); TAL.setze({ anteil: f.anteil }, dt); messSzene('I = ' + M.mit(f.I, f.I < 100 ? 1 : 0, 'A'), TAL.mw); return; }
    if (w.an && w.art === 'wechsel') { w.wt += 2 * Math.PI * M.F_BAHN / M.LANGSAM * dt; Object.assign(w, M.wechsel(w.wt)); w.anT += dt; if (w.anT >= 2 && !a.wechsel) { a.wechsel = 1; sichern(); A.blattNeu?.(); } if (Math.abs(M.u2Eff(w.N2) - M.U_ZIEL) < 0.5 && !a.ziel && w.anT >= 0.5) { a.ziel = 1; sichern(); A.blattNeu?.(); } }
    else { M.gleichSchritt(w, w.an, dt); if (Math.abs(w.phi) < 0.004 && !w.an) { w.phi = 0; w.dphi = 0; } if (w.an) { w.steht = Math.abs(w.dphi) < 0.03 ? w.steht + dt : 0; if (w.steht >= 1 && !a.gleich) { a.gleich = 1; sichern(); A.blattNeu?.(); } } }
    w.zeit += dt; const u1 = w.an ? w.u1 : 0; w.uhr.push([w.zeit, u1, w.phi, w.dphi]); kurz(w.uhr, w.zeit);
    GT.setze({ N2: w.N2, art: w.art, an: w.an, phi: w.phi, u2: w.dphi, i1: w.art === 'wechsel' ? u1 : w.phi }, dt);
    hl.visible = false; messSzene('U₂ = ' + M.mit(M.r1((w.an ? M.u2Eff(w.N2, w.art) : 0) / 1000), 1, 'kV'), handy() ? inW(GT.g, 0, -0.45, 1.2) : inW(GT.g, 2.9, 0.75, 0.9)); }

  /* In der Totalen stehen die Aufbauten still: je Material verschmolzen gezeichnet (spart rund 100 Zeichenaufrufe) */
  const RUHE = [GS, GB].map(D => ({ D, m: null }));
  function ruhebilder() { for (const R of RUHE) { const soll = Z.ansicht === 'totale' && !Z.bremse.lauf?.rollt && !Z.spule.lauf; if (soll === !!R.m) continue;
      if (!soll) { R.m.traverse(o => o.geometry?.dispose()); scene.remove(R.m); R.m = null; R.D.g.visible = true; continue; }
      const S = sammler(), g = R.D.g; g.updateMatrixWorld(true); const geh = o => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.material.transparent) S.add(o.geometry, o.material, o.matrixWorld); o.children.forEach(geh); }; geh(g);
      R.m = new THREE.Group(); S.fertig(R.m, { schatten: true }); scene.add(R.m); g.visible = false; schatten(); } }

  function schritt(dt, dtE) { if (!(dt > 0)) return; if (Z.bremse.lauf) Z.bremse.lauf.rollt = !Z.bremse.lauf.fertig; zeit += dt; if (bild === 'welt') weltSchritt(H, zeit, dt, RM); lichtSetzen(RM ? 1 : 1 - Math.exp(-dt * 3));
    if (Z.ansicht === 'totale') { hl.visible = false; messSzene('', [0, 0, 0]); }
    spuleSchritt(dtE); bremseSchritt(dtE); lokSchritt(dtE); werkSchritt(dtE); ruhebilder();
    const pa = startflug ? null : polAktiv(); for (const p of pol) { p.gruppe.visible = p === pa; if (p === pa || p.war) p.update(zeit, dt, cam, innerWidth, innerHeight, { weit: 60, ruhig: RM }); p.war = p === pa; }
    blatt?.(dtE); }


  /* Schilder und Griffe projizieren; ausblenden unter Bedienfeldern, Überlappung vermeiden */
  const mass = el => { const t = el.textContent; if (el._t !== t || !el._w) { el._t = t; el._w = el.offsetWidth; el._h = el.offsetHeight; } return [el._w, el._h]; };
  function schilder() { const r = canvas.getBoundingClientRect(), uiR = blattIstZu() ? null : $('#ui').getBoundingClientRect(), barR = $('#bar').getBoundingClientRect(), zR = $('#ui-lasche').getBoundingClientRect(), pR = $('#pan').getBoundingClientRect();
    const belegt = []; const frei = (x, y, w, hh) => !belegt.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + hh > b[1]);
    const weg = [uiR, barR, zR, pR, ...(OR ? OR.hindernisse() : [])]; const imWeg = (x, y, w, hh) => weg.some(q => q && q.width > 0 && x < q.right && x + w > q.left && y < q.bottom && y + hh > q.top);
    const sortiert = SCHILDER.slice().sort((a, b) => b.prio - a.prio);
    for (const o of sortiert) { let vis = o.wenn(); const op = o.el.classList.contains('op');
      if (op) { const k = Object.keys(ORTE).find(q => ORTE[q].s === o); vis = vis && (Z.ansicht === 'totale' || startflug); o.el.classList.toggle('besucht', !!SP.besucht[k]); o.el.classList.toggle('leuchtet', !!leuchtOrt[k]); }
      if (vis) { _p.set(...o.anker()).project(cam); vis = _p.z < 1 && Math.abs(_p.x) < 1.05 && Math.abs(_p.y) < 1.05; }
      if (!vis) { o.el.style.display = 'none'; if (o.fl) o.fl.style.display = 'none'; continue; } o.el.style.display = '';
      const [w, hh] = mass(o.el), gr = o.el.classList.contains('gr'), ax = (_p.x + 1) / 2 * r.width, ay = (1 - _p.y) / 2 * r.height;
      /* ziel: Griff steht an einem eigenen Platz, die Leitlinie führt zum Anker */
      let bx = ax, by = ay; if (o.ziel && !gr) { _p.set(...o.ziel()).project(cam); if (_p.z < 1) { bx = (_p.x + 1) / 2 * r.width; by = (1 - _p.y) / 2 * r.height; } }
      const lx0 = bx - (op ? 22 : w / 2), ly0 = by - (gr ? 22 : op ? 22 : hh + 8);
      const lw = 0, ext = 0;   /* Griffe: dezenter blauer Schein direkt am Ding, Name nur bei Hover/Fokus */
      const hoch = hh, geht = (x, y) => !imWeg(x - ext, y, w + 2 * ext, hoch) && x - ext >= 2 && x + w + ext <= r.width - 2 && y >= 2 && y + hoch <= r.height - 2 && frei(x - ext, y, w + 2 * ext, hoch);
      const VS = op ? [[40, -6], [-w - 40, -6], [40, -40], [-w - 40, -40], [22 - w / 2, 56], [22 - w / 2, -62], [22 - w, 56], [0, 56], [0, 0]] : gr ? [[0, 0], [24, 0], [-24, 0], [0, -24], [0, 24]]
        : o.el.classList.contains('mw') ? [[0, 0], [w / 2 + 40, 0], [-w / 2 - 40, 0], [w / 2 + 40, 40], [-w / 2 - 40, 40], [0, -hh - 30], [w / 2 + 40, -40], [-w / 2 - 40, -40]] : [[0, 0], [0, -hh - 6], [0, hh + 6]];
      const v = VS.find(([dx, dy]) => geht(lx0 + dx, ly0 + dy)); const fl = linie(o);
      if (!v) { o.el.style.display = 'none'; fl.style.display = 'none'; continue; }
      const lx = lx0 + v[0], ly = ly0 + v[1]; o.el.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly.toFixed(0) + 'px)'; belegt.push([lx - ext - 4, ly - 4, w + 2 * ext + 8, hoch + 8]);
      if (!gr && (v[0] || v[1] || o.ziel) && (op || o.el.classList.contains('mw'))) { const mx = lx + (op ? 22 : w / 2), my = ly + (gr ? 22 : op ? 22 : hh / 2), L = Math.hypot(mx - ax, my - ay);
        fl.style.display = ''; fl.style.width = L.toFixed(0) + 'px'; fl.style.transform = 'translate(' + ax.toFixed(0) + 'px,' + ay.toFixed(0) + 'px) rotate(' + Math.atan2(my - ay, mx - ax).toFixed(3) + 'rad)'; }
      else fl.style.display = 'none'; } }
  function linie(o) { if (!o.fl) { o.fl = document.createElement('i'); o.fl.className = 'fl'; o.fl.setAttribute('aria-hidden', 'true'); labels.insertBefore(o.fl, labels.firstChild); } if (o.el.style.display === 'none') o.fl.style.display = 'none'; return o.fl; }

  /* Kamera: Tweens, sehr langsame Drift in der Totalen, Grenzen */
  const XA = new THREE.Vector3(0, 1, 0); let drift = 0;
  function kamera(dt, dtE = dt) { blendeSchritt(dtE); for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += Math.min(dtE, 0.1); const e = Math.min(1, t.t / t.dur); t.fn(e); if (e >= 1) { tweens.splice(i, 1); t.done?.(); } }
    const ruhe = performance.now() - letzteEingabe;
    if (!flug && Z.ansicht === 'totale' && !RM && ruhe > 4000) { drift += dt; const w = Math.sin(drift * 0.05) * 0.0003; const o = cam.position.clone().sub(ctl.target); o.applyAxisAngle(XA, w); cam.position.copy(ctl.target).add(o); }
    panTick(dt); mitfahren(dtE); if (ctl.enabled) { ctl.update(); panGrenze(); } }
  /* Bremsgleis nah: Die Kamera fährt mit der Vorderkante der Platte die Rampe hinunter und bleibt dann an den Magneten stehen */
  function mitfahren(dt) { if (flug || selbst || RM || rahmenJetzt !== 'bremseNah' || Z.ansicht !== 'bremse') return; const l = Z.bremse.lauf, z = l && l.phase === 'anlauf' ? cl(l.s + 1.2, -9, 0) : 0, n = Math.abs(z - folg) < 0.002 ? z : folg + (z - folg) * (1 - Math.exp(-dt / 0.3)), d = n - folg;
    if (d) { folg = n; cam.position.x += d; ctl.target.x += d; } }
  let letzteEingabe = 0; ['pointerdown', 'pointermove', 'wheel', 'keydown'].forEach(ev => addEventListener(ev, () => { letzteEingabe = performance.now(); }, { passive: true }));
  const clock = new THREE.Clock(); let letztesBild = 0, letztesEin = 0;
  const laeuft = () => { const { spule: s, bremse: b, lok: l, werk: w } = Z, o = Z.ansicht; return !!(s.lauf || (o === 'spule' && Math.abs(s.x - s.ziel) > 1e-4) || (b.lauf && !b.lauf.fertig) || (o === 'lok' && (l.an || Math.abs(l.m.w) > 0.02 || (l.tal && !l.tal.fertig) || (l.fahrt && !l.fahrt.fertig))) || (o === 'werk' && (w.an || rahmenJetzt === 'fern'))); };
  const zeichnen = () => { cam.updateMatrixWorld(); renderer.render(SZENE[bild], cam); schilder(); };
  const auffrischen = () => { einbinden(); pillen(); rueckblicke(); kopfModus(); };
  /* Ruhe: Schnee und Rauch laufen weiter, nach 2,5 s ohne Eingabe etwa 20, nach 10 s etwa 8 Bilder je Sekunde; im verdeckten Tab gar nicht */
  function frame(now) { requestAnimationFrame(frame); if (document.hidden || window.__fp?.halt) { clock.getDelta(); return; }
    const ruhe = performance.now() - letzteEingabe; const sparen = ruhe > 2500 && !flug && !bl && !tweens.length && !laeuft();
    if (sparen && now - letztesBild < (ruhe > 10000 ? 120 : 48)) return; letztesBild = now;
    const roh = clock.getDelta(), dt = Math.min(roh, 0.05), dtE = Math.min(roh, 0.1); kamera(dt, dtE); schritt(dt, dtE); zeichnen();
    if (now - letztesEin > 250) { letztesEin = now; auffrischen(); } }
  /* Testhaken: Zeit von Hand stellen (Sekunden), ohne zu zeichnen */
  function vor(sek, h = 1 / 30) { for (let t = 0; t < sek - 1e-9; t += h) { kamera(h, h); schritt(h, h); } auffrischen(); cam.updateMatrixWorld(); schilder(); }

  /* ================= Start ================= */
  groesse(); zustandAnzeige(); ansichtSetzen(true);
  { const b = BLICK.totale(); cam.position.set(...b[0]); ctl.target.set(...b[1]); panBasis.set(...b[1]); grenzen('totale'); cam.lookAt(ctl.target); }
  OR = orientierung({ titel: 'Nachtzug-Bahnhof', untertitel: 'Hoch in den Bergen hält der Nachtzug. Eine Spule im Gleis, eine Bremse ohne Berührung, ein Blick in die Lok und das Umspannwerk warten auf dich.',
    abschnitte: ORTLISTE, auftraege: AUFTR, stufe: id => stufe(SP, id), besucht: k => !!SP.besucht[k], wo: () => Z.ansicht, aktuell: naechster,
    gehe: k => k === 'totale' ? zurTotale() : oeffne(k), hinfuehren, naechsterSatz: (id, st) => st === 0 && !VERM[id] ? AUFTR.find(a => a.id === id).titel : null, tipp, figur: host => window.Wolke ? window.Wolke(host, { char: 'wolke' }) : null,
    blatt: $('#ui'), leiste: $('#bar'), startflug: startFlug, geaendert: () => { const st = OR?.schubladeStand; if (handy() && st && geaendert.st && st !== geaendert.st) { geaendert.st = st; umrahmen(); } else { geaendert.st = st; const b = blase(); if (b !== geaendert.blase) { geaendert.blase = b; if (!selbst) { umrahmen(); return; } } versatz(true); } },
    kopf: { zurueck: { href: '../index.html', text: '← Übersicht', aria: 'Zurück zur Übersicht' },
      /* „Aufträge n/N“ öffnet und schließt das Blatt (wie im Baumhaus), der Inhalt bleibt beim aktuellen Ort */
      uebersicht: () => { if (handy()) { OR.schublade(OR.schubladeStand === 'zu' ? 'halb' : 'zu'); return; } if (blattIstZu()) blattAuf(); else blattZu(); },
      schliessen: () => blattZu() },
    los: () => { document.body.classList.add('ready'); OR.titelSetzen('Orte'); $('#ui').classList.add('zu'); if (handy()) OR.schublade('zu'); setTimeout(versatz, 30); uebersichtAuffrischen(); lasche();
      if (!SP.intro) { SP.intro = 1; sichern(); setTimeout(() => { if (!offen) OR.flou.begruessung('Willkommen am Nachtzug-Bahnhof. Vier Orte warten auf dich, und oben steht immer, was als Nächstes kommt.'); }, 500); } } });
  const geaendert = {};
  $('#ui-lasche').onclick = () => blattAuf();
  uebersichtAuffrischen(); OR.start();
  window.__fp = { OR, FOKUS, hinfuehren, einbinden, naechster, stufe: id => stufe(SP, id), scene, SZENE, H, GS, GB, GT, BERG, TAL, Z, SP, M, A, AKT, oeffne, uebersicht, geheZu, erledigt, cam, ctl, panBy, renderer, BLATT, fk, pol, vermutet, blattAuf, blattZu, blattIstZu, vor, halt: false,
    bild: () => zeichnen(), get szene() { return bild; }, get rahmen() { return rahmenJetzt; }, get ruhig() { return !flug && !tweens.length && !bl; }, get laeuft() { return laeuft(); }, get zeit() { return zeit; } };
  requestAnimationFrame(frame);
}
