/* Messstellen der Sperrzone. Jede Station öffnet im Seitenblatt ein kleines Labor (SVG, Gestaltung nach Simulationen_Leitfaden).
   Werte kommen aus modell.js und hängen von der Zeit seit dem Unfall ab. Aufträge werden in localStorage gemerkt (Schlüssel m_<id>). */
import * as M from './modell.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const f1 = n => n.toFixed(1);
const poisson = l => { if (l > 40) return Math.max(0, Math.round(l + Math.sqrt(l) * gauss())); let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const S = () => window.SIM;
const INK = '#3f3c38', LILA = '#7558cc', GELB = '#f6bd3b', BLAU = '#4a97f2', ROT = '#de5a3c', GRUEN = '#46a35f', SAND = '#f1ebe3', MECH = '#5a5650';
const yaw = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

/* kleine Bausteine fürs Seitenblatt */
function h(tag, attr = {}, html = '') { const e = document.createElement(tag); for (const k in attr) { if (k === 'cls') e.className = attr[k]; else if (k.startsWith('on')) e[k] = attr[k]; else e.setAttribute(k, attr[k]); } if (html) e.innerHTML = html; return e; }
function chips(el, label, liste, wert, cb) {
  const w = h('div', { cls: 'wr' }); if (label) w.appendChild(h('span', { cls: 'wl' }, esc(label))); const g = h('div', { cls: 'toggle', role: 'group', 'aria-label': label || '' }); w.appendChild(g);
  const bs = liste.map(([k, t]) => { const b = h('button', { type: 'button' }, esc(t)); b.classList.toggle('on', k === wert); b.onclick = () => { bs.forEach(x => x.classList.toggle('on', x === b)); cb(k); }; g.appendChild(b); return b; });
  el.appendChild(w); return { setze: k => bs.forEach((b, i) => b.classList.toggle('on', liste[i][0] === k)) };
}
/* Frage mit Rückmeldung. ok() wird bei der richtigen Antwort gerufen. */
function frage(el, text, opts, ok) {
  const q = h('div', { cls: 'fq' }); q.appendChild(h('p', { cls: 'fq-t' }, esc(text))); const fb = h('p', { cls: 'fq-fb', hidden: '' });
  opts.forEach(([t, richtig, rueck]) => { const b = h('button', { type: 'button', cls: 'fq-o' }, esc(t)); b.onclick = () => { q.querySelectorAll('.fq-o').forEach(x => x.classList.remove('r', 'f')); b.classList.add(richtig ? 'r' : 'f'); fb.hidden = false; fb.className = 'fq-fb ' + (richtig ? 'r' : 'f'); fb.textContent = rueck; if (richtig) ok?.(); }; q.appendChild(b); });
  q.appendChild(fb); el.appendChild(q); return q;
}
const absatz = (el, t) => el.appendChild(h('p', { cls: 'st-p' }, t));
function tabs(el, namen, cb) { const g = h('div', { cls: 'toggle st-tabs', role: 'tablist' }); const bs = namen.map((n, i) => { const b = h('button', { type: 'button', role: 'tab' }, esc(n)); b.onclick = () => { bs.forEach(x => x.classList.toggle('on', x === b)); cb(i); }; g.appendChild(b); return b; }); el.appendChild(g); bs[0].classList.add('on'); return g; }
const svgEl = (w, hh, label) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 ' + w + ' ' + hh); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); s.classList.add('st-svg'); return s; };
const zeitChips = (el, api, auswahl = [1, 3, 6, 8]) => chips(el, 'Zeit seit dem Unfall', auswahl.map(i => [i, M.ZEITEN[i].name]), api.zi, i => api.setZeit(i));

export function baueStationen(api) {
  const W = { schritt: null };
  const erledigt = id => !!api.speicher['m_' + id];
  function geschafft(id, text) { if (erledigt(id)) return; api.speicher['m_' + id] = 1; api.sichern(); out.onAuftrag?.(); api.flou.say(text || 'Auftrag erledigt. Stark!', 'joyHop');
    const n = out.auftraege.filter(a => erledigt(a.id)).length; if (n === out.auftraege.length) setTimeout(() => api.flou.say('Alle Aufträge geschafft! Du hast die Sperrzone vermessen wie ein echtes Strahlenschutz-Team.', 'joyHop'), 5200); }
  let tick = null; const aufTick = f => { tick = f; };

  /* ====================================================================== Wetterstation: die Wolke nachspielen */
  const wetter = { id: 'wetter', name: 'Wetterstation', pos: [40, -34], blick: [[-30, 150, 130], [-20, 0, -20]], steh: [40, -28, 0],
    oeffne(el) {
      absatz(el, 'Hier wurde am Unfalltag das Wetter gemessen. Die Aufzeichnungen sind verloren gegangen. Spiel den Unfall mit verschiedenem Wetter nach und vergleiche mit der Messkarte. Welches Wetter passt?');
      const w = { wind: api.speicher.ww || 'SW', regen: api.speicher.wr ?? false };
      chips(el, 'Wind kommt aus', Object.entries(M.WINDE).map(([k, v]) => [k, v.name]), w.wind, k => { w.wind = k; api.speicher.ww = k; api.sichern(); });
      chips(el, 'Regen', [[true, 'ja'], [false, 'nein']], w.regen, k => { w.regen = k; api.speicher.wr = k; api.sichern(); });
      const kk = h('div', { cls: 'karten' }); const c1 = h('canvas', { width: 360, height: 360, 'aria-label': 'Nachgespielte Ablagerung' }), c2 = h('canvas', { width: 360, height: 360, 'aria-label': 'Gemessene Ablagerung' });
      const f1_ = h('figure'), f2_ = h('figure'); f1_.append(c1, h('figcaption', {}, 'Nachgespielt')); f2_.append(c2, h('figcaption', {}, 'Messkarte')); kk.append(f1_, f2_); el.appendChild(kk);
      const knopf = h('button', { type: 'button', cls: 'btn' }, 'Unfall nachspielen'); el.appendChild(h('div', { cls: 'row' })).appendChild(knopf);
      const erg = h('p', { cls: 'st-erg' }); el.appendChild(erg);
      absatz(el, 'Die Wolke selbst sieht man nicht. In der Totale zeigen wir sie als lila Modell. Wo es regnet, wäscht der Regen den Staub aus der Luft auf den Boden.');
      const klein = h('canvas', { width: 60, height: 60 });
      function zeichne(c, wt, front) { const g = c.getContext('2d'), N = 60; g.fillStyle = '#eef3e6'; g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = 'rgba(70,163,95,.22)'; g.beginPath(); g.moveTo(0, 0.15 * c.height); g.lineTo(0.42 * c.width, 0.15 * c.height); g.lineTo(0.41 * c.width, 0.8 * c.height); g.lineTo(0, 0.8 * c.height); g.fill();
        const kg = klein.getContext('2d'), img = kg.createImageData(N, N);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = -150 + (j + 0.5) * 300 / N, z = -150 + (i + 0.5) * 300 / N; const a = M.ablagerung(x, z, wt, front); const v = cl(Math.log10(1 + 12 * a) / 1.25, 0, 1), k = (i * N + j) * 4;
          img.data[k] = 117; img.data[k + 1] = 88; img.data[k + 2] = 204; img.data[k + 3] = v < 0.12 ? 0 : Math.round(217 * v); }
        kg.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(klein, 0, 0, c.width, c.height);
        const p = (x, z) => [(x + 150) / 300 * c.width, (z + 150) / 300 * c.height];
        g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(...p(45, -2), 40 / 300 * c.width, 64 / 300 * c.height); g.font = '800 22px Figtree,sans-serif'; g.fillStyle = INK; g.fillText('Stadt', ...p(48, 80));
        g.fillText('Wald', ...p(-120, 70)); const [rx, rz] = p(M.REAKTOR.x, M.REAKTOR.z); g.fillStyle = INK; g.beginPath(); g.arc(rx, rz, 9, 0, 7); g.fill(); g.fillText('Reaktor', rx + 12, rz - 8); g.strokeStyle = 'rgba(63,60,56,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, p(0, 96)[1]); g.lineTo(c.width, p(0, 96)[1]); g.stroke(); }
      zeichne(c1, w, 0); zeichne(c2, M.WAHR);
      let laeuft = false;
      knopf.onclick = () => { if (laeuft) return; laeuft = true; knopf.disabled = true; erg.textContent = ''; const wt = { wind: w.wind, regen: w.regen };
        if (api.modus !== 'totale') api.setModus('totale'); api.fliege({ blick: [[-10, 175, 170], [-10, 0, -10]], steh: wetter.steh });
        let last = 0; api.wolkeSpielen(wt, () => { laeuft = false; knopf.disabled = false; zeichne(c1, wt);
          const passt = wt.wind === M.WAHR.wind && wt.regen === M.WAHR.regen;
          if (passt) { erg.textContent = 'Passt! Wind aus Nordosten, und über dem Wald hat es geregnet. Darum ist der Wald heute so stark belastet.'; geschafft('wolke', 'Genau so war es. Der Regen hat den Staub über dem Wald ausgewaschen.'); }
          else if (wt.wind !== M.WAHR.wind) erg.textContent = 'Die Spur zeigt in eine andere Richtung als auf der Messkarte. Probier eine andere Windrichtung.';
          else erg.textContent = 'Die Richtung stimmt. Aber auf der Messkarte gibt es über dem Wald einen kräftigen Fleck. Was fehlt noch?'; },
          front => { if (front - last > 8) { last = front; zeichne(c1, wt, front); } }); };
    } };

  /* ====================================================================== Pilze am Waldboden */
  const pilz = { id: 'pilz', name: 'Pilze am Waldboden', pos: [-50, -4], blick: [[-30, 26, 22], [-55, 0, -7]], steh: [-47, 2, yaw(-47, 2, -55, -7)],
    oeffne(el) {
      const bq = () => M.pilzBq(-55, -7, api.t);
      absatz(el, 'Auf der Lichtung wachsen Pfifferlinge. Du hast einen Korb gesammelt. Das Messgerät knackt, sobald du ihn in die Nähe hältst.');
      const inhalt = h('div'); tabs(el, ['Strahlungsart', 'Wie viel?', 'Wie kommt es hinein?'], i => zeig(i)); el.appendChild(inhalt);
      function zeig(i) { inhalt.innerHTML = ''; tick = null; [art, menge, aufnahme][i](inhalt); }
      /* --- Teil 1: Abschirmung, Strahlungsart */
      function art(el) {
        absatz(el, 'Leg verschiedene Stoffe zwischen Pilzprobe und Zählrohr. Miss jedes Mal 10 Sekunden lang. Die Nullrate (ohne Probe) liegt bei etwa 3 Impulsen.');
        const ABS = [['0', 'nichts'], ['p', 'Papier'], ['a', 'Alu 3 mm'], ['b', 'Blei 2 cm']], DURCH = { 0: [1, 1], p: [0.97, 1], a: [0.01, 0.96], b: [0, 0.1] };
        let ab = '0', zahl = null, zaehlt = 0, zl = 0, led = 0, ergebnisse = api.speicher.pa || {}; const P = [], ao = S().S(0);
        const s = svgEl(400, 210, 'Zähler, Zählrohr am Stativ, Absorber und Pilzprobe auf dem Tisch'); el.appendChild(s);
        chips(el, 'Dazwischen', ABS, ab, k => { if (k === ab) return; ab = k; zahl = null; ao.x = -120; ao.v = 0; male(); });
        const b = h('button', { type: 'button', cls: 'btn' }, '10 s messen'); el.appendChild(h('div', { cls: 'row' })).appendChild(b);
        const tab = h('div', { cls: 'tabw' }); el.appendChild(tab);
        const fq = h('div'); el.appendChild(fq);
        const TY = 186, RY = TY - 62, XF = 232, AX = 262, PXP = 336, BREITE = { p: 4, a: 9, b: 22 }, FARBE = { p: '#fff', a: '#cfd3d9', b: '#8f949c' };
        function male() { const X = S(); let o = X.tisch(TY, 400, 20);
          /* Zähler links auf dem Tisch, Kabel zum Zählrohr */
          o += X.kabel(MECH, 'M118 ' + RY + ' C104 ' + RY + ', 112 ' + (TY - 50) + ', 104 ' + (TY - 50));
          o += X.box(10, TY - 92, 100, 92, 12, LILA) + X.txt(20, TY - 74, 'Impulse', { g: 13, w: 800, f: '#fff' }) + '<circle cx="96" cy="' + (TY - 79) + '" r="5" fill="#fff" opacity="' + (0.25 + 0.75 * led).toFixed(2) + '"/>'
            + X.box(18, TY - 64, 84, 30, 5, 'var(--lcd)') + X.txt(94, TY - 42, zahl === null ? (zaehlt ? String(Math.round(zl)) : '–') : String(zahl), { a: 'end', g: 18, w: 800, f: 'var(--lcd-ink)' })
            + X.txt(20, TY - 14, zaehlt ? 'misst …' : 'in 10 s', { g: 12.5, w: 700, f: '#fff' });
          /* Zählrohr am Stativ, Fenster nach rechts */
          o += X.schatten(150, 60, TY) + '<path d="M124 ' + TY + ' h52 l-15 -12 h-22z" fill="' + MECH + '" ' + X.KT + '/>' + X.box(146, RY, 8, TY - 12 - RY, 3, MECH);
          o += X.box(130, RY - 12, XF - 130, 24, 10, LILA) + '<rect x="' + (XF - 5) + '" y="' + (RY - 9) + '" width="7" height="18" rx="3" fill="#3f3c38"/>' + X.box(118, RY - 7, 14, 14, 3, MECH) + X.txt(194, RY + 4.5, 'Zählrohr', { a: 'middle', g: 12.5, w: 800, f: '#fff' });
          o += X.box(141, RY - 15, 18, 30, 5, '#fbf6ef') + '<circle cx="150" cy="' + RY + '" r="3.2" fill="#3f3c38"/>';
          /* Absorber im Halter */
          o += X.schatten(AX, 56, TY) + X.box(AX - 24, TY - 12, 48, 12, 4, '#fbf6ef');
          if (ab !== '0') { const bw = BREITE[ab], y0 = RY - 44 + ao.x; o += X.box(AX - bw / 2, y0, bw, TY - 12 - y0, ab === 'p' ? 1 : 3, FARBE[ab]) + X.pille(AX, y0 - 14, ABS.find(x => x[0] === ab)[1], { a: 'middle', g: 13 }); }
          /* Pilzprobe im Schälchen */
          o += X.schatten(PXP, 104, TY) + '<path d="M' + (PXP - 50) + ' ' + (TY - 30) + ' Q' + PXP + ' ' + (TY + 4) + ' ' + (PXP + 50) + ' ' + (TY - 30) + ' Z" fill="#e9e3da" stroke="' + INK + '" stroke-width="2.2"/>';
          for (const [x, y, r] of [[-24, -34, 12], [0, -39, 15], [24, -34, 12], [-10, -27, 10], [12, -27, 11]]) o += '<ellipse cx="' + (PXP + x) + '" cy="' + (TY + y) + '" rx="' + r + '" ry="' + (r * 0.6) + '" fill="#e9a43b" stroke="' + INK + '" stroke-width="1.8"/>';
          o += X.txt(PXP, TY + 18, 'Pilzprobe', { a: 'middle', g: 13, w: 800 });
          /* Strahlung (Modell): Beta als Punkt, Gamma als Welle */
          for (const p of P) o += p.g ? '<path d="M' + f1(p.x) + ' ' + f1(p.y) + ' l3 -3 l3 3 l3 -3 l3 3 l3 -3" stroke="' + LILA + '" stroke-width="2.2" fill="none" opacity="' + p.o.toFixed(2) + '"/>' : '<circle cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" r="3.2" fill="' + BLAU + '" opacity="' + p.o.toFixed(2) + '"/>';
          if (zaehlt) o += X.pille(392, 20, 'Zeitraffer: 10 s in 2 s', { a: 'end', g: 12.5 });
          s.innerHTML = o; }
        function tabelle() { const ks = ABS.filter(([k]) => ergebnisse[k] != null); tab.innerHTML = '<table><tr><th style="text-align:left">dazwischen</th><th>Impulse in 10 s</th></tr>' + (ks.length ? ks.map(([k, n]) => '<tr><td style="text-align:left">' + n + '</td><td>' + ergebnisse[k] + '</td></tr>').join('') : '<tr><td class="leer" colspan="2">Noch nichts gemessen</td></tr>') + '</table>';
          fq.innerHTML = ''; if (ks.length >= 3) frage(fq, 'Welche Strahlung sendet die Pilzprobe aus?', [
            ['Nur Alphastrahlung', false, 'Alpha würde schon im Papier stecken bleiben. Hinter dem Papier misst du aber fast gleich viel wie ohne.'],
            ['Beta- und Gammastrahlung', true, 'Richtig. Papier ändert kaum etwas: kein Alpha. Alu hält den größten Teil auf: Beta. Hinter Blei kommt noch etwas an: Gamma. Das passt zu Cäsium-137.'],
            ['Nur Gammastrahlung', false, 'Dann hätte das Alublech kaum etwas geändert. Es hat aber den größten Teil abgehalten.'],
            ['Alpha- und Betastrahlung', false, 'Hinter dem Blei kommt noch mehr an als die Nullrate. Das kann weder Alpha noch Beta sein.']], () => geschafft('art', 'Beta und Gamma, sauber bestimmt. Genau so arbeitet ein Messtrupp.')); }
        let zielN = 0, tm = 0;
        b.onclick = () => { if (zaehlt) return; zaehlt = 1; zahl = null; zl = 0; tm = 0; const k = bq() / 14000, [db, dg] = DURCH[ab]; zielN = poisson(3 + 380 * k * db + 90 * k * dg); };
        aufTick(dt => { const X = S(); X.feder(ao, 0, 300, 20, dt); led = Math.max(0, led - dt * 6);
          if (Math.random() < dt * 7) { const g = Math.random() < 0.3, d = DURCH[ab][g ? 1 : 0]; P.push({ g, x: PXP - 40, y: RY + (Math.random() - 0.5) * 12, o: 1, stop: Math.random() < d ? XF + 2 : (ab !== '0' ? AX + BREITE[ab] / 2 + 1 : XF + 2) }); }
          for (const p of P) { if (p.x > p.stop) p.x = Math.max(p.stop, p.x - (p.g ? 300 : 220) * dt); else { p.o -= dt * 4; if (p.stop === XF + 2 && !p.z) { p.z = 1; led = 1; } } }
          for (let i = P.length - 1; i >= 0; i--) if (P[i].o <= 0) P.splice(i, 1);
          if (zaehlt) { tm += dt; const soll = zielN * Math.min(1, tm / 2); if (Math.floor(soll) > Math.floor(zl)) { led = 1; api.klick(); } zl = soll;
            if (tm >= 2) { zaehlt = 0; zahl = zielN; ergebnisse[ab] = zielN; api.speicher.pa = ergebnisse; api.sichern(); tabelle(); } }
          male(); });
        male(); tabelle(); }
      /* --- Teil 2: Becquerel und Grenzwert */
      function menge(el) {
        absatz(el, 'Im Labor wird 1 kg Pilze gemessen. Die Aktivität sagt, wie viele Kerne pro Sekunde zerfallen. Einheit: Becquerel (Bq). Pilze mit mehr als 600 Bq Cäsium pro kg dürfen in Deutschland nicht verkauft werden.');
        const s = svgEl(400, 150, 'Balken: Becquerel pro kg und Grenzwert'); el.appendChild(s); zeitChips(el, api);
        const fq = h('div'); el.appendChild(fq);
        out.zeitPilz = () => { const v = bq(), max = Math.max(v, 1200) * 1.15, X = S(); let o = '<rect x="20" y="40" width="360" height="40" rx="10" fill="' + SAND + '"/>';
          o += '<rect x="20" y="40" width="' + f1(360 * v / max) + '" height="40" rx="10" fill="' + LILA + '"/>';
          const gx = 20 + 360 * 600 / max; o += '<path d="M' + f1(gx) + ' 30 V90" stroke="' + ROT + '" stroke-width="3" stroke-dasharray="5 4"/>' + X.txt(gx, 108, 'Grenzwert 600 Bq', { a: 'middle', g: 12, w: 800, f: ROT });
          o += X.pille(20, 18, v.toLocaleString('de-DE') + ' Bq pro kg (' + M.zeitName(api.t) + ')', { g: 13 });
          const dosis = v * 0.2 * 0.013; o += X.txt(20, 138, '200 g davon essen: etwa ' + M.fmt(dosis, dosis < 10 ? 1 : 0) + ' µSv. Ein Flug nach New York und zurück: etwa 100 µSv.', { g: 12, w: 700 });
          s.innerHTML = o; };
        out.zeitPilz();
        frage(fq, 'Dürfen Pilze von dieser Lichtung verkauft werden?', [
          ['Nein, sie liegen weit über dem Grenzwert.', true, 'Richtig. Selbst nach 100 Jahren liegen sie hier noch darüber. Wer selbst sammelt, für den gilt der Grenzwert übrigens nicht. Das Bundesamt für Strahlenschutz misst deshalb jedes Jahr Pilze in Süddeutschland.'],
          ['Ja, Pilze sind gesund.', false, 'Gesund sind sie schon. Aber hier steckt viel Cäsium drin, weit mehr als erlaubt.'],
          ['Ja, wenn man sie vorher abwäscht.', false, 'Das Cäsium klebt nicht außen dran. Der Pilz hat es aus dem Boden in seine Zellen aufgenommen.']]); }
      /* --- Teil 3: Aufnahme durch den Pilz */
      function aufnahme(el) {
        absatz(el, 'Cäsium verhält sich ähnlich wie Kalium, ein Nährstoff für Pflanzen und Pilze. Im Waldboden bleibt es jahrzehntelang in der obersten Schicht. Genau dort wachsen die feinen Pilzfäden. Sie sammeln es ein.');
        const s = svgEl(400, 220, 'Schnitt durch den Waldboden mit Pilzfäden'); el.appendChild(s);
        const P = [...Array(26)].map((_, i) => ({ x: 20 + (i * 53) % 360, y: 108 + (i * 17) % 34, t: (i * 0.37) % 1, z: i % 3 === 0 }));
        aufTick(dt => { let o = '<rect x="0" y="0" width="400" height="220" rx="14" fill="#eef3fb"/><rect x="0" y="100" width="400" height="44" fill="#b89a74"/><rect x="0" y="144" width="400" height="76" fill="#d8c3a0"/>';
          o += S().txt(390, 122, 'Humus', { a: 'end', g: 12, w: 800, f: '#fff' }) + S().txt(390, 200, 'Mineralboden', { a: 'end', g: 12, w: 800 });
          for (let i = 0; i < 9; i++) o += '<path d="M200 108 Q' + (120 + i * 20) + ' ' + (112 + (i % 3) * 8) + ' ' + (40 + i * 40) + ' ' + (118 + (i % 4) * 6) + '" fill="none" stroke="#fff" stroke-width="1.6" opacity=".85"/>';
          o += '<path d="M194 100 V70 H206 V100Z" fill="#f1e0c2" stroke="' + INK + '" stroke-width="2"/><path d="M168 74 Q200 40 232 74 Z" fill="#e9a43b" stroke="' + INK + '" stroke-width="2.2"/>';
          for (const p of P) { if (p.z) { p.t += dt * 0.18; if (p.t > 1) p.t = 0; const x = p.x + (200 - p.x) * p.t, y = p.y + (78 - p.y) * Math.max(0, (p.t - 0.6) / 0.4); o += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="3.2" fill="' + LILA + '"/>'; }
            else o += '<circle cx="' + p.x + '" cy="' + p.y + '" r="3.2" fill="' + LILA + '"/>'; }
          o += S().pille(14, 22, 'Lila: Cäsium (Modell)', { g: 12 }); s.innerHTML = o; });
        absatz(el, 'Auf dem Acker ist das anders: Beim Pflügen kommt das Cäsium tiefer, und Tonteilchen halten es fest. Getreide und Gemüse nehmen deshalb wenig auf. Wildschweine dagegen wühlen im Waldboden und fressen Hirschtrüffel, einen Pilz unter der Erde. Ihr Fleisch ist oft stark belastet.'); }
      zeig(0);
    }, zeit() { out.zeitPilz?.(); } };

  /* ====================================================================== Messcontainer mit Massenspektrometer */
  const labor = { id: 'labor', name: 'Labor im Container', pos: [18, 103], blick: [[2, 30, 140], [14, 2, 106]], steh: [18, 100, yaw(18, 100, 18, 108)],
    oeffne(el) {
      absatz(el, 'Im Container steht ein Massenspektrometer. Das Gerät sortiert Atome nach ihrer Masse. Jede Säule ist ein Isotop. Vorher wird ein Element aus der Probe herausgelöst.');
      const L = { probe: 'pilz', el: 'cs', gemessen: false, sel: null };
      chips(el, 'Probe', [['pilz', 'Pilze'], ['boden', 'Waldboden']], L.probe, k => { L.probe = k; L.gemessen = false; male(); });
      chips(el, 'Element', [['cs', 'Cäsium'], ['iod', 'Iod'], ['sr', 'Strontium']], L.el, k => { L.el = k; L.gemessen = false; L.sel = null; male(); });
      zeitChips(el, api, [1, 3, 6, 8]);
      const s = svgEl(400, 230, 'Massenspektrum: Balken je Masse, Höhe logarithmisch'); el.appendChild(s);
      const b = h('button', { type: 'button', cls: 'btn' }, 'Messen'); el.appendChild(h('div', { cls: 'row' })).appendChild(b);
      const info = h('p', { cls: 'st-erg' }); el.appendChild(info);
      const fq = h('div'); el.appendChild(fq);
      /* Anzahl der Atome je Isotop (Zehnerpotenz). Stabile Isotope sind natürlich da und bleiben. */
      const ISO = { cs: [[133, 'stabil', 'Cäsium-133', null]], iod: [[127, 'stabil', 'Iod-127', null]], sr: [[86, 'stabil', 'Strontium-86', null], [87, 'stabil', 'Strontium-87', null], [88, 'stabil', 'Strontium-88', null]] };
      ISO.cs.push([134, 'cs134', 'Cäsium-134', 'cs134'], [137, 'cs137', 'Cäsium-137', 'cs137']); ISO.iod.push([131, 'i131', 'Iod-131', 'i131']); ISO.sr.push([90, 'sr90', 'Strontium-90', 'sr90']);
      const STABIL = { 133: 6, 127: 4.5, 86: 5, 87: 4.85, 88: 5.9 }, START = { cs137: 3, cs134: 1.53, i131: 0.85, sr90: 2.5 };
      const anzahl = (m, n) => { if (!n) return STABIL[m]; const f = L.probe === 'pilz' ? (n === 'sr90' ? -0.7 : 0.5) : 0; return START[n] + f + Math.log10(M.rest(n, api.t)); };
      const hoch = {}; let anim = 0;
      function male() { const X = S(), liste = ISO[L.el], x0 = 64, x1 = 384, y0 = 186, y1 = 26; let o = '<rect x="0" y="0" width="400" height="230" rx="14" fill="#fff"/>';
        for (let k = 0; k <= 7; k++) { const y = y0 - (y0 - y1) * k / 7; o += '<path d="M' + x0 + ' ' + f1(y) + ' H' + x1 + '" stroke="#ebe4dc" stroke-width="1"/>' + X.txt(x0 - 6, y + 4, ['1', '10', '100', '1 000', '10 000', '100 000', '1 Mio.', '10 Mio.'][k], { a: 'end', g: 12, w: 700, f: '#77716a' }); }
        o += X.txt(12, 16, 'Anzahl der Atome (jede Linie: zehnmal so viele)', { g: 12, w: 800, f: '#77716a' }) + '<path d="M' + x0 + ' ' + y0 + ' H' + x1 + '" stroke="' + INK + '" stroke-width="2"/>';
        const n = liste.length, bw = Math.min(46, (x1 - x0) / n - 14);
        liste.forEach(([m, art, name, nk], i) => { const x = x0 + (i + 0.5) * (x1 - x0) / n; const ziel = L.gemessen ? Math.max(0, anzahl(m, nk)) : 0; const hh = hoch[m] = (hoch[m] ?? 0) + (ziel - (hoch[m] ?? 0)) * 0.12;
          const y = y0 - (y0 - y1) * hh / 7, rad = !!nk, sel = L.sel === m; if (hh > 0.02) o += '<rect x="' + f1(x - bw / 2) + '" y="' + f1(y) + '" width="' + f1(bw) + '" height="' + f1(y0 - y) + '" rx="4" fill="' + (rad ? LILA : '#cfc6bb') + '"' + (sel ? ' stroke="' + BLAU + '" stroke-width="3"' : '') + '/>';
          o += X.txt(x, y0 + 16, String(m), { a: 'middle', g: 12, w: 800 }); o += '<rect x="' + f1(x - 30) + '" y="20" width="60" height="196" fill="transparent" data-m="' + m + '" style="cursor:pointer"/>'; });
        o += X.txt(x1, y0 + 34, 'Masse', { a: 'end', g: 12, w: 800, f: '#77716a' }); if (!L.gemessen) o += X.pille(200, 100, 'Probe einlegen und messen', { a: 'middle', g: 13 });
        s.innerHTML = o; }
      s.addEventListener('click', e => { const m = +e.target.getAttribute?.('data-m'); if (!m) return; L.sel = m; const it = ISO[L.el].find(x => x[0] === m); const nk = it[3];
        if (!L.gemessen) { info.textContent = 'Erst messen.'; return; }
        if (!nk) info.textContent = it[2] + ': stabil. Kommt natürlich in Boden und Pilzen vor und zerfällt nie.';
        else { const N = M.NUKLIDE[nk], da = anzahl(m, nk) > 0.02; info.textContent = it[2] + ': radioaktiv, Halbwertszeit ' + (N.T < 365 ? M.fmt(N.T, 0) + ' Tage' : M.fmt(N.T / 365, 1) + ' Jahre') + ', sendet ' + N.strahlung + '. ' + (da ? 'Stammt aus dem Kraftwerk.' : 'Nach ' + M.zeitName(api.t) + ' nicht mehr nachweisbar.'); } male(); });
      b.onclick = () => { L.gemessen = true; api.speicher.ml = (api.speicher.ml || 0) + 1; api.sichern(); anim = 2; info.textContent = 'Tipp auf einen Balken: Welches Isotop ist das? Lila Balken: radioaktiv.'; frageZeigen(); };
      aufTick(() => male());
      function frageZeigen() { if (fq.childNodes.length || (api.speicher.ml || 0) < 2) return;
        frage(fq, 'Welcher radioaktive Stoff ist nach 30 Jahren aus den Pilzen verschwunden?', [
          ['Iod-131', true, 'Richtig. Iod-131 hat eine Halbwertszeit von 8 Tagen. Nach einem Jahr sind schon über 40 Halbwertszeiten vorbei. Cäsium-137 dagegen ist nach 30 Jahren erst zur Hälfte zerfallen.'],
          ['Cäsium-137', false, 'Cäsium-137 hat eine Halbwertszeit von 30 Jahren. Nach 30 Jahren ist noch die Hälfte da. Miss die Pilze bei 30 Jahren noch einmal.'],
          ['Strontium-90', false, 'Strontium-90 hat eine Halbwertszeit von fast 29 Jahren. Es ist noch da. Schau dir das Element Iod an, einmal nach einer Woche, einmal nach 30 Jahren.']], () => geschafft('stoff', 'Iod-131 ist längst weg. Cäsium-137 bleibt. Deshalb sind die Pilze heute noch belastet.')); }
      male(); frageZeigen();
    } };

  /* ====================================================================== Baggerschaufel: Abstand */
  const schaufel = { id: 'schaufel', name: 'Baggerschaufel', pos: [30, 15], blick: [[46, 16, 34], [27, 1, 13]], steh: [32, 16, yaw(32, 16, 26, 12)],
    oeffne(el) {
      absatz(el, 'Diese Baggerschaufel hat nach dem Unfall Schutt aus dem Kraftwerk geräumt. Sie strahlt bis heute. Zieh das Dosimeter an der Messlatte entlang und merk dir Werte.');
      const SC = M.SCHAUFEL; let r = 2, ziel = 2; const rs = S().S(2); let greif = false, hov = false, rows = api.speicher.ab || [];
      const s = svgEl(400, 190, 'Baggerschaufel, Messlatte und Dosimeter'); el.appendChild(s);
      const b = h('button', { type: 'button', cls: 'btn' }, 'Wert merken'); el.appendChild(h('div', { cls: 'row' })).appendChild(b);
      const tab = h('div', { cls: 'tabw' }); el.appendChild(tab); const fq = h('div'); el.appendChild(fq);
      const PX = 40, X0 = 70;    /* 40 px je Meter, 0 m bei x = 70 */
      const schaufelTeil = rr => 62 * M.g(api.t) / (rr * rr + 0.09), wert = rr => M.dosis(SC.x + rr, SC.z, api.t);
      const unter = () => M.dosis(SC.x + rs.x, SC.z, api.t) - schaufelTeil(rs.x);
      function male() { const X = S(), rr = rs.x, x = X0 + rr * PX; let o = '<rect x="0" y="150" width="400" height="40" fill="#d8d1c7"/>';
        o += '<path d="M30 150 L34 112 H70 L74 150 Z" fill="#b0683c" stroke="' + INK + '" stroke-width="2.2"/><path d="M34 112 L40 100 H64 L70 112" fill="#9a5a34" stroke="' + INK + '" stroke-width="2.2"/>';
        o += X.box(X0, 152, 8 * PX, 10, 2, '#fbf6ef'); for (let k = 0; k <= 16; k++) { const xx = X0 + k * PX / 2; o += '<path d="M' + xx + ' 152 v' + (k % 2 ? 4 : 8) + '" stroke="' + INK + '" stroke-width="1.2"/>' + (k % 2 ? '' : X.txt(xx, 176, (k / 2) + ' m', { a: 'middle', g: 11, w: 700 })); }
        o += X.messgeraet(x - 42, 82, { titel: 'Dosisleistung', wert: M.fmtDosis(wert(rr)).replace(' µSv/h', ''), w: 84 }) + X.txt(x, 148, 'µSv/h', { a: 'middle', g: 10.5, w: 800, f: '#77716a' });
        o += '<path d="M' + f1(x) + ' 134 V150" stroke="' + INK + '" stroke-width="2"/>' + X.ring(x, 66, 15, greif ? 2 : hov ? 1 : 0) + X.griff(x, 66);
        o += X.pille(396, 22, 'Untergrund weit weg: ' + M.fmtDosis(unter()), { a: 'end', g: 12 });
        s.innerHTML = o; }
      function tabelle() { tab.innerHTML = '<table><tr><th>Abstand</th><th>gemessen</th><th>ohne Untergrund</th></tr>' + (rows.length ? rows.map(q => '<tr><td>' + M.fmt(q[0], 1) + ' m</td><td>' + M.fmt(q[1], 2) + '</td><td>' + M.fmt(q[2], 2) + '</td></tr>').join('') : '<tr><td class="leer" colspan="3">Noch keine Werte. Tipp: 2 m und 4 m</td></tr>') + '</table>';
        const hat = d => rows.some(q => Math.abs(q[0] - d) < 0.06); fq.innerHTML = '';
        if (hat(2) && hat(4)) frage(fq, 'Von 2 m auf 4 m: Wie ändert sich die Dosisleistung ohne Untergrund?', [
          ['Sie wird halb so groß.', false, 'Rechne nach: Teil den Wert bei 2 m durch den Wert bei 4 m. Es kommt etwa 4 heraus.'],
          ['Sie wird ein Viertel so groß.', true, 'Richtig. Doppelter Abstand, ein Viertel der Strahlung. Die Strahlung verteilt sich auf eine viermal so große Fläche. Abstand ist der einfachste Schutz.'],
          ['Sie bleibt gleich.', false, 'Schau in die Tabelle: Der Wert ist deutlich kleiner geworden.']], () => geschafft('abstand', 'Doppelter Abstand, ein Viertel. Das merkt sich jeder im Strahlenschutz.')); }
      b.onclick = () => { const rr = Math.round(rs.x * 10) / 10; const v = wert(rr); rows = rows.filter(q => Math.abs(q[0] - rr) > 0.05).concat([[rr, +v.toFixed(2), +(v - unter()).toFixed(2)]]).sort((a, c) => a[0] - c[0]).slice(-8); api.speicher.ab = rows; api.sichern(); tabelle(); };
      S().zieh(s, { trifft: q => Math.hypot(q[0] - (X0 + rs.x * PX), q[1] - 66) < 24 || (q[1] > 80 && q[1] < 150 && Math.abs(q[0] - (X0 + rs.x * PX)) < 44) ? 'd' : null,
        hover: x => { hov = !!x; }, start: () => { greif = true; }, weiter: (k, q) => { ziel = Math.round(cl((q[0] - X0) / PX, 0.5, 8) * 2) / 2; }, ende: () => { greif = false; } });
      aufTick(dt => { S().feder(rs, ziel, 600, 28, dt); male(); });
      tabelle(); male();
    } };

  /* ====================================================================== Kontrollpunkt: Schutzausrüstung und Ausgangskontrolle */
  const AUSR = [
    ['anzug', 'Schutzanzug', 'Hält radioaktiven Staub von Haut und Kleidung fern. Gegen Gammastrahlung hilft er nicht: Die geht durch den dünnen Stoff einfach hindurch.'],
    ['maske', 'Atemschutzmaske', 'Filtert Staub aus der Luft. Was du nicht einatmest, kann in deinem Körper nicht strahlen. Wichtig, wenn Staub aufgewirbelt wird.'],
    ['hand', 'Handschuhe', 'Der Staub bleibt am Handschuh, nicht an deinen Händen. Und du steckst ihn nicht aus Versehen in den Mund.'],
    ['schuh', 'Überschuhe', 'An den Sohlen sammelt sich am meisten Staub. Die Überschuhe bleiben am Ausgang zurück.'],
    ['dosi', 'Dosimeter', 'Zeigt, wie stark die Strahlung gerade ist, und zählt deine Dosis über den ganzen Besuch zusammen.'],
    ['iod', 'Iodtabletten', ''],
    ['blei', 'Bleischürze', 'Kennst du vom Röntgen. Hier hilft sie kaum: Die Gammastrahlung von Cäsium-137 geht durch die dünne Bleischicht fast ungehindert. Und sie ist schwer.']];
  function bild(k) { const o = { anzug: '<path d="M30 14 H70 L84 40 L74 46 L68 34 V86 H54 L50 58 L46 86 H32 V34 L26 46 L16 40Z" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/><path d="M38 14 Q50 24 62 14" fill="none" stroke="' + INK + '" stroke-width="2"/>',
      maske: '<path d="M22 40 Q50 18 78 40 L72 62 Q50 76 28 62Z" fill="' + MECH + '" stroke="' + INK + '" stroke-width="2.4"/><circle cx="32" cy="64" r="10" fill="#cfd3d9" stroke="' + INK + '" stroke-width="2"/><circle cx="68" cy="64" r="10" fill="#cfd3d9" stroke="' + INK + '" stroke-width="2"/><path d="M22 40 Q10 30 14 20 M78 40 Q90 30 86 20" stroke="' + INK + '" stroke-width="2" fill="none"/>',
      hand: '<path d="M30 86 V46 Q30 40 35 40 V22 Q35 17 40 17 Q45 17 45 22 V38 V16 Q45 11 50 11 Q55 11 55 16 V38 V20 Q55 15 60 15 Q65 15 65 20 V42 Q70 34 76 38 Q80 42 74 52 L64 72 V86Z" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/>',
      schuh: '<path d="M18 72 Q18 40 32 34 L52 36 Q58 50 80 56 Q88 60 86 72 Q60 80 18 72Z" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/><path d="M18 72 Q60 80 86 72" fill="none" stroke="' + INK + '" stroke-width="3"/>',
      dosi: '<rect x="28" y="16" width="44" height="70" rx="8" fill="' + LILA + '" stroke="' + INK + '" stroke-width="2.4"/><rect x="34" y="26" width="32" height="18" rx="3" fill="#e6eedf"/><circle cx="50" cy="66" r="7" fill="#fff" stroke="' + INK + '" stroke-width="2"/>',
      iod: '<rect x="22" y="26" width="56" height="48" rx="6" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/>' + [0, 1, 2, 3].map(i => '<circle cx="' + (36 + (i % 2) * 28) + '" cy="' + (40 + Math.floor(i / 2) * 20) + '" r="7" fill="#f8f4ef" stroke="' + INK + '" stroke-width="1.8"/>').join(''),
      blei: '<path d="M26 14 H74 L80 30 V88 H20 V30Z" fill="#8f949c" stroke="' + INK + '" stroke-width="2.4"/><path d="M38 14 Q50 26 62 14" fill="none" stroke="' + INK + '" stroke-width="2"/>' }[k];
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' + o + '</svg>'; }
  const tor = { id: 'tor', name: 'Kontrollpunkt', pos: [-10, 110], blick: [[12, 16, 86], [-12, 1, 106]], steh: [-12, 114, yaw(-12, 114, -15, 108)],
    oeffne(el) {
      const inhalt = h('div'); tabs(el, ['Ausrüstung', 'Ausgangskontrolle'], i => { inhalt.innerHTML = ''; [ausr, kontrolle][i](inhalt); }); el.appendChild(inhalt);
      const pack = new Set(api.speicher.pack || ['dosi']);
      const iodText = () => api.t <= 30 ? 'Nur kurz vor oder nach dem Unfall sinnvoll, und nur auf Anweisung der Behörden: Die Schilddrüse wird mit normalem Iod gefüllt und nimmt dann kein radioaktives Iod-131 mehr auf. Gegen Cäsium helfen sie nicht.'
        : 'Bringen ' + M.zeitName(api.t) + ' nach dem Unfall nichts mehr. Sie schützen nur die Schilddrüse vor Iod-131, und das ist längst zerfallen. Gegen Cäsium helfen sie nicht.';
      function ausr(el) {
        absatz(el, 'Pack für einen Gang zur Pilzlichtung im Wald. Tipp ein Teil an: Was schützt es, was nicht?');
        const g = h('div', { cls: 'ausr' }); el.appendChild(g); const info = h('p', { cls: 'st-erg' }); el.appendChild(info);
        AUSR.forEach(([k, n, t]) => { const b = h('button', { type: 'button', cls: 'au' + (pack.has(k) ? ' on' : '') }, bild(k) + '<span>' + n + '</span><i>' + (pack.has(k) ? 'eingepackt' : '') + '</i>');
          b.onclick = () => { if (pack.has(k)) pack.delete(k); else pack.add(k); api.speicher.pack = [...pack]; api.sichern(); b.classList.toggle('on', pack.has(k)); b.querySelector('i').textContent = pack.has(k) ? 'eingepackt' : ''; info.innerHTML = '<b>' + n + '.</b> ' + esc(k === 'iod' ? iodText() : t); };
          g.appendChild(b); });
        absatz(el, 'Merke: Gegen Strahlung von außen helfen Abstand, Abschirmung und eine kurze Aufenthaltsdauer. Die Ausrüstung schützt vor etwas anderem: davor, dass radioaktiver Staub an dir hängen bleibt oder in deinen Körper gelangt.'); }
      function kontrolle(el) {
        absatz(el, 'Du kommst von der Pilzlichtung zurück. Bevor du die Zone verlässt, stellst du dich in den Kontrollmonitor. Er misst, ob radioaktiver Staub an dir hängt.');
        const s = svgEl(400, 200, 'Kontrollmonitor mit Messstellen an Händen, Kleidung und Schuhen'); el.appendChild(s);
        const K = { hand: pack.has('hand') ? 'Handschuhe' : 'Hände', kleid: pack.has('anzug') ? 'Schutzanzug' : 'Kleidung', schuh: pack.has('schuh') ? 'Überschuhe' : 'Schuhsohlen' };
        const st = api.speicher.ko || { hand: 1, kleid: 1, schuh: 1 }; api.speicher.ko = st;
        const wert = { hand: 14, kleid: 9, schuh: 48 };
        const knoepfe = h('div', { cls: 'row' }); el.appendChild(knoepfe); const info = h('p', { cls: 'st-erg' }); el.appendChild(info); const fq = h('div'); el.appendChild(fq);
        const AKT = { hand: pack.has('hand') ? ['Handschuhe ausziehen', 'Die Handschuhe kommen in den Abfall. Deine Hände sind sauber.'] : ['Hände waschen', 'Gründlich mit Seife: Der Staub geht ab.'],
          kleid: pack.has('anzug') ? ['Anzug ausziehen', 'Der Anzug bleibt hier. Darunter ist alles sauber.'] : ['Kleidung abgeben', 'Deine Kleidung bleibt hier und wird gereinigt. Ohne Schutzanzug passiert das schnell.'],
          schuh: pack.has('schuh') ? ['Überschuhe ausziehen', 'Die Überschuhe bleiben hier. Die Schuhe darunter sind sauber.'] : ['Schuhe abgeben', 'Die Sohlen sind voller Staub. Ohne Überschuhe musst du die Schuhe hierlassen.'] };
        function male() { const X = S(); let o = '<rect width="400" height="200" rx="14" fill="#f8f4ef"/>';
          o += X.box(150, 14, 100, 170, 12, '#fff') + X.box(150, 14, 100, 20, 8, LILA) + X.txt(200, 28, 'Kontrollmonitor', { a: 'middle', g: 11.5, w: 800, f: '#fff' });
          o += '<rect x="186" y="172" width="28" height="10" rx="3" fill="' + MECH + '"/>';
          [['hand', 60], ['kleid', 110], ['schuh', 165]].forEach(([k, y]) => { const n = st[k] ? wert[k] : 0, alarm = n > 5;
            o += '<path d="M250 ' + y + ' H276" stroke="' + INK + '" stroke-width="2"/>' + X.box(276, y - 15, 116, 30, 8, alarm ? '#fde3da' : '#e6eedf') + X.txt(284, y - 2, K[k], { g: 11.5, w: 800 }) + X.txt(384, y + 11, alarm ? n + ' Imp/s · zu hoch' : 'sauber', { a: 'end', g: 11, w: 800, f: alarm ? ROT : GRUEN });
            o += '<circle cx="200" cy="' + y + '" r="' + (alarm ? 9 : 6) + '" fill="' + (alarm ? ROT : GRUEN) + '" opacity=".85"/>'; });
          s.innerHTML = o;
          knoepfe.innerHTML = ''; for (const k of ['hand', 'kleid', 'schuh']) if (st[k]) { const b = h('button', { type: 'button', cls: 'chip' }, AKT[k][0]); b.onclick = () => { st[k] = 0; api.sichern(); info.textContent = AKT[k][1]; male(); }; knoepfe.appendChild(b); }
          if (!st.hand && !st.kleid && !st.schuh && !fq.childNodes.length) frage(fq, 'Der Monitor zeigt überall „sauber“. Bist du nach dem Besuch selbst radioaktiv?', [
            ['Ja. Ich wurde bestrahlt, also strahle ich jetzt selbst.', false, 'Das denken viele. Aber Strahlung bleibt nicht in dir stecken, so wie Licht nicht in dir bleibt. Strahlen würde nur Staub, der an dir hängt oder den du eingeatmet hast.'],
            ['Nein. Bestrahlt werden macht nicht radioaktiv. Gefährlich ist nur Staub, der an mir hängt oder in mich hineinkommt.', true, 'Genau. Dein Dosimeter zeigt, wie viel Strahlung dich getroffen hat. Aber du sendest jetzt selbst nichts aus.']],
            () => geschafft('sauber', 'Sauber hinaus! Bestrahlt ist nicht verseucht.')); }
        absatz(el, pack.size < 3 ? 'Du bist mit wenig Ausrüstung gegangen. Mal sehen, was der Monitor findet.' : 'Du bist mit Ausrüstung gegangen. Mal sehen, was der Monitor findet.');
        male();
        const neu = h('button', { type: 'button', cls: 'chip' }, 'Noch einmal von vorn'); neu.onclick = () => { api.speicher.ko = { hand: 1, kleid: 1, schuh: 1 }; api.sichern(); el.innerHTML = ''; kontrolle(el); }; el.appendChild(h('div', { cls: 'row' })).appendChild(neu); }
      ausr(inhalt);
    } };

  /* ====================================================================== Spielplatz: Messpunkte und Jahresdosis */
  const spiel = { id: 'spiel', name: 'Spielplatz', pos: [70, 38], blick: [[100, 34, 72], [72, 4, 38]], steh: [66, 46, yaw(66, 46, 76, 40)],
    oeffne(el) {
      absatz(el, 'Hier haben einmal Kinder gespielt. Miss an drei Stellen. Wo ist die Dosisleistung am größten, und warum?');
      const PKT = [['beton', 'Betonplatz', 0.6, 'Regen hat den Staub vom glatten Beton weggespült.'], ['moos', 'Moos am Rand', 3, 'Moos hält Staub wie ein Schwamm fest.'], ['rinne', 'Auslauf der Regenrinne', 14, 'Der Regen hat den Staub vom ganzen Dach in die Rinne gespült. Am Auslauf hat sich alles gesammelt.']];
      const gem = api.speicher.sp || {}; const s = svgEl(400, 170, 'Spielplatz mit drei Messstellen'); el.appendChild(s); const info = h('p', { cls: 'st-erg' }); el.appendChild(info);
      const P = { beton: [150, 120], moos: [300, 140], rinne: [60, 140] };
      function male() { const X = S(); let o = '<rect width="400" height="170" rx="14" fill="#eef3fb"/><rect x="0" y="112" width="400" height="58" fill="#c6dba8"/><rect x="100" y="112" width="160" height="58" fill="#e9e3da"/>';
        o += '<rect x="10" y="20" width="70" height="92" fill="#f8f4ef" stroke="' + INK + '" stroke-width="2.2"/><path d="M4 22 L45 0 L86 22Z" fill="' + ROT + '" stroke="' + INK + '" stroke-width="2.2"/><path d="M78 24 H86 V136 Q86 142 70 142" fill="none" stroke="#8f877c" stroke-width="5"/>';
        o += '<path d="M270 112 Q300 100 340 112 Z" fill="#6fa35a"/><path d="M200 112 V60 M200 60 L240 112" stroke="' + BLAU + '" stroke-width="4" fill="none"/><path d="M196 62 L246 108" stroke="' + ROT + '" stroke-width="8" stroke-linecap="round"/>';
        for (const [k, n] of PKT) { const [x, y] = P[k]; o += '<circle cx="' + x + '" cy="' + y + '" r="13" fill="' + (gem[k] != null ? LILA : '#fff') + '" stroke="' + BLAU + '" stroke-width="3" style="cursor:pointer" data-k="' + k + '"/>';
          if (gem[k] != null) o += X.pille(x, y - 26, M.fmtDosis(M.dosis(spiel.pos[0], spiel.pos[1], api.t, PKT.find(p => p[0] === k)[2])), { a: 'middle', g: 11.5 }); }
        s.innerHTML = o; }
      s.addEventListener('click', e => { const k = e.target.getAttribute?.('data-k'); if (!k) return; gem[k] = 1; api.speicher.sp = gem; api.sichern(); const p = PKT.find(q => q[0] === k); info.innerHTML = '<b>' + p[1] + ':</b> ' + p[3]; api.klick(); male(); });
      absatz(el, 'Wie viel Dosis bekäme jemand, der hier ein ganzes Jahr lang draußen auf der Wiese steht? Dafür zählt nur, was über der natürlichen Strahlung liegt.');
      zeitChips(el, api, [5, 6, 7, 8]);
      const r = h('div', { cls: 'gauges' }); el.appendChild(r); const fq = h('div'); el.appendChild(fq);
      const jahr = t => (M.dosis(spiel.pos[0], spiel.pos[1], t) - M.D0) * 8760 / 1000;
      out.zeitSpiel = () => { male(); const j = jahr(api.t); r.innerHTML = '<div class="gauge"><span>zusätzlich pro Stunde</span><b>' + M.fmt(j * 1000 / 8760, 2) + ' µSv</b></div><div class="gauge"><span>zusätzlich pro Jahr</span><b style="color:' + (j > 1 ? ROT : GRUEN) + '">' + M.fmt(j, 2) + ' mSv</b></div>'; };
      out.zeitSpiel();
      const opts = [5, 6, 7, 8].map(i => M.ZEITEN[i]); const richtig = opts.find(z => jahr(z.t) < 1) || opts[3];
      frage(fq, 'Für die Bevölkerung gilt: höchstens 1 mSv pro Jahr zusätzlich. Ab wann wäre das auf der Wiese eingehalten?', opts.map(z => ['nach ' + z.name, z === richtig,
        z === richtig ? 'Richtig. Erst dann liegt die zusätzliche Dosis unter 1 mSv pro Jahr. Das liegt vor allem an Cäsium-137 mit seiner Halbwertszeit von 30 Jahren. Und die Regenrinne wäre dann immer noch ein Ort, an dem man nicht spielen sollte.'
          : jahr(z.t) >= 1 ? 'Stell die Zeit auf ' + z.name + ' und schau auf die Jahresdosis: Sie liegt noch über 1 mSv.' : 'Da ist es auch schon eingehalten. Aber geht es noch früher?']), () => geschafft('wohnen', 'Über so lange Zeiträume entscheidet die Halbwertszeit. Gut abgewogen!'));
      male();
    }, zeit() { out.zeitSpiel?.(); } };

  /* ====================================================================== Roter Wald */
  const rotwald = { id: 'rotwald', name: 'Roter Wald', pos: [-12, -30], blick: [[10, 30, -6], [-25, 2, -37]], steh: [-10, -28, yaw(-10, -28, -25, -37)],
    oeffne(el) {
      absatz(el, 'Hier zog die Wolke ganz nah am Kraftwerk vorbei. Die Strahlung war so stark, dass die Kiefern nach wenigen Wochen rotbraun wurden und abstarben. Kiefern sind besonders empfindlich. Stell die Zeit um und schau hin.');
      zeitChips(el, api, [1, 3, 5, 6, 8]);
      const g = h('div', { cls: 'gauges' }); el.appendChild(g);
      out.zeitRot = () => { g.innerHTML = '<div class="gauge"><span>Dosisleistung hier</span><b>' + M.fmtDosis(M.dosis(-25, -37, api.t)) + '</b></div><div class="gauge"><span>Zeit seit dem Unfall</span><b>' + M.zeitName(api.t) + '</b></div>'; };
      out.zeitRot();
      absatz(el, 'Nach ein paar Jahren wachsen Birken nach. Seit keine Menschen mehr hier wohnen, leben im Wald wieder Rehe, Wildschweine und sogar Wölfe. Manche Tiere sind trotzdem belastet, und manche Vogel- und Insektenarten sind hier seltener als anderswo.');
      const fq = h('div', { cls: 'bed-eigen' }); fq.innerHTML = '<label for="rw-t">Ist die Sperrzone heute ein Naturparadies? Was meinst du?</label><textarea id="rw-t" rows="3" placeholder="Ich finde …"></textarea>';
      const t = fq.querySelector('textarea'); t.value = api.speicher.rw || ''; t.oninput = () => { api.speicher.rw = t.value; api.sichern(); };
      const b = h('button', { type: 'button', cls: 'btn soft' }, 'Flous Gedanke'); b.onclick = () => { b.replaceWith(h('p', { cls: 'st-erg' }, 'Beides stimmt ein bisschen. Für viele Tiere ist ein Gebiet ohne Menschen ein Gewinn, auch mit Strahlung. Für einzelne Tiere ist die Strahlung trotzdem ein Schaden. Ein Paradies sieht anders aus, eine tote Zone aber auch.')); };
      fq.appendChild(b); el.appendChild(fq);
    }, zeit() { out.zeitRot?.(); } };

  /* ====================================================================== Am Kraftwerkszaun */
  const reaktor = { id: 'reaktor', name: 'Am Kraftwerkszaun', pos: [10, -30], blick: [[50, 40, 10], [10, 8, -66]], steh: [10, -32, 0],
    oeffne(el) {
      absatz(el, 'Im Reaktor wurden Urankerne gespalten. Dabei entsteht viel Energie und viele neue, radioaktive Kerne. Beim Unfall fiel die Kühlung aus. Der Kern wurde so heiß, dass er schmolz. Eine Explosion riss das Dach auf, radioaktiver Staub stieg in die Luft.');
      zeitChips(el, api, [1, 3, 6, 8]);
      const g = h('div', { cls: 'gauges' }); el.appendChild(g); const zst = h('p', { cls: 'st-erg' }); el.appendChild(zst);
      out.zeitRe = () => { g.innerHTML = '<div class="gauge"><span>Dosisleistung am Zaun</span><b>' + M.fmtDosis(M.dosis(10, -36, api.t)) + '</b></div><div class="gauge"><span>Zum Vergleich in Deutschland</span><b>etwa 0,1 µSv/h</b></div>';
        const std = 2100 / M.dosis(10, -36, api.t);  /* Stunden bis zur Jahresdosis aus der Natur (2,1 mSv) */
        zst.textContent = api.t < M.JAHR ? 'Die Ruine liegt offen. Wer hier steht, bekommt ' + (std <= 1 ? 'in einer Stunde mehr Dosis als sonst in einem ganzen Jahr' : std < 1.5 ? 'in einer Stunde fast so viel Dosis wie sonst in einem ganzen Jahr' : 'in wenigen Stunden so viel Dosis wie sonst in einem ganzen Jahr') + ' aus der Natur. Bitte sofort weg!'
          : api.t < 30 * M.JAHR ? 'Über der Ruine steht ein Sarkophag aus Beton. Er schirmt ab und hält Staub zurück. Aber er wird mit den Jahren brüchig.'
          : 'Eine riesige Hülle aus Stahl wurde über den alten Sarkophag geschoben. Darunter kann die Ruine Stück für Stück abgebaut werden.'; };
      out.zeitRe();
      const fq = h('div'); el.appendChild(fq);
      frage(fq, 'Wozu dient die Hülle über der Ruine?', [
        ['Sie schirmt die Strahlung ab und hält radioaktiven Staub drinnen.', true, 'Richtig. Dicke Wände schwächen die Gammastrahlung, und der Staub kann nicht mehr herauswehen.'],
        ['Beton saugt die Radioaktivität auf und baut sie ab.', false, 'Nichts baut Radioaktivität ab. Die Kerne zerfallen von selbst, so schnell, wie es ihre Halbwertszeit vorgibt.'],
        ['Damit man die Ruine nicht mehr sieht.', false, 'Sehen ist nicht das Problem. Es geht um Strahlung und Staub.']]);
    }, zeit() { out.zeitRe?.(); } };

  const liste = [tor, labor, schaufel, spiel, wetter, reaktor, rotwald, pilz];
  for (const s of liste) { const o = s.oeffne; s.oeffne = el => { tick = null; out.zeitPilz = out.zeitSpiel = out.zeitRot = out.zeitRe = null; o.call(s, el); }; s.schliesse = () => { tick = null; }; }
  const out = { liste,
    auftraege: [
      { id: 'wolke', station: 'wetter', titel: 'Woher kam der Staub?', text: 'Spiel an der Wetterstation den Unfall nach, bis deine Karte zur Messkarte passt.', kb: 'Erkenntnisgewinnung · Modell mit Messung vergleichen' },
      { id: 'art', station: 'pilz', titel: 'Was sendet der Pilz?', text: 'Finde mit Papier, Alu und Blei heraus, welche Strahlung die Pilzprobe aussendet.', kb: 'Erkenntnisgewinnung · messen und deuten' },
      { id: 'stoff', station: 'labor', titel: 'Welcher Stoff ist das?', text: 'Untersuche die Pilze im Massenspektrometer, kurz nach dem Unfall und heute.', kb: 'Fachwissen · Isotope und Halbwertszeit anwenden' },
      { id: 'abstand', station: 'schaufel', titel: 'Abstand halten', text: 'Miss an der Baggerschaufel in 2 m und 4 m Abstand und vergleiche.', kb: 'Erkenntnisgewinnung · messen und auswerten' },
      { id: 'sauber', station: 'tor', titel: 'Sauber hinaus', text: 'Pack Schutzausrüstung und komm sauber durch die Ausgangskontrolle.', kb: 'Bewertung · Schutzmaßnahmen begründen' },
      { id: 'wohnen', station: 'spiel', titel: 'Wieder hier wohnen?', text: 'Finde heraus, ab wann man am Spielplatz unter 1 mSv pro Jahr bleibt.', kb: 'Bewertung · mit Grenzwerten abwägen' }],
    schritt: dt => tick?.(dt),
    zeit: () => { for (const k of ['zeitPilz', 'zeitSpiel', 'zeitRot', 'zeitRe']) out[k]?.(); },
    onAuftrag: null };
  return out;
}
