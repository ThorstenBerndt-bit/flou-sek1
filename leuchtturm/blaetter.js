/* Leuchtturm in der Gewitternacht: Seitenblätter der drei Orte, „Woher die Zahlen kommen“, Aufträge, Vermutungen, KC-Zeilen.
   Jedes Blatt baut sein HTML und gibt eine Funktion (dt) zurück, die Anzeigen auffrischt (höchstens zehnmal je Sekunde).
   Zahlen in Texten kommen aus modell.js, nie fest getippt. Erledigt wird ein Auftrag nur durch Handeln (Modellzustand) und eine kurze Erklärfrage.
   Hinweise und Hilfen stehen eingeklappt im Logbuch des Ortes (sachlich, ohne Flou, dieselbe Schrift). */
import { ZAHLEN, STAND, ARTEN } from './zahlen.js';
import * as M from './modell.js';

/* KC Naturwissenschaften Gymnasium 5–10 (2015), Doppeljahrgang 7/8: Elektrik I */
export const KC_ELEKTRIK1 = [
  ['el1-F1', 'beschreiben elektrische Stromkreise in verschiedenen Alltagssituationen anhand ihrer Energie übertragenden Funktion.'],
  ['el1-F2', 'deuten die Vorgänge im elektrischen Stromkreis mithilfe der Vorstellung von bewegten Elektronen in Metallen.'],
  ['el1-F3', 'nennen Anziehung bzw. Abstoßung als Wirkung von Kräften zwischen geladenen Körpern.'],
  ['el1-F4', 'identifizieren in einfachen vorgelegten Stromkreisen den Elektronenstrom und den Energiestrom.'],
  ['el1-F5', 'verwenden für die elektrische Stromstärke die Größenbezeichnung I und für die Energiestromstärke die Größenbezeichnung P sowie deren Einheiten und geben typische Größenordnungen an.'],
  ['el1-F6', 'kennzeichnen die elektrische Spannung als Maß für die je Elektron übertragbare Energie.'],
  ['el1-F7', 'verwenden die Größenbezeichnung U und deren Einheit und geben typische Größenordnungen an.'],
  ['el1-F8', 'unterscheiden die Spannung der Quelle von der Spannung zwischen zwei Punkten eines Leiters.'],
  ['el1-F9', 'erläutern Knoten- und Maschenregel und wenden beide auf einfache Beispiele aus dem Alltag an.'],
  ['el1-F10', 'unterscheiden die Definition des elektrischen Widerstands vom ohmschen Gesetz.'],
  ['el1-F11', 'verwenden für den Widerstand die Größenbezeichnung R und dessen Einheit.'],
  ['el1-E1', 'verwenden dabei geeignete Modellvorstellungen.'],
  ['el1-E2', 'untersuchen experimentell die elektrische Stromstärke in unverzweigten und verzweigten Stromkreisen.'],
  ['el1-E3', 'messen mit dem Vielfachmessgerät die Spannung und die elektrische Stromstärke.'],
  ['el1-E4', 'erläutern diesen Unterschied mithilfe des Begriffspaares „übertragbare/übertragene Energie“.'],
  ['el1-E5', 'begründen diese Regeln anhand einer Modellvorstellung.'],
  ['el1-E6', 'nehmen entsprechende Kennlinien auf, werten die gewonnenen Daten mithilfe ihrer Kenntnisse über proportionale Zusammenhänge aus, wenden das ohmsche Gesetz in einfachen Berechnungen an.'],
  ['el1-K1', 'unterscheiden zwischen alltags- und fachsprachlicher Beschreibung entsprechender Phänomene.'],
  ['el1-K2', 'legen selbstständig geeignete Messtabellen an und präsentieren ihre Ergebnisse.'],
  ['el1-K3', 'veranschaulichen diese Regeln anhand von geeigneten Skizzen.'],
  ['el1-K4', 'dokumentieren die Messergebnisse in Form geeigneter Diagramme.'],
  ['el1-B1', 'zeigen anhand von Beispielen die Bedeutung elektrischer Energieübertragung für die Lebenswelt auf.'],
  ['el1-B2', 'erläutern die Zweckmäßigkeit der elektrischen Schaltungen im Haushalt.']];

export const AUFTR = [
  { id: 'laden', nr: 1, teil: 1, ort: 'blitz', titel: 'Ladung trennen', text: 'Lass den Aufwind wirken, bis mindestens 60 % der Ladung getrennt sind. Beobachte, was in der Turmspitze passiert.', kompetenz: 'Ich kann erklären, warum sich geladene Körper anziehen oder abstoßen.', kc: ['el1-F3', 'el1-E1'] },
  { id: 'einschlag', nr: 2, teil: 1, ort: 'blitz', titel: 'Der Blitz schlägt ein', text: 'Lade die Wolke ganz auf. Sieh dir den Einschlag in Zeitlupe an: erst die Elektronen, dann die Energie.', kompetenz: 'Ich kann beim Blitz den Elektronenstrom vom Energiestrom unterscheiden.', kc: ['el1-F4', 'el1-K1'] },
  { id: 'groesse', nr: 3, teil: 1, ort: 'blitz', titel: 'Wie stark ist ein Blitz?', text: 'Schätze drei elektrische Stromstärken auf einer Skala und ordne drei Spannungen zu.', kompetenz: 'Ich kann typische Größenordnungen von elektrischer Stromstärke und Spannung angeben.', kc: ['el1-F5', 'el1-F7'] },
  { id: 'schnell', nr: 4, teil: 2, ort: 'feuer', titel: 'Wer ist schneller: Elektronen oder Energie?', text: 'Schalte das Leuchtfeuer am Akku ein. Schau dir die Elektronen und die Energie an.', kompetenz: 'Ich kann mit dem Elektronenmodell erklären, warum die Lampe sofort leuchtet, obwohl die Elektronen langsam sind.', kc: ['el1-F2', 'el1-F4', 'el1-E1', 'el1-K1'] },
  { id: 'spannung', nr: 5, teil: 2, ort: 'feuer', titel: 'Spannung messen', text: 'Miss mit dem Vielfachmessgerät zwischen A und D, B und C, A und B, C und D.', kompetenz: 'Ich kann die Spannung des Akkus von der Spannung zwischen zwei Punkten im Kreis unterscheiden.', kc: ['el1-F6', 'el1-F8', 'el1-F9', 'el1-E3', 'el1-E4', 'el1-K3'] },
  { id: 'kabel', nr: 6, teil: 2, ort: 'feuer', titel: 'Das Leuchtfeuer muss hell brennen', text: 'An der Lampe müssen mindestens 22 V ankommen. Finde das passende Kabel und miss nach.', kompetenz: 'Ich kann mit Spannung, elektrischer Stromstärke und Energiestromstärke begründen, welches Kabel passt.', kc: ['el1-F1', 'el1-F5', 'el1-E3'] },
  { id: 'knoten', nr: 7, teil: 3, ort: 'haus', tab: 'geraete', titel: 'Knotenregel im Haus', text: 'Schalte mindestens drei Geräte ein. Miss die elektrische Stromstärke in der Zuleitung und in jedem Abzweig.', kompetenz: 'Ich kann die Knotenregel an einer Verzweigung prüfen und erklären, warum Geräte im Haus parallel geschaltet sind.', kc: ['el1-F9', 'el1-E2', 'el1-E5', 'el1-B2', 'el1-K3'] },
  { id: 'kennlinie', nr: 8, teil: 3, ort: 'haus', tab: 'bank', titel: 'Kennlinie an der Werkbank', text: 'Leg eine Messtabelle an. Nimm für die Drahtwendel und die Reservelampe je mindestens 5 Messpunkte auf.', kompetenz: 'Ich kann eine Kennlinie aufnehmen und den Widerstandswert vom ohmschen Gesetz unterscheiden.', kc: ['el1-F10', 'el1-F11', 'el1-E6', 'el1-K2', 'el1-K4'] },
  { id: 'notstrom', nr: 9, teil: 3, ort: 'haus', tab: 'not', titel: 'Wenn das Festlandkabel reißt', text: 'Plane den Notstrom bis zum Morgen. Überlege, was bei dir fehlen würde.', kompetenz: 'Ich kann an Beispielen zeigen, wie wichtig elektrische Energieübertragung für unser Leben ist.', kc: ['el1-B1', 'el1-F1'] }];

/* Schwellen der Aufträge (auch im Node-Test geprüft); geprüft wird auf die gerundete Anzeige */
export const PRUEF = {
  laden: q => M.ladungAnzeige(q) >= 60,
  spannungAlle: u => ['AD', 'BC', 'AB', 'CD'].every(k => u && u[k] != null),
  maschen: u => Math.abs(M.r1(u.AB + u.BC + u.CD) - u.AD) < 0.05,
  kabel: (A, uBC) => A === 4 && uBC >= 22.0 - 1e-9,
  knoten: (an, gemessen) => an.length >= 3 && gemessen.zu != null && an.every(id => gemessen[id] != null) && M.knotenPasst(gemessen.zu, an.map(id => gemessen[id])),
  kennlinie: p => (p.draht || []).length >= 5 && (p.lampe || []).length >= 5,
  rechnung: x => M.nahe(x, M.aufgabeI(), { abs: 0.02 }),
  notstrom: an => M.notstrom(an).reicht };

/* Dreischritt je Auftrag (Orientierung): 0 Vermuten (eine Vermutung je Ort), 1 Tun, 2 Erklären, 3 erledigt. Nur aus dem Speicher, auch im Node-Test prüfbar. */
export function stufe(SP, id) { const a = AUFTR.find(x => x.id === id); if (!a) return 0; if (SP.erl?.[id]) return 3; if (SP.v?.[a.ort] == null) return 0; return getan(SP, id) ? 2 : 1; }
function getan(SP, id) { const b = SP.a?.blitz || {}, fe = SP.a?.feuer || {}, h = SP.a?.haus || {};
  switch (id) {
    case 'laden': return !!b.q60; case 'einschlag': return !!(b.einMit && b.zl); case 'groesse': return !!b.aufgeloest;
    case 'schnell': return !!(fe.ein && fe.sEl && fe.sEn); case 'spannung': return Object.values(fe.u || {}).some(v => PRUEF.spannungAlle(v));
    case 'kabel': return PRUEF.kabel(4, fe.u?.[4]?.BC ?? 0); case 'knoten': return Object.entries(h.mess || {}).some(([k, m]) => PRUEF.knoten(k ? k.split(',') : [], m));
    case 'kennlinie': return PRUEF.kennlinie(h.pk || {}); case 'notstrom': return (h.plaene || []).some(p => p.reicht && p.an.includes('funk')); }
  return false; }

/* „Flou fragen“: ein Tipp zum nächsten Schritt, nicht die Lösung. Je Auftrag [Tun, Erklären]; Growth Mindset, keine Wörter wie leicht oder einfach. */
export const TIPPS = {
  vermuten: 'Im Blatt steht eine Frage zur Vermutung. Wähl die Antwort, die du gerade denkst. Danebenliegen ist erlaubt: Danach prüfst du es selbst.',
  laden: ['Halte „Aufwind“ gedrückt und schau auf die Anzeige „Ladung getrennt“. Bei 60 % geht es weiter.', 'Die Wolkenbasis über dem Turm ist negativ. Was machen gleichartige Ladungen miteinander?'],
  einschlag: ['Lass den Aufwind wirken, bis 100 % erreicht sind, mit montiertem Blitzableiter. Danach startest du im Blatt die Zeitlupe.', 'Schau in der Zeitlupe zuerst auf die blauen Punkte, dann auf das Orange. Was landet im Boden, was bleibt oben in der Luft?'],
  groesse: ['Schieb jeden Regler dorthin, wo du die elektrische Stromstärke vermutest, und tipp dann auf „Auflösen“. Danebenliegen gehört dazu.', 'Ordne die drei Spannungen zu. Je weiter Plus und Minus auseinanderliegen, desto mehr Spannung braucht ein Funke.'],
  schnell: ['Schalte am Akku ein (Griff S oder im Blatt). Dann wechsle die Sicht: erst Elektronen, dann Energie.', 'Das weiße Elektron kriecht, und trotzdem leuchtet die Lampe sofort. Was machen alle Elektronen im Kreis zugleich?'],
  spannung: ['Stell das Messgerät auf V und tipp zwei Klemmen an: A–D, B–C, A–B und C–D. Jede Messung landet in der Tabelle.', 'Vergleiche in der Tabelle: Was ergeben Hinleitung, Lampe und Rückleitung zusammen? Wohin geht die Energie im Kabel?'],
  kabel: ['Probier die Kabel am Schild „Kabel wählen“ aus und miss jedes Mal an der Lampe (B–C). Die Vorgabe steht im Logbuch.', 'Wo wird je Elektron mehr Energie abgegeben, am dünnen oder am dicken Kabel? Und was bleibt dann für die Lampe?'],
  knoten: ['Schalte mindestens drei Geräte ein. Dann Messgerät auf A und nacheinander die Zuleitung und jeden Abzweig messen.', 'Addiere die Abzweige in deiner Tabelle und vergleiche mit der Zuleitung. Können Elektronen an der Verzweigung verschwinden?'],
  kennlinie: ['Wähl zuerst die Spalten U und I. Dann dreh das Netzgerät Schritt für Schritt weiter und nimm je Prüfling fünf Messpunkte auf.', 'Schau auf die Spalte R = U : I: Bleibt sie bei einem Prüfling gleich? Für die Rechnung hilft I = U : R.'],
  notstrom: ['Lass das Festlandkabel ausfallen und wähl Geräte für die Nacht. Der Balken zeigt, ob der Akku bis zum Morgen reicht. Das Funkgerät gehört dazu.', 'Denk an deinen Alltag: Was läuft bei dir zu Hause mit elektrischer Energie, ohne dass du es bemerkst?'] };
export const tipp = (id, st) => st === 0 ? TIPPS.vermuten : (TIPPS[id] || [])[st >= 2 ? 1 : 0] || TIPPS.vermuten;

/* Vermutungen vor der ersten Bedienung je Ort (Flou), drei etwa gleich lange Antworten; Rückblick ohne Urteil */
const rueck = (V, i, jetzt, r) => ['Rückblick: Du hast vermutet: „' + V.o[i] + '“ Jetzt hast du gesehen: ' + jetzt + (i === r ? ' Das passt zu deiner Vermutung.' : ' Viele vermuten zuerst wie du. Jetzt hast du es selbst geprüft.'), i === r];
export const VERM = {
  blitz: { frage: 'Was machen die Elektronen im Blitzableiter, wenn die Wolke unten negativ geladen ist?', o: ['Sie fließen nach oben zur Wolke.', 'Sie fließen nach unten in den Boden.', 'Sie bleiben genau, wo sie sind.'], r: 1,
    rueck: i => rueck(VERM.blitz, i, 'Die Elektronen werden von der negativen Wolkenbasis abgestoßen und wandern durch den Ableiter in den Fels. Die Spitze bleibt positiv geladen.', 1) },
  feuer: { frage: 'Gleich schaltest du das Leuchtfeuer ein. Wie lange braucht ein Elektron vom Akku bis zur Lampe?', o: ['Weniger als eine Sekunde.', 'Ungefähr eine Minute.', 'Mehrere Tage lang.'], r: 2,
    rueck: i => rueck(VERM.feuer, i, 'Ein Elektron braucht ' + M.tageText(M.driftZeit(M.turm(4).I, 4)) + ' für 45 m (bei 4 mm²). Die Lampe leuchtet trotzdem sofort, weil alle Elektronen im Kreis gleichzeitig losgehen.', 2) },
  haus: { frage: 'Im Wärterhaus hängen alle Geräte an einer Zuleitung. Wenn du ein Gerät mehr einschaltest: Was passiert mit der elektrischen Stromstärke in der Zuleitung?', o: ['Sie wird größer.', 'Sie bleibt gleich.', 'Sie wird kleiner.'], r: 0,
    rueck: i => rueck(VERM.haus, i, 'In der Zuleitung fließt die Summe aller Abzweige. Jedes Gerät mehr macht sie größer.', 0) } };

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const f = M.fmt, mit = M.mit;
const aStr = A => f(A, A < 1 ? 2 : A < 2 ? 1 : 0) + M.SP + 'mm²';

/* ---------- Diagramm als SVG */
export function plot(o) { const Wd = o.W || 400, Hd = o.H || 240, L = 50, R = 14, T = 22, Bt = 34;
  const X = x => L + x / o.xmax * (Wd - L - R), Y = y => Hd - Bt - y / o.ymax * (Hd - Bt - T);
  let s = '<svg class="dg" viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="' + esc(o.aria || 'Diagramm') + '">';
  for (let x = 0; x <= o.xmax + 1e-9; x += o.xs) s += '<line x1="' + X(x) + '" y1="' + Y(0) + '" x2="' + X(x) + '" y2="' + Y(o.ymax) + '" stroke="#ebe4dc"/><text x="' + X(x) + '" y="' + (Y(0) + 16) + '" text-anchor="middle" class="gt">' + f(x, o.xd || 0) + '</text>';
  for (let y = 0; y <= o.ymax + 1e-9; y += o.ys) s += '<line x1="' + X(0) + '" y1="' + Y(y) + '" x2="' + X(o.xmax) + '" y2="' + Y(y) + '" stroke="#ebe4dc"/><text x="' + (X(0) - 6) + '" y="' + (Y(y) + 4) + '" text-anchor="end" class="gt">' + f(y, o.yd || 0) + '</text>';
  s += '<line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(o.xmax) + '" y2="' + Y(0) + '" stroke="#3f3c38" stroke-width="2"/><line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(0) + '" y2="' + Y(o.ymax) + '" stroke="#3f3c38" stroke-width="2"/>';
  s += '<text x="' + (Wd - R) + '" y="' + (Hd - 4) + '" text-anchor="end" class="ax">' + esc(o.xl) + '</text><text x="6" y="14" class="ax">' + esc(o.yl) + '</text>';
  for (const r of o.reihen || []) { const P = r.pts; if (r.linie && P.length > 1) s += '<polyline fill="none" stroke="' + r.farbe + '" stroke-width="3" points="' + P.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + '"/>';
    for (const p of P) s += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="5" fill="' + r.farbe + '" stroke="#fff" stroke-width="1.5"/>';
    if (r.name && P.length) { const p = P[P.length - 1]; s += '<text x="' + Math.min(X(p[0]) + 8, Wd - R) + '" y="' + (Y(p[1]) - 8) + '" class="ax" fill="' + r.farbe + '" text-anchor="' + (X(p[0]) > Wd - 110 ? 'end' : 'start') + '">' + esc(r.name) + '</text>'; } }
  return s + '</svg>'; }

export function macheBlaetter(A) {
  const { Z, SP, sichern, erledigt, setz, AKT, bedien } = A;
  SP.a = SP.a || {}; const S = k => (SP.a[k] = SP.a[k] || {});
  const hash = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
  /* Erklärfrage: drei Antworten, Rückmeldung mit Begründung; ok() nur bei der richtigen */
  function frage(el, q, ok) { const d = document.createElement('div'); d.className = 'fq' + (q.alltag ? ' fv' : ''); const k0 = hash(q.q) % q.o.length, ord = q.o.map((_, i) => (i + k0) % q.o.length);
    d.innerHTML = '<p class="fq-t">' + q.q + '</p>' + ord.map(i => '<button type="button" class="fq-o" data-i="' + i + '">' + q.o[i] + '</button>').join('') + '<p class="fq-fb" hidden aria-live="polite"></p>';
    d.addEventListener('click', e => { const b = e.target.closest('.fq-o'); if (!b) return; const i = +b.dataset.i, r = i === q.r; d.querySelectorAll('.fq-o').forEach(x => x.classList.remove('r', 'f')); b.classList.add(r ? 'r' : 'f');
      const fb = d.querySelector('.fq-fb'); fb.hidden = false; fb.className = 'fq-fb ' + (r ? 'r' : 'f'); fb.textContent = q.fb[i]; if (r) ok?.(); }); el.appendChild(d); return d; }
  function zahl(el, o) { const d = document.createElement('div'); d.className = 'zf'; const id = 'z-' + o.key;
    d.innerHTML = '<label for="' + id + '">' + o.label + '</label><input id="' + id + '" inputmode="decimal" autocomplete="off"><span>' + o.einheit + '</span><button type="button" class="btn soft">Prüfen</button><p class="zf-fb" aria-live="polite" hidden></p>';
    const inp = d.querySelector('input'), fb = d.querySelector('.zf-fb'); const sp = o.sp;
    const zeig = (ok, t) => { fb.hidden = false; fb.className = 'zf-fb ' + (ok ? 'r' : 'f'); fb.textContent = t; d.classList.toggle('ok', ok); };
    if (sp && sp[o.key] != null) { inp.value = f(sp[o.key], o.d ?? 2); if (sp[o.key + '_ok']) zeig(true, o.ok(sp[o.key])); }
    const pruefe = () => { const v = M.lies(inp.value); if (!Number.isFinite(v)) { zeig(false, 'Gib eine Zahl ein, zum Beispiel 0,5.'); return; } const ok = o.pruef(v);
      if (sp) { sp[o.key] = v; sp[o.key + '_ok'] = ok ? 1 : 0; sichern(); } zeig(ok, ok ? o.ok(v) : o.no(v)); if (ok) o.dann?.(); };
    d.querySelector('button').onclick = pruefe; inp.onkeydown = e => { if (e.key === 'Enter') pruefe(); }; el.appendChild(d); return d; }
  const ziele = (el, liste) => { el.innerHTML = '<ul class="ziele">' + liste.map(([t, ok]) => '<li' + (ok ? ' class="ok"' : '') + '><span class="hk" aria-hidden="true"></span><span>' + t + (ok ? ' <i class="erl">erledigt</i>' : '') + '</span></li>').join('') + '</ul>'; };
  const toggle = (el, liste, aktiv, fn, aria) => { const t = document.createElement('div'); t.className = 'toggle'; if (aria) t.setAttribute('aria-label', aria); t.setAttribute('role', 'group');
    t.innerHTML = liste.map(([k, n]) => '<button type="button" data-k="' + k + '" aria-pressed="false">' + n + '</button>').join(''); el.appendChild(t);
    const sync = k => t.querySelectorAll('button').forEach(b => { const on = b.dataset.k === String(k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    t.onclick = e => { const b = e.target.closest('button'); if (b) fn(b.dataset.k); }; sync(aktiv); t.sync = sync; return t; };
  const regler = (el, o) => { const d = document.createElement('div'); d.className = 'sl'; d.innerHTML = '<div class="slt"><label for="' + o.id + '">' + o.label + '</label><b id="' + o.id + '-w"></b></div><input type="range" id="' + o.id + '" min="' + o.min + '" max="' + o.max + '" step="' + o.step + '" value="' + o.wert + '" data-art="rast" aria-label="' + o.label + '">';
    el.appendChild(d); const r = d.querySelector('input'); const w = () => setz(o.id + '-w', o.text(+r.value)); r.oninput = () => { o.fn(+r.value); w(); }; w(); window.SIM?.reglerIn?.(d); d.setze = v => { r.value = v; w(); }; return d; };
  const knopf = (el, t, fn, cls = 'btn') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; b.onclick = fn; el.appendChild(b); return b; };
  const div = (el, cls, html = '') => { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; el.appendChild(d); return d; };
  const takt = () => { let t = 0; return dt => { t += dt; if (t < 0.1) return false; t = 0; return true; }; };
  /* Logbuch des Leuchtturms: sachlich, aufklappbar, in derselben Schrift wie das Blatt (keine Papier-Optik) */
  const logbuch = (el, titel, saetze) => div(el, '', '<details class="logbuch"><summary>Logbuch · ' + titel + '</summary>' + saetze.map(s => '<p>' + s + '</p>').join('') + '</details>');
  /* Vielfachmessgerät als 2D-Gerät: Drehschalter, große LCD-Anzeige, Dezimalkomma */
  function messgeraet(el, ort, o) { const me = () => (ort === 'feuer' ? Z.turm : Z.haus).mess;
    const g = A.OR.messgeraet(el, { name: 'Vielfachmessgerät', modi: o.modi, modus: me().modus, wahl: k => { AKT.messModus(ort, k); o.neu?.(); } });
    const unter = div(el, ''); return { d: g.el, dreh: g.dreh, unter, setze: (z, h) => { g.setze(z, h); A.messSzene?.(z[0] ? z.map(r => r.zeichen + ' = ' + r.wert + M.SP + r.einheit).join(' · ') : ''); } }; }
  const zeile = (groesse, zeichen, wert, einheit, einheitLang, wo, bedeutung) => ({ groesse, zeichen, wert, einheit, einheitLang, wo, bedeutung });
  const sichtWahl = (el, ort) => { const t = toggle(el, [['keine', 'Keine Sicht'], ['elektronen', 'Elektronen'], ['energie', 'Energie']], Z.sicht.elektronen ? 'elektronen' : Z.sicht.energie ? 'energie' : 'keine',
      k => { AKT.sicht('elektronen', k === 'elektronen'); AKT.sicht('energie', k === 'energie'); if (k !== 'keine') AKT.sicht(k, true); t.sync(k); }, 'Sicht'); t.classList.add('st-tabs', 'sicht-w'); return t; };
  const leg = html => '<div class="leg">' + html + '</div>';
  /* Schaltskizze der Werkbank: Netzgerät, Prüfling (Lampe oder Widerstand), Amperemeter in Reihe, Voltmeter parallel zum Prüfling */
  const skizze = p => { const ink = '#3f3c38', T = (x, y, t, o = '') => '<text x="' + x + '" y="' + y + '" font-size="13" font-weight="700" ' + (o.includes('fill=') ? '' : 'fill="' + ink + '" ') + (o.includes('text-anchor') ? '' : 'text-anchor="middle" ') + o + '>' + t + '</text>';
    const L = (x1, y1, x2, y2, c = ink, w = 2.5) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    const mess = (x, y, b) => '<circle cx="' + x + '" cy="' + y + '" r="13" fill="#f8f4ef" stroke="#7558cc" stroke-width="2.5"/>' + T(x, y + 5, b, 'fill="#7558cc"');
    const pr = p === 'lampe' ? '<circle cx="150" cy="30" r="13" fill="#fff6c9" stroke="' + ink + '" stroke-width="2.5"/>' + L(141, 21, 159, 39, ink, 2) + L(141, 39, 159, 21, ink, 2)
      : '<rect x="130" y="22" width="40" height="16" rx="2" fill="#f8f4ef" stroke="' + ink + '" stroke-width="2.5"/>';
    return '<svg viewBox="0 0 300 160" role="img" aria-label="Schaltskizze: Netzgerät, ' + (p === 'lampe' ? 'Reservelampe' : 'Drahtwendel') + ', Amperemeter in Reihe, Voltmeter parallel zum Prüfling" style="width:100%;max-width:340px;display:block">'
      + L(40, 30, 40, 68, '#de5a3c') + L(40, 30, p === 'lampe' ? 137 : 130, 30, '#de5a3c') + L(p === 'lampe' ? 163 : 170, 30, 260, 30) + L(260, 30, 260, 67) + L(260, 93, 260, 135, '#4a97f2') + L(260, 135, 40, 135, '#4a97f2') + L(40, 135, 40, 84, '#4a97f2')
      + L(24, 70, 56, 70, ink, 2.5) + L(32, 82, 48, 82, ink, 6) + T(14, 66, '+', 'fill="#de5a3c"') + T(14, 90, '−', 'fill="#4a97f2"') + T(50, 114, 'Netzgerät', 'text-anchor="start"')
      + pr + T(150, 16, p === 'lampe' ? 'Lampe' : 'Drahtwendel')
      + L(112, 30, 112, 80) + L(112, 80, 137, 80) + L(188, 30, 188, 80) + L(163, 80, 188, 80) + mess(150, 80, 'V') + '<circle cx="112" cy="30" r="3.5" fill="' + ink + '"/><circle cx="188" cy="30" r="3.5" fill="' + ink + '"/>'
      + mess(260, 80, 'A') + T(150, 155, 'Amperemeter in Reihe, Voltmeter parallel') + '</svg>'; };
  const LEG_EL = '<span><i style="background:#4a97f2;border-radius:50%;width:10px;height:10px"></i>Elektron (Modell)</span>';
  const LEG_EN = '<span><i style="background:#ff9f1c"></i>elektrisch</span><span><i style="background:#ffd457"></i>Licht</span><span><i style="background:#d63e3e"></i>thermisch</span>';

  /* =================================================================== Blitzableiter (Teil 1) */
  const blitz = { titel: 'Blitzableiter', baue(el) { const a = S('blitz'); const B = Z.blitz;
    el.innerHTML = '<p class="st-p">Über dem Meer steht die Gewitterwolke, ihr Aufwind trennt Ladungen: oben Plus, unten Minus. Auf dem Turm sitzt die Fangstange. Ein Kupferband führt von ihr außen am Turm hinunter bis in den Fels.</p>';
    const sl = toggle(el, [['an', 'Ladungen zeigen'], ['aus', 'Ladungen aus']], Z.sicht.ladungen ? 'an' : 'aus', k => { Z.sicht.ladungen = k === 'an'; sl.sync(k); }, 'Sicht Ladungen'); sl.classList.add('st-tabs');
    div(el, '', leg('<span><i style="background:#de5a3c;border-radius:50%;width:12px;height:12px"></i>Plus</span><span><i style="background:#4a97f2;border-radius:50%;width:12px;height:12px"></i>Minus und Elektronen</span><span>Modell: In echt sieht man das nicht.</span>'));
    /* --- Auftrag 1 */
    const s1 = div(el, ''); s1.innerHTML = '<h3 class="schritt" id="sp-laden">Auftrag 1 · Ladung trennen</h3>';
    const row = div(s1, 'row'); const halt = knopf(row, 'Aufwind (gedrückt halten)', () => {}); halt.classList.add('halt');
    const an = v => { if (v && SP.v.blitz == null) { bedien('blitz', () => {}); return; } AKT.aufwind(v ? 1 : 0); halt.classList.toggle('on', !!v); };
    halt.addEventListener('pointerdown', e => { e.preventDefault(); an(true); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => halt.addEventListener(ev, () => { if (B.aufwind) an(false); }));
    halt.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); an(!B.aufwind); } }); halt.onclick = null;
    div(s1, 'lcd-w', '<div class="lcdg"><span>Ladung getrennt</span><b id="bl-q">0 %</b></div><div class="lcdg"><span>Aufwind</span><b id="bl-w">ruhig</b></div>');
    div(s1, 'mini', 'Steigt die Ladung, wird auch der Wind stärker: Die Wellen werden höher.');
    const z1 = div(s1, ''), f1 = div(s1, '');
    /* --- Auftrag 2 */
    const s2 = div(el, ''); s2.innerHTML = '<h3 class="schritt" id="sp-einschlag">Auftrag 2 · Der Blitz schlägt ein</h3><p class="mini">Bei 100 % schlägt der Blitz ein. Er ist nur etwa 100 m entfernt: Der Donner kommt fast gleichzeitig. Bei einem Gewitter in 3 km Abstand hörst du ihn erst nach ' + mit(M.donnerVerzoegerung(3), 0, 's') + '.</p>';
    const row2 = div(s2, 'row'); const abK = knopf(row2, '', () => bedien('blitz', () => { AKT.ableiter(!B.ableiter); sync(); }), 'btn soft');
    const repK = knopf(row2, 'Lampe reparieren', () => { AKT.reparieren(); sync(); }, 'btn soft');
    const zlK = knopf(row2, 'Blitz noch einmal ansehen (Zeitlupe)', () => { AKT.zeitlupe(); sync(); }); zlK.classList.add('zlk');
    const zlT = div(s2, 'vm'); const z2 = div(s2, ''), f2 = div(s2, '');
    /* --- Auftrag 3 */
    const s3 = div(el, ''); s3.innerHTML = '<h3 class="schritt" id="sp-groesse">Auftrag 3 · Wie stark ist ein Blitz?</h3><p class="mini">Schätze die elektrische Stromstärke I. Die Skala springt bei jedem Strich um das Zehnfache.</p>';
    const rund = x => x >= 100 ? Math.round(x / Math.pow(10, Math.floor(Math.log10(x)) - 1)) * Math.pow(10, Math.floor(Math.log10(x)) - 1) : Math.round(x);
    const sch = a.schaetz = a.schaetz || { lampe: 2, sicherung: 2, blitz: 2 };   /* Zehnerpotenzen */
    const skala = div(s3, 'skala'); const rg = {};
    for (const m of M.MARKER()) rg[m.id] = regler(skala, { id: 'gs-' + m.id, label: m.name, min: 0, max: 6, step: 0.1, wert: sch[m.id], text: v => 'etwa ' + mit(rund(Math.pow(10, v)), 0, 'A'), fn: v => { sch[m.id] = v; sichern(); } });
    div(s3, 'skm', [0, 1, 2, 3, 4, 5, 6].map(k => '<span style="left:' + (k / 6 * 100) + '%">' + (k === 0 ? '1' : k === 3 ? '1 000' : k === 6 ? '10⁶' : '') + '</span>').join(''));
    const aufK = knopf(div(s3, 'row'), 'Auflösen', () => { a.aufgeloest = 1; sichern(); aufl(); check3(); });
    const aufE = div(s3, '');
    div(s3, 'mini', 'Zweiter Schritt: Tipp links eine Quelle an, dann rechts ihre Spannung U.');
    a.zu = a.zu || {}; const zuo = div(s3, 'zuo'); let gewaehlt = null;
    const SPG = M.SPANNUNGEN, WERTE = [SPG[2].wert, SPG[0].wert, SPG[1].wert];
    const zuoZeichnen = () => { zuo.innerHTML = '<div class="zuo-l">' + SPG.map(s => '<button type="button" class="vn-w-b' + (gewaehlt === s.id ? ' on' : '') + '" data-q="' + s.id + '">' + s.name + (a.zu[s.id] ? '<small>' + a.zu[s.id] + '</small>' : '') + '</button>').join('') + '</div><div class="zuo-r">' + WERTE.map(w => '<button type="button" class="vn-w-b" data-w="' + w + '">' + w + '</button>').join('') + '</div>'
      + (Object.keys(a.zu).length === 3 ? '<p class="fq-fb ' + (SPG.every(s => a.zu[s.id] === s.wert) ? 'r">Alle drei passen. Der Akku hat 24 V, die Steckdose 230 V, zwischen Wolke und Meer liegen mehrere Millionen Volt.' : 'f">Noch nicht alle passen. Tipp: Je größer die Entfernung zwischen Plus und Minus, desto mehr Spannung braucht es für einen Funken. Ändere die Zuordnung, wenn du magst.') + '</p>' : ''); };
    zuo.onclick = e => { const q = e.target.closest('[data-q]'), w = e.target.closest('[data-w]'); if (q) gewaehlt = q.dataset.q; if (w && gewaehlt) { a.zu[gewaehlt] = w.dataset.w; gewaehlt = null; sichern(); check3(); } zuoZeichnen(); };
    const aufl = () => { if (!a.aufgeloest) { aufE.innerHTML = ''; return; } const R = M.schaetzRueck(Object.fromEntries(Object.entries(sch).map(([k, v]) => [k, Math.pow(10, v)])));
      aufE.innerHTML = '<table class="tab2"><tr><th>Was</th><th>geschätzt</th><th>Modell und Quelle</th></tr>' + R.map(r => '<tr><td>' + r.name + '</td><td>' + mit(rund(r.schaetz), 0, 'A') + '</td><td>' + mit(r.id === 'lampe' ? M.r1(r.wert) : r.wert, r.id === 'lampe' ? 1 : 0, 'A') + '<br><small>' + { groesse: 'Größenordnung getroffen', richtung: 'Richtung getroffen', weit: 'Der echte Wert liegt woanders. Merk ihn dir.' }[r.urteil] + '</small></td></tr>').join('') + '</table>'
        + '<p class="mini">Spitzen beim Blitz: ' + ZAHLEN.blitzImax.anzeige + '. Ein Blitz dauert dafür nur ' + ZAHLEN.blitzDauer.anzeige + '. Die Sicherung im Haus ist für höchstens ' + mit(M.SICHERUNG, 0, 'A') + ' gebaut.</p>'; };
    const check3 = () => { if (a.aufgeloest && Object.keys(a.zu).length === 3 && !SP.erl.groesse) erledigt('groesse'); zeichne(); };
    /* --- Logbuch */
    logbuch(el, 'Blitzschutz', ['Die Fangstange ist der höchste Punkt der Insel. Der Blitz trifft sie zuerst.', 'Das Kupferband (Ableiter) führt die Elektronen außen am Turm vorbei in den Fels (Erder). So fließen sie nicht durch die Lampe und nicht durch Menschen.', 'Gleichartig geladene Körper stoßen sich ab, unterschiedlich geladene ziehen sich an.', 'Faustregel: 3 s zwischen Blitz und Donner heißen etwa 1 km Abstand.']);
    const zeichne = () => { ziele(z1, [['Ladung getrennt: mindestens 60 %', !!a.q60], ['Erklären', !!SP.erl.laden]]);
      f1.innerHTML = ''; if (a.q60 && !SP.erl.laden) frage(f1, { q: 'Was passiert mit den Elektronen in der Turmspitze, wenn die Wolkenbasis darüber negativ geladen ist?', o: ['Die negative Wolkenbasis stößt sie ab, sie wandern durch den Ableiter nach unten.', 'Das Plus oben in der Wolke zieht sie an, sie steigen deshalb nach oben auf.', 'Sie fallen wegen ihrer Gewichtskraft durch den Ableiter nach unten in den Fels.'], r: 0,
        fb: ['Genau. Gleichartig geladene Körper stoßen sich ab. Zurück bleibt eine positive Spitze, die von der Wolkenbasis angezogen wird.', 'Das Plus oben in der Wolke ist weit weg. Viel näher ist die negative Wolkenbasis direkt über dem Turm. Sie stößt die Elektronen ab.', 'Die Gewichtskraft auf ein Elektron ist winzig. Hier wirkt eine viel größere Kraft: die zwischen geladenen Körpern.'] }, () => erledigt('laden'));
      if (SP.erl.laden) div(f1, 'merk', 'Erledigt. Gleichartige Ladungen stoßen sich ab, unterschiedliche ziehen sich an.');
      ziele(z2, [['Mit Blitzableiter: Blitz schlägt ein', !!a.einMit], ['Zeitlupe angesehen', !!a.zl], ['Erklären', !!SP.erl.einschlag]]);
      f2.innerHTML = ''; if (a.einMit && a.zl && !SP.erl.einschlag) frage(f2, { q: 'Was fließt durch den Blitzableiter in den Boden, und was bleibt oben als Licht und Wärme?', o: ['Die Elektronen fließen in den Boden. Die Energie wird vor allem im Blitzkanal an die Luft übertragen.', 'Die Energie fließt mit den Elektronen in den Boden. Oben leuchtet nur die heiße Luft nach.', 'Der Strom wird im Kanal verbraucht. Im Boden kommen kaum noch Elektronen an.'], r: 0,
        fb: ['Genau. Elektronenstrom und Energiestrom sind zwei verschiedene Dinge. Die Elektronen gehen nicht verloren, die Energie wird übertragen.', 'Der größte Teil der Energie wird schon im Blitzkanal übertragen: zu Licht, Schall und innerer Energie der Luft. Die Elektronen fließen weiter in den Boden.', '„Strom wird verbraucht“ sagt man im Alltag. In der Physik: Alle Elektronen kommen im Boden an, die Energie wird im Kanal übertragen.'], alltag: true }, () => erledigt('einschlag'));
      if (SP.erl.einschlag) div(f2, 'merk', 'Erledigt. Elektronenstrom: durch Kanal und Ableiter in den Boden. Energiestrom: im Kanal an Luft und Umgebung (Licht, Schall, innere Energie).');
      aufK.disabled = !!a.aufgeloest; aufl(); zuoZeichnen(); };
    const sync = () => { abK.textContent = B.ableiter ? 'Blitzableiter abmontieren' : 'Blitzableiter anbauen'; repK.hidden = !B.beschaedigt; zlK.disabled = !A.einschlagDa || !!B.zeitlupe;
      zlT.innerHTML = '<b>Zustand</b>Blitzableiter ' + (B.ableiter ? 'montiert' : 'abmontiert') + '. Leuchtfeuer ' + (B.beschaedigt ? 'beschädigt (Logbuch: Lampe beschädigt).' : 'in Ordnung.'); };
    A.einschlagFertig = mitAbl => { A.einschlagDa = true; if (mitAbl && !a.einMit) { a.einMit = 1; sichern(); } A.notiz?.(mitAbl ? 'Eingeschlagen: Der Blitz traf die Fangstange, die Elektronen flossen durch den Ableiter in den Fels. Die Zeitlupe zeigt es genauer.' : 'Ohne Ableiter traf der Blitz die Laterne. Die Lampe ist beschädigt.'); if (A.offen === 'blitz') { sync(); zeichne(); } };
    A.zeitlupeFertig = () => { if (!a.zl) { a.zl = 1; sichern(); } if (A.offen === 'blitz') { sync(); zeichne(); } };
    sync(); zeichne(); const tk = takt(); let qAlt = -1;
    this.neu = sync; this.springe = id => A.fokus?.(id);
    this.weg = () => { if (B.aufwind) AKT.aufwind(0); };
    return dt => { if (!tk(dt)) return; const q = M.ladungAnzeige(B.q); setz('bl-q', q + M.SP + '%'); setz('bl-w', B.aufwind ? 'stark' : 'ruhig'); halt.classList.toggle('on', !!B.aufwind);
      if (q >= 60 && !a.q60) { a.q60 = 1; sichern(); A.rueckblick('blitz'); zeichne(); }
      const zl = B.zeitlupe; zlK.disabled = !A.einschlagDa || !!zl; if (zl) zlT.innerHTML = zl.phase === 'el' ? '<b>Zeitlupe · Elektronen</b>Elektronen (blau) strömen aus der Wolkenbasis durch den Kanal, ' + (zl.ableiter ? 'durch den Ableiter in den Fels.' : 'in die Laterne.') + ' Echt dauert das nur ' + ZAHLEN.blitzDauer.anzeige + '.'
        : '<b>Zeitlupe · Energie</b>Die Energie (orange) wird im Blitzkanal übertragen: zu Licht (gelb), Schall und innerer Energie der Luft (rot). Die Luft wird sehr heiß.';
      else if (qAlt !== -2) { sync(); } qAlt = zl ? -1 : -2; }; } };

  /* =================================================================== Leuchtfeuer (Teil 2) */
  const feuer = { titel: 'Leuchtfeuer im Schnitt', baue(el) { const a = S('feuer'); a.u = a.u || {}; const T = Z.turm;
    if (!SP.erl.schnell && !a.ein && !a.wartung) { a.wartung = 1; sichern(); AKT.schalter(false); }
    el.innerHTML = '<p class="st-p">Die halbe Turmwand ist weg. Unten steht der Akku (' + mit(M.U0, 0, 'V') + '), oben in der Laterne die Lampe. Zwei Kabel verbinden sie: die Hinleitung (kupferbraun, Schild „Hin“) und die Rückleitung (grau, Schild „Rück“), je ' + mit(M.L, 0, 'm') + ' lang.</p>';
    div(el, 'wl', 'Kamera'); const kam = toggle(el, [['feuer', 'Ganzer Turm'], ['feuerUnten', 'Akku unten'], ['feuerOben', 'Lampe oben']], 'feuer', k => { A.geheZu('feuer', undefined, k); kam.sync(k); }, 'Kamera'); kam.classList.add('st-tabs');
    div(el, 'wl', 'Akku'); const sw = toggle(el, [['an', 'Ein'], ['aus', 'Aus']], T.an ? 'an' : 'aus', k => bedien('feuer', () => { AKT.schalter(k === 'an'); if (k === 'an' && !a.ein) { a.ein = 1; sichern(); A.markWeg = 0; } sw.sync(k); zeichne(); }), 'Schalter am Akku');
    div(el, 'wl', 'Kabel (Querschnitt)'); const qs = toggle(el, M.QS.map(x => [x, aStr(x)]), T.A, k => bedien('feuer', () => { AKT.querschnitt(+k); qs.sync(k); zeichne(); }), 'Kabelquerschnitt');
    div(el, 'wl', 'Sicht'); const st = sichtWahl(el, 'feuer');
    const film = div(el, 'mini'); div(el, '', leg(LEG_EL + LEG_EN)); div(el, 'mini', 'Elektronen im Kreis: vom Minuspol (D) die Rückleitung hinauf, durch die Lampe, die Hinleitung hinunter zum Pluspol (A) und im Akku zurück. In beiden Leitungen gleich viele, in entgegengesetzter Richtung.');
    const mg = messgeraet(el, 'feuer', { modi: [['V', 'V · Spannung'], ['A', 'A · el. Stromstärke'], ['aus', 'aus']], neu: () => zeichne() });
    const paare = div(mg.unter, ''); const tab = div(el, ''), skizze = div(el, ''), leist = div(el, '');
    const s4 = div(el, ''), s5 = div(el, ''), s6 = div(el, '');
    logbuch(el, 'Leuchtfeuer', ['Wartung: Vor Arbeiten am Turm wird das Leuchtfeuer am Akku ausgeschaltet.', 'Messen der Spannung: Das Messgerät auf V stellen, dann die zwei Messspitzen an zwei Klemmen halten (antippen).', 'Messen der elektrischen Stromstärke: Das Messgerät auf A stellen. Es sitzt dann in der Leitung, alle Elektronen fließen hindurch.', 'Vorgabe: An der Lampe müssen mindestens ' + mit(M.VORGABE, 0, 'V') + ' ankommen, sonst ist das Feuer auf See zu schwach.', 'Die Lampe ist eine Halogenlampe (eine Glühlampe). Sie hat ' + mit(M.U0, 0, 'V') + ' und ' + mit(100, 0, 'J/s') + ' (= 100 W) auf dem Typenschild.']);
    const wert = () => { const me = T.mess; if (me.modus === 'V') { if (me.p.length < 2) return ['–', me.p.length ? 'Spitze an ' + me.p[0] + ', zweite Klemme antippen' : 'Klemmen antippen (A, B, C, D)']; return [mit(M.spannung(T.A, T.an, me.p[0], me.p[1]), 1, 'V'), 'zwischen ' + me.p[0] + ' und ' + me.p[1]]; }
      if (me.modus === 'A') return [mit(T.an ? M.r2(M.turm(T.A).I) : 0, 2, 'A'), STELLE[me.stelle] || STELLE.hin]; return ['', 'Messgerät aus']; };
    const STELLE = { hin: 'Hinleitung (vor der Lampe)', rueck: 'Rückleitung (hinter der Lampe)', akku: 'am Akku' };
    const BED_V = { AD: 'Spannung am Akku: so viel Energie kann der Akku jedem Elektron mitgeben.', BC: 'Spannung an der Lampe: so viel Energie gibt jedes Elektron dort ab.',
      AB: 'Spannung an der Hinleitung: so viel Energie gibt jedes Elektron im Kabel ab. Das Kabel wird warm.', CD: 'Spannung an der Rückleitung: so viel Energie gibt jedes Elektron im Kabel ab. Das Kabel wird warm.' };
    const anzeige = () => { const me = T.mess;
      if (me.modus === 'V') { if (me.p.length < 2) return [[], me.p.length ? 'Spitze an ' + me.p[0] + ', jetzt die zweite Klemme antippen.' : 'Zwei Klemmen antippen (A, B, C, D).'];
        const k = me.p.slice().sort().join(''), u = M.spannung(T.A, T.an, me.p[0], me.p[1]);
        return [[zeile('Spannung', 'U', f(u, 1), 'V', 'in Volt', 'zwischen ' + me.p[0] + ' und ' + me.p[1], T.an ? (BED_V[k] || 'Spannung zwischen ' + me.p[0] + ' und ' + me.p[1] + ': so viel Energie gibt jedes Elektron auf diesem Stück zusammen ab.') : 'Der Akku ist aus: Kein Elektron fließt, nirgends wird Energie abgegeben.')]]; }
      if (me.modus === 'A') return [[zeile('Elektrische Stromstärke', 'I', f(T.an ? M.r2(M.turm(T.A).I) : 0, 2), 'A', 'in Ampere', STELLE[me.stelle] || STELLE.hin, T.an ? 'Elektrische Stromstärke: so viele Elektronen fließen jede Sekunde durch diese Stelle des Kreises.' : 'Der Akku ist aus: Es fließen keine Elektronen.')]];
      return [[], 'Messgerät aus. Stell den Drehschalter auf V oder A.']; };
    const zeichne = () => { const me = T.mess, an = T.an, ta = M.turmAnzeige(T.A, an);
      paare.innerHTML = me.modus === 'V' ? '<div class="toggle mm-p" role="group" aria-label="Messspitzen">' + [['A', 'D', 'Akku'], ['B', 'C', 'Lampe'], ['A', 'B', 'Hinleitung'], ['C', 'D', 'Rückleitung']].map(([p, q, n]) => '<button type="button" data-p="' + p + q + '"' + (me.p.join('') === p + q ? ' class="on"' : '') + '>' + p + '–' + q + ' · ' + n + '</button>').join('') + '</div>'
        : me.modus === 'A' ? '<div class="toggle mm-p" role="group" aria-label="Messstelle">' + Object.entries(STELLE).map(([k, n]) => '<button type="button" data-s="' + k + '"' + ((me.stelle || 'hin') === k ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div><p class="mini">Das Messgerät sitzt in der Leitung (lila Kasten in der Szene). Alle Elektronen fließen hindurch.</p>'
          + (a.ist && Object.keys(a.ist).length ? '<table class="tab2" aria-label="Messtabelle elektrische Stromstärke"><tr><th>Messstelle</th><th>I</th></tr>' + Object.entries(STELLE).filter(([k]) => a.ist[k] != null).map(([k, n]) => '<tr><td>' + n + '</td><td>' + mit(a.ist[k], 2, 'A') + '</td></tr>').join('') + '</table>' : '') : '';
      paare.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { AKT.paar(b.dataset.p[0], b.dataset.p[1]); zeichne(); });
      paare.querySelectorAll('[data-s]').forEach(b => b.onclick = () => bedien('feuer', () => { AKT.turmStelle(b.dataset.s); zeichne(); }));
      if (me.modus === 'V' && me.p.length === 2 && an) { const k = me.p.slice().sort().join(''); const kk = { AD: 'AD', BC: 'BC', AB: 'AB', CD: 'CD' }[k]; if (kk) { a.u[T.A] = a.u[T.A] || {}; if (a.u[T.A][kk] == null) { a.u[T.A][kk] = M.spannung(T.A, an, k[0], k[1]); sichern(); } } }
      if (me.modus === 'A' && an) { a.i = a.i || {}; a.ist = a.ist || {}; const st = me.stelle || 'hin', iw = M.r2(M.turm(T.A).I); if (a.i[T.A] == null || a.ist[st] !== iw) { a.i[T.A] = iw; a.ist[st] = iw; sichern(); } }
      const u = a.u[T.A] || {}; const z = (k, n) => '<tr><td>' + n + '</td><td>' + k[0] + '–' + k[1] + '</td><td class="r">' + (u[k] != null ? mit(u[k], 1, 'V') : '–') + '</td></tr>';
      tab.innerHTML = '<table class="vt" aria-label="Messtabelle Spannung"><tr><th>Bei ' + aStr(T.A) + '</th><th>Klemmen</th><th>U</th></tr>' + z('AD', 'Akku') + z('BC', 'Lampe') + z('AB', 'Hinleitung') + z('CD', 'Rückleitung')
        + (PRUEF.spannungAlle(u) ? '<tr class="sum"><td colspan="2">Hin + Lampe + Rück</td><td class="r">' + mit(M.r1(u.AB + u.BC + u.CD), 1, 'V') + '</td></tr>' : '') + '</table>'
        + (PRUEF.spannungAlle(u) ? '<p class="mini">Maschenregel: Die Spannungen an Hinleitung, Lampe und Rückleitung ergeben zusammen die Spannung des Akkus.</p>' : '');
      skizze.innerHTML = skizzeSvg(me);
      const t = M.turm(T.A); leist.innerHTML = an ? '<div class="wl">Energiestromstärke P</div><div class="egk"><div><span>Lampe</span><b>P = ' + mit(Math.round(t.PL), 0, 'J/s') + '</b><small>(= ' + mit(Math.round(t.PL), 0, 'W') + ')</small></div><div><span>beide Kabel</span><b>' + mit(M.r1(t.PK), 1, 'J/s') + '</b><small>(= ' + mit(M.r1(t.PK), 1, 'W') + '), werden warm</small></div><div><span>Akku gibt ab</span><b>' + mit(Math.round(t.P0), 0, 'J/s') + '</b><small>P = U · I</small></div></div>' : '<p class="mini">Das Leuchtfeuer ist aus. Schalte es am Akku ein.</p>';
      /* Auftrag 4 */
      s4.innerHTML = '<h3 class="schritt" id="sp-schnell">Auftrag 4 · Wer ist schneller: Elektronen oder Energie?</h3><p class="mini">Zusatz: Stell das Messgerät auf A und miss vor und hinter der Lampe.</p>'; const z4 = div(s4, '');
      ziele(z4, [['Am Akku einschalten', !!a.ein], ['Sicht Elektronen angesehen', !!a.sEl], ['Sicht Energie angesehen', !!a.sEn], ['Erklären', !!SP.erl.schnell]]);
      if (a.ein && a.sEl && a.sEn && !SP.erl.schnell) { if (!a.f4) frage(s4, { q: 'Warum leuchtet die Lampe sofort, obwohl ein Elektron Tage bis zur Lampe braucht?', o: ['Im ganzen Kreis setzen sich alle Elektronen zugleich in Bewegung, auch die in der Lampe.', 'Ein paar Elektronen sind sehr schnell und erreichen die Lampe in weniger als einer Sekunde.', 'In der Lampe sind Elektronen gespeichert, die beim Einschalten sofort leuchten.'], r: 0,
          fb: ['Genau. Wie in einem Schlauch voller Wasser: Drückt man vorn, kommt hinten sofort Wasser heraus. Die Energie ist sofort da, die Elektronen bleiben langsam.', 'Alle Elektronen sind gleich langsam. Schau auf das markierte Elektron: Es kriecht. Trotzdem setzen sich alle im ganzen Kreis gleichzeitig in Bewegung.', 'Elektronen leuchten nicht und werden nicht verbraucht. Die Energie kommt vom Akku. Sie wird sofort übertragen, weil sich alle Elektronen gleichzeitig bewegen.'] }, () => { a.f4 = 1; sichern(); fertig4(); });
        if (a.f4) frage(s4, { q: 'Ein Satz aus dem Alltag: „Die Lampe verbraucht Strom.“ Was passt in der Physik?', alltag: true, o: ['Die Elektronen kommen alle zurück zum Akku. Übertragen wird Energie.', 'Die Lampe verbraucht Elektronen, deshalb ist der Akku irgendwann leer.', 'Hinter der Lampe fließen weniger Elektronen als davor.'], r: 0,
          fb: ['Genau. Im Alltag sagt man „Strom wird verbraucht“. Fachlich: Die Elektronen fließen im Kreis, die Lampe wandelt elektrische Energie in Licht und thermische Energie um.', 'Kein Elektron verschwindet in der Lampe. Ein Akku ist leer, wenn er keine Energie mehr übertragen kann.', 'Vor und hinter der Lampe ist die elektrische Stromstärke gleich. Prüf es mit dem Messgerät auf A: Hinleitung und Rückleitung.'] }, () => erledigt('schnell')); }
      if (SP.erl.schnell) div(s4, 'merk', 'Erledigt. Die Elektronen sind langsam, aber alle bewegen sich gleichzeitig. Deshalb kommt die Energie sofort an.');
      /* Auftrag 5 */
      s5.innerHTML = '<h3 class="schritt" id="sp-spannung">Auftrag 5 · Spannung messen</h3><p class="mini">Die Spannung des Akkus sagt, wie viel Energie er jedem Elektron mitgeben <b>kann</b> (übertragbar). Die Spannung an Lampe oder Kabel sagt, wie viel Energie dort je Elektron <b>abgegeben wird</b> (übertragen).</p>';
      const alle = Object.entries(a.u).find(([, v]) => PRUEF.spannungAlle(v)); const z5 = div(s5, '');
      ziele(z5, [['Vier Spannungen gemessen (' + Math.max(0, ...Object.values(a.u).map(v => Object.keys(v).length)) + ' von 4)', !!alle], ['Erklären', !!SP.erl.spannung]]);
      if (alle && !SP.erl.spannung) frage(s5, { q: 'Am Akku misst du ' + mit(M.U0, 1, 'V') + ', an der Lampe weniger. Wo bleibt die Energie, die nicht an der Lampe ankommt?', o: ['Sie wird an die Kabel übertragen. Die Kabel werden warm.', 'Sie bleibt im Akku, weil die Lampe sie nicht annimmt.', 'Sie wird im Kabel verbraucht und ist danach ganz weg.'], r: 0,
        fb: ['Genau. An Hin- und Rückleitung wird je Elektron etwas Energie abgegeben. Zusammen mit der Lampe ergibt das die Spannung des Akkus.', 'Der Akku gibt jedem Elektron die volle übertragbare Energie mit. Ein Teil davon wird schon in den Kabeln abgegeben.', 'Energie wird nicht verbraucht. Sie wird an die Kabel übertragen und ist dann thermische Energie: Die Kabel werden etwas wärmer.'] }, () => erledigt('spannung'));
      if (SP.erl.spannung) div(s5, 'merk', 'Erledigt. U(Hin) + U(Lampe) + U(Rück) = U(Akku). Das ist die Maschenregel.');
      /* Auftrag 6 */
      s6.innerHTML = '<h3 class="schritt" id="sp-kabel">Auftrag 6 · Das Leuchtfeuer muss hell brennen</h3><p class="mini">Logbuch-Vorgabe: An der Lampe müssen mindestens ' + mit(M.VORGABE, 0, 'V') + ' ankommen. Wechsle das Kabel und miss an der Lampe (B–C).</p>';
      const tabK = M.QS.filter(x => a.u[x]?.BC != null || a.i?.[x] != null); if (tabK.length) s6.insertAdjacentHTML('beforeend', '<table class="tab2"><tr><th>Kabel</th><th>U an der Lampe</th><th>I</th></tr>' + tabK.map(x => '<tr><td>' + aStr(x) + '</td><td>' + (a.u[x]?.BC != null ? mit(a.u[x].BC, 1, 'V') : '–') + '</td><td>' + (a.i?.[x] != null ? mit(a.i[x], 2, 'A') : '–') + '</td></tr>').join('') + '</table>');
      const ok6 = PRUEF.kabel(4, a.u[4]?.BC ?? 0); const z6 = div(s6, '');
      ziele(z6, [['Kabel mit 4 mm² eingebaut', T.A === 4 || ok6], ['An der Lampe mindestens ' + mit(M.VORGABE, 1, 'V') + ' gemessen', ok6], ['Erklären', !!SP.erl.kabel]]);
      if (ok6 && !SP.erl.kabel) frage(s6, { q: 'Warum wird das Licht mit dem dünnen Kabel schwächer?', o: ['Am dünnen Kabel wird je Elektron mehr Energie abgegeben, für die Lampe bleibt weniger.', 'Mit dem dünnen Kabel kommen weniger Elektronen an der Lampe an als mit dem dicken.', 'Das dünne Kabel lässt nur 20 V durch, der Rest der Spannung bleibt im Akku.'], r: 0,
        fb: ['Genau. Das dünne Kabel hat einen größeren Widerstandswert. Je Elektron wird dort mehr Energie abgegeben, an der Lampe kommt weniger an.', 'Alle Elektronen kommen an, im ganzen Kreis fließen gleich viele. Unterschiedlich ist, wie viel Energie je Elektron im Kabel abgegeben wird.', 'Der Akku gibt jedem Elektron die volle übertragbare Energie mit. Am dünnen Kabel wird davon mehr abgegeben, für die Lampe bleibt weniger.'] }, () => erledigt('kabel'));
      if (SP.erl.kabel) div(s6, 'merk', 'Erledigt. Mit 4 mm² kommen an der Lampe ' + mit(M.turmAnzeige(4).U.BC, 1, 'V') + ' an. Das Feuer brennt mit ' + mit(Math.round(M.turm(4).PL), 0, 'W') + '.');
      mg.setze(...anzeige()); };
    const fertig4 = () => zeichne();
    const skizzeSvg = me => { const sel = me.modus === 'V' && me.p.length === 2 ? me.p.slice().sort().join('') : ''; const hl = k => sel === k ? '#7558cc' : null;
      return '<svg class="st-svg" viewBox="0 0 400 170" role="img" aria-label="Schaltskizze: Akku, Hinleitung, Lampe, Rückleitung mit den Messpunkten A bis D">'
        + '<line x1="70" y1="30" x2="330" y2="30" stroke="' + (hl('AB') || '#c98a4b') + '" stroke-width="' + (hl('AB') ? 6 : 4) + '"/><line x1="70" y1="140" x2="330" y2="140" stroke="' + (hl('CD') || '#9a948c') + '" stroke-width="' + (hl('CD') ? 6 : 4) + '"/>'
        + '<line x1="70" y1="30" x2="70" y2="68" stroke="#3f3c38" stroke-width="3"/><line x1="70" y1="102" x2="70" y2="140" stroke="#3f3c38" stroke-width="3"/><line x1="50" y1="70" x2="90" y2="70" stroke="' + (hl('AD') || '#3f3c38') + '" stroke-width="4"/><line x1="60" y1="100" x2="80" y2="100" stroke="' + (hl('AD') || '#3f3c38') + '" stroke-width="8"/>'
        + '<line x1="330" y1="30" x2="330" y2="65" stroke="#3f3c38" stroke-width="3"/><line x1="330" y1="105" x2="330" y2="140" stroke="#3f3c38" stroke-width="3"/><circle cx="330" cy="85" r="20" fill="#fff" stroke="' + (hl('BC') || '#3f3c38') + '" stroke-width="' + (hl('BC') ? 5 : 3) + '"/><line x1="316" y1="71" x2="344" y2="99" stroke="#3f3c38" stroke-width="2.5"/><line x1="344" y1="71" x2="316" y2="99" stroke="#3f3c38" stroke-width="2.5"/>'
        + [['A', 70, 30], ['D', 70, 140], ['B', 330, 30], ['C', 330, 140]].map(([k, x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="11" fill="' + (me.p.includes(k) && me.modus === 'V' ? '#7558cc' : '#fff') + '" stroke="#3f3c38" stroke-width="2"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" class="bt" ' + (me.p.includes(k) && me.modus === 'V' ? 'style="fill:#fff"' : '') + '>' + k + '</text>').join('')
        + '<text x="20" y="90" class="bt2">Akku</text><text x="360" y="90" class="bt2">Lampe</text><text x="200" y="22" text-anchor="middle" class="bt2">Hinleitung 45 m</text><text x="200" y="162" text-anchor="middle" class="bt2">Rückleitung 45 m</text></svg>'; };
    A.sichtGesehen = k => { if (A.offen === 'feuer' && Z.turm.an && Z.ansicht === 'feuer') { if (k === 'elektronen' && !a.sEl) { a.sEl = 1; sichern(); if (SP.v.feuer != null) A.rueckblick('feuer'); zeichne(); } if (k === 'energie' && !a.sEn) { a.sEn = 1; sichern(); zeichne(); } } };
    zeichne(); const tk = takt(); let key = '';
    this.neu = () => { sw.sync(T.an ? 'an' : 'aus'); qs.sync(T.A); mg.dreh.sync(T.mess.modus); zeichne(); };
    this.springe = id => A.fokus?.(id);
    return dt => { if (!tk(dt)) return; const t = M.turm(T.A, T.an); mg.setze(...anzeige());
      const k = [T.an, T.A, T.mess.modus, T.mess.p.join('')].join('|'); if (k !== key) { key = k; zeichne(); }
      if (Z.sicht.elektronen && T.an) { const weg = A.markWeg || 0; film.innerHTML = 'Film stark beschleunigt: 1 Sekunde Film ≈ ' + mit(M.filmStunden(), 1, 'Stunden') + '. Das markierte Elektron (weiß) ist im Film ' + (weg >= 1 ? mit(weg, 1, 'm') : mit(weg * 1000, 0, 'mm')) + ' weit gekommen. Bei ' + aStr(T.A) + ' braucht es für 45 m etwa ' + M.tageText(M.driftZeit(t.I, T.A)) + '.'; }
      else film.textContent = Z.sicht.energie ? 'Die Energie (orange) fließt nur hin: vom Akku zur Lampe. Dort wird sie zu Licht (gelb) und thermischer Energie (rot). Die Kabel zweigen ein wenig ab (rot).' : ''; }; } };

  /* =================================================================== Wärterhaus (Teil 3) */
  const haus = { titel: 'Wärterhaus', baue(el) { const a = S('haus'); const Hs = Z.haus; let tab = a.tab || 'geraete';
    el.innerHTML = '<p class="st-p">Das Dach ist abgenommen. Vom Festland kommt ein Kabel mit ' + mit(M.UN, 0, 'V') + '. Es führt zum Sicherungskasten (' + mit(M.SICHERUNG, 0, 'A') + '), dann zu allen Steckdosen.</p>';
    const tb = toggle(el, [['geraete', 'Geräte · 7'], ['bank', 'Werkbank · 8'], ['not', 'Notstrom · 9']], tab, k => { const warB = tab === 'bank'; tab = a.tab = k; sichern(); tb.sync(k); baueTab(); if (warB !== (k === 'bank') && A.offen === 'haus') A.geheZu('haus'); }, 'Bereich');
    A.hausBank = () => A.offen === 'haus' && tab === 'bank'; A.hausAuftrag = () => ({ geraete: 'knoten', bank: 'kennlinie', not: 'notstrom' })[tab];   /* Werkbank-Bereich: Kamera nah an die Werkbank */ tb.classList.add('st-tabs');
    const inh = div(el, ''); let lauf = null;
    logbuch(el, 'Wärterhaus', ['Alle Steckdosen hängen parallel an derselben Zuleitung. Jedes Gerät bekommt ' + mit(M.UN, 0, 'V') + ' und lässt sich allein schalten.', 'Die Sicherung schützt die Leitung. Sie ist für höchstens ' + mit(M.SICHERUNG, 0, 'A') + ' gebaut. Im Modell schaltet sie bei mehr nach ' + mit(M.AUSLOESE, 0, 's') + ' ab. Ein echter Sicherungsautomat braucht bei wenig Überlast Minuten, bei sehr großer Überlast nur Millisekunden.', 'Im Haus ist Wechselspannung. Die Elektronen pendeln hin und her, die Energie fließt trotzdem nur zu den Geräten. Die Knotenregel gilt in jedem Augenblick.', 'Das Leuchtfeuer hängt am Akku im Turm, nicht am Festlandkabel.', 'Widerstandswert: R = U : I, Einheit Ω (Ohm). Ohmsches Gesetz: I wächst proportional mit U, R bleibt gleich.']);
    const baueTab = () => { inh.innerHTML = ''; lauf = tab === 'geraete' ? geraete(inh) : tab === 'bank' ? bank(inh) : not(inh); A.highlightNeu?.(); };
    /* --- 7 Geräte und Knotenregel */
    const geraete = el2 => { el2.innerHTML = '<h3 class="schritt" id="sp-knoten">Auftrag 7 · Knotenregel im Haus</h3>';
      const gl = div(el2, 'glist'); const sich = div(el2, 'row'); const sk = knopf(sich, 'Sicherung wieder einschalten', () => { AKT.sicherungEin(); zeichne(); }, 'btn');
      div(el2, 'wl', 'Sicht'); sichtWahl(el2, 'haus'); div(el2, '', leg(LEG_EL + '<span><i style="background:#ff9f1c"></i>Energie (elektrisch)</span>')); div(el2, 'mini', 'Im Haus pendeln die Elektronen hin und her (Wechselspannung). Die Knotenregel gilt in jedem Augenblick.');
      const mg = messgeraet(el2, 'haus', { modi: [['A', 'A · el. Stromstärke'], ['aus', 'aus']], neu: () => zeichne() });
      const tabE = div(el2, ''), z7 = div(el2, ''), f7 = div(el2, '');
      a.mess = a.mess || {};
      const konf = () => [...Hs.an].sort().join(',');
      const stellen = () => [['zu', 'Zuleitung'], ...M.GERAETE.filter(g => Hs.an.has(g.id)).map(g => [g.id, g.name])];
      const iAnz = id => { if (!Hs.netz || !Hs.sicherung) return 0; if (id === 'zu') return M.haus(Hs.an).anz; return Hs.an.has(id) ? M.r2(M.iGeraet(id)) : 0; };
      const zeichne = () => { gl.innerHTML = M.GERAETE.map(g => '<button type="button" class="szb' + (Hs.an.has(g.id) ? ' ok' : '') + '" data-g="' + g.id + '" aria-pressed="' + Hs.an.has(g.id) + '"><span class="szn">' + (Hs.an.has(g.id) ? 'an' : 'aus') + '</span><span>' + g.name + '<small>' + mit(g.P, 0, 'W') + ' bei ' + mit(M.UN, 0, 'V') + '</small></span></button>').join('');
        gl.querySelectorAll('[data-g]').forEach(b => b.onclick = () => bedien('haus', () => { AKT.geraet(b.dataset.g); zeichne(); }));
        sk.hidden = Hs.sicherung; mg.unter.innerHTML = mg.dreh && Hs.mess.modus === 'A' ? '<div class="toggle mm-p" role="group" aria-label="Messstelle">' + stellen().map(([k, n]) => '<button type="button" data-s="' + k + '"' + (Hs.mess.stelle === k ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>' : '';
        mg.unter.querySelectorAll('[data-s]').forEach(b => b.onclick = () => bedien('haus', () => { AKT.hausStelle(b.dataset.s); messen(); zeichne(); }));
        const m = a.mess[konf()] || {}; const an = [...Hs.an];
        tabE.innerHTML = '<table class="vt" aria-label="Messtabelle elektrische Stromstärke"><tr><th>Messstelle</th><th>I</th></tr>' + [['zu', 'Zuleitung'], ...an.map(id => [id, M.geraet(id).name])].map(([k, n]) => '<tr><td>' + n + '</td><td class="r">' + (m[k] != null ? mit(m[k], 2, 'A') : '–') + '</td></tr>').join('')
          + (an.length && an.every(id => m[id] != null) ? '<tr class="sum"><td>Summe der Abzweige</td><td class="r">' + mit(M.r2(an.reduce((s, id) => s + m[id], 0)), 2, 'A') + '</td></tr>' : '') + '</table>'
          + (PRUEF.knoten(an, m) ? '<p class="mini">Knotenregel: Was in die Verzweigung hineinfließt, fließt auch wieder heraus. Abweichungen in der letzten Stelle kommen vom Runden.</p>' : '');
        const ok = Object.entries(a.mess).some(([k, mm]) => PRUEF.knoten(k ? k.split(',') : [], mm));
        ziele(z7, [['Mindestens drei Geräte an (' + an.length + ')', an.length >= 3 || ok], ['Zuleitung und jeden Abzweig gemessen', ok], ['Parallelschaltung erklären', !!a.f1], ['Knotenregel erklären', !!SP.erl.knoten]]);
        f7.innerHTML = ''; if (ok && !SP.erl.knoten) { if (!a.f1) frage(f7, { q: 'Warum sind die Geräte im Haus parallel geschaltet?', o: ['Jedes Gerät bekommt 230 V und lässt sich allein schalten.', 'So fließt durch jedes Gerät dieselbe elektrische Stromstärke.', 'So teilen sich die Geräte die 230 V, und keines wird zu heiß.'], r: 0,
            fb: ['Genau. Hinge alles in Reihe, ginge beim Ausschalten eines Geräts alles aus, und keines bekäme die vollen 230 V.', 'Schau in deine Tabelle: Der Heizlüfter braucht viel mehr als die Lampe. Gleich ist bei allen die Spannung.', 'In Reihe würden sie sich die Spannung teilen. Parallel bekommt jedes Gerät die vollen 230 V.'] }, () => { a.f1 = 1; sichern(); zeichne(); });
          else frage(f7, { q: 'Warum ist die elektrische Stromstärke in der Zuleitung so groß wie die Summe der Abzweige?', o: ['Elektronen gehen an der Verzweigung nicht verloren und kommen nicht dazu.', 'Die Zuleitung ist dicker, deshalb fließt dort mehr.', 'Die Sicherung verteilt die elektrische Stromstärke gerecht auf die Geräte.'], r: 0,
            fb: ['Genau. Alle Elektronen aus der Zuleitung verteilen sich auf die Abzweige, keines verschwindet. Das ist die Knotenregel.', 'Die Zuleitung ist nicht dicker. Es fließt mehr, weil sie alle Abzweige versorgt.', 'Die Sicherung verteilt nichts. Sie schaltet nur ab, wenn insgesamt zu viel fließt.'] }, () => erledigt('knoten')); }
        if (SP.erl.knoten) div(f7, 'merk', 'Erledigt. Knotenregel: I(Zuleitung) = I₁ + I₂ + I₃ + … Parallelschaltung: Jedes Gerät hat 230 V und lässt sich allein schalten.'); };
      const messen = () => { const s = Hs.mess.stelle; if (!s || Hs.mess.modus !== 'A' || !Hs.netz || !Hs.sicherung) return; if (s !== 'zu' && !Hs.an.has(s)) return; const k = konf(); a.mess[k] = a.mess[k] || {}; if (a.mess[k][s] == null) { a.mess[k][s] = iAnz(s); sichern(); if (s === 'zu') A.rueckblick('haus'); } };
      A.ausgeloest = () => { A.notiz?.('Die Sicherung hat ausgelöst: Zusammen waren es mehr als die ' + mit(M.SICHERUNG, 0, 'A') + ', für die sie gebaut ist. Im Haus ist es dunkel, das Leuchtfeuer hängt am Akku und brennt weiter.'); if (A.offen === 'haus') zeichne(); };
      zeichne(); let key = '';
      return () => { const s = Hs.mess.stelle; const da = Hs.netz && Hs.sicherung;
        if (Hs.mess.modus !== 'A') mg.setze([], 'Messgerät aus. Stell den Drehschalter auf A.'); else if (!s) mg.setze([], 'Messstelle wählen: Zuleitung oder ein Abzweig.');
        else mg.setze([zeile('Elektrische Stromstärke', 'I', f(iAnz(s), 2), 'A', 'in Ampere', s === 'zu' ? 'in der Zuleitung' : 'im Abzweig ' + M.geraet(s)?.name,
          !da ? 'Kein Netz: Es fließen keine Elektronen.' : s === 'zu' ? 'Elektrische Stromstärke in der Zuleitung: Hier fließen die Elektronen für alle Geräte zusammen.' : 'Elektrische Stromstärke im Abzweig: so viele Elektronen fließen jede Sekunde nur durch dieses Gerät.')]);
        messen(); const k = konf() + Hs.sicherung + Hs.mess.modus + s; if (k !== key) { key = k; zeichne(); } }; };
    /* --- 8 Kennlinie an der Werkbank */
    const bank = el2 => { el2.innerHTML = '<h3 class="schritt" id="sp-kennlinie">Auftrag 8 · Kennlinie an der Werkbank</h3><p class="mini">Das Netzgerät (gelb) gibt 0 bis 24 V. Das Amperemeter misst die elektrische Stromstärke durch den Prüfling, das Voltmeter die Spannung am Prüfling.</p>';
      const B2 = Z.bank; a.pk = a.pk || { draht: [], lampe: [] }; a.spalten = a.spalten || [];
      div(el2, 'wl', 'Prüfling'); const pt = toggle(el2, [['draht', 'Drahtwendel (Konstantan)'], ['lampe', 'Reservelampe']], B2.pruef, k => { AKT.pruefling(k); pt.sync(k); sk.innerHTML = skizze(k); zeichne(); }, 'Prüfling');
      div(el2, 'wl', 'Schaltung'); const sk = div(el2, 'skizze', skizze(B2.pruef));
      div(el2, 'mini', 'Netzgerät (+) → Prüfling → Amperemeter (in Reihe) → zurück zum Netzgerät (−). Das Voltmeter liegt parallel am Prüfling. Der andere Prüfling ist abgeklemmt.');
      div(el2, 'wl', 'Sicht'); sichtWahl(el2, 'haus'); div(el2, 'mini', 'Elektronen an der Werkbank: vom Minuspol durch Amperemeter, Prüfling und rote Leitung zum Pluspol, im Netzgerät zurück. Je größer I, desto schneller.');
      const nrow = div(el2, 'row'); knopf(nrow, '− 2 V', () => { AKT.netzU(B2.U - 2); rg.setze(B2.U); }, 'btn soft'); knopf(nrow, '+ 2 V', () => { AKT.netzU(B2.U + 2); rg.setze(B2.U); }, 'btn soft');
      const rg = regler(el2, { id: 'nb-u', label: 'Netzgerät (Drehknopf)', min: 0, max: 24, step: 2, wert: B2.U, text: v => mit(v, 0, 'V'), fn: v => AKT.netzU(v) });
      const mgB = A.OR.messgeraet(el2, { name: 'Voltmeter und Amperemeter' });
      div(el2, 'wl', 'Tabelle anlegen: Spaltenköpfe wählen'); const bau = div(el2, 'bausteine'); const mp = knopf(div(el2, 'row'), 'Messpunkt in die Tabelle', () => { const p = a.pk[B2.pruef]; if (p.some(q => q[0] === B2.U)) { A.notiz?.('Diesen Messpunkt gibt es schon in der Tabelle. Dreh das Netzgerät weiter.'); return; } p.push([B2.U, M.iAnzeige(B2.pruef, B2.U)]); p.sort((x, y) => x[0] - y[0]); sichern(); zeichne(); });
      const tabE = div(el2, ''), dg = div(el2, 'dgw'), z8 = div(el2, ''), f8 = div(el2, '');
      const BAU = [['U', 'U in V'], ['I', 'I in A'], ['R', 'R = U : I in Ω'], ['t', 't in s']];
      const zeichne = () => { bau.innerHTML = BAU.map(([k, n]) => '<button type="button" class="vn-w-b' + (a.spalten.includes(k) ? ' on' : '') + '" data-b="' + k + '" aria-pressed="' + a.spalten.includes(k) + '">' + n + '</button>').join('');
        bau.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const k = b.dataset.b; if (k === 't') { A.notiz?.('Die Zeit brauchst du für eine Kennlinie nicht. Hier geht es darum, wie I von U abhängt.'); return; } a.spalten = a.spalten.includes(k) ? a.spalten.filter(x => x !== k) : [...a.spalten, k]; sichern(); zeichne(); });
        const ok = a.spalten.includes('U') && a.spalten.includes('I'); mp.disabled = !ok; mp.title = ok ? '' : 'Wähle zuerst die Spalten U und I.';
        const sp = BAU.filter(([k]) => a.spalten.includes(k)); const p = a.pk[B2.pruef];
        tabE.innerHTML = ok ? '<table class="tab2"><tr><th>' + (B2.pruef === 'draht' ? 'Drahtwendel' : 'Reservelampe') + '</th>' + sp.map(([, n]) => '<th>' + n + '</th>').join('') + '</tr>' + p.map(q => '<tr><td></td>' + sp.map(([k]) => '<td>' + (k === 'U' ? f(q[0], 0) : k === 'I' ? f(q[1], 2) : q[0] ? f(M.r1(q[0] / q[1]), 1) : '–') + '</td>').join('') + '</tr>').join('') + '</table>' : '<p class="mini">Wähle mindestens die Spalten U und I. Die dritte Spalte R = U : I hilft beim Auswerten.</p>';
        dg.innerHTML = plot({ xmax: 24, ymax: 4.5, xs: 4, ys: 1, yd: 0, xl: 'U in V', yl: 'I in A', aria: 'I-U-Diagramm', reihen: [{ pts: a.pk.draht, farbe: '#2e6fdc', name: 'Drahtwendel', linie: true }, { pts: a.pk.lampe, farbe: '#e9602b', name: 'Lampe', linie: true }] });
        const okP = PRUEF.kennlinie(a.pk); ziele(z8, [['Drahtwendel: 5 Punkte (' + Math.min(5, a.pk.draht.length) + ')', a.pk.draht.length >= 5], ['Reservelampe: 5 Punkte (' + Math.min(5, a.pk.lampe.length) + ')', a.pk.lampe.length >= 5], ['Ohmsches Gesetz erkennen', !!a.f8], ['Rechnen', !!a.r_ok]]);
        f8.innerHTML = ''; if (okP) { if (!a.f8) frage(f8, { q: 'Für welchen Prüfling gilt das ohmsche Gesetz (I proportional zu U, R bleibt gleich)?', o: ['Nur für die Drahtwendel. R = U : I kann man für beide ausrechnen, bei der Lampe wächst R.', 'Für beide, denn für beide kann man R = U : I ausrechnen.', 'Nur für die Lampe, weil ihre Kurve stärker ansteigt.'], r: 0,
            fb: ['Genau. Die Definition R = U : I gilt immer. Das ohmsche Gesetz gilt nur, wenn R gleich bleibt: bei der Drahtwendel. Die Lampe wird heiß, ihr R wächst.', 'R = U : I ist eine Definition, die gilt immer. Das ohmsche Gesetz sagt mehr: R bleibt gleich. Schau in die Spalte R der Lampe.', 'Die Kurve der Lampe wird flacher, nicht gerade. Bei einer Ursprungsgeraden gilt das ohmsche Gesetz.'] }, () => { a.f8 = 1; sichern(); zeichne(); });
          else zahl(f8, { key: 'r', sp: a, label: 'Welche elektrische Stromstärke fließt bei ' + mit(M.AUFGABE_U, 0, 'V') + ' durch die Drahtwendel (' + mit(M.R_DRAHT, 0, 'Ω') + ')? I =', einheit: 'A', d: 2, pruef: PRUEF.rechnung,
            ok: () => 'Stimmt: I = U : R = ' + mit(M.AUFGABE_U, 0, 'V') + ' : ' + mit(M.R_DRAHT, 0, 'Ω') + ' = ' + mit(M.aufgabeI(), 2, 'A') + '.', no: () => 'Noch nicht. Stell R = U : I um: I = U : R.', dann: () => { erledigt('kennlinie'); zeichne(); } }); }
        if (SP.erl.kennlinie) div(f8, 'merk', 'Erledigt. R = U : I definiert den Widerstandswert. Ohmsches Gesetz: R bleibt gleich (Drahtwendel), die Kennlinie ist eine Ursprungsgerade.'); };
      zeichne();
      return () => { const pn = B2.pruef === 'draht' ? 'an der Drahtwendel' : 'an der Reservelampe';
        mgB.setze([zeile('Spannung', 'U', f(B2.U, 0), 'V', 'in Volt', pn, 'Spannung am Prüfling: so viel Energie gibt jedes Elektron im Prüfling ab.'), zeile('Elektrische Stromstärke', 'I', f(M.iAnzeige(B2.pruef, B2.U), 2), 'A', 'in Ampere', 'durch den Prüfling', 'Elektrische Stromstärke: so viele Elektronen fließen jede Sekunde hindurch.')]);
        A.messSzene?.(''); }; };
    /* --- 9 Notstrom */
    const not = el2 => { el2.innerHTML = '<h3 class="schritt" id="sp-notstrom">Auftrag 9 · Wenn das Festlandkabel reißt</h3><p class="mini">Ein Blitz trifft weit draußen das Festlandkabel. Das Haus bekommt keine elektrische Energie mehr. Im Turm steht ein Akku mit ' + mit(M.U0, 0, 'V') + ' und 200 Ah, das sind ' + mit(M.AKKU_KWH, 1, 'kWh') + '. Nutzbar sind ' + mit(M.AKKU_NUTZ, 2, 'kWh') + '. Ein Wechselrichter macht aus den ' + mit(M.U0, 0, 'V') + ' des Akkus wieder ' + mit(M.UN, 0, 'V') + ' für die Geräte im Haus. Es ist 20 Uhr, bis zum Morgen sind es ' + mit(M.NACHT_H, 0, 'h') + '.</p>';
      const rowF = div(el2, 'row'); const fb = knopf(rowF, '', () => { AKT.festland(!Hs.netz); zeichne(); }, 'btn soft fest-k');
      const gl = div(el2, 'glist'), bal = div(el2, ''), z9 = div(el2, ''), bw = div(el2, '');
      a.plaene = a.plaene || [];
      const zeichne = () => { fb.textContent = Hs.netz ? 'Festlandkabel fällt aus' : 'Festlandkabel ist repariert'; const n = M.notstrom(Z.not);
        gl.innerHTML = '<button type="button" class="szb ok" disabled><span class="szn">an</span><span>Leuchtfeuer (Pflicht)<small>rund ' + mit(M.FEUER_W, 0, 'W') + ' (Typenschild), die ganze Nacht</small></span></button>' + M.GERAETE.map(g => '<button type="button" class="szb' + (Z.not.has(g.id) ? ' ok' : '') + '" data-g="' + g.id + '" aria-pressed="' + Z.not.has(g.id) + '"><span class="szn">' + (Z.not.has(g.id) ? 'an' : 'aus') + '</span><span>' + g.name + '<small>' + mit(g.P, 0, 'W') + (g.id === 'kocher' ? ', dreimal 5 Minuten' : ', die ganze Nacht') + '</small></span></button>').join('');
        gl.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { AKT.notGeraet(b.dataset.g); zeichne(); });
        const brt = Math.min(100, n.anteil * 100);
        bal.innerHTML = '<div class="bal"><div class="bz"><span>Energie für die Nacht</span><div><i style="width:' + brt + '%;background:' + (n.reicht ? '#ff9f1c' : '#d63e3e') + '"></i><b>' + mit(M.r2(n.E), 2, 'kWh') + '</b></div></div><div class="bz"><span>nutzbar im Akku</span><div><i style="width:100%;background:#cfc6bb"></i><b>' + mit(M.AKKU_NUTZ, 2, 'kWh') + '</b></div></div></div>'
          + '<p class="rech">' + n.posten.map(p => p.name + ': ' + mit(p.P, 0, 'W') + ' · ' + mit(p.h, p.h < 1 ? 2 : 0, 'h') + ' = ' + mit(M.r2(p.kWh), 2, 'kWh')).join('<br>') + '</p>'
          + (a.jZeig ? '' : '<p class="mini">1 kWh sind ' + mit(M.J_JE_KWH, 0, 'J') + '. Der Plan braucht ' + mit(Math.round(n.E * M.J_JE_KWH / 1000) * 1000, 0, 'J') + '.</p>')
          + '<p class="merk">' + (n.reicht ? 'Reicht bis zum Morgen (8:00 Uhr). Es bleiben ' + mit(M.r2(n.rest), 2, 'kWh') + '.' : 'Reicht nur bis etwa ' + M.uhrzeit(n.h) + '. Danach ist auch das Leuchtfeuer aus.') + '</p>';
        const knopfP = knopf(bal, 'Plan festhalten', () => { a.plaene.push({ an: [...Z.not], reicht: n.reicht, E: n.E }); a.jZeig = 1; sichern(); zeichne(); }, 'btn');
        const gut = a.plaene.some(p => p.reicht && p.an.includes('funk'));
        ziele(z9, [['Einen Plan festhalten, der bis zum Morgen reicht (mit Funkgerät für den Notruf)', gut], ['Bewerten: Was würde bei dir fehlen?', !!(a.text || a.karten)]]);
        bw.innerHTML = '<div class="ein"><label for="nt-t">Was würde bei dir zu Hause oder in deinem Ort fehlen, wenn eine Nacht lang keine elektrische Energie ankommt?</label><textarea id="nt-t" rows="3"></textarea></div>';
        const ta = bw.querySelector('textarea'); ta.value = a.text || ''; ta.oninput = () => { a.text = ta.value; sichern(); if (ta.value.trim().length > 8 && gut && !SP.erl.notstrom) { erledigt('notstrom'); } };
        const kk = knopf(bw, a.karten ? 'Sichtweisen' : 'Vier Sichtweisen zeigen', () => { a.karten = 1; sichern(); if (gut) erledigt('notstrom'); zeichne(); }, 'btn soft');
        if (a.karten) div(bw, '', '<ul class="vn">' + [['Krankenhaus und Pflege', 'Beatmungsgeräte und Pumpen brauchen elektrische Energie. Besonders betroffen: Menschen, die zu Hause gepflegt werden.'], ['Kühlung von Lebensmitteln', 'Kühlschränke und Kühlhäuser werden warm. Besonders betroffen: Läden, Familien mit Babynahrung, Menschen mit Medikamenten, die kühl bleiben müssen.'], ['Kommunikation und Notruf', 'Handymasten und Router haben nur kurz Notstrom. Besonders betroffen: alle, die Hilfe rufen müssen, und Schiffe auf See.'], ['Heizung und Wasserpumpen', 'Auch eine Gasheizung braucht eine elektrische Pumpe. In hohen Häusern kommt ohne Pumpen kein Wasser an. Besonders betroffen: ältere Menschen im Winter.']].map(([t, s]) => '<li><p>' + t + '</p><span class="mini">' + s + '</span></li>').join('') + '</ul><p class="mini">Es gibt keine richtige Antwort. Deine Notiz bleibt auf diesem Gerät.</p>');
        if (SP.erl.notstrom) div(bw, 'merk', 'Bearbeitet. Elektrische Energieübertragung hält vieles am Laufen, das man erst bemerkt, wenn es fehlt.'); knopfP.disabled = false; };
      zeichne(); return null; };
    baueTab();
    this.neu = () => baueTab();
    this.springe = id => { const t = AUFTR.find(x => x.id === id)?.tab; if (t && t !== tab) { const warB = tab === 'bank'; tab = a.tab = t; tb.sync(t); baueTab(); if (warB !== (t === 'bank') && A.offen === 'haus') A.geheZu('haus'); } };
    const tk = takt(); return dt => { if (!tk(dt)) return; lauf?.(dt); }; } };

  /* =================================================================== Woher die Zahlen kommen */
  const zahlen = { titel: 'Woher die Zahlen kommen', baue(el) {
    const fw = e => e.anzeige ? e.anzeige : (typeof e.wert === 'number' ? f(e.wert, Math.min(4, (String(e.wert).split('.')[1] || '').length)) : e.wert) + (e.einheit ? M.SP + e.einheit : '');
    const li = e => '<li><b>' + esc(e.titel) + '</b><span class="zw">' + esc(fw(e)) + '</span><span class="zq">' + (e.url ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.quelle) + '</a>' : esc(e.quelle)) + ' · ' + esc(e.stand) + ' · <i class="art-' + e.art + '">' + ARTEN[e.art] + '</i></span>' + (e.hinweis ? '<span class="zh">' + esc(e.hinweis) + '</span>' : '') + '</li>';
    const ber = M.QS.map(x => { const t = M.turmAnzeige(x); return '<li><b>Turm mit ' + aStr(x) + '</b><span class="zw">Lampe ' + mit(t.U.BC, 1, 'V') + ' · I = ' + mit(t.I, 2, 'A') + ' · ' + mit(t.PL, 0, 'W') + '</span><span class="zq">Elektron für 45 m: ' + M.tageText(M.driftZeit(M.turm(x).I, x)) + ' (v ≈ ' + mit(M.drift(M.turm(x).I, x) * 1000, 2, 'mm/s') + ') · <i class="art-modellschaetzung">Modellschätzung</i></span></li>'; }).join('');
    el.innerHTML = '<p class="stand">Stand der Zahlen: ' + STAND + '</p><p class="st-p">Jede Zahl auf dieser Insel kommt von hier. Quellen sind gemessene oder nachgeschlagene Werte. Modellannahmen haben wir festgelegt, damit gerechnet werden kann. Modellschätzungen sind begründete Rechnungen.</p>'
      + [['quelle', 'Quellen'], ['modellannahme', 'Modellannahmen'], ['modellschaetzung', 'Modellschätzungen']].map(([g, t]) => '<h3 class="zg">' + t + '</h3><ul class="zl">' + Object.values(ZAHLEN).filter(e => e.art === g).map(li).join('') + (g === 'modellschaetzung' ? ber : '') + '</ul>').join('')
      + '<h3 class="zg">Kompetenzen (KC Elektrik I, 7/8)</h3><ul class="zl">' + AUFTR.map(a => '<li><b>' + a.nr + ' · ' + a.titel + '</b><span class="zq">' + a.kc.join(', ') + '</span></li>').join('') + '</ul>'; } };

  return { blitz, feuer, haus, zahlen };
}
