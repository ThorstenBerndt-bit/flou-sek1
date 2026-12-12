/* Der Planetenhafen: Seitenblätter der sechs Orte, Portal, „Woher die Zahlen kommen“ und die Aufträge (Teil 1 und 2).
   Jedes Blatt baut sein HTML und gibt eine Funktion (dt) zurück, die Anzeigen und Diagramme auffrischt (höchstens zehnmal je Sekunde).
   Zahlen in Texten kommen aus modell.js, nie fest getippt. Erledigt wird ein Auftrag nur durch Handeln in der Szene (Modellzustand)
   und eine kurze Erklärfrage. Teil 3 steht in blaetter3.js. */
import { ZAHLEN, STAND, ARTEN, W } from './zahlen.js';
import * as M from './modell.js';
import { teil3 } from './blaetter3.js';

const KC1 = ['bew-F1', 'bew-F2', 'bew-E2', 'bew-K1'];
export const AUFTR = [
  { id: 'band', nr: 1, teil: 1, ort: 'foerderband', titel: 'Welches Tempo hat die Kiste?', text: 'Miss am Förderband bei zwei Bandstufen die Zeit für 10 m. Rechne die Geschwindigkeit aus und vergleiche die Linien im t-s-Diagramm.', kompetenz: 'Ich kann aus Weg und Zeit eine Geschwindigkeit bestimmen und im t-s-Diagramm ablesen.', kc: KC1 },
  { id: 'bahn', nr: 2, teil: 1, ort: 'shuttle', titel: 'Wer überholt wen?', text: 'Setz eine Fahne, wo Shuttle B den Shuttle A überholt. Starte beide und lies im Diagramm ab, wo es wirklich passiert und wie stark B beschleunigt.', kompetenz: 'Ich kann gleichförmige und beschleunigte Bewegung an t-s- und t-v-Diagramm unterscheiden.', kc: ['bew-F1', 'bew-F2', 'bew-E2', 'bew-E3'] },
  { id: 'rampe', nr: 3, teil: 1, ort: 'rampe', titel: 'Gleich fest angeschoben', text: 'Schieb die leere und die volle Kiste auf dem Luftkissen an, in zwei verschiedenen Häfen. Erkläre, was gleich bleibt.', kompetenz: 'Ich kann mit der Trägheit erklären, warum eine Bewegung von selbst so bleibt, und dass Masse überall gleich ist.', kc: ['bew-F3', 'bew-F4', 'bew-K3'] },
  { id: 'kran', nr: 4, teil: 2, ort: 'kran', titel: 'Die Feder als Kraftmesser', text: 'Häng Massestücke an die Kranfeder und trag mindestens vier Messpunkte ein. Leg eine Gerade, lies die Federhärte ab und miss damit eine unbekannte Fracht. Finde auch die Grenze der Feder.', kompetenz: 'Ich kann das Hookesche Gesetz an Messwerten prüfen und seine Grenze erkennen.', kc: ['kraft-F3', 'kraft-F4', 'kraft-E2', 'kraft-E3', 'kraft-E4', 'kraft-K2'] },
  { id: 'waage', nr: 5, teil: 2, ort: 'waage', titel: 'Masse oder Gewichtskraft?', text: 'Wieg dieselbe Kiste auf der Balkenwaage und am Federkraftmesser, in allen drei Häfen. Berechne daraus jeweils den Ortsfaktor.', kompetenz: 'Ich kann Masse und Gewichtskraft unterscheiden und F_G = m · g mit dem Ortsfaktor berechnen.', kc: ['kraft-F5', 'kraft-E5', 'kraft-K3'] },
  { id: 'schlepper', nr: 6, teil: 2, ort: 'schlepper', titel: 'Tauziehen der Schlepper', text: 'Bring den Container ins Gleichgewicht und bestimm eine Ersatzkraft. Dann ziehen die Schlepper direkt gegeneinander: Wer zieht stärker am Seil?', kompetenz: 'Ich kann Kräfte als Pfeile zusammensetzen und Gleichgewicht von Wechselwirkung unterscheiden.', kc: ['kraft-F6', 'kraft-F7', 'kraft-F8', 'kraft-E6', 'kraft-K4'] },
  { id: 'l1', nr: 7, teil: 3, ort: 'l1', titel: 'Das Frachtschiff legt in 60 s ab', text: 'Wähle Bandstufe und Shuttle-Tempo, rechne die Gesamtzeit vorher aus, dann geht es los.', kompetenz: 'Ich kann mit Geschwindigkeit und Diagramm eine Ankunftszeit vorhersagen.', kc: ['bew-E3', 'bew-K1'] },
  { id: 'l2', nr: 8, teil: 3, ort: 'l2', titel: 'Kran hebt eine 3-t-Kiste', text: 'Berechne die Gewichtskraft der Kiste in allen drei Häfen und entscheide, wo der Kran sie heben kann.', kompetenz: 'Ich kann die Gewichtskraft auf verschiedenen Himmelskörpern berechnen und damit entscheiden.', kc: ['kraft-E5', 'kraft-F5'] },
  { id: 'l3', nr: 9, teil: 3, ort: 'l3', titel: 'Zubringer bremst mit Ladung', text: 'Schätze den Sicherheitsabstand in jedem Hafen, prüf ihn mit der Rechnung und bewerte ein Tempolimit für den Mondhafen.', kompetenz: 'Ich kann mit Trägheit und Kraft begründen, warum Ladungssicherung und Abstand schützen.', kc: ['kraft-B1'] }];

/* Schwellen der Aufträge (auch im Node-Test geprüft) */
export const PRUEF = {
  bandV: (ein, vGemessen) => M.nahe(ein, vGemessen, { rel: 0.1 }),
  shuttleA: ein => M.nahe(ein, M.AB, { abs: 0.1 }),
  shuttleS: ein => M.nahe(ein, M.ueberholen().s, { abs: 2 }),
  kranD: ein => M.nahe(ein, M.D / 100, { abs: 1 }),
  kranF: (ein, F) => M.nahe(ein, F, { rel: 0.1 }),
  waageG: (ein, h) => M.nahe(ein, M.g(h), { abs: 0.1 }),
  ersatz: (ein, F1, F2) => M.nahe(ein, Math.hypot(F1, F2), { rel: 0.1 }),
  lief1: (b, s) => M.lieferung1(b, s).rechtzeitig && !M.BAND.some(b2 => b2 < b && M.SHUTTLE.some(s2 => M.lieferung1(b2, s2).rechtzeitig)),
  lief1T: (ein, b, s) => M.nahe(ein, M.lieferung1(b, s).T, { abs: 1 }),
  lief2F: (ein, h) => M.nahe(ein, M.kranLast(M.KISTE3T, h) / 1000, { rel: 0.05 }),
  kranMax: ein => M.nahe(ein, M.kranMaxMasse('erde'), { rel: 0.05 }) };

/* Vermutungen vor der ersten Bedienung je Ort: drei etwa gleich lange Antworten, Rückblick danach */
const rueck = (V, i, jetzt, r) => ['Rückblick: Du hast vermutet: „' + (V.o ? V.o[i] : '') + '“ Jetzt hast du gesehen: ' + jetzt + (i === r ? ' Das passt zu deiner Vermutung.' : ' Viele vermuten zuerst wie du. Jetzt hast du es selbst geprüft.'), i === r];
export const VERM = {
  foerderband: { frage: 'Bevor es losgeht: Du misst gleich zwei Bandstufen. Wie unterscheiden sich ihre Linien im t-s-Diagramm?', o: ['Die schnellere ist steiler.', 'Die schnellere ist flacher.', 'Beide sind gleich steil, die schnellere ist kürzer.'], r: 0,
    rueck: i => rueck(VERM.foerderband, i, 'Die schnellere Stufe gibt die steilere Linie. Steil heißt hier nicht bergauf: Das Band läuft ganz eben.', 0) },
  shuttle: { fahne: true, frage: 'Shuttle A rollt gleichmäßig mit 2 m/s. Shuttle B startet daneben aus dem Stand und wird immer schneller. Wo überholt B den Shuttle A? Setz die blaue Fahne.', danach: 'Deine Fahne steht. Schau, wo B vorbeizieht.',
    rueck: v => { const u = M.ueberholen(); if (v < 0) return ['Rückblick: Du hattest vermutet, dass B auf der Bahn nicht überholt. Jetzt hast du gesehen: B überholt bei ' + M.mit(u.s, 0, 'm') + '. Wer immer schneller wird, holt jeden ein, der gleich schnell bleibt.', false];
      const gr = M.nahe(v, u.s, { abs: 4 }); return ['Rückblick: Deine Fahne stand bei ' + M.mit(v, 0, 'm') + '. B überholt bei ' + M.mit(u.s, 0, 'm') + '. ' + (gr ? 'Größenordnung getroffen.' : 'Richtung getroffen: B überholt wirklich auf der Bahn. ' + (v > u.s ? 'Es passiert früher als gedacht.' : 'Es passiert später als gedacht.')), gr]; } },
  rampe: { frage: 'Die Rampe hat ein Luftkissen, das nicht bremst. Du schiebst die Kiste kurz an und lässt los. Was passiert dann?', o: ['Sie wird langsamer und bleibt bald stehen.', 'Sie gleitet gleich schnell bis zum Ende.', 'Sie wird erst schneller und dann langsamer.'], r: 1,
    rueck: i => rueck(VERM.rampe, i, 'Ohne Reibung bleibt die Kiste gleich schnell. Sie braucht keinen Antrieb, um in Bewegung zu bleiben. Das nennt man Trägheit.', 1) },
  kran: { frage: 'Du hängst doppelt so viele Massestücke an die Feder. Wie ändert sich ihre Verlängerung?', o: ['Sie wird doppelt so groß.', 'Sie wird mehr als doppelt so groß.', 'Sie wächst, aber nicht ganz doppelt.'], r: 0,
    rueck: i => rueck(VERM.kran, i, 'Doppelte Kraft gibt doppelte Verlängerung, solange die Feder nicht überdehnt ist.', 0) },
  waage: { frage: 'Die Kiste hat auf der Erde eine Masse von 50 kg. Was zeigt die Balkenwaage auf dem Mond?', o: ['Etwa 8 kg, ein Sechstel davon.', 'Genau 50 kg, wie auf der Erde.', 'Fast nichts, die Kiste schwebt.'], r: 1,
    rueck: i => rueck(VERM.waage, i, 'Die Balkenwaage zeigt überall 50 kg. Sie vergleicht Massen, und beide Seiten werden gleich stark nach unten gezogen.', 1) },
  schlepper: { frage: 'Der Container steht still. Zwei Schlepper ziehen gleich stark in entgegengesetzte Richtungen am Container. Was macht der Container?', o: ['Er bleibt in Ruhe stehen.', 'Er bewegt sich langsam in eine Richtung.', 'Er ruckelt hin und her.'], r: 0,
    rueck: i => rueck(VERM.schlepper, i, 'Gleich große, entgegengesetzte Kräfte heben sich auf. Ist die Ersatzkraft null, ändert sich die Bewegung nicht: Ein ruhender Container bleibt in Ruhe, ein gleitender gleitet gleich schnell weiter.', 0) } };

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const f = M.fmt, mit = M.mit;

/* ---------- Diagramm als SVG. o: { W, H, xmax, ymax, xs, ys, xl, yl, reihen: [{ pts, farbe, linie, punkte, strich }], extra(X, Y) } */
export function plot(o) { const Wd = o.W || 400, Hd = o.H || 230, L = 48, R = 14, T = 22, Bt = 34;
  const X = x => L + x / o.xmax * (Wd - L - R), Y = y => Hd - Bt - y / o.ymax * (Hd - Bt - T);
  let s = '<svg class="dg" viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="' + esc(o.aria || 'Diagramm') + '">';
  for (let x = 0; x <= o.xmax + 1e-9; x += o.xs) s += '<line x1="' + X(x) + '" y1="' + Y(0) + '" x2="' + X(x) + '" y2="' + Y(o.ymax) + '" stroke="#ebe4dc"/><text x="' + X(x) + '" y="' + (Y(0) + 16) + '" text-anchor="middle" class="gt">' + f(x, o.xd || 0) + '</text>';
  for (let y = 0; y <= o.ymax + 1e-9; y += o.ys) s += '<line x1="' + X(0) + '" y1="' + Y(y) + '" x2="' + X(o.xmax) + '" y2="' + Y(y) + '" stroke="#ebe4dc"/><text x="' + (X(0) - 6) + '" y="' + (Y(y) + 4) + '" text-anchor="end" class="gt">' + f(y, o.yd || 0) + '</text>';
  s += '<line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(o.xmax) + '" y2="' + Y(0) + '" stroke="#3f3c38" stroke-width="2"/><line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(0) + '" y2="' + Y(o.ymax) + '" stroke="#3f3c38" stroke-width="2"/>';
  s += '<text x="' + (Wd - R) + '" y="' + (Hd - 4) + '" text-anchor="end" class="ax">' + esc(o.xl) + '</text><text x="' + 6 + '" y="' + 14 + '" class="ax">' + esc(o.yl) + '</text>';
  const namen = [];   /* Namensschilder am Linienende: liegen zwei dicht beieinander (Schnittpunkt), rückt das zweite tiefer */
  for (const r of o.reihen || []) { const P = r.pts.filter(p => p[0] <= o.xmax + 1e-9 && p[1] <= o.ymax * 1.05);
    if (r.linie && P.length > 1) s += '<polyline fill="none" stroke="' + r.farbe + '" stroke-width="' + (r.breite || 3) + '" stroke-linejoin="round"' + (r.strich ? ' stroke-dasharray="7 5"' : '') + ' points="' + P.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + '"/>';
    if (r.punkte) for (const p of P) s += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="4.5" fill="' + r.farbe + '" stroke="#fff" stroke-width="1.5"/>';
    if (r.name && P.length) { const p = P[P.length - 1], nx = Math.min(X(p[0]) + 6, Wd - R - 4); let ny = Y(p[1]) - 6; while (namen.some(([x, y]) => Math.abs(x - nx) < 46 && Math.abs(y - ny) < 14)) ny += 14; namen.push([nx, ny]);
      s += '<text x="' + nx + '" y="' + ny + '" class="ax" fill="' + r.farbe + '" text-anchor="' + (X(p[0]) > Wd - 90 ? 'end' : 'start') + '">' + esc(r.name) + '</text>'; } }
  if (o.extra) s += o.extra(X, Y);
  return s + '</svg>'; }

export function macheBlaetter(A) {
  const { Z, SP, sichern, flou, erledigt, setz } = A;
  const AKT = A.AKT, bedien = A.bedien;
  SP.a = SP.a || {}; const S = k => (SP.a[k] = SP.a[k] || {});
  /* ---------- Bausteine */
  /* Antworten in fester, aber gemischter Reihenfolge: die richtige steht nicht immer oben */
  const hash = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
  function frage(el, q, ok) { const d = document.createElement('div'); d.className = 'fq'; const k0 = hash(q.q) % q.o.length, ord = q.o.map((_, i) => (i + k0) % q.o.length);
    d.innerHTML = '<p class="fq-t">' + q.q + '</p>' + ord.map(i => '<button type="button" class="fq-o" data-i="' + i + '">' + q.o[i] + '</button>').join('') + '<p class="fq-fb" hidden aria-live="polite"></p>';
    d.addEventListener('click', e => { const b = e.target.closest('.fq-o'); if (!b) return; const i = +b.dataset.i, r = i === q.r; d.querySelectorAll('.fq-o').forEach(x => x.classList.remove('r', 'f')); b.classList.add(r ? 'r' : 'f');
      const fb = d.querySelector('.fq-fb'); fb.hidden = false; fb.className = 'fq-fb ' + (r ? 'r' : 'f'); fb.textContent = q.fb[i]; if (r) ok?.(); }); el.appendChild(d); return d; }
  /* Zahleingabe mit Prüfen; gemerkt in sp[key] */
  function zahl(el, o) { const d = document.createElement('div'); d.className = 'zf'; const id = 'z-' + o.key + Math.random().toString(36).slice(2, 6);
    d.innerHTML = '<label for="' + id + '">' + o.label + '</label><input id="' + id + '" inputmode="decimal" autocomplete="off" aria-describedby="' + id + '-fb"><span>' + o.einheit + '</span><button type="button" class="btn soft">Prüfen</button><p class="zf-fb" id="' + id + '-fb" aria-live="polite" hidden></p>';
    const inp = d.querySelector('input'), fb = d.querySelector('.zf-fb'); const sp = o.sp;
    const zeig = (ok, t) => { fb.hidden = false; fb.className = 'zf-fb ' + (ok ? 'r' : 'f'); fb.textContent = t; d.classList.toggle('ok', ok); };
    if (sp && sp[o.key] != null) { inp.value = f(sp[o.key], o.d ?? 1); if (sp[o.key + '_ok']) zeig(true, o.ok(sp[o.key])); }
    const pruefe = () => { const v = M.lies(inp.value); if (!Number.isFinite(v)) { zeig(false, 'Gib eine Zahl ein, zum Beispiel 0,5.'); return; } const ok = o.pruef(v);
      if (sp) { sp[o.key] = v; sp[o.key + '_ok'] = ok ? 1 : 0; sichern(); } zeig(ok, ok ? o.ok(v) : o.no(v)); if (ok) o.dann?.(); };
    d.querySelector('button').onclick = pruefe; inp.onkeydown = e => { if (e.key === 'Enter') pruefe(); }; el.appendChild(d); return d; }
  /* Teilziele mit Haken */
  const ziele = (el, liste) => { el.innerHTML = '<ul class="ziele">' + liste.map(([t, ok]) => '<li' + (ok ? ' class="ok"' : '') + '><span class="hk" aria-hidden="true"></span><span>' + t + (ok ? ' <i class="erl">erledigt</i>' : '') + '</span></li>').join('') + '</ul>'; };
  const toggle = (el, liste, aktiv, fn, aria) => { const t = document.createElement('div'); t.className = 'toggle'; if (aria) t.setAttribute('aria-label', aria); t.setAttribute('role', 'group');
    t.innerHTML = liste.map(([k, n]) => '<button type="button" data-k="' + k + '" aria-pressed="false">' + n + '</button>').join(''); el.appendChild(t);
    const sync = k => t.querySelectorAll('button').forEach(b => { const on = b.dataset.k === String(k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    t.onclick = e => { const b = e.target.closest('button'); if (b) fn(b.dataset.k); }; sync(aktiv); t.sync = sync; return t; };
  const regler = (el, o) => { const d = document.createElement('div'); d.className = 'sl'; d.innerHTML = '<div class="slt"><label for="' + o.id + '">' + o.label + '</label><b id="' + o.id + '-w"></b></div><input type="range" id="' + o.id + '" min="' + o.min + '" max="' + o.max + '" step="' + o.step + '" value="' + o.wert + '" data-art="' + (o.rast ? 'rast' : 'gewicht') + '" aria-label="' + o.label + '">';
    el.appendChild(d); const r = d.querySelector('input'); const w = () => setz(o.id + '-w', o.text(+r.value)); r.oninput = () => { o.fn(+r.value); w(); }; w(); window.SIM?.reglerIn(d); d.setze = v => { r.value = v; w(); window.SIM?.reglerIn(d); }; return d; };
  const knopf = (el, t, fn, cls = 'btn') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; b.onclick = fn; el.appendChild(b); return b; };
  const div = (el, cls, html = '') => { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; el.appendChild(d); return d; };
  const takt = () => { let t = 0; return dt => { t += dt; if (t < 0.1) return false; t = 0; return true; }; };
  /* Hafen-Umschalter in den Blättern: alle gebauten Umschalter zeigen immer den Hafen, in dem man gerade ist (auch nach dem Wechsel über die Pille „Portal“) */
  const WAHLEN = new Set();
  A.hafenSync = () => WAHLEN.forEach(t => { if (t.isConnected) t.sync(Z.hafen); else WAHLEN.delete(t); });
  const hafenWahl = (el, txt) => { div(el, 'mini', txt); const t = toggle(el, M.HAEFEN.map(h => [h, M.NAME[h]]), Z.hafen, h => A.wechsle(h, () => t.sync(Z.hafen)), 'Hafen wählen'); WAHLEN.add(t); return t; };

  /* ================= 1 Förderband ================= */
  const FARBE_STUFE = ['#9a948c', '#4a97f2', '#e9602b'];
  const foerderband = { titel: 'Förderband', baue(el) { const a = S('band'); a.mess = a.mess || {};
    el.innerHTML = '<p class="st-p">Aus der Halle kommen Kisten auf dem Förderband. Wie schnell fahren sie? Auf 10 m stehen Lichtschranken. Du misst die Zeit mit der Stoppuhr.</p>';
    const ctl = div(el, ''); div(ctl, 'wl', 'Bandstufe (Hebel am Band)');
    const st = toggle(ctl, M.BAND.map((v, i) => [i, 'Stufe ' + (i + 1) + ' · ' + mit(v, 2, 'm/s')]), Z.band.stufe, k => bedien('foerderband', () => { AKT.bandStufe(+k); st.sync(Z.band.stufe); }), 'Bandstufe'); st.classList.add('stufen');
    div(ctl, 'wl', 'Stoppuhr'); const uh = toggle(ctl, [['auto', 'Lichtschranke startet und stoppt'], ['hand', 'Ich drücke selbst']], Z.band.auto ? 'auto' : 'hand', k => { Z.band.auto = k === 'auto'; uh.sync(k); });
    const row = div(ctl, 'row'); knopf(row, 'Kiste aufs Band', () => bedien('foerderband', () => AKT.bandKiste())); const ub = knopf(row, 'Uhr: Start / Stopp', () => bedien('foerderband', () => AKT.uhr()), 'btn soft');
    const anz = div(el, 'lcd-w', '<div class="lcdg"><span>Stoppuhr</span><b id="fb-uhr">0,0 s</b></div><div class="lcdg"><span>Kiste bei</span><b id="fb-x">–</b></div>');
    const dg = div(el, 'dgw'); const tab = div(el, ''); const auf = div(el, '');
    let key = ''; const tk = takt();
    const zeichne = () => { const L = Z.band.lauf; const R = [];
      for (const k in Z.band.letzte) if (!L || +k !== L.stufe || L.fertig) R.push({ pts: [[0, 0], ...Z.band.letzte[k]], farbe: FARBE_STUFE[k], linie: true, punkte: true, name: 'Stufe ' + (+k + 1) });
      if (L && !L.fertig && L.t0 != null) R.push({ pts: [[0, 0], ...L.punkte], farbe: FARBE_STUFE[L.stufe], linie: true, punkte: true, name: 'Stufe ' + (L.stufe + 1) });
      dg.innerHTML = plot({ xmax: 40, ymax: 10, xs: 5, ys: 2, xl: 't in s', yl: 's in m', reihen: R, aria: 't-s-Diagramm der Kiste auf dem Förderband' }); };
    const tabelle = () => { const k = Object.keys(a.mess); tab.innerHTML = k.length ? '<table class="tab2"><tr><th>Stufe</th><th>Weg</th><th>gemessene Zeit</th></tr>' + k.map(s => '<tr><td>Stufe ' + (+s + 1) + '</td><td>10 m</td><td>' + mit(a.mess[s], 1, 's') + '</td></tr>').join('') + '</table>' : '<p class="mini">Noch keine Messung. Leg eine Kiste aufs Band.</p>'; };
    const auftrag = () => { auf.innerHTML = '<h3 class="schritt">Auftrag 1 · Welches Tempo hat die Kiste?</h3>'; const z = div(auf, ''); const k = Object.keys(a.mess); a.vok = a.vok || {};
      const nv = Object.keys(a.vok).filter(s => a.vok[s]).length; ziele(z, [['Bei zwei Bandstufen die Zeit für 10 m messen (' + Math.min(2, k.length) + ' von 2)', k.length >= 2], ['Geschwindigkeit ausrechnen (' + Math.min(2, nv) + ' von 2)', nv >= 2], ['Im Diagramm vergleichen', !!SP.erl.band]]);
      for (const s of k) { const t = a.mess[s], vg = M.vAusMessung(10, t); div(auf, 'rech', 'Stufe ' + (+s + 1) + ': 10 m in ' + mit(t, 1, 's') + '. Geschwindigkeit v = Weg : Zeit');
        zahl(auf, { key: 'v' + s, sp: a, label: 'v bei Stufe ' + (+s + 1) + ' =', einheit: 'm/s', d: 2, pruef: x => PRUEF.bandV(x, vg),
          ok: x => 'Stimmt: 10 m : ' + mit(t, 1, 's') + ' ≈ ' + mit(vg, 2, 'm/s') + '.', no: x => 'Noch nicht. Teile den Weg (10 m) durch deine gemessene Zeit (' + mit(t, 1, 's') + ').', dann: () => { a.vok[s] = 1; sichern(); auftrag(); } }); }
      if (k.length >= 2 && nv >= 2 && !SP.erl.band) frage(auf, { q: 'Woran siehst du im t-s-Diagramm, welche Stufe schneller ist?', o: ['Ihre Linie ist steiler.', 'Ihre Linie ist länger.', 'Ihre Linie liegt höher, weil es bergauf geht.'], r: 0,
        fb: ['Genau. In derselben Zeit legt die Kiste mehr Weg zurück. Die Steigung der Linie ist die Geschwindigkeit.', 'Die Länge hängt davon ab, wie lange du hinschaust. Vergleiche, wie viel Weg in derselben Zeit dazukommt.', 'Das Band läuft ganz eben. Steil heißt im t-s-Diagramm: viel Weg in kurzer Zeit.'] }, () => erledigt('band'));
      if (SP.erl.band) div(auf, 'merk', 'Erledigt. Die Steigung im t-s-Diagramm ist die Geschwindigkeit: steiler heißt schneller.'); };
    A.bandFertig = L => { if (L.uhr.start != null && L.uhr.stop != null && L.uhr.stop > L.uhr.start) { a.mess[L.stufe] = M.uhrAnzeige(L.uhr.stop - L.uhr.start); sichern();
        flou.say('Gemessen: 10 m in ' + mit(a.mess[L.stufe], 1, 's') + '. Rechne unten die Geschwindigkeit aus.', 'nod'); if (Object.keys(a.mess).length >= 2) A.rueckblick('foerderband'); }
      else flou.say('Die Uhr hat nicht beide Male geklickt. Leg die Kiste noch einmal aufs Band und drück bei 0 m und bei 10 m.', 'sense');
      if (A.offen === 'foerderband') { tabelle(); auftrag(); } };
    tabelle(); auftrag(); zeichne();
    this.neu = () => { st.sync(Z.band.stufe); };
    return dt => { if (!tk(dt)) return; const L = Z.band.lauf; const u = L?.uhr; const tu = u?.start == null ? 0 : (u.stop ?? L.t) - u.start; setz('fb-uhr', mit(M.uhrAnzeige(tu), 1, 's')); setz('fb-x', L ? mit(cl(L.x, -2, 14), 1, 'm') : '–');
      ub.disabled = !L || L.auto || L.fertig; const k = JSON.stringify([L?.punkte?.length, L?.fertig, Object.keys(Z.band.letzte)]); if (k !== key) { key = k; zeichne(); } }; } };

  /* ================= 2 Shuttle-Bahn ================= */
  const shuttle = { titel: 'Shuttle-Bahn', baue(el) { const a = S('bahn');
    el.innerHTML = '<p class="st-p">Zwei Frachtshuttles auf zwei Gleisen. Shuttle A rollt schon und bleibt bei ' + mit(M.VA, 0, 'm/s') + '. Shuttle B startet bei der Marke 0 aus dem Stand und wird immer schneller.</p>';
    const fa = div(el, 'vm'); const row = div(el, 'row'); knopf(row, 'Los: beide Shuttles starten', () => bedien('shuttle', () => AKT.bahnLos()));
    div(el, 'lcd-w', '<div class="lcdg"><span>Zeit</span><b id="sh-t">0,0 s</b></div><div class="lcdg"><span>v von B</span><b id="sh-v">0,0 m/s</b></div>');
    const d1 = div(el, 'dgw'), d2 = div(el, 'dgw'), auf = div(el, ''); let key = ''; const tk = takt();
    const fahne = () => { const v = SP.v.shuttle; fa.innerHTML = v == null ? '<b>Deine Vermutung</b>Beim ersten Start fragt Flou, wo B überholt.' : v < 0 ? '<b>Deine Vermutung</b>B überholt auf der Bahn gar nicht.' : '<b>Deine Vermutung</b>Die blaue Fahne steht bei ' + mit(v, 0, 'm') + '.'; };
    const zeichne = () => { const L = Z.bahn.lauf; const pA = L ? L.A : [], pB = L ? L.B : []; const u = M.ueberholen(); const zeigU = a.s_ok;
      d1.innerHTML = plot({ xmax: 20, ymax: 40, xs: 2, ys: 10, xl: 't in s', yl: 's in m', aria: 't-s-Diagramm der beiden Shuttles', reihen: [{ pts: pA.map(p => [p[0], p[1]]), farbe: '#3f3c38', linie: true, name: 'A' }, { pts: pB.map(p => [p[0], p[1]]), farbe: '#e9602b', linie: true, name: 'B' }],
        extra: (X, Y) => (pB.length > 30 ? '<text x="' + (X(9) - 4) + '" y="' + (Y(28) + 0) + '" class="gt" text-anchor="end">B: wird immer steiler</text>' : '') + (zeigU ? '<circle cx="' + X(u.t) + '" cy="' + Y(u.s) + '" r="7" fill="none" stroke="#4a97f2" stroke-width="3"/>' : '') });
      d2.innerHTML = plot({ xmax: 20, ymax: 8, xs: 2, ys: 2, xl: 't in s', yl: 'v in m/s', aria: 't-v-Diagramm der beiden Shuttles', reihen: [{ pts: pA.map(p => [p[0], p[2]]), farbe: '#3f3c38', linie: true, name: 'A' }, { pts: pB.map(p => [p[0], p[2]]), farbe: '#e9602b', linie: true, name: 'B' }] }); };
    const auftrag = () => { auf.innerHTML = '<h3 class="schritt">Auftrag 2 · Wer überholt wen?</h3>'; const z = div(auf, '');
      ziele(z, [['Fahne setzen (Vermutung)', SP.v.shuttle != null], ['Beide Shuttles fahren lassen', !!a.gefahren], ['Überholstelle im t-s-Diagramm ablesen', !!a.s_ok], ['Beschleunigung im t-v-Diagramm ablesen', !!a.a_ok], ['Erklären', !!SP.erl.bahn]]);
      if (!a.gefahren) return;
      zahl(auf, { key: 's', sp: a, label: 'B überholt bei s =', einheit: 'm', d: 0, pruef: PRUEF.shuttleS, ok: () => 'Ja: Im t-s-Diagramm schneiden sich die Linien bei ' + mit(M.ueberholen().t, 0, 's') + ' und ' + mit(M.ueberholen().s, 0, 'm') + '. Dort sind beide am selben Ort.', no: () => 'Such im t-s-Diagramm die Stelle, an der sich die Linie von A und die Kurve von B schneiden. Lies dort den Weg ab.', dann: () => { auftrag(); zeichne(); } });
      zahl(auf, { key: 'a', sp: a, label: 'Beschleunigung von B: a =', einheit: 'm/s²', d: 1, pruef: PRUEF.shuttleA, ok: () => 'Genau. Im t-v-Diagramm steigt die Linie von B in jeder Sekunde um ' + mit(M.AB, 1, 'm/s') + '. Das ist die Beschleunigung.', no: () => 'Lies im t-v-Diagramm ab, um wie viel die Geschwindigkeit von B in einer Sekunde wächst. Tipp: Schau bei 4 s und bei 8 s.', dann: auftrag });
      if (a.s_ok && a.a_ok && !SP.erl.bahn) frage(auf, { q: 'Woran erkennst du im t-v-Diagramm, dass A gleichförmig fährt?', o: ['Die Linie von A ist waagerecht.', 'Die Linie von A steigt gleichmäßig.', 'Die Linie von A ist eine Kurve.'], r: 0,
        fb: ['Genau. Die Geschwindigkeit von A ändert sich nicht. Im t-s-Diagramm ist A deshalb eine Gerade.', 'Eine steigende Linie im t-v-Diagramm heißt: Die Geschwindigkeit wächst. Das ist B.', 'Eine Kurve hat B im t-s-Diagramm. Im t-v-Diagramm schau, ob sich der Wert von A ändert.'] }, () => erledigt('bahn'));
      if (SP.erl.bahn) div(auf, 'merk', 'Erledigt. Gleichförmig: t-s-Gerade, t-v waagerecht. Beschleunigt: t-s-Kurve, die immer steiler wird, t-v steigende Gerade.'); };
    A.bahnFertig = () => { if (!a.gefahren) { a.gefahren = 1; sichern(); } A.rueckblick('shuttle'); if (A.offen === 'shuttle') { auftrag(); zeichne(); } };
    fahne(); zeichne(); auftrag(); this.neu = fahne;
    return dt => { if (!tk(dt)) return; const L = Z.bahn.lauf; const t = L ? Math.max(0, L.t) : 0; setz('sh-t', mit(Math.min(t, M.ankunftA()), 1, 's')); setz('sh-v', mit(L && L.t >= 0 && M.sB(t) < 40 ? M.vB(t) : 0, 1, 'm/s'));
      const k = (L ? L.A.length : -1) + '|' + SP.v.shuttle; if (k !== key) { key = k; zeichne(); fahne(); } }; } };

  /* ================= 3 Andockrampe ================= */
  const rampe = { titel: 'Andockrampe', baue(el) { const a = S('rampe'); a.luft = a.luft || {};
    el.innerHTML = '<p class="st-p">Der Schubhebel stößt die Kiste immer gleich fest an. Dann ist sie auf sich allein gestellt. Jede Sekunde setzt die Rampe einen blauen Punkt in die Spur.</p>';
    div(el, 'wl', 'Untergrund'); const tu = toggle(el, [['gummi', 'Gummi'], ['eis', 'Eis'], ['luft', 'Luftkissen']], Z.rampe.u, k => bedien('rampe', () => { AKT.rampeU(k); tu.sync(k); sync(); }), 'Untergrund');
    div(el, 'wl', 'Kiste'); const tm = toggle(el, [[M.MASSEN[0], 'leer · ' + mit(M.MASSEN[0], 0, 'kg')], [M.MASSEN[1], 'voll · ' + mit(M.MASSEN[1], 0, 'kg')]], Z.rampe.m, k => bedien('rampe', () => { AKT.rampeM(+k); tm.sync(k); sync(); }), 'Kiste');
    const row = div(el, 'row'); knopf(row, 'Anschieben', () => bedien('rampe', () => AKT.rampeSchub()));
    div(el, 'lcd-w', '<div class="lcdg"><span>Geschwindigkeit</span><b id="ra-v">0,00 m/s</b></div><div class="lcdg"><span>Weg</span><b id="ra-s">0,0 m</b></div>');
    const hw = div(el, ''), tab = div(el, ''), auf = div(el, ''); const tk = takt();
    const sync = () => { const u = Z.rampe.u; hw.innerHTML = u === 'gummi' ? '<p class="mini">Gummi bremst stark. ' + (Z.hafen === 'mond' ? 'Auf dem Mond rutscht die Kiste weiter: Sie drückt weniger fest auf den Boden, deshalb bremst der Gummi weniger. Auf dem Luftkissen spielt das keine Rolle. Da zeigt sich, wie träge die Kiste ist.' : 'Probier es auch auf dem Mond.') + '</p>'
      : u === 'eis' ? '<p class="mini">Eis bremst nur wenig. Die Spur zeigt: Die Punkte rücken langsam zusammen.</p>' : '<p class="mini">Das Luftkissen bremst gar nicht. Hier zeigt sich nur die Trägheit der Kiste.</p>'; };
    const tabelle = () => { const zeilen = M.HAEFEN.map(h => [h, a.luft[h + '_' + M.MASSEN[0]], a.luft[h + '_' + M.MASSEN[1]]]).filter(z => z[1] || z[2]);
      tab.innerHTML = zeilen.length ? '<table class="tab2"><tr><th>Luftkissen</th><th>leer</th><th>voll</th></tr>' + zeilen.map(([h, l, v]) => '<tr><td>' + M.NAME[h] + '</td><td>' + (l ? mit(M.v0(M.MASSEN[0]), 1, 'm/s') : '–') + '</td><td>' + (v ? mit(M.v0(M.MASSEN[1]), 1, 'm/s') : '–') + '</td></tr>').join('') + '</table>' : ''; };
    const haefenMitBeiden = () => M.HAEFEN.filter(h => a.luft[h + '_' + M.MASSEN[0]] && a.luft[h + '_' + M.MASSEN[1]]);
    const auftrag = () => { auf.innerHTML = '<h3 class="schritt">Auftrag 3 · Gleich fest angeschoben</h3>'; const z = div(auf, ''); const hb = haefenMitBeiden();
      ziele(z, [['Auf dem Luftkissen leer und voll anschieben', hb.length >= 1], ['Das Gleiche in einem zweiten Hafen (Portal)', hb.length >= 2], ['Erklären', !!SP.erl.rampe]]);
      if (hb.length >= 1 && hb.length < 2) div(auf, 'mini', 'Wechsle durch das Portal in einen anderen Hafen und schieb dort noch einmal leer und voll an.');
      if (hb.length >= 1) { const t = hafenWahl(auf, 'Hafen wechseln:'); }
      if (hb.length >= 2 && !SP.erl.rampe) frage(auf, { q: 'Warum braucht die volle Kiste auf dem Mond denselben Anschub wie auf der Erde, um gleich schnell zu werden?', o: ['Ihre Masse ist überall gleich, also auch ihre Trägheit.', 'Auf dem Mond fehlt die Luft, die sonst mitbremst.', 'Ihre Gewichtskraft ist auf dem Mond und der Erde gleich.'], r: 0,
        fb: ['Genau. Wie träge ein Körper ist, hängt nur an seiner Masse. Und die Masse ändert sich nicht, wenn die Kiste zum Mond fliegt.', 'Luft bremst eine Kiste bei dieser Geschwindigkeit kaum. Auf dem Luftkissen war die Bewegung in jedem Hafen gleich. Woran liegt das?', 'Die Gewichtskraft ist auf dem Mond viel kleiner. Trotzdem startet die Kiste gleich schnell. Es muss an etwas liegen, das überall gleich bleibt.'] }, () => erledigt('rampe'));
      if (SP.erl.rampe) div(auf, 'merk', 'Erledigt. Ohne Reibung bleibt eine Bewegung von selbst gleich (Trägheit). Wie träge ein Körper ist, hängt an seiner Masse, und die ist überall gleich.'); };
    A.rampeGezaehlt = L => { if (L.u === 'luft') { const k = L.h + '_' + L.m; if (!a.luft[k]) { a.luft[k] = 1; sichern(); if (A.offen === 'rampe') { tabelle(); auftrag(); } } A.rueckblick('rampe'); } };
    A.rampeFertig = L => { if (L.u === 'gummi' && L.h === 'mond' && !a.gummiMond) { a.gummiMond = 1; sichern(); flou.say('Auf dem Mond rutscht die Kiste auf Gummi weiter als auf der Erde. Sie drückt weniger fest auf den Boden, deshalb bremst der Gummi weniger. Auf dem Luftkissen spielt das keine Rolle.', 'look'); } };
    A.nachHafen = () => { if (A.offen === 'rampe') { sync(); auftrag(); } };
    sync(); tabelle(); auftrag(); this.neu = () => { tu.sync(Z.rampe.u); tm.sync(Z.rampe.m); sync(); };
    return dt => { if (!tk(dt)) return; const L = Z.rampe.lauf; const r = L && L.t >= 0 ? M.rampe(L.m, L.u, L.h, L.t) : { v: 0, s: 0 }; setz('ra-v', mit(Math.round(r.v * 100) / 100, 2, 'm/s')); setz('ra-s', mit(r.s, 1, 'm')); }; } };

  /* ================= 4 Kranfeder ================= */
  const kran = { titel: 'Lastenkran', baue(el) { const a = S('kran'); a.punkte = a.punkte || []; if (a.D == null) a.D = 6;
    el.innerHTML = '<p class="st-p">Zwischen Haken und Last hängt eine große Schraubenfeder. Je stärker die Last nach unten zieht, desto länger wird sie. Die Messlatte zeigt die Verlängerung in cm.</p>';
    div(el, 'wl', 'Massestücke (je ' + mit(M.STUECK, 0, 'kg') + ')'); const row = div(el, 'row');
    knopf(row, '− Stück', () => bedien('kran', () => { AKT.kranN(Z.kran.n - 1); sync(); }), 'btn soft'); knopf(row, '+ Stück', () => bedien('kran', () => { AKT.kranN(Z.kran.n + 1); sync(); }));
    const fr = knopf(row, 'Unbekannte Fracht', () => bedien('kran', () => { AKT.kranFracht(!Z.kran.fracht); sync(); }), 'btn soft');
    div(el, 'lcd-w', '<div class="lcdg"><span>Last</span><b id="kr-m">0 kg</b></div><div class="lcdg"><span>Verlängerung</span><b id="kr-s">0,0 cm</b></div>');
    const row2 = div(el, 'row'); const mp = knopf(row2, 'Messpunkt eintragen', () => { if (Z.kran.fracht || !Z.kran.n) { flou.say('Trag Messpunkte mit den Massestücken ein. Die Fracht misst du später mit deiner Geraden.', 'nod'); return; }
      const F = Math.round(Z.kran.n * M.STUECK * M.g(Z.hafen) * 10) / 10, s = A.kranSAnzeige; if (a.punkte.some(p => p[0] === F && p[2] === Z.hafen)) return; a.punkte.push([F, s, Z.hafen]); sichern(); tabelle(); zeichne(); auftrag(); if (a.punkte.length >= 2) A.rueckblick('kran'); });
    const neu = knopf(row2, 'Neue Feder', () => { AKT.kranNeu(); a.punkte = a.punkte.filter(p => p[0] <= M.FGRENZE); sichern(); tabelle(); zeichne(); }, 'btn soft');
    const hw = div(el, ''), dg = div(el, ''); const rg = regler(el, { id: 'kr-d', label: 'Steigung der Geraden', min: 2, max: 20, step: 0.1, wert: a.D, text: v => mit(v, 1, 'N/cm'), fn: v => { a.D = v; sichern(); zeichne(); } });
    const tab = div(el, ''), auf = div(el, ''); const tk = takt();
    const sync = () => { fr.textContent = Z.kran.fracht ? 'Fracht abnehmen' : 'Unbekannte Fracht'; fr.classList.toggle('soft', !Z.kran.fracht); };
    /* Achsen nach dem Hafen und den Messwerten: Mond 100 N / 10 cm, Mars 250 N / 25 cm, Erde 700 N / 70 cm (größter Wert zählt) */
    const achsen = () => { const brauch = Math.max(M.STUECK_MAX * M.STUECK * M.g(Z.hafen), ...a.punkte.map(p => p[0]), 1) * 1.02;
      const [ymax, ys] = [[100, 20], [250, 50], [400, 100], [700, 100]].find(([y]) => y >= brauch) || [700, 100]; return { ymax, ys, xmax: ymax / (M.D / 100), xs: ys / (M.D / 100) }; };
    let AX = achsen();
    const zeichne = () => { const P = a.punkte; AX = achsen(); const { xmax, ymax, xs, ys } = AX; dg.innerHTML = plot({ xmax, ymax, xs, ys, xl: 's in cm', yl: 'F in N', aria: 'F-s-Diagramm der Kranfeder', reihen: [{ pts: P.map(p => [p[1], p[0]]), farbe: '#7558cc', punkte: true }],
      extra: (X, Y) => { const sMax = Math.min(xmax, ymax / a.D); return '<line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(sMax) + '" y2="' + Y(sMax * a.D) + '" stroke="#3f3c38" stroke-width="2.5"/>'
        + '<circle class="dg-griff" cx="' + X(sMax) + '" cy="' + Y(sMax * a.D) + '" r="9" fill="#3f3c38" stroke="#4a97f2" stroke-width="3" tabindex="0" role="slider" aria-label="Griff der Geraden" aria-valuenow="' + a.D + '"/>'
        + '<text x="' + (X(sMax * 0.55) + 8) + '" y="' + (Y(sMax * 0.55 * a.D) - 8) + '" class="ax">Steigung ' + f(a.D, 1) + ' N/cm</text>'
        + (xmax >= 50 ? '<line x1="' + X(50) + '" y1="' + Y(0) + '" x2="' + X(50) + '" y2="' + Y(ymax) + '" stroke="#de5a3c" stroke-dasharray="4 4"/><text x="' + (X(50) + 4) + '" y="' + Y(ymax * 0.94) + '" class="gt">Grenze?</text>' : ''); } });
      const sv = dg.querySelector('svg'), gr = sv.querySelector('.dg-griff'); let zieh = false;
      const setD = e => { const r = sv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 400, y = (e.clientY - r.top) / r.height * 230; const s = (x - 48) / (400 - 62) * AX.xmax, F = (230 - 34 - y) / (230 - 34 - 22) * AX.ymax;
        if (s > AX.xmax * 0.03) { a.D = cl(Math.round(F / s * 10) / 10, 2, 20); rg.setze(a.D); sichern(); } };
      gr.addEventListener('pointerdown', e => { zieh = true; sv.setPointerCapture(e.pointerId); e.preventDefault(); }); sv.addEventListener('pointermove', e => { if (zieh) { setD(e); const k = sv.querySelector('.dg-griff'); } });
      sv.addEventListener('pointerup', () => { if (zieh) { zieh = false; zeichne(); auftrag(); } });
      gr.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowRight') a.D = cl(a.D + 0.1, 2, 20); else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') a.D = cl(a.D - 0.1, 2, 20); else return; e.preventDefault(); rg.setze(a.D); sichern(); zeichne(); dg.querySelector('.dg-griff').focus(); }); };
    const tabelle = () => { tab.innerHTML = a.punkte.length ? '<table class="tab2"><tr><th>Hafen</th><th>F in N</th><th>s in cm</th></tr>' + a.punkte.map(p => '<tr><td>' + M.NAME[p[2]] + '</td><td>' + f(p[0], 1) + '</td><td>' + f(p[1], 1) + (p[0] > M.FGRENZE ? ' (über der Grenze)' : '') + '</td></tr>').join('') + '</table>' : '<p class="mini">Noch keine Messpunkte.</p>'; };
    const gut = () => a.punkte.filter(p => p[0] <= M.FGRENZE).length;
    const auftrag = () => { auf.innerHTML = '<h3 class="schritt">Auftrag 4 · Die Feder als Kraftmesser</h3>'; const z = div(auf, ''); const geradeOk = Math.abs(a.D - M.D / 100) <= 1 && gut() >= 4;
      ziele(z, [['Mindestens vier Messpunkte (' + Math.min(4, gut()) + ' von 4)', gut() >= 4], ['Gerade durch die Punkte legen (Griff am Ende ziehen)', geradeOk], ['Federhärte ablesen', !!a.D_ok], ['Unbekannte Fracht messen', !!a.F_ok], ['Grenze der Feder erklären', !!SP.erl.kran]]);
      if (gut() >= 4) zahl(auf, { key: 'D', sp: a, label: 'Federhärte D =', einheit: 'N/cm', d: 1, pruef: PRUEF.kranD, ok: () => 'Ja. Für jeden Zentimeter braucht die Feder ' + mit(M.D / 100, 0, 'N') + '. Das ist die Steigung der Geraden.', no: () => 'Lies die Steigung deiner Geraden ab: Wie viele Newton kommen auf einen Zentimeter?', dann: auftrag });
      if (a.D_ok) { div(auf, 'mini', 'Häng jetzt die unbekannte Fracht an, lies die Verlängerung ab und rechne mit deiner Federhärte: F = D · s.');
        zahl(auf, { key: 'F', sp: a, label: 'Gewichtskraft der Fracht F =', einheit: 'N', d: 1, pruef: x => Z.kran.fracht && PRUEF.kranF(x, M.gewicht(M.FRACHT, Z.hafen)), ok: () => 'Stimmt. Du hast die Feder als Kraftmesser geeicht. Die Fracht zieht im ' + M.HAFEN[Z.hafen] + ' mit etwa ' + mit(M.gewicht(M.FRACHT, Z.hafen), 0, 'N') + '.',
          no: () => Z.kran.fracht ? 'Rechne: Federhärte mal Verlängerung. Zum Beispiel 10 N/cm · 5 cm = 50 N.' : 'Häng zuerst die unbekannte Fracht an den Haken.', dann: auftrag }); }
      if (a.F_ok && !SP.erl.kran) { if (!a.grenze) div(auf, 'mini', 'Auf der Erde kannst du die Grenze finden: Häng alle sechs Stücke an und nimm sie wieder ab.');
        frage(auf, { q: 'Über ' + mit(M.FGRENZE, 0, 'N') + ' bleibt die Feder danach länger. Was heißt das für den Kraftmesser?', o: ['Er ist bleibend verformt und zeigt jetzt zu große Werte.', 'Nichts, eine längere Feder misst genauso gut.', 'Die Feder ist jetzt härter und dehnt sich weniger.'], r: 0,
          fb: ['Genau. Über der Grenze gilt das Hookesche Gesetz nicht mehr. Die Feder ist überdehnt. Deshalb gibt es den Knopf „Neue Feder“.', 'Die Messlatte beginnt jetzt nicht mehr bei 0. Jede Messung wäre um die bleibende Verlängerung zu groß.', 'Schau auf die Messpunkte über der Grenze: Die Feder dehnt sich dort sogar mehr, nicht weniger.'] }, () => erledigt('kran')); }
      if (SP.erl.kran) div(auf, 'merk', 'Erledigt. Bis zur Grenze gilt: F = D · s, doppelte Kraft gibt doppelte Verlängerung. Darüber ist die Feder bleibend verformt.'); };
    A.nachHafen = () => { if (A.offen === 'kran') { auftrag(); zeichne(); } };
    sync(); zeichne(); tabelle(); auftrag(); this.neu = sync; let grenzeGesagt = false;
    return dt => { if (!tk(dt)) return; const m = Z.kran.n * M.STUECK + (Z.kran.fracht ? M.FRACHT : 0); setz('kr-m', Z.kran.fracht ? '? kg' : mit(m, 0, 'kg')); setz('kr-s', mit(A.kranSAnzeige || 0, 1, 'cm'));
      neu.hidden = !(Z.kran.bleibend > 0); hw.innerHTML = Z.kran.bleibend > 0 ? '<p class="merk">Die Feder ist überdehnt: Ohne Last ist sie ' + mit(M.cmAnzeige(Z.kran.bleibend), 1, 'cm') + ' länger als vorher.</p>' : '';
      if (Z.kran.bleibend > 0 && !a.grenze) { a.grenze = 1; sichern(); } if (Z.kran.bleibend > 0 && !grenzeGesagt) { grenzeGesagt = true; flou.say('Über ' + mit(M.FGRENZE, 0, 'N') + ' ist die Feder überdehnt worden. Nimm die Stücke ab und schau auf die Messlatte.', 'sense'); } }; } };

  /* ================= 5 Frachtwaage ================= */
  const waage = { titel: 'Frachtwaage', baue(el) { const a = S('waage'); a.h = a.h || {};
    el.innerHTML = '<p class="st-p">Links eine Balkenwaage: Sie vergleicht die Kiste mit Gegenmassen. Rechts ein großer Federkraftmesser: Er misst, wie stark die Kiste nach unten zieht.</p>';
    div(el, 'wl', 'Kiste hängt an'); const to = toggle(el, [['balken', 'Balkenwaage'], ['feder', 'Federkraftmesser']], Z.waage.ort, k => bedien('waage', () => { AKT.waageKiste(k); to.sync(k); }), 'Wo die Kiste ist');
    div(el, 'wl', 'Gegenmassen auf der rechten Schale'); const row = div(el, 'row'); [20, 10, 5, 1].forEach(kg => knopf(row, '+ ' + kg + ' kg', () => bedien('waage', () => AKT.waageGegen(kg)), 'btn soft')); knopf(row, 'eine weg', () => bedien('waage', () => AKT.waageGegen(-1)), 'btn soft');
    div(el, 'lcd-w', '<div class="lcdg"><span>Gegenmassen</span><b id="wa-g">0 kg</b></div><div class="lcdg"><span>Kraftmesser</span><b id="wa-f">0 N</b></div>');
    const ht = hafenWahl(el, 'Hafen wechseln (wie durch das Portal):');
    const ex = div(el, ''); const tab = div(el, ''), auf = div(el, ''); const tk = takt();
    const tabelle = () => { tab.innerHTML = '<table class="tab2"><tr><th>Hafen</th><th>Masse</th><th>Gewichtskraft</th></tr>' + M.HAEFEN.map(h => '<tr><td>' + M.NAME[h] + '</td><td>' + (a.h[h]?.m ? mit(a.h[h].m, 0, 'kg') : '–') + '</td><td>' + (a.h[h]?.F ? mit(a.h[h].F, 0, 'N') : '–') + '</td></tr>').join('') + '</table>'; };
    const alle = () => M.HAEFEN.every(h => a.h[h]?.m && a.h[h]?.F);
    const auftrag = () => { auf.innerHTML = '<h3 class="schritt">Auftrag 5 · Masse oder Gewichtskraft?</h3>'; const z = div(auf, '');
      const nG = M.HAEFEN.filter(h => a['g_' + h + '_ok']).length; ziele(z, [['In allen drei Häfen: Balkenwaage ins Gleichgewicht und Kraftmesser ablesen (' + M.HAEFEN.filter(h => a.h[h]?.m && a.h[h]?.F).length + ' von 3)', alle()], ['Ortsfaktor g = F : m ausrechnen (' + nG + ' von 3)', nG === 3], ['Erklären', !!SP.erl.waage]]);
      for (const h of M.HAEFEN) if (a.h[h]?.m && a.h[h]?.F) zahl(auf, { key: 'g_' + h, sp: a, label: M.NAME[h] + ': g = ' + mit(a.h[h].F, 0, 'N') + ' : ' + mit(a.h[h].m, 0, 'kg') + ' =', einheit: 'N/kg', d: 2, pruef: x => PRUEF.waageG(x, h),
        ok: () => 'Richtig: Im ' + M.HAFEN[h] + ' zieht jedes Kilogramm mit ' + mit(M.g(h), 2, 'N') + '. Das ist der Ortsfaktor.', no: () => 'Teile die Gewichtskraft durch die Masse.', dann: auftrag });
      if (nG === 3 && !SP.erl.waage) frage(auf, { q: 'Was bleibt von Hafen zu Hafen gleich, was ändert sich?', o: ['Die Masse bleibt gleich, die Gewichtskraft ändert sich.', 'Die Gewichtskraft bleibt gleich, die Masse ändert sich.', 'Masse und Gewichtskraft ändern sich gleich stark.'], r: 0,
        fb: ['Genau. Die Masse sagt, wie viel Stoff in der Kiste steckt. Die Gewichtskraft hängt zusätzlich vom Ortsfaktor ab: F_G = m · g.', 'Schau in die Tabelle: Die Balkenwaage zeigt in jedem Hafen dasselbe. Der Kraftmesser nicht.', 'Die Balkenwaage zeigt überall dasselbe. Nur der Kraftmesser ändert sich.'] }, () => erledigt('waage'));
      if (SP.erl.waage) div(auf, 'merk', 'Erledigt. Masse in kg ist überall gleich. Die Gewichtskraft in N hängt vom Ort ab: F_G = m · g. Im Alltag sagt man oft „Gewicht“ und meint die Masse.'); };
    const extra = () => { ex.innerHTML = ''; const d = div(ex, 'vm', '<b>Extra</b>Ausrüstung für einen Außeneinsatz: ' + mit(M.AUSRUESTUNG, 0, 'kg') + '. Auf der Erde zieht sie mit ' + mit(M.newtonAnzeige(M.gewicht(M.AUSRUESTUNG, 'erde')), 0, 'N') + ' nach unten, auf dem Mond nur mit ' + mit(M.newtonAnzeige(M.gewicht(M.AUSRUESTUNG, 'mond')), 0, 'N') + '.');
      knopf(d, Z.waage.ausr ? 'Wieder die Kiste' : 'Ausrüstung statt Kiste', () => { AKT.waageAusr(!Z.waage.ausr); extra(); }, 'btn soft sag-k'); };
    A.nachHafen = () => { if (A.offen === 'waage') { ht.sync(Z.hafen); auftrag(); } };
    tabelle(); auftrag(); extra(); this.neu = () => to.sync(Z.waage.ort);
    return dt => { if (!tk(dt)) return; const W = Z.waage, sum = W.gegen.reduce((s, x) => s + x, 0); setz('wa-g', mit(sum, 0, 'kg')); setz('wa-f', mit(M.newtonAnzeige(W.F || 0), 0, 'N'));
      if (W.ausr) return; const h = Z.hafen; let neu = false; a.h[h] = a.h[h] || {};
      if (W.ort === 'balken' && sum === M.KISTE && Math.abs(W.neig) < 0.01 && !a.h[h].m) { a.h[h].m = M.KISTE; neu = true; flou.say('Gleichgewicht im ' + M.HAFEN[h] + ': ' + mit(M.KISTE, 0, 'kg') + '.', 'nod'); if (h === 'mond') A.rueckblick('waage'); }
      if (W.ort === 'feder' && W.F > 0 && !a.h[h].F) { a.h[h].F = M.newtonAnzeige(W.F); neu = true; }
      if (neu) { sichern(); tabelle(); auftrag(); } }; } };

  /* ================= 6 Schlepperfeld ================= */
  const schlepper = { titel: 'Schlepperfeld', baue(el) { const a = S('schl');
    el.innerHTML = '<p class="st-p">Ein Container schwebt auf einem Luftkissen. Zwei Schlepper ziehen an Seilen. Eine Halteklammer hält den Container fest, solange du die Kräfte einstellst. Dann lässt du ihn los. Schalte unten die Kraftpfeile ein.</p>';
    const ph = toggle(el, [['A', 'Am Container ziehen'], ['B', 'Tauziehen']], Z.schl.phase, k => { AKT.schlPhase(k); ph.sync(k); baueTeil(); }, 'Versuch'); ph.classList.add('st-tabs');
    const teil = div(el, ''), auf = div(el, ''); const tk = takt(); let r1, r2, tw, kb = null, dv = null, draufKey = '';
    /* Ersatzkraft bei 45° und 90°: erst schätzen, dann zeigt die Anzeige sie (sonst stünde die Lösung schon im Bild) */
    const verdeckt = () => Z.schl.w > 0 && !a.e_ok; A.ersatzVerdeckt = verdeckt;
    /* Draufsicht zum zeichnerischen Bestimmen: Raster 1 Kästchen ≙ 1 kN, beide Pfeile, Parallelogramm zum Ein- und Ausblenden */
    const drauf = () => { const S2 = Z.schl; if (!dv) return; if (S2.w === 0) { dv.innerHTML = ''; return; } const r = S2.w * Math.PI / 180, W2 = 400, H2 = 236, bx = S2.F1 + Math.max(0, S2.F2 * Math.cos(r)) + 2.4, by = S2.F2 * Math.sin(r) + 2.2, k = Math.max(12, Math.min(34, (W2 - 20) / bx, (H2 - 30) / by)), ox = 14 + (S2.F1 + 1.2) * k, oy = 10 + 1.1 * k;
      const X = v => ox + v * k, Y = v => oy + v * k; let t = '<svg class="dg" viewBox="0 0 ' + W2 + ' ' + H2 + '" role="img" aria-label="Draufsicht: Kräfte am Container, 1 Kästchen entspricht 1 kN">';
      for (let i = Math.ceil(-ox / k); i <= (W2 - ox) / k; i++) t += '<line x1="' + X(i) + '" y1="0" x2="' + X(i) + '" y2="' + H2 + '" stroke="#ebe4dc"/>';
      for (let j = Math.ceil(-oy / k); j <= (H2 - oy) / k; j++) t += '<line x1="0" y1="' + Y(j) + '" x2="' + W2 + '" y2="' + Y(j) + '" stroke="#ebe4dc"/>';
      const pf = (x1, y1, x2, y2, farbe, strich) => { const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return ''; const ux = (x2 - x1) / L, uy = (y2 - y1) / L, sp = 11;
        return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + (x2 - ux * sp * 0.8) + '" y2="' + (y2 - uy * sp * 0.8) + '" stroke="' + farbe + '" stroke-width="4"' + (strich ? ' stroke-dasharray="7 5"' : '') + '/>'
          + (strich ? '' : '<polygon points="' + x2 + ',' + y2 + ' ' + (x2 - ux * sp - uy * 6) + ',' + (y2 - uy * sp + ux * 6) + ' ' + (x2 - ux * sp + uy * 6) + ',' + (y2 - uy * sp - ux * 6) + '" fill="' + farbe + '"/>'); };
      const a1 = [X(-S2.F1), Y(0)], a2 = [X(S2.F2 * Math.cos(r)), Y(S2.F2 * Math.sin(r))], e = [X(S2.F2 * Math.cos(r) - S2.F1), Y(S2.F2 * Math.sin(r))];
      if (S2.parallel) t += pf(a1[0], a1[1], e[0], e[1], '#9a948c', true) + pf(a2[0], a2[1], e[0], e[1], '#9a948c', true) + pf(ox, oy, e[0], e[1], '#ff9f1c', !a.e_ok) ;
      else if (a.e_ok) t += pf(ox, oy, e[0], e[1], '#ff9f1c');
      t += pf(ox, oy, a1[0], a1[1], '#2b2f36') + pf(ox, oy, a2[0], a2[1], '#2b2f36') + '<rect x="' + (ox - 9) + '" y="' + (oy - 6) + '" width="18" height="12" rx="2" fill="#13897a"/>';
      t += '<text x="' + (a1[0] + 4) + '" y="' + (a1[1] - 8) + '" class="ax">F₁</text><text x="' + (a2[0] + 6) + '" y="' + (a2[1] + 4) + '" class="ax">F₂</text>';
      t += '<text x="' + (W2 - 6) + '" y="' + (H2 - 6) + '" text-anchor="end" class="gt">1 Kästchen ≙ 1 kN</text></svg>';
      dv.innerHTML = t + '<p class="mini">Draufsicht. Ergänze die beiden Pfeile zu einem Parallelogramm (Knopf oben). Die Diagonale ist die Ersatzkraft: Zähl die Kästchen.</p>'; };
    const baueTeil = () => { teil.innerHTML = ''; if (Z.schl.phase === 'A') {
        r1 = regler(teil, { id: 'sc-1', label: 'Zugkraft Schlepper 1 (nach links)', min: 0, max: M.ZUG_MAX, step: M.ZUG_SCHRITT, wert: Z.schl.F1, rast: true, text: v => mit(v, 1, 'kN'), fn: v => bedien('schlepper', () => AKT.schlZug(1, v)) });
        r2 = regler(teil, { id: 'sc-2', label: 'Zugkraft Schlepper 2', min: 0, max: M.ZUG_MAX, step: M.ZUG_SCHRITT, wert: Z.schl.F2, rast: true, text: v => mit(v, 1, 'kN'), fn: v => bedien('schlepper', () => AKT.schlZug(2, v)) });
        div(teil, 'wl', 'Schlepper 2 zieht zur Seite gedreht um'); tw = toggle(teil, [[0, '0° (genau entgegen)'], [45, '45°'], [90, '90°']], Z.schl.w, k => bedien('schlepper', () => { AKT.schlWinkel(+k); tw.sync(k); auftrag(); }), 'Winkel');
        const row = div(teil, 'row'); kb = knopf(row, Z.schl.klammer ? 'Loslassen' : 'Festhalten', () => bedien('schlepper', () => AKT.schlKlammer(!Z.schl.klammer))); knopf(row, 'Container in die Mitte', () => AKT.schlZurueck(), 'btn soft'); const pb = knopf(row, Z.schl.parallel ? 'Parallelogramm aus' : 'Parallelogramm zeigen', () => { Z.schl.parallel = !Z.schl.parallel; pb.textContent = Z.schl.parallel ? 'Parallelogramm aus' : 'Parallelogramm zeigen'; if (!Z.pfeile) document.querySelector('#b-pfeile').click(); }, 'btn soft');
        div(teil, 'lcd-w', '<div class="lcdg"><span>Ersatzkraft</span><b id="sc-e">0,0 kN</b></div><div class="lcdg"><span>Container</span><b id="sc-c">in Ruhe</b></div>'); dv = div(teil, 'dgw'); draufKey = ''; }
      else { div(teil, 'st-p', 'Jetzt zieht Schlepper 1 direkt an Schlepper 2. An beiden Seilenden sitzt ein Kraftmesser. Beide Antriebe geben alles.');
        div(teil, 'wl', 'Schlepper 1'); const b1 = toggle(teil, [[8, 'ohne Ballast · 8 t'], [12, 'mit Ballast · 12 t']], Z.schl.m1, k => { AKT.schlBallast(1, +k); b1.sync(k); }, 'Schlepper 1');
        div(teil, 'wl', 'Schlepper 2'); const b2 = toggle(teil, [[8, 'ohne Ballast · 8 t'], [12, 'mit Ballast · 12 t']], Z.schl.m2, k => { AKT.schlBallast(2, +k); b2.sync(k); }, 'Schlepper 2');
        div(teil, 'wl', 'Antrieb Schlepper 1'); const du = toggle(teil, [['rad', 'Räder'], ['duese', 'Düse statt Räder']], Z.schl.duese ? 'duese' : 'rad', k => { AKT.schlDuese(k === 'duese'); du.sync(k); }, 'Antrieb');
        const row = div(teil, 'row'); knopf(row, 'Tauziehen starten', () => bedien('schlepper', () => AKT.tauziehen()));
        div(teil, 'lcd-w', '<div class="lcdg"><span>Seilende 1</span><b id="sc-t1">0,0 kN</b></div><div class="lcdg"><span>Seilende 2</span><b id="sc-t2">0,0 kN</b></div>'); div(teil, 'mini', '<span id="sc-w"></span>'); }
      auftrag(); };
    const auftrag = () => { auf.innerHTML = '<h3 class="schritt">Auftrag 6 · Tauziehen der Schlepper</h3>'; const z = div(auf, '');
      ziele(z, [['Gleichgewicht: Der Container bleibt in Ruhe, obwohl beide ziehen', !!a.gg], ['Bei 90° die Ersatzkraft bestimmen', !!a.e_ok], ['Tauziehen ausprobieren', !!a.zug], ['Erklären', !!SP.erl.schlepper]]);
      if (Z.schl.phase === 'A' && a.gg && Z.schl.w === 90 && Z.schl.F1 > 0 && Z.schl.F2 > 0) { div(auf, 'mini', 'Schätze die Ersatzkraft. Du kannst die Pfeile zu einem Parallelogramm ergänzen und die Diagonale messen.');
        zahl(auf, { key: 'e', sp: a, label: 'Ersatzkraft bei ' + mit(Z.schl.F1, 1, 'kN') + ' und ' + mit(Z.schl.F2, 1, 'kN') + ':', einheit: 'kN', d: 1, pruef: x => Z.schl.w === 90 && PRUEF.ersatz(x, Z.schl.F1, Z.schl.F2), ok: () => 'Passt: Die Diagonale des Parallelogramms ist ' + mit(Math.hypot(Z.schl.F1, Z.schl.F2), 1, 'kN') + ' lang. Bei 90° ist das weniger als die Summe der beiden Kräfte.', no: () => 'Noch nicht. Die Ersatzkraft ist die Diagonale des Parallelogramms aus beiden Pfeilen. Bei 90° ist sie kleiner als ' + mit(Z.schl.F1 + Z.schl.F2, 1, 'kN') + ' und größer als jede einzelne Kraft.', dann: auftrag }); }
      if (a.gg && a.e_ok && Z.schl.phase === 'A') div(auf, 'mini', 'Wechsle oben zu „Tauziehen“.');
      if (a.zug && !SP.erl.schlepper) frage(auf, { q: 'Beim Tauziehen gewinnt Schlepper 1. Zieht er stärker am Seil als Schlepper 2?', o: ['Nein, beide ziehen gleich stark. Er stößt sich fester vom Boden ab.', 'Ja, sonst würde er das Tauziehen nicht gewinnen.', 'Ja, weil er schwerer ist, zieht er am Seil stärker.'], r: 0,
        fb: ['Genau. Kräfte kommen immer zu zweit, an zwei verschiedenen Körpern: Das Seil zieht an beiden Enden gleich stark. Gewonnen wird am Boden.', 'Schau auf die beiden Kraftmesser an den Seilenden. Sie zeigen immer denselben Wert.', 'Der Ballast drückt die Räder fester auf den Boden. Am Seil zeigen beide Kraftmesser trotzdem dasselbe.'] }, () => erledigt('schlepper'));
      if (SP.erl.schlepper) div(auf, 'merk', 'Erledigt. Gleichgewicht: zwei Kräfte an einem Körper heben sich auf. Ist die Ersatzkraft null, ändert sich die Bewegung nicht: Ein ruhender Container bleibt in Ruhe, ein gleitender gleitet gleich schnell weiter (Trägheit, wie an der Andockrampe). Wechselwirkung: zwei gleich große Kräfte an zwei verschiedenen Körpern.'); };
    A.zugFertig = Zg => { if (!a.zug) { a.zug = 1; sichern(); } const r = Zg.r; flou.say(r.sieger === 0 ? 'Unentschieden. Beide stoßen sich gleich stark vom Boden ab.' : 'Schlepper ' + r.sieger + ' gewinnt. Die Kraftmesser an beiden Seilenden zeigen trotzdem dasselbe: ' + mit(r.T, 1, 'kN') + '.' + (r.durch1 && !Z.schl.duese || r.durch2 ? (Z.hafen === 'erde' ? ' Beim leichteren Schlepper drehen die Räder durch: Er drückt weniger fest auf den Boden.' : ' Hier drehen die Räder durch: Auf dem ' + M.NAME[Z.hafen] + ' drücken die Schlepper weniger fest auf den Boden.') : ''), 'look'); if (A.offen === 'schlepper') auftrag(); };
    A.nachHafen = () => { if (A.offen === 'schlepper') baueTeil(); };
    let gleitTipp = false; baueTeil(); this.neu = () => { if (Z.schl.phase === 'A') { r1?.setze(Z.schl.F1); r2?.setze(Z.schl.F2); } };
    return dt => { if (!tk(dt)) return; const s = Z.schl; if (s.phase === 'A') { const R = M.ersatz(s.F1, s.F2, s.w); setz('sc-e', verdeckt() ? '?' : mit(R.F, 1, 'kN'));
        const dk = [s.F1, s.F2, s.w, !!s.parallel, !!a.e_ok].join('|'); if (dk !== draufKey) { draufKey = dk; drauf(); } const steht = Math.hypot(s.vx, s.vz) < 0.01; setz('sc-c', s.klammer ? 'festgehalten' : steht ? 'in Ruhe' : s.amRand ? 'am Rand' : 'wird schneller'); if (kb) kb.textContent = s.klammer ? 'Loslassen' : 'Festhalten';
        if (!a.gg && !gleitTipp && s.w === 0 && s.F1 >= 1 && s.F1 === s.F2 && !steht) { gleitTipp = true; flou.say('Beide ziehen jetzt gleich stark, und trotzdem gleitet der Container weiter. Er behält seine Geschwindigkeit, weil er träge ist. Stell ihn mit „Container in die Mitte“ zurück, dann hält ihn die Klammer wieder.', 'look'); }
        if (!a.gg && s.w === 0 && s.F1 >= 1 && s.F1 === s.F2 && steht && !s.klammer && s.losT > 1 && Math.hypot(s.x, s.z) < 0.5) { a.gg = 1; sichern(); A.rueckblick('schlepper'); flou.say('Gleichgewicht: Beide ziehen mit ' + mit(s.F1, 1, 'kN') + '. Die Ersatzkraft ist null, der Container bleibt in Ruhe. Stell jetzt 90° ein.', 'cheer'); auftrag(); } }
      else { const T = s.zug ? s.zug.r.T : 0; setz('sc-t1', mit(T, 1, 'kN')); setz('sc-t2', mit(T, 1, 'kN')); const r = s.zug?.r; setz('sc-w', r ? 'Abstoßen vom Boden: Schlepper 1 ' + mit(r.p1, 1, 'kN') + (s.duese ? ' (Düse)' : r.durch1 ? ' (Räder drehen durch)' : '') + ', Schlepper 2 ' + mit(r.p2, 1, 'kN') + (r.durch2 ? ' (Räder drehen durch)' : '') : ''); } }; } };

  /* ================= Portal ================= */
  const portal = { titel: 'Portal', baue(el) { el.innerHTML = '<p class="st-p">Durch das Portal kommst du in denselben Hafen an einem anderen Ort. Gleiche Anlagen, anderer Himmel und anderer Ortsfaktor. Die Lernwege Bewegung und Kräfte zeigen dieselben Themen in eigenen Versuchen.</p>';
    const w = div(el, 'portalw'); const zeig = () => { w.innerHTML = M.HAEFEN.map(h => '<button type="button" data-h="' + h + '"' + (h === Z.hafen ? ' class="on" aria-current="true"' : '') + '>' + M.HAFEN[h] + '<small>g = ' + mit(M.g(h), 2, 'N/kg') + '</small></button>').join(''); };
    w.onclick = e => { const b = e.target.closest('button'); if (b) A.wechsle(b.dataset.h, zeig); }; zeig();
    div(el, 'mini', 'Der Ortsfaktor g sagt, mit wie viel Newton jedes Kilogramm nach unten gezogen wird. Beim Gehen spürst du ihn ein wenig: Auf dem Mond hüpft der Schritt.'); } };

  /* ================= Woher die Zahlen kommen ================= */
  const zahlen = { titel: 'Woher die Zahlen kommen', baue(el) {
    const fw = e => e.anzeige ? e.anzeige : (typeof e.wert === 'number' ? f(e.wert, Math.min(3, (String(e.wert).split('.')[1] || '').length)) : e.wert) + (e.einheit ? M.SP + e.einheit : '');
    const li = e => '<li><b>' + esc(e.titel) + '</b><span class="zw">' + esc(fw(e)) + '</span><span class="zq">' + (e.url ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.quelle) + '</a>' : esc(e.quelle)) + ' · Stand ' + esc(e.stand) + ' · <i class="art-' + e.art + '">' + ARTEN[e.art] + '</i></span>' + (e.hinweis ? '<span class="zh">' + esc(e.hinweis) + '</span>' : '') + '</li>';
    el.innerHTML = '<p class="stand">Stand der Zahlen: ' + STAND + '</p><p class="st-p">Jede Zahl in diesem Hafen kommt von hier. Quellen sind gemessene Werte. Modellannahmen haben wir festgelegt, damit gerechnet werden kann. Modellschätzungen sind begründete Vermutungen.</p>'
      + [['quelle', 'Quellen'], ['modellannahme', 'Modellannahmen'], ['modellschaetzung', 'Modellschätzungen']].map(([g, t]) => '<h3 class="zg">' + t + '</h3><ul class="zl">' + Object.values(ZAHLEN).filter(e => e.art === g).map(li).join('') + '</ul>').join(''); } };

  const B = { foerderband, shuttle, rampe, kran, waage, schlepper, portal, zahlen };
  Object.assign(B, teil3(A, { frage, zahl, ziele, toggle, regler, knopf, div, takt, plot, esc, hafenWahl }));
  return B;
}
