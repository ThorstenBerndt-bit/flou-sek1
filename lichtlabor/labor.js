/* Das Lichtlabor (Sek I, Optik 5/6): Schatten und Bilder auf der optischen Bank.
   Lichtquellen, Gegenstände, Lochblende, Linse und Schirm stehen auf Reitern und lassen sich an den Griffen verschieben.
   Der Schirm zeigt, was dort ankommt: Für jeden Punkt der Lichtquelle wird gerechnet, wohin sein Licht fällt.
   Bau und Bedienung wie die Labore im Lernpfad (../stadt/lab-core.js). 1 Einheit = 10 cm, Positionen auf der Bank in cm. */
import * as THREE from 'three';
import { createLab, C, fmt, rbox, rcyl, kugel, stab, setStab, mat, toon, schild, text, canvasTex, griff, modell } from '../stadt/lab-core.js';

const V3 = THREE.Vector3, INK = '#3f3c38', FONT = 'Figtree,"Avenir Next","Segoe UI",system-ui,sans-serif';
const BANK_Y = 0.18, HY = 1.15, X0 = -5;             /* Strahlhöhe über dem Tisch, Bank von x = −5 (0 cm) bis x = 5 (100 cm) */
const SB = 2.4, SH = 1.8, PPC = 20;                  /* Schirm 24 cm × 18 cm, Bild mit 20 Pixeln je cm */
const RB = 2;                                        /* Ball: Durchmesser 4 cm */
const wx = s => X0 + s / 10;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));

/* ------------------------------------------------------------ Geräte (wie im Lernpfad, Schirm zur Kamera hin) */
function optischeBank(len) {
  const g = new THREE.Group(), sch = rbox(len, 0.14, 0.34, C.tinte, 0.05); sch.position.y = 0.11; g.add(sch);
  for (const s of [-1, 1]) { const f = rbox(0.2, 0.06, 0.7, C.tinte, 0.03); f.position.set(s * (len / 2 - 0.2), 0.03, 0); g.add(f); }
  const sk = schild(len - 0.1, 0.12, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.fillStyle = INK; const n = Math.round((len - 0.1) * 10);
    c.font = `700 ${Math.round(H * 0.5)}px ${FONT}`; c.textBaseline = 'alphabetic';
    for (let i = 0; i <= n; i++) { const x = i / n * W, big = i % 5 === 0; c.lineWidth = big ? 5 : 2.4; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H * (big ? 0.36 : 0.22)); c.stroke();
      if (i % 10 === 0) { c.textAlign = i === 0 ? 'left' : i === n ? 'right' : 'center'; c.fillText(String(i), x + (i === 0 ? 3 : 0), H * 0.9); } } }, 400);
  sk.position.set(0, 0.11, 0.172); g.add(sk); return g;
}
function reiter(hy) {
  const g = new THREE.Group(), f = rbox(0.3, 0.12, 0.46, C.tinte, 0.04); f.position.y = BANK_Y + 0.06; g.add(f);
  g.add(stab([0, BANK_Y + 0.1, 0], [0, hy, 0], 0.028, C.metall, 'metall'));
  const gk = griff(0.09); gk.position.set(0, BANK_Y + 0.07, 0.36); g.add(gk); g.userData.griff = gk; return g;
}
/* Leuchtendes Material: im hellen Raum sanft, im dunklen Raum voll */
const leucht = (color, e = 0xfff0c0) => toon({ color, emissive: e, emissiveIntensity: 0.6 });
/* Dünne Linie als Modell (Randstrahl), immer sichtbar */
function linie(farbe) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1, 8), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.9, depthWrite: false }));
  m.renderOrder = 16; m.userData.modell = true; m.visible = false; return m;
}
/* Fünfzackiger Stern in der y-z-Ebene, Radius r (Einheiten) */
function sternPunkte(r, n = 5) { const p = []; for (let i = 0; i < 2 * n; i++) { const a = Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * 0.45 : r; p.push([rr * Math.sin(a), rr * Math.cos(a)]); } return p; } /* [z, y] */

/* ------------------------------------------------------------ Gegenstände zum Abbilden (Punkte in cm, y nach oben, z zur Kamera) */
/* Das F liest sich richtig, wenn man von der Kamera (von +x) darauf schaut: Stiel bei +z, Balken nach −z */
function fPunkte() { const P = [], s = 0.12, R = [[-2, 2, 0.4, 1.0], [1.4, 2, -1.3, 1.0], [-0.1, 0.5, -0.9, 1.0]]; /* [y0, y1, z0, z1] */
  for (const [y0, y1, z0, z1] of R) for (let y = Math.min(y0, y1) + s / 2; y < Math.max(y0, y1); y += s) for (let z = Math.min(z0, z1) + s / 2; z < Math.max(z0, z1); z += s) P.push({ y, z, L: 1, f: [255, 246, 214], dA: s * s });
  return P; }
function kerzePunkte() { const P = [];
  for (let y = 1.0; y < 2.6; y += 0.07) { const t = (y - 1.0) / 1.6, w = 0.32 * Math.sin(Math.PI * Math.pow(t, 0.7)) + 0.02; for (let z = -w; z <= w; z += 0.07) P.push({ y, z, L: 1.3, f: t > 0.35 ? [255, 212, 87] : [255, 236, 170], dA: 0.0049 }); }
  for (let y = -3.0; y < 0.9; y += 0.14) for (let z = -0.75; z <= 0.75; z += 0.14) P.push({ y, z, L: 0.07, f: [251, 246, 239], dA: 0.0196 });
  return P; }
const F_P = fPunkte(), K_P = kerzePunkte();

export default function () {
  const lab = createLab({ id: 'lichtlabor', titel: 'Das Lichtlabor', tisch: { w: 13, d: 6 }, licht: true, hoehe: 2.6, versucheKurz: true, zettel: [5.3, 2.2, -0.2], onLicht: d => lichtWechsel(d),
    intro: 'Hallo, ich bin Flou. Das ist unser Lichtlabor. Auf der optischen Bank stehen Lampen, Gegenstände und ein Schirm. Hier untersuchst du Schatten und Bilder. Ich stelle dir kurz vor, was auf dem Tisch steht.' });
  const st = { quelle: 'lampe', ding: 'ball', optik: 'keine', key: '', rows: 0, S: 0, kern: 0, halb: 0, bildH: 0, fleck: 0, hell: 0, aufbau: true };
  const P = {
    pL: lab.param('pL', { label: 'Lampe steht bei', min: 4, max: 96, step: 1, value: 75, unit: 'cm', dec: 0 }),
    pG: lab.param('pG', { label: 'Gegenstand steht bei', min: 4, max: 96, step: 1, value: 45, unit: 'cm', dec: 0 }),
    pO: lab.param('pO', { label: 'Loch / Linse steht bei', min: 4, max: 96, step: 1, value: 40, unit: 'cm', dec: 0 }),
    pS: lab.param('pS', { label: 'Schirm steht bei', min: 4, max: 96, step: 1, value: 10, unit: 'cm', dec: 0 }),
    d: lab.param('d', { label: 'Lochgröße', min: 0.5, max: 10, step: 0.5, value: 2, unit: 'mm', dec: 1 }),
    f: lab.param('f', { label: 'Brennweite', min: 5, max: 20, step: 5, value: 10, unit: 'cm', dec: 0 }),
    D: lab.param('D', { label: 'Öffnung der Linse', min: 2, max: 40, step: 2, value: 30, unit: 'mm', dec: 0 }),
    a: lab.param('a', { label: 'Abstand der Lampen', min: 0, max: 16, step: 1, value: 8, unit: 'cm', dec: 0 })
  };
  const lampen = { an1: true, an2: true };

  /* ---------------- Bank und Schirm */
  const bank = optischeBank(10.2); lab.part('bank', bank, { label: 'Die optische Bank', text: 'Eine Schiene mit Zentimeter-Skala. Alles, was darauf steht, sitzt auf einem Reiter. An der schwarzen Kugel am Reiter kannst du ihn verschieben.' });

  const schirmG = reiter(HY - SH / 2 - 0.02); { const r = rbox(0.06, SH + 0.12, SB + 0.12, C.weiss, 0.03); r.position.y = HY; schirmG.add(r); }
  const tex = canvasTex(SB * 10 * PPC, SH * 10 * PPC, () => {});
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(SB, SH), toon({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  fl.rotation.y = Math.PI / 2; fl.position.set(0.033, HY, 0); fl.userData.modell = true; schirmG.add(fl); lab.glow(fl.material, 0.35, 1.0);
  /* Im dunklen Raum leuchtet der Schirm nur mit dem Licht, das gerechnet bei ihm ankommt. Die Raumlichter (auch die Lampe in der Szene) wirken
     nicht noch einmal darauf. Höchstwert unter der Schwelle des Leuchtens (Bloom), damit nur ein sehr nah stehendes Licht den Schirm blendet. */
  const flHell = fl.material, flDunkel = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.62, 0.62, 0.62), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  schirmG.userData.tex = tex;
  lab.part('schirm', schirmG, { label: 'Der Schirm', text: 'Ein weißer Schirm mit Zentimeter-Teilung. Er zeigt, wo Licht ankommt und wo nicht. Unten in der Leiste findest du ihn auch groß.' });

  /* ---------------- Lichtquellen */
  const lampeG = reiter(HY - 0.24); lampeG.add(rbox(0.36, 0.2, 0.36, C.tinte, 0.05).translateY(HY - 0.22));
  const birnen = [0, 1].map(() => { const g = new THREE.Group(); const fa = rcyl(0.07, 0.16, 0x9aa0a8, 0.02, 'metall'); fa.position.y = -0.2; g.add(fa);
    const gl = kugel(0.14, 0xfff6c9); gl.material = leucht(0xfff6c9); gl.castShadow = false; g.add(gl); lab.glow(gl.material, 0.7, 1.6);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd457, transparent: true, opacity: 0.28, depthWrite: false })); halo.userData.modell = true; g.add(halo);
    g.userData = { gl, halo }; g.position.y = HY; lampeG.add(g); return g; });
  const quer = stab([0, HY - 0.2, -0.9], [0, HY - 0.2, 0.9], 0.025, C.metall, 'metall'); lampeG.add(quer);
  const flaeche = new THREE.Group(); { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 10, 40), mat(C.tinte)); ring.rotation.y = Math.PI / 2; flaeche.add(ring);
    const sc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), leucht(0xfff6c9)); sc.rotation.y = -Math.PI / 2; sc.position.x = -0.01; flaeche.add(sc); lab.glow(sc.material, 0.7, 1.6);
    const rk = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat(0xf1ebe3)); rk.rotation.y = Math.PI / 2; rk.position.x = 0.02; flaeche.add(rk);
    flaeche.position.y = HY; lampeG.add(flaeche); }
  lab.part('lampe', lampeG, { label: 'Die Lampe', text: 'Eine kleine, helle Glühlampe. Ihr Licht läuft von ihr aus in alle Richtungen geradeaus.' });

  const fG = reiter(HY - 0.42); { const k = rbox(0.4, 0.7, 0.7, C.gelb, 0.08); k.position.set(0.1, HY, 0); fG.add(k);
    const zeichne = (c, W, H, spiegel) => { c.fillStyle = '#3f3c38'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff6d6'; const u = W / 6;
      for (const p of F_P) { const x = W / 2 + (spiegel ? -p.z : p.z) * u, y = H / 2 - p.y * u; c.fillRect(x - u * 0.07, y - u * 0.07, u * 0.14, u * 0.14); } };
    const vorn = schild(0.6, 0.6, (c, W, H) => zeichne(c, W, H, false), 300); vorn.material = toon({ map: vorn.material.map, emissive: 0xffffff, emissiveMap: vorn.material.map, emissiveIntensity: 0.5 }); lab.glow(vorn.material, 0.5, 1.2);
    vorn.rotation.y = -Math.PI / 2; vorn.position.set(-0.105, HY, 0); fG.add(vorn);
    const hinten = schild(0.6, 0.6, (c, W, H) => zeichne(c, W, H, true), 300); hinten.material = toon({ map: hinten.material.map, emissive: 0xffffff, emissiveMap: hinten.material.map, emissiveIntensity: 0.5 }); lab.glow(hinten.material, 0.5, 1.2);
    hinten.rotation.y = Math.PI / 2; hinten.position.set(0.305, HY, 0); fG.add(hinten); }
  lab.part('leuchtF', fG, { label: 'Das Leucht-F', text: 'Ein Leuchtkasten mit einem F aus Licht, 4 cm hoch. Am F siehst du sofort, ob ein Bild auf dem Kopf steht oder seitenverkehrt ist.' });

  const kerzeG = reiter(HY - 0.62); const flamme = new THREE.Group(); { const k = rcyl(0.075, 0.39, 0xfbf6ef, 0.02); k.position.y = HY - 0.3; kerzeG.add(k);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.16, 16), leucht(0xffd457, 0xffc040)); t.position.y = 0.08; flamme.add(t); lab.glow(t.material, 1.0, 1.8);
    const b = kugel(0.034, 0xffd457); b.material = t.material; b.castShadow = false; flamme.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd457, transparent: true, opacity: 0.25, depthWrite: false })); h.position.y = 0.06; h.userData.modell = true; flamme.add(h);
    flamme.position.y = HY + 0.13; kerzeG.add(flamme); }
  lab.part('kerze', kerzeG, { label: 'Die Kerze', text: 'Eine Kerze. Nur die Flamme leuchtet selbst. Der Kerzenkörper wird von ihr ein wenig beleuchtet.' });

  /* Im dunklen Raum beleuchtet die Lichtquelle Tisch, Bank und Geräte: Punktlicht mit Abstandsgesetz (decay 2), Schatten vom Ball auf den Tisch */
  const raumLicht = new THREE.PointLight(0xfff0cf, 0, 0, 2); raumLicht.visible = false; raumLicht.castShadow = true; raumLicht.shadow.mapSize.set(512, 512); raumLicht.shadow.bias = -0.002; raumLicht.shadow.radius = 2;
  raumLicht.shadow.camera.near = 0.2; raumLicht.shadow.camera.far = 16; lab.scene.add(raumLicht);
  /* Gehäuse und Stativ der Lichtquellen sitzen direkt am Punktlicht: Sie würden grell angestrahlt und einen eckigen Schatten unter die Lampe werfen.
     Im dunklen Raum bekommen sie deshalb ein dunkles, unbeleuchtetes Material und werfen keinen Schatten. Die Kerze bleibt, wie sie ist: Ihr Wachs wird von der Flamme beleuchtet. */
  const ohneEigenlicht = [];
  [lampeG, fG].forEach(g => g.traverse(o => { if (!o.isMesh || (o.material.emissive && o.material.emissive.getHex() !== 0) || o.material.transparent || o.material.isMeshBasicMaterial) return;
    const c = o.material.color ? o.material.color.clone().multiplyScalar(0.18) : new THREE.Color(0x111111);
    ohneEigenlicht.push({ o, hell: o.material, dunkel: new THREE.MeshBasicMaterial({ color: c, map: o.material.map || null }), schatten: o.castShadow }); }));
  function lichtWechsel(d) { fl.material = d ? flDunkel : flHell; for (const e of ohneEigenlicht) { e.o.material = d ? e.dunkel : e.hell; e.o.castShadow = d ? false : e.schatten; } st.key = ''; }

  /* ---------------- Gegenstände für Schatten */
  const dingG = reiter(HY - 0.2); const ball = kugel(RB / 10, C.rot); ball.position.y = HY; dingG.add(ball);
  const sternM = (() => { const sh = new THREE.Shape(); sternPunkte(0.25).forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y))); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); geo.translate(0, 0, -0.015); const m = new THREE.Mesh(geo, mat(C.gelb)); m.rotation.y = Math.PI / 2; m.position.y = HY; m.castShadow = true; return m; })();
  dingG.add(sternM);
  lab.part('ding', dingG, { label: 'Ball und Stern', text: 'Ein Ball mit 4 cm Durchmesser. Du kannst ihn gegen einen Stern aus Pappe tauschen.' });

  /* ---------------- Lochblende und Linse */
  const lochG = reiter(HY - 0.42); const lochTex = canvasTex(256, 256, () => {});
  { const r = rbox(0.05, 0.8, 0.8, C.weiss, 0.03); r.position.y = HY; lochG.add(r);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), toon({ map: lochTex, transparent: true })); p.rotation.y = s * Math.PI / 2; p.position.set(s * 0.027, HY, 0); lochG.add(p); } }
  const lochSchild = text('', 0.5, 0.1, { size: 0.8 }); lochSchild.rotation.y = Math.PI / 2; lochSchild.position.set(0.03, HY + 0.47, 0); lochG.add(lochSchild);
  lab.part('loch', lochG, { label: 'Die Lochblende', text: 'Eine dunkle Platte mit einem runden Loch. Wie groß das Loch ist, stellst du am Regler ein.' });

  const linseG = reiter(HY - 0.42); { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 36), mat(C.weiss)); ring.rotation.y = Math.PI / 2; ring.position.y = HY; linseG.add(ring);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), mat(C.glas, 'glas')); gl.scale.set(0.2, 1, 1); gl.position.y = HY; gl.userData.huelle = true; linseG.add(gl); }
  const blendeRing = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.3, 40), mat(C.tinte)); blendeRing.rotation.y = Math.PI / 2; blendeRing.position.set(0.06, HY, 0); linseG.add(blendeRing);
  const linseSchild = text('', 0.56, 0.1, { size: 0.8 }); linseSchild.rotation.y = Math.PI / 2; linseSchild.position.set(0.03, HY + 0.43, 0); linseG.add(linseSchild);
  lab.part('linse', linseG, { label: 'Die Sammellinse', text: 'Eine Sammellinse aus Glas. Brennweite und Öffnung stellst du am Regler ein.' });

  /* ---------------- Randstrahlen (Modell) */
  const linien = Array.from({ length: 12 }, (_, i) => { const m = linie(i < 6 ? 0xe9602b : 0x4a97f2); lab.scene.add(m); return m; });
  lab.toggle('rand', 'Randstrahlen', () => { st.key = ''; }, { wenn: () => lab.vi !== 5 });

  /* ---------------- Wer steht auf der Bank? */
  const istSchatten = () => ['lampe', 'zwei', 'gross'].includes(st.quelle);
  const quellTeil = () => (istSchatten() ? 'lampe' : st.quelle === 'F' ? 'leuchtF' : 'kerze');
  const optikTeil = () => (st.optik === 'loch' ? 'loch' : st.optik === 'linse' ? 'linse' : null);
  const mitDing = () => istSchatten() && st.optik === 'keine';
  const teile = () => ['bank', 'schirm', quellTeil(), ...(mitDing() ? ['ding'] : []), ...(optikTeil() ? [optikTeil()] : [])];
  const pos = { lampe: 'pL', leuchtF: 'pL', kerze: 'pL', ding: 'pG', loch: 'pO', linse: 'pO', schirm: 'pS' };
  /* Reihenfolge auf der Bank: Schirm links, Lichtquelle rechts, dazwischen Gegenstand oder Blende/Linse */
  function bereich(k) { const s = P.pS.v, l = P.pL.v, m = mitDing() ? P.pG.v : optikTeil() ? P.pO.v : null, mid = m !== null;
    if (k === 'pS') return [4, (mid ? m : l) - 6]; if (k === 'pL') return [(mid ? m : s) + 6, 96]; return [s + 6, l - 6]; }
  for (const k of ['pS', 'pG', 'pO', 'pL']) P[k].on(() => { const [a, b] = bereich(k); if (P[k].v < a) P[k].set(a); else if (P[k].v > b) P[k].set(b); st.key = ''; });
  for (const k of ['d', 'f', 'D', 'a']) P[k].on(() => { st.key = ''; });

  for (const [teil, k] of Object.entries(pos)) {
    const g = lab.parts[teil].obj;
    lab.handle({ kind: 'achse', pick: g, axis: new V3(1, 0, 0), scale: 10, get: () => P[k].v, set: v => { const [a, b] = bereich(k); return P[k].set(cl(v, a, b)); },
      active: () => lab.built(teil) && teile().includes(teil), guide: [[X0 + 0.4, BANK_Y + 0.25, 0.36], [-X0 - 0.4, BANK_Y + 0.25, 0.36]],
      ring: { pos: () => g.userData.griff.getWorldPosition(new V3()), r: 0.17 } });
  }

  /* ---------------- Was kommt auf dem Schirm an? */
  const off = document.createElement('canvas'); off.width = SB * 10 * PPC; off.height = SH * 10 * PPC; const og = off.getContext('2d', { willReadFrequently: true });
  const quellenPunkte = () => { const a = P.a.v;
    if (st.quelle === 'lampe') return [{ y: 0, z: 0, w: 1 }];
    if (st.quelle === 'zwei') return [{ y: 0, z: a / 2, w: lampen.an1 ? 0.5 : 0 }, { y: 0, z: -a / 2, w: lampen.an2 ? 0.5 : 0 }];
    const Q = [], r = Math.max(0.5, a / 2); for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { const y = (i - 7) / 7 * r, z = (j - 7) / 7 * r; /* 15 × 15 Punkte: Halbschatten ohne Treppen */ if (y * y + z * z <= r * r * 1.02) Q.push({ y, z, w: 1 }); }
    Q.forEach(q => { q.w = 1 / Q.length; }); return Q; };
  /* Schatten (ohne Blende und Linse): Jeder Lampenpunkt beleuchtet den Schirm, der Gegenstand spart seinen Schatten aus.
     Wie hell ein Punkt des Schirms ist, folgt aus dem Abstandsgesetz: E ~ cos(Einfallswinkel) / r² = R / r³ (R = Lampe bis Schirm, r = Lampe bis Punkt).
     Zum Rand hin wird der Schirm etwas dunkler. Anzeige: v = 1 − e^(−x), damit brennt nichts aus. */
  const AN = new Float32Array(SB * 10 * PPC * SH * 10 * PPC), DIFF = new Float32Array((SB * 10 * PPC + 1) * SH * 10 * PPC);
  const LAMPE = [255, 246, 214], RAUM_HELL = [111, 106, 102], RAUM_DUNKEL = [21, 19, 32];
  /* Belichtung mit teilweiser Anpassung wie beim Auge: B wächst mit R. Die Bestrahlungsstärke fällt mit 1/R² (doppelter Abstand: ein Viertel),
     angezeigt wird ungefähr 1/R (doppelter Abstand: deutlich dunkler, aber nicht schwarz). So bleiben Kern- und Halbschatten in jedem Abstand gut unterscheidbar. */
  const R0 = 40, bel = R => (lab.dark ? 1.4 : 2.8) * R / R0;
  const tonemap = x => 1 - Math.exp(-x), maske = document.createElement('canvas');
  let bildPuffer = null; const bild = () => (bildPuffer ||= og.createImageData(og.canvas.width, og.canvas.height));
  function maleSchatten() {
    const L = P.pL.v, G = P.pG.v, S = P.pS.v, R = L - S, m = R / (L - G), u = PPC, W = og.canvas.width, H = og.canvas.height;
    const on = quellenPunkte().filter(q => q.w > 0), wSum = on.reduce((a, q) => a + q.w, 0);
    /* Anteil der Lampe, der von jedem Bildpunkt aus zu sehen ist: 1 = voll beleuchtet, 0 = Kernschatten, dazwischen Halbschatten */
    /* Der Schatten eines Lampenpunkts ist der Umriss des Gegenstands, um m vergrößert und verschoben. Den Umriss einmal (mit Kantenglättung) rastern,
       dann für jeden Lampenpunkt verschoben abziehen. */
    AN.fill(wSum);
    const zPx = x => (W / 2 - x) / u, yPx = y => (H / 2 - y) / u;
    const rr = (st.ding === 'ball' ? RB : 2.5) * m * u, n = Math.min(Math.ceil(2 * rr) + 4, 3 * Math.max(W, H)), mc = maske.getContext('2d', { willReadFrequently: true });
    maske.width = maske.height = n; mc.clearRect(0, 0, n, n); mc.fillStyle = '#fff'; mc.beginPath();
    if (st.ding === 'ball') mc.arc(n / 2, n / 2, rr, 0, Math.PI * 2); else sternPunkte(2.5).forEach(([z, y], i) => { const x = n / 2 - z * m * u, yy = n / 2 - y * m * u; i ? mc.lineTo(x, yy) : mc.moveTo(x, yy); });
    mc.closePath(); mc.fill();
    const md = mc.getImageData(0, 0, n, n).data;
    /* Umriss zerlegen: volle Strecken je Zeile (schnell über Differenzen) und Randpunkte mit Teilbedeckung */
    const runs = [], rand = [];
    for (let j = 0; j < n; j++) { let i0 = -1; for (let i = 0; i <= n; i++) { const a = i < n ? md[(j * n + i) * 4 + 3] : 0;
      if (a === 255) { if (i0 < 0) i0 = i; continue; } if (i0 >= 0) { runs.push(j, i0, i - 1); i0 = -1; } if (a) rand.push(j, i, a / 255); } }
    DIFF.fill(0); const W1 = W + 1;
    for (const q of on) { const ix = Math.round(W / 2 - q.z * (1 - m) * u - n / 2), iy = Math.round(H / 2 - q.y * (1 - m) * u - n / 2), w = q.w;
      for (let r = 0; r < runs.length; r += 3) { const y = iy + runs[r]; if (y < 0 || y >= H) continue; const x0 = Math.max(0, ix + runs[r + 1]), x1 = Math.min(W - 1, ix + runs[r + 2]); if (x0 > x1) continue;
        DIFF[y * W1 + x0] -= w; DIFF[y * W1 + x1 + 1] += w; }
      for (let r = 0; r < rand.length; r += 3) { const y = iy + rand[r], x = ix + rand[r + 1]; if (x >= 0 && y >= 0 && x < W && y < H) AN[y * W + x] -= w * rand[r + 2]; } }
    for (let y = 0; y < H; y++) { let acc = 0; for (let x = 0; x < W; x++) { acc += DIFF[y * W1 + x]; AN[y * W + x] += acc; } }
    /* Mitte der leuchtenden Punkte: von dort aus rechnen wir Abstand und Einfallswinkel */
    const zm = wSum ? on.reduce((a, q) => a + q.z * q.w, 0) / wSum : 0, ym = wSum ? on.reduce((a, q) => a + q.y * q.w, 0) / wSum : 0;
    const raum = lab.dark ? RAUM_DUNKEL : RAUM_HELL, B = bel(R), im = bild(), d = im.data;
    for (let j = 0; j < H; j++) { const dy = yPx(j + 0.5) - ym; for (let i = 0; i < W; i++) { const k = j * W + i, dz = zPx(i + 0.5) - zm, r2 = R * R + dy * dy + dz * dz;
      const v = tonemap(B * Math.max(0, AN[k]) * R0 * R0 * R / (r2 * Math.sqrt(r2)));
      for (let c = 0; c < 3; c++) d[k * 4 + c] = raum[c] + (LAMPE[c] - raum[c]) * v; d[k * 4 + 3] = 255; } }
    og.putImageData(im, 0, 0);
    /* Messwerte entlang der Mittellinie (z-Richtung): Kern = von keiner Quelle beleuchtet, außen = Rand des ganzen Schattens */
    const r = (st.ding === 'ball' ? RB : 2.5) * m;
    if (on.length) { const lo = on.map(q => q.z * (1 - m) - r), hi = on.map(q => q.z * (1 - m) + r);
      st.kern = Math.max(0, Math.min(...hi) - Math.max(...lo)); st.halb = Math.max(...hi) - Math.min(...lo); st.S = st.halb; } else { st.kern = st.halb = st.S = 0; }
    st.hell = tonemap(B * wSum * R0 * R0 / (R * R));
  }
  /* Bild durch Loch oder Linse. Jeder Punkt des Gegenstands schickt Licht durch die Öffnung; auf dem Schirm wird er zu einem Fleck.
     Alle Punkte liegen gleich weit vor der Öffnung, also haben alle Flecken dieselbe Größe: scharfes Bild berechnen, dann mit dem Fleck weichzeichnen.
     Helligkeit wie bei einer Kamera: Bestrahlungsstärke mal Belichtung, für Loch und Linse mit eigener Belichtung (wie ein Auge, das sich anpasst). */
  const BW = SB * 10 * PPC, BH = SH * 10 * PPC, KAN = [new Float32Array(BW * BH), new Float32Array(BW * BH), new Float32Array(BW * BH)], TMP = new Float32Array(BW * BH);
  const lampenPunkte = () => { const P2 = []; for (const q of quellenPunkte()) { if (q.w <= 0) continue; for (let y = -0.5; y <= 0.5; y += 0.1) for (let z = -0.5; z <= 0.5; z += 0.1) if (y * y + z * z <= 0.26) P2.push({ y: q.y + y, z: q.z + z, L: 3 * q.w, f: [255, 246, 214], dA: 0.01 }); } return P2; };
  function box(a, r, horiz) { if (r < 1) return; const n = horiz ? BW : BH, m = horiz ? BH : BW, st1 = horiz ? 1 : BW, st2 = horiz ? BW : 1, k = 1 / (2 * r + 1);
    for (let j = 0; j < m; j++) { const o = j * st2; let acc = 0; for (let i = -r; i <= r; i++) acc += a[o + cl(i, 0, n - 1) * st1];
      for (let i = 0; i < n; i++) { TMP[i] = acc * k; acc += a[o + Math.min(n - 1, i + r + 1) * st1] - a[o + Math.max(0, i - r) * st1]; }
      for (let i = 0; i < n; i++) a[o + i * st1] = TMP[i]; } }
  function maleBild() {
    const L = P.pL.v, S = P.pS.v, pts = istSchatten() ? lampenPunkte() : st.quelle === 'F' ? F_P : K_P, u = PPC;
    if (!optikTeil()) { const R = L - S, E = pts.reduce((s2, p) => s2 + p.L * p.dA, 0) / (Math.PI * R * R) * 1500, raum = lab.dark ? RAUM_DUNKEL : RAUM_HELL, im = bild(), d = im.data;
      /* Licht des ganzen Gegenstands fällt überall hin: kein Bild, nur Helligkeit, nach außen etwas schwächer (cos³) */
      for (let j = 0; j < BH; j++) { const dy = (BH / 2 - j - 0.5) / u; for (let i = 0; i < BW; i++) { const dz = (BW / 2 - i - 0.5) / u, c3 = Math.pow(R * R / (R * R + dy * dy + dz * dz), 1.5), v = tonemap(E * c3 * bel(R) / 1.4), k = j * BW + i;
        for (let c = 0; c < 3; c++) d[k * 4 + c] = raum[c] + (LAMPE[c] - raum[c]) * v; d[k * 4 + 3] = 255; } }
      og.putImageData(im, 0, 0); st.bildH = 0; st.fleck = 0; st.hell = tonemap(E * bel(R) / 1.4); return; }
    const O = P.pO.v, g = L - O, b = O - S, Dap = st.optik === 'loch' ? P.d.v / 10 : P.D.v / 10, f = st.optik === 'linse' ? P.f.v : Infinity;
    const dia = Dap * Math.abs(1 - b * (1 / f - 1 / g)), A = Math.PI * Dap * Dap / 4, k = b / g, K = st.optik === 'loch' ? 1e5 : 60;
    KAN.forEach(c => c.fill(0)); const pxA = 1 / (u * u);
    for (const p of pts) { const x = BW / 2 + p.z * k * u, y = BH / 2 + p.y * k * u, xi = Math.floor(x), yi = Math.floor(y); if (xi < 0 || yi < 0 || xi >= BW - 1 || yi >= BH - 1) continue;
      const E = p.L * p.dA * A / (g * g) / pxA * K, fx = x - xi, fy = y - yi;
      for (let c = 0; c < 3; c++) { const v = E * p.f[c] / 255, a = KAN[c], i = yi * BW + xi; a[i] += v * (1 - fx) * (1 - fy); a[i + 1] += v * fx * (1 - fy); a[i + BW] += v * (1 - fx) * fy; a[i + BW + 1] += v * fx * fy; } }
    /* Fleck: Scheibe mit Durchmesser dia, angenähert durch drei Kastenfilter; mindestens so groß, dass die Punkte des Gegenstands zusammenwachsen */
    const sp = (istSchatten() ? 0.1 : st.quelle === 'F' ? 0.12 : 0.1) * k * u, sig = Math.max(dia * u / 2 / 1.6, sp * 0.55, 0.4), rb = Math.max(0, Math.round((Math.sqrt(4 * sig * sig + 1) - 1) / 2));
    for (const a of KAN) for (let r = 0; r < 3; r++) { box(a, rb, true); box(a, rb, false); }
    const im = og.getImageData(0, 0, BW, BH), d = im.data; let Emax = 0;
    for (let i = 0; i < BW * BH; i++) { const v0 = KAN[0][i], v1 = KAN[1][i], v2 = KAN[2][i]; Emax = Math.max(Emax, v0);
      d[i * 4] = Math.min(255, d[i * 4] + 255 * (1 - Math.exp(-v0))); d[i * 4 + 1] = Math.min(255, d[i * 4 + 1] + 255 * (1 - Math.exp(-v1))); d[i * 4 + 2] = Math.min(255, d[i * 4 + 2] + 255 * (1 - Math.exp(-v2))); }
    og.putImageData(im, 0, 0);
    st.bildH = (istSchatten() ? 0 : st.quelle === 'F' ? 4 : 5.6) * k; st.fleck = dia * 10; st.hell = 1 - Math.exp(-Emax); st.g = g; st.b = b;
  }
  function schirmMalen() {
    const key = [st.quelle, st.ding, st.optik, P.pL.v, P.pG.v, P.pO.v, P.pS.v, P.d.v, P.f.v, P.D.v, P.a.v, lampen.an1, lampen.an2, lab.dark, lab.ready, lab.isOn('rand'), teile().every(t => lab.built(t))].join();
    if (key === st.key) return; st.key = key;
    const W = off.width, H = off.height; og.clearRect(0, 0, W, H); og.fillStyle = lab.dark ? '#151320' : '#6f6a66'; og.fillRect(0, 0, W, H);
    if (lab.built(quellTeil())) { if (istSchatten() && st.optik === 'keine') maleSchatten(); else maleBild(); }
    tex.redraw((c, W2, H2) => { c.drawImage(off, 0, 0); skala(c, W2, H2); });
    randstrahlen(); lochZeichnen();
  }
  /* Teilung: Auf dem hell beleuchteten Schirm (Schatten, kein Bild) dunkle Striche und Ziffern mit heller Kontur, auf dem dunklen Schirm mit Bild hell wie bisher */
  function skala(c, W, H) { const hellS = !optikTeil(), ink = hellS ? 'rgba(40,36,50,.78)' : 'rgba(255,255,255,.7)', halo = hellS ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.35)';
    c.font = `700 ${Math.round(H * 0.045)}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round';
    const strich = (x0, y0, x1, y1, big) => { c.lineWidth = (big ? 2.4 : 1.2) + 2; c.strokeStyle = halo; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.lineWidth = big ? 2.4 : 1.2; c.strokeStyle = ink; c.stroke(); };
    for (let i = -12; i <= 12; i++) { const x = W / 2 + i * PPC, big = i % 5 === 0; strich(x, H, x, H - (big ? 18 : 9), big);
      if (big && i) { c.lineWidth = 3; c.strokeStyle = halo; c.strokeText(String(Math.abs(i)), x, H - 22); c.fillStyle = ink; c.fillText(String(Math.abs(i)), x, H - 22); } }
    for (let i = -9; i <= 9; i++) { const y = H / 2 + i * PPC, big = i % 5 === 0; strich(0, y, big ? 18 : 9, y, big); }
    c.strokeStyle = hellS ? 'rgba(40,36,50,.18)' : 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); }
  function lochZeichnen() { const d = P.d.v;
    lochTex.redraw((c, W, H) => { c.fillStyle = '#3f3c38'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(W / 2, H / 2, Math.max(1.5, d / 2 / 70 * W * 1.6), 0, Math.PI * 2); c.fill(); c.globalCompositeOperation = 'source-over'; });
    lochSchild.userData.tex.redraw((c, W, H) => { c.fillStyle = INK; c.font = `800 ${Math.round(H * 0.66)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Loch ' + fmt(d, d % 1 ? 1 : 0) + ' mm', W / 2, H / 2 + 1); });
    linseSchild.userData.tex.redraw((c, W, H) => { c.fillStyle = INK; c.font = `800 ${Math.round(H * 0.66)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('f = ' + fmt(P.f.v, 0) + ' cm', W / 2, H / 2 + 1); });
    const r = cl(P.D.v / 2 / 100, 0.01, 0.28); blendeRing.geometry.dispose(); blendeRing.geometry = new THREE.RingGeometry(r, 0.3, 40); }
  /* Randstrahlen: bei Schatten von jeder Lampe an Ober- und Unterkante des Gegenstands vorbei, bei Bildern von Fußpunkt und Spitze durch die Mitte der Öffnung */
  function randstrahlen() { linien.forEach(l => { l.visible = false; }); if (!lab.isOn('rand') || !lab.ready) return;
    const L = P.pL.v, S = P.pS.v, pt = (s, y, z) => new V3(wx(s), HY + y / 10, z / 10); let n = 0;
    const zieh = (a, b, i) => { const m = linien[i]; if (!m) return; setStab(m, a, b); m.visible = true; };
    if (istSchatten() && st.optik === 'keine') { const G = P.pG.v, m = (L - S) / (L - G), r = st.ding === 'ball' ? RB : 2.5;
      quellenPunkte().filter(q => q.w > 0).slice(0, 2).forEach((q, j) => { for (const [dy, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const ey = q.y + (dy - q.y) * m, ez = q.z + (dz - q.z) * m; zieh(pt(L, q.y, q.z), pt(S, ey, ez), j * 6 + n++ % 6); } n = 0; }); return; }
    if (!optikTeil()) return; const O = P.pO.v, g = L - O, b = O - S, h = st.quelle === 'F' ? 2 : st.quelle === 'kerze' ? 2.5 : 0;
    for (const [y, i] of [[h, 0], [st.quelle === 'F' ? -2 : st.quelle === 'kerze' ? -3 : 0, 6]]) { zieh(pt(L, y, 0), pt(O, 0, 0), i); zieh(pt(O, 0, 0), pt(S, -y * b / g, 0), i + 1);
      if (st.optik === 'linse') { const Dh = P.D.v / 20, f = P.f.v, bb = 1 / (1 / f - 1 / g);
        for (const [s0, k] of [[Dh, 2], [-Dh, 4]]) { zieh(pt(L, y, 0), pt(O, s0, 0), i + k);
          /* reelles Bild (bb > 0): Strahl läuft zum Bildpunkt; virtuelles Bild: Strahl kommt scheinbar vom Bildpunkt vor der Linse */
          const ye = bb > 0 ? s0 + (-y * bb / g - s0) * (b / bb) : s0 + (s0 - y * -bb / g) * (b / -bb);
          zieh(pt(O, s0, 0), pt(S, ye, 0), i + k + 1); } } }
  }

  /* ---------------- Jedes Bild: Reiter an ihre Plätze, Lampen und Flamme, Schirm */
  let t = 0;
  lab.onFrame(dt => { t += dt;
    for (const [teil, k] of Object.entries(pos)) { const o = lab.parts[teil].obj; o.position.x += (wx(P[k].v) - o.position.x) * Math.min(1, dt * 14); }
    const zwei = st.quelle === 'zwei', gross = st.quelle === 'gross';
    birnen[0].position.z = zwei ? P.a.v / 20 : 0; birnen[1].position.z = -P.a.v / 20; birnen[1].visible = zwei; birnen[0].visible = !gross; quer.visible = zwei; flaeche.visible = gross; flaeche.scale.setScalar(Math.max(0.05, P.a.v / 20));
    birnen.forEach((bn, i) => { const an = !zwei || (i ? lampen.an2 : lampen.an1); bn.userData.gl.material.emissiveIntensity = an ? (lab.dark ? 1.6 : 0.7) : 0; bn.userData.halo.visible = an; bn.userData.halo.scale.setScalar(1 + 0.06 * Math.sin(t * 2.3 + i)); });
    flamme.scale.set(1, 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23), 1); flamme.rotation.z = 0.05 * Math.sin(t * 5);
    ball.visible = st.ding === 'ball'; sternM.visible = st.ding === 'stern'; blendeRing.visible = true;
    { const qt = quellTeil(), o = lab.parts[qt].obj, an = lab.dark && lab.built(qt) && (st.quelle !== 'zwei' || lampen.an1 || lampen.an2);
      /* Stärke in Candela (1 Einheit = 10 cm): Lampe hell, Leucht-F mittel, Kerze schwach und flackernd */
      raumLicht.visible = an; raumLicht.intensity = !an ? 0 : qt === 'lampe' ? (st.quelle === 'zwei' ? 1.2 * ((lampen.an1 ? 0.5 : 0) + (lampen.an2 ? 0.5 : 0)) : 1.2) : qt === 'leuchtF' ? 0.7 : 0.3 * (1 + 0.08 * Math.sin(t * 9));
      const zL = st.quelle === 'zwei' && lampen.an1 !== lampen.an2 ? (lampen.an1 ? 1 : -1) * P.a.v / 20 : 0; /* brennt nur eine der zwei Lampen, sitzt das Licht dort */
      raumLicht.position.set(o.position.x + (qt === 'leuchtF' ? -0.2 : 0), HY + (qt === 'kerze' ? 0.2 : 0), zL); }
    schirmMalen(); pruefeAuftraege(dt);
  });

  /* ---------------- Aufträge mit Kompetenzen */
  document.body.insertAdjacentHTML('beforeend', '<div id="auftrag" class="panel" aria-live="polite"></div><div id="tag" class="panel" role="status" hidden><b></b><p></p><div class="hin-b"><button type="button" id="tag-neu">Weiter</button></div></div>');
  document.getElementById('tag-neu').onclick = () => { document.getElementById('tag').hidden = true; };
  const LEHRER = /[?&]lehrer\b/.test(location.search);
  const erledigt = {};
  function zeigeAuftraege() { const v = lab.vi, A = VS[v]?.auftraege || [], el = document.getElementById('auftrag'); el.hidden = !A.length || !lab.ready;
    const naechst = A.findIndex((_, i) => !erledigt[v + '-' + i]);
    el.innerHTML = '<button class="au-k" type="button" aria-expanded="' + el.classList.contains('auf') + '"><b>Aufträge</b><span>' + A.filter((_, i) => erledigt[v + '-' + i]).length + ' von ' + A.length + '</span></button><ol>' +
      A.map((a, i) => `<li class="${erledigt[v + '-' + i] ? 'ok' : ''}${i === naechst ? ' next' : ''}"><i aria-hidden="true"></i><div><p>${a.t}</p>${LEHRER ? '<span>' + a.k + '</span>' : ''}</div></li>`).join('') + '</ol>'; }
  /* Auf dem Handy zeigt die Liste nur den nächsten offenen Auftrag, ein Tipp auf den Kopf klappt alle auf */
  document.getElementById('auftrag').addEventListener('click', e => { if (!e.target.closest('.au-k')) return; const el = document.getElementById('auftrag'); el.classList.toggle('auf'); zeigeAuftraege(); });
  let pz = 0;
  function pruefeAuftraege(dt) { pz += dt; if (pz < 0.25) return; pz = 0; if (!lab.ready) return; const v = lab.vi, A = VS[v]?.auftraege || [];
    A.forEach((a, i) => { const k = v + '-' + i; if (erledigt[k] || !a.ok()) return; erledigt[k] = true; zeigeAuftraege();
      const tg = document.getElementById('tag'); tg.querySelector('b').textContent = 'Geschafft!'; tg.querySelector('p').textContent = a.warum; tg.hidden = false; window.FLOU_STADT?.('joyHop'); }); }
  addEventListener('labor:bereit', zeigeAuftraege); addEventListener('labor:wechsel', e => { const v = VS[e.detail.vi]; if (v?.start) Object.assign(st, v.start()); st.key = ''; document.getElementById('tag').hidden = true; setTimeout(zeigeAuftraege, 0); });

  /* ---------------- Anzeigen, Messwerte, Wahl */
  const cm = v => fmt(v, 1) + ' cm';
  const g = {
    S: { label: 'Schatten', get: () => (st.quelle === 'lampe' ? cm(st.S) : '–') },
    aG: { label: 'Lampe bis Gegenstand', get: () => cm(P.pL.v - P.pG.v) },
    aS: { label: 'Lampe bis Schirm', get: () => cm(P.pL.v - P.pS.v) },
    kern: { label: 'Kernschatten', get: () => (st.kern > 0.05 ? cm(st.kern) : 'keiner') },
    halb: { label: 'Schatten außen', get: () => cm(st.halb) },
    bild: { label: 'Bild', get: () => (optikTeil() && !istSchatten() ? cm(st.bildH) + ' hoch' : '–') },
    fleck: { label: 'So groß wird ein Punkt', get: () => (optikTeil() ? fmt(st.fleck, 1) + ' mm' : '–') },
    g: { label: 'Gegenstand bis Loch/Linse', get: () => cm(P.pL.v - P.pO.v) },
    b: { label: 'Loch/Linse bis Schirm', get: () => cm(P.pO.v - P.pS.v) }
  };
  const quelleWahl = (opts) => ({ label: 'Lichtquelle', umbau: true, opts, get: () => st.quelle, set: k => { st.quelle = k; st.key = ''; lab.aktualisiere(); } });
  const dingWahl = { label: 'Gegenstand', opts: [['ball', 'Ball'], ['stern', 'Stern']], get: () => st.ding, set: k => { st.ding = k; st.key = ''; } };
  const optikWahl = { label: 'Dazwischen', umbau: true, opts: [['keine', 'nichts'], ['loch', 'Loch'], ['linse', 'Linse']], get: () => st.optik, set: k => { st.optik = k; st.key = ''; lab.aktualisiere(); } };
  const lampenKnopf = [{ label: 'Vordere Lampe an/aus', fn: () => { lampen.an1 = !lampen.an1; st.key = ''; } }, { label: 'Hintere Lampe an/aus', fn: () => { lampen.an2 = !lampen.an2; st.key = ''; } }];
  const schirmBlatt = { schirm: schirmG, schirmName: 'Schirm', schirmText: () => (istSchatten() && st.optik === 'keine' ? 'So sieht der Schirm von vorn aus. Die Teilung zeigt Zentimeter.' : optikTeil() ? 'Jeder Punkt des Gegenstands macht einen eigenen Fleck. Alle Flecken zusammen sind das Bild.' : 'Ohne Loch oder Linse fällt das Licht jedes Punktes überall hin. Der Schirm ist hell, aber es gibt kein Bild.') };
  const ansicht = { ziel: [-0.6, 1.0, 0], zoom: 1.45, handy: { ziel: [-1.2, 1.0, 0], zoom: 1.5 } };
  const dunkel = () => { if (!lab.dark) document.getElementById('b-licht')?.click(); };
  const setze = o => { for (const [k, v] of Object.entries(o)) if (P[k]) P[k].set(v); else st[k] = v; st.key = ''; lab.aktualisiere(); };
  const VS = [];
  const versuch = v => { VS.push(v); lab.versuch(v); };

  versuch({ name: 'Schatten', start: () => ({ quelle: 'lampe', optik: 'keine' }), frage: 'Verschiebe Lampe, Ball und Schirm an den Kugeln der Reiter. Wovon hängt ab, wie groß der Schatten wird?',
    parts: () => teile(), params: ['pL', 'pG', 'pS'], wahl: [dingWahl], ansicht, ...schirmBlatt,
    gauges: [g.S, g.aG, g.aS],
    mess: { cols: [{ k: 'aG', label: 'Lampe bis Ball in cm', dec: 0 }, { k: 'aS', label: 'Lampe bis Schirm in cm', dec: 0 }, { k: 'S', label: 'Schatten in cm', dec: 1 }],
      get: () => (st.ding === 'ball' ? { aG: P.pL.v - P.pG.v, aS: P.pL.v - P.pS.v, S: st.S } : null) },
    diag: { x: { label: 'Lampe bis Ball in cm', get: r => r.aG }, y: { label: 'Schatten in cm', get: r => r.S }, text: () => 'Je näher die Lampe am Ball steht, desto größer wird der Schatten.' },
    auftraege: [
      { t: 'Mach den Schatten des Balls genau 12 cm groß, dreimal so groß wie der Ball.', k: 'Erkenntnisgewinnung: gezielt verändern', ok: () => st.ding === 'ball' && Math.abs(st.S - 12) < 0.35,
        warum: 'Genau 12 cm. Der Schatten wird dreimal so groß, wenn der Schirm dreimal so weit von der Lampe weg ist wie der Ball.' },
      { t: 'Halte drei Messungen mit verschiedenen Abständen fest. Drück dazu jedes Mal „Messwert festhalten“.', k: 'Erkenntnisgewinnung: Messreihe aufnehmen', ok: () => (VS[0].rows || []).length >= 3,
        warum: 'Drei Messwerte. Schau dir im Diagramm an, wie Abstand und Schattengröße zusammenhängen.' },
      { t: 'Kann der Schatten kleiner werden als der Ball? Probier es aus.', k: 'Fachwissen: Schatten und Lichtausbreitung', ok: () => st.ding === 'ball' && st.S < 4.4,
        warum: 'Fast so klein wie der Ball, kleiner geht es mit einer kleinen Lampe nicht. Die Randstrahlen laufen hinter dem Ball immer auseinander.' }],
    enter: () => setze({ quelle: 'lampe', optik: 'keine', pS: 10, pG: 45, pL: 75 }) });

  versuch({ name: 'Kern- und Halbschatten', start: () => ({ quelle: st.quelle === 'gross' ? 'gross' : 'zwei', optik: 'keine' }), frage: 'Zwei Lampen oder eine große Lampe: Wo bleibt es ganz dunkel, wo nur halb? Verändere den Abstand der Lampen und schiebe den Ball.',
    parts: () => teile(), get params() { return ['a', 'pG', 'pS']; }, wahl: [quelleWahl([['zwei', 'zwei Lampen'], ['gross', 'große Lampe']]), dingWahl], get buttons() { return st.quelle === 'zwei' ? lampenKnopf : []; }, ansicht, ...schirmBlatt,
    gauges: [g.kern, g.halb],
    auftraege: [
      { t: 'Zwei Lampen, beide an: Stell es so ein, dass der Kernschatten gerade verschwindet.', k: 'Erkenntnisgewinnung: Bedingungen finden', ok: () => { if (st.quelle !== 'zwei' || !lampen.an1 || !lampen.an2 || st.ding !== 'ball') return false; const d = 2 * RB * (P.pL.v - P.pS.v) / (P.pL.v - P.pG.v); return st.kern < 0.2 && Math.abs(st.halb - 2 * d) < 0.7; },
        warum: 'Die beiden Schatten berühren sich nur noch. Kein Ort bekommt von beiden Lampen kein Licht.' },
      { t: 'Große Lampe: Mach den Kernschatten kleiner als 1,5 cm. So entsteht eine Sonnenfinsternis.', k: 'Bewertung und Übertragung: Modell auf die Natur anwenden', ok: () => st.quelle === 'gross' && st.ding === 'ball' && st.kern > 0.1 && st.kern < 1.5,
        warum: 'Nur in einem kleinen Fleck ist es ganz dunkel. Genauso trifft der Kernschatten des Mondes die Erde.' },
      { t: 'Große Lampe: Mach den Rand des Schattens scharf, ohne die Lampe anzufassen.', k: 'Erkenntnisgewinnung: Zusammenhang nutzen', ok: () => st.quelle === 'gross' && st.ding === 'ball' && (st.halb - st.kern) / 2 < 0.35 && P.a.v >= 6,
        warum: 'Steht der Ball dicht am Schirm, haben die Schatten aller Lampenpunkte fast denselben Platz. Der Halbschatten wird schmal.' }],
    enter: () => setze({ quelle: st.quelle === 'gross' ? 'gross' : 'zwei', optik: 'keine', a: 5, pS: 10, pG: 40, pL: 80 }) });

  versuch({ name: 'Die Lochkamera', start: () => ({ quelle: st.quelle === 'kerze' ? 'kerze' : 'F', optik: 'loch' }), frage: 'Eine Lochblende zwischen Licht und Schirm. Wie hängt das Bild vom Loch und von den Abständen ab? Mach das Licht im Raum aus, dann siehst du mehr.',
    parts: () => teile(), params: ['d', 'pO', 'pS'], wahl: [quelleWahl([['F', 'Leucht-F'], ['kerze', 'Kerze']])], ansicht, ...schirmBlatt,
    gauges: [g.bild, g.fleck, g.g, g.b],
    mess: { cols: [{ k: 'g', label: 'g in cm', dec: 0 }, { k: 'b', label: 'b in cm', dec: 0 }, { k: 'B', label: 'Bild in cm', dec: 1 }], get: () => ({ g: P.pL.v - P.pO.v, b: P.pO.v - P.pS.v, B: st.bildH }) },
    diag: { x: { label: 'Öffnung bis Schirm in cm', get: r => r.b }, y: { label: 'Bild in cm', get: r => r.B }, text: () => 'Je weiter der Schirm vom Loch weg ist, desto größer wird das Bild.' },
    auftraege: [
      { t: 'Mach das Bild des F genau so groß wie das F selbst: 4 cm.', k: 'Erkenntnisgewinnung: gezielt verändern', ok: () => st.quelle === 'F' && Math.abs(st.bildH - 4) < 0.2, warum: 'Gleich groß ist das Bild, wenn der Schirm genauso weit hinter dem Loch steht wie das F davor.' },
      { t: 'Mach das Bild scharf: Ein Punkt darf höchstens 1 mm groß werden.', k: 'Fachwissen: kleines Loch, scharfes Bild', ok: () => st.quelle === 'F' && st.fleck <= 1.0 && st.bildH > 1, warum: 'Ein kleines Loch lässt von jedem Punkt nur ein schmales Bündel durch. Dafür wird das Bild dunkel.' },
      { t: 'Ein Bild, mindestens 8 cm hoch und trotzdem scharf (höchstens 1,5 mm).', k: 'Erkenntnisgewinnung: zwei Größen zugleich beachten', ok: () => st.quelle === 'F' && st.bildH >= 8 && st.fleck <= 1.5, warum: 'Groß wird das Bild durch einen weiten Schirmabstand, scharf durch ein kleines Loch. Beides zusammen macht es sehr dunkel.' }],
    enter: () => { setze({ quelle: st.quelle === 'kerze' ? 'kerze' : 'F', optik: 'loch', d: 2, pL: 70, pO: 40, pS: 20 }); dunkel(); } });

  versuch({ name: 'Die Linse', start: () => ({ quelle: st.quelle === 'kerze' ? 'kerze' : 'F', optik: 'linse' }), frage: 'Jetzt steht eine Sammellinse vor dem Schirm. Schiebe den Schirm, bis das Bild scharf ist. Was ändert sich mit der Brennweite?',
    parts: () => teile(), params: ['f', 'D', 'pS'], wahl: [quelleWahl([['F', 'Leucht-F'], ['kerze', 'Kerze']])], ansicht, ...schirmBlatt,
    gauges: [g.bild, g.fleck, g.g, g.b],
    auftraege: [
      { t: 'Stell ein scharfes Bild ein: Ein Punkt höchstens 0,5 mm.', k: 'Erkenntnisgewinnung: Scharfstellen', ok: () => st.fleck <= 0.5 && st.bildH > 0.5, warum: 'Scharf. Die Linse lenkt alles Licht von einem Punkt wieder in einen Punkt.' },
      { t: 'Ein scharfes Bild, das größer ist als das F (über 4 cm).', k: 'Erkenntnisgewinnung: Bedingungen finden', ok: () => st.quelle === 'F' && st.fleck <= 0.6 && st.bildH > 4, warum: 'Steht das F nah an der Linse, liegt das scharfe Bild weit hinten und ist groß. So arbeitet ein Beamer.' },
      { t: 'Ein scharfes Bild, kleiner als 1,5 cm, wie in einer Handykamera.', k: 'Bewertung und Übertragung: Kamera verstehen', ok: () => st.quelle === 'F' && st.fleck <= 0.6 && st.bildH > 0.2 && st.bildH < 1.5, warum: 'Weit weg vom F, Schirm nah an der Linse: Das Bild ist klein und scharf. So bildet eine Kamera einen ganzen Garten auf einem kleinen Sensor ab.' }],
    enter: () => { setze({ quelle: st.quelle === 'kerze' ? 'kerze' : 'F', optik: 'linse', f: 10, D: 30, pL: 85, pO: 55, pS: 15 }); dunkel(); } });

  versuch({ name: 'Freies Labor', frage: 'Alles ist frei. Wähle Lichtquelle, Gegenstand, Loch oder Linse und probiere aus, was dir einfällt.',
    parts: () => teile(), get params() { return [...(istSchatten() ? ['a'] : []), ...(st.optik === 'loch' ? ['d'] : []), ...(st.optik === 'linse' ? ['f', 'D'] : [])]; },
    get wahl() { return [quelleWahl([['lampe', 'Lampe'], ['zwei', 'zwei'], ['gross', 'groß'], ['F', 'F'], ['kerze', 'Kerze']]), ...(mitDing() ? [dingWahl] : []), optikWahl]; },
    get buttons() { return st.quelle === 'zwei' ? lampenKnopf : []; }, ansicht, ...schirmBlatt,
    get gauges() { return mitDing() ? [g.kern, g.halb] : optikTeil() ? [g.bild, g.fleck] : [g.aS]; } });


  /* ================================================================ Versuch 6: Mond und Finsternisse
     Tischversuch wie im Physikraum: große Lampe als Sonne, Erdkugel, kleine Mondkugel auf einer Bahn um die Erde.
     Licht kommt parallel von links (−x). Erde und Mond sind auf der Sonnenseite hell, auf der anderen dunkel.
     Maßstab ist ein Modell: Abstände und Größen passen nicht zueinander, die Mondbahn-Neigung ist stark übertrieben (echt 5°). */
  const MO = { phi: 30, lauf: false, neigung: false, knoten: 90, schatten: true };
  const EX = 1.6, EY = 1.25, RE = 0.45, RM = 0.13, RBAHN = 1.75, NEIG = 25 * Math.PI / 180;
  const SUN = new V3(-1, 0, 0);                                   /* Richtung zur Sonne */
  const pKn = lab.param('knoten', { label: 'Lage der Mondbahn', min: 0, max: 345, step: 15, value: 90, unit: '°', dec: 0 }); pKn.on(v => { MO.knoten = v; });
  /* Himmelskörper mit Tag- und Nachtseite: hell, wo Licht von der Sonne ankommt; dazu Erdschatten (auf dem Mond) und Mondschatten (auf der Erde) */
  const koerperMat = (tex, rot) => new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uSun: { value: SUN }, uE: { value: new V3(EX, EY, 0) }, uM: { value: new V3() }, uRot: { value: rot ? 1 : 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform vec3 uSun; uniform vec3 uE; uniform vec3 uM; uniform float uRot; varying vec3 vN; varying vec3 vP; varying vec2 vUv;
      void main(){ vec3 base = texture2D(map, vUv).rgb; float l = dot(normalize(vN), uSun); float tag = smoothstep(-0.04, 0.06, l);
        vec3 nacht = base * 0.10 + vec3(0.015, 0.015, 0.04); vec3 col = mix(nacht, base * (0.78 + 0.22 * max(l, 0.)), tag);
        if (uRot < 0.5) { vec3 d = vP - uE; float hinter = dot(d, uSun); float r = length(d - uSun * hinter);
          float k = (1. - smoothstep(${(RE - 0.02).toFixed(3)}, ${(RE + 0.03).toFixed(3)}, r)) * step(hinter, 0.);
          col = mix(col, base * vec3(0.55, 0.2, 0.12) * tag + nacht, k * 0.92); }
        else { vec3 d = vP - uM; float hinter = dot(d, uSun); float r = length(d - uSun * hinter);
          float kern = 1. - smoothstep(0.035, 0.05, r), halb = 1. - smoothstep(0.05, 0.2, r); float hin = step(hinter, 0.);
          col = mix(col, nacht, hin * tag * clamp(kern + halb * 0.55, 0., 1.)); }
        gl_FragColor = vec4(col, 1.); }` });
  const erdTex = canvasTex(512, 256, (g, W, H) => { g.fillStyle = '#4a97f2'; g.fillRect(0, 0, W, H); g.fillStyle = '#46a35f';
    for (const [x, y, rx, ry] of [[0.18, 0.32, 0.08, 0.12], [0.24, 0.6, 0.05, 0.14], [0.5, 0.3, 0.06, 0.1], [0.53, 0.58, 0.07, 0.15], [0.72, 0.32, 0.14, 0.11], [0.84, 0.66, 0.06, 0.06]]) { g.beginPath(); g.ellipse(x * W, y * H, rx * W, ry * H, 0.3, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#f6f1ea'; g.fillRect(0, 0, W, H * 0.07); g.fillRect(0, H * 0.93, W, H * 0.07); });
  const mondTex = canvasTex(256, 128, (g, W, H) => { g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, W, H); g.fillStyle = '#a8a196';
    for (const [x, y, r] of [[0.2, 0.35, 0.09], [0.32, 0.55, 0.07], [0.27, 0.68, 0.05], [0.6, 0.4, 0.06], [0.78, 0.6, 0.08]]) { g.beginPath(); g.ellipse(x * W, y * H, r * W, r * H * 2, 0, 0, Math.PI * 2); g.fill(); } });
  const sonneG = new THREE.Group(); { const h = rbox(0.9, 1.6, 1.6, C.gelb, 0.12); h.position.set(-5.35, EY, 0); sonneG.add(h);
    const s = new THREE.Mesh(new THREE.CircleGeometry(0.66, 40), leucht(0xfff6c9)); s.rotation.y = Math.PI / 2; s.position.set(-4.89, EY, 0); sonneG.add(s); lab.glow(s.material, 0.8, 1.8);
    sonneG.add(stab([-5.35, 0, 0], [-5.35, EY - 0.8, 0], 0.07, C.metall, 'metall')); const f = rbox(1.0, 0.12, 1.0, C.tinte, 0.04); f.position.set(-5.35, 0.06, 0); sonneG.add(f);
    const strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 9.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd457, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
    strahl.rotation.z = Math.PI / 2; strahl.position.set(-0.3, EY, 0); strahl.userData.modell = true; sonneG.add(strahl); }
  lab.part('sonne', sonneG, { label: 'Die Sonne', text: 'Eine große, helle Lampe spielt die Sonne. Ihr Licht kommt von links und läuft fast parallel über den Tisch.' });
  const erdeG = new THREE.Group(); const erde = new THREE.Mesh(new THREE.SphereGeometry(RE, 48, 32), koerperMat(erdTex, true)); erde.position.set(EX, EY, 0); erde.rotation.z = 0.41; erdeG.add(erde);
  erdeG.add(stab([EX, 0, 0], [EX, EY - RE, 0], 0.04, C.metall, 'metall')); { const f = rcyl(0.3, 0.08, C.tinte, 0.03); f.position.set(EX, 0, 0); erdeG.add(f); }
  const erdSchatten = new THREE.Mesh(new THREE.CylinderGeometry(RE, RE, 3.4, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x1b1838, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  erdSchatten.rotation.z = Math.PI / 2; erdSchatten.position.set(EX + 1.7, EY, 0); erdSchatten.userData.modell = true; erdeG.add(erdSchatten);
  lab.part('erde', erdeG, { label: 'Die Erde', text: 'Eine Erdkugel. Die Hälfte zur Lampe hin hat Tag, die andere Hälfte Nacht. Hinter ihr liegt ihr Schatten.' });
  const mondG = new THREE.Group(); const bahn = new THREE.Mesh(new THREE.TorusGeometry(RBAHN, 0.012, 6, 120), new THREE.MeshBasicMaterial({ color: 0x4a97f2, transparent: true, opacity: 0.6 })); bahn.userData.modell = true; mondG.add(bahn);
  const mond = new THREE.Mesh(new THREE.SphereGeometry(RM, 32, 20), koerperMat(mondTex, false)); mondG.add(mond);
  const mondSchatten = new THREE.Mesh(new THREE.CylinderGeometry(RM * 0.3, RM, 1.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x1b1838, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })); mondSchatten.userData.modell = true; mondG.add(mondSchatten);
  const mondGriff = griff(0.07); mondG.add(mondGriff);
  lab.part('mond', mondG, { label: 'Der Mond', text: 'Eine kleine Mondkugel auf ihrer Bahn um die Erde. Zieh sie am Griff herum oder lass die Zeit laufen.' });
  lab.toggle('mlauf', 'Zeit läuft', on => { MO.lauf = on; }, { wenn: () => lab.vi === 5 });
  lab.toggle('mschatten', 'Schatten zeigen', on => { MO.schatten = on; }, { wenn: () => lab.vi === 5 });
  const mondPos = () => { const f = MO.phi * Math.PI / 180, y = MO.neigung ? RBAHN * Math.sin(NEIG) * Math.sin(f - MO.knoten * Math.PI / 180) : 0;
    return new V3(EX - RBAHN * Math.cos(f), EY + y, RBAHN * Math.sin(f)); };
  lab.handle({ kind: 'flaeche', pick: mond, y: EY, get: () => { const p = mondPos(); return [p.x, p.z]; }, set: ([x, z]) => { const n = (Math.atan2(z, EX - x) * 180 / Math.PI + 360) % 360; if (Math.abs(n - MO.phi) < 0.01) return false; MO.phi = n; return true; },
    active: () => lab.built('mond') && lab.vi === 5, guide: [EX - RBAHN, EX + RBAHN, -RBAHN, RBAHN, EY], ring: { pos: () => mondGriff.getWorldPosition(new V3()), r: 0.16 } });
  /* Phase und Finsternis aus der Lage */
  const PHASEN = ['Neumond', 'zunehmende Sichel', 'zunehmender Halbmond', 'zunehmender Mond', 'Vollmond', 'abnehmender Mond', 'abnehmender Halbmond', 'abnehmende Sichel'];
  function lage() { const p = mondPos(), d = p.clone().sub(new V3(EX, EY, 0)), el = Math.acos(cl(d.clone().normalize().dot(SUN), -1, 1));   /* 0 = Neumond, π = Vollmond */
    const zunehmend = MO.phi % 360 < 180, k = (1 - Math.cos(el)) / 2, hinter = d.dot(SUN), quer = Math.hypot(d.y, d.z);
    const mf = hinter < 0 && quer < RE + RM ? (quer < RE - RM ? 'total' : 'teil') : null, sf = hinter > 0 && quer < RE + 0.02 ? (quer < RE * 0.8 ? 'total' : 'teil') : null;
    const ph = Math.round((zunehmend ? el : 2 * Math.PI - el) / (Math.PI / 4)) % 8;
    return { p, el, k, zunehmend, mf, sf, name: PHASEN[ph], tag: (MO.phi % 360) / 360 * 29.5 }; }
  /* Blick von der Erde: Mond am Nachthimmel, gerechnet aus dem Winkel zwischen Sonne und Mond */
  const himmel = document.createElement('canvas'); himmel.width = 720; himmel.height = 420; const hg = himmel.getContext('2d');
  const himmelObj = { userData: { tex: { image: himmel } } };
  function maleHimmel() { const L = lage(), W = himmel.width, H = himmel.height, cx = W / 2, cy = H * 0.46, r = 120;
    const tagHell = L.el < 0.5 ? 1 - L.el / 0.5 : 0; hg.fillStyle = tagHell > 0.3 ? '#9cc3f0' : '#141128'; hg.fillRect(0, 0, W, H);
    hg.fillStyle = 'rgba(246,241,234,.7)'; for (let i = 0; i < 70; i++) { const x = (i * 197) % W, y = (i * 113) % (H * 0.8); if (tagHell < 0.3) hg.fillRect(x, y, 2, 2); }
    hg.fillStyle = '#26223f'; hg.beginPath(); hg.arc(cx, cy, r, 0, Math.PI * 2); hg.fill();
    /* beleuchteter Teil: Halbkreis auf der Sonnenseite plus Ellipse mit Halbachse r·|cos el| */
    hg.save(); hg.beginPath(); hg.arc(cx, cy, r, 0, Math.PI * 2); hg.clip();
    const rechts = L.zunehmend, e = r * Math.cos(L.el), hell = L.mf ? (L.mf === 'total' ? '#a0442c' : '#d8d2c8') : '#ece7dd';
    const viaLinks = rechts ? e < 0 : e > 0;
    hg.fillStyle = hell; hg.beginPath(); hg.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !rechts);
    hg.ellipse(cx, cy, Math.abs(e) + 0.01, r, 0, Math.PI / 2, viaLinks ? 3 * Math.PI / 2 : -Math.PI / 2, !viaLinks); hg.fill();
    if (L.mf === 'teil') { hg.fillStyle = 'rgba(80,30,20,.65)'; hg.beginPath(); hg.arc(cx + r * 0.55, cy, r * 0.9, 0, Math.PI * 2); hg.fill(); }
    hg.restore();
    if (L.sf) { hg.fillStyle = '#ffd457'; hg.beginPath(); hg.arc(cx, cy, r * 1.04, 0, Math.PI * 2); hg.fill(); hg.fillStyle = '#141128'; hg.beginPath(); hg.arc(cx + (L.sf === 'total' ? 0 : r * 0.5), cy, r, 0, Math.PI * 2); hg.fill(); }
    hg.fillStyle = tagHell > 0.3 ? '#3f3c38' : '#f6f1ea'; hg.font = `800 34px ${FONT}`; hg.textAlign = 'center';
    hg.font = `700 24px ${FONT}`; hg.fillStyle = tagHell > 0.3 ? '#3f3c38' : '#bcb4d2'; hg.fillText('Tag ' + Math.round(L.tag) + ' von 29 im Mondmonat', cx, 44);
    hg.fillStyle = tagHell > 0.3 ? '#3f3c38' : '#f6f1ea'; hg.font = `800 34px ${FONT}`;
    hg.fillText(L.sf ? (L.sf === 'total' ? 'Totale Sonnenfinsternis' : 'Teilweise Sonnenfinsternis') : L.mf ? (L.mf === 'total' ? 'Totale Mondfinsternis' : 'Teilweise Mondfinsternis') : L.name, cx, H - 34); }
  let mt = 0;
  lab.onFrame(dt => { if (lab.vi !== 5) return; mt += dt; if (MO.lauf) MO.phi = (MO.phi + dt * 360 / 24) % 360;
    const L = lage(); mond.position.copy(L.p); mondGriff.position.copy(L.p).add(new V3(0, RM + 0.06, 0));
    mond.lookAt(EX, EY, 0); mond.material.uniforms.uM.value.copy(L.p); erde.material.uniforms.uM.value.copy(L.p); erde.rotation.y += dt * 0.15;
    bahn.position.set(EX, EY, 0); bahn.rotation.set(Math.PI / 2 + (MO.neigung ? NEIG * Math.cos(MO.knoten * Math.PI / 180) : 0), MO.neigung ? -NEIG * Math.sin(MO.knoten * Math.PI / 180) : 0, 0);
    mondSchatten.visible = MO.schatten; mondSchatten.position.copy(L.p).add(new V3(0.6 + RM, 0, 0)); mondSchatten.rotation.set(0, 0, -Math.PI / 2);
    erdSchatten.visible = MO.schatten; if (lab.sheet === 'schirm' || mt > 0.1) { mt = 0; maleHimmel(); } });
  window.__mond = MO;
  const mg = { phase: { label: 'Am Himmel', get: () => { const L = lage(); return L.sf ? 'Sonnenfinsternis' : L.mf ? 'Mondfinsternis' : L.name; } },
    tag: { label: 'Tag im Mondmonat', get: () => fmt(lage().tag, 0) + ' von 29' } };
  versuch({ name: 'Mond und Finsternisse', start: () => ({ quelle: 'lampe', optik: 'keine' }),
    frage: 'Zieh den Mond um die Erde oder lass die Zeit laufen. Unten im Blatt „Blick von der Erde“ siehst du, wie der Mond am Himmel aussieht. Wann gibt es eine Mondphase, wann eine Finsternis?',
    parts: ['sonne', 'erde', 'mond'], get params() { return MO.neigung ? ['knoten'] : []; }, gauges: [mg.phase],
    wahl: [{ label: 'Mondbahn', opts: [['0', 'flach'], ['1', 'geneigt']], get: () => (MO.neigung ? '1' : '0'), set: k => { MO.neigung = +k === 1; lab.aktualisiere(); } }],
    schirm: himmelObj, schirmName: 'Blick von der Erde', schirmText: () => 'So sieht man den Mond von der Erde aus. Die Sonne beleuchtet immer eine Hälfte des Mondes. Je nachdem, wo er steht, sehen wir mehr oder weniger von dieser hellen Hälfte.',
    ansicht: { ziel: [0.6, 1.1, 0], zoom: 1.9, handy: { ziel: [1.4, 1.1, 0], zoom: 1.6 } },
    auftraege: [
      { t: 'Stell einen zunehmenden Halbmond ein.', k: 'Fachwissen: Mondphasen erläutern', ok: () => { const L = lage(); return L.zunehmend && Math.abs(L.el - Math.PI / 2) < 0.18 && !MO.lauf; },
        warum: 'Der Mond steht seitlich zur Sonne. Von der Erde aus sieht man die Hälfte seiner hellen Seite.' },
      { t: 'Erzeuge eine Mondfinsternis.', k: 'Fachwissen: Finsternisse erläutern', ok: () => lage().mf === 'total',
        warum: 'Der Mond steht im Schatten der Erde. Er wird dunkel und rötlich, weil nur noch Licht durch die Lufthülle der Erde zu ihm kommt.' },
      { t: 'Mondbahn geneigt: Finde einen Vollmond ohne Finsternis.', k: 'Erkenntnisgewinnung: Mondphase und Finsternis unterscheiden', ok: () => { const L = lage(); return MO.neigung && L.el > Math.PI - 0.15 && !L.mf; },
        warum: 'Vollmond, aber der Mond läuft über oder unter dem Erdschatten vorbei. Darum gibt es nicht jeden Monat eine Mondfinsternis.' },
      { t: 'Mondbahn geneigt: Stell die Bahn so, dass eine Sonnenfinsternis möglich ist, und erzeuge sie.', k: 'Erkenntnisgewinnung: Bedingungen finden', ok: () => MO.neigung && !!lage().sf,
        warum: 'Sonne, Mond und Erde stehen genau in einer Linie. Der Schatten des Mondes trifft die Erde.' }],
    enter: () => { setze({ quelle: 'lampe', optik: 'keine' }); MO.phi = 30; MO.lauf = false; lab.setToggle('mlauf', false); dunkel(); lab.setToggle('mschatten', true); } });

  addEventListener('labor:bereit', e => { if (e.detail.erst) lab.setToggle('rand', true);
    /* Auf schmalen Handys startet das Bedienfeld eingeklappt, damit der Aufbau zu sehen ist */
    if (e.detail.erst && innerWidth < 500 && !document.getElementById('ui').classList.contains('zu')) document.getElementById('ui-tab')?.click(); });
  /* Höhe der unteren Leiste für Auftrag, Blatt und Hinweise (auf dem Handy bricht die Leiste um) */
  (function () { const bar = document.getElementById('bar'); if (!bar || !window.ResizeObserver) return;
    new ResizeObserver(() => document.body.style.setProperty('--barh', bar.offsetHeight + 'px')).observe(bar); })();
  /* Reiter mit Namen: breit „1 Schatten“, schmal nur die Zahl (der Name steht als Überschrift darunter) */
  (function reiter() { const N = ['Schatten', 'Kernschatten', 'Lochkamera', 'Linse', 'Frei', 'Mond'], vs = document.getElementById('vs'); if (!vs) return;
    const setz = () => { const schmal = innerWidth < 500; vs.classList.toggle('namen', !schmal);
      vs.querySelectorAll('button').forEach((b, i) => { const t = schmal ? String(i + 1) : (i + 1) + ' ' + (N[i] || ''); if (b.textContent !== t) b.textContent = t; b.setAttribute('aria-label', (i + 1) + ' ' + (N[i] || '')); }); };
    new MutationObserver(setz).observe(vs, { childList: true }); addEventListener('resize', setz); setz(); })();
  window.__licht = { st, P, lampen };
  return lab;
}
