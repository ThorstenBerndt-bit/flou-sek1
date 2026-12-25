/* Leuchtturm in der Gewitternacht (Sek I, Klasse 7/8, Elektrik I): offene Umgebung.
   Eine kleine Felsinsel in der Nordsee bei Nacht. Drei Orte: Blitzableiter (Teil 1), Leuchtfeuer im Schnitt (Teil 2), Wärterhaus (Teil 3).
   Szene: szene.js, Meer: meer.js, Wolke und Blitze: gewitter.js. Rechnung: modell.js (Zahlen aus zahlen.js). Seitenblätter: blaetter.js.
   Hier: Renderer, Kamera (Totale, drei Nahansichten), Startflug, Ortsleiste, Griffe in der Szene, Sichten (Ladungen, Elektronen, Energie),
   Gewitter-Zeitplan, Ton (WebAudio, nur nach Einschalten), Fortschritt.
   Orientierung (Start, Zeile oben, Ortsleiste, Dreischritt, Flou unten rechts, Messgerät, Schublade am Handy): ../stadt/orientierung.js. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { baueWelt, F, TURM, LAMPE, HAUS, FUSS, schein, turmRadius } from './szene.js';
import { baueMeer, hoehe } from './meer.js';
import { baueGewitter, WOLKE, SCHELF, MOND_DIR } from './gewitter.js';
import { FOTOS, ORTE as FORTE, fotosVon, fotoKarte } from './fotos.js';
import { polaroids } from '../stadt/polaroid.js';
import * as M from './modell.js';
import { macheBlaetter, AUFTR, VERM, stufe, tipp } from './blaetter.js';
import { orientierung } from '../stadt/orientierung.js';

const $ = s => document.querySelector(s);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const ease = e => { e = cl(e, 0, 1); return e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'sek1-leuchtturm';
const SP = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(SP)); } catch (e) {} };
const handy = () => innerWidth <= 700;
const rnd = (a, b) => a + Math.random() * (b - a);
const ORT_NAMEN = { blitz: 'Blitzableiter', feuer: 'Leuchtfeuer', haus: 'Wärterhaus' };

export default function start() {
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !handy(), preserveDrawingBuffer: !!window.__probe, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, handy() ? 1.5 : 2));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070d);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.5, 20000);
  const { welt, H } = baueWelt(scene);
  const TOT = { pos: [34, 17, 132], ziel: [-14, 31, -30] };
  const meer = baueMeer(scene, { fein: !handy(), mondDir: MOND_DIR, laterne: LAMPE });
  const gw = baueGewitter(scene, TOT.pos);

  /* ================= Zustand ================= */
  SP.v = SP.v || {}; SP.erl = SP.erl || {}; SP.besucht = SP.besucht || {}; SP.a = SP.a || {};
  const Z = { ansicht: 'totale', ton: false, sanft: !!SP.sanft || RM, sicht: { ladungen: true, elektronen: false, energie: false },
    blitz: { aufwind: 0, q: 0, ableiter: true, beschaedigt: !!SP.beschaedigt, zeitlupe: null, einschlag: 0, flackern: 0 },
    turm: { an: SP.turmAn ?? true, A: 1.5, mess: { modus: 'V', p: [], stelle: 'hin' } },
    haus: { an: new Set(['lampe', 'kuehl', 'funk']), sicherung: true, ueber: 0, netz: true, mess: { modus: 'A', stelle: null } },
    bank: { U: 0, pruef: 'draht' }, not: new Set(['funk', 'lampe']), see: 1, lampeAus: 0 };
  const lampeLeistung = () => { if (!Z.turm.an) return 0; const t = M.turm(Z.turm.A); let k = t.PL / 100; if (Z.blitz.beschaedigt) k *= 0.35 + 0.25 * Math.sin(zeit * 9) * Math.sin(zeit * 2.3); if (Z.lampeAus > 0) k = 0; return Math.max(0, k); };

  /* ================= Flou: gemeinsames Modul (fester Platz unten rechts). Spricht nur beim Ankommen am Ort (Vermutung), nach dem Tun (Rückblick)
     und am Abschnittsende (Würdigung); sonst Hilfe über „Flou fragen“. Sachliche Hinweise stehen als normaler Satz im Blatt (A.notiz). */
  let OR = null;
  const flou = { ankommen: (t, o) => OR?.flou.ankommen(t, o), rueckblick: (t, o, g) => OR?.flou.rueckblick(t, o, g), wuerdigung: t => OR?.flou.wuerdigung(t), ort: k => OR?.flou.ort(k) };

  /* ================= Fortschritt ================= */
  const WUERDIG = { blitz: 'Abschnitt Blitzableiter geschafft. Du hast vermutet, ausprobiert und genau hingeschaut: So kommt man der Physik auf die Spur.',
    feuer: 'Abschnitt Leuchtfeuer geschafft. Du hast gemessen, verglichen und drangeblieben, bis das Feuer hell brannte.',
    haus: 'Abschnitt Wärterhaus geschafft. Du hast Messwerte gesammelt, geordnet und daraus Regeln gefunden. Das ist echte Forschungsarbeit.' };
  const FOKUS = {};   /* je Ort der aufgeklappte Auftrag */
  const offeneIn = o => AUFTR.filter(a => a.ort === o && !SP.erl[a.id]);
  function erledigt(id) { if (SP.erl[id]) return; SP.erl[id] = 1; sichern(); const a = AUFTR.find(x => x.id === id);
    const alle = AUFTR.filter(x => x.teil === a.teil).every(x => SP.erl[x.id]); if (alle) flou.wuerdigung(WUERDIG[a.ort]);
    if (!FOKUS[a.ort] || FOKUS[a.ort] === id) FOKUS[a.ort] = offeneIn(a.ort)[0]?.id || id;
    uebersichtAuffrischen(); einbinden(true); }

  /* ================= Kamera ================= */
  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.rotateSpeed = 0.5; ctl.zoomSpeed = 0.8;
  /* Verschieben (Pan): rechte Maustaste oder Umschalt+Ziehen, zwei Finger, Pfeiltasten/WASD, Pfeilknöpfe am Handy; Grenzen in kamera() */
  ctl.enablePan = true; ctl.screenSpacePanning = true; ctl.panSpeed = 0.8;
  const kasten = (x0, x1, y0, y1, z0, z1) => { const r = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) r.push([x, y, z]); return r; };
  const HX = HAUS.x, HZ = HAUS.z;
  /* Rahmen je Nahansicht: Punkte, die ganz im freien Bildteil liegen; Blickrichtung [Azimut, Höhenwinkel] in Grad (Azimut 0: Kamera im Süden) */
  const RAHMEN = {
    feuer: { p: kasten(-3.6, 3.6, FUSS - 0.3, TURM.spitze + 0.2, -1, 1), d: [0, 3], dH: [0, 3] },
    feuerUnten: { p: kasten(-3.0, 3.0, FUSS, FUSS + 5.6, -2.5, 1.5), d: [8, 14], dH: [8, 14] },
    feuerOben: { p: kasten(-2.2, 2.2, TURM.lat0 - 0.4, TURM.lat1 - 0.6, -1, 1.2), d: [0, 18], dH: [0, 18] },
    haus: { p: kasten(HX - 4.2, HX + 4.2, FUSS, FUSS + 2.6, HZ - 3.1, HZ + 3.1), d: [8, 46], dH: [6, 52] },
    bank: { p: kasten(HX + 1.6 - 1.75, HX + 1.6 + 1.75, FUSS + 0.95, FUSS + 1.5, HZ + 1.3 - 0.5, HZ + 1.3 + 0.5), d: [0, 38], dH: [0, 42] } };
  const BLICK = { totale: () => handy() ? [[56, 20, 164], [-30, 34, -20]] : [TOT.pos, TOT.ziel],
    blitz: () => handy() ? [[22, 3.2, 70], [-4, 40, -12]] : [[30, 3.4, 66], [-8, 34, -14]] };
  for (const k in RAHMEN) BLICK[k] = () => rahmenBlick(k);
  const SCHUB = { zu: 52, halb: 0.30, voll: 0.5 };
  function freiRect() { const w = innerWidth, h = innerHeight, ui = $('#ui');
    const da = document.body.classList.contains('ready');
    if (handy()) { const st = OR?.schubladeStand || 'halb', L = 66, unten = !da ? L : st === 'zu' ? L + SCHUB.zu : st === 'halb' ? L + h * SCHUB.halb : h * SCHUB.voll;
      const r = { x0: 8, y0: 64, x1: w - 8, y1: h - unten - 8 }; const f = da && OR ? OR.frei(r, 'unten') : r; f.y1 = Math.max(f.y1, f.y0 + 160); return f; }
    const links = da && !ui.classList.contains('zu') ? (document.body.classList.contains('st-offen') ? 450 : 410) : 0; const r = { x0: links + 16, y0: 74, x1: w - 16, y1: h - 74 };
    const f = da && OR ? OR.frei(r, w > 1100 ? 'rechts' : 'unten') : r; f.y1 = Math.max(f.y1, f.y0 + 200); f.x1 = Math.max(f.x1, f.x0 + 240); return f; }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.PerspectiveCamera();
  function rahmenBlick(k) { const R = RAHMEN[k], [az, el] = (handy() ? R.dH : R.d).map(a => a * Math.PI / 180), w = innerWidth, h = innerHeight, fr = freiRect();
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const c = new THREE.Vector3(); R.p.forEach(q => c.add(_v.set(...q))); c.multiplyScalar(1 / R.p.length);
    _c.fov = fovFuer(k); _c.aspect = w / h; _c.near = 0.3; _c.far = 20000; const cx = (fr.x0 + fr.x1) / 2, cy = (fr.y0 + fr.y1) / 2; _c.setViewOffset(w, h, -(cx - w / 2), -(cy - h / 2), w, h); _c.updateProjectionMatrix();
    const bild = D => { _c.position.copy(c).addScaledVector(dir, D); _c.lookAt(c); _c.updateMatrixWorld(); let a = [1e9, 1e9, -1e9, -1e9];
      for (const q of R.p) { _v.set(...q).project(_c); const x = (_v.x + 1) / 2 * w, y = (1 - _v.y) / 2 * h; if (_v.z > 1) return null; a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; } return a; };
    const passt = a => a && a[0] >= fr.x0 && a[1] >= fr.y0 && a[2] <= fr.x1 && a[3] <= fr.y1;
    let D = 30;
    for (let it = 0; it < 3; it++) { let lo = 1, hi = 400; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (passt(bild(m))) hi = m; else lo = m; } D = hi;
      const a = bild(D); if (!a) break; const dx = (a[0] + a[2]) / 2 - cx, dy = (a[1] + a[3]) / 2 - cy; if (Math.abs(dx) + Math.abs(dy) < 2) break;
      const proPx = 2 * D * Math.tan(_c.fov * Math.PI / 360) / h; _f.copy(dir).negate(); _r.crossVectors(_f, _u.set(0, 1, 0)).normalize(); _u.crossVectors(_r, _f).normalize();
      c.addScaledVector(_r, dx * proPx).addScaledVector(_u, -dy * proPx); }
    return [c.clone().addScaledVector(dir, D).toArray(), c.toArray()]; }
  window.__rahmen = { freiRect, RAHMEN, blick: k => BLICK[k]() };
  /* Pan-Grenzen je Ansicht: [waagerecht (m), senkrecht (m)] um den Blickpunkt der Ansicht; so bleibt die Insel im Bild */
  const panBasis = new THREE.Vector3(...TOT.ziel), PAN_R = { totale: [45, 18], blitz: [28, 22], feuer: [4.5, 10], haus: [3.5, 2] };
  const panTasten = new Set();
  function panBy(dx, dy) { if (flug) return; const d = cam.position.distanceTo(ctl.target); cam.updateMatrixWorld(); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    _v.copy(_r).multiplyScalar(dx * d).addScaledVector(_u, dy * d); cam.position.add(_v); ctl.target.add(_v); panGrenze(); gezeichnet = false; }
  function panGrenze() { const [R, V] = PAN_R[Z.ansicht] || PAN_R.totale; const d = _f.copy(ctl.target).sub(panBasis); const k = _v.copy(d);
    const h = Math.hypot(k.x, k.z); if (h > R) { k.x *= R / h; k.z *= R / h; } k.y = cl(k.y, -V, V);
    if (k.distanceToSquared(d) > 1e-10) { k.sub(d); ctl.target.add(k); cam.position.add(k); }
    /* nie in den Turm: außerhalb des Schnitts Abstand zur Turmachse halten */
    if (Z.ansicht !== 'feuer' && Z.ansicht !== 'haus') { const rx = cam.position.x, rz = cam.position.z, rr = Math.hypot(rx, rz); if (rr < 9 && cam.position.y < TURM.spitze + 4) { const s = 9 / Math.max(rr, 0.01); cam.position.x = rx * s; cam.position.z = rz * s; } } }
  const PAN_K = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd', A: 'l', D: 'r', W: 'u', S: 'd' };
  const eingabe = e => { const t = e.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
  addEventListener('keydown', e => { const k = PAN_K[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey || eingabe(e) || !$('#foto').hidden) return;
    if (e.key.startsWith('Arrow') && document.activeElement && $('#ui').contains(document.activeElement)) return;   /* Pfeiltasten im Blatt scrollen das Blatt */
    panTasten.add('k' + k); e.preventDefault?.(); });
  addEventListener('keyup', e => { const k = PAN_K[e.key]; if (k) panTasten.delete('k' + k); });
  addEventListener('blur', () => panTasten.clear());
  /* Pfeilknöpfe (Handy, Touch): gedrückt halten verschiebt weiter, ein Tipp verschiebt ein Stück */
  document.querySelectorAll('#pan [data-d]').forEach(b => { const k = 'b' + b.dataset.d; let lang = 0;
    b.addEventListener('pointerdown', e => { e.preventDefault(); panTasten.add(k); lang = performance.now(); b.setPointerCapture?.(e.pointerId); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => { if (panTasten.has(k) && performance.now() - lang < 160) panSchritt(b.dataset.d, 0.06); panTasten.delete(k); }));
    b.addEventListener('click', e => { if (e.detail === 0) panSchritt(b.dataset.d, 0.08); }); });
  const panSchritt = (d, a) => panBy(d === 'l' ? -a : d === 'r' ? a : 0, d === 'u' ? a : d === 'd' ? -a : 0);
  function panTick(dt) { if (!panTasten.size || flug) return; let x = 0, y = 0; for (const t of panTasten) { const d = t[1]; if (d === 'l') x--; if (d === 'r') x++; if (d === 'u') y++; if (d === 'd') y--; }
    if (x || y) { panBy(x * dt * 0.55, y * dt * 0.55); letzteEingabe = performance.now(); } }
  const tweens = []; const tween = (dur, fn, done) => { if (RM) { fn(1); done?.(); return; } tweens.push({ t: 0, dur, fn, done }); };
  let flug = false;
  function kameraFlug(pos, ziel, dur = 1.6, fov = cam.fov) { const f0 = cam.fov, p0 = cam.position.clone(), t0 = ctl.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...ziel);
    tweens.length = 0; ctl.enabled = false; flug = true; const weit = p0.distanceTo(p1), hub = Math.min(18, weit * 0.15);
    tween(dur, e => { const k = ease(e); cam.position.lerpVectors(p0, p1, k); cam.position.y += Math.sin(Math.PI * k) * hub; ctl.target.lerpVectors(t0, t1, k); if (f0 !== fov) { cam.fov = lerp(f0, fov, k); cam.updateProjectionMatrix(); } cam.lookAt(ctl.target); },
      () => { ctl.enabled = true; flug = false; ctl.update(); }); }
  function grenzen(an) { const tot = an === 'totale';
    ctl.minDistance = tot ? 70 : an === 'blitz' ? 25 : an === 'bank' ? 2.5 : 6; ctl.maxDistance = tot ? 260 : an === 'blitz' ? 110 : 90; ctl.minPolarAngle = tot ? 1.0 : 0.2; ctl.maxPolarAngle = tot ? 1.56 : an === 'blitz' ? 1.98 : 1.5;   /* Blitzableiter: von unten zur Wolkenbasis hinauf */
    const b = BLICK[an] ? BLICK[an]() : BLICK.totale(); const az = Math.atan2(b[0][0] - b[1][0], b[0][2] - b[1][2]); ctl.minAzimuthAngle = az - (tot ? 0.4 : 0.9); ctl.maxAzimuthAngle = az + (tot ? 0.4 : 0.9); }
  function fovFuer(an) { const hoch = innerWidth / innerHeight < 0.8; return an === 'totale' ? (hoch ? 62 : 50) : an === 'blitz' ? (hoch ? 64 : 54) : hoch ? 50 : 40; }
  function geheZu(an, dur, bk = an) { if (an === 'haus' && bk === 'haus' && A.hausBank?.()) bk = 'bank'; Z.ansicht = an; grenzen(bk); const b = BLICK[bk](); panBasis.set(...b[1]); versatz(); kameraFlug(b[0], b[1], dur, fovFuer(an)); document.body.dataset.ansicht = an; ansichtSetzen(); pillen(); einbinden(); }
  function versatz() { const w = innerWidth, h = innerHeight, fr = freiRect(), de = document.documentElement.style;
    de.setProperty('--or-links', (!handy() && document.body.classList.contains('ready') && !$('#ui').classList.contains('zu') ? (document.body.classList.contains('st-offen') ? 450 : 410) : 0) + 'px');
    de.setProperty('--or-rechts-oben', (handy() ? 8 : $('#zustand').offsetWidth + 24) + 'px'); cam.setViewOffset(w, h, -((fr.x0 + fr.x1) / 2 - w / 2), -((fr.y0 + fr.y1) / 2 - h / 2), w, h); }
  /* Was in einer Ansicht sichtbar ist: Turm im Schnitt, Dach des Wärterhauses */
  function ansichtSetzen() { const schnitt = Z.ansicht === 'feuer'; const t = H.turm.g;
    t.children[0].visible = !schnitt; t.children[2].visible = schnitt; t.children[3].visible = schnitt; H.innen.visible = schnitt; H.turm.gelVorn.visible = !schnitt; H.turm.halo.visible = !schnitt; H.turm.ableiter.visible = !schnitt && Z.blitz.ableiter;
    const hh = Z.ansicht === 'haus'; H.haus.dach.visible = !hh; H.haus.sued.scale.y = hh ? 0.3 : 1; H.haus.suedTeile.forEach(o => o.visible = !hh); gezeichnet = false; }

  /* ================= Schilder, Ortspunkte, Griffe ================= */
  const labels = $('#labels'); const SCHILDER = [];
  function schild(text, anker, fn, o = {}) { const b = document.createElement(o.tag || 'button'); if (b.tagName === 'BUTTON') b.type = 'button'; b.className = o.cls || 'hs'; b.innerHTML = o.html || '<span>' + text + '</span>';
    if (o.aria) b.setAttribute('aria-label', o.aria); if (fn) b.onclick = e => { e.stopPropagation(); fn(); }; labels.appendChild(b);
    const s = { el: b, anker, wenn: o.wenn || (() => true), prio: o.prio || 1, frei: o.frei }; SCHILDER.push(s); return s; }
  const ORTE = { blitz: { anker: () => [0, TURM.spitze + 2.5, 0] }, feuer: { anker: () => [0, LAMPE.y - 9, 3.2] }, haus: { anker: () => [HX, FUSS + 6.4, HZ] } };
  const leuchtOrt = {};   /* im Startflug leuchten die Orte nacheinander auf */
  for (const k in ORTE) { ORTE[k].s = schild(ORT_NAMEN[k], ORTE[k].anker, () => oeffne(k), { cls: 'hs op', prio: 3, aria: ORT_NAMEN[k] + ' ansehen',
    html: '<i aria-hidden="true"></i><span>' + ORT_NAMEN[k] + '</span>', wenn: () => !flug || startflug, frei: true }); }
  const GRIFFE = [];
  function griff(ort, label, anker, fn, o = {}) { const s = schild('', anker, () => bedien(ort, fn, o.ohneV), { cls: 'gr' + (o.cls ? ' ' + o.cls : ''), html: '<b aria-hidden="true">' + label[0] + '</b><span>' + label[1] + '</span>', aria: o.aria || label[1], prio: 2,
    wenn: () => !flug && Z.ansicht === ort && (!o.wenn || o.wenn()) }); s.ort = ort; s.id = o.id; GRIFFE.push(s); return s; }

  /* ================= Vermutung vor der ersten Bedienung je Ort ================= */
  let vermutung = null;
  function bedien(ort, fn, ohneV) { if (ohneV || SP.v[ort] != null || !VERM[ort]) { fn(); gezeichnet = false; A.blattNeu?.(); einbinden(); return true; } vermutungFragen(ort, fn); return false; }
  /* Die Vermutung steht im Blatt (Schritt „Vermuten“ des aktuellen Auftrags). Wer vorher bedient, wird zur Frage geführt; die Bedienung folgt nach der Antwort. */
  function vermutungFragen(ort, fn) { vermutung = { ort, fn }; if (offen !== ort) oeffne(ort, Z.ansicht === ort); blattZeigen(); einbinden(true); OR?.leuchte($('#st .or-verm'), 60); }
  function vermutet(ort, i) { SP.v[ort] = i; sichern(); const v = vermutung; vermutung = null; if (v && v.ort === ort) v.fn(); A.blattNeu?.(); gezeichnet = false; uebersichtAuffrischen(); einbinden(true); }
  function blattZeigen() { const ui = $('#ui'); if (ui.classList.contains('zu')) { ui.classList.remove('zu'); setTimeout(versatz, 340); } if (handy() && OR && OR.schubladeStand === 'zu') OR.schublade('halb'); }
  function rueckblick(ort) { if (SP.v[ort] == null || SP.rb?.[ort]) return; SP.rb = SP.rb || {}; SP.rb[ort] = 1; sichern(); const t = VERM[ort].rueck(SP.v[ort]); flou.rueckblick(t[0], ort, t[1]); }

  /* ================= Ton (WebAudio, synthetisiert, aus beim Start) ================= */
  const ton = (() => { let ctx = null, master, brand, wind, rausch;
    function init() { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; rausch = b;
      const quelle = () => { const s = ctx.createBufferSource(); s.buffer = rausch; s.loop = true; s.start(); return s; };
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; brand = ctx.createGain(); brand.gain.value = 0; quelle().connect(lp); lp.connect(brand); brand.connect(master);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.7; wind = ctx.createGain(); wind.gain.value = 0.025; quelle().connect(bp); bp.connect(wind); wind.connect(master); }
    return { get an() { return Z.ton; },
      schalte(an) { Z.ton = an; if (an && !ctx) init(); if (ctx) { if (an) ctx.resume(); else ctx.suspend(); } },
      pause(p) { if (!ctx || !Z.ton) return; if (p) ctx.suspend(); else ctx.resume(); },
      wellen(h) { if (!ctx || !Z.ton) return; brand.gain.setTargetAtTime(0.05 + 0.11 * cl(h, 0, 1.4), ctx.currentTime, 0.25); },
      /* Donner: tiefes Rauschen mit Grollen; nah: zuerst ein harter Knall */
      donner(staerke = 1, nah = false) { if (!ctx || !Z.ton) return; const t0 = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = rausch; s.playbackRate.value = 0.5;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(nah ? 1800 : 380, t0); lp.frequency.exponentialRampToValueAtTime(70, t0 + 4);
        const g = ctx.createGain(); const L = nah ? 4.5 : 3.5 + Math.random() * 2; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.55 * staerke, t0 + (nah ? 0.02 : 0.3));
        for (let k = 1; k < 7; k++) g.gain.linearRampToValueAtTime(0.55 * staerke * (0.3 + 0.7 * Math.random()) * (1 - k / 7), t0 + k * L / 7); g.gain.linearRampToValueAtTime(0, t0 + L);
        s.connect(lp); lp.connect(g); g.connect(master); s.start(t0, Math.random() * 2); s.stop(t0 + L + 0.1); } }; })();
  const DONNER = [];   /* geplante Donner: { t, staerke } */

  /* ================= Gewitter: Wolkenblitze 3 bis 8 s, Kanalblitze ins Meer 8 bis 15 s ================= */
  let zeit = 0, letzterHell = -9, naechsterWolke = 2.5, naechsterKanal = 4.5; const flack = { t: 9, I: 0, pos: new THREE.Vector3(), weg: [] };
  /* Wolkenblitz: ein Leuchten, das in 0,3 s über zwei, drei benachbarte Ballen kriecht (ein Hellblitz, kein Flackern) */
  function wolkenblitz() { const S = gw.wolke.ballen, a = S[Math.floor(Math.random() * S.length)]; const nah = S.filter(b => b !== a && Math.hypot(b[0] - a[0], b[1] - a[1]) < 380).sort(() => Math.random() - 0.5).slice(0, 2 + (Math.random() < 0.5 ? 1 : 0));
    flack.weg = [a, ...nah].map((b, i) => ({ t0: i * rnd(0.1, 0.15), p: gw.wolke.welt(b[0], b[1]) })); flack.t = 0; letzterHell = zeit; }
  /* Kanalblitz aus der Basis ins Meer; die Hälfte links unter der dunklen Basis und dem Regen. Donner aus dem echten Abstand zur Insel. */
  let letzterKanal = null; const fuss = new THREE.Vector3(0, 0, -3000);
  function kanalblitz() { const u = Math.random() < 0.5 ? rnd(-560, -250) : rnd(-250, 230); const s = gw.wolke.welt(u, WOLKE.basis + 5), e = gw.wolke.welt(u + rnd(-150, 90), 0);
    const b = gw.blitz(s, e, { breite: rnd(7, 10), sanft: Z.sanft, kam: cam.position }); letzterKanal = b; fuss.copy(e);
    const km = Math.hypot(e.x, e.z) / 1000; DONNER.push({ t: zeit + M.donnerVerzoegerung(km), staerke: 0.6 + cl(6 - km, 0, 4) * 0.08 }); letzterHell = zeit; gw.wolke.U.uBlitzPos.value.copy(s); }
  /* Einschlag in die Insel: mit Ableiter in die Fangstange, ohne Ableiter in die Laterne */
  const funken = (() => { const n = 60, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff1b0, size: 0.35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.visible = false; scene.add(o);
    const V = Array.from({ length: n }, () => [0, 0, 0]); return { o, start(at) { for (let i = 0; i < n; i++) { p.set([at.x, at.y, at.z], i * 3); V[i] = [rnd(-6, 6), rnd(-2, 7), rnd(-6, 6)]; } o.visible = true; o.userData.t = 0; },
      step(dt) { if (!o.visible) return; o.userData.t += dt; for (let i = 0; i < n; i++) { V[i][1] -= 9.8 * dt; p[i * 3] += V[i][0] * dt; p[i * 3 + 1] += V[i][1] * dt; p[i * 3 + 2] += V[i][2] * dt; } g.attributes.position.needsUpdate = true; o.material.opacity = Math.max(0, 1 - o.userData.t / 1.4); if (o.userData.t > 1.4) o.visible = false; } }; })();
  let letzterEinschlag = null;
  function einschlag() { const B = Z.blitz; const ziel = B.ableiter ? H.turm.spitze.clone() : new THREE.Vector3(0.3, TURM.dach + 0.45, 0.2);
    const s = SCHELF.clone().add(new THREE.Vector3(rnd(-25, 25), 0, rnd(-20, 20)));
    const b = gw.blitz(s, ziel, { breite: 0.9, aeste: 3, nah: true, sanft: Z.sanft, dauer: 1.0, kam: cam.position, rau: 0.36 }); b.nah = true; letzterEinschlag = { s, ziel, ableiter: B.ableiter };
    letzterHell = zeit; B.einschlag = echt; B.q = 0; DONNER.push({ t: zeit + 0.05, staerke: 1, nah: true });
    if (!B.ableiter) { funken.start(ziel); Z.lampeAus = 1.6; B.beschaedigt = true; SP.beschaedigt = 1; SP.log = SP.log || []; SP.log.push('Blitz in die Laterne. Lampe beschädigt.'); sichern(); }
    zustandAnzeige(); A.einschlagFertig?.(B.ableiter); }

  /* ================= Seitenblätter ================= */
  let offen = null, blatt = null;
  const setz = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  const A = { Z, M, SP, sichern, flou, erledigt, setz, H, geheZu, oeffne: k => oeffne(k), handy, RM, bedien, rueckblick, uebersicht: () => uebersicht(), ton,
    fotoReihe: (el, ort) => fotoReihe(el, ort), get offen() { return offen; }, get zeit() { return zeit; }, zustand: () => zustandAnzeige(), get OR() { return OR; } };
  const AKT = {
    aufwind(v) { Z.blitz.aufwind = cl(v, 0, 1); },
    ableiter(an) { Z.blitz.ableiter = an; H.turm.ableiter.material.opacity = 1; H.turm.ableiter.visible = an && Z.ansicht !== 'feuer'; H.turm.erder.visible = an; zustandAnzeige(); },
    reparieren() { Z.blitz.beschaedigt = false; SP.beschaedigt = 0; SP.log = SP.log || []; SP.log.push('Lampe repariert.'); sichern(); zustandAnzeige(); },
    zeitlupe() { if (!letzterEinschlag) return; if (Z.ansicht === 'blitz') geheZu('blitz', 1.2); Z.blitz.zeitlupe = { t: 0, ...letzterEinschlag };   /* Kamera zurück auf den Rahmen aus Wolkenbasis, Kanal, Fangstange und Erder */ const b = gw.blitz(letzterEinschlag.s, letzterEinschlag.ziel, { breite: 0.9, aeste: 2, kam: cam.position, rau: 0.36 }); b.halten = true; b.I = 0.0; b.bis = 0; Z.blitz.zeitlupe.b = b; },
    schalter(an) { Z.turm.an = an; SP.turmAn = an; sichern(); zustandAnzeige(); },
    querschnitt(A2) { Z.turm.A = A2; H.setQuerschnitt(A2); highlightNeu(); GRIFFE.forEach(g => g.sync?.()); },
    messModus(ort, m) { Z[ort === 'feuer' ? 'turm' : 'haus'].mess.modus = m; highlightNeu(); },
    klemme(k) { const me = Z.turm.mess; if (me.modus !== 'V') { me.modus = 'V'; } if (me.p.length >= 2 || me.p.includes(k)) me.p = []; me.p.push(k); highlightNeu(); },
    paar(p, q) { const me = Z.turm.mess; me.modus = 'V'; me.p = [p, q]; highlightNeu(); },
    turmStelle(an) { const me = Z.turm.mess; me.modus = 'A'; me.stelle = an; highlightNeu(); },
    geraet(id, an) { const s = Z.haus.an; if (an ?? !s.has(id)) s.add(id); else s.delete(id); highlightNeu(); },
    sicherungEin() { Z.haus.sicherung = true; Z.haus.ueber = 0; zustandAnzeige(); },
    hausStelle(id) { Z.haus.mess.modus = 'A'; Z.haus.mess.stelle = id; highlightNeu(); },
    netzU(U) { Z.bank.U = cl(Math.round(U / 2) * 2, 0, 24); },
    pruefling(p) { Z.bank.pruef = p; },
    festland(da) { Z.haus.netz = da; zustandAnzeige(); },
    notGeraet(id) { if (Z.not.has(id)) Z.not.delete(id); else Z.not.add(id); },
    sicht(k, an) { Z.sicht[k] = an; if (an && (k === 'elektronen' || k === 'energie')) Z.sicht[k === 'elektronen' ? 'energie' : 'elektronen'] = false; A.sichtGesehen?.(k); gezeichnet = false; } };
  A.AKT = AKT; A.einschlag = einschlag;
  const BLATT = macheBlaetter(A);
  const fk = fotoKarte({ SP, sichern, emit: () => { pol.markiere(); if (offen) fotoReihe(null, offen); } }, $('#foto'));
  function fotoReihe(el, ort) { const L = fotosVon(ort); if (!L.length) return; let d = $('#st .fr');
    if (!d) { if (!el) return; d = document.createElement('div'); d.className = 'fr'; el.appendChild(d); d.onclick = e => { const b = e.target.closest('.fr-b'); if (b) fk.oeffne(ort, +b.dataset.i); }; }
    d.innerHTML = '<span class="wl">Aus der echten Welt · ' + L.filter(f => fk.istGesehen(f.ort, f.n)).length + ' von ' + L.length + ' angesehen</span><div class="fr-l">' + L.map((f, i) => '<button type="button" class="fr-b' + (fk.istGesehen(f.ort, f.n) ? ' ges' : '') + '" data-i="' + i + '">' + (f.platzhalter ? '' : '<img src="' + f.datei.replace('.jpg', '-klein.jpg') + '" alt="" loading="lazy" onerror="this.remove()">') + '<span>' + f.titel + '</span></button>').join('') + '</div>'; }
  /* Polaroids: je Ort eine Schnur mit drei Fotos an zwei Pfosten */
  const FOTO_W = { blitz: [-6.5, FUSS + 1.7, 7.5], feuer: [4.8, FUSS + 1.7, -5.5], haus: [HX + 1.5, FUSS + 1.7, HZ + 5.2] };
  const pol = polaroids(THREE, { orte: FOTO_W, fotos: FOTOS.map(f => ({ ...f, datei: f.platzhalter ? '' : f.datei.replace('.jpg', '-klein.jpg') })), basis: '', labels, groesse: 0.9, pfosten: { blitz: true, feuer: true, haus: true },
    oeffne: (ort, n) => fk.oeffne(ort, fotosVon(ort).findIndex(f => f.n === n)), gesehen: (ort, n) => fk.istGesehen(ort, n), geaendert: () => { gezeichnet = false; } });
  scene.add(pol.gruppe);

  function oeffne(k, ohneFlug) { if (!BLATT[k]) return; const neuHier = offen !== k; if (ORT_NAMEN[k]) flou.ort(k); if (offen && offen !== k) BLATT[offen]?.weg?.(); offen = k; document.body.classList.add('st-offen');
    if (ORT_NAMEN[k] && neuHier && SP.v[k] == null && VERM[k]) flou.ankommen(VERM[k].frage + ' Wähl deine Vermutung im Blatt, bevor du loslegst.', k);
    if (ORT_NAMEN[k] && !SP.besucht[k]) { SP.besucht[k] = 1; sichern(); }
    const inh = $('#st'); inh.innerHTML = ''; $('#ueb').hidden = true; inh.hidden = false; $('#ui').classList.remove('zu');
    const kp = document.createElement('div'); kp.className = 'st-kopf'; kp.innerHTML = '<button type="button" class="zur2" aria-label="Zurück zu allen Aufträgen">← Alle Aufträge</button><h2>' + BLATT[k].titel + '</h2>'; inh.appendChild(kp); kp.querySelector('button').onclick = () => uebersicht();
    const body = document.createElement('div'); body.className = 'st-body'; inh.appendChild(body); blatt = BLATT[k].baue(body) || null; if (fotosVon(k).length) fotoReihe(body, k);
    /* Ruhe vor Struktur: unter dem Namen steht der Ort in einem Satz; der Rest der Einführung bleibt beim Labor */
    { const p = body.firstElementChild?.matches('.st-p') ? body.firstElementChild : null, m = p && p.innerHTML.match(/^(.+?[.!?])\s+(\S.*)$/s);
      if (p && ORT_NAMEN[k]) { const satz = document.createElement('p'); satz.className = 'st-p ort-satz'; satz.innerHTML = m ? m[1] : p.innerHTML; if (m) p.innerHTML = m[2]; else p.remove(); kp.after(satz);
        const lb = body.querySelector('details.logbuch'); if (m && lb) lb.querySelector('summary').after(p); } }
    for (const q in ORTE) ORTE[q].s.el.classList.toggle('akt', q === k); $('#ui-in').scrollTop = 0;
    OR?.titelSetzen(BLATT[k].titel); einbinden(true); if (!ohneFlug && ORT_NAMEN[k]) geheZu(k); else pillen(); setTimeout(versatz, 30); gezeichnet = false; }
  A.blattNeu = () => { if (offen && BLATT[offen].neu) BLATT[offen].neu(); };
  function uebersicht() { if (offen) BLATT[offen]?.weg?.(); offen = null; blatt = null; document.body.classList.remove('st-offen'); $('#st').hidden = true; $('#ueb').hidden = false; for (const q in ORTE) ORTE[q].s.el.classList.remove('akt'); OR?.titelSetzen('Aufträge'); uebersichtAuffrischen(); setTimeout(versatz, 30); }
  const TEILE = ['Das Gewitter', 'Das Leuchtfeuer', 'Das Wärterhaus in der Sturmnacht'];
  function uebersichtAuffrischen() { const ul = $('#auftr'); ul.innerHTML = '';
    [1, 2, 3].forEach(teil => { const kopf = document.createElement('li'); kopf.className = 'teil'; kopf.innerHTML = '<b>Teil ' + teil + ' · ' + TEILE[teil - 1] + '</b>' + (teil === 1 ? '<span>empfohlen als Anfang</span>' : ''); ul.appendChild(kopf);
      AUFTR.filter(a => a.teil === teil).forEach(a => { const li = document.createElement('li'); const ok = !!SP.erl[a.id]; li.className = ok ? 'ok' : ''; li.tabIndex = 0; li.setAttribute('role', 'button');
        li.innerHTML = '<span class="no">' + a.nr + '</span><div><b>' + a.titel + '</b><p>' + a.text + '</p><i class="kb">' + a.kompetenz + '</i></div>' + (ok ? '<span class="erl">erledigt</span>' : '');
        const los = () => { oeffne(a.ort); BLATT[a.ort].springe?.(a.id); }; li.onclick = los; li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); los(); } }; ul.appendChild(li); }); });
    const n = AUFTR.filter(a => SP.erl[a.id]).length; $('#auftr-k').textContent = ($('#ueb').classList.contains('auf') ? 'Aufträge verbergen · ' : 'Alle Aufträge ') + n + '/' + AUFTR.length;
    const na = AUFTR.find(a => !SP.erl[a.id]), ne = $('#naechst');
    ne.innerHTML = na ? '<button type="button" class="nae" data-o="' + na.ort + '" data-a="' + na.id + '"><span>Nächster Auftrag · ' + na.nr + '</span><b>' + na.titel + '</b>' + (OR ? OR.dreischritt(stufe(SP, na.id)) : '') + '<p>' + na.text + '</p><i>' + na.kompetenz + '</i></button>' : '<p class="merk">Alle Aufträge sind bearbeitet. Stark, wie ausdauernd du drangeblieben bist.</p>';
    ne.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { oeffne(b.dataset.o); BLATT[b.dataset.o].springe?.(b.dataset.a); }); pillen(); }
  $('#auftr-k').onclick = () => { const u = $('#ueb'), auf = !u.classList.contains('auf'); u.classList.toggle('auf', auf); $('#auftr-k').setAttribute('aria-expanded', auf ? 'true' : 'false'); uebersichtAuffrischen(); };
  $('#b-zahlen').onclick = () => oeffne('zahlen');
  $('#b-neu').onclick = () => { if (!confirm('Neu beginnen? Aufträge, Vermutungen und Notizen auf diesem Gerät werden gelöscht.')) return; try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
  $('#b-sanft').onclick = () => { Z.sanft = !Z.sanft; SP.sanft = Z.sanft ? 1 : 0; sichern(); sanftKnopf(); };
  const sanftKnopf = () => { const b = $('#b-sanft'); b.textContent = 'Blitze sanft: ' + (Z.sanft ? 'an' : 'aus'); b.setAttribute('aria-pressed', Z.sanft); };
  $('#ui-tab').onclick = () => { $('#ui').classList.toggle('zu'); setTimeout(versatz, 340); };
  $('#mehr').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; $('#mehr').hidden = true; $('#b-mehr').setAttribute('aria-expanded', 'false'); $('#' + b.dataset.k).click(); };
  $('#b-mehr').onclick = () => { const m = $('#mehr'), auf = m.hidden; m.hidden = !auf; $('#b-mehr').setAttribute('aria-expanded', auf ? 'true' : 'false'); setTimeout(versatz, 30); };

  /* ================= Ortsleiste ================= */
  function pillen() { OR?.auffrischen(); }
  function zurTotale() { flou.ort('totale'); geheZu('totale'); if (offen && ORT_NAMEN[offen]) uebersicht(); }
  $('#b-ton').onclick = () => { ton.schalte(!Z.ton); const t = Z.ton ? 'Ton: an' : 'Ton: aus'; $('#b-ton').textContent = t; $('#b-ton').setAttribute('aria-pressed', Z.ton); $('#mehr-ton').textContent = t; };
  /* Zustand oben rechts: immer sichtbar */
  function zustandAnzeige() { const B = Z.blitz; setz('zs-feuer', !Z.turm.an ? 'aus' : B.beschaedigt ? 'beschädigt' : M.turmAnzeige(Z.turm.A).U.BC >= M.VORGABE ? 'brennt hell' : 'brennt');   /* hell: Logbuch-Vorgabe an der Lampe erfüllt */
    setz('zs-ableiter', B.ableiter ? 'montiert' : 'abmontiert'); setz('zs-haus', !Z.haus.netz ? 'Festlandkabel aus' : Z.haus.sicherung ? 'Netz da' : 'Sicherung aus');
    const warn = !Z.turm.an || B.beschaedigt || !B.ableiter || !Z.haus.sicherung || !Z.haus.netz; $('#zustand').classList.toggle('warn', warn);
    const zl = $('#zs-zeile'); zl.textContent = 'Feuer: ' + $('#zs-feuer').textContent + ' · Ableiter: ' + $('#zs-ableiter').textContent + ' · ' + $('#zs-haus').textContent; zl.classList.toggle('warn', warn);
    const ab = { feuer: !Z.turm.an || B.beschaedigt, ableiter: !B.ableiter, haus: !Z.haus.sicherung || !Z.haus.netz };
    document.querySelectorAll('#zustand [data-r]').forEach(b => { b.hidden = !ab[b.dataset.r]; }); $('#zs-alle').hidden = !warn; }
  /* Zustand zurücksetzen (Zustandskarte, am Handy „Alles zurücksetzen“ im Blatt) */
  function zuruecksetzen(k) { const B = Z.blitz;
    if (k === 'feuer' || k === 'alle') { if (!Z.turm.an) AKT.schalter(true); if (B.beschaedigt) AKT.reparieren(); }
    if (k === 'ableiter' || k === 'alle') AKT.ableiter(true);
    if (k === 'haus' || k === 'alle') { if (!Z.haus.netz) AKT.festland(true); if (!Z.haus.sicherung) AKT.sicherungEin(); }
    zustandAnzeige(); A.blattNeu?.(); gezeichnet = false; }
  $('#zustand').onclick = e => { const b = e.target.closest('[data-r]'); if (b) zuruecksetzen(b.dataset.r); };
  $('#zs-alle').onclick = () => zuruecksetzen('alle');

  /* ================= Griffe der drei Orte ================= */
  const TS = H.turm.spitze;
  griff('blitz', ['', 'Aufwind'], () => [-150, SCHELF.y - 70, -100], () => {}, { aria: 'Aufwind: gedrückt halten', cls: 'halten', id: 'halten' });
  griff('blitz', ['A', 'Ableiter ab / an'], () => H.turm.erder.position.clone().add(new THREE.Vector3(0, 1.4, 0)).toArray(), () => AKT.ableiter(!Z.blitz.ableiter), { aria: 'Blitzableiter abmontieren oder anbauen', id: 'ableiter' });
  griff('blitz', ['R', 'Lampe reparieren'], () => [1.8, TURM.lat1, 2.8], () => AKT.reparieren(), { wenn: () => Z.blitz.beschaedigt, ohneV: true });
  griff('feuer', ['S', 'Schalter am Akku'], () => H.akku.localToWorld(new THREE.Vector3(1.4, 1.2, 0.8)).toArray(), () => AKT.schalter(!Z.turm.an), { aria: 'Schalter am Akku ein oder aus', id: 'schalter' });
  for (const k of ['A', 'B', 'C', 'D']) griff('feuer', [k, { A: 'Akku +', B: 'Lampe +', C: 'Lampe −', D: 'Akku −' }[k]], () => H.klemmen[k].position.clone().add(new THREE.Vector3(k === 'A' || k === 'B' ? -0.9 : 0.9, 0.35, 0.5)).toArray(), () => AKT.klemme(k), { aria: 'Messspitze an Klemme ' + k, cls: 'kl-' + (k === 'A' || k === 'B' ? 'p' : 'm') });
  /* Kabelrollen: ein gemeinsames Schild „Kabel wählen“ mit drei Knöpfen */
  { const s = schild('', () => H.rollen[1.5].position.clone().add(new THREE.Vector3(0, 0.1, 0.6)).toArray(), null, { tag: 'div', cls: 'gr kabelw', prio: 2, wenn: () => !flug && Z.ansicht === 'feuer',
      html: '<span>Kabel wählen</span>' + [0.75, 1.5, 4].map(A2 => '<button type="button" data-a="' + A2 + '" aria-label="Kabel mit ' + M.fmt(A2, 2) + ' mm² einbauen">' + M.fmt(A2, A2 < 1 ? 2 : A2 < 2 ? 1 : 0) + '</button>').join('') + '<small>mm²</small>' });
    s.ort = 'feuer'; s.id = 'kabel'; GRIFFE.push(s); s.el.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); bedien('feuer', () => AKT.querschnitt(+b.dataset.a)); });
    s.sync = () => s.el.querySelectorAll('button').forEach(b => b.classList.toggle('an', +b.dataset.a === Z.turm.A)); s.sync(); }
  for (const g of M.GERAETE) griff('haus', [g.name[0], g.name], () => H.haus.geraete[g.id].localToWorld(new THREE.Vector3(0, g.id === 'lampe' ? 1.8 : 1.5, H.haus.RW + 0.9)).toArray(), () => AKT.geraet(g.id), { cls: 'gh', aria: g.name + ' ein- oder ausschalten', id: 'g-' + g.id });
  griff('haus', ['S', 'Sicherung'], () => H.haus.sk.localToWorld(new THREE.Vector3(0, 0.95, 0.3)).toArray(), () => AKT.sicherungEin(), { aria: 'Sicherung wieder einschalten', wenn: () => !Z.haus.sicherung });
  { const g = GRIFFE.find(s => s.el.classList.contains('halten')); const an = v => { if (v && SP.v.blitz == null) { bedien('blitz', () => {}); return; } AKT.aufwind(v ? 1 : 0); A.blattNeu?.(); };
    g.el.onclick = null; g.el.addEventListener('pointerdown', e => { e.preventDefault(); an(true); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => g.el.addEventListener(ev, () => { if (Z.blitz.aufwind) an(false); }));
    g.el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); an(!Z.blitz.aufwind); } }); }

  /* ================= Modellgrößen: Elektronen, Energie, Ladungen an der Turmspitze ================= */
  const EL_N = 420; const elMat = new THREE.MeshBasicMaterial({ color: F.blau, transparent: true, opacity: 0.95, depthTest: false });
  const elek = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), elMat, EL_N); elek.count = 0; elek.frustumCulled = false; elek.renderOrder = 25; scene.add(elek);
  const markE = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); markE.renderOrder = 26; markE.visible = false; scene.add(markE);
  const ringE = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 24), new THREE.MeshBasicMaterial({ color: F.blau, depthTest: false, side: THREE.DoubleSide })); ringE.renderOrder = 26; ringE.visible = false; scene.add(ringE);
  const plusTex = gw.ladung.tp; const plusSp = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: plusTex, depthTest: false, transparent: true })); s.renderOrder = 27; s.visible = false; scene.add(s); return s; });
  /* Energieband: orange Röhre mit wandernden Streifen (nur hin), rote Abzweige (thermisch), gelb (Licht) */
  const bandMat = c => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(c) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec2 vUv; void main(){ float s = 0.72 + 0.28 * step(0.5, fract(vUv.x * 18.0 - uT)); gl_FragColor = vec4(uC * s, 0.88); }' });
  const EM = { el: bandMat(F.orange), th: bandMat(F.thermisch), li: bandMat(F.warm) }; const energie = new THREE.Group(); energie.renderOrder = 24; scene.add(energie);
  let energieKey = '';
  const rohr = (kurve, r, mat, seg = 60) => { const m = new THREE.Mesh(new THREE.TubeGeometry(kurve, seg, Math.max(0.02, r), 8, false), mat); m.renderOrder = 24; energie.add(m); return m; };
  const kurve = pts => new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)));
  function energieBauen() { const key = Z.ansicht + '|' + Z.sicht.energie + '|' + (Z.ansicht === 'feuer' ? Z.turm.an + ',' + Z.turm.A : Z.ansicht === 'haus' ? [...Z.haus.an].sort() + Z.haus.sicherung + Z.haus.netz : '') + '|' + (Z.blitz.zeitlupe ? 'zl' : '');
    if (key === energieKey) return; energieKey = key; energie.children.slice().forEach(c => { energie.remove(c); c.geometry.dispose(); });
    if (!Z.sicht.energie) return;
    if (Z.ansicht === 'feuer' && Z.turm.an) { const t = M.turm(Z.turm.A), k = 0.0045; const y0 = FUSS + 2.7, y1 = LAMPE.y - 1.3, wz = y => -(turmRadius(y) - TURM.wand) + 0.5;
      const pts = [[-0.2, y0, wz(y0) + 0.4]]; for (let i = 1; i <= 10; i++) { const y = y0 + 0.6 + i / 10 * (TURM.y1 - y0 - 1); pts.push([0, y, wz(y)]); } pts.push([0, TURM.lat0 + 0.3, -0.5], [0, y1, 0.1]);
      rohr(kurve(pts), t.P0 * k, EM.el, 120);
      /* rote Abzweige an den Kabeln: Energie, die das Kabel erwärmt (Breite ∝ Leistung) */
      for (let i = 0; i < 6; i++) { const y = y0 + 4 + i * 4.4; for (const sx of [-1, 1]) rohr(kurve([[0, y, wz(y)], [sx * 0.5, y + 0.4, wz(y) + 0.1], [sx * 1.4, y + 1.2, wz(y) + 0.5]]), Math.max(0.03, t.PK / 12 * k * 3), EM.th, 10); }
      /* an der Lampe: Licht (gelb) und thermisch (rot) */
      const Lp = LAMPE; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const d = new THREE.Vector3(Math.cos(a), 0.25, Math.sin(a)); const licht = i % 4 === 0;
        rohr(kurve([Lp.clone().addScaledVector(d, 0.7), Lp.clone().addScaledVector(d, 2.0), Lp.clone().addScaledVector(d, 3.4)]), (licht ? t.PL * M.LICHT_ANTEIL / 2 : t.PL * (1 - M.LICHT_ANTEIL) / 6) * k, licht ? EM.li : EM.th, 10); } }
    if (Z.ansicht === 'haus' && Z.haus.sicherung && Z.haus.netz) { const h = M.haus(Z.haus.an), k = 0.00006, w = p => H.haus.innen.localToWorld(p.clone());
      rohr(kurve(H.haus.sammel.getPoints(20).map(w)), 0.03 + h.P * k, EM.el, 60);
      for (const id of Z.haus.an) rohr(kurve(H.haus.zweige[id].getPoints(12).map(w)), 0.02 + M.geraet(id).P * k * 1.2, EM.el, 16); } }
  const _o = new THREE.Object3D(); let film = 0;
  /* Elektronen entlang einer Kurve: n Punkte, Versatz s (in m), Kurvenlänge L; schwingen: Ausschlag statt Wandern */
  function punkteAuf(kurveW, n, s, out, r, schwing) { const L = kurveW.getLength(); for (let i = 0; i < n && out.n < EL_N; i++) { let u = ((i / n) * L + s) / L; u = schwing ? cl(i / n + schwing / L, 0, 1) : ((u % 1) + 1) % 1; kurveW.getPointAt(u, _v); _o.position.copy(_v); _o.scale.setScalar(r); _o.updateMatrix(); elek.setMatrixAt(out.n++, _o.matrix); } }
  const kurvenW = {}; const kW = (name, k, obj) => kurvenW[name] || (kurvenW[name] = (() => { const pts = k.getPoints(80).map(p => obj ? obj.localToWorld(p.clone()) : p.clone()); return new THREE.CatmullRomCurve3(pts); })());
  let markS = 0, bankS = 0;
  /* Werkbank-Kreis in Elektronenrichtung (Weltkoordinaten), je Prüfling zwischengespeichert */
  const bankKreis = () => kurvenW['bank-' + Z.bank.pruef] || (kurvenW['bank-' + Z.bank.pruef] = H.haus.bank.kreis(Z.bank.pruef).slice().reverse().map(k => { H.haus.werkbank.updateMatrixWorld(true); return new THREE.CatmullRomCurve3(k.getPoints(60).reverse().map(p => H.haus.werkbank.localToWorld(p))); }));
  /* Turmkreis in Elektronenrichtung: [Kurve, Dichte je m, Tempo-Faktor]; Hin- und Rückleitung gleich lang, gleich dicht, gleich schnell */
  const rev = (name, k) => kurvenW['r-' + name] || (kurvenW['r-' + name] = new THREE.CatmullRomCurve3(k.getPoints(120).reverse()));
  const elKreis = () => [[rev('rueck', H.pfade.rueck), 2.4, 1], [rev('lampe', H.pfade.lampe), 4, 2.5], [rev('hin', H.pfade.hin), 2.4, 1], [rev('akku', H.pfade.akku), 3, 1]];
  function markPunkt(s, ziel) { const K = elKreis(); const T = K.reduce((a, [k, , f]) => a + k.getLength() / f, 0); let t = ((s % T) + T) % T;
    for (const [k, , f] of K) { const d = k.getLength() / f; if (t <= d) return k.getPointAt(cl(t / d, 0, 1), ziel); t -= d; } return K[0][0].getPointAt(0, ziel); }
  function modellgroessen(dt, dtE = dt) { const out = { n: 0 }; markE.visible = ringE.visible = false; plusSp.forEach(s => s.visible = false);
    const B = Z.blitz;
    /* Teil 1: Ladungen in der Wolke und an der Turmspitze */
    const nahAn = Z.sicht.ladungen && Z.ansicht === 'blitz'; gw.ladung.setze(B.q, Z.sicht.ladungen && Z.ansicht === 'totale' && offen === 'blitz', nahAn && !B.zeitlupe);
    pfeile(nahAn && !B.zeitlupe && B.q > 0.04, dt);
    if (Z.ansicht === 'blitz' && Z.sicht.ladungen && !B.zeitlupe) { const np = Math.round(B.q * 8); plusSp.forEach((s, i) => { s.visible = i < np; const a = i / 8 * 6.28; s.position.set(Math.cos(a) * 0.9, TURM.dach + 0.6 + (i % 4) * 0.75, Math.sin(a) * 0.9 + 0.6); s.scale.setScalar(0.8 + 0.7 * B.q); });
      if (B.ableiter) { const ab = kW('ableiter', new THREE.CatmullRomCurve3(H.ableiterPfad)); film += dt * (B.aufwind > 0 && B.q < 1 ? 3.5 : 0); const L = ab.getLength(); for (let i = 0; i < 16; i++) { const u = ((i / 16 + film / L) % 1); ab.getPointAt(u, _v); _o.position.copy(_v); _o.scale.setScalar(0.42); _o.updateMatrix(); elek.setMatrixAt(out.n++, _o.matrix); } } }
    /* Zeitlupe des Einschlags: erst Elektronen (blau), dann Energie (orange, dann Licht und thermisch) */
    const zl = B.zeitlupe; if (zl) { zl.t += dtE; const b = zl.b; const ph = zl.t < 3.2 ? 'el' : zl.t < 6.6 ? 'en' : 'ende'; zl.phase = ph;
      b.bis = cl(zl.t / 1.0, 0, 1); b.I = ph === 'el' ? 0.55 : ph === 'en' ? 0.35 : Math.max(0, 0.35 - (zl.t - 6.6)); gw.wolke.U.uBlitzPos.value.copy(zl.s);
      const kanal = new THREE.CatmullRomCurve3(b.pts); const abl = zl.ableiter ? kW('ableiter', new THREE.CatmullRomCurve3(H.ableiterPfad)) : null;
      if (ph === 'el' && zl.t > 0.6) { const s = (zl.t - 0.6) * 0.45; const nK = 46; for (let i = 0; i < nK; i++) { const u = (i / nK + s) % 1; if (u > b.bis) continue; kanal.getPointAt(u, _v); _o.position.copy(_v); _o.scale.setScalar(0.5 + _v.distanceTo(cam.position) * 0.0045); _o.updateMatrix(); elek.setMatrixAt(out.n++, _o.matrix); }
        if (abl) for (let i = 0; i < 22; i++) { const u = (i / 22 + s * 2.2) % 1; abl.getPointAt(u, _v); _o.position.copy(_v); _o.scale.setScalar(0.45); _o.updateMatrix(); elek.setMatrixAt(out.n++, _o.matrix); } }
      zlEnergie(ph, zl, kanal); if (ph === 'ende' && zl.t > 7.2) { gw.weg(b); B.zeitlupe = null; zlEnergie('weg'); A.zeitlupeFertig?.(); } }
    /* Teil 2: Elektronen im Turmkreis, alle gleichzeitig, im geschlossenen Kreis.
       Elektronenstrom: Minuspol D → Rückleitung hinauf → C → Lampe → B → Hinleitung hinunter → A (Pluspol) → im Akku zurück → D.
       Die Kurven in szene.js laufen in Richtung des Pfeils der technischen Stromrichtung (A → B → C → D → A), die Elektronen also jeweils rückwärts. */
    elPfeile(Z.ansicht === 'feuer' && Z.sicht.elektronen && Z.turm.an);
    if (Z.ansicht === 'feuer' && Z.sicht.elektronen) { const t = M.turm(Z.turm.A, Z.turm.an); const v = M.filmFaktor() * M.drift(t.I, Z.turm.A); markS += dt * v;
      const r = cl(cam.position.distanceTo(ctl.target) * 0.005, 0.05, 0.16);
      for (const [k, dichte, fakt] of elKreis()) { const L = k.getLength(), n = Math.round(L * dichte); for (let i = 0; i < n && out.n < EL_N; i++) { const u = (((i / n) * L + markS * fakt) / L % 1 + 1) % 1; k.getPointAt(u, _v); _o.position.copy(_v); _o.scale.setScalar(r); _o.updateMatrix(); elek.setMatrixAt(out.n++, _o.matrix); } }
      /* markiertes Elektron startet am Minuspol (Klemme D), kriecht die Rückleitung hinauf und folgt derselben Bahn durch Lampe, Hinleitung und Akku */
      if (Z.turm.an) { A.markWeg = (A.markWeg || 0) + dt * v;   /* Weg im Film: 1 s Film entspricht filmStunden() echten Stunden */
        markPunkt(markS, _v); markE.position.copy(_v); markE.scale.setScalar(0.22); markE.visible = true; ringE.position.copy(_v); ringE.lookAt(cam.position); ringE.scale.setScalar(0.22); ringE.visible = true; } }
    /* Teil 3: Elektronen im Haus schwingen hin und her (Wechselspannung), der Ausschlag wächst mit der elektrischen Stromstärke.
       In jedem Augenblick laufen sie im Hinleiter zum Gerät und im Rückleiter vom Gerät weg (oder umgekehrt): ein geschlossener Kreis je Gerät. */
    if (Z.ansicht === 'haus' && Z.sicht.elektronen && Z.haus.sicherung && Z.haus.netz) { const h = M.haus(Z.haus.an); const ph = Math.sin(zeit * Math.PI * 1.0); const k = 0.09;
      const pendel = (kk, n, I, r, vz) => { const L = kk.getLength(); for (let i = 0; i < n && out.n < EL_N; i++) { const u = cl((i + 0.5) / n + vz * ph * I * k / L, 0, 1); kk.getPointAt(u, _v); _o.position.copy(_v); _o.scale.setScalar(r); _o.updateMatrix(); elek.setMatrixAt(out.n++, _o.matrix); } };
      pendel(kW('sammel', H.haus.sammel, H.haus.innen), 26, h.I, 0.07, 1); pendel(kW('sammelR', H.haus.sammelR, H.haus.innen), 26, h.I, 0.06, -1);
      for (const z of h.zweige) { pendel(kW('z-' + z.id, H.haus.zweige[z.id], H.haus.innen), 7, z.I, 0.06, 1); pendel(kW('zR-' + z.id, H.haus.zweigeR[z.id], H.haus.innen), 7, z.I, 0.05, -1); } }
    /* Werkbank: Gleichstrom im geschlossenen Kreis. Elektronen verlassen das Netzgerät am Minuspol, laufen durch die blaue Leitung zum Amperemeter (COM → A),
       durch den Prüfling und die rote Leitung zum Pluspol, im Netzgerät zurück. Tempo ∝ elektrische Stromstärke. */
    if (Z.ansicht === 'haus' && Z.sicht.elektronen && Z.bank.U > 0) { const I = M.iAnzeige(Z.bank.pruef, Z.bank.U); bankS += dt * 0.12 * I;
      const wb = H.haus.werkbank; const K = bankKreis();
      for (const kk of K) { const L = kk.getLength(), n = Math.max(2, Math.round(L * 14)); for (let i = 0; i < n && out.n < EL_N; i++) { const u = (((i / n) * L + bankS) / L % 1 + 1) % 1; kk.getPointAt(u, _v); _o.position.copy(_v); _o.scale.setScalar(0.022); _o.updateMatrix(); elek.setMatrixAt(out.n++, _o.matrix); } } }
    elek.count = out.n; elek.instanceMatrix.needsUpdate = true;
    for (const m of Object.values(EM)) m.uniforms.uT.value = zeit * 0.8; energieBauen(); }
  /* Kräfte an Beispielen: ein Elektron in der Spitze wird von der Wolkenbasis abgestoßen (Pfeil nach unten), die positive Spitze wird angezogen (Pfeil zur Wolke).
     Dazu der Aufwind: helle Pfeile steigen unter der Wolkenbasis auf, solange man hält. */
  const pfeilTex = farbe => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = farbe;
    g.fillRect(24, 6, 16, 78); g.beginPath(); g.moveTo(6, 78); g.lineTo(58, 78); g.lineTo(32, 122); g.closePath(); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const pfS = (tex, rot, w, h) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, rotation: rot, depthTest: false, transparent: true })); s.scale.set(w, h, 1); s.renderOrder = 28; s.visible = false; scene.add(s); return s; };
  const PF = { ab: pfS(pfeilTex('#4a97f2'), 0, 2.2, 4.4), an: pfS(pfeilTex('#de5a3c'), Math.PI, 2.2, 4.4), el: new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: F.blau, depthTest: false })),
    auf: Array.from({ length: 7 }, (_, i) => { const s = pfS(pfeilTex('#f8f4ef'), Math.PI, 9, 18); s.material.opacity = 0; s.userData.k = i / 7; s.userData.x = -110 + i * 27 + (i % 2) * 9; return s; }) };
  PF.el.renderOrder = 28; PF.el.visible = false; scene.add(PF.el);
  const PFL = { ab: [-4.4, TURM.lat0 + 0.6, 1.4], an: [0, TURM.spitze + 4.2, 0] };
  /* Laufrichtung der Elektronen im Turm: Rückleitung hinauf, Hinleitung hinunter (blaue Pfeile neben den Kabeln) */
  const EPF = [['rueck', 0.35, 1], ['rueck', 0.7, 1], ['hin', 0.35, -1], ['hin', 0.7, -1]].map(([k, u, auf]) => { const sp = pfS(pfeilTex('#4a97f2'), auf > 0 ? Math.PI : 0, 1.1, 2.2); sp.userData = { k, u }; return sp; });
  function elPfeile(an) { for (const sp of EPF) { sp.visible = an; if (an) { H.pfade[sp.userData.k].getPointAt(sp.userData.u, sp.position); sp.position.x += sp.position.x < 0 ? -1.1 : 1.1; } } }
  const pfSchild = (t, k) => schild(t, () => k === 'ab' ? [PFL.ab[0] - 6.5, PFL.ab[1] - 0.6, PFL.ab[2]] : [PFL.an[0] - 6.5, PFL.an[1] + 1.4, PFL.an[2]], null, { tag: 'span', cls: 'pfl ' + k, prio: 2, wenn: () => PF[k].visible });
  pfSchild('wird abgestoßen', 'ab'); pfSchild('wird angezogen', 'an');
  function pfeile(an, dt) { PF.ab.visible = PF.an.visible = PF.el.visible = an; if (an) { PF.el.position.set(PFL.ab[0], PFL.ab[1] + 3.0, PFL.ab[2]); PF.ab.position.set(...PFL.ab); PF.an.position.set(...PFL.an); }
    const auf = Z.ansicht === 'blitz' && Z.blitz.aufwind > 0; PF.auf.forEach(s => { s.userData.k = (s.userData.k + dt * 0.35) % 1; const k = s.userData.k; s.visible = auf || s.material.opacity > 0.01;
      s.material.opacity = auf ? Math.sin(Math.PI * k) * 0.55 : Math.max(0, s.material.opacity - dt * 2); s.position.set(-40 + s.userData.x, SCHELF.y - 120 + k * 95, -160); }); }
  let zlE = null;
  function zlEnergie(ph, zl, kanal) { if (ph === 'weg' || ph === 'el') { if (zlE) { zlE.forEach(m => { scene.remove(m); m.geometry.dispose(); }); zlE = null; } return; }
    if (!zlE) { zlE = []; const mk = (k, r, mat) => { const m = new THREE.Mesh(new THREE.TubeGeometry(k, 80, r, 6, false), mat); m.renderOrder = 24; scene.add(m); zlE.push(m); return m; };
      { const n = 40, P = Array.from({ length: n + 1 }, (_, i) => kanal.getPointAt(i / n)); const glatt = new THREE.CatmullRomCurve3(P); const m = new THREE.Mesh(new THREE.TubeGeometry(glatt, 200, 1.1, 8, false), EM.el); m.renderOrder = 24; scene.add(m); zlE.push(m); }
      for (let i = 0; i < 10; i++) { const u = 0.06 + i * 0.1; const p = kanal.getPointAt(u); const d = new THREE.Vector3(rnd(-1, 1), rnd(-0.3, 0.6), rnd(-1, 1)).normalize(); const licht = i % 2 === 0;
        const g = p.distanceTo(cam.position) / 90;   /* Abzweige wachsen mit dem Abstand, damit sie oben am Kanal so groß wirken wie unten */
        const m = mk(kurve([p, p.clone().addScaledVector(d, 7 * g), p.clone().addScaledVector(d, 14 * g)]), 0.7 * g, licht ? EM.li : EM.th); m.visible = false; m.userData.ab = 4.6 + i * 0.12; } }
    zlE.forEach(m => { if (m.userData.ab) m.visible = zl.t > m.userData.ab; }); }

  /* Hervorhebung des gemessenen Abschnitts (lila Leuchtsaum) und Messgerät in der Leitung */
  const lilaM = new THREE.MeshBasicMaterial({ color: F.lila, transparent: true, opacity: 0.55, depthTest: false }); const hl = new THREE.Group(); scene.add(hl);
  const mgSym = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.3), new THREE.MeshBasicMaterial({ color: F.lila, depthTest: false })); mgSym.renderOrder = 25; mgSym.visible = false; scene.add(mgSym);
  const leitM = new THREE.MeshBasicMaterial({ color: F.lila, depthTest: false }); let messOrt = new THREE.Vector3(), messText = '';
  function highlightNeu() { hl.children.slice().forEach(c => { hl.remove(c); c.geometry.dispose(); }); mgSym.visible = false; gezeichnet = false;
    const add = (k, r) => { const m = new THREE.Mesh(new THREE.TubeGeometry(k, 120, r, 8), lilaM); m.renderOrder = 23; hl.add(m); };
    /* Messgerät neben den zwei Klemmen, zwei Messleitungen führen sichtbar hin */
    const leitungen = (P, m) => { for (const p of P) { const k = new THREE.CatmullRomCurve3([p, p.clone().lerp(m, 0.5).add(new THREE.Vector3(0, -0.5, 0.4)), m]); const t = new THREE.Mesh(new THREE.TubeGeometry(k, 24, 0.09, 6), leitM); t.renderOrder = 24; hl.add(t); } };
    if (Z.ansicht === 'feuer' && Z.turm.mess.modus === 'V' && Z.turm.mess.p.length === 2) { const P = Z.turm.mess.p.map(k => H.klemmen[k].position.clone());
      const m = P[0].clone().add(P[1]).multiplyScalar(0.5).add(new THREE.Vector3(3.6, -0.6, 2.4)); leitungen(P, m); mgSym.position.copy(m); mgSym.scale.setScalar(1.6); mgSym.visible = true; }
    if (Z.ansicht === 'feuer') { const me = Z.turm.mess; if (me.modus === 'V' && me.p.length === 2) { const pr = me.p.slice().sort().join('');
        const k = { AB: 'hin', CD: 'rueck', BC: 'lampe', AD: 'akku' }[pr]; if (k) add(H.pfade[k], k === 'lampe' || k === 'akku' ? 0.3 : 0.2); else { add(H.pfade.hin, 0.16); add(H.pfade.rueck, 0.16); } }
      if (me.modus === 'A' && me.stelle) { const st = me.stelle === true ? 'hin' : me.stelle, p = H.pfade[st].getPointAt(st === 'akku' ? 0.5 : st === 'hin' ? 0.62 : 0.38); add(H.pfade[st], st === 'akku' ? 0.3 : 0.18); mgSym.position.copy(p).add(new THREE.Vector3(0, 0, 0.5)); mgSym.scale.setScalar(1); mgSym.visible = true; } }
    messOrt.copy(mgSym.position);
    if (Z.ansicht === 'haus') { const me = Z.haus.mess; if (me.modus === 'A' && me.stelle) { const k = me.stelle === 'zu' ? H.haus.sammel : H.haus.zweige[me.stelle]; if (k) { const w = kurve(k.getPoints(24).map(p => H.haus.innen.localToWorld(p.clone()))); add(w, 0.12); mgSym.position.copy(w.getPointAt(me.stelle === 'zu' ? 0.12 : 0.55)).add(new THREE.Vector3(0, 0.25, 0.3)); mgSym.scale.setScalar(0.45); mgSym.visible = true; messOrt.copy(mgSym.position); } } } }
  A.highlightNeu = highlightNeu;
  const mwS = schild('', () => messOrt.clone().add(new THREE.Vector3(0, Z.ansicht === 'haus' ? 0.5 : 1.2, 0)).toArray(), null, { tag: 'span', cls: 'mw zr', prio: 2, wenn: () => !!messText && mgSym.visible && !flug && (Z.ansicht === 'feuer' || Z.ansicht === 'haus') });
  A.messSzene = t => { if (t === messText) return; messText = t; mwS.el.innerHTML = 'Messgerät<b>' + t + '</b>'; };

  /* ================= Start: stiller Kameraflug halb um die Insel (6 s, überspringbar), die drei Orte leuchten nacheinander auf.
     Danach Totale mit Titel und „Los geht's“ (stadt/orientierung.js). Erst dann stellt Flou Ort und Abschnitte in zwei Sätzen vor. */
  let startflug = false;
  function startFlug(fertig) { const b = BLICK.totale(), ziel = new THREE.Vector3(...b[1]), p1 = new THREE.Vector3(...b[0]);
    const ende = () => { startflug = false; flug = false; ctl.enabled = true; for (const q in leuchtOrt) leuchtOrt[q] = false; cam.position.copy(p1); ctl.target.copy(ziel); panBasis.copy(ziel); grenzen('totale'); ctl.update(); fertig(); };
    if (RM) { cam.fov = fovFuer('totale'); cam.updateProjectionMatrix(); setTimeout(ende, 30); return () => {}; }
    startflug = true; flug = true; ctl.enabled = false;
    const r1 = Math.hypot(p1.x, p1.z), a1 = Math.atan2(p1.z, p1.x), a0 = a1 - Math.PI * 0.95, r0 = r1 * 0.75; cam.fov = fovFuer('totale'); cam.updateProjectionMatrix();
    const tw = { t: 0, dur: 6, start: true, fn: e => { const k = ease(e); const a = lerp(a0, a1, k), r = lerp(r0, r1, k); cam.position.set(Math.cos(a) * r, lerp(34, p1.y, k), Math.sin(a) * r); ctl.target.set(lerp(0, ziel.x, k), lerp(22, ziel.y, k), lerp(0, ziel.z, k)); cam.lookAt(ctl.target);
      const o = ['blitz', 'feuer', 'haus'][Math.min(2, Math.floor(e * 3.2))]; for (const q in ORTE) leuchtOrt[q] = q === o && e < 0.97; }, done: ende };
    tweens.push(tw);
    return () => { const i = tweens.indexOf(tw); if (i < 0) return; tweens.splice(i, 1); tw.fn(1); ende(); }; }

  /* ================= Aufträge im Blatt: Kopf mit Nummer, Titel und Dreischritt; nur der aktuelle Auftrag ist aufgeklappt.
     Im aktuellen Auftrag steht vorn die Vermutung (Schritt „Vermuten“), solange sie für den Ort noch fehlt. ================= */
  function fokusVon(o) { if (o === 'haus' && offen === 'haus' && A.hausAuftrag) return A.hausAuftrag(); return FOKUS[o] || offeneIn(o)[0]?.id || null; }
  function naechster() { const hier = ORT_NAMEN[offen] ? offen : ORT_NAMEN[Z.ansicht] ? Z.ansicht : null;
    if (hier) { const f = fokusVon(hier); if (f && !SP.erl[f]) return { ort: hier, auftrag: f }; const o = offeneIn(hier)[0]; if (o) return { ort: hier, auftrag: o.id }; }
    const n = AUFTR.find(a => !SP.erl[a.id]); return n ? { ort: hier || n.ort, auftrag: n.id } : null; }
  A.fokus = id => { const a = AUFTR.find(x => x.id === id); if (!a) return; FOKUS[a.ort] = id; einbinden(true); OR?.auffrischen();
    const w = $('#st .or-auftrag[data-auftrag="' + id + '"]'); w?.scrollIntoView({ block: 'start' }); };
  let einKey = '';
  /* Vermutung oben im Blatt, direkt unter dem Ort: solange sie fehlt, ist sie die eine Sache, die man gerade tun kann (das Labor wartet eingeklappt) */
  function obenSlot(st) { let d = st.querySelector('.or-oben'); if (d) return d; d = document.createElement('div'); d.className = 'or-oben';
    (st.querySelector('.ort-satz') || st.querySelector('.st-kopf')).after(d); d.onclick = e => { const b = e.target.closest('.fq-o'); if (b && d.dataset.ort) vermutet(d.dataset.ort, +b.dataset.i); }; return d; }
  function einbinden(immer) { const st = $('#st'); if (!offen || !ORT_NAMEN[offen] || st.hidden) { st.classList.remove('or-wartet'); return; }
    const H3 = [...st.querySelectorAll('h3.schritt[id^="sp-"]')]; const fok = fokusVon(offen);
    const lose = H3.some(h => h.parentElement.parentElement?.dataset?.auftrag !== h.id.slice(3));
    const key = offen + '|' + fok + '|' + AUFTR.map(a => stufe(SP, a.id)).join('') + '|' + H3.length + '|' + (vermutung ? 1 : 0);
    if (!immer && !lose && key === einKey) return; einKey = key;
    let vZeigen = false;
    for (const h of H3) { const id = h.id.slice(3), a = AUFTR.find(x => x.id === id); if (!a) continue; const sec = h.parentElement; let w = sec.parentElement;
      if (!w.classList.contains('or-auftrag')) { w = document.createElement('section'); w.className = 'or-auftrag'; sec.before(w);
        const k = document.createElement('button'); k.type = 'button'; k.className = 'or-kopf'; w.append(k, sec); w._platz = document.createComment('auftrag'); w.before(w._platz);
        k.onclick = () => { if (offen === 'haus') return; FOKUS[offen] = w.dataset.auftrag; einbinden(true); OR?.auffrischen(); }; }
      const st0 = stufe(SP, id), akt = id === fok || (!fok && a === AUFTR.filter(x => x.ort === offen).slice(-1)[0]);
      w.dataset.auftrag = id; w.classList.toggle('or-akt', akt); w.classList.toggle('or-zu', !akt && offen !== 'haus'); w.classList.toggle('or-fertig', st0 >= 3);
      const k = w.querySelector('.or-kopf'); k.setAttribute('aria-expanded', akt || offen === 'haus' ? 'true' : 'false');
      const kh = '<span class="or-k-t"><b>' + a.titel + '</b>' + OR.dreischritt(st0) + '</span>' + (akt || offen === 'haus' ? '' : '<span class="or-k-auf">' + (st0 >= 3 ? 'erledigt' : st0 > 0 ? 'angefangen' : 'noch offen') + '</span>');
      if (k.innerHTML !== kh) k.innerHTML = kh;
      const V = VERM[a.ort], zeigen = akt && st0 === 0 && V;
      if (zeigen) { vZeigen = true; const ob = obenSlot(st); if (ob.dataset.auftrag !== id || !ob.firstChild) { ob.dataset.auftrag = id; ob.dataset.ort = a.ort;
        ob.innerHTML = '<div class="or-verm"><p class="or-k-t"><b>' + a.titel + '</b>' + OR.dreischritt(0) + '</p><p class="fq-t">' + V.frage + '</p>' + V.o.map((t, i) => '<button type="button" class="fq-o" data-i="' + i + '">' + t + '</button>').join('') + '<p class="mini">Danach probierst du es selbst aus. Danebenliegen ist erlaubt.</p></div>'; } } }
    /* der aktuelle Auftrag steht oben im Labor, die anderen bleiben als leise Zeile an ihrem Platz (nicht im Wärterhaus mit seinen Reitern) */
    const body = st.querySelector('.st-body'); if (body && offen !== 'haus') for (const w of st.querySelectorAll('.or-auftrag')) {
      if (w.classList.contains('or-akt')) { const vor = body.querySelector(':scope > .st-p'); const ziel = vor ? vor.nextSibling : body.firstChild; if (w !== ziel && w.previousSibling !== vor) body.insertBefore(w, ziel); }
      else if (w._platz && w._platz.nextSibling !== w) w._platz.after(w); }
    if (!vZeigen) { const ob = st.querySelector('.or-oben'); if (ob) { ob.innerHTML = ''; delete ob.dataset.auftrag; } }
    st.classList.toggle('or-wartet', vZeigen); }

  /* ================= Hinführen: Kamera fährt zum Ort, das Blatt zeigt den Auftrag, das Bedienelement leuchtet kurz auf ================= */
  const gEl = id => { const g = GRIFFE.find(x => x.id === id); return g && g.el.style.display !== 'none' ? g.el : null; };
  function zielFuer(a, st) { const w = $('#st .or-auftrag[data-auftrag="' + a.id + '"]'), bl = sel => $('#st ' + sel);
    if (st === 0) return bl('.or-verm') || w;
    if (st >= 2) return w?.querySelector('.fq:not(:has(.fq-o.r)), .zf:not(.ok), .ein textarea') || w;
    const sa = SP.a[a.ort] || {};
    const z = { laden: () => gEl('halten') || bl('.halt'), einschlag: () => sa.einMit ? bl('.zlk') : Z.blitz.ableiter ? gEl('halten') || bl('.halt') : gEl('ableiter') || bl('.btn.soft'), groesse: () => sa.aufgeloest ? bl('.zuo') : bl('.skala'),
      schnell: () => !Z.turm.an ? gEl('schalter') : bl('.sicht-w'), spannung: () => bl('.or-mg'), kabel: () => gEl('kabel') || bl('.or-mg'),
      knoten: () => Z.haus.an.size < 3 ? bl('.glist') : bl('.or-mg'), kennlinie: () => (sa.spalten || []).length < 2 ? bl('.bausteine') : bl('#nb-u')?.closest('.sl'),
      notstrom: () => Z.haus.netz ? bl('.fest-k') : bl('.glist') }[a.id];
    return z?.() || w; }
  function hinfuehren(id, st) { const a = AUFTR.find(x => x.id === id); if (!a) return; FOKUS[a.ort] = id; const weit = Z.ansicht !== a.ort;
    if (offen !== a.ort) oeffne(a.ort); else if (weit) geheZu(a.ort);
    BLATT[a.ort].springe?.(id); blattZeigen(); einbinden(true); uebersichtAuffrischen();
    setTimeout(() => OR.leuchte(zielFuer(a, stufe(SP, id))), weit && !RM ? 1800 : 80); }

  /* Hinweis der Welt: sachlicher Satz ohne Flou, in derselben Schrift unter dem Namen des Ortes */
  A.notiz = t => { const st = $('#st'); if (st.hidden) return; let n = st.querySelector('.notiz'); if (!n) { n = document.createElement('p'); n.className = 'notiz'; n.setAttribute('role', 'status'); st.querySelector('.st-kopf')?.after(n); }
    n.innerHTML = t; clearTimeout(n._t); n._t = setTimeout(() => n.remove(), 12000); };

  /* ================= Tippen auf Orte in der Szene ================= */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); const PICK = [];
  const pickBox = (k, x, y, z, w, h, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(x, y, z); b.userData.ort = k; welt.add(b); PICK.push(b); };
  pickBox('blitz', 0, TURM.lat1, 0, 6, 10, 6); pickBox('feuer', 0, FUSS + 15, 0, 7.5, 26, 7.5); pickBox('haus', HX, FUSS + 2.5, HZ, HAUS.w, 6, HAUS.d);
  let druck = null;
  canvas.addEventListener('pointerdown', e => { druck = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => { if (!druck) return; const d = Math.hypot(e.clientX - druck.x, e.clientY - druck.y);
    if (d < 8 && performance.now() - druck.t < 600 && Z.ansicht === 'totale') { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
      const hit = ray.intersectObjects(PICK, false)[0]; if (hit) oeffne(hit.object.userData.ort); } druck = null; });

  /* ================= Größe ================= */
  function groesse() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = fovFuer(Z.ansicht); cam.updateProjectionMatrix(); versatz(); gezeichnet = false; }
  addEventListener('resize', () => { groesse(); if (!flug) { const b = BLICK[Z.ansicht](); cam.position.set(...b[0]); ctl.target.set(...b[1]); panBasis.set(...b[1]); grenzen(Z.ansicht); ctl.update(); } });

  /* ================= Ablauf je Bild ================= */
  const _p = new THREE.Vector3();
  const mass = el => { const t = el.textContent; if (el._t !== t || !el._w) { el._t = t; el._w = el.offsetWidth; el._h = el.offsetHeight; } return [el._w, el._h]; };
  let strahlWinkel = 0, letztesSee = 1;
  let echt = 0;   /* echte Spielzeit (s), unabhängig von der Bildrate */
  function schritt(dt, dtE = dt) { zeit += dt; echt += dtE; const B = Z.blitz;
    /* Ladung trennen: Aufwind lädt, Wellen werden höher; bei 100 % schlägt der Blitz ein */
    if (B.aufwind > 0 && !B.zeitlupe && echt - B.einschlag > 1.5) { const q0 = B.q; B.q = M.ladungSchritt(B.q, B.aufwind, dtE); if (q0 < 1 && B.q >= 1) einschlag(); }
    Z.see = lerp(Z.see, M.seegang(B.q), 1 - Math.exp(-dt * 0.8));
    /* Gewitter-Zeitplan (höchstens drei Hellblitze je Sekunde: Abstand zwischen Ereignissen mindestens 1,2 s) */
    if (zeit > naechsterWolke) { if (zeit - letzterHell > 1.5) wolkenblitz(); naechsterWolke = zeit + rnd(3, 8); }
    if (zeit > naechsterKanal && !B.zeitlupe) { if (zeit - letzterHell > 1.5) kanalblitz(); naechsterKanal = zeit + rnd(8, 15); }
    for (let i = DONNER.length - 1; i >= 0; i--) if (zeit >= DONNER[i].t) { ton.donner(DONNER[i].staerke, DONNER[i].nah); DONNER.splice(i, 1); }
    flack.t += dt; const fh = flack.t < 0 ? 0 : Math.min(1, flack.t / 0.04) * Math.exp(-Math.max(0, flack.t - 0.3) / 0.09);
    const fk1 = Z.sanft ? 0.3 * Math.exp(-Math.pow((flack.t - 0.2) / 0.18, 2)) : fh * (0.75 + 0.25 * Math.sin(flack.t * 47));   /* zwischen 50 % und 100 %: zählt als ein Hellblitz */
    for (const w of flack.weg) if (flack.t >= w.t0) flack.pos.copy(w.p);
    let hell = gw.update(zeit, dt, { ruhig: RM }); if (B.zeitlupe) hell = Math.max(hell, 0.18);
    const sanft = Z.sanft ? 0.3 : 1; const szene = cl(hell * sanft, 0, 0.85);
    const innen = Math.max(fk1, hell); if (fk1 > hell * 0.8 && flack.t < 0.5) gw.wolke.U.uBlitzPos.value.copy(flack.pos);
    gw.wolke.U.uBlitz.value = innen * (Z.sanft ? 0.5 : 1.1); gw.wolke.U.uGlobal.value = Math.min(0.1, szene * 0.12 + fk1 * 0.03 * sanft); gw.wolke.ausrichten(cam.position);
    gw.himmel.U.uBlitz.value = szene * 0.45 + fk1 * 0.08 * sanft; gw.regen.U.uBlitz.value = Math.max(szene, fk1 * 0.4 * sanft);
    gw.basisNah.mesh.visible = Z.ansicht === 'blitz'; gw.basisNah.U.uBlitz.value = hell; gw.basisNah.U.uT.value = zeit; if (letzterEinschlag) gw.basisNah.U.uBlitzPos.value.copy(letzterEinschlag.s);
    H.licht.hemi.intensity = 0.7 + szene * 1.6; H.licht.blitz.intensity = szene * 3.2;
    /* Leuchtfeuer: dreht sich (10 s je Umdrehung), Helligkeit wie die Leistung der Lampe */
    if (Z.lampeAus > 0) Z.lampeAus -= dtE; const lp = lampeLeistung(); strahlWinkel += dt * Math.PI * 2 / 10 * (RM ? 0.3 : 1);
    H.strahl.g.rotation.y = strahlWinkel; H.strahl.mat.uniforms.uI.value = lp * (Z.ansicht === 'feuer' ? 0.25 : 1); H.strahl.g.visible = lp > 0.02;
    H.turm.lampe.material.color.setRGB(lerp(0.78, 1, cl(lp, 0, 1)), lerp(0.84, 0.97, cl(lp, 0, 1)), lerp(0.9, 0.8, cl(lp, 0, 1))); H.turm.lampe.material.opacity = lerp(0.28, 1, cl(lp * 3, 0, 1)); H.turm.lampeGlow.material.opacity = cl(lp, 0, 1) * 0.95; H.licht.laterne.intensity = 600 * lp * (Z.ansicht === 'feuer' ? 0.02 : 1); if (Z.ansicht === 'feuer') H.turm.lampeGlow.material.opacity *= 0.35; H.turm.glas.material.opacity = 0.06 + 0.14 * lp;
    H.betrieb.material.color.set(Z.turm.an ? F.gruen : 0x2a3a2e); H.schalter.rotation.x = Z.turm.an ? -0.5 : 0.5;
    /* Wärterhaus: Sicherung löst nach 1 s Überlast aus */
    const strom = Z.haus.netz && Z.haus.sicherung; const hs = M.haus(Z.haus.an); if (strom && hs.loest) { Z.haus.ueber += dtE; if (Z.haus.ueber >= M.AUSLOESE) { Z.haus.sicherung = false; Z.haus.ueber = 0; zustandAnzeige(); A.ausgeloest?.(); } } else Z.haus.ueber = 0;
    const licht = strom && Z.haus.an.has('lampe'); H.haus.fensterM.color.set(licht ? 0xffc96e : 0x1c1a20); H.haus.fglow.forEach(s => s.visible = licht); H.licht.haus.intensity = licht ? 60 : strom ? 8 : 0; H.haus.hebel.rotation.x = Z.haus.sicherung ? 0 : 0.9;
    for (const g of M.GERAETE) { const o = H.haus.geraete[g.id], an = strom && Z.haus.an.has(g.id); const l = o.userData.leucht; if (l) l.material.color.set(an ? { lampe: 0xfff6c9, funk: 0x9fe0a0, heiz: 0xff6a3a, kocher: 0xff4a3a, kuehl: 0xffffff }[g.id] : 0x2c2a2a); }
    /* Werkbank: Prüfling leuchtet oder glüht je nach Spannung; beim Wechsel gleitet der gewählte in den Prüfplatz, der andere abgeklemmt zur Seite */
    { const zz = H.haus.bank.ziel(Z.bank.pruef), kk = RM ? 1 : 1 - Math.exp(-dtE * 7); H.haus.reserve.position.lerp(zz.lampe, kk); H.haus.wendel.position.lerp(zz.draht, kk); }
    const U = Z.bank.U; H.haus.reserve.userData.leucht.material.color.setRGB(...(Z.bank.pruef === 'lampe' ? [0.5 + U / 48, 0.5 + U / 52, 0.45 + U / 80] : [0.54, 0.54, 0.5]));
    /* Meer, Boot, Gischt */
    const ruhig = RM; meer.update(ruhig ? 0 : zeit, dt, { see: Z.see, beam: -strahlWinkel, lampe: lp, blitz: szene * 0.4 + fk1 * 0.06, blitzDir: _p.set(WOLKE.x, 900, WOLKE.z).normalize(), ruhig, fuss, fussI: letzterKanal && gw.aktiv.includes(letzterKanal) ? letzterKanal.I * sanft : 0 });
    { const b = H.boot, a = H.bootAnker, t = ruhig ? 0 : zeit; const y = hoehe(a.x, a.z, t, Z.see), yv = hoehe(a.x + 2, a.z, t, Z.see), yh = hoehe(a.x, a.z + 1, t, Z.see); b.position.set(a.x, y + 0.1, a.z); b.rotation.set(0, -H.bootDir + Math.PI / 2, 0); b.rotateZ(Math.atan2(yv - y, 2) * 0.8); b.rotateX(-Math.atan2(yh - y, 1) * 0.8); }
    if (Math.abs(Z.see - letztesSee) > 0.02) letztesSee = Z.see; ton.wellen(hoehe(0, 20, zeit, Z.see) + Z.see - 1 + 0.6);
    funken.step(dt); modellgroessen(dt, dtE);
    pol.gruppe.visible = Z.ansicht !== 'totale' && !startflug;   /* Polaroids erst in der Nahansicht */
    pol.update(zeit, dt, cam, innerWidth, innerHeight, { weit: 70, ruhig: RM });
    blatt?.(dt); }

  /* Schilder und Griffe projizieren; ausblenden unter Bedienfeldern, Überlappung vermeiden */
  function schilder() { const r = canvas.getBoundingClientRect(), uiR = $('#ui').classList.contains('zu') ? null : $('#ui').getBoundingClientRect(), barR = $('#bar').getBoundingClientRect(), zR = $('#zustand').getBoundingClientRect(), pR = $('#pan').getBoundingClientRect();
    const belegt = []; const frei = (x, y, w, hh) => !belegt.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + hh > b[1]);
    const weg = [uiR, barR, zR, pR, ...(OR ? OR.hindernisse() : [])]; const imWeg = (x, y, w, hh) => weg.some(q => q && q.width > 0 && x < q.right && x + w > q.left && y < q.bottom && y + hh > q.top);
    const sortiert = SCHILDER.slice().sort((a, b) => b.prio - a.prio);
    for (const o of sortiert) { let vis = o.wenn(); const op = o.el.classList.contains('op');
      if (op) { const k = Object.keys(ORTE).find(q => ORTE[q].s === o); vis = vis && (Z.ansicht === 'totale' || startflug); o.el.classList.toggle('besucht', !!SP.besucht[k]); o.el.classList.toggle('leuchtet', !!leuchtOrt[k]); }
      if (vis) { _p.set(...o.anker()).project(cam); vis = _p.z < 1 && Math.abs(_p.x) < 1.05 && Math.abs(_p.y) < 1.05; }
      if (!vis) { o.el.style.display = 'none'; if (o.fl) o.fl.style.display = 'none'; continue; } o.el.style.display = '';
      const [w, hh] = mass(o.el), gr = o.el.classList.contains('gr'), ax = (_p.x + 1) / 2 * r.width, ay = (1 - _p.y) / 2 * r.height; const lx0 = ax - (op ? 22 : w / 2), ly0 = ay - (gr ? 22 : op ? 22 : hh + 8);
      const lw = gr ? (o.el.querySelector(':scope > span')?.offsetWidth || 0) : 0, ext = Math.max(0, (lw - w) / 2);   /* Beschriftung unter dem Griff ist oft breiter als der Ring */
      const hoch = gr ? hh + 22 : hh, geht = (x, y) => !imWeg(x - ext, y, w + 2 * ext, hoch) && x >= 2 && x + w <= r.width - 2 && y >= 2 && y + hoch <= r.height - 2 && frei(x, y, w, hoch);
      /* Griffe und Ortsschilder: lieber seitlich versetzt mit Führungslinie zeigen als verstecken */
      const VS = op ? [[40, -6], [-w - 40, -6], [40, -40], [-w - 40, -40], [0, 0]] : gr ? [[0, 0], [w + 24, 0], [-w - 24, 0], [0, -hoch - 20], [0, hoch + 20], [w + 24, -hoch], [-w - 24, -hoch], [w + 24, hoch], [-w - 24, hoch], [2 * w + 40, 0], [-2 * w - 40, 0]]
        : o.el.classList.contains('mw') ? [[0, 0], [w / 2 + 40, 0], [-w / 2 - 40, 0], [w / 2 + 40, 40], [-w / 2 - 40, 40], [0, -hh - 30], [w / 2 + 40, -40], [-w / 2 - 40, -40]] : [[0, 0]];   /* Messwert: lieber versetzt mit Führungslinie */
      const v = VS.find(([dx, dy]) => geht(lx0 + dx, ly0 + dy)); const fl = linie(o);
      if (!v) { o.el.style.display = 'none'; fl.style.display = 'none'; continue; }
      const lx = lx0 + v[0], ly = ly0 + v[1]; o.el.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly.toFixed(0) + 'px)'; belegt.push([lx - 4, ly - 4, w + 8, hoch + 8]);
      if (v[0] || v[1]) { const mx = lx + (op ? 22 : w / 2), my = ly + (gr ? 22 : op ? 22 : hh / 2), L = Math.hypot(mx - ax, my - ay);
        fl.style.display = ''; fl.style.width = L.toFixed(0) + 'px'; fl.style.transform = 'translate(' + ax.toFixed(0) + 'px,' + ay.toFixed(0) + 'px) rotate(' + Math.atan2(my - ay, mx - ax).toFixed(3) + 'rad)'; }
      else fl.style.display = 'none'; } }
  /* Führungslinie vom Ankerpunkt zum versetzten Schild (mit Punkt am Anker) */
  function linie(o) { if (!o.fl) { o.fl = document.createElement('i'); o.fl.className = 'fl'; o.fl.setAttribute('aria-hidden', 'true'); labels.insertBefore(o.fl, labels.firstChild); } if (o.el.style.display === 'none') o.fl.style.display = 'none'; return o.fl; }

  /* Kamera: Tweens, sehr langsame Drift in der Totalen, Grenzen (nie unter Wasser) */
  const XA = new THREE.Vector3(0, 1, 0); let drift = 0;
  function kamera(dt, dtE = dt) { for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += Math.min(dtE, 0.1); const e = Math.min(1, t.t / t.dur); t.fn(e); if (e >= 1) { tweens.splice(i, 1); t.done?.(); } }
    const ruhe = performance.now() - letzteEingabe;
    if (!flug && Z.ansicht === 'totale' && !RM && ruhe > 4000) { drift += dt; const w = Math.sin(drift * 0.05) * 0.00035; const o = cam.position.clone().sub(ctl.target); o.applyAxisAngle(XA, w); cam.position.copy(ctl.target).add(o); }
    panTick(dt); if (ctl.enabled) { ctl.update(); panGrenze(); }
    if (!flug) { const yb = Math.max(3, hoehe(cam.position.x, cam.position.z, zeit, Z.see) + 2.5); if (cam.position.y < yb) cam.position.y = yb; } }
  let letzteEingabe = 0; ['pointerdown', 'pointermove', 'wheel', 'keydown'].forEach(ev => addEventListener(ev, () => { letzteEingabe = performance.now(); gezeichnet = false; }, { passive: true }));
  const clock = new THREE.Clock(); let gezeichnet = false, letztesBild = 0;
  /* Wellen laufen immer; ohne Bedienung etwa 30 Bilder je Sekunde, im verdeckten Tab gar nicht */
  function frame(now) { requestAnimationFrame(frame); if (document.hidden) { clock.getDelta(); return; }
    const ruhe = performance.now() - letzteEingabe; const sparen = ruhe > 2500 && !flug && !tweens.length && !Z.blitz.aufwind && !Z.blitz.zeitlupe;
    if (sparen && now - letztesBild < 31) return; letztesBild = now;
    /* Wellen und Physik mit gedeckeltem Schritt; Spielzeit (Ladung, Zeitlupe, Sicherung) mit echter Zeit, damit sie bei wenigen Bildern je Sekunde nicht zäh wird */
    const roh = clock.getDelta(), dt = Math.min(roh, 0.05), dtE = Math.min(roh, 0.25); kamera(dt, dtE); schritt(dt, dtE); renderer.render(scene, cam); schilder(); gezeichnet = true;
    if (now - letztesEin > 250) { letztesEin = now; einbinden(); pillen(); } }
  let letztesEin = 0;
  document.addEventListener('visibilitychange', () => ton.pause(document.hidden));

  /* ================= Start ================= */
  groesse(); sanftKnopf(); zustandAnzeige(); AKT.ableiter(true); ansichtSetzen();
  { const b = BLICK.totale(); cam.position.set(...b[0]); ctl.target.set(...b[1]); panBasis.set(...b[1]); grenzen('totale'); cam.lookAt(ctl.target); }
  OR = orientierung({ titel: 'Leuchtturm in der Gewitternacht', untertitel: 'Ein Gewitter zieht über die Insel. Das Leuchtfeuer muss brennen, das Wärterhaus braucht Energie.',
    abschnitte: [{ id: 'blitz', name: 'Blitzableiter', kurz: 'Blitz' }, { id: 'feuer', name: 'Leuchtfeuer', kurz: 'Feuer' }, { id: 'haus', name: 'Wärterhaus', kurz: 'Haus' }],
    auftraege: AUFTR, stufe: id => stufe(SP, id), besucht: k => !!SP.besucht[k], wo: () => Z.ansicht, aktuell: naechster,
    gehe: k => k === 'totale' ? zurTotale() : oeffne(k), hinfuehren, tipp, figur: host => window.Wolke ? window.Wolke(host, { char: 'wolke' }) : null,
    blatt: $('#ui'), leiste: $('#bar'), startflug: startFlug, geaendert: () => { versatz(); gezeichnet = false; },
    kopf: { zurueck: { href: '../index.html', text: '← Start', aria: 'Zurück zur Startseite' },
      uebersicht: () => { const ui = $('#ui'); if (handy()) { if (offen) uebersicht(); OR.schublade(OR.schubladeStand === 'zu' ? 'halb' : OR.schubladeStand); return; }
        if (offen || ui.classList.contains('zu')) { if (offen) uebersicht(); ui.classList.remove('zu'); } else ui.classList.add('zu'); setTimeout(versatz, 340); },
      schliessen: () => { $('#ui').classList.add('zu'); setTimeout(versatz, 340); } },
    los: () => { document.body.classList.add('ready'); OR.titelSetzen('Aufträge'); setTimeout(versatz, 30); uebersichtAuffrischen();
      if (!SP.intro) { SP.intro = 1; sichern(); setTimeout(() => OR.flou.begruessung('Willkommen auf der Leuchtturminsel, heute Nacht zieht ein Gewitter auf. Drei Abschnitte warten auf dich, und oben steht immer, was als Nächstes kommt.'), 500); } } });
  uebersichtAuffrischen(); OR.start();
  window.__lt = { OR, FOKUS, hinfuehren, einbinden, naechster, stufe: id => stufe(SP, id), scene, H, Z, SP, M, A, AKT, oeffne, uebersicht, geheZu, erledigt, cam, ctl, panBy, panBasis, PAN_R, renderer, gw, meer, einschlag, kanalblitz, wolkenblitz, BLATT, fk, pol, ton, get ruhig() { return !flug && !tweens.length; }, get zeit() { return zeit; } };
  requestAnimationFrame(frame);
}
