/* Energiestadt (Sek I, Klasse 7 Energie): eine Modellstadt auf dem Experimentiertisch.
   Kraftwerke liefern Leistung in MW, die Stadt braucht je nach Uhrzeit mehr oder weniger. Wetter, Tag und Nacht, dynamischer Strompreis.
   Bau und Bedienung wie die Labore im Lernpfad (lab-core.js). 1 Einheit = 10 cm Modell. */
import * as THREE from 'three';
import { createLab, C, fmt, rbox, rcyl, kugel, stab, mat, toon, modell, anzeige, etikett, geraet, rohr } from './lab-core.js';

const SAND = 0xf1ebe3, CREME = 0xf8f4ef, MECH = 0x5a5650, BLAU2 = 0x2e6fdc;
const STD = 2.5;                       /* Sekunden je Modellstunde: ein Tag dauert eine Minute */
const lerp = (a, b, k) => a + (b - a) * k, cl = (x, a, b) => Math.max(a, Math.min(b, x));
const glocke = (h, m, b) => Math.exp(-((h - m) * (h - m)) / (2 * b * b));
const uhr = h => { if (h >= 24) return '24:00'; const hh = Math.floor(((h % 24) + 24) % 24), mm = Math.floor((h % 1) * 60 / 15) * 15; return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };

/* Bedarf der Stadt in MW: Nachts wenig, morgens und abends Spitzen */
const bedarf = h => 30 + 14 * cl((h - 5.5) / 1.5, 0, 1) * cl((23 - h) / 1.5, 0, 1) + 16 * glocke(h, 7.6, 1.1) + 8 * glocke(h, 12.5, 2) + 30 * glocke(h, 19.4, 1.7);
const WETTER = {
  sonne: { name: 'Sonne', sonne: 1, wind: 0.35, wolken: 1, grau: 0 },
  wolken: { name: 'Wolken', sonne: 0.3, wind: 0.55, wolken: 5, grau: 0.15 },
  sturm: { name: 'Sturm', sonne: 0.12, wind: 1, wolken: 7, grau: 0.5 },
  still: { name: 'Windstill', sonne: 0.9, wind: 0.04, wolken: 2, grau: 0 } };
const WD = new THREE.Vector3(0.86, 0, 0.51), WQ = new THREE.Vector3(-0.51, 0, 0.86);   /* Windrichtung und quer dazu */
const P_WIND = 8, P_SOLAR = 10, SP_KAP = 60, SP_P = 20;
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const ZAHL = ['kein', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn'];

export default function () {
  const lab = createLab({ id: 'stadt', titel: 'Die Energiestadt', tisch: { w: 13, d: 8.6 }, licht: true, hoehe: 3.2, versuchWort: 'Mission ', zettel: [5.6, 3.55, -0.2],
    intro: 'Hallo, ich bin Flou. Das ist unsere Modellstadt. Sie braucht Tag und Nacht Energie, mal mehr, mal weniger. Ich stelle dir kurz vor, was auf dem Tisch steht.' });
  const wob = { x: 0, v: 0 };
  const st = { h: 5, lauf: true, ausWar: false, wetter: 'sonne', kohleIst: 30, gasIst: 10, sp: 0.5, wind: 0, solar: 0, preis: 8, ausfall: 0, ausfallH: 0, ersteAusfall: null, co2: 0, kosten: 0, mwh: 0, abgeregelt: 0, ende: false, nacht: false, boe: 0 };
  const kohle = lab.param('kohle', { label: 'Kohlekraftwerk', min: 0, max: 60, step: 5, value: 30, unit: 'MW', dec: 0 });
  const gas = lab.param('gas', { label: 'Gaskraftwerk', min: 0, max: 60, step: 5, value: 10, unit: 'MW', dec: 0 });
  const nWind = lab.param('nWind', { label: 'Windräder', min: 0, max: 6, step: 1, value: 2, unit: '', dec: 0 });
  const nSolar = lab.param('nSolar', { label: 'Solarfelder', min: 0, max: 4, step: 1, value: 1, unit: '', dec: 0 });

  /* ---------------- Stadt */
  const stadt = new THREE.Group(); stadt.position.set(3.75, 0, -0.55);
  const platte = rbox(4.9, 0.05, 5.4, SAND, 0.03); platte.position.y = 0.025; stadt.add(platte);
  const strM = mat(0xe7dfd4); for (const [w, d, x, z] of [[4.7, 0.34, 0, -0.05], [0.34, 5.2, -0.6, 0], [0.34, 5.2, 1.25, 0]]) { const s = rbox(w, 0.012, d, 0xe7dfd4, 0.005); s.material = strM; s.position.set(x, 0.056, z); stadt.add(s); }
  const winOff = new THREE.Color(0xd9e6f2), winAn = new THREE.Color(0xffd457), winDunkel = new THREE.Color(0x4b4740), fassade = new THREE.Color(CREME), fassadeAus = new THREE.Color(0x9a948c);
  const haeuser = [];
  function haus(w, d, h, dach, x, z, rot = 0, etagen) {
    const g = new THREE.Group(); g.position.set(x, 0.05, z); g.rotation.y = rot;
    const k = rbox(w, h, d, CREME, 0.05); k.material = toon({ color: CREME }); k.position.y = h / 2; g.add(k);
    if (dach) { const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.05, 0); sh.lineTo(0, w * 0.42); sh.lineTo(w / 2 + 0.05, 0); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: d + 0.08, bevelEnabled: false }); geo.translate(0, 0, -(d + 0.08) / 2);
      const m = new THREE.Mesh(geo, mat(dach)); m.position.y = h; m.castShadow = m.receiveShadow = true; g.add(m); }
    else { const r = rbox(w + 0.06, 0.06, d + 0.06, MECH, 0.02); r.position.y = h + 0.03; g.add(r); }
    const wm = toon({ color: winOff.clone(), emissive: 0xffd457, emissiveIntensity: 0 });
    const n = etagen || Math.max(1, Math.round(h / 0.42)), spalten = Math.max(1, Math.round(w / 0.32));
    for (let e = 0; e < n; e++) for (let s = 0; s < spalten; s++) for (const seite of [1, -1]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.15), wm); f.position.set((s - (spalten - 1) / 2) * (w / spalten), 0.22 + e * (h - 0.14) / n, seite * (d / 2 + 0.004)); if (seite < 0) f.rotation.y = Math.PI; g.add(f); }
    stadt.add(g); haeuser.push({ g, wm, km: k.material, an: 1, x: 0 }); return g;
  }
  const D1 = 0xde5a3c, D2 = MECH;
  [[-1.75, -2.0, 0.7, 0.6, 0.62, D1], [-1.0, -2.0, 0.6, 0.6, 0.55, D2], [-1.75, -1.0, 0.72, 0.65, 0.66, D2], [-1.0, -1.05, 0.55, 0.6, 0.52, D1],
   [0.35, -2.05, 1.1, 0.7, 1.6, 0], [0.35, -0.95, 1.0, 0.7, 1.15, 0], [1.95, -2.05, 0.6, 0.6, 0.55, D1], [1.95, -1.0, 0.6, 0.6, 0.6, D2],
   [-1.75, 0.95, 0.7, 0.6, 0.6, D1], [-1.0, 0.95, 0.6, 0.6, 0.55, D2], [-1.75, 1.95, 0.7, 0.62, 0.58, D2], [-1.0, 1.95, 0.6, 0.6, 0.6, D1],
   [0.3, 1.25, 1.2, 1.3, 0.7, 0], [1.95, 0.95, 0.6, 0.6, 0.62, D2], [1.95, 1.95, 0.6, 0.6, 0.55, D1]].forEach(([x, z, w, d, h, dach]) => haus(w, d, h, dach, x, z));
  /* Bäume am Platz */
  const baeume = [];
  for (const [x, z] of [[0.95, 0.35], [-0.25, 0.4], [1.6, 0.35], [-2.25, 0.35]]) { const b = new THREE.Group(); b.position.set(x, 0.05, z); const t = rcyl(0.04, 0.22, MECH, 0.01); t.position.y = 0.11; b.add(t); const k = kugel(0.17, 0x46a35f); k.position.y = 0.33; b.add(k); stadt.add(b); baeume.push(b); }
  haeuser.forEach((hs, i) => { hs.x = ((i * 7) % haeuser.length) / haeuser.length; });  /* feste Reihenfolge beim Abschalten */
  lab.part('stadt', stadt, { label: 'Die Stadt', text: 'Hier wohnen viele Menschen. Morgens und abends brauchen sie am meisten Energie: Licht, Herd, Heizung, Fernseher.' });

  /* ---------------- Kraftwerke */
  const rauch = [];
  function puffs(parent, x, y, z, n, grau) { const ps = []; for (let i = 0; i < n; i++) { const m = kugel(0.16, grau); m.castShadow = false; m.material = toon({ color: grau, transparent: true, opacity: 0.9 }); m.userData.p = i / n; m.userData.modell = true; m.position.set(x, y, z); parent.add(m); ps.push(m); } const r = { ps, x, y, z, an: 0 }; rauch.push(r); return r; }
  function schildchen(g, x, y, z, pfosten) { const d = anzeige(0.95, 0.34); d.position.set(x, y, z); g.add(d);
    if (pfosten) { const t = rbox(1.05, 0.44, 0.06, SAND, 0.03); t.position.set(x, y, z - 0.035); g.add(t); g.add(stab([x, 0, z - 0.06], [x, y - 0.2, z - 0.06], 0.03, MECH)); }
    return d; }

  const kw = new THREE.Group(); kw.position.set(-4.7, 0, -2.35);
  { const halle = rbox(1.7, 0.95, 1.2, SAND, 0.06); halle.position.set(0.15, 0.475, 0.3); kw.add(halle);
    const dachK = rbox(1.74, 0.08, 1.24, MECH, 0.02); dachK.position.set(0.15, 0.99, 0.3); kw.add(dachK);
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.62 - 0.28 * Math.sin(t * Math.PI * 0.85), t * 1.9)); }
    const turm = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat(C.weiss)); turm.material = toon({ color: C.weiss, side: THREE.DoubleSide }); turm.castShadow = turm.receiveShadow = true; turm.position.set(-0.55, 0, -0.35); kw.add(turm);
    const sch = rcyl(0.1, 2.3, CREME, 0.02); sch.position.set(0.7, 1.15, -0.05); kw.add(sch); const ring = rcyl(0.11, 0.14, C.rot, 0.01); ring.position.set(0.7, 2.15, -0.05); kw.add(ring);
    const kohlenhaufen = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 7), mat(0x3f3c38)); kohlenhaufen.position.set(0.9, 0.15, 1.15); kohlenhaufen.castShadow = true; kw.add(kohlenhaufen);
    kw.userData.disp = schildchen(kw, 0.15, 0.55, 0.905); kw.userData.rauch = [puffs(kw, -0.55, 1.95, -0.35, 7, 0xf3f1ee), puffs(kw, 0.7, 2.35, -0.05, 6, 0x9a948c)]; }
  lab.part('kohle', kw, { label: 'Kohlekraftwerk', text: 'Es verbrennt Kohle. Chemische Energie wird zu thermischer Energie, dann zu elektrischer Energie. Es liefert immer. Aber es ist träge: Mehr oder weniger Leistung dauert Stunden. Und es stößt viel CO₂ aus.' });

  const gw = new THREE.Group(); gw.position.set(-4.75, 0, 0.75);
  { const halle = rbox(1.3, 0.75, 0.9, SAND, 0.06); halle.position.set(0.2, 0.375, 0); gw.add(halle);
    const d2 = rbox(1.34, 0.07, 0.94, MECH, 0.02); d2.position.set(0.2, 0.785, 0); gw.add(d2);
    const sch = rcyl(0.07, 1.6, C.metall, 0.02, 'metall'); sch.position.set(0.65, 0.8, -0.25); gw.add(sch);
    const tank = kugel(0.42, C.metall, 'metall'); tank.position.set(-0.75, 0.62, 0.05); gw.add(tank);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; gw.add(stab([-0.75 + 0.3 * Math.cos(a), 0.35, 0.05 + 0.3 * Math.sin(a)], [-0.75 + 0.36 * Math.cos(a), 0, 0.05 + 0.36 * Math.sin(a)], 0.025, MECH)); }
    gw.userData.disp = schildchen(gw, 0.2, 0.42, 0.455); gw.userData.rauch = [puffs(gw, 0.65, 1.62, -0.25, 5, 0xd6d2cc)]; }
  lab.part('gas', gw, { label: 'Gaskraftwerk', text: 'Es verbrennt Erdgas. Es fährt in wenigen Minuten hoch und wieder herunter. Dafür ist Gas teuer. Auch hier entsteht CO₂.' });

  /* Windräder: sechs Plätze, sichtbar sind so viele, wie eingestellt */
  const wp = new THREE.Group(); wp.position.set(-1.1, 0, -3.0);
  const raeder = [];
  [[-1.3, 0.15], [0, -0.3], [1.3, 0.15], [-0.65, 1.05], [0.65, 1.05], [2.4, -0.35]].forEach(([x, z], i) => {
    const r = new THREE.Group(); r.position.set(x, 0, z); const fuss = rcyl(0.2, 0.06, SAND, 0.02); fuss.position.y = 0.03; r.add(fuss);
    r.add(stab([0, 0, 0], [0, 2.6, 0], 0.045, C.weiss)); const gond = rbox(0.18, 0.16, 0.34, C.weiss, 0.05); gond.position.set(0, 2.66, 0); r.add(gond);
    const kopf = new THREE.Group(); kopf.position.set(0, 2.66, 0); kopf.rotation.y = Math.atan2(-WD.x, -WD.z); r.add(kopf); gond.position.set(0, 0, 0); r.remove(gond); kopf.add(gond);
    const rot = new THREE.Group(); rot.position.set(0, 0, 0.2); kopf.add(rot); const nabe = kugel(0.07, C.weiss); rot.add(nabe);
    for (let k = 0; k < 3; k++) { const fl = rbox(0.09, 1.05, 0.025, C.weiss, 0.012); fl.geometry.translate(0, 0.55, 0); fl.rotation.z = k * Math.PI * 2 / 3; rot.add(fl); }
    rot.rotation.z = i * 0.7; r.userData.rot = rot; wp.add(r); raeder.push(r); });
  wp.userData.disp = schildchen(wp, 1.25, 0.42, 1.75, true);
  lab.part('wind', wp, { label: 'Windpark', text: 'Der Wind dreht die Flügel. Bewegungsenergie der Luft wird zu elektrischer Energie. Kein Brennstoff, kein CO₂. Aber ohne Wind steht alles still.' });

  const sp = new THREE.Group(); sp.position.set(-1.35, 0, 2.55);
  const felder = [], panelM = toon({ color: BLAU2, emissive: 0xffd457, emissiveIntensity: 0 });
  [[-0.9, -0.55], [0.75, -0.55], [-0.9, 0.75], [0.75, 0.75]].forEach(([x, z]) => {
    const f = new THREE.Group(); f.position.set(x, 0, z);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const pan = new THREE.Group(); pan.position.set((c - 1) * 0.46, 0.2, (r - 0.5) * 0.5);
      const p = rbox(0.42, 0.03, 0.36, BLAU2, 0.01); p.material = panelM; p.rotation.x = -0.5; pan.add(p); const l1 = stab([0, -0.2, 0.08], [0, 0, 0.03], 0.018, MECH); pan.add(l1); f.add(pan); }
    sp.add(f); felder.push(f); });
  sp.userData.disp = schildchen(sp, -0.05, 0.42, -1.25, true);
  lab.part('solar', sp, { label: 'Solarfelder', text: 'Solarzellen wandeln Licht direkt in elektrische Energie um. Mittags am meisten, nachts gar nichts. Wolken bremsen sie stark.' });

  /* Wetterstation: Windmesser mit Schalen, Windsack, Sonnensensor, zwei Anzeigen */
  const ws = new THREE.Group(); ws.position.set(2.75, 0, 3.15); ws.rotation.y = -0.2; ws.scale.setScalar(1.3);
  const wsKasten = rbox(1.25, 0.62, 0.5, SAND, 0.06); wsKasten.position.set(0, 0.31, 0); ws.add(wsKasten);
  const dWind = anzeige(0.55, 0.3), dSonne = anzeige(0.55, 0.3); dWind.position.set(-0.3, 0.36, 0.252); dSonne.position.set(0.3, 0.36, 0.252); ws.add(dWind, dSonne);
  ws.add(stab([-0.35, 0.62, 0], [-0.35, 2.1, 0], 0.03, MECH));
  const schalen = new THREE.Group(); schalen.position.set(-0.35, 2.12, 0); ws.add(schalen);
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3, arm = stab([0, 0, 0], [0.32 * Math.cos(a), 0, 0.32 * Math.sin(a)], 0.014, MECH); schalen.add(arm);
    const sch = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.weiss)); sch.material = toon({ color: C.weiss, side: THREE.DoubleSide }); sch.castShadow = true;
    sch.position.set(0.32 * Math.cos(a), 0, 0.32 * Math.sin(a)); sch.rotation.set(0, -a, Math.PI / 2); schalen.add(sch); }
  ws.add(stab([0.4, 0.62, 0], [0.4, 1.55, 0], 0.025, MECH));
  const sack = new THREE.Group(); sack.position.set(0.4, 1.5, 0); ws.add(sack);
  const sackM = toon({ color: 0xde5a3c }), sackW = toon({ color: C.weiss });
  for (let k = 0; k < 4; k++) { const r0 = 0.11 - k * 0.018, r1 = 0.11 - (k + 1) * 0.018, seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 0.16, 20, 1, true), k % 2 ? sackW : sackM);
    seg.rotation.z = -Math.PI / 2; seg.position.x = 0.08 + k * 0.16; seg.castShadow = true; sack.add(seg); }
  const sensor = rcyl(0.11, 0.06, C.metall, 0.02, 'metall'); sensor.position.set(0.25, 0.65, -0.08); ws.add(sensor);
  const sensorKopf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon({ color: 0xfff6c9, emissive: 0xffd457, emissiveIntensity: 0 })); sensorKopf.position.set(0.25, 0.68, -0.08); ws.add(sensorKopf);
  lab.part('wetter', ws, { label: 'Wetterstation', text: 'Sie misst, wie stark der Wind weht und wie kräftig die Sonne scheint. Davon hängt ab, was Windräder und Solarfelder liefern können.' });

  /* Umspannwerk in der Mitte: hier laufen alle Leitungen zusammen */
  const uw = new THREE.Group(); uw.position.set(-0.35, 0, 0.25);
  { const b = rbox(0.9, 0.06, 0.7, SAND, 0.02); b.position.y = 0.03; uw.add(b); for (const x of [-0.22, 0.22]) { const t = rbox(0.3, 0.45, 0.4, C.metall, 0.05, 'metall'); t.position.set(x, 0.285, 0); uw.add(t);
    for (const dz of [-0.1, 0.1]) { const iso = rcyl(0.035, 0.18, C.weiss, 0.01); iso.position.set(x, 0.6, dz); uw.add(iso); } } }
  lab.part('netz', uw, { label: 'Umspannwerk', text: 'Hier kommt die Energie aller Kraftwerke zusammen. Über Leitungen fließt sie in die Stadt. Wichtig: Die Stadt braucht die Energie sofort. Die Kraftwerke müssen sie im selben Moment liefern.' });

  /* Speicher (Mission 3) */
  const spg = geraet(C.gelb, 1.4, 0.9, 0.85, 'Speicher'); spg.position.set(1.0, 0, 1.6); spg.rotation.y = -0.35;
  const spDisp = anzeige(0.8, 0.3); spDisp.position.set(-0.05, 0.42, 0.432); spg.add(spDisp);
  lab.part('speicher', spg, { label: 'Großer Speicher', text: 'Ein riesiger Akku. Gibt es mehr Energie, als die Stadt braucht, lädt er sich auf. Fehlt Energie, gibt er sie wieder ab. Er speichert, er erzeugt nichts.' });

  /* Leitwarte: Messgerät des Netzes mit Uhrzeit, Bedarf und Strompreis */
  const lw = geraet(C.lila, 2.3, 1.2, 0.95, 'Leitwarte'); lw.position.set(-4.3, 0, 3.05); lw.rotation.y = 0.25;
  const dZeit = anzeige(0.95, 0.34), dBed = anzeige(0.95, 0.34), dPreis = anzeige(1.95, 0.34);
  dZeit.position.set(-0.5, 0.75, 0.477); dBed.position.set(0.5, 0.75, 0.477); dPreis.position.set(0, 0.33, 0.477); lw.add(dZeit, dBed, dPreis);
  lab.part('leitwarte', lw, { label: 'Leitwarte', text: 'Das Messgerät des Netzes. Es zeigt die Uhrzeit. Es zeigt, wie viel Leistung die Stadt gerade braucht. Die Leistung steht in Megawatt, kurz MW. 1 MW sind eine Million Watt. Das sind 500 Wasserkocher gleichzeitig.' });

  /* Leitungen: von jedem Kraftwerk zum Umspannwerk, von dort in die Stadt */
  const U = [-0.35, 0.12, 0.25];
  const LEIT = {
    l_kohle: [[-3.85, 0.1, -1.65], [-3.0, 0.1, -1.3], [-1.6, 0.1, -0.35], [-0.75, 0.1, 0.05], [U[0] - 0.3, 0.1, U[2]]],
    l_gas: [[-3.95, 0.1, 0.85], [-2.7, 0.1, 0.75], [-1.4, 0.1, 0.45], [U[0] - 0.4, 0.1, U[2] + 0.1]],
    l_wind: [[-1.1, 0.1, -2.3], [-0.95, 0.1, -1.4], [-0.6, 0.1, -0.6], [U[0], 0.1, U[2] - 0.3]],
    l_solar: [[-1.3, 0.1, 1.7], [-1.0, 0.1, 1.1], [-0.6, 0.1, 0.75], [U[0], 0.1, U[2] + 0.3]],
    l_stadt: [[U[0] + 0.4, 0.1, U[2]], [0.3, 0.1, 0.0], [0.85, 0.1, -0.35], [1.25, 0.1, -0.55]],
    l_speicher: [[U[0] + 0.3, 0.1, U[2] + 0.3], [0.2, 0.1, 0.9], [0.6, 0.1, 1.4], [0.75, 0.1, 1.55]] };
  /* Jede Leitung hängt an ihrem Kraftwerk und kommt mit ihm auf den Tisch (kein eigener Schritt im Aufbau). */
  const TRAEGER = { l_kohle: ['kohle', kw], l_gas: ['gas', gw], l_wind: ['wind', wp], l_solar: ['solar', sp], l_stadt: ['netz', uw], l_speicher: ['speicher', spg] };
  const LTG = {};
  for (const k in LEIT) { const [teil, grp] = TRAEGER[k]; grp.updateMatrixWorld(true);
    const m = rohr(LEIT[k].map(q => grp.worldToLocal(new THREE.Vector3(...q)).toArray()), 0.045, C.tinte); grp.add(m); LTG[k] = { teil, grp, curve: m.userData.curve }; }

  /* ---------------- Himmel: Sonne, Mond, Wolken (Modell, ohne Kontur) */
  const sonne = new THREE.Group(); lab.scene.add(sonne);
  const sKern = new THREE.Mesh(new THREE.CircleGeometry(0.62, 48), new THREE.MeshBasicMaterial({ color: 0xffd457 })); sonne.add(sKern);
  const sHof = new THREE.Mesh(new THREE.CircleGeometry(1.05, 48), new THREE.MeshBasicMaterial({ color: 0xffe9a6, transparent: true, opacity: 0.55, depthWrite: false })); sHof.position.z = -0.01; sonne.add(sHof);
  const strahlen = new THREE.Group(); sonne.add(strahlen); const strahlM = new THREE.MeshBasicMaterial({ color: 0xf6bd3b, transparent: true, opacity: 0.9, depthWrite: false });
  for (let k = 0; k < 12; k++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.42), strahlM); const a = k * Math.PI / 6; r.position.set(1.0 * Math.cos(a), 1.0 * Math.sin(a), 0.005); r.rotation.z = a - Math.PI / 2; strahlen.add(r); }
  modell(sonne);
  const windM = new THREE.MeshBasicMaterial({ color: 0x4a97f2, transparent: true, opacity: 0.6, depthWrite: false }), streifen = [];
  for (let i = 0; i < 16; i++) { const L = 1.1 + (i % 3) * 0.35, pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector3(t * L, 0.07 * Math.sin(t * Math.PI * 2), 0)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.034, 6), windM.clone()); m.rotation.y = -Math.atan2(WD.z, WD.x); modell(m); m.renderOrder = 20;
    m.userData = { u: Math.random(), q: -6 + 12 * ((i * 7) % 16) / 16, y: 0.5 + ((i * 5) % 7) * 0.33, modell: true }; m.visible = false; lab.scene.add(m); streifen.push(m); }
  const mond = modell(kugel(0.3, CREME)); mond.material = new THREE.MeshBasicMaterial({ color: 0xf6f1ea }); lab.scene.add(mond);
  const wolken = []; for (let i = 0; i < 7; i++) { const w = new THREE.Group(); const wm = toon({ color: 0xffffff });
    for (const [x, y, r] of [[0, 0, 0.42], [0.45, -0.05, 0.32], [-0.45, -0.06, 0.34], [0.15, 0.22, 0.3]]) { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), wm); k.position.set(x, y, 0); w.add(k); }
    w.userData = { wm, x0: -7 + i * 2.1, z: -2.5 + (i % 3) * 2.2, y: 3.6 + (i % 2) * 0.4, sp: 0.12 + (i % 3) * 0.05 }; w.visible = false; lab.scene.add(w); wolken.push(w); }

  /* Energiefluss (Einblendung): Lichtpunkte laufen auf den Leitungen, schneller und dichter bei mehr Leistung */
  const FL = {}; const flM = new THREE.MeshBasicMaterial({ color: 0xffd457, depthTest: false }), flG = new THREE.SphereGeometry(0.075, 12, 8);
  for (const k in LEIT) { const im = new THREE.InstancedMesh(flG, flM, 12); im.renderOrder = 25; im.userData.modell = true; im.frustumCulled = false; im.count = 0; lab.scene.add(im); FL[k] = { im, ph: 0 }; }
  const dm = new THREE.Object3D();
  lab.toggle('fluss', 'Energiefluss', null);
  /* Etiketten mit der Leistung jedes Kraftwerks */
  const ET = { kohle: etikett('', C.tinte, { breit: true, minPx: 22 }), gas: etikett('', C.tinte, { breit: true, minPx: 22 }), wind: etikett('', C.tinte, { breit: true, minPx: 22 }), solar: etikett('', C.tinte, { breit: true, minPx: 22 }), speicher: etikett('', C.tinte, { breit: true, minPx: 22 }) };
  const ETP = { kohle: [-4.6, 3.0, -2.3], gas: [-4.6, 2.1, 0.75], wind: [-1.1, 3.9, -2.9], solar: [-1.35, 1.75, 2.55], speicher: [1.0, 1.55, 1.6] };
  for (const k in ET) { ET[k].position.set(...ETP[k]); ET[k].visible = false; lab.vorn(ET[k]); }
  lab.toggle('namen', 'Leistung', null);

  /* ---------------- Simulation */
  const v = () => lab.vi, mitKohle = () => v() === 0, mitSpeicher = () => v() === 2;
  const gebaut = n => lab.built(n);
  function neuerTag() { Object.assign(st, { h: 5, ende: false, lauf: true, ausWar: false, co2: 0, kosten: 0, mwh: 0, abgeregelt: 0, ausfallH: 0, ersteAusfall: null, sp: 0.5, kohleIst: mitKohle() ? kohle.v : 0, gasIst: gas.v }); lab.zeitNeu(); toast(null); }
  let tAnz = 0, preisZiel = 8, last = { s: 0, d: 0 };
  lab.onFrame(dt => {
    const W = WETTER[st.wetter], bereit = lab.ready, erzaehlt = !!window.FLOU_HOEREN?.laeuft;   /* erzählt Flou die Einführung, steht die Uhr */
    /* Uhr läuft nur, wenn alles steht */
    if (bereit && st.lauf && !st.ende && !erzaehlt) { st.h += dt / STD; if (st.h >= 24) { st.h = 24; st.ende = true; tagesende(); } }
    const h = st.h, dtH = bereit && st.lauf && !st.ende && !erzaehlt ? dt / STD : 0;
    const sonnenHoehe = Math.sin(Math.PI * (h - 6) / 14), tag = sonnenHoehe > -0.05;
    st.boe = lerp(st.boe, 0.75 + 0.5 * Math.sin(h * 2.3) * Math.sin(h * 0.7 + 1), 0.05);
    st.wind = gebaut('wind') ? nWind.v * P_WIND * cl(W.wind * (W.wind > 0.9 ? 1 : st.boe), 0, 1) : 0;
    st.solar = gebaut('solar') ? nSolar.v * P_SOLAR * Math.max(0, sonnenHoehe) * W.sonne : 0;
    /* Kohle fährt langsam (8 MW pro Stunde), Gas schnell (60 MW pro Stunde) */
    const kZiel = mitKohle() && gebaut('kohle') ? kohle.v : 0, gZiel = gebaut('gas') ? gas.v : 0;
    st.kohleIst += cl(kZiel - st.kohleIst, -8 * dtH, 8 * dtH); if (!mitKohle()) st.kohleIst = 0;
    st.gasIst += cl(gZiel - st.gasIst, -60 * dtH, 60 * dtH);
    const D = bedarf(h), erz = st.kohleIst + st.gasIst + st.wind + st.solar;
    let netto = erz - D, spP = 0;
    if (mitSpeicher() && gebaut('speicher')) { if (netto > 0) spP = -Math.min(netto, SP_P, (1 - st.sp) * SP_KAP / Math.max(dtH, 1e-6)); else spP = Math.min(-netto, SP_P, st.sp * SP_KAP / Math.max(dtH, 1e-6)); if (!dtH) spP = netto > 0 ? -Math.min(netto, SP_P) * (st.sp < 1 ? 1 : 0) : Math.min(-netto, SP_P) * (st.sp > 0 ? 1 : 0); st.sp = cl(st.sp - spP * dtH / SP_KAP, 0, 1); }
    const angebot = erz + Math.max(0, spP), fehl = Math.max(0, D - angebot), ueber = Math.max(0, erz + spP - D);
    st.ausfall = D > 0 ? fehl / D : 0;
    /* Preis: Die teuerste Quelle, die gerade gebraucht wird, bestimmt den Preis */
    preisZiel = fehl > 0.5 ? 80 : (st.gasIst > 0.5 && erz - st.gasIst < D - 0.5) ? 32 : (st.kohleIst > 0.5 && st.wind + st.solar + Math.max(0, spP) < D - 0.5) ? 18 : ueber > 8 ? 2 : 6;
    st.preis = lerp(st.preis, preisZiel, 1 - Math.exp(-dt * 4));
    if (dtH) { st.co2 += (st.kohleIst * 1.0 + st.gasIst * 0.4) * dtH; st.mwh += Math.min(D, angebot) * dtH; st.kosten += Math.min(D, angebot) * dtH * st.preis * 10; st.abgeregelt += ueber * dtH;
      if (st.ausfall > 0.01) { st.ausfallH += dtH; if (st.ersteAusfall == null) st.ersteAusfall = h; } }
    last = { s: angebot, d: D, spP, ueber, fehl };

    /* Tag und Nacht: dunkle Ansicht der Labore, Fenster leuchten, wenn Energie ankommt */
    const nacht = !tag || h > 20.6 || h < 6.2;
    if (bereit && nacht !== lab.dark) document.getElementById('b-licht')?.click();
    const aus = Math.ceil(st.ausfall * haeuser.length - 0.2);
    const order = [...haeuser].sort((a, b) => a.x - b.x);
    order.forEach((hs, i) => { const an = bereit && gebaut('stadt') && i >= aus; hs.an = lerp(hs.an, an ? 1 : 0, 1 - Math.exp(-dt * 8));
      hs.wm.color.copy(winDunkel).lerp(lab.dark ? winAn : winOff, hs.an); hs.wm.emissiveIntensity = lab.dark ? 0.9 * hs.an : 0;
      hs.km.color.copy(fassadeAus).lerp(fassade, bereit && gebaut('stadt') ? hs.an : 1); });
    /* Stromausfall beginnt: Leitwarte ruckt kurz, Meldung oben */
    const ausJetzt = bereit && dtH > 0 && fehl > 0.5;
    if (ausJetzt && !st.ausWar) { st.ausWar = true; if (!RM) wob.v = 9; meldung(uhr(h) + ' Uhr: ' + (Math.round(fehl) <= 1 ? 'Es fehlt 1 MW. ' : 'Es fehlen ' + fmt(fehl, 0) + ' MW. ') + (aus <= 1 ? 'Ein Haus hat' : (ZAHL[aus] || aus) + ' Häuser haben') + ' keinen Strom.'); }
    if (!ausJetzt && fehl < 0.2) st.ausWar = false;
    wob.v += (-500 * wob.x - 14 * wob.v) * dt; wob.x += wob.v * dt; if (Math.abs(wob.x) < 1e-4 && Math.abs(wob.v) < 1e-3) { wob.x = 0; wob.v = 0; }
    lw.rotation.y = 0.25 + 0.05 * wob.x; lw.position.x = -4.3 + 0.03 * wob.x;
    /* Sonne und Mond auf einem Bogen hinter dem Tisch */
    const a = Math.PI * (h - 6) / 14; sonne.position.set(-6.5 - 2.05 * Math.cos(a), 0.6 + 2.5 * Math.sin(a), -2.5 + 2.46 * Math.cos(a)); sonne.visible = sonnenHoehe > -0.1; sonne.quaternion.copy(lab.cam.quaternion);
    const sI = Math.max(0, sonnenHoehe) * W.sonne; strahlen.rotation.z += dt * 0.15; strahlen.scale.setScalar(0.5 + 0.7 * sI); strahlM.opacity = 0.25 + 0.7 * sI; sHof.material.opacity = 0.15 + 0.5 * sI;
    sKern.material.color.setHex(W.sonne < 0.5 ? 0xf8e3a0 : 0xffd457);
    if (!lab.dark) { lab.licht.sun.intensity = 0.95 + 0.75 * sI; lab.licht.hemi.intensity = 1.6 + 0.4 * sI; lab.licht.sun.position.set(-6 * Math.cos(a), 3 + 7 * Math.max(0.15, sonnenHoehe), 2.5); }
    panelM.emissiveIntensity = 0.55 * sI; sensorKopf.material.emissiveIntensity = 0.9 * sI;
    const wI = cl(W.wind * (W.wind > 0.9 ? 1 : st.boe), 0, 1); st.windI = wI; st.sonneI = sI;
    streifen.forEach((m, i) => { const u = m.userData, an = gebaut('wind') && i < Math.round(2 + 14 * wI) && wI > 0.08; if (!an && !m.visible) return;
      u.u += dt * (0.04 + 0.16 * wI); if (u.u > 1) { u.u = 0; m.visible = an; } const d = -9 + 18 * u.u;
      m.position.set(WD.x * d + WQ.x * u.q, u.y, WD.z * d + WQ.z * u.q); m.material.opacity = (lab.dark ? 0.45 : 0.8) * Math.sin(Math.PI * u.u) * (0.4 + 0.6 * wI); });
    schalen.rotation.y -= dt * (0.3 + 14 * wI); sack.rotation.y = Math.atan2(-WD.z, WD.x) + 0.15 * Math.sin(st.h * 9) * wI; sack.rotation.z = -1.25 * (1 - wI) + 0.05 * Math.sin(st.h * 23) * wI;
    baeume.forEach((b, i) => { b.rotation.x = WD.z * 0.18 * wI * (0.7 + 0.3 * Math.sin(st.h * 17 + i)); b.rotation.z = -WD.x * 0.18 * wI * (0.7 + 0.3 * Math.sin(st.h * 17 + i)); });
    const am = Math.PI * (((h + 12) % 24) - 6) / 14; mond.position.set(-6.5 - 2.05 * Math.cos(am), 0.6 + 2.5 * Math.sin(am), -2.5 + 2.46 * Math.cos(am)); mond.visible = !sonne.visible || sonnenHoehe < 0.05;
    wolken.forEach((w, i) => { const u = w.userData; w.visible = i < W.wolken; if (!w.visible) return; u.x0 += dt * u.sp * (st.wetter === 'sturm' ? 4 : 1); if (u.x0 > 8) u.x0 = -8;
      w.position.set(u.x0, u.y, u.z); u.wm.color.setRGB(1 - W.grau * 0.45, 1 - W.grau * 0.43, 1 - W.grau * 0.4); });
    /* Windräder drehen mit dem Wind, Solarfelder je nach Anzahl */
    raeder.forEach((r, i) => { r.visible = i < nWind.v; r.userData.rot.rotation.z -= dt * (0.4 + 7 * W.wind * (W.wind > 0.9 ? 1 : st.boe)); });
    felder.forEach((f, i) => { f.visible = i < nSolar.v; });
    /* Rauch: aufsteigende Wolken, je mehr Leistung, desto dichter */
    const rauchAn = [[kw, st.kohleIst / 60], [gw, st.gasIst / 60]];
    for (const [g, k] of rauchAn) for (const r of g.userData.rauch) r.ps.forEach(p => { p.userData.p = (p.userData.p + dt * (0.12 + 0.25 * k)) % 1; const q = p.userData.p;
      const wv = 0.3 + 1.4 * (st.windI || 0); p.position.set(r.x + q * wv * WD.x, r.y + q * (1.2 - 0.5 * (st.windI || 0)), r.z + q * wv * WD.z); p.scale.setScalar((0.5 + q * 1.4) * (k > 0.02 ? 1 : 0.001)); p.material.opacity = 0.85 * (1 - q) * Math.min(1, k * 3); });
    /* Energiefluss auf den Leitungen */
    const LP = { l_kohle: st.kohleIst, l_gas: st.gasIst, l_wind: st.wind, l_solar: st.solar, l_stadt: Math.min(D, angebot), l_speicher: Math.abs(spP) };
    for (const k in FL) { const f = FL[k], L = LTG[k], an = lab.isOn('fluss') && gebaut(L.teil) && LP[k] > 0.3;
      if (!an) { f.im.count = 0; continue; } const cv = L.curve, n = Math.min(12, 2 + Math.round(LP[k] / 6)), rueck = k === 'l_speicher' && spP < 0;
      f.ph = (f.ph + dt * (0.15 + LP[k] / 120)) % 1; f.im.count = n;
      for (let i = 0; i < n; i++) { let u = (f.ph + i / n) % 1; if (rueck) u = 1 - u; const pt = L.grp.localToWorld(cv.getPointAt(u)); dm.position.set(pt.x, pt.y + 0.06, pt.z); dm.scale.setScalar(0.7 + LP[k] / 70); dm.updateMatrix(); f.im.setMatrixAt(i, dm.matrix); }
      f.im.instanceMatrix.needsUpdate = true; }
    /* Anzeigen auf den Geräten, höchstens zehnmal pro Sekunde */
    tAnz += dt; if (tAnz > 0.1) { tAnz = 0;
      kw.userData.disp.set(fmt(st.kohleIst, 0) + ' MW', 'Kohle'); gw.userData.disp.set(fmt(st.gasIst, 0) + ' MW', 'Gas');
      wp.userData.disp.set(fmt(st.wind, 0) + ' MW', 'Wind'); sp.userData.disp.set(fmt(st.solar, 0) + ' MW', 'Sonne');
      dWind.set(fmt(20 * (st.windI || 0), 0) + ' m/s', 'Wind'); dSonne.set(fmt(100 * (st.sonneI || 0), 0) + ' %', 'Sonne');
      hud(D, spP, fehl, ueber);
      dZeit.set(uhr(h), 'Uhrzeit'); dBed.set(fmt(D, 0) + ' MW', 'Bedarf');
      if (mitSpeicher()) dPreis.set(fmt(st.preis, 0) + ' ct/kWh', fehl > 0.5 ? 'Stromausfall: Es fehlen ' + fmt(fehl, 0) + ' MW' : 'Strompreis');
      else dPreis.set(fmt(st.co2, 0) + ' t', fehl > 0.5 ? 'Stromausfall: Es fehlen ' + fmt(fehl, 0) + ' MW' : ueber > 0.5 ? 'CO₂ heute · zu viel im Netz' : 'CO₂ heute');
      spDisp.set(fmt(st.sp * 100, 0) + ' %', spP > 0.3 ? 'gibt ab' : spP < -0.3 ? 'lädt' : 'Ladung');
      const on = lab.isOn('namen');
      ET.kohle.visible = on && mitKohle() && gebaut('kohle'); ET.kohle.set('Kohle ' + fmt(st.kohleIst, 0) + ' MW');
      ET.gas.visible = on && gebaut('gas'); ET.gas.set('Gas ' + fmt(st.gasIst, 0) + ' MW');
      ET.wind.visible = on && gebaut('wind') && nWind.v > 0; ET.wind.set('Wind ' + fmt(st.wind, 0) + ' MW');
      ET.solar.visible = on && gebaut('solar') && nSolar.v > 0; ET.solar.set('Sonne ' + fmt(st.solar, 0) + ' MW');
      ET.speicher.visible = on && mitSpeicher() && gebaut('speicher'); ET.speicher.set(spP > 0.3 ? 'Speicher gibt ' + fmt(spP, 0) + ' MW ab' : spP < -0.3 ? 'Speicher lädt ' + fmt(-spP, 0) + ' MW' : 'Speicher ' + fmt(st.sp * 100, 0) + ' %'); }
  });

  /* ---------------- Gerade im Netz: woher die Leistung kommt, Wind und Sonne */
  /* Die Farben stehen hier für Quellen, nicht für Energieformen (Legende: „Quelle“) */
  const QU = [['kohle', 'Kohle', '#3f3c38'], ['gas', 'Gas', '#9a948c'], ['wind', 'Wind', '#4a97f2'], ['solar', 'Sonne', '#f6bd3b'], ['speicher', 'Speicher', '#46a35f']];
  document.body.insertAdjacentHTML('beforeend', `<section id="mix" class="panel" aria-label="Gerade im Netz">
    <div class="mx-k"><b>Gerade im Netz</b><span id="mx-uhr"></span><span class="mx-mehr" aria-hidden="true">mehr</span></div>
    <div class="mx-bar"><div class="mx-seg">${QU.map(q => `<i data-q="${q[0]}" style="background:${q[2]}"></i>`).join('')}<i data-q="fehlt" class="fehlt"></i></div><div class="mx-bed"><span>Bedarf</span></div></div>
    <p class="mx-q">Farben: woher die Energie kommt (Quelle)</p>
    <ul class="mx-leg">${QU.map(q => `<li data-q="${q[0]}"><i style="background:${q[2]}"></i>${q[1]}<b>0 MW</b></li>`).join('')}<li data-q="fehlt" class="fehlt"><i></i>fehlt<b>0 MW</b></li></ul>
    <div class="mx-wetter"><div class="mx-m" id="mx-wind"><span>Windstärke</span><div class="mx-skala"><i style="background:#4a97f2"></i></div><b></b></div>
    <div class="mx-m" id="mx-sonne"><span>Sonne</span><div class="mx-skala"><i style="background:#f6bd3b"></i></div><b></b></div></div></section>`);
  const MX = document.getElementById('mix'), MAXMW = 110;
  /* Handy: nur Balken und Bedarf, Legende und Wetter nach einem Tipp */
  MX.setAttribute('aria-expanded', 'false');
  MX.addEventListener('click', () => { if (innerWidth > 700) return; const auf = MX.classList.toggle('offen'); MX.setAttribute('aria-expanded', String(auf)); MX.querySelector('.mx-mehr').textContent = auf ? 'weniger' : 'mehr'; });
  const windWort = w => w < 0.08 ? 'windstill' : w < 0.3 ? 'schwach' : w < 0.55 ? 'mäßig' : w < 0.8 ? 'frisch' : 'stürmisch';
  const sonneWort = (s, nacht) => nacht ? 'Nacht' : s < 0.1 ? 'kaum' : s < 0.35 ? 'schwach' : s < 0.7 ? 'mittel' : 'kräftig';
  function hud(D, spP, fehl, ueber) {
    const w = { kohle: mitKohle() && gebaut('kohle') ? st.kohleIst : 0, gas: gebaut('gas') ? st.gasIst : 0, wind: st.wind, solar: st.solar, speicher: Math.max(0, spP || 0), fehlt: fehl };
    const sicht = { kohle: mitKohle(), gas: true, wind: true, solar: true, speicher: mitSpeicher(), fehlt: fehl > 0.5 };
    for (const k in w) { const seg = MX.querySelector(`.mx-seg [data-q="${k}"]`), li = MX.querySelector(`.mx-leg [data-q="${k}"]`);
      seg.style.width = (100 * w[k] / MAXMW) + '%'; li.hidden = !sicht[k]; li.querySelector('b').textContent = fmt(w[k], 0) + ' MW'; }
    MX.querySelector('.mx-bed').style.left = (100 * D / MAXMW) + '%'; MX.querySelector('.mx-bed span').textContent = 'Bedarf ' + fmt(D, 0) + ' MW';
    MX.classList.toggle('knapp', fehl > 0.5); document.getElementById('mx-uhr').textContent = uhr(st.h) + (ueber > 0.5 && !mitSpeicher() ? ' · zu viel im Netz' : '');
    const wi = st.windI || 0, si = st.sonneI || 0, nacht = Math.sin(Math.PI * (st.h - 6) / 14) <= 0;
    MX.querySelector('#mx-wind i').style.width = (100 * wi) + '%'; MX.querySelector('#mx-wind b').textContent = windWort(wi) + ' · ' + fmt(20 * wi, 0) + ' m/s';
    MX.querySelector('#mx-sonne i').style.width = (100 * si) + '%'; MX.querySelector('#mx-sonne b').textContent = sonneWort(si, nacht) + ' · ' + fmt(100 * si, 0) + ' %';
  }

  /* ---------------- Meldung bei Stromausfall */
  document.body.insertAdjacentHTML('beforeend', '<div id="fehlt" role="status" hidden></div>');
  let meldT = 0;
  function meldung(t) { const el = document.getElementById('fehlt'); el.textContent = t; el.hidden = false; clearTimeout(meldT); meldT = setTimeout(() => { el.hidden = true; }, 4500); }

  /* ---------------- Tagesbilanz mit Flou */
  function tagesende() {
    const i = v(), co2 = Math.round(st.co2), preis = st.mwh ? st.kosten / st.mwh / 10 : 0, ausfall = st.ausfallH > 0.05;
    let titel, txt, gut;
    if (i === 0) { gut = !ausfall; titel = gut ? 'Licht für alle!' : 'Ein paar Häuser waren dunkel';
      txt = gut ? `Den ganzen Tag hat die Energie gereicht. Dabei sind ${co2} Tonnen CO₂ entstanden. Probier es auch bei Sturm oder Windstille.`
        : `Gegen ${uhr(st.ersteAusfall)} Uhr hat die Leistung nicht gereicht. Schau in der Leitwarte, wann der Bedarf am größten ist. Das Kohlekraftwerk braucht Stunden, bis es mehr liefert.`; }
    else if (i === 1) { gut = !ausfall && co2 <= 200; titel = gut ? 'Sauber versorgt!' : ausfall ? 'Abends wurde es knapp' : 'Versorgt, aber viel CO₂';
      txt = gut ? `Kein Stromausfall und nur ${co2} Tonnen CO₂. Wind und Sonne haben den größten Teil geliefert.`
        : ausfall ? `Gegen ${uhr(st.ersteAusfall)} Uhr fehlte Leistung. Abends scheint keine Sonne mehr. Was liefert dann?` : `${co2} Tonnen CO₂, das Ziel sind höchstens 200. Kannst du Gas sparen und mehr Wind oder Sonne nutzen?`; }
    else { gut = !ausfall && preis <= 14; titel = gut ? 'Günstig und sicher!' : ausfall ? 'Der Speicher war leer' : 'Versorgt, aber teuer';
      txt = gut ? `Im Schnitt ${fmt(preis, 1)} ct pro kWh. Der Speicher hat billige Energie vom Mittag in den Abend getragen.`
        : ausfall ? `Gegen ${uhr(st.ersteAusfall)} Uhr war nichts mehr da. Wann lädt der Speicher, wann gibt er ab?` : `Im Schnitt ${fmt(preis, 1)} ct pro kWh, Ziel sind höchstens 14 ct. Teuer wird es, sobald das Gaskraftwerk laufen muss.`; }
    txt += ` Leistung sagt, wie schnell Energie fließt. Über den ganzen Tag hat die Stadt ${fmt(st.mwh, 0)} MWh Energie bekommen. 1 MWh sind 1000 kWh.`;
    toast({ titel, txt, gut });
  }
  function toast(o) { const el = document.getElementById('tag'); if (!el) return; if (!o) { el.hidden = true; return; }
    el.querySelector('b').textContent = o.titel; el.querySelector('p').textContent = o.txt; el.hidden = false; window.FLOU_STADT?.(o.gut ? 'strong' : 'thinking'); }
  document.body.insertAdjacentHTML('beforeend', '<div id="tag" class="panel" role="status" hidden><b></b><p></p><div class="hin-b"><button type="button" id="tag-neu">Neuer Tag</button></div></div>');
  document.getElementById('tag-neu').onclick = () => neuerTag();

  /* ---------------- Missionen */
  const wetterWahl = { label: 'Wetter', opts: Object.entries(WETTER).map(([k, w]) => [k, w.name]), get: () => st.wetter, set: k => { st.wetter = k; } };
  const knoepfe = [{ label: 'Neuer Tag', fn: neuerTag }, { label: 'Pause', fn: () => { st.lauf = !st.lauf; } }];
  const spuren = (dritte) => [{ label: 'Bedarf in MW', farbe: 't', min: 0, max: 100, get: () => last.d }, { label: 'Angebot in MW', farbe: 'u', min: 0, max: 100, get: () => last.s }, dritte];
  const preisSpur = { label: 'Preis in ct/kWh', farbe: 'i', min: 0, max: 80, get: () => st.preis };
  const co2Spur = { label: 'CO₂ heute in t', farbe: 'i', min: 0, max: 800, get: () => st.co2 };
  const BILD = 'Oben: was die Stadt braucht. Darunter: was die Kraftwerke liefern. Beide Felder gehen von 0 bis 100 MW. Ist die blaue Kurve niedriger als die schwarze, gehen Lichter aus.';
  const zeit = (sp, text) => ({ fenster: 19 * STD, step: 2 * STD, spuren: sp, tLabel: 'Uhr', tFmt: t => String(Math.round((5 + t / STD) % 24)), lauf: () => st.lauf && !st.ende, text });
  const g = { zeit: { label: 'Uhrzeit', get: () => uhr(st.h) }, bed: { label: 'Bedarf', get: () => fmt(last.d, 0) + ' MW' }, ang: { label: 'Angebot', cls: 'u', get: () => fmt(last.s, 0) + ' MW' },
    preis: { label: 'Strompreis', cls: 'i', get: () => fmt(st.preis, 0) + ' ct/kWh' }, co2: { label: 'CO₂ heute', get: () => fmt(st.co2, 0) + ' t' }, sp: { label: 'Speicher', cls: 'u', get: () => fmt(st.sp * 100, 0) + ' %' } };
  const BASIS = ['stadt', 'netz', 'leitwarte', 'wetter'];
  const ansicht = { zoom: 1 };
  lab.versuch({ name: 'Licht für alle', frage: 'Bring die Stadt durch einen ganzen Tag, ohne dass ein Haus dunkel wird. Kohle und Gas stellst du selbst ein. Achte auf den Morgen und auf den Abend.',
    parts: [...BASIS, 'kohle', 'gas', 'wind', 'solar'], params: ['kohle', 'gas'], wahl: [wetterWahl], buttons: knoepfe, licht: false, ansicht,
    gauges: [g.zeit, g.bed, g.ang, g.co2], zeit: zeit(spuren(co2Spur), () => BILD),
    enter() { nWind.set(2); nSolar.set(1); kohle.set(35); gas.set(10); neuerTag(); lab.aktualisiere(); } });
  lab.versuch({ name: 'Wind und Sonne', frage: 'Das Kohlekraftwerk ist abgeschaltet. Versorge die Stadt mit Wind, Sonne und so wenig Gas wie möglich. Ziel: kein Stromausfall und höchstens 200 Tonnen CO₂. Tipp: Du darfst während des Tages nachregeln.',
    parts: [...BASIS, 'gas', 'wind', 'solar'], params: ['nWind', 'nSolar', 'gas'], wahl: [wetterWahl], buttons: knoepfe, licht: false, ansicht,
    gauges: [g.zeit, g.bed, g.ang, g.co2], zeit: zeit(spuren(co2Spur), () => BILD + ' Mittags liefert die Sonne viel, abends nichts. Der Wind schwankt mit dem Wetter.'),
    enter() { nWind.set(4); nSolar.set(2); gas.set(30); neuerTag(); lab.aktualisiere(); } });
  lab.versuch({ name: 'Der Strompreis', frage: 'Jetzt gibt es einen großen Speicher. Er lädt, wenn zu viel Energie da ist, und gibt sie ab, wenn sie fehlt. Ziel: kein Stromausfall und im Schnitt höchstens 14 ct pro kWh. Eine Kilowattstunde (kWh) ist eine Energiemenge: So viel überträgt ein Wasserkocher in einer halben Stunde.',
    parts: [...BASIS, 'gas', 'wind', 'solar', 'speicher'], params: ['nWind', 'nSolar', 'gas'], wahl: [wetterWahl], buttons: knoepfe, licht: false, ansicht,
    gauges: [g.zeit, g.bed, g.sp, g.preis], zeit: zeit(spuren(preisSpur), () => 'Orange: der Strompreis. Er springt nach oben, sobald Gas gebraucht wird oder Energie fehlt.'),
    enter() { nWind.set(4); nSolar.set(3); gas.set(20); neuerTag(); lab.aktualisiere(); } });
  addEventListener('labor:bereit', e => { if (e.detail.erst) { lab.setToggle('namen', true);
    /* Handy: Bedienfeld nach dem Aufbau eingeklappt, damit die Stadt zu sehen ist */
    if (innerWidth <= 700 && !document.getElementById('ui').classList.contains('zu')) { document.getElementById('ui-tab').click(); setTimeout(() => meldung('Oben am Griff klappst du das Bedienfeld auf. Dort stellst du die Kraftwerke ein.'), 600); } } });
  window.__stadt = { st, neuerTag, bedarf };
  return lab;
}
