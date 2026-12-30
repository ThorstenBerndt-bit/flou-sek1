/* Orte der Fundbüro-Insel mit ihren Seitenblatt-Laboren und die zehn Aufträge (Konzept dm5, 5.3, 5.5, 5.7).
   Bausteine (h, chips, frage, absatz, tabs, svgEl) wie in zone/stationen.js. Zustand liegt im gemeinsamen Speicher der Insel (api.SP):
   b_<id> = Bedingung erfüllt (Abschlussfrage offen), m_<id> = Auftrag erledigt. */
import { SKIZZE } from './fotopunkte.js';
import { dreischritt } from '../stadt/orientierung.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const INK = '#3f3c38', LILA = '#7558cc', BLAU = '#4a97f2', ROT = '#de5a3c', GRUEN = '#46a35f', GELB = '#f6bd3b', SAND = '#f1ebe3', EISEN = '#5a5650', HOLZ = '#b89a74', WASSER = '#9cc3e6', ROST = '#b0683c', FELS = '#77716a', GRAU = '#b8bcc4';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

function h(tag, attr = {}, html = '') { const e = document.createElement(tag); for (const k in attr) { if (k === 'cls') e.className = attr[k]; else if (k.startsWith('on')) e[k] = attr[k]; else e.setAttribute(k, attr[k]); } if (html) e.innerHTML = html; return e; }
function chips(el, label, liste, wert, cb) {
  const w = h('div', { cls: 'wr' }); if (label) w.appendChild(h('span', { cls: 'wl' }, esc(label))); const g = h('div', { cls: 'toggle', role: 'group', 'aria-label': label || '' }); w.appendChild(g);
  const bs = liste.map(([k, t]) => { const b = h('button', { type: 'button' }, esc(t)); b.classList.toggle('on', k === wert); b.setAttribute('aria-pressed', k === wert); b.onclick = () => { bs.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); cb(k); }; g.appendChild(b); return b; });
  el.appendChild(w); return { setze: k => bs.forEach((b, i) => { b.classList.toggle('on', liste[i][0] === k); b.setAttribute('aria-pressed', liste[i][0] === k); }) };
}
function frage(el, text, opts, ok) {
  const q = h('div', { cls: 'fq' }); q.appendChild(h('p', { cls: 'fq-t' }, esc(text))); const fb = h('p', { cls: 'fq-fb', hidden: '' });
  opts.forEach(([t, richtig, rueck]) => { const b = h('button', { type: 'button', cls: 'fq-o' }, esc(t)); b.onclick = () => { q.querySelectorAll('.fq-o').forEach(x => x.classList.remove('r', 'f')); b.classList.add(richtig ? 'r' : 'f'); fb.hidden = false; fb.className = 'fq-fb ' + (richtig ? 'r' : 'f'); fb.textContent = rueck; if (richtig) ok?.(); }; q.appendChild(b); });
  q.appendChild(fb); el.appendChild(q); return q;
}
const absatz = (el, t) => el.appendChild(h('p', { cls: 'st-p' }, t));
function tabs(el, namen, start, cb) { const g = h('div', { cls: 'toggle st-tabs', role: 'tablist' }); const bs = namen.map((n, i) => { const b = h('button', { type: 'button', role: 'tab' }, esc(n)); b.onclick = () => { bs.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); cb(i); }; g.appendChild(b); return b; }); el.appendChild(g); bs[start].classList.add('on'); bs[start].setAttribute('aria-selected', 'true'); return g; }
const svgEl = (w, hh, label) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 ' + w + ' ' + hh); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); s.classList.add('st-svg'); return s; };
const knopf = (el, t, fn, cls = 'btn') => { const b = h('button', { type: 'button', cls }, esc(t)); b.onclick = fn; el.appendChild(b); return b; };
const reihe = el => el.appendChild(h('div', { cls: 'row' }));
/* Nebensachen eines Ortes: eingeklappt (Ruhe vor Struktur). Hinführen öffnet sie, wenn dort das Bedienelement liegt. */
const mehr = (el, titel) => { const d = h('details', { cls: 'or-mehr' }, '<summary>' + esc(titel) + '</summary>'); const w = h('div'); d.appendChild(w); el.appendChild(d); return w; };
const pille = (x, y, t, o = {}) => { const g = o.g || 13, w = t.length * g * 0.56 + 18, ax = o.a === 'end' ? x - w : o.a === 'start' ? x : x - w / 2;
  return '<g style="pointer-events:none" transform="translate(' + ax.toFixed(1) + ' ' + y.toFixed(1) + ')"><rect x="0" y="-13" width="' + w.toFixed(1) + '" height="26" rx="13" fill="' + (o.f || '#fff') + '" stroke="' + (o.s || INK) + '" stroke-width="1.6"/><text x="' + (w / 2).toFixed(1) + '" y="4.5" text-anchor="middle" style="font:800 ' + g + 'px Figtree,sans-serif;fill:' + (o.tf || INK) + '">' + esc(t) + '</text></g>'; };
const txt = (x, y, t, o = {}) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || 'middle') + '" style="font:' + (o.w || 700) + ' ' + (o.g || 13) + 'px Figtree,sans-serif;fill:' + (o.f || INK) + '">' + esc(t) + '</text>';
/* kleine Nadel: Mitte (x, y), Azimut a (Grad), Länge L, rot: welches Ende angemalt (+1 Spitze A, −1 Ende B, 0 keins) */
function nadelSvg(x, y, a, L, rot, o = {}) {
  const w = o.w || 5, fa = rot > 0 ? ROT : GRAU, fb = rot < 0 ? ROT : GRAU;
  return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + a.toFixed(1) + ')"><path d="M0 ' + (-L / 2) + ' L' + w + ' 0 L0 0 L' + (-w) + ' 0 Z" fill="' + fa + '" stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round"/><path d="M0 ' + (L / 2) + ' L' + w + ' 0 L' + (-w) + ' 0 Z" fill="' + fb + '" stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round"/><circle r="2.6" fill="' + INK + '"/></g>';
}
/* Elementarmagnet im Modell: flach, ohne Kontur, Nordpol rot */
const elem = (x, y, a, L = 16) => '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + a.toFixed(1) + ')"><rect x="' + (-L / 2) + '" y="-3" width="' + (L / 2) + '" height="6" fill="' + ROT + '"/><rect x="0" y="-3" width="' + (L / 2) + '" height="6" fill="' + GRUEN + '"/></g>';
const zufall = seed => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

/* Dreischritt in Kindersprache (Klasse 5/6) */
export const SCHRITTE_56 = ['Vermuten', 'Ausprobieren', 'Erklären'];
const drei = st => dreischritt(st, SCHRITTE_56);
const STAPEL = { 1: 'Was ein Magnet anzieht', 2: 'Wirken ohne Berühren', 3: 'Nordpol und Südpol', 4: 'Im Inneren des Magneten', 5: 'Magnete machen und löschen', 6: 'Die Erde und der Kompass' };
const KOMPASS_FEHLT = 'Dafür brauchst du einen Kompass. Bau ihn am Leuchtturm.';

export function baueOrte(api) {
  const { M, SP, sichern, flou } = api;
  const N = () => api.nadel;
  let aktuell = null;          /* {o, el, update, tick} des offenen Blatts */
  const erledigt = id => !!SP['m_' + id];

  /* ====================================================================== Aufträge */
  /* Reihenfolge = empfohlene Reihenfolge (Orientierung, 14.12.2026): vier Abschnitte, Nummern laufen durch. Fortschritt hängt an den ids, nicht an den Nummern. */
  const AUFTRAEGE = [
    { id: 'sortieren', ort: 'buero', ab: 'strand', titel: 'Strandgut sortieren', text: 'Prüf zehn Fundstücke mit dem Magneten. Leg sie im Fundbüro in die richtige Kiste.', kc: 'mag-F1 · mag-E1 · mag-K1', stapel: 1,
      lob: 'Zehn Stücke richtig sortiert. Du hast jedes mit dem Magneten geprüft, statt zu raten.' },
    { id: 'versteckt', ort: 'strand', ab: 'strand', titel: 'Drei versteckte Dinge', text: 'Drei Dinge aus Eisen sind versteckt: im Sand, im Wasser und in einer Flasche. Hol sie mit dem Magneten, ohne zu graben.', kc: 'mag-F2', stapel: 2,
      lob: 'Alle drei gefunden, ohne zu graben. Du hast genau auf den Federzug geachtet.' },
    { id: 'spind', ort: 'schrott', ab: 'schrott', titel: 'Sicher zum Kran', text: 'Pack in den Spind, was ein starker Magnet stören kann.', kc: 'mag-B1', stapel: 2,
      lob: 'Gut gepackt. Du hast bei jedem Ding überlegt, was ein starker Magnet damit machen kann.' },
    { id: 'kran', ort: 'schrott', ab: 'schrott', titel: 'Eisen aus dem Schrott', text: 'Heb mit dem Kran alle Teile aus Eisen und Stahl in den Container.', kc: 'mag-F1 · mag-F2', stapel: 1,
      lob: 'Alles Eisen ist im Container. Du hast mit viel Geduld gezielt.' },
    { id: 'kompass', ort: 'werk', ab: 'turm', titel: 'Einen Kompass bauen', text: 'Streich eine Nadel mit dem Magneten. Leg sie auf den Korken und mal den Nordpol rot an.', kc: 'mag-E4 · mag-K3 · mag-F7', stapel: 5,
      lob: 'Dein eigener Kompass! Du hast gestrichen, getestet und erst danach angemalt.' },
    { id: 'saege', ort: 'werk', ab: 'turm', titel: 'Magnet zersägen', text: 'Säg einen Stabmagneten in vier Teile. Prüf jedes Ende mit deiner Nadel.', kc: 'mag-F5 · mag-F6 · mag-E5', stapel: 4,
      lob: 'Jedes Stück hat beide Pole. Du hast alle acht Enden geprüft.' },
    { id: 'schatz', ort: 'schatz', ab: 'kompass', titel: 'Der Schatz', text: 'Hol eine Flaschenpost im Fundbüro. Folge dem Kurs und grab am Ziel.', kc: 'mag-K4 · mag-F7', stapel: 6, kompass: true,
      lob: 'Schatz gehoben! Du hast den Kurs Schritt für Schritt gehalten.' },
    { id: 'nebel', ort: 'schatz', ab: 'kompass', titel: 'Im Nebel zurück', text: 'Schalte am Schatzfeld den Nebel ein. Finde mit dem Kompass zum Fundbüro im Süden.', kc: 'mag-K4 · mag-B2', stapel: 6, kompass: true,
      lob: 'Durch den Nebel zurück. Du hast dich ganz auf deinen Kompass verlassen.' },
    { id: 'fels', ort: 'fels', ab: 'kompass', titel: 'Der lügende Kompass', text: 'Steck am Magnetfelsen drei Fähnchen dort, wo die Nadel wieder nach Norden zeigt.', kc: 'mag-F3 · mag-F7 · mag-E3', stapel: 6, kompass: true,
      lob: 'Grenze abgesteckt. Du hast an vielen Stellen nachgeschaut.' },
    { id: 'erde', ort: 'all', ab: 'kompass', titel: 'Die Erde umdrehen', text: 'Flieg ins Weltall. Dreh den Magneten in der Erde um und danach wieder zurück.', kc: 'mag-F4', stapel: 6,
      lob: 'Die Erde wirkt wie ein großer Magnet. Du hast beide Stellungen ausprobiert.' }];
  /* Abschnitte (Ortsleiste): Orte der Insel gehören zu genau einem Abschnitt */
  const ABSCHNITTE = [
    { id: 'strand', name: 'Strand', kurz: 'Strand', orte: ['strand', 'buero'], wuerdigung: 'Abschnitt Strand geschafft! Du hast geprüft statt geraten, Stück für Stück.' },
    { id: 'schrott', name: 'Schrottplatz', kurz: 'Schrott', orte: ['schrott'], wuerdigung: 'Abschnitt Schrottplatz geschafft! Du hast mit Geduld gezielt und vorher gut nachgedacht.' },
    { id: 'turm', name: 'Leuchtturm', kurz: 'Turm', orte: ['werk'], wuerdigung: 'Abschnitt Leuchtturm geschafft! Du hast getestet, bevor du etwas festgelegt hast.' },
    { id: 'kompass', name: 'Mit Kompass', kurz: 'Kompass', orte: ['schatz', 'fels', 'all'], wuerdigung: 'Abschnitt Kompass geschafft! Du hast dich Schritt für Schritt auf deine Messung verlassen.' }];
  const ABS_VON = o => ABSCHNITTE.find(a => a.orte.includes(o))?.id || null;
  AUFTRAEGE.forEach((a, i) => a.nr = i + 1);
  const A = id => AUFTRAEGE.find(a => a.id === id);

  /* Abschlussfragen (5.5): erst wenn die Bedingung erfüllt ist */
  const FRAGEN = {
    sortieren: ['Was haben alle Dinge in der linken Kiste („wird angezogen“) gemeinsam?', [
      ['In allen steckt Eisen.', true, 'Genau. Stahl besteht vor allem aus Eisen. Ein Magnet zieht Gegenstände aus Eisen, Nickel oder Kobalt an.'],
      ['Alle sind aus Metall.', false, 'Das denken fast alle zuerst. Schau in die rechte Kiste: Getränkedose, Kupferrohr und Messingknopf sind auch aus Metall.'],
      ['Alle glänzen.', false, 'Eine Glasmurmel glänzt auch und wird nicht angezogen. Es kommt auf den Stoff an.']]],
    versteckt: ['Warum hat das durch den Sand geklappt?', [
      ['Ein Magnet wirkt, ohne zu berühren. Er wirkt durch Sand, Wasser und Glas hindurch.', true, 'Genau. Es zählt nur der Abstand. Eisen dazwischen würde die Wirkung abfangen.'],
      ['Die Magnetkraft fließt durch die Sandkörner wie Wasser.', false, 'Da fließt nichts. Ein Magnet wirkt, ohne zu berühren, auch durch Sand hindurch. Es zählt nur der Abstand.'],
      ['Das geht nur, weil der Sand nass war.', false, 'Auch durch trockenen Sand wirkt der Magnet. Du hast es auch durch Glas geschafft.']]],
    spind: ['Am Eingang zu einem Raum mit sehr starken Magneten hängt ein Schild: Zutritt verboten für Menschen mit Herzschrittmacher.', [
      ['Sinnvoll. Ein starker Magnet wirkt durch den Körper hindurch und kann das Gerät stören.', true, 'Ja. Ein Herzschrittmacher ist ein kleines Gerät im Körper, das dem Herzen den Takt gibt. Haut und Kleidung halten die Wirkung nicht auf. Abstand schützt.'],
      ['Unnötig. Der Schrittmacher sitzt ja im Körper, da kommt der Magnet nicht hin.', false, 'Denk an die Büroklammer hinter dem Glas: Ein Magnet wirkt durch Dinge hindurch, auch durch Haut.']]],
    kran: ['Die Leiter aus Aluminium blieb liegen. Warum?', [
      ['Aluminium wird nicht angezogen. Ein Magnet zieht Gegenstände aus Eisen, Nickel oder Kobalt an.', true, 'Genau. Metall allein reicht nicht. Es kommt auf den Stoff an.'],
      ['Die Leiter war zu schwer.', false, 'Die Autotür ist schwerer und kam trotzdem mit. Prüf, aus welchem Stoff die Leiter ist.'],
      ['Der Magnet war nicht nah genug dran.', false, 'Setz die Platte direkt auf die Leiter. Sie bleibt trotzdem liegen. Es liegt am Stoff.']]],
    kompass: ['Woran erkennst du an deinem Kompass den Nordpol der Nadel?', [
      ['Es ist das Ende, das nach Norden zeigt, wenn die Nadel frei schwimmt.', true, 'Genau. Der Nordpol ist das Ende, das bei einem frei drehbaren Magneten nach Norden zeigt. Prüf es an der Windrose oder an den Schatten.'],
      ['Es ist das rot angemalte Ende.', false, 'Die Farbe hast du selbst draufgemalt. Ob sie stimmt, zeigt erst die Nadel: Welches Ende zeigt nach Norden?'],
      ['Es ist das Ende, an dem die Klammern hängen.', false, 'Die Klammern hängen an beiden Enden. Eisen wird von beiden Polen angezogen.']]],
    schatz: ['Was hat dir der Kompass auf dem Weg gezeigt?', [
      ['Wo Norden ist. Daraus finde ich auch Osten, Süden und Westen.', true, 'Genau. Mit Norden kennst du alle Richtungen. Die Länge zählst du mit deinen Schritten.'],
      ['Wo der Schatz liegt.', false, 'Den Schatz kennt der Kompass nicht. Er zeigt nur, wo Norden ist. Den Rest sagt der Kurs.'],
      ['Wie weit ich gehen muss.', false, 'Die Länge zählst du mit deinen Schritten. Der Kompass zeigt die Richtung.']]],
    nebel: ['Stell dir vor, du wärst auf einem Schiff, tagelang im Nebel. Was hätte dir ein Kompass genützt?', [
      ['Ich weiß immer, wo Norden ist, auch ohne Küste und Sterne. So kann ich den Kurs halten.', true, 'Genau. Darum war der Kompass für Seeleute so wichtig. In China wurde er zuerst genutzt, vor etwa 1000 Jahren.'],
      ['Er zeigt mir den Weg zum nächsten Hafen.', false, 'Den Hafen kennt er nicht. Er zeigt nur, wo Norden ist. Wo der Hafen liegt, sagt die Karte.'],
      ['Nichts. Im Nebel kann man ihn nicht benutzen.', false, 'Der Kompass braucht keine Sicht. Das hast du gerade selbst erlebt.']]],
    fels: ['Was folgt daraus für eine Wanderung mit Kompass?', [
      ['Abstand zu Eisen und Magneten halten.', true, 'Genau. Eisen und Magnete in der Nähe lenken die Nadel ab. Auch ein Auto oder ein Zaun aus Stahl.'],
      ['Ein Kompass geht in der Nähe von Steinen kaputt.', false, 'Kaputt geht er nicht. Eisen und Magnete in der Nähe lenken die Nadel ab. Mit Abstand zeigt sie wieder richtig.'],
      ['Man muss die Nadel unterwegs neu magnetisieren.', false, 'Deine Nadel war die ganze Zeit in Ordnung. Sie wurde nur abgelenkt, solange der Fels nah war.']]],
    saege: ['Warum hat nach dem Sägen jede Hälfte wieder einen Nordpol und einen Südpol?', [
      ['In jeder Hälfte sind die Elementarmagnete noch geordnet. Jede Hälfte hat ein Ende mit Nordpolen und ein Ende mit Südpolen.', true, 'Genau. Du hast das Modell benutzt, um den Versuch zu erklären.'],
      ['Beim Sägen wachsen neue Pole nach.', false, 'Es wächst nichts. Schau im Modell auf die Schnittstelle: Die Elementarmagnete waren schon vorher da.']]],
    erde: ['Welcher Magnetpol der Erde liegt in der Nähe des geografischen Nordpols?', [
      ['Ein magnetischer Nordpol. Darum heißt er ja Nordpol.', false, 'Der Name führt hier in die Irre. Zwei Nordpole würden sich abstoßen. Die Nadel würde sich wegdrehen.'],
      ['Ein magnetischer Südpol.', true, 'Richtig. Er zieht den Nordpol der Nadel an.']]] };

  /* Dreischritt je Auftrag (Vermuten · Ausprobieren · Erklären). Die Vermutung kennt kein Richtig oder Falsch.
     kurz: für die Zeile oben, flou: Flous Frage beim Ankommen (höchstens zwei Sätze). */
  const VERM = {
    sortieren: { kurz: 'Was zieht ein Magnet an?', flou: 'Hier liegt viel Strandgut. Was meinst du: Welche Dinge zieht ein Magnet an?', f: 'Welche Dinge zieht ein Magnet an?', o: ['Alle Dinge aus Metall.', 'Nur manche Dinge aus Metall.', 'Alles, was glänzt.'] },
    versteckt: { kurz: 'Wirkt ein Magnet durch Sand?', flou: 'Hier ist Eisen versteckt. Was meinst du: Wirkt ein Magnet durch Sand und Glas hindurch?', f: 'Wirkt ein Magnet durch Sand, Wasser und Glas hindurch?', o: ['Nein, er muss das Ding berühren.', 'Ja, er wirkt hindurch.', 'Nur durch Wasser.'] },
    spind: { kurz: 'Was stört ein starker Magnet?', flou: 'Hinter dem Tor arbeitet ein sehr starker Magnet. Was meinst du: Was kann er kaputt machen?', f: 'Was kann ein sehr starker Magnet stören?', o: ['Ein Heft aus Papier.', 'Eine Trinkflasche aus Kunststoff.', 'Eine Bankkarte mit Magnetstreifen.'] },
    kran: { kurz: 'Was hebt der Kranmagnet?', flou: 'Der Kran hat einen großen Magneten. Was meinst du: Welche Teile hebt er hoch?', f: 'Welche Teile hebt der Kranmagnet hoch?', o: ['Alle Teile aus Metall.', 'Nur Teile mit Eisen.', 'Nur leichte Teile.'] },
    kompass: { kurz: 'Wird eine Nadel zum Magneten?', flou: 'Hier baust du einen Kompass. Was meinst du: Kann eine Nähnadel selbst zum Magneten werden?', f: 'Kann eine Nähnadel selbst zum Magneten werden?', o: ['Ja, wenn man sie mit einem Magneten streicht.', 'Nein, das geht nie.', 'Nur, wenn sie heiß ist.'] },
    saege: { kurz: 'Was passiert beim Zersägen?', flou: 'Gleich zersägst du einen Magneten. Was meinst du: Was passiert mit den Polen?', f: 'Du sägst einen Stabmagneten in der Mitte durch. Was passiert?', o: ['Ein Stück hat den Nordpol, eins den Südpol.', 'Die Stücke sind keine Magnete mehr.', 'Jedes Stück hat einen Nordpol und einen Südpol.'] },
    schatz: { kurz: 'Was zeigt ein Kompass?', flou: 'Hier ist ein Schatz vergraben. Was meinst du: Was zeigt dir ein Kompass auf dem Weg?', f: 'Was zeigt dir ein Kompass?', o: ['Wo Norden ist.', 'Wo der Schatz liegt.', 'Wie weit ich gehen muss.'] },
    nebel: { kurz: 'Hilft ein Kompass im Nebel?', flou: 'Gleich wird es neblig. Was meinst du: Hilft dir ein Kompass, wenn du fast nichts siehst?', f: 'Hilft ein Kompass im dichten Nebel?', o: ['Ja, er zeigt auch im Nebel nach Norden.', 'Nein, im Nebel geht er nicht.', 'Nur ein bisschen.'] },
    fels: { kurz: 'Was macht die Nadel am Felsen?', flou: 'Dieser dunkle Fels ist ein Magnet. Was meinst du: Was macht deine Kompassnadel hier?', f: 'Was macht eine Kompassnadel neben einem Magnetfelsen?', o: ['Sie zeigt weiter nach Norden.', 'Sie zeigt in eine andere Richtung.', 'Sie bleibt einfach stehen.'] },
    erde: { kurz: 'Warum zeigt die Nadel nach Norden?', flou: 'Von hier oben ist die Insel nur ein Punkt. Was meinst du: Warum zeigt jede Kompassnadel nach Norden?', f: 'Warum zeigt eine Kompassnadel nach Norden?', o: ['Am Nordpol liegt viel Eisen.', 'Die Erde wirkt wie ein großer Magnet.', 'Der Wind dreht sie.'] } };
  /* Erklär-Tipps für „Flou fragen“ (Schritt Erklären): ein Hinweis, nicht die Lösung */
  const ERKL_TIPP = {
    sortieren: 'Schau in die Kiste „wird angezogen“. Welcher Stoff steckt in allen Dingen dort?',
    versteckt: 'Denk daran, was zwischen Magnet und Eisen lag. Hat das den Magneten aufgehalten?',
    spind: 'Denk an die Büroklammer in der Flasche. Wirkt ein Magnet durch Dinge hindurch?',
    kran: 'Schau, aus welchem Stoff die Leiter ist. Ist Metall gleich Eisen?',
    kompass: 'Denk an die Nadel auf dem Korken. Was hat sie gemacht, bevor du angemalt hast?',
    saege: 'Setz die Modellbrille auf. Schau auf die Stelle, an der du gesägt hast.',
    schatz: 'Was hast du unterwegs am Kompass abgelesen? Und was hast du gezählt?',
    nebel: 'Denk an deinen Weg im Nebel. Was hat dir die Richtung gezeigt?',
    fels: 'Was war in der Nähe, als die Nadel falsch zeigte? Wann zeigte sie wieder richtig?',
    erde: 'Welcher Pol zieht den Nordpol einer Nadel an? Gleiche Pole stoßen sich ab.' };

  const stufe = id => erledigt(id) ? 3 : SP['b_' + id] ? 2 : SP.verm?.[id] != null ? 1 : 0;
  const ohneKompass = a => a.kompass && !SP.gebaut;
  const sortiert = () => Object.values(SP.fund || {}).filter(s => s === 'an' || s === 'nicht').length;
  /* Als Nächstes: kurzer Tu-Satz für die Zeile oben */
  function tuSatz(id, st) {
    const a = A(id); if (!a) return '';
    if (st === 0) return 'Vermute: ' + VERM[id].kurz;
    if (st === 2) return 'Erkläre, was du herausgefunden hast';
    if (st >= 3) return 'Erledigt';
    if (ohneKompass(a)) return 'Bau zuerst deinen Kompass am Leuchtturm';
    const imBuero = aktuell?.o?.id === 'buero';
    switch (id) {
      case 'sortieren': { const n = sortiert(); if (SP.rs?.length) return (imBuero ? 'Leg jedes Stück in eine Kiste' : 'Bring deinen Rucksack ins Fundbüro') + ' (' + n + ' von 10)';
        return n ? 'Such am Strand weitere Fundstücke (' + n + ' von 10)' : 'Nimm den Magnetstab und such am Strand'; }
      case 'versteckt': return 'Halte den Magnetstab über Sand, Wasser und Flasche (' + ['schrauben', 'kette', 'klammer'].filter(k => SP.versteckt?.[k]).length + ' von 3)';
      case 'spind': return 'Leg in den Spind, was ein Magnet stören kann';
      case 'kran': { const T = api.TEILE, n = M.SCHROTT_EISEN.filter(k => T[k]?.imC && !T[k].an).length; return 'Heb das Eisen in den Container (' + n + ' von ' + M.SCHROTT_EISEN.length + ')'; }
      case 'kompass': { const n = N(); if (M.klammern(n) < 4) return 'Streich die Nadel mit dem Magneten'; if (!n.korken) return 'Leg die Nadel auf den Korken'; if (!n.rot) return 'Mal das Ende rot an, das nach Norden zeigt'; return 'Prüf deinen Kompass an der Windrose'; }
      case 'saege': { const S_ = SP.saege; if (S_.teile < 4) return 'Säg den Magneten durch'; const g = (S_.gep || []).filter(Boolean).length; if (g < 8) return 'Prüf jedes Ende mit deiner Nadel (' + g + ' von 8)'; return 'Setz die Modellbrille auf'; }
      case 'schatz': return !SP.post ? 'Hol eine Flaschenpost im Fundbüro' : 'Geh zur Startmarke und folge dem Kurs';
      case 'nebel': return api.nebel ? 'Geh im Nebel zum Fundbüro im Süden' : 'Schalte am Schatzfeld den Nebel ein';
      case 'fels': return 'Steck Fähnchen, wo die Nadel nach Norden zeigt (' + Math.min(3, felsAuswertung().gute) + ' von 3)';
      case 'erde': { const v = SP.polVersucht || {}; if (!v.n) return 'Flieg ins Weltall und dreh den Erdmagneten um'; if (!SP.polInsel) return 'Flieg zurück und schau auf die Insel'; return 'Dreh den Erdmagneten wieder richtig'; }
    }
    return a.titel;
  }
  /* „Flou fragen“: Tipp zum nächsten Schritt, nicht die Lösung (höchstens zwei Sätze) */
  function tipp(id, st) {
    const a = A(id); if (!a) return '';
    if (st === 0) return 'Tipp im Blatt an, was du glaubst. Danebenliegen ist erlaubt, du prüfst es gleich selbst.';
    if (st >= 2) return ERKL_TIPP[id];
    if (ohneKompass(a)) return 'Für diesen Auftrag brauchst du einen Kompass. Den baust du in der Werkstatt am Leuchtturm.';
    switch (id) {
      case 'sortieren': return SP.rs?.length ? 'Leg im Fundbüro jedes Stück in eine Kiste. Denk daran: Ist es an den Magneten gesprungen?' : 'Nimm im Werkzeugkasten den Magnetstab und geh am Strand herum. Was anspringt, enthält Eisen.';
      case 'versteckt': return 'Schau beim Gehen auf den Federzug im Werkzeugkasten. Je stärker er zieht, desto näher bist du am Eisen.';
      case 'spind': return 'Frag dich bei jedem Ding: Steckt darin etwas, das ein Magnet stören kann?';
      case 'kran': return 'Fahr die Platte über ein Teil und senk sie tief ab. Dann leg den Hebel an.';
      case 'kompass': return M.klammern(N()) < 4 ? 'Streich immer in dieselbe Richtung. Die Klammern zeigen dir, wie stark die Nadel schon ist.' : 'Warte, bis die Nadel auf dem Korken still steht. Die Windrose im Pflaster hilft dir.';
      case 'saege': return 'Tipp auf jedes Ende eines Stücks. Deine Nadel zeigt dir, welcher Pol dort ist.';
      case 'schatz': return !SP.post ? 'Im Fundbüro steht ein Regal mit Flaschen. Dort bekommst du einen Kurs.' : 'Stell an der Startmarke die Schritte auf null. Dreh dich mit dem Kompass in die richtige Richtung und zähl mit.';
      case 'nebel': return 'Dein Kompass zeigt auch im Nebel, wo Norden ist. Süden liegt genau gegenüber.';
      case 'fels': return 'Geh langsam um den Felsen herum und schau auf die Nadel. Wo zeigt sie wieder nach Norden?';
      case 'erde': return 'Im Weltall kannst du den Magneten in der Erde umdrehen. Schau danach auf der Insel, wohin die Nadeln zeigen.';
    }
    return '';
  }

  function bereit(key) {
    const id = key; if (!A(id) || erledigt(id) || SP['b_' + id]) return; SP['b_' + id] = 1; sichern();
    const v = SP.verm?.[id], vt = v != null ? VERM[id].o[v] : null;
    setTimeout(() => flou.rueckblick(vt ? 'Geschafft! Passt das zu deiner Vermutung „' + vt.replace(/\.$/, '') + '“?' : 'Geschafft! Jetzt noch eine Frage zum Erklären.', A(id).ab), id === 'kompass' ? 7500 : 900);
    if (id === 'nebel') setTimeout(() => api.oeffne('schatz', true), 600);   /* Erklärfrage im Blatt, ohne die Figur zurückzuschicken */
    aktualisiere(); out.onAuftrag?.();
  }
  function geschafft(id) {
    if (erledigt(id)) return; SP['m_' + id] = 1; SP['b_' + id] = 1; sichern(); const a = A(id);
    const ab = ABSCHNITTE.find(x => x.id === a.ab), allesHier = AUFTRAEGE.filter(x => x.ab === a.ab).every(x => erledigt(x.id));
    if (AUFTRAEGE.every(x => erledigt(x.id))) flou.wuerdigung('Alle zehn Aufträge geschafft! Du bist drangeblieben, auch wenn etwas nicht gleich geklappt hat.');
    else if (allesHier) flou.wuerdigung(ab.wuerdigung);
    else flou.rueckblick(a.lob, a.ab, true);
    out.onAuftrag?.();
  }
  /* früher: Kasten mit Abschlussfrage unter jedem Labor. Jetzt stehen alle Schritte oben im Auftrag (karten). */
  function abschluss() {}

  /* Aufträge im Blatt eines Ortes: nur der aktuelle Auftrag ist offen (Titel, leise Zeile „Schritt 1 von 3 · Vermuten“, die eine Sache);
     die anderen Aufträge des Abschnitts stehen als leise Zeile darunter (Ruhe vor Struktur, 14.12. abends) */
  const FOKUS = {};
  /* wo an einem Auftrag gearbeitet wird (Sammeln am Strand, Flaschenpost im Fundbüro) */
  const ARBEITSORTE = { sortieren: ['strand', 'buero'], schatz: ['buero', 'schatz'], nebel: ['schatz', 'buero'] };
  function fokusIn(ort) { const ab = ABS_VON(ort); if (!ab) return null; const L = AUFTRAEGE.filter(a => a.ab === ab);
    const f = FOKUS[ab]; if (f && L.some(a => a.id === f)) return f;
    const offen = L.filter(a => !erledigt(a.id)), hier = offen.filter(a => (ARBEITSORTE[a.id] || [a.ort]).includes(ort));
    return (hier.find(a => !ohneKompass(a)) || hier[0] || offen.find(a => !ohneKompass(a)) || offen[0] || L[L.length - 1]).id; }
  function karteInhalt(a, st) {
    const w = h('div', { cls: 'ia-in' });
    if (st === 0) { const V = VERM[a.id]; const d = h('div', { cls: 'or-verm' });
      d.appendChild(h('p', { cls: 'fq-t' }, esc(V.f))); V.o.forEach((t, i) => knopf(d, t, () => vermutet(a.id, i), 'fq-o'));
      d.appendChild(h('p', { cls: 'mini' }, 'Danach probierst du es aus. Danebenliegen ist erlaubt.')); w.appendChild(d); }
    else if (st === 1) { const d = h('div', { cls: 'ia-tu' });
      d.appendChild(h('p', { cls: 'ia-satz' }, esc(tuSatz(a.id, 1)) + '.')); if (ohneKompass(a)) d.appendChild(h('p', { cls: 'af-h' }, KOMPASS_FEHLT));
      const v = SP.verm?.[a.id]; if (v != null) d.appendChild(h('p', { cls: 'ia-v' }, 'Deine Vermutung: ' + esc(VERM[a.id].o[v]))); w.appendChild(d); }
    else if (st === 2) { const [t, o] = FRAGEN[a.id]; const d = h('div'); w.appendChild(d);
      frage(d, t, o, () => { geschafft(a.id); setTimeout(aktualisiere, 2600); }); }
    else { const [, o] = FRAGEN[a.id]; w.appendChild(h('p', { cls: 'af-h' }, esc(o.find(x => x[1])[0]))); }
    if (st >= 2) w.appendChild(h('p', { cls: 'af-s' }, 'Mehr dazu im Lernweg: Stapel ' + a.stapel + ', ' + STAPEL[a.stapel]));
    return w; }
  let kartenKey = '';
  function karten(el, ort, immer) {
    if (!el) return; const ab = ABS_VON(ort); if (!ab) { el.innerHTML = ''; return; }
    const L = AUFTRAEGE.filter(a => a.ab === ab), fok = fokusIn(ort);
    const key = ort + '|' + fok + '|' + L.map(a => stufe(a.id) + tuSatz(a.id, stufe(a.id))).join('|') + '|' + (SP.gebaut ? 1 : 0);
    if (!immer && key === kartenKey && el.childElementCount) return; kartenKey = key;
    el.innerHTML = '';
    for (const a of [...L.filter(a => a.id === fok), ...L.filter(a => a.id !== fok)]) { const st = stufe(a.id), akt = a.id === fok;
      const sec = h('section', { cls: 'or-auftrag' + (akt ? ' or-akt' : ' or-zu') + (st >= 3 ? ' or-fertig' : '') }); sec.dataset.auftrag = a.id;
      const k = h('button', { type: 'button', cls: 'or-kopf', 'aria-expanded': akt ? 'true' : 'false' }, '<span class="or-k-t"><b>' + esc(a.titel) + '</b>' + drei(st) + '</span>' + (akt ? '' : '<span class="or-k-auf">' + (st >= 3 ? 'erledigt' : ohneKompass(a) ? 'braucht deinen Kompass' : st > 0 ? 'angefangen' : 'noch offen') + '</span>'));
      k.onclick = () => { if (akt) return; FOKUS[ab] = a.id; karten(el, ort, true); out.onFokus?.(); };
      sec.appendChild(k); if (akt) sec.appendChild(karteInhalt(a, st)); el.appendChild(sec); }
    /* solange die Vermutung fehlt, ist sie die eine Sache: das Labor des Ortes wartet eingeklappt */
    el.parentElement?.classList.toggle('or-wartet', stufe(fok) === 0); }
  function vermutet(id, i) { SP.verm = SP.verm || {}; SP.verm[id] = i; sichern(); api.klick(); aktualisiere(); out.onAuftrag?.(); out.onVermutet?.(id); }

  /* ====================================================================== Fundbüro am Steg */
  const buero = { id: 'buero', labor: true, name: 'Fundbüro am Steg', pos: [0, 44], blick: [[12, 10, 32], [0, 1.5, 47.5]], steh: [0, 41.5, Math.PI],
    oeffne(el) {
      absatz(el, 'Hier landet alles, was das Meer verliert. Leg jedes Fundstück in die richtige Kiste. Die Tafel schreibt mit.');
      const rs = h('div'); el.appendChild(rs);
      const stand = h('p', { cls: 'st-erg' }); el.appendChild(stand);
      const kisten = h('div', { cls: 'kisten' }); el.appendChild(kisten);
      const fragen = h('div'); el.appendChild(fragen);
      const pl = mehr(el, 'Deine Prüfliste');
      const fp = mehr(el, 'Flaschenpost'); const post = h('div'); fp.appendChild(post);
      fp.appendChild(h('h3', {}, 'Eigene Flaschenpost')); const eigen = h('div'); fp.appendChild(eigen);
      const update = () => {
        rs.innerHTML = '';
        if (!SP.rs.length) rs.appendChild(h('p', { cls: 'af-h' }, 'Dein Rucksack ist leer. Am Strand im Westen liegt viel Strandgut.'));
        else { rs.appendChild(h('p', { cls: 'wl' }, 'In deinem Rucksack')); const ul = h('ul', { cls: 'sort' }); rs.appendChild(ul);
          SP.rs.slice().forEach(id => { const st = api.ALLE[id]; const li = h('li'); li.appendChild(h('span', {}, esc(st.name)));
            const g = h('div', { cls: 'sort-b' }); knopf(g, 'wird angezogen', () => einsortieren(id, 'an'), 'chip'); knopf(g, 'wird nicht angezogen', () => einsortieren(id, 'nicht'), 'chip'); li.appendChild(g); ul.appendChild(li); }); }
        const n = Object.values(SP.fund).filter(s => s === 'an' || s === 'nicht').length;
        stand.textContent = 'Richtig einsortiert: ' + n + (n < 10 ? ' von 10' : '') + '.';
        const ids = k => Object.keys(SP.fund).filter(id => SP.fund[id] === k).map(id => esc(api.ALLE[id].name));
        kisten.innerHTML = '<div><b>wird angezogen</b><p>' + (ids('an').join(', ') || 'noch leer') + '</p></div><div><b>wird nicht angezogen</b><p>' + (ids('nicht').join(', ') || 'noch leer') + '</p></div>';
        fragen.innerHTML = ''; abschluss(fragen, 'sortieren'); if (SP['b_nebel'] || erledigt('nebel')) abschluss(fragen, 'nebel');
        pruefliste(pl); postZeigen(post); eigenZeigen(eigen); };
      aktuell.update = update; update();
    } };
  function einsortieren(id, wohin) {
    const st = api.ALLE[id], richtig = M.angezogen(st.stoff) === (wohin === 'an');
    SP.rs = SP.rs.filter(r => r !== id);
    if (richtig) { SP.fund[id] = wohin; SP.tafel.push([st.name, M.STOFFE[st.stoff].name, wohin === 'an']); sichern(); api.kisteLegen(id, wohin); api.tafelZeichnen(SP.tafel); api.klick();
      const n = Object.values(SP.fund).filter(s => s === 'an' || s === 'nicht').length;
      flou.say(st.name + ': ' + M.STOFFE[st.stoff].name + '. ' + (wohin === 'an' ? 'Wird angezogen.' : 'Wird nicht angezogen.') + (n === 10 ? '' : ''), 'nod');
      if (n >= 10) bereit('sortieren'); }
    else { sichern(); api.ausRucksack(id, (Math.random() - 0.5) * 2.4, 45.2); flou.say('Noch nicht. Halte den Magnetstab noch einmal dran. ' + st.name + ' liegt jetzt vor dem Tresen.', 'sense'); }
    api.rucksackAnzeige(); aktualisiere();
  }
  function postZeigen(el) {
    el.innerHTML = '';
    const k = SP.post ? M.kurs(SP.post) : null;
    if (!k) { el.appendChild(h('p', { cls: 'st-p' }, 'Im Regal liegen Flaschen mit Kursen zu vergrabenen Schätzen. Jeder Kurs ist anders.')); }
    else { const z = M.kursText(k); el.appendChild(h('div', { cls: 'post' }, '<b>Flaschenpost Nr. ' + k.seed + '</b>' + z.map(t => '<span>' + esc(t) + '</span>').join('')));
      el.appendChild(h('p', { cls: 'af-h' }, SP.postGefunden ? 'Diesen Schatz hast du schon gehoben.' : 'Ein Schritt ist 1 m. Der Schrittzähler in der Leiste hilft. Stell ihn an der Startmarke auf null.')); }
    const r = reihe(el);
    knopf(r, k ? (SP.postGefunden ? 'Neue Flaschenpost' : 'Andere Flaschenpost') : 'Flaschenpost holen', () => { SP.postNr = (SP.postNr || 0) + 1; SP.post = SP.postNr; SP.postGefunden = 0; SP.spur = []; sichern(); api.spurZeigen(false); postZeigen(el);
      flou.say('Der Kurs beginnt ' + M.STARTMARKEN.find(m => m.id === M.kurs(SP.post).start).kurz + '. Ohne Kompass weißt du nicht, wo Norden ist.', 'look'); }, k ? 'btn soft' : 'btn');
    if (k && SP.spur?.length > 1) knopf(r, api.spurAn ? 'Weg ausblenden' : 'Weg und Kurs zeigen', () => { api.spurZeigen(!api.spurAn); postZeigen(el); }, 'btn soft');
  }
  function eigenZeigen(el) {
    el.innerHTML = '';
    if (SP.vergraben) { const z = M.eigenerKurs(SP.vergraben.x, SP.vergraben.z); el.appendChild(h('div', { cls: 'post eigen' }, '<b>Dein Kurs zu: ' + esc(api.ALLE[SP.vergraben.id].name) + '</b>' + z.map(t => '<span>' + esc(t) + '</span>').join('')));
      el.appendChild(h('p', { cls: 'af-h' }, 'Lies ihn jemandem vor, der suchen soll. Wer am richtigen Ort gräbt, findet das Stück wieder.')); }
    else el.appendChild(h('p', { cls: 'st-p' }, 'Vergrab selbst ein Fundstück: Nimm die Schaufel und grab im Sand, während du etwas im Rucksack hast. Hier steht dann der Kurs dazu.'));
  }
  function vergraben(x, z) {
    if (SP.vergraben) { flou.say('Du hast schon etwas vergraben. Grab es erst wieder aus. Der Kurs steht im Fundbüro.', 'look'); return; }
    const id = SP.rs[SP.rs.length - 1]; SP.rs.pop(); SP.fund[id] = 'vergraben'; SP.vergraben = { id, x: +x.toFixed(1), z: +z.toFixed(1) }; sichern(); api.rucksackAnzeige();
    flou.say('Du hast ' + api.ALLE[id].name + ' vergraben. Im Fundbüro steht jetzt der Kurs dazu.', 'nod'); aktualisiere();
  }

  /* ====================================================================== Strand */
  const strand = { id: 'strand', name: 'Strand', pos: [-30, 40], blick: [[-12, 15, 62], [-30, 0, 40]], steh: [-22, 44, Math.PI / 2],
    oeffne(el) {
      absatz(el, 'Hier liegt Strandgut im Sand. Halte den Magnetstab über ein Fundstück: Springt es an, steckt Eisen darin. Tippen legt es in den Rucksack.');
      const r = reihe(el); knopf(r, 'Magnetstab nehmen', () => api.setWerkzeug('stab')); knopf(r, 'Hand nehmen', () => api.setWerkzeug('hand'), 'btn soft');
      el.appendChild(h('p', { cls: 'mini' }, 'Was nicht anspringt, hebst du mit der Hand auf.'));
      const pl = mehr(el, 'Deine Prüfliste');
      absatz(el, 'Drei Dinge aus Eisen sieht man nicht. Der Federzug am Magnetstab zeigt dir, wenn du nah dran bist.');
      const svg = svgEl(360, 150, 'Die drei Verstecke im Schnitt'); el.appendChild(svg);
      const fr = h('div'); el.appendChild(fr);
      const update = () => { const V = SP.versteckt;
        const fund = (x, k) => V[k] ? pille(x, 136, 'gefunden', { f: '#e7f2e4', s: GRUEN }) : pille(x, 136, 'noch versteckt', { f: '#fff' });
        svg.innerHTML = '<rect width="360" height="150" fill="#fff"/>'
          /* unter dem Sand */ + '<rect x="8" y="10" width="108" height="56" fill="#eef3fb"/><rect x="8" y="66" width="108" height="50" fill="' + SAND + '"/><path d="M8 66 H116" stroke="' + FELS + '" stroke-width="1.5"/>'
          + (V.schrauben ? '' : '<g transform="translate(62 96)"><rect x="-22" y="-3" width="44" height="6" rx="3" fill="' + EISEN + '"/><circle cx="-24" cy="0" r="6" fill="none" stroke="' + EISEN + '" stroke-width="3"/><circle cx="24" cy="0" r="6" fill="none" stroke="' + EISEN + '" stroke-width="3"/></g>') + txt(62, 28, 'unter dem Sand', { g: 12, w: 800 })
          /* im Wasser */ + '<rect x="126" y="10" width="108" height="56" fill="#eef3fb"/><rect x="126" y="54" width="108" height="62" fill="' + WASSER + '" opacity=".8"/><path d="M126 116 H234" stroke="' + FELS + '" stroke-width="2"/>'
          + (V.kette ? '' : '<g transform="translate(180 108)"><ellipse rx="10" ry="5" fill="none" stroke="' + EISEN + '" stroke-width="3"/><ellipse cx="16" rx="10" ry="5" fill="none" stroke="' + EISEN + '" stroke-width="3"/></g>') + txt(180, 28, 'im Wasser', { g: 12, w: 800 })
          /* in der Flasche */ + '<rect x="244" y="10" width="108" height="106" fill="#eef3fb"/><path d="M244 104 H352" stroke="' + FELS + '" stroke-width="1.5"/><g transform="translate(298 88)"><rect x="-40" y="-14" width="62" height="28" rx="12" fill="' + WASSER + '" opacity=".45" stroke="' + INK + '" stroke-width="1.5"/><rect x="22" y="-6" width="14" height="12" fill="' + WASSER + '" opacity=".45" stroke="' + INK + '" stroke-width="1.5"/><rect x="36" y="-5" width="7" height="10" rx="2" fill="' + HOLZ + '"/>'
          + '<rect x="' + (V.klammer ? 14 : -28) + '" y="' + (V.klammer ? -4 : 7) + '" width="16" height="6" rx="3" fill="none" stroke="' + GRAU + '" stroke-width="2"/></g>' + txt(298, 28, 'in der Flasche', { g: 12, w: 800 })
          + fund(62, 'schrauben') + fund(180, 'kette') + fund(298, 'klammer');
        fr.innerHTML = ''; pruefliste(pl); };
      aktuell.update = update; update();
    } };

  /* ====================================================================== Schrottplatz: Tor mit Spind, Kran */
  const DINGE = [
    { id: 'karte', name: 'Bankkarte mit Magnetstreifen', rein: true, satz: 'Ein starker Magnet kann den Magnetstreifen unlesbar machen.' },
    { id: 'uhr', name: 'Armbanduhr', rein: true, satz: 'In der Uhr stecken winzige Teile aus Stahl. Ein starker Magnet kann sie stören, dann geht die Uhr falsch.' },
    { id: 'kompass', name: 'Dein Kompass', rein: true, nurGebaut: true, satz: 'Ein starker Magnet kann die Nadel umdrehen. Dann zeigt sie in die falsche Richtung.' },
    { id: 'flasche', name: 'Trinkflasche aus Kunststoff', rein: false, satz: 'Kunststoff wird nicht angezogen. Die Flasche darf mit.' },
    { id: 'heft', name: 'Heft', rein: false, satz: 'Papier wird nicht angezogen. Das Heft darf mit.' }];
  let schrottTab = 0;
  const schrott = { id: 'schrott', labor: true, name: 'Schrottplatz', pos: [34, 4], blick: [[22, 20, 26], [42, 0, 6]], steh: [28.5, 7, -Math.PI / 2],
    oeffne(el) {
      tabs(el, ['Tor und Spind', 'Kran'], schrottTab, i => { schrottTab = i; inhalt(); });
      const box = h('div'); el.appendChild(box);
      function inhalt() { box.innerHTML = ''; aktuell.tick = null; aktuell.update = null; if (schrottTab === 0) spindBlatt(box); else kranBlatt(box); }
      inhalt();
    } };
  function spindBlatt(el) {
    absatz(el, 'Hinter dem Zaun arbeitet ein Kran mit einem sehr starken Magneten. Was lässt du vorher hier im Spind?');
    const sch = svgEl(360, 120, 'Warnschild: verboten für Herzschrittmacher, Uhren und Karten'); el.appendChild(sch);
    sch.innerHTML = '<rect width="360" height="120" fill="#fff"/><rect x="70" y="8" width="220" height="104" rx="14" fill="#fff" stroke="' + INK + '" stroke-width="3"/>'
      + [[130, 'herz'], [230, 'uhr']].map(([x, k]) => '<circle cx="' + x + '" cy="60" r="36" fill="none" stroke="' + ROT + '" stroke-width="7"/>'
        + (k === 'herz' ? '<path d="M' + x + ' 76 C' + (x - 30) + ' 56 ' + (x - 16) + ' 36 ' + x + ' 50 C' + (x + 16) + ' 36 ' + (x + 30) + ' 56 ' + x + ' 76 Z" fill="' + INK + '"/><rect x="' + (x - 5) + '" y="52" width="10" height="12" fill="#fff"/>'
          : '<circle cx="' + (x - 8) + '" cy="60" r="13" fill="none" stroke="' + INK + '" stroke-width="4"/><path d="M' + (x - 8) + ' 60 V52 M' + (x - 8) + ' 60 L' + (x - 2) + ' 63" stroke="' + INK + '" stroke-width="3"/><rect x="' + (x + 8) + '" y="48" width="16" height="24" rx="2" fill="' + INK + '"/><rect x="' + (x + 8) + '" y="53" width="16" height="4" fill="#fff"/>')
        + '<path d="M' + (x - 25) + ' 35 L' + (x + 25) + ' 85" stroke="' + ROT + '" stroke-width="7"/>').join('');
    const ul = h('ul', { cls: 'spind' }); el.appendChild(ul); const fr = h('div'); el.appendChild(fr);
    SP.spind = SP.spind || {};
    const update = () => { ul.innerHTML = '';
      DINGE.forEach(d => { if (d.nurGebaut && !SP.gebaut) return; const drin = !!SP.spind[d.id]; const li = h('li', { cls: drin ? 'drin' : '' });
        li.appendChild(h('div', { cls: 'sp-t' }, '<b>' + esc(d.name) + '</b>' + (SP.spindSatz?.[d.id] ? '<span>' + esc(d.satz) + '</span>' : '')));
        const b = h('button', { type: 'button', cls: 'chip' + (drin ? ' on' : '') }, drin ? 'Im Spind' : 'In den Spind'); b.setAttribute('aria-pressed', drin);
        b.onclick = () => { SP.spind[d.id] = !drin; SP.spindSatz = SP.spindSatz || {}; SP.spindSatz[d.id] = 1; sichern(); api.klick();
          if (!drin && !d.rein) flou.say('Das darf mit. ' + (d.id === 'heft' ? 'Papier' : 'Kunststoff') + ' merkt nichts vom Magneten. Nimm es wieder heraus.', 'look');
          spindPruefen(); update(); }; li.appendChild(b); ul.appendChild(li); });
      fr.innerHTML = ''; abschluss(fr, 'spind'); };
    aktuell.update = update; update();
  }
  /* Haken erst, wenn Karte, Uhr (und Kompass) drin sind und nichts, was mitdarf */
  function spindPruefen() { const s = SP.spind || {}; if (s.karte && s.uhr && (!SP.gebaut || s.kompass) && !s.flasche && !s.heft) bereit('spind'); }
  function kranBlatt(el) {
    absatz(el, 'Der Kran hat einen Dauermagneten mit Hebel. Hebel an: Der Magnet hält. Hebel ab: Er lässt los.'); el.appendChild(h('p', { cls: 'mini' }, 'Große Schrottkräne haben Elektromagnete. Die schaltet man mit Strom ein und aus.'));
    const K = api.kran;
    const sl = (id, label, min, max, step, wert, fmt, set) => { const w = h('div', { cls: 'sl' }); w.innerHTML = '<div class="slt"><label for="' + id + '">' + label + '</label><b id="' + id + '-w"></b></div><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + wert + '">';
      el.appendChild(w); const inp = w.querySelector('input'), b = w.querySelector('b'); const zeig = () => { b.textContent = fmt(+inp.value); }; inp.oninput = () => { set(+inp.value); zeig(); api.kranSichern(); }; zeig(); return inp; };
    /* Reihenfolge fürs Bedienen: Draufsicht (Ziel tippen), Hebel und Höhe direkt darunter, Feinregler danach */
    const svg = svgEl(330, 340, 'Draufsicht auf den Schrottplatz. Tippen setzt das Ziel der Magnetplatte.'); svg.classList.add('kran-svg'); el.appendChild(svg);
    el.appendChild(h('p', { cls: 'mini' }, 'Draufsicht, Norden ist oben. Tipp hinein, dann fährt der Kran dorthin.'));
    const r = reihe(el); const hb = knopf(r, '', () => { api.hebel(!K.hebel); hz(); });
    const hz = () => { hb.textContent = K.hebel ? 'Hebel ab: loslassen' : 'Hebel an: festhalten'; hb.setAttribute('aria-pressed', K.hebel); };
    hz();
    const seil = sl('k-seil', 'Höhe der Platte', 0.2, M.KRAN.hMax, 0.1, K.seil.toFixed(1), v => v.toFixed(1).replace('.', ',') + ' m', v => K.seil = v);
    const stand = h('p', { cls: 'st-erg' }); el.appendChild(stand);
    const dreh = sl('k-dreh', 'Drehen', 0, 359, 1, Math.round((M.grad(K.dreh) % 360 + 360) % 360), v => v + '°', v => K.dreh = v * Math.PI / 180);
    const aus = sl('k-aus', 'Ausladung', M.KRAN.ausMin, M.KRAN.ausMax, 0.1, K.aus.toFixed(1), v => v.toFixed(1).replace('.', ',') + ' m', v => K.aus = v);
    const fr = h('div'); el.appendChild(fr);
    const S = 13.5, px = x => (x - 31) * S + 5, pz = z => (z + 5) * S + 5;
    const zeichne = () => { const T = api.TEILE, [kx, kz] = M.kranPlatte(K.dreh, K.aus); let s = '<rect width="330" height="340" fill="#fff"/><rect x="' + px(31) + '" y="' + pz(-5) + '" width="' + 23 * S + '" height="' + 24 * S + '" fill="#efe9e1" stroke="' + FELS + '" stroke-width="2"/>'
        + '<path d="M' + px(31) + ' ' + pz(5) + ' V' + pz(9) + '" stroke="#fff" stroke-width="4"/>' + txt(px(31) + 8, pz(7) + 4, 'Tor', { a: 'start', g: 12 });
      const C_ = M.CONTAINER; s += '<rect x="' + px(C_.x - C_.b / 2) + '" y="' + pz(C_.z - C_.t / 2) + '" width="' + C_.b * S + '" height="' + C_.t * S + '" fill="none" stroke="' + ROST + '" stroke-width="4"/>' + txt(px(C_.x), pz(C_.z + C_.t / 2) + 15, 'Container', { g: 12, w: 800 });
      for (const r_ of [M.KRAN.ausMin, M.KRAN.ausMax]) s += '<circle cx="' + px(M.KRAN.x) + '" cy="' + pz(M.KRAN.z) + '" r="' + r_ * S + '" fill="none" stroke="' + FELS + '" stroke-width="1" stroke-dasharray="4 5" opacity=".6"/>';
      for (const id in T) { const t = T[id]; const c = '#' + t.t.farbe.toString(16).padStart(6, '0'); s += '<rect x="' + (px(t.x) - t.t.w * S / 2).toFixed(1) + '" y="' + (pz(t.z) - t.t.d * S / 2).toFixed(1) + '" width="' + (t.t.w * S).toFixed(1) + '" height="' + (t.t.d * S).toFixed(1) + '" rx="2" fill="' + c + '" stroke="' + INK + '" stroke-width="' + (t.an ? 2.5 : 1.2) + '"' + (t.an ? ' stroke-dasharray="4 3"' : '') + '/>'; }
      s += '<line x1="' + px(M.KRAN.x) + '" y1="' + pz(M.KRAN.z) + '" x2="' + px(kx).toFixed(1) + '" y2="' + pz(kz).toFixed(1) + '" stroke="' + ROST + '" stroke-width="6" stroke-linecap="round"/><circle cx="' + px(M.KRAN.x) + '" cy="' + pz(M.KRAN.z) + '" r="9" fill="' + EISEN + '"/>';
      s += '<circle cx="' + px(kx).toFixed(1) + '" cy="' + pz(kz).toFixed(1) + '" r="' + (0.62 * S).toFixed(1) + '" fill="' + EISEN + '" stroke="' + (K.hebel ? BLAU : INK) + '" stroke-width="' + (K.hebel ? 4 : 1.5) + '"/>';
      s += pille(318, 22, K.hebel ? 'Hebel an' : 'Hebel ab', { a: 'end', f: K.hebel ? BLAU : '#fff', tf: K.hebel ? '#fff' : INK, s: K.hebel ? BLAU : INK });
      svg.innerHTML = s;
      const imC = M.SCHROTT_EISEN.filter(id => T[id].imC && !T[id].an).map(id => T[id].t.name);
      const st = 'Am Magneten: ' + (K.haengt.length ? K.haengt.map(t => t.t.name).join(', ') : 'nichts') + '. Im Container: ' + (imC.length ? imC.join(', ') : 'noch nichts') + '.';
      if (stand.textContent !== st) stand.textContent = st; };
    svg.addEventListener('pointerdown', e => { const q = window.SIM.pos(svg, e); const x = (q[0] - 5) / S + 31, z = (q[1] - 5) / S - 5; const dx = x - M.KRAN.x, dz = z - M.KRAN.z;
      K.aus = cl(Math.hypot(dx, dz), M.KRAN.ausMin, M.KRAN.ausMax); K.dreh = Math.atan2(dx, -dz); if (K.dreh < 0) K.dreh += 2 * Math.PI;
      dreh.value = Math.round(M.grad(K.dreh)) % 360; aus.value = K.aus.toFixed(1); dreh.dispatchEvent(new Event('input')); aus.dispatchEvent(new Event('input')); });
    window.SIM?.reglerIn(el);   /* Regler im Stil der Labore */
    let t = 0; aktuell.tick = dt => { t += dt; if (t > 0.1) { t = 0; zeichne(); } }; void seil;
    aktuell.update = () => { hz(); zeichne(); fr.innerHTML = ''; abschluss(fr, 'kran'); };
    aktuell.update();
    if (!SP.kranTip) { SP.kranTip = 1; sichern(); flou.say('Fahr die Platte über ein Teil, senk sie ab und leg den Hebel an. Was anspringt, bringst du über den Container.', 'look'); }
  }

  /* ====================================================================== Werkstatt am Leuchtturm */
  SP.protokoll = SP.protokoll || [];
  SP.saege = SP.saege || { teile: 1, gep: [], brille: false, brilleMal: false };
  let werkTab = 0;
  const werk = { id: 'werk', labor: true, name: 'Leuchtturm mit Werkstatt', pos: [0, -35], blick: [[13, 10, -24], [0, 1.6, -40.5]], steh: [0, -34, 0],
    oeffne(el) {
      const st = h('p', { cls: 'nadel-st' }); el.appendChild(st);
      tabs(el, ['Streichen', 'Kompass bauen', 'Amboss und Esse', 'Säge und Brille'], werkTab, i => { werkTab = i; inhalt(); });
      const box = h('div'); el.appendChild(box);
      const status = () => { const n = N(); st.innerHTML = '<b>Deine Nadel</b> hält ' + M.klammern(n) + ' Klammern · ' + (n.korken ? 'schwimmt auf dem Korken' : 'liegt auf der Werkbank') + ' · ' + (n.rot ? 'ein Ende ist rot' : 'noch nicht angemalt'); };
      function inhalt() { box.innerHTML = ''; aktuell.tick = null; aktuell.update = null; status(); [streichBlatt, bauBlatt, essBlatt, saegeBlatt][werkTab](box, status); }
      inhalt();
    } };
  /* gemeinsame Zeichnung: Nadel waagrecht mit Klammern an beiden Enden */
  function nadelQuer(n, y, x0 = 70, x1 = 290) {
    let s = '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + GRAU + '" stroke-width="7" stroke-linecap="round"/><line x1="' + x0 + '" y1="' + (y - 2) + '" x2="' + x1 + '" y2="' + (y - 2) + '" stroke="#fff" stroke-width="1.5" opacity=".7"/>';
    if (n.rot) { const xr = n.rot > 0 ? x1 : x0; s += '<line x1="' + (n.rot > 0 ? x1 - 34 : x0) + '" y1="' + y + '" x2="' + (n.rot > 0 ? x1 : x0 + 34) + '" y2="' + y + '" stroke="' + ROT + '" stroke-width="7" stroke-linecap="round"/>'; void xr; }
    s += txt(x1 + 4, y + 26, 'Ende A', { a: 'end', g: 12, f: '#77716a' }) + txt(x0 - 4, y + 26, 'Ende B', { a: 'start', g: 12, f: '#77716a' });
    const k = M.klammern(n); for (const x of [x0, x1]) for (let i = 0; i < k; i++) s += '<rect x="' + (x - 4 + (i % 2) * 3) + '" y="' + (y + 6 + i * 11) + '" width="8" height="13" rx="4" fill="none" stroke="' + EISEN + '" stroke-width="2"/>';
    return s;
  }
  function streichBlatt(el, status) {
    absatz(el, 'Zieh den Magneten über die Nadel, immer in dieselbe Richtung. Am Ende abheben und neu ansetzen. Die Büroklammern zeigen, wie stark deine Nadel ist.');
    const svg = svgEl(360, 210, 'Nadel auf der Werkbank mit Magnet zum Streichen'); el.appendChild(svg);
    const r = reihe(el); knopf(r, 'Strich nach rechts', () => strich(1)); knopf(r, 'Strich nach links', () => strich(-1));
    const tw = h('div', { cls: 'tabw' }); el.appendChild(tw);
    const r2 = reihe(el); knopf(r2, 'Protokoll leeren', () => { SP.protokoll = []; sichern(); tabelle(); }, 'btn soft');
    const fr = h('div'); el.appendChild(fr);
    let mx = 40, anim = null, zug = null;
    const zeichne = () => { const n = N(); svg.innerHTML = '<rect width="360" height="210" fill="#fff"/>' + '<rect x="0" y="118" width="360" height="92" fill="#f1ebe3"/>' + nadelQuer(n, 112)
        + '<g transform="translate(' + mx.toFixed(1) + ' 64)"><rect x="-14" y="-40" width="28" height="22" fill="' + ROT + '" stroke="' + INK + '" stroke-width="1.6"/><rect x="-14" y="-18" width="28" height="22" fill="' + GRUEN + '" stroke="' + INK + '" stroke-width="1.6"/>'
        + txt(0, -24, 'N', { g: 12, w: 800, f: '#fff' }) + txt(0, -2, 'S', { g: 12, w: 800, f: '#fff' }) + (anim || zug ? '' : '<circle r="26" cy="-18" fill="none" stroke="' + BLAU + '" stroke-width="2" opacity=".6"/>') + '</g>'
        + pille(350, 20, M.klammern(n) + ' Klammern', { a: 'end' }); };
    const tabelle = () => { const P = SP.protokoll; tw.innerHTML = '<table><thead><tr><th>Striche</th><th>Klammern</th></tr></thead><tbody>' + (P.length ? P.slice(-40).map(([s, k]) => '<tr><td>' + s + '</td><td>' + k + '</td></tr>').join('') : '<tr><td class="leer" colspan="2">Noch keine Striche.</td></tr>') + '</tbody></table>'; tw.scrollTop = 1e6; };
    function strich(d) {
      if (anim) return; const n = N(); M.streichen(n, d); SP.protokoll.push([n.striche, M.klammern(n)]); if (SP.protokoll.length > 60) SP.protokoll.shift(); sichern(); api.klick();
      const a0 = d > 0 ? 50 : 310, a1 = d > 0 ? 310 : 50; if (RM) { mx = a1; zeichne(); } else { const t0 = performance.now(); anim = () => { const e = Math.min(1, (performance.now() - t0) / 450); mx = a0 + (a1 - a0) * e; zeichne(); if (e < 1) requestAnimationFrame(anim); else { anim = null; zeichne(); } }; anim(); }
      tabelle(); status(); fr.innerHTML = ''; abschluss(fr, 'kompass'); pruefeKompass();
      if (n.striche === 3 && !SP.strichTip) { SP.strichTip = 1; sichern(); flou.say('Schau auf die Klammern. Was passiert, wenn du die Richtung wechselst?', 'look'); }
    }
    window.SIM.zieh(svg, { touch: 'pan-y', trifft: q => Math.abs(q[0] - mx) < 28 && q[1] > 20 && q[1] < 95 ? 'm' : null,
      start: (g, q) => { zug = { a: q[0], min: q[0], max: q[0] }; }, weiter: (g, q) => { mx = cl(q[0], 30, 330); zug.min = Math.min(zug.min, mx); zug.max = Math.max(zug.max, mx); zeichne(); },
      ende: () => { const z = zug; zug = null; if (z && z.max - z.min >= 160) { const d = mx > z.a ? 1 : -1; const m0 = mx; strich(d); mx = m0; } zeichne(); } });
    zeichne(); tabelle(); abschluss(fr, 'kompass');
    aktuell.update = () => { zeichne(); tabelle(); status(); fr.innerHTML = ''; abschluss(fr, 'kompass'); };
  }
  function pruefeKompass() { const n = N(); if (M.istKompass(n) && !SP.gebaut) { SP.gebaut = 1; SP.ablese = SP.ablese ?? true; sichern(); api.kompassNeu(); setTimeout(() => flou.say('Dein Kompass ist fertig. Du siehst ihn jetzt in der Ecke. Das N liegt unter dem roten Ende. Oben am Pfeil liest du ab, wohin du schaust.', 'joyHop'), 400); }
    if (M.istKompass(n)) bereit('kompass'); }
  function bauBlatt(el, status) {
    absatz(el, 'Leg die Nadel auf den Korken. Dann kann sie sich frei drehen. Mal das Ende rot an, das nach Norden zeigt.'); el.appendChild(h('p', { cls: 'mini' }, 'Die Windrose im Pflaster hilft dir. Mittags zeigen alle Schatten nach Norden.'));
    const svg = svgEl(360, 240, 'Schale mit Wasser von oben, Nadel auf dem Korken'); el.appendChild(svg);
    const r = reihe(el); const bAuf = knopf(r, '', () => { const n = N(); n.korken = !n.korken; n.omega = 0; sichern(); status(); zeichne(); pruefeKompass(); knopfe(); });
    const r2 = reihe(el); knopf(r2, 'Ende A rot anmalen', () => malen(1), 'chip'); knopf(r2, 'Ende B rot anmalen', () => malen(-1), 'chip'); knopf(r2, 'Abwischen', () => malen(0), 'chip');
    const hin = h('p', { cls: 'st-erg' }); el.appendChild(hin);
    const fr = h('div'); el.appendChild(fr);
    const knopfe = () => { bAuf.textContent = N().korken ? 'Nadel vom Korken nehmen' : 'Nadel auf den Korken legen'; };
    function malen(r_) { const n = N(); n.rot = r_; sichern(); status(); zeichne(); pruefeKompass(); hinweis(); fr.innerHTML = ''; abschluss(fr, 'kompass'); if (r_) api.klick(); }
    const hinweis = () => { const n = N(); let t;
      if (Math.abs(n.m) < 0.15) t = 'Die Nadel bewegt sich kaum. Sie ist noch kaum magnetisch. Streich sie zuerst.';
      else if (Math.abs(n.m) < 0.65) t = 'Die Nadel dreht sich, aber träge. Für einen guten Kompass braucht sie mindestens 4 Klammern.';
      else if (!n.korken) t = 'Die Nadel ist stark genug. Leg sie auf den Korken.';
      else if (!n.rot) t = 'Warte, bis die Nadel still steht. Welches Ende zeigt nach Norden?';
      else t = 'Dein Kompass ist fertig. Das rote Ende soll der Nordpol sein. Das andere Ende ist dann der Südpol. Es bleibt bei dir grau. Ob du das richtige Ende angemalt hast, prüfst du selbst: an der Windrose im Pflaster.';
      if (hin.textContent !== t) hin.textContent = t; };
    const zeichne = () => { const n = N(); let s = '<rect width="360" height="240" fill="#fff"/><circle cx="180" cy="120" r="104" fill="#d8d1c7"/>';
      [['N', 0], ['O', 90], ['S', 180], ['W', 270]].forEach(([t, a]) => { const r_ = 92; s += txt((180 + r_ * Math.sin(a * Math.PI / 180)).toFixed(1), (125 - r_ * Math.cos(a * Math.PI / 180)).toFixed(1), t, { g: 14, w: 800, f: FELS }); });
      s += '<circle cx="180" cy="120" r="78" fill="#fff" stroke="' + INK + '" stroke-width="2"/><circle cx="180" cy="120" r="72" fill="' + WASSER + '" opacity=".55"/>';
      if (n.korken) { s += '<circle cx="180" cy="120" r="20" fill="' + HOLZ + '" stroke="' + INK + '" stroke-width="1.5"/>'; const a = M.grad(n.theta);
        s += '<g transform="translate(180 120) rotate(' + a.toFixed(1) + ')"><line x1="0" y1="-62" x2="0" y2="62" stroke="' + GRAU + '" stroke-width="6" stroke-linecap="round"/>' + (n.rot ? '<line x1="0" y1="' + (n.rot > 0 ? -62 : 30) + '" x2="0" y2="' + (n.rot > 0 ? -30 : 62) + '" stroke="' + ROT + '" stroke-width="6" stroke-linecap="round"/>' : '') + '</g>';
        const ax = 180 + 74 * Math.sin(n.theta), ay = 120 - 74 * Math.cos(n.theta), bx = 180 - 74 * Math.sin(n.theta), by = 120 + 74 * Math.cos(n.theta);
        s += pille(ax, ay, 'A', { g: 12 }) + pille(bx, by, 'B', { g: 12 }); }
      else { s += '<g transform="translate(330 120)"><line x1="0" y1="-62" x2="0" y2="62" stroke="' + GRAU + '" stroke-width="6" stroke-linecap="round"/>' + (n.rot ? '<line x1="0" y1="' + (n.rot > 0 ? -62 : 30) + '" x2="0" y2="' + (n.rot > 0 ? -30 : 62) + '" stroke="' + ROT + '" stroke-width="6" stroke-linecap="round"/>' : '') + '<circle r="26" fill="none" stroke="' + BLAU + '" stroke-width="2" opacity=".6"/></g>' + pille(330, 44, 'A', { g: 12 }) + pille(330, 196, 'B', { g: 12 }); }
      svg.innerHTML = s; hinweis(); };
    window.SIM.zieh(svg, { trifft: q => !N().korken && Math.abs(q[0] - 330) < 30 ? 'n' : null, ende: (g, q) => { if (q && Math.hypot(q[0] - 180, q[1] - 120) < 90) { N().korken = true; N().omega = 0; sichern(); status(); pruefeKompass(); knopfe(); } zeichne(); } });
    knopfe(); zeichne(); abschluss(fr, 'kompass');
    let t = 0; aktuell.tick = dt => { const n = N(); if (n.korken && !SP.gebaut) M.nadelSchritt(n, M.feld(-0.2, -40.6, SP.pol || 1), dt); t += dt; if (t > 1 / 30) { t = 0; zeichne(); } };
    aktuell.update = () => { knopfe(); zeichne(); status(); fr.innerHTML = ''; abschluss(fr, 'kompass'); };
  }
  function essBlatt(el, status) {
    absatz(el, 'Hier kannst du ausprobieren, was einer magnetisierten Nadel schadet. Starke Schläge und große Hitze bringen die Elementarmagnete durcheinander.');
    if (!SP.essTip) { SP.essTip = 1; sichern(); flou.say('Das bringt die Ordnung in deiner Nadel durcheinander. Probier es ruhig aus. Du kannst sie danach wieder magnetisieren.', 'sense'); }
    const svg = svgEl(360, 250, 'Nadel mit Klammern und Modell der Elementarmagnete'); el.appendChild(svg);
    const r = reihe(el); knopf(r, 'Mit dem Hammer schlagen', () => tun('hammer')); const be = knopf(r, 'In der Esse glühen', () => tun('esse')); knopf(r, 'Fallen lassen', () => tun('fallen'), 'btn soft');
    el.appendChild(h('p', { cls: 'mini' }, 'Glühen ist gefährlich. In der Schule zeigt das nur die Lehrkraft.'));
    const erg = h('p', { cls: 'st-erg' }); el.appendChild(erg);
    let glueht = false;
    const zeichne = () => { const n = N(); let s = '<rect width="360" height="250" fill="#fff"/>' + nadelQuer(n, 40);
      s += '<rect x="20" y="150" width="320" height="86" rx="12" fill="#f3effc"/>' + pille(30, 150, 'Modell', { a: 'start', f: LILA, s: LILA, tf: '#fff', g: 12 });
      const r_ = zufall(7), ord = Math.abs(n.m), sg = n.m >= 0 ? 180 : 0;   /* m > 0: Ende A (rechts) ist Nordpol, rotes Ende der Elementarmagnete nach rechts */
      for (let i = 0; i < 14; i++) { const x = 44 + (i % 7) * 44, y = 182 + Math.floor(i / 7) * 32; s += elem(x, y, sg + (r_() - 0.5) * 360 * (1 - ord) * (glueht ? 1.4 : 1)); }
      s += txt(180, 246, 'Wir stellen uns vor: Elementarmagnete in deiner Nadel', { g: 12, f: '#77716a' });
      svg.innerHTML = s; };
    function tun(was) { const n = N(); const k0 = M.klammern(n);
      if (was === 'esse') { if (glueht) return; glueht = true; be.disabled = true; api.esse(3); erg.textContent = 'Die Nadel glüht …'; zeichne();
        setTimeout(() => { M.esse(n); glueht = false; be.disabled = false; sichern(); zeichne(); status(); erg.textContent = 'Nach dem Glühen hält die Nadel ' + M.klammern(n) + ' Klammern. Die große Hitze hat die Elementarmagnete durcheinandergebracht.'; }, 3000); return; }
      if (was === 'hammer') M.hammer(n); else M.fallen(n); sichern(); api.klick(); zeichne(); status();
      erg.textContent = (was === 'hammer' ? 'Ein starker Schlag. ' : 'Die Nadel fällt auf den Boden. ') + 'Vorher ' + k0 + ', jetzt ' + M.klammern(n) + ' Klammern.' + (was === 'fallen' && M.klammern(n) === k0 ? ' Ein leichter Stoß ändert wenig.' : ''); }
    zeichne(); aktuell.update = () => { zeichne(); status(); };
  }
  function saegeBlatt(el, status) {
    absatz(el, 'Das ist ein Stabmagnet ohne Farbe. Säg ihn durch und prüf jedes Ende mit deiner Nadel. Tipp dazu auf ein Ende.');
    const S_ = SP.saege; const svg = svgEl(360, 250, 'Stabmagnet, in Stücke gesägt'); el.appendChild(svg);
    const r = reihe(el); const bs = knopf(r, '', () => { if (S_.teile >= 4) { S_.teile = 1; } else S_.teile *= 2; S_.gep = []; sichern(); api.klick(); zeichne(); knoepfe(); pruefe(); });
    const bb = knopf(r, '', () => { S_.brille = !S_.brille; if (S_.brille && !S_.brilleMal) { S_.brilleMal = true; flou.say('Die Modellbrille zeigt ein Denkbild. Wir stellen uns Eisen aus winzigen Magneten vor, den Elementarmagneten. Das ist ein Modell, kein Foto vom Eisen.', 'look'); } sichern(); zeichne(); knoepfe(); pruefe(); }, 'btn soft');
    const erg = h('p', { cls: 'st-erg' }); el.appendChild(erg); const fr = h('div'); el.appendChild(fr);
    const knoepfe = () => { bs.textContent = S_.teile >= 4 ? 'Neuer Stabmagnet' : (S_.teile === 1 ? 'In der Mitte durchsägen' : 'Beide Stücke durchsägen'); bb.textContent = S_.brille ? 'Modellbrille ab' : 'Modellbrille auf'; bb.setAttribute('aria-pressed', S_.brille); };
    const X0 = 40, L = 280, Y = 70, gap = 16;
    const stuecke = () => { const n = S_.teile, w = (L - gap * (n - 1)) / n; return Array.from({ length: n }, (_, i) => [X0 + i * (w + gap), w]); };
    const enden = () => stuecke().flatMap(([x, w], i) => [[x, i * 2, 'N'], [x + w, i * 2 + 1, 'S']]);
    function zeichne() { const n = N(); let s = '<rect width="360" height="250" fill="#fff"/>';
      for (const [x, w] of stuecke()) { s += '<rect x="' + x.toFixed(1) + '" y="' + (Y - 18) + '" width="' + w.toFixed(1) + '" height="36" rx="4" fill="' + EISEN + '" stroke="' + INK + '" stroke-width="1.6"/>';
        if (S_.brille) { const k = Math.max(1, Math.floor(w / 22)); for (let i = 0; i < k; i++) for (const dy of [-8, 8]) s += elem(x + (i + 0.5) * w / k, Y + dy, 0, 14); } }   /* linkes Ende ist Nordpol: rotes Ende links */
      if (S_.brille) s += pille(X0, Y - 34, 'Modell', { a: 'start', f: LILA, s: LILA, tf: '#fff', g: 12 });
      for (const [x, i, p] of enden()) { const g = S_.gep[i]; s += '<circle cx="' + x.toFixed(1) + '" cy="' + Y + '" r="14" fill="none" stroke="' + BLAU + '" stroke-width="2" opacity="' + (g ? 0 : 0.7) + '"/>';
        if (g) { const malNord = n.rot * Math.sign(n.m) > 0, rotZeigtHin = malNord ? p === 'S' : p === 'N'; s += nadelSvg(x, Y + 50, rotZeigtHin ? (n.rot > 0 ? 0 : 180) : (n.rot > 0 ? 180 : 0), 34, n.rot, { w: 4.5 }) + pille(x, Y + (p === 'N' ? 84 : 112), rotZeigtHin ? 'Südpol' : 'Nordpol', { g: 12 }); } }   /* gestaffelt, damit sich benachbarte Enden nicht überdecken */
      if (S_.brille) { s += '<rect x="20" y="196" width="320" height="44" rx="10" fill="#f3effc"/>' + txt(30, 222, 'deine Nadel', { a: 'start', g: 12, f: '#77716a' }); const r_ = zufall(3), o = Math.abs(n.m);
        for (let i = 0; i < 9; i++) s += elem(124 + i * 23, 218, (n.m >= 0 ? 180 : 0) + (r_() - 0.5) * 360 * (1 - o), 14); }
      svg.innerHTML = s; }
    window.SIM.zieh(svg, { trifft: () => null, tippen: q => { /* das nächste Ende zählt: nach dem Sägen liegen zwei Enden nur 16 px auseinander */
      const e = enden().map(z => [Math.hypot(q[0] - z[0], q[1] - Y), z]).filter(([d]) => d < 24).sort((a, b) => a[0] - b[0])[0]?.[1]; if (!e) return false; const n = N();
      if (!n.rot) { flou.say('Mal zuerst ein Ende deiner Nadel rot an. Dann kannst du mit ihr prüfen.', 'look'); return; }
      if (Math.abs(n.m) < 0.15) { flou.say('Deine Nadel ist kaum magnetisch. Streich sie zuerst, dann kannst du mit ihr prüfen.', 'look'); return; }
      S_.gep[e[1]] = 1; sichern(); api.klick(); zeichne(); pruefe(); } });
    function pruefe() { const n = S_.teile * 2, g = enden().filter(([, i]) => S_.gep[i]).length;
      erg.textContent = 'Geprüft: ' + g + ' von ' + n + ' Enden.' + (g === n && n > 2 ? ' Jedes Stück hat wieder einen Nordpol und einen Südpol.' : '') + (S_.teile === 4 && g === 8 && !S_.brilleMal ? ' Setz jetzt die Modellbrille auf.' : '');
      if (S_.teile === 4 && g === 8 && S_.brilleMal) bereit('saege'); fr.innerHTML = ''; abschluss(fr, 'saege'); }
    el.appendChild(h('p', { cls: 'mini' }, 'Die Pille zeigt, was deine Nadel sagt: Zeigt ihr rotes Ende zum Stab hin, ist dort ein Südpol. Das stimmt nur, wenn du den Nordpol deiner Nadel richtig angemalt hast.'));
    knoepfe(); zeichne(); pruefe(); aktuell.update = () => { zeichne(); pruefe(); status(); };
  }

  /* ====================================================================== Magnetfelsen */
  const fels = { id: 'fels', name: 'Magnetfelsen', pos: [-36, -8], blick: [[-24, 20, 10], [-44, 2, -12]], steh: [-36.5, -6.5, 0.93],
    oeffne(el) {
      absatz(el, 'Dieser dunkle Fels ist selbst ein Magnet. Geh mit deinem Kompass um ihn herum. Schau dabei auf die Nadel.');
      const r = reihe(el); knopf(r, 'Fähnchen hier setzen', () => { const d = Math.hypot(api.du.x - M.FELS.x, api.du.z - M.FELS.z);
        if (d > 45) { flou.say('Geh näher an den Felsen heran. Die Fähnchen gehören in seine Nähe.', 'look'); return; } api.fahneSetzen(); api.klick(); }); knopf(r, 'Alle Fähnchen weg', () => api.fahnenWeg(), 'btn soft');
      if (api.modus !== 'gehen') { const r2 = reihe(el); knopf(r2, 'Gehen', () => api.setModus('gehen'), 'btn soft'); }
      el.appendChild(h('p', { cls: 'mini' }, 'An jedem Fähnchen steht, wie weit die Nadel dort von Norden abweicht. Ein Fähnchen gilt, wenn es weniger als 8° sind und der Fels höchstens 40 m entfernt ist.'));
      const ab = h('p', { cls: 'st-erg' }); el.appendChild(ab);
      const ul = h('ul', { cls: 'fahnen' }); el.appendChild(ul);
      const fr = h('div'); el.appendChild(fr);
      const update = () => { ul.innerHTML = ''; const F = felsAuswertung();
        F.alle.forEach((f, i) => { ul.appendChild(h('li', { cls: f.gilt ? 'ok' : '' }, 'Fähnchen ' + (i + 1) + ': ' + Math.round(f.d) + ' m vom Felsen, ' + M.richtungWort(f.az) + ' · Abweichung ' + Math.round(f.ab) + '°' + (f.gilt ? ' · gilt' : ''))); });
        if (!F.alle.length) ul.appendChild(h('li', {}, 'Noch keine Fähnchen.'));
        if (F.alle.length && !F.ok && F.gute >= 3) ul.appendChild(h('li', {}, 'Steck die drei in verschiedene Richtungen vom Felsen: zum Beispiel eins im Norden, eins im Osten, eins im Süden.'));
        fr.innerHTML = ''; abschluss(fr, 'fels'); };
      aktuell.update = update; update();
      let t = 0; aktuell.tick = dt => { t += dt; if (t < 0.3) return; t = 0; const d = Math.hypot(api.du.x - M.FELS.x, api.du.z - M.FELS.z); const s = 'Du bist ' + Math.round(d) + ' m vom Felsen entfernt.'; if (ab.textContent !== s) ab.textContent = s; };
    } };
  function felsAuswertung() {
    const alle = (SP.fahnen || []).map(([x, z]) => { const d = Math.hypot(x - M.FELS.x, z - M.FELS.z), ab = M.abweichung(x, z, 1); return { x, z, d, ab, az: M.azimut(x - M.FELS.x, z - M.FELS.z), gilt: ab < 8 && d <= 40 }; });
    const g = alle.filter(f => f.gilt); let ok = false;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) for (let k = j + 1; k < g.length; k++) { const w = (a, b) => Math.abs(M.wrap(a.az - b.az)) >= Math.PI / 3; if (w(g[i], g[j]) && w(g[i], g[k]) && w(g[j], g[k])) ok = true; }
    return { alle, ok, gute: g.length };
  }

  /* ====================================================================== Schatzfeld */
  const schatz = { id: 'schatz', name: 'Schatzfeld', pos: [0, -2], blick: [[22, 32, 30], [0, 0, -4]], steh: [0, 6, 0],
    oeffne(el) {
      absatz(el, 'Im Feld stehen drei Startmarken: Steinhaufen, Palme und Boot. Die Flaschenpost sagt dir, wo du startest.');
      const post = h('div'); el.appendChild(post);
      const r = reihe(el); knopf(r, 'Schaufel nehmen', () => api.setWerkzeug('schaufel')); const bn = knopf(r, '', () => api.setNebel(!api.nebel), 'btn soft');
      const fr = h('div'); el.appendChild(fr);
      const update = () => { bn.textContent = api.nebel ? 'Nebel aus' : 'Nebel einschalten'; bn.setAttribute('aria-pressed', api.nebel);
        post.innerHTML = ''; const k = SP.post ? M.kurs(SP.post) : null;
        if (k) { post.appendChild(h('div', { cls: 'post' }, '<b>Flaschenpost Nr. ' + k.seed + '</b>' + M.kursText(k).map(t => '<span>' + esc(t) + '</span>').join('')));
          const r2 = reihe(post); knopf(r2, 'Zur Startmarke gehen', () => { const s = M.STARTMARKEN.find(m => m.id === k.start); if (api.modus !== 'gehen') api.setModus('gehen'); api.du.ziel = [s.x + 1.2, s.z + 1.2]; }, 'btn soft');
          if (SP.spur?.length > 1) knopf(r2, api.spurAn ? 'Weg ausblenden' : 'Weg und Kurs zeigen', () => { api.spurZeigen(!api.spurAn); update(); }, 'btn soft'); }
        else post.appendChild(h('p', { cls: 'af-h' }, 'Hol dir zuerst im Fundbüro eine Flaschenpost.'));
        fr.innerHTML = ''; abschluss(fr, 'schatz'); abschluss(fr, 'nebel'); };
      aktuell.update = update; update();
    } };

  /* ====================================================================== Blick aus dem All */
  const all = { id: 'all', name: 'Blick aus dem All', pos: null,
    oeffne(el) {
      absatz(el, 'Die Insel ist jetzt nur ein Punkt. In der Erde liegt als Modell ein Stabmagnet. Die Erde wirkt wie ein großer Magnet.').classList.add('lang');
      SP.polVersucht = SP.polVersucht || {};
      chips(el, 'Der Magnet in der Erde', [[1, 'Südpol im Norden'], [-1, 'Nordpol im Norden']], SP.pol || 1, p => { SP.pol = p; SP.polVersucht[p > 0 ? 's' : 'n'] = 1; if (p < 0) SP.polInsel = 0; sichern(); api.klick(); erdPruefen(); update(); });
      const erg = h('p', { cls: 'st-erg' }); el.appendChild(erg);
      const r = reihe(el); knopf(r, 'Zurück zur Insel', () => { api.zurueckAusAll(); api.uebersicht(); });
      const fr = h('div'); el.appendChild(fr);
      const update = () => { const p = (SP.pol || 1) > 0;
        erg.textContent = p ? 'Der Nordpol jeder Nadel zeigt nach Norden. In der Nähe des geografischen Nordpols liegt ein magnetischer Südpol.'
          : SP.polInsel ? 'Jetzt zeigen alle Nadeln nach Süden. Dreh den Magneten wieder richtig.' : 'Jetzt zeigen alle Nadeln nach Süden. Flieg zurück und schau, was dein Kompass auf der Insel macht.';
        fr.innerHTML = ''; abschluss(fr, 'erde'); };
      aktuell.update = update; update();
    } };
  /* erfüllt: einmal umgedreht, so auf der Insel gewesen (Kompass zeigt nach Süden), danach wieder richtig gestellt */
  function erdPruefen() { const v = SP.polVersucht || {}; if (v.n && SP.polInsel && (SP.pol || 1) > 0) bereit('erde'); }

  /* ====================================================================== Foto im Seitenblatt */
  function platzhalter(fp) { const k = SKIZZE[fp.ort] || SKIZZE.strand, dunkel = fp.ort === 'all';
    const r_ = zufall(fp.id.length * 97 + fp.titel.length); let wellen = ''; for (let i = 0; i < 5; i++) { const y = 250 + i * 26 + r_() * 8; wellen += '<path d="M0 ' + y.toFixed(0) + ' Q150 ' + (y - 12).toFixed(0) + ' 300 ' + y.toFixed(0) + ' T600 ' + y.toFixed(0) + '" fill="none" stroke="' + (dunkel ? '#4a4470' : '#e9e3da') + '" stroke-width="5"/>'; }
    return '<svg class="foto-ph" viewBox="0 0 600 400" role="img" aria-label="Platzhalter: ' + esc(fp.titel) + ', Foto folgt"><rect width="600" height="400" fill="' + k.himmel + '"/><rect y="210" width="600" height="190" fill="' + k.boden + '"/>' + wellen
      + '<circle cx="' + (dunkel ? 300 : 488) + '" cy="' + (dunkel ? 560 : 86) + '" r="' + (dunkel ? 330 : 34) + '" fill="' + (dunkel ? '#4a97f2' : GELB) + '" opacity="' + (dunkel ? 0.35 : 1) + '"/><path d="M60 210 L150 150 L215 190 L270 160 L340 210 Z" fill="' + k.akzent + '" opacity=".7"/>'
      + '<text x="300" y="300" text-anchor="middle" style="font:800 30px Figtree,sans-serif;fill:' + (dunkel ? '#fff' : INK) + '">' + esc(fp.titel) + '</text>'
      + '<g transform="translate(300 344)"><rect x="-62" y="-18" width="124" height="36" rx="18" fill="#fff" stroke="' + INK + '" stroke-width="2"/><text y="6" text-anchor="middle" style="font:800 17px Figtree,sans-serif;fill:' + INK + '">Foto folgt</text></g></svg>'; }
  function foto(el, fp) {
    const fig = h('figure', { cls: 'foto' }); fig.innerHTML = platzhalter(fp); el.appendChild(fig);
    const nw = h('p', { cls: 'foto-nw', hidden: '' }); el.appendChild(nw);
    const img = new Image(); img.alt = fp.titel; img.decoding = 'async';
    img.onload = () => { if (!img.naturalWidth) return; fig.innerHTML = ''; fig.appendChild(img); if (fp.nachweis) { nw.textContent = fp.nachweis; nw.hidden = false; } };
    img.onerror = () => {}; img.src = fp.datei;
    el.appendChild(h('p', { cls: 'foto-art' }, esc(fp.art) + (fp.spektakulaer ? ' · Staunen' : '')));
    absatz(el, esc(fp.text));
    const w = h('div', { cls: 'bed-eigen' }); w.appendChild(h('p', { cls: 'fq-t' }, esc(fp.frage)));
    const b = h('button', { type: 'button', cls: 'btn soft' }, 'Flous Gedanke'); b.onclick = () => { b.replaceWith(h('p', { cls: 'st-erg' }, esc(fp.flou))); flou.act('nod'); }; w.appendChild(b); el.appendChild(w);
    const n = api.FOTOPUNKTE.filter(f => SP.fotos?.[f.id]).length; el.appendChild(h('p', { cls: 'mini' }, n + ' von ' + api.FOTOPUNKTE.length + ' Fotos entdeckt.'));
  }

  /* ====================================================================== Übersicht: Abschnitte mit ihren Aufträgen (der nächste Schritt steht in der Zeile oben) */
  function uebersicht(ul, fort, fotosEl) {
    /* Auftragsliste wie im Baumhaus (hinter der Pille „Aufträge“ in der Kopfzeile): Nummer im Kreis, Titel, ein Satz; Antippen führt hin */
    if (ul) { ul.innerHTML = ''; AUFTRAEGE.forEach((a, i) => { const ok = erledigt(a.id), st = stufe(a.id); const li = h('li', { cls: ok ? 'ok' : '', tabindex: '0', role: 'button' },
        '<span class="no">' + (i + 1) + '</span><div><b>' + esc(a.titel) + '</b><p>' + esc(a.text) + '</p></div>' + (ok ? '<span class="erl">erledigt</span>' : st > 0 ? '<span class="erl teil">angefangen</span>' : ''));
      const los = () => out.hinfuehren?.(a.id); li.onclick = los; li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); los(); } }; ul.appendChild(li); }); }
    const n = AUFTRAEGE.filter(a => erledigt(a.id)).length; if (fort) fort.textContent = n + ' von ' + AUFTRAEGE.length + ' Aufträgen erledigt';
    const f = api.FOTOPUNKTE.filter(x => SP.fotos?.[x.id]).length; if (fotosEl) fotosEl.textContent = f + ' von ' + api.FOTOPUNKTE.length + ' Fotos entdeckt';
  }

  /* Prüfliste: Was du mit dem Magnetstab geprüft hast (Ergebnisse sichtbar gesammelt) */
  function pruefliste(el) {
    const P = SP.geprueft || {}, ids = Object.keys(P);
    el.innerHTML = '<p class="wl">Was du mit dem Magnetstab geprüft hast</p>';
    const tw = h('div', { cls: 'tabw' }); el.appendChild(tw);
    tw.innerHTML = '<table><thead><tr><th>Fundstück</th><th>springt an?</th></tr></thead><tbody>' + (ids.length ? ids.slice(-30).reverse().map(id => '<tr><td>' + esc(api.ALLE[id]?.name || id) + '</td><td>' + (P[id] ? 'ja' : 'nein') + '</td></tr>').join('')
      : '<tr><td class="leer" colspan="2">Noch nichts geprüft. Halte den Magnetstab über ein Fundstück.</td></tr>') + '</tbody></table>';
  }

  /* ====================================================================== Schritt: Nebelauftrag, Spind, offene Labore */
  let uhr = 0;
  function schritt(dt) {
    aktuell?.tick?.(dt);
    uhr += dt; if (uhr < 0.25) return; uhr = 0;
    const du = api.du;
    /* Im Nebel zurück */
    if (!erledigt('nebel') && !SP.b_nebel && SP.gebaut) {
      const imFeld = Math.hypot(du.x - M.SCHATZFELD.x, du.z - M.SCHATZFELD.z) < M.SCHATZFELD.r;
      if (api.nebel && imFeld && !SP.nebelStart) { SP.nebelStart = 1; sichern(); if (SP.ablese) { api.setAblese(false); setTimeout(() => flou.say('Die Ablesehilfe ist jetzt aus. Lies selbst ab: Das N liegt unter dem roten Ende, oben am Pfeil steht, wohin du schaust. Das Fundbüro liegt im Süden.', 'look'), 5400); } }
      if (SP.nebelStart && api.nebel && (Math.hypot(du.x, du.z - 44) < 6.5 || Math.hypot(du.x - 3.8, du.z - 56) < 4)) {
        if (SP.ablese) { SP.nebelStart = 0; sichern(); flou.say('Du bist angekommen! Für den Auftrag versuch es noch einmal vom Schatzfeld aus, mit der Ablesehilfe aus.', 'nod'); }
        else { SP.nebelStart = 0; sichern(); bereit('nebel'); } }
    }
    /* Sachen aus dem Spind nimmt man wieder mit, wenn man den Schrottplatz verlässt */
    if (SP.spind && Object.values(SP.spind).some(Boolean) && Math.hypot(du.x - 40, du.z - 7) > 32) { SP.spind = {}; sichern(); flou.say('Du hast deine Sachen aus dem Spind wieder mitgenommen.', 'nod'); aktualisiere(); }
  }
  function nebel(an) {
    if (!an && SP.nebelStart && !SP.b_nebel) { SP.nebelStart = 0; sichern(); setTimeout(() => flou.say('Der Nebel ist weg. Für den Auftrag starte noch einmal am Schatzfeld mit Nebel.', 'nod'), 300); }
    if (an && !SP.gebaut && !SP.nebelTip) { SP.nebelTip = 1; setTimeout(() => flou.say('Ohne Kompass verlierst du im Nebel die Richtung. Bau ihn am Leuchtturm.', 'look'), 5400); }
    aktualisiere();
  }
  function aktualisiere() { if (SP.gebaut && !SP.b_fels && felsAuswertung().ok) bereit('fels'); aktuell?.update?.(); if (aktuell?.o) karten(document.querySelector('#ia-karten'), aktuell.o.id); }

  const liste = [buero, strand, schrott, werk, fels, schatz, all];
  for (const o of liste) { const f = o.oeffne; o.oeffne = el => { aktuell = { o, el, update: null, tick: null }; f.call(o, el); }; o.schliesse = () => { aktuell = null; }; }
  const out = { liste, auftraege: AUFTRAEGE, uebersicht, foto, schritt, nebel, vergraben, bereit, aktualisiere,
    rucksack: () => { if (aktuell?.o === buero || aktuell?.o === strand) aktualisiere(); }, onAuftrag: null,
    ABSCHNITTE, ABS_VON, VERM, stufe, tuSatz, tipp, karten, fokusIn, FOKUS, ohneKompass,
    kartenAuffrischen: () => { if (aktuell?.o) karten(document.querySelector('#ia-karten'), aktuell.o.id); },
    tab: (ort, i) => { if (ort === 'schrott') schrottTab = i; if (ort === 'werk') werkTab = i; },
    get offenOrt() { return aktuell?.o?.id || null; } };
  /* alte Stände nachziehen */
  if (SP.gebaut) spindPruefen();
  return out;
}
