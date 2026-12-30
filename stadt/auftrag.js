/* Führung für die offenen Umgebungen der Sek I: verbindet eine Welt mit stadt/orientierung.js (Hütte am Bergsee, Sperrzone).
   Hier steckt, was in jeder Welt gleich ist: Dreischritt je Auftrag (Vermuten, Tun, Erklären), Auftragskarten am Ort, Auftragsliste,
   nächster Schritt mit Hinführen, stiller Kameraflug, freie Bildmitte neben dem Blatt, Grenzen fürs Verschieben, Ortsschilder ohne Überdeckung.
   Aussehen: stadt/auftrag.css, nur Tokens und Bausteine der vorhandenen Welten (Maßstab Baumhaus, übernommen aus der Fundbüro-Insel).

   const AW = auftragswelt(THREE, {
     titel, untertitel, lernweg, SP, sichern,
     abschnitte: [{ id, name, kurz, orte: [stationen] }],
     auftraege: [{ id, ab, ort, titel, text, kb, tu, verm: { f, o: [3], r, kurz }, rueck: Satz oder (v) => Satz, erk: { q, o, r, fb }, tipp }],
     orte: { id: { name, anker: () => [x, y, z], blick: [pos, ziel] } },
     blatt: (ort, el) => aufräumen?,              Labor des Ortes in el bauen
     nachOeffnen: ort => void, nachUebersicht: () => void,
     cam, ctl, canvas, labels, tween, flug: (pos, ziel, dur) => void,
     totale: [pos, ziel], breite,                 Breite der Totalen im Verhältnis zur Höhe (für das Handy)
     grenze: [[x0, y0, z0], [x1, y1, z1]],        so weit reicht das seitliche Verschieben
     werkzeug: Element,                           Panel rechts oben (Bildmitte weicht aus)
     begruessung, fertig: Text })
   AW.getan(id)      der praktische Teil ist geschafft (zählt erst nach der Vermutung)
   AW.notiz(t)       sachlicher Hinweis der Welt ohne Flou, AW.sag(t, gut) Flou nach dem Tun
   AW.bild(dt)       im Bildlauf: Grenzen und Ortsschilder */
import { orientierung } from './orientierung.js';

const $ = s => document.querySelector(s), handy = () => innerWidth <= 700;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export function auftragswelt(THREE, o) {
  const { SP, sichern, auftraege: A, abschnitte: AB, orte: ORTE, cam, ctl } = o; SP.verm = SP.verm || {}; SP.tun = SP.tun || {}; SP.besucht = SP.besucht || {};
  const AUF = id => A.find(a => a.id === id), ABV = ort => AB.find(a => a.orte.includes(ort));
  const stufe = id => SP['m_' + id] ? 3 : SP.verm[id] == null ? 0 : SP.tun[id] ? 2 : 1;
  const ui = $('#ui'), st = $('#st'), ueb = $('#ueb'); let offen = null, FOKUS = {}, OR = null, raeume = null, bereit = false;

  /* ---------- nächster Schritt */
  const fokus = ort => { const L = A.filter(a => a.ort === ort); if (!L.length) return null; const f = FOKUS[ort]; if (f && L.some(a => a.id === f)) return f; return (L.find(a => stufe(a.id) < 3) || L[L.length - 1]).id; };
  function naechster() { if (offen) { const f = fokus(offen); if (f && stufe(f) < 3) return { ort: ABV(offen)?.id, auftrag: f }; const n = A.find(a => a.ab === ABV(offen)?.id && stufe(a.id) < 3); if (n) return { ort: n.ab, auftrag: n.id }; }
    const n = A.find(a => stufe(a.id) < 3); return n ? { ort: n.ab, auftrag: n.id } : null; }
  function hinfuehren(id) { const a = AUF(id); if (!a) return; FOKUS[a.ort] = id; const weit = offen !== a.ort; if (weit) oeffne(a.ort); else karten(); blattAuf(true); OR.auffrischen();
    setTimeout(() => { const k = $('#karten .or-akt'), s = stufe(id); OR.leuchte((s === 1 && a.ziel && document.querySelector(a.ziel)) || k); }, weit && !RM ? 1500 : 80); }

  /* ---------- Blatt */
  function blattAuf(an) { if (handy()) OR.schublade(an ? (OR.schubladeStand === 'zu' ? 'halb' : OR.schubladeStand) : 'zu'); else ui.classList.toggle('zu', !an); bild(); setTimeout(bild, 340); }
  const blattOffen = () => handy() ? OR.schubladeStand !== 'zu' : !ui.classList.contains('zu');
  function oeffne(ort) { const O = ORTE[ort]; if (!O) return; raeume?.(); raeume = null; offen = ort; SP.besucht[ort] = 1; sichern(); document.body.classList.add('st-offen'); ueb.hidden = true; st.hidden = false; st.innerHTML = '';
    st.append(el('div', '', '')); st.firstChild.id = 'karten'; const lab = el('div', ''); lab.id = 'labor'; st.append(lab); karten(); raeume = o.blatt(ort, lab) || null; OR.titelSetzen(O.name); OR.flou.ort(ort);
    $('#ui-in').scrollTop = 0; blattAuf(true); o.nachOeffnen?.(ort); if (O.blick && !o.eigenerFlug?.(ort)) flug(O.blick, O.breite || 1.15); OR.auffrischen(); }
  function laborNeu() { if (!offen) return; raeume?.(); const l = $('#labor'); l.innerHTML = ''; raeume = o.blatt(offen, l) || null; }
  function uebersicht() { raeume?.(); raeume = null; offen = null; document.body.classList.remove('st-offen'); st.hidden = true; st.innerHTML = ''; ueb.hidden = false; liste(); OR.titelSetzen('Aufträge'); o.nachUebersicht?.(); OR.auffrischen(); }
  function totale() { uebersicht(); if (!handy()) ui.classList.add('zu'); else OR.schublade('zu'); bild(); o.vorTotale?.(); flug(o.totale, o.breite || 1.5); }
  function liste() { const ul = $('#auftr'); ul.innerHTML = '';
    AB.forEach((ab, i) => { const L = A.filter(a => a.ab === ab.id); if (!L.length) return; const li = el('li', 'abs'), n = L.filter(a => stufe(a.id) >= 3).length;
      li.append(el('div', 'abs-k', '<span class="no' + (n === L.length ? ' ok' : '') + '">' + (i + 1) + '</span><b>' + ab.name + '</b><em>' + n + ' von ' + L.length + '</em>')); const u = el('ul', 'abs-a'), nx = naechster()?.auftrag;
      L.forEach(a => { const x = stufe(a.id), l = el('li'), b = el('button', 'abs-b' + (a.id === nx ? ' jetzt' : ''), '<span>' + a.titel + '</span><small>' + (x >= 3 ? 'erledigt' : x > 0 ? 'angefangen' : a.text) + '</small>'); b.type = 'button'; b.onclick = () => hinfuehren(a.id); l.append(b); u.append(l); }); li.append(u); ul.append(li); });
    if (o.vonVorn && !$('#von-vorn')) { const b = el('button', 'btn soft', 'Von vorn beginnen'); b.type = 'button'; b.id = 'von-vorn'; let sicher = 0; b.onclick = () => { if (sicher) { o.vonVorn(); return; } sicher = 1; b.textContent = 'Wirklich alles löschen?'; setTimeout(() => { sicher = 0; b.textContent = 'Von vorn beginnen'; }, 5000); }; const w = el('div', 'row'); w.append(b); ueb.append(w); }
    const f = $('#fort'); if (f) f.textContent = A.filter(a => stufe(a.id) >= 3).length + ' von ' + A.length + ' Aufträgen erledigt'; }

  /* ---------- Auftragskarte am Ort: nur der aktuelle Auftrag ist offen */
  function karten() { const h = $('#karten'); if (!h || !offen) return; h.innerHTML = ''; const f = fokus(offen); st.classList.toggle('or-wartet', !!f && stufe(f) === 0); if (!f) return;
    const hier = A.filter(a => a.ort === offen), ab = ABV(offen);
    for (const a of [AUF(f), ...hier.filter(a => a.id !== f), ...A.filter(a => a.ab === ab.id && a.ort !== offen)]) { const s = stufe(a.id), akt = a.id === f, dort = a.ort !== offen;
      const sec = el('section', 'or-auftrag ' + (akt ? 'or-akt' : 'or-zu')), k = el('button', 'or-kopf', '<span class="or-k-t"><b>' + a.titel + '</b>' + OR.dreischritt(s) + '</span>' + (akt ? '' : '<span class="or-k-auf">' + (s >= 3 ? 'erledigt' : dort ? ORTE[a.ort].name : s ? 'angefangen' : 'noch offen') + '</span>'));
      k.type = 'button'; k.onclick = () => { if (akt) return; if (dort) { hinfuehren(a.id); return; } FOKUS[offen] = a.id; karten(); OR.auffrischen(); }; sec.append(k); if (akt) sec.append(inhalt(a, s)); h.append(sec); }
    /* Rest des Abschnitts unter das Labor, damit oben eine Sache steht */
    const rest = [...h.querySelectorAll('.or-zu')]; $('#rest')?.remove(); if (rest.length) { const r = el('div'); r.id = 'rest'; r.append(...rest); st.append(r); } }
  function inhalt(a, s) { const w = el('div', 'ia-in');
    if (s === 0) { w.append(el('p', 'fq-t', a.verm.f)); a.verm.o.forEach((t, i) => { const b = el('button', 'fq-o', t); b.type = 'button'; b.onclick = () => vermutet(a.id, i); w.append(b); }); w.append(el('p', 'mini', 'Danach probierst du es aus. Danebenliegen ist erlaubt.')); }
    else if (s === 1) { w.append(el('p', 'ia-satz', a.tu + '.'), el('p', 'ia-v', 'Deine Vermutung: ' + a.verm.o[SP.verm[a.id]])); }
    else if (s === 2) frage(w, a.erk, () => fertig(a.id));
    else { w.append(el('p', 'af-h', a.erk.o[a.erk.r])); if (a.kb) w.append(el('p', 'af-s', a.kb)); }
    return w; }
  function frage(host, f, ok) { const d = el('div', 'fq', '<p class="fq-t">' + f.q + '</p>'); let zu = false;
    const fb = el('p', 'fq-fb'); fb.hidden = true; fb.setAttribute('role', 'status');
    f.o.forEach((t, i) => { const b = el('button', 'fq-o', t); b.type = 'button'; b.onclick = () => { if (zu) return; const r = i === f.r; d.querySelectorAll('.fq-o').forEach(x => x.classList.remove('r', 'f')); b.classList.add(r ? 'r' : 'f'); fb.hidden = false; fb.className = 'fq-fb ' + (r ? 'r' : 'f'); fb.textContent = f.fb[i]; if (r) { zu = true; ok?.(); } }; d.append(b); });
    d.append(fb); host.append(d); }
  function vermutet(id, i) { SP.verm[id] = i; sichern(); karten(); OR.auffrischen(); if (o.nachVermutung?.(id)) laborNeu(); if (handy()) $('#ui-in').scrollTop = 0; setTimeout(() => { const a = AUF(id); if (a.ziel && stufe(id) === 1) OR.leuchte(document.querySelector(a.ziel)); }, 150); }
  function getan(id) { if (stufe(id) !== 1) return false; SP.tun[id] = 1; sichern(); const a = AUF(id), v = SP.verm[id]; no.hidden = true; if (offen === a.ort) { FOKUS[offen] = id; karten(); $('#ui-in').scrollTop = 0; }
    const t = typeof a.rueck === 'function' ? a.rueck(v) : a.rueck; OR.flou.rueckblick((v === a.verm.r ? 'Wie du vermutet hast: ' : 'Anders als vermutet: ') + t + ' Kannst du es erklären?', a.ort, v === a.verm.r); if (!offen) liste(); OR.auffrischen(); return true; }
  function fertig(id) { SP['m_' + id] = 1; sichern(); OR.auffrischen(); const a = AUF(id), ab = AB.find(x => x.id === a.ab), L = A.filter(x => x.ab === a.ab);
    if (A.every(x => stufe(x.id) >= 3)) OR.flou.wuerdigung(o.fertig); else if (L.every(x => stufe(x.id) >= 3)) OR.flou.wuerdigung('„' + ab.name + '“ ist geschafft. Du hast vermutet, geprüft und erklärt. So arbeitet man in der Physik.');
    /* Rückmeldung lesen lassen, dann aufräumen */
    setTimeout(() => { if (offen === a.ort) { const n = A.find(x => x.ort === offen && stufe(x.id) < 3); const kopf = $('#karten .or-akt .or-drei'); if (kopf) kopf.outerHTML = OR.dreischritt(3); if (n) { const b = el('button', 'btn', 'Weiter: ' + n.titel); b.type = 'button'; b.onclick = () => { FOKUS[offen] = n.id; karten(); OR.auffrischen(); }; $('#karten .ia-in')?.append(b); } } }, 50); }

  /* ---------- Notiz der Welt */
  const no = el('div', 'panel'); no.id = 'notiz'; no.hidden = true; no.setAttribute('role', 'status'); no.onclick = () => { no.hidden = true; }; document.body.append(no); let nt = 0;
  const notiz = t => { no.textContent = t; no.hidden = false; clearTimeout(nt); nt = setTimeout(() => { no.hidden = true; }, Math.max(4500, t.length * 70)); };

  /* ---------- Bildmitte und Abstand: der freie Teil des Bildes zählt, nicht das ganze Fenster */
  function rand() { const w = innerWidth, h = innerHeight, r = e => e?.getBoundingClientRect(); const k = r($('#or-kopf')), b = r($('#orte')); let L = 0, R = 0, T = k ? k.bottom : 0, B = b && b.height ? h - b.top : 0;
    if (!bereit) return { L: 0, R: 0, T, B: B + (handy() ? 110 : 90) };
    if (!handy()) { if (!ui.classList.contains('zu')) L = ui.offsetWidth + 10; } else { const t = r(ui).top; if (t < h) B = Math.max(B, h - t); const z = r(o.werkzeug); if (z && z.height) T = Math.max(T, z.bottom); }
    return { L, R, T, B }; }
  function bild() { const w = innerWidth, h = innerHeight, f = rand(), ox = (f.L - f.R) / 2, oy = (f.B - f.T) / 2; cam.aspect = w / h; if (o.versatz?.() !== false && (ox || oy)) cam.setViewOffset(w, h, -ox, oy, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix();
    document.documentElement.style.setProperty('--or-links', (f.L ? f.L : 0) + 'px'); document.documentElement.style.setProperty('--or-oben', f.T + 'px'); }
  const passend = ([p, z], breite) => { const w = innerWidth, h = innerHeight, f = rand(), fw = w - f.L - f.R, fh = h - f.T - f.B, k = Math.max(0.92, Math.min(o.maxFaktor || 2.6, Math.max(h * 0.86 / fh, breite * h * 0.86 / fw))); return [[0, 1, 2].map(i => z[i] + (p[i] - z[i]) * k), z]; };
  function flug(b, breite, dur = 1.4) { const [p, z] = passend(b, breite); o.flug(p, z, dur); }
  addEventListener('resize', () => bild()); try { new ResizeObserver(() => bild()).observe(ui); } catch (e) {}
  /* seitlich verschieben, aber nie ins Leere */
  const g0 = new THREE.Vector3(...o.grenze[0]), g1 = new THREE.Vector3(...o.grenze[1]), q = new THREE.Vector3();
  function klemme() { q.copy(ctl.target).clamp(g0, g1).sub(ctl.target); if (q.lengthSq() > 1e-8) { ctl.target.add(q); cam.position.add(q); } }

  /* ---------- Ortsschilder: Leuchtpunkt mit Namen; nach dem Besuch nur der Punkt; was sich überdecken würde, wird zum Punkt */
  for (const k in ORTE) { const b = el('button', 'hs', '<i aria-hidden="true"></i><span>' + ORTE[k].name + '</span>'); b.type = 'button'; b.setAttribute('aria-label', ORTE[k].name); b.onclick = () => oeffne(k); o.labels.append(b); ORTE[k].el = b; }
  const v = new THREE.Vector3(); let leuchtet = null;
  function schilder() { const w = innerWidth, h = innerHeight, f = rand(), nx = naechster(), nO = nx ? AUF(nx.auftrag).ort : null; const belegt = bereit ? OR.hindernisse().map(r => [r.left, r.top, r.right, r.bottom]) : []; const z = o.werkzeug?.getBoundingClientRect(); if (z?.width && bereit) belegt.push([z.left, z.top, z.right, z.bottom]);
    const L = Object.keys(ORTE).sort((a, b) => (b === nO) - (a === nO));
    for (const k of L) { const O = ORTE[k], e = O.el; v.set(...O.anker()).project(cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; let da = v.z < 1 && x > f.L + 24 && x < w - 24 && y > f.T + 26 && y < h - f.B - 20 && k !== offen && !(o.schildAus?.(k));
      const L_ = A.filter(a => a.ort === k); e.classList.toggle('fertig', L_.length > 0 && L_.every(a => stufe(a.id) >= 3)); e.classList.toggle('neben', !L_.length); e.classList.toggle('leuchtet', leuchtet === ABV(k)?.id);
      let punkt = !!offen || (!!SP.besucht[k] && k !== nO); e.classList.remove('besucht'); if (!O.wn) O.wn = e.offsetWidth || 0; let b = punkt ? 48 : O.wn || 150; const kasten = b => [Math.max(f.L + 6, Math.min(w - b - 6, x - 24)), y - 24, 0, 0].map((q, i, r) => i === 2 ? r[0] + b : i === 3 ? r[1] + 48 : q); let r = kasten(b); const stoss = r => belegt.some(c => r[0] < c[2] && r[2] > c[0] && r[1] < c[3] && r[3] > c[1]);
      if (da && !punkt && stoss(r)) { punkt = true; r = kasten(48); } if (da && stoss(r)) da = false;
      e.classList.toggle('besucht', punkt); e.style.display = da ? '' : 'none'; if (da) { belegt.push(r); e.style.transform = 'translate(' + r[0].toFixed(0) + 'px,' + r[1].toFixed(0) + 'px)'; } } }
  function frame() { if (ctl.enabled) klemme(); schilder(); }

  /* ---------- Start */
  function startFlug(ende) { bild(); const [p, z] = passend(o.totale, o.breite || 1.5), p1 = new THREE.Vector3(...p), t1 = new THREE.Vector3(...z); const s0 = o.startVon || { winkel: -0.9, nah: 0.6, tief: 0.55 };
    const da = () => { leuchtet = null; cam.position.copy(p1); ctl.target.copy(t1); cam.lookAt(t1); ctl.enabled = true; ctl.update(); ende(); }; if (RM) { setTimeout(da, 30); return () => {}; }
    ctl.enabled = false; const dx = p1.x - t1.x, dz = p1.z - t1.z, R = Math.hypot(dx, dz), a1 = Math.atan2(dz, dx); let ab = false;
    o.tween(6, e => { if (ab) return; const k = e * e * (3 - 2 * e), a = a1 + s0.winkel * (1 - k), r = R * (s0.nah + (1 - s0.nah) * k); cam.position.set(t1.x + Math.cos(a) * r, t1.y + (p1.y - t1.y) * (s0.tief + (1 - s0.tief) * k), t1.z + Math.sin(a) * r); ctl.target.copy(t1); cam.lookAt(t1); leuchtet = e < 0.96 ? AB[Math.min(AB.length - 1, Math.floor(e * AB.length))].id : null; }, () => { if (!ab) da(); });
    return () => { ab = true; da(); }; }
  OR = orientierung({ titel: o.titel, untertitel: o.untertitel, abschnitte: AB.map(a => ({ id: a.id, name: a.name, kurz: a.kurz })), auftraege: A.map((a, i) => ({ id: a.id, ort: a.ab, nr: i + 1, titel: a.titel })),
    stufe, besucht: id => AB.find(a => a.id === id).orte.some(k => SP.besucht[k]), wo: () => offen ? ABV(offen)?.id : 'totale', aktuell: naechster,
    naechsterSatz: (id, s) => { const a = AUF(id); return s === 0 ? 'Vermute: ' + a.verm.kurz : s === 1 ? a.tu : 'Erkläre: ' + a.titel; },
    gehe: id => { if (id === 'totale') { totale(); return; } const a = AB.find(x => x.id === id), n = A.find(x => x.ab === id && stufe(x.id) < 3); oeffne(n ? n.ort : a.orte[0]); }, hinfuehren,
    tipp: (id, s) => { const a = AUF(id); return s === 0 ? 'Hier gibt es noch kein Richtig oder Falsch. ' + a.verm.f + ' Entscheide aus dem Bauch und prüf es danach.' : s === 1 ? a.tipp : 'Schau dir noch einmal an, was du beobachtet hast. Welche Antwort passt zu allem, was du gesehen hast?'; },
    figur: host => window.Wolke ? window.Wolke(host, { char: 'wolke' }) : null, blatt: ui, leiste: $('#orte'), startflug: startFlug, geaendert: () => bild(),
    kopf: { zurueck: { href: o.lernweg, text: '← Lernweg' }, uebersicht: () => { if (offen) { uebersicht(); blattAuf(true); } else blattAuf(!blattOffen()); }, schliessen: () => blattAuf(false) },
    los: () => { bereit = true; document.body.classList.add('ready'); uebersicht(); if (handy()) OR.schublade('zu'); else ui.classList.add('zu'); bild(); flug(o.totale, o.breite || 1.5, 0.8); if (!SP.hallo) { SP.hallo = 1; sichern(); setTimeout(() => OR.flou.begruessung(o.begruessung), 600); } o.los?.(); } });
  ui.classList.add('zu'); liste();
  return { OR, start: () => { bild(); OR.start(); }, stufe, getan, notiz, sag: (t, gut) => OR.flou.rueckblick(t, offen, gut), oeffne, uebersicht, totale, bild, frame, frage, flug, hinfuehren, naechster, vermutet, get offen() { return offen; }, get bereit() { return bereit; } };
}
