/* Drei Häuser im Winter: Seitenblätter (Häuser, Kraftwerk, Zeitungskasten, Briefkasten, Litfaßsäule, Zahlen) und Aufträge.
   Jedes Blatt baut sein HTML und gibt eine Funktion (dt) zurück, die je Bild Anzeigen und kleine SVG-Animationen auffrischt.
   Zahlen in Texten kommen aus modell.js, nie fest im Text. */
import { ZAHLEN, STAND, ARTEN, W } from './zahlen.js';
import { teil2, teil3 } from './blaetter23.js';

export const AUFTR = [
  { id: 'quelle', nr: 1, teil: 1, ort: 'quelle', titel: 'Der Weg zurück zur Quelle', text: 'Verfolge die Wärme in allen drei Häusern zurück bis zur Quelle: Thermostat mindestens auf Stufe 4, Energieweg ansehen, das Kraftwerk besuchen. Zum Schluss ordnest du die Energieträger den Häusern zu.', kompetenz: 'Ich kann den Weg der Energie vom Energieträger bis ins Zimmer beschreiben.', kc: [] },
  { id: 'cop', nr: 2, teil: 1, ort: 'wp', titel: 'Wann wird es knapp?', text: 'Lass das Thermostat bei Nr. 16 auf Stufe 3. Vermute zuerst: Wird die Leistungszahl größer oder kleiner, wenn es draußen kälter wird? Finde dann die wärmste Außentemperatur, bei der die Anzeige unter 2,8 fällt.', kompetenz: 'Ich kann erklären, wovon die Leistungszahl abhängt.', kc: [] },
  { id: 'kw', nr: 3, teil: 1, ort: 'kw', titel: 'Abwärme mit Aufgabe', text: 'Erkläre am Kraftwerk, warum Abwärme entsteht und wofür sie hier noch taugt. Schalte dazu auch einmal auf „ohne Fernwärme“.', kompetenz: 'Ich kann Energieentwertung an einem Beispiel erläutern.', kc: ['kreis-E4', 'kreis-B1'] },
  { id: 'schaetzen', nr: 4, teil: 2, ort: 'zeitung', titel: 'Richtung getroffen', text: 'Schätze drei Schlagzeilen so, dass die Richtung für alle drei Familien stimmt.', kompetenz: 'Ich kann abschätzen, wie sich eine Entscheidung auf Heizkosten auswirkt.', kc: ['kreis-B2'] },
  { id: 'gleich', nr: 5, teil: 2, ort: 'zeitung', titel: 'Gleich teuer', text: 'Stelle mit der eigenen Schlagzeile eine Lage ein, in der Gas und Wärmepumpe gleich viel kosten (auf 15 € genau).', kompetenz: 'Ich kann Preisbestandteile gezielt verändern und das Ergebnis vorhersagen.', kc: ['kreis-B2'] },
  { id: 'eigene', nr: 6, teil: 2, ort: 'zeitung', titel: 'Deine Schlagzeile', text: 'Schreibe eine eigene Schlagzeile und nenne Gewinner und Verlierer.', kompetenz: 'Ich kann eine Maßnahme aus mehreren Blickwinkeln bewerten.', kc: ['kreis-B2'] },
  { id: 'ordnen', nr: 7, teil: 3, ort: 'klima', titel: 'Wer belastet das Klima am meisten?', text: 'Ordne die drei Häuser nach ihrer Klimabilanz und prüfe mit dem Würfel.', kompetenz: 'Ich kann Emissionen verschiedener Heizungen vergleichen.', kc: ['kreis-B1'] },
  { id: 'jahr', nr: 8, teil: 3, ort: 'klima', titel: 'Das Jahr der Fernwärme', text: 'Finde mit dem Zeitschalter das Jahr, in dem die Fernwärme weniger als halb so viel ausstößt wie die Gastherme.', kompetenz: 'Ich kann erklären, warum sich Bilanzen über die Zeit ändern.', kc: ['kreis-B1'] },
  { id: 'empfehlung', nr: 9, teil: 3, ort: 'klima', titel: 'Brief an die Hausversammlung', text: 'Schreibe der Familie eines Hauses, wofür sie in der Hausversammlung stimmen soll, mit je einem Argument aus Technik, Kosten und Klima.', kompetenz: 'Ich kann eine Entscheidung mit Argumenten aus Technik, Kosten und Klima begründen.', kc: ['kreis-B1', 'kreis-B2'] }];

export const EC = { chemisch: '#a8763e', elektrisch: '#ff9f1c', thermisch: '#d63e3e', umgebung: '#9a948c' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cl = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Energieband (Sankey) als SVG: Eingänge links, Ausgänge rechts. teile: [[form, wert, text]] */
/* Platz für Beschriftungen: links bis x0 − bw − 6, rechts ab x1 + bw + 6 (Test: Zeichenzahl · 7,6 px muss passen) */
export const BAND = { Wd: 400, x0: 112, x1: 256, bw: 14, px: 7.6 };
export const bandPlatz = { links: BAND.x0 - BAND.bw - 6, rechts: BAND.Wd - BAND.x1 - BAND.bw - 6 };
export function bandSvg(ein, aus, o = {}) {
  const { Wd, x0, x1, bw } = BAND, top = 30; const T = ein.reduce((s, e) => s + e[1], 0); const hMax = o.h || 150, s = hMax / Math.max(T, 1);
  const gap = 8; let y = top, ye = []; ein.forEach(e => { ye.push([y, y + e[1] * s]); y += e[1] * s + gap; }); const yEnd = Math.max(y, top + hMax);
  y = top; const ya = []; aus.forEach(a => { ya.push([y, y + a[1] * s]); y += a[1] * s + gap; }); const Hh = Math.max(yEnd, y) + 6;
  let d = '<svg class="st-svg band" viewBox="0 0 ' + Wd + ' ' + Hh + '" role="img" aria-label="' + esc(o.aria || 'Energieband') + '"><defs>';
  let i = 0, j = 0, ri = ein.length ? ein[0][1] : 0, rj = aus.length ? aus[0][1] : 0, yi = ye[0]?.[0] || top, yj = ya[0]?.[0] || top, k = 0, pfade = '';
  while (i < ein.length && j < aus.length) { const q = Math.min(ri, rj); if (q > 1e-6) { const h = q * s; const gid = 'g' + (o.id || '') + k++;
      d += '<linearGradient id="' + gid + '" x1="0" x2="1"><stop offset="0.25" stop-color="' + EC[ein[i][0]] + '"/><stop offset="0.75" stop-color="' + EC[aus[j][0]] + '"/></linearGradient>';
      const xm = (x0 + x1) / 2; pfade += '<path d="M' + x0 + ' ' + yi.toFixed(1) + ' C' + xm + ' ' + yi.toFixed(1) + ' ' + xm + ' ' + yj.toFixed(1) + ' ' + x1 + ' ' + yj.toFixed(1) + ' L' + x1 + ' ' + (yj + h).toFixed(1) + ' C' + xm + ' ' + (yj + h).toFixed(1) + ' ' + xm + ' ' + (yi + h).toFixed(1) + ' ' + x0 + ' ' + (yi + h).toFixed(1) + 'Z" fill="url(#' + gid + ')" opacity="0.85"/>';
      yi += h; yj += h; ri -= q; rj -= q; }
    if (ri <= 1e-6) { i++; if (i < ein.length) { ri = ein[i][1]; yi = ye[i][0]; } } if (rj <= 1e-6) { j++; if (j < aus.length) { rj = aus[j][1]; yj = ya[j][0]; } } }
  d += '</defs>' + pfade;
  const lab = (x, y0, y1, t, al) => { const ym = (y0 + y1) / 2; const zeilen = String(t).split('|'); return zeilen.map((z, n) => '<text x="' + x + '" y="' + (ym + (n - (zeilen.length - 1) / 2) * 15 + 5).toFixed(1) + '" text-anchor="' + al + '" class="bt' + (n ? ' bt2' : '') + '">' + esc(z) + '</text>').join(''); };
  ein.forEach((e, n) => { d += '<rect x="' + (x0 - bw) + '" y="' + ye[n][0].toFixed(1) + '" width="' + bw + '" height="' + Math.max(2, ye[n][1] - ye[n][0]).toFixed(1) + '" rx="3" fill="' + EC[e[0]] + '"/>' + lab(x0 - bw - 6, ye[n][0], ye[n][1], e[2], 'end'); });
  aus.forEach((a, n) => { d += '<rect x="' + x1 + '" y="' + ya[n][0].toFixed(1) + '" width="' + bw + '" height="' + Math.max(2, ya[n][1] - ya[n][0]).toFixed(1) + '" rx="3" fill="' + EC[a[0]] + '"/>' + lab(x1 + bw + 6, ya[n][0], ya[n][1], a[2], 'start'); });
  if (o.titel) d += '<text x="' + Wd / 2 + '" y="16" text-anchor="middle" class="bt bt-t">' + esc(o.titel) + '</text>';
  return d + '</svg>'; }

/* ---------- Bänder mit Beschriftung (rein rechnend, für Blätter und Test) */
export const tz = (M, x) => { x = Math.round(x * 10) / 10; return M.fmt(x, x % 1 ? 1 : 0); };
export const teile = (M, x) => tz(M, x) + (Math.abs(Math.round(x * 10) / 10 - 1) < 1e-9 ? ' Teil' : ' Teile');
export function bandDaten(M, art, ta = -2, stufe = 3) {
  const t = x => teile(M, x);
  if (art === 'gas') { const b = M.band('gas'); return { ein: [['chemisch', 10, '10 Teile|Erdgas']], aus: [['thermisch', b.aus[0][1], t(b.aus[0][1]) + ' Wärme|ans Zimmer'], ['umgebung', b.aus[1][1], t(b.aus[1][1]) + '|mit dem Abgas']],
    o: { titel: 'Energieband der Gastherme', id: 'gas', aria: 'Energieband: 10 Teile Erdgas werden zu ' + tz(M, b.aus[0][1]) + ' Teilen Wärme ans Zimmer und ' + t(b.aus[1][1]) + ' mit dem Abgas' } }; }
  if (art === 'kwk' || art === 'kw-ohne') { const k = M.band(art), ohne = art === 'kw-ohne';
    return { ein: [['chemisch', 10, '10 Teile|Brennstoff']], aus: [['elektrisch', k.aus[0][1], t(k.aus[0][1]) + '|Strom'], ohne ? ['umgebung', k.aus[1][1], t(k.aus[1][1]) + '|Abwärme, 30 °C'] : ['thermisch', k.aus[1][1], t(k.aus[1][1]) + ' Wärme|fürs Netz, 90 °C'], ['umgebung', k.aus[2][1], t(k.aus[2][1]) + '|Verlust']],
      o: { titel: ohne ? 'Ohne Fernwärme' : 'Im Kraftwerk (Kraft-Wärme-Kopplung)', id: art, aria: 'Energieband Kraftwerk ' + (ohne ? 'ohne' : 'mit') + ' Fernwärme' } }; }
  if (art === 'fwn') { const f = M.band('fw'); return { ein: [['thermisch', f.ein[0][1], t(f.ein[0][1]) + '|ins Netz']], aus: [['thermisch', f.aus[0][1], t(f.aus[0][1]) + ' Wärme|ans Zimmer'], ['umgebung', f.aus[1][1], t(f.aus[1][1]) + '|in den Boden']],
    o: { titel: 'Auf dem Weg durch die Trasse', id: 'fwn', h: 90, aria: 'Energieband Netz' } }; }
  const c = M.cop(ta, stufe); return { ein: [['elektrisch', 1, '1 Teil|Strom'], ['umgebung', c - 1, t(c - 1) + '|aus der Luft']], aus: [['thermisch', c, t(c) + ' Wärme|ans Zimmer']],
    o: { titel: 'Energieband der Wärmepumpe', id: 'wpb', h: 130, aria: 'Energieband Wärmepumpe: 1 Teil Strom und ' + t(c - 1) + ' aus der Luft werden ' + t(c) + ' Wärme' } };
}

/* ---------- Kreisprozess als SVG mit Teilchen, die sich entlang einer Schleife bewegen.
   Abschnitte: [{name, len, dicht (Teilchen je Länge, flüssig groß), farbe}]. Gleichmäßige Bewegung in der Massenkoordinate:
   wo es dicht ist (flüssig), laufen die Teilchen langsam; im Gas schnell und weit auseinander. */
function kreis(el, pfad, abschnitte, n = 46) {
  const P = []; for (let i = 0; i < n; i++) P.push(i / n);
  const L = abschnitte.reduce((s, a) => s + a.len, 0), M = abschnitte.reduce((s, a) => s + a.len * a.dicht, 0);
  const pf = el.querySelector('.kr-pfad'), g = el.querySelector('.kr-t'); const lang = pf.getTotalLength ? pf.getTotalLength() : 1000;
  let alt = '';
  return (dt, tempo) => { let o = ''; for (let i = 0; i < n; i++) { P[i] = (P[i] + dt * 0.035 * tempo) % 1; let m = P[i] * M, s = 0, a = abschnitte[0];
      for (const q of abschnitte) { const mq = q.len * q.dicht; if (m <= mq) { s += m / q.dicht; a = q; break; } m -= mq; s += q.len; }
      const pt = pf.getPointAtLength(s / L * lang); o += '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + (a.dicht > 1.5 ? 4.6 : 3.6) + '" fill="' + a.farbe + '"/>'; }
    if (o !== alt) { g.innerHTML = o; alt = o; } }; }

/* ---------- Teilchen an einer Wand (Gastherme und Plattenwärmeübertrager) */
function wandTeilchen(el, art) {
  const sv = el.querySelector('svg'), g = sv.querySelector('.wt'); const N = 26; const L = [], R = []; let wandA = 0;
  for (let i = 0; i < N; i++) L.push({ x: 20 + Math.random() * 150, y: 30 + Math.random() * 160, vx: Math.random() - 0.5, vy: Math.random() - 0.5, art: art === 'gas' ? (i % 3 ? 'p' : 'q') : 'w', t: Math.random() });
  for (let i = 0; i < N; i++) R.push({ x: 222 + Math.random() * 150, y: 30 + Math.random() * 160, vx: Math.random() - 0.5, vy: Math.random() - 0.5, e: 0.3 });
  const atome = []; for (let i = 0; i < 9; i++) atome.push({ y: 34 + i * 19, ph: Math.random() * 6 });
  return (dt, staerke, tl) => { dt = Math.min(dt, 0.05); const vL = 60 + 120 * staerke, heiss = staerke;
    let o = '';
    /* links: schnelle Teilchen (Verbrennungsprodukte oder heißes Fernwärmewasser), stoßen gegen die Wand */
    L.forEach(p => { const sp = vL * (0.7 + 0.6 * p.t); const n = Math.hypot(p.vx, p.vy) || 1; p.vx = p.vx / n; p.vy = p.vy / n;
      p.vx += (Math.random() - 0.5) * 0.3; p.vy += (Math.random() - 0.5) * 0.3 + (art === 'gas' ? -0.04 : 0.03);
      p.x += p.vx * sp * dt; p.y += p.vy * sp * dt;
      if (p.x > 186) { p.x = 186; p.vx = -Math.abs(p.vx); wandA = Math.min(1.4, wandA + 0.05 * staerke); } if (p.x < 14) { p.x = 14; p.vx = Math.abs(p.vx); }
      if (p.y < 26) { if (art === 'gas') { p.y = 196; p.x = 30 + Math.random() * 100; } else { p.y = 26; p.vy = Math.abs(p.vy); } } if (p.y > 196) { if (art === 'gas') { p.y = 196; p.vy = -Math.abs(p.vy); } else { p.y = 28; p.x = 20 + Math.random() * 150; } }
      const f = art === 'gas' ? (p.art === 'p' ? '#9a948c' : '#9cc3e6') : '#d63e3e';
      o += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (art === 'gas' ? 5 : 5.5) + '" fill="' + f + '" opacity="' + (staerke < 0.03 && art === 'gas' ? 0.15 : 0.9) + '"/>'; });
    wandA *= Math.exp(-dt * 2.2);
    /* Wand: Metallatome schwingen umso stärker, je öfter sie getroffen werden */
    atome.forEach(a => { a.ph += dt * 18; const x = 200 + Math.sin(a.ph) * 3.2 * wandA; o += '<circle cx="' + x.toFixed(1) + '" cy="' + a.y + '" r="7.5" fill="#b8bcc4" stroke="#5a5650" stroke-width="1.5"/>'; });
    /* rechts: Heizwasser, wird an der Wand angestoßen und schneller, fließt nach oben ab */
    R.forEach(p => { if (p.x < 228 && wandA > 0.05) p.e = Math.min(1, p.e + wandA * dt * 4); p.e = Math.max(0.25, p.e - dt * 0.05);
      const sp = 25 + 90 * p.e; const n = Math.hypot(p.vx, p.vy) || 1; p.vx = p.vx / n + (Math.random() - 0.5) * 0.3; p.vy = p.vy / n + (Math.random() - 0.5) * 0.3 - 0.05 * staerke;
      p.x += p.vx * sp * dt; p.y += p.vy * sp * dt;
      if (p.x < 214) { p.x = 214; p.vx = Math.abs(p.vx); } if (p.x > 386) { p.x = 386; p.vx = -Math.abs(p.vx); }
      if (p.y < 26) { p.y = 194; p.e = 0.3; } if (p.y > 196) { p.y = 196; p.vy = -Math.abs(p.vy); }
      const c = p.e > 0.6 ? '#d63e3e' : p.e > 0.42 ? '#f6bd3b' : '#4a97f2'; o += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="5.5" fill="' + c + '" opacity="0.9"/>'; });
    g.innerHTML = o; }; }

/* ---------- Aussagen sortieren: Vorteil, Nachteil, kommt darauf an */
const AUSSAGEN = {
  gas: [['Die Familie hat einen eigenen Gasvertrag und kann den Anbieter wechseln.', 'v', 'Wer wechseln kann, kann günstigere Angebote nutzen.'],
    ['Das Abgas entsteht direkt am Haus und zieht über das Dach ab.', 'n', 'Verbrennung mitten in der Stadt: CO2, Wasserdampf und etwas Stickoxid kommen direkt aus dem Rohr.'],
    ['Die Therme hängt in der Küche und braucht jedes Jahr eine Wartung.', 'n', 'Sie braucht Platz, eine Fachkraft muss sie prüfen, das kostet Zeit und Geld.'],
    ['Der Preis hängt am Weltmarkt für Erdgas und am CO2-Preis.', 'n', 'Beides kann stark schwanken. Teil 2 zeigt, wie stark.'],
    ['Die Technik ist bekannt, eine neue Therme ist günstig einzubauen.', 'k', 'Günstig im Einbau und vielen Fachbetrieben vertraut. Aber neue Gasheizungen sind heute an Bedingungen geknüpft, und der Brennstoff wird mit dem CO2-Preis teurer.'],
    ['Mit Biogas oder Wasserstoff im Netz könnte sie sauberer werden.', 'k', 'Das hängt davon ab, ob es genug davon gibt und was es kostet. Heute ist es nur ein sehr kleiner Anteil.']],
  fw: [['In der Wohnung gibt es kein Gerät, das gewartet werden muss.', 'v', 'Die Übergabestation steht im Keller, um sie kümmert sich das Stadtwerk.'],
    ['Die Familie kann den Anbieter nicht wechseln.', 'n', 'Am Netz gibt es nur einen Lieferanten. Wettbewerb gibt es kaum.'],
    ['Auf dem Weg durchs Netz geht rund ein Achtel der Wärme verloren.', 'n', 'Die Rohre unter der Straße sind warm, das siehst du am geschmolzenen Schnee über der Trasse.'],
    ['Wie klimafreundlich sie ist, hängt vom Brennstoff des Kraftwerks ab.', 'k', 'Mit Kohle ist sie schlechter als mit Gas, mit Abwärme oder Großwärmepumpen viel besser.'],
    ['Das Kraftwerk nutzt Wärme, die sonst in den Kühlturm ginge.', 'v', 'Kraft-Wärme-Kopplung: Aus demselben Brennstoff entstehen Strom und Wärme.'],
    ['Wenn das Stadtwerk umbaut, profitieren alle Häuser am Netz auf einmal.', 'k', 'Das hängt davon ab, ob und wann das Stadtwerk investiert. Teil 2 und 3 zeigen ein Beispiel.']],
  wp: [['Sie wird mit dem Strommix jedes Jahr sauberer.', 'v', 'Je mehr Strom aus Wind und Sonne kommt, desto kleiner ist ihre Klimabilanz.'],
    ['Das Außengerät macht ein Geräusch.', 'n', 'Der Ventilator ist hörbar, gerade nachts. Darum gibt es Abstandsregeln.'],
    ['Sie braucht große Heizflächen und eine niedrige Vorlauftemperatur.', 'k', 'In einem gut gedämmten Haus mit großen Heizkörpern passt das. In einem ungedämmten Haus wird sie teuer.'],
    ['Aus 1 Teil Strom macht sie rund 3 Teile Wärme.', 'v', 'Der Rest kommt als Umweltwärme aus der Außenluft.'],
    ['An sehr kalten Tagen braucht sie mehr Strom.', 'n', 'Je größer der Temperaturunterschied, desto mehr Arbeit muss der Verdichter leisten.'],
    ['Im Haus verbrennt nichts, es gibt kein Abgas.', 'v', 'Emissionen entstehen nur dort, wo der Strom erzeugt wird.']] };
const WAHL = { v: 'Vorteil', n: 'Nachteil', k: 'kommt darauf an' };

export function macheBlaetter(A) {
  const { Z, M, SP, sichern, flou, erledigt, setz, grad } = A;
  const gauge = (id, l) => '<div class="gauge"><span>' + l + '</span><b id="' + id + '">–</b></div>';
  const lcd = (id, l) => '<div class="lcdg"><span>' + l + '</span><b id="' + id + '">–</b></div>';
  function tabs(el, liste, start, fn) { const t = document.createElement('div'); t.className = 'toggle st-tabs'; t.setAttribute('role', 'tablist');
    t.innerHTML = liste.map(([k, n]) => '<button type="button" role="tab" data-k="' + k + '">' + n + '</button>').join(''); el.appendChild(t); const inh = document.createElement('div'); el.appendChild(inh);
    const wahl = k => { t.querySelectorAll('button').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); inh.innerHTML = ''; fn(k, inh); };
    t.onclick = e => { const b = e.target.closest('button'); if (b) wahl(b.dataset.k); }; wahl(start); return wahl; }
  function frage(el, f, ok, jede) { const d = document.createElement('div'); d.className = 'fq'; d.innerHTML = '<p class="fq-t">' + f.q + '</p>' + f.o.map((t, i) => '<button type="button" class="fq-o" data-i="' + i + '">' + t + '</button>').join('') + '<p class="fq-fb" hidden aria-live="polite"></p>';
    d.addEventListener('click', e => { const b = e.target.closest('.fq-o'); if (!b) return; const i = +b.dataset.i, r = i === f.r; d.querySelectorAll('.fq-o').forEach(x => x.classList.remove('r', 'f')); b.classList.add(r ? 'r' : 'f');
      const fb = d.querySelector('.fq-fb'); fb.hidden = false; fb.className = 'fq-fb ' + (r ? 'r' : 'f'); fb.textContent = f.fb[i]; jede?.(i); if (r) ok?.(); }); el.appendChild(d); return d; }
  const taRegler = (el, id) => { const d = document.createElement('div'); d.className = 'sl'; d.innerHTML = '<div class="slt"><label for="' + id + '">Außentemperatur</label><b id="' + id + '-w">' + grad(Z.ta, 0) + '</b></div><input type="range" id="' + id + '" min="' + M.TA_MIN + '" max="' + M.TA_MAX + '" step="1" value="' + Z.ta + '" data-art="rast" aria-label="Außentemperatur in Grad Celsius">';
    el.appendChild(d); const r = d.querySelector('input'); r.oninput = () => { Z.ta = +r.value; SP.ta = Z.ta; sichern(); setz(id + '-w', grad(Z.ta, 0)); document.querySelectorAll('input[data-ta]').forEach(x => { if (x !== r) { x.value = Z.ta; window.SIM?.reglerIn(x.closest('.sl') || x.parentNode); } }); setz('ta-r-w', grad(Z.ta, 0)); }; r.dataset.ta = 1; window.SIM?.reglerIn(d); };
  A.taRegler = taRegler;

  /* ---------- Hausblatt: Heizung, Energieweg, Im Gerät, Vor- und Nachteile */
  const INTRO = {
    gas: 'Familie Aydın heizt mit einer Gastherme an der Küchenwand. In ihr verbrennt Erdgas. Die Flamme erhitzt das Heizwasser, das durch die Heizkörper fließt. Das Abgas zieht durchs Rohr übers Dach.',
    fw: 'Familie Petersen bekommt heißes Wasser vom Heizkraftwerk. Es kommt durch die Trasse unter der Straße in den Keller. Dort gibt es seine Energie über eine Metallplatte an das Heizwasser im Haus ab.',
    wp: 'Familie Nowak heizt mit einer Wärmepumpe. Das Außengerät holt Energie aus der kalten Luft. Ein Verdichter mit Strom hebt sie auf eine Temperatur, mit der das Haus heizen kann.' };
  const ZAEHLER = { gas: 'Gaszähler', fw: 'Wärmemengenzähler', wp: 'Stromzähler' };
  /* Vermutungen zu zwei Fehlvorstellungen beim ersten Öffnen von Nr. 14 und Nr. 16 */
  const FV = {
    fw: () => { const v = M.fmt(W('netzverlust'), 1) + ' %'; const rest = ' Rund ein Achtel (' + v + ') kommt nicht an: Es wärmt den Boden um die Rohre. Die Energie ist nicht weg, aber entwertet. Schalte unten das Wärmebild ein: Über der Trasse ist der Schnee geschmolzen.';
      return { q: 'Erst vermuten: Wie viel von der Wärme, die das Kraftwerk ins Netz schickt, kommt hier im Keller an?', o: ['Alles, die Rohre sind ja gedämmt.', 'Etwa sieben Achtel davon.', 'Nur etwa die Hälfte davon.'], r: 1,
        fb: ['Die Dämmung bremst, aber sie hält nicht alles auf.' + rest, 'Genau.' + rest, 'So viel ist es zum Glück nicht.' + rest] }; },
    wp: () => { const rest = ' Auch Luft mit ' + grad(Z.ta, 0) + ' enthält thermische Energie, ihre Teilchen bewegen sich. Im Verdampfer ist das Kältemittel mit ' + grad(M.tKalt(Z.ta), 0) + ' noch kälter. Darum fließt Wärme aus der Luft ins Kältemittel. Der Verdichter hebt sie mit Strom auf Heiztemperatur. Mehr im Tab „Im Gerät“.';
      return { q: 'Erst vermuten: Draußen hat es ' + grad(Z.ta, 0) + '. Kann man mit dieser Luft ein Zimmer auf 20 °C heizen?', o: ['Ja, mit Hilfe von Strom geht das.', 'Nein, so kalte Luft enthält keine Wärme.', 'Nur, wenn es draußen über 0 °C hat.'], r: 0,
        fb: ['Ja.' + rest, 'Das denken viele.' + rest, 'Die Grenze 0 °C spielt für die Luft keine Rolle.' + rest] }; } };
  function hausBlatt(h) { return { titel: M.NAME[h] + ' · ' + M.FAMILIE[h], baue(el) {
    el.innerHTML = '<p class="st-p">' + INTRO[h] + '</p>'; let tick = null;
    SP.fv = SP.fv || {};
    if (FV[h] && !SP.fv[h]) frage(el, FV[h](), null, i => { SP.fv[h] = i + 1; sichern(); }).classList.add('fv');
    A.blattTab = tabs(el, [['heiz', 'Heizung'], ['weg', 'Energieweg'], ['geraet', 'Im Gerät'], ['vn', 'Vor- und Nachteile']], 'heiz', (k, inh) => { tick = null;
      const blick = k === 'weg' ? { gas: 'gas-weg', fw: 'fw-keller', wp: 'wp-keller' }[h] : k === 'geraet' ? { gas: 'gas-geraet', fw: 'fw-keller', wp: 'wp-aussen' }[h] : h; if (A.geheZu && Z.ansicht !== blick) A.geheZu(blick);
      if (k === 'weg' && !Z.sicht.fluss) A.sicht('fluss', true);
      if (k === 'heiz') tick = heizTab(h, inh); else if (k === 'weg') tick = wegTab(h, inh); else if (k === 'geraet') tick = geraetTab(h, inh); else vnTab(h, inh); });
    const a2 = h === 'wp' ? auftrag2(el) : null;
    return dt => { tick?.(dt); a2?.(); }; } }; }

  /* Auftrag 2: erst vermuten, dann die Grenze suchen (Anzeige mit einer Stelle unter 2,8 bei Stufe 3), dann erklären */
  function auftrag2(el) {
    const d = document.createElement('div'); d.className = 'a2'; el.appendChild(d); let zustand = '';
    const VT = ['größer', 'kleiner', 'bleibt gleich'];
    return () => {
      /* Grenze gefunden: Stufe 3 und Anzeige unter 2,8. Gemerkt wird die wärmste solche Temperatur. */
      if (SP.copV && !SP.m_cop && Z.raum.wp.stufe === 3 && M.copAnzeige(Z.ta, 3) < 2.8 && (SP.copT == null || Z.ta > SP.copT)) { SP.copT = Z.ta; sichern(); zustand = ''; }
      const z = SP.m_cop ? 'fertig' : SP.copT != null ? 'frage' : SP.copV ? 'suchen' : 'vermuten'; if (z === zustand) return; zustand = z;
      if (z === 'fertig') { d.innerHTML = ''; return; }
      d.innerHTML = '<h3 class="schritt">Auftrag 2 · Wann wird es knapp?</h3>';
      if (z === 'vermuten') { d.insertAdjacentHTML('beforeend', '<p class="st-p">Erst vermuten: Wenn es draußen kälter wird, wird die Leistungszahl …</p><div class="toggle">' + VT.map((t, i) => '<button type="button" data-i="' + i + '">' + t + '</button>').join('') + '</div>');
        d.querySelector('.toggle').onclick = e => { const b = e.target.closest('button'); if (!b) return; SP.copV = +b.dataset.i + 1; sichern(); }; return; }
      if (z === 'suchen') { d.insertAdjacentHTML('beforeend', '<p class="mini">Deine Vermutung: „' + VT[SP.copV - 1] + '“. Lass das Thermostat auf Stufe 3 und dreh im Tab „Heizung“ die Außentemperatur herunter. Beobachte die Leistungszahl am lila Messgerät. Gesucht ist die wärmste Temperatur, bei der sie unter 2,8 fällt.</p>'); return; }
      const t = SP.copT;
      d.insertAdjacentHTML('beforeend', '<p class="st-p">Bei ' + grad(t, 0) + ' zeigt das Messgerät ' + M.fmt(M.copAnzeige(t, 3), 1) + '. ' + (t === -6 ? 'Das ist die wärmste Temperatur, bei der die Anzeige unter 2,8 liegt: Bei −5 °C steht schon 2,8.' : 'Die Anzeige liegt unter 2,8. Probier noch, ob es auch wärmer geht: Bei −6 °C steht 2,7, bei −5 °C schon 2,8.') + ' Deine Vermutung war „' + VT[(SP.copV || 2) - 1] + '“' + (SP.copV === 2 ? ', das passt.' : '. Die Leistungszahl wird kleiner.') + '</p>');
      frage(d, { q: 'Warum braucht die Wärmepumpe bei Kälte mehr Strom für jedes Teil Wärme?', o: ['Der Unterschied zwischen kalter und warmer Seite wächst. Der Verdichter muss mehr Arbeit leisten.', 'Kalte Luft enthält keine Energie mehr. Der Strom muss die ganze Wärme allein liefern.', 'Der Ventilator dreht schneller. Er braucht den größten Teil des Stroms der Wärmepumpe.'], r: 0,
        fb: ['Genau. Draußen wird das Kältemittel kälter, drinnen braucht das Haus heißeres Heizwasser. Je weiter der Verdichter die Energie „anheben“ muss, desto mehr Strom braucht er für jedes Teil Wärme.', 'Auch kalte Luft enthält noch Energie, ihre Teilchen bewegen sich. Was sich ändert, ist der Temperaturunterschied, den der Verdichter überwinden muss.', 'Der Ventilator braucht nur wenig Strom. Den meisten braucht der Verdichter, und zwar umso mehr, je größer der Temperaturunterschied zwischen draußen und drinnen ist.'] }, () => erledigt('cop'));
      flou.say('Gefunden! Unten im Blatt wartet zu Auftrag 2 noch eine Frage: Warum ist das so?', 'cheer');
      setTimeout(() => d.scrollIntoView({ block: 'nearest', behavior: A.RM ? 'auto' : 'smooth' }), 80); }; }

  /* Wettlauf: zwei Zimmer ab 14 °C, Stufe 3 gegen Stufe 5 (gleiches Raummodell wie in der Szene) */
  function wettlaufKurven(ta) { const out = {}; for (const s of [3, 5]) { const r = M.raumNeu(3, ta); r.Ti = 14; r.stufe = s; const pts = [[0, 14]];
      for (let m = 1; m <= 120; m++) { M.raumSchritt(r, ta, 30); M.raumSchritt(r, ta, 30); pts.push([m, r.Ti]); } out[s] = pts; } return out; }
  function wettlaufSvg(K, n) { const X = m => 46 + m / 120 * 330, Y = T => 176 - (T - 12) / 18 * 154;
    let s = '<svg class="st-svg wl-svg" viewBox="0 0 400 206" role="img" aria-label="Raumtemperatur über zwei Stunden, Stufe 3 und Stufe 5 ab 14 °C">';
    for (const T of [12, 16, 20, 24, 28]) s += '<line x1="46" x2="376" y1="' + Y(T) + '" y2="' + Y(T) + '" stroke="#ebe4dc"/><text x="40" y="' + (Y(T) + 5) + '" text-anchor="end" class="bt bt2">' + T + ' °C</text>';
    for (const m of [0, 30, 60, 90, 120]) s += '<text x="' + X(m) + '" y="198" text-anchor="middle" class="bt bt2">' + m + (m === 120 ? ' min' : '') + '</text>';
    const pl = (pts, c, dash) => '<polyline fill="none" stroke="' + c + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"' + (dash ? ' stroke-dasharray="9 6"' : '') + ' points="' + pts.slice(0, n + 1).map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + '"/>';
    s += pl(K[5], '#d63e3e') + pl(K[3], '#3f3c38', true);
    if (n > 0) { const e3 = K[3][n], e5 = K[5][n]; s += '<text x="' + Math.min(X(e5[0]) + 4, 300) + '" y="' + (Y(e5[1]) - 8) + '" class="bt" fill="#d63e3e">Stufe 5</text><text x="' + Math.min(X(e3[0]) + 4, 300) + '" y="' + (Y(e3[1]) + 20) + '" class="bt">Stufe 3</text>'; }
    return s + '</svg>'; }

  function heizTab(h, el) {
    const R = Z.raum[h];
    el.innerHTML = '<div class="kopfzeile"><div class="sl"><div class="slt"><label for="th-r">Thermostat</label><b id="th-w"></b></div><input type="range" id="th-r" min="1" max="5" step="1" value="' + R.stufe + '" data-art="rast" aria-label="Thermostat, Stufe 1 bis 5"></div>'
      + '<div class="gauges">' + gauge('g-p', 'Heizleistung') + gauge('g-v', 'Wärme nach draußen') + '</div></div>'
      + '<div class="lcd-w">' + lcd('g-z', ZAEHLER[h]) + lcd('g-z2', h === 'gas' ? 'Gas gerade' : h === 'fw' ? 'Ventil der Station' : 'Leistungszahl') + '</div>'
      + '<p class="mini">Der Heizkörper in der Szene zeigt seine Temperatur als Farbe: weiß lauwarm, rot heiß.</p><div id="ta-platz"></div>'
      + '<h3 class="schritt">Wettlauf: Stufe 3 gegen Stufe 5</h3><p class="mini">Zwei gleiche Zimmer starten kalt mit 14 °C. Eins heizt mit Stufe 3, eins mit Stufe 5. Welches ist zuerst warm?</p><div id="wl"></div>'
      + '<div class="row"><button class="btn soft" id="b-wl" type="button">Wettlauf starten</button><button class="btn soft" id="b-urlaub" type="button">Zimmer in der Szene auf 14 °C</button></div><p class="st-p" id="wl-t" hidden></p>'
      + '<div id="h-jahr-w" hidden><h3 class="schritt">Aufs Jahr gerechnet</h3><p class="mini" id="h-jahr"></p><p class="merk" id="h-merk"></p></div>';
    taRegler(el.querySelector('#ta-platz'), 'ta-' + h);
    const r = el.querySelector('#th-r'); window.SIM?.reglerIn(el.querySelector('.kopfzeile'));
    r.oninput = () => { A.stufe(h, +r.value); };
    A.nachStufe = (hh, s) => { const x = document.getElementById('th-r'); if (x && hh === h && +x.value !== s) { x.value = s; window.SIM?.reglerIn(x.closest('.sl')); } SP.merk = (SP.merk || 0) + 1; sichern(); };
    el.querySelector('#b-urlaub').onclick = () => { R.Ti = 14; flou.say('Das Zimmer in der Szene hat jetzt 14 °C. Schalte unten die Teilchen ein und schau zu, wie es warm wird. Mit dem Zeitraffer geht es schneller.', 'look'); };
    const wl = el.querySelector('#wl'); let K = wettlaufKurven(Z.ta), wlT = SP.wettlauf ? 1 : 0, gezeigt = -1;
    const wlText = () => { const t = el.querySelector('#wl-t'); t.hidden = false; t.textContent = 'In den ersten Minuten steigen beide Kurven gleich steil: Bei beiden ist das Ventil ganz offen, der Heizkörper gibt seine größte Leistung ab. Stufe 3 bleibt bei 20 °C stehen, Stufe 5 heizt weiter bis 28 °C. Stufe 5 heizt also nicht schneller, sondern länger.'; };
    if (SP.wettlauf) wlText();
    el.querySelector('#b-wl').onclick = () => { K = wettlaufKurven(Z.ta); wlT = 0.001; gezeigt = -1; el.querySelector('#wl-t').hidden = true; };
    return dt => {
      setz('th-w', 'Stufe ' + R.stufe + ' · Ziel ' + M.soll(R.stufe) + ' °C' + (A.handy() ? ' · jetzt ' + grad(R.Ti) : ''));
      setz('g-p', M.fmt(R.P / 1000, 2) + ' kW'); setz('g-v', M.fmt(Math.max(0, R.Pverlust) / 1000, 2) + ' kW');
      const q = M.quelle(h, R.P, Z.ta, R.stufe), z = Z.zaehler[h];
      setz('g-z', h === 'gas' ? M.fmt(z / W('gasBrennwert'), 3) + ' m³' : M.fmt(z, 2) + ' kWh');
      setz('g-z2', h === 'gas' ? M.fmt(q.gasM3h, 2) + ' m³/h' : h === 'fw' ? M.fmt(R.ventil * 100) + ' % offen' : 'ε = ' + M.fmt(q.cop, 1));
      /* Wettlauf zeichnen (fünf Sekunden), danach Erklärung und Rückblick auf die Vermutung */
      if (wlT > 0 && wlT < 1) wlT = Math.min(1, wlT + (dt || 0) / (A.RM ? 0.01 : 5));
      const n = Math.round(wlT * 120); if (n !== gezeigt) { gezeigt = n; wl.innerHTML = wettlaufSvg(K, n);
        if (n === 120 && !SP.wettlauf) { SP.wettlauf = 1; sichern(); wlText(); A.rueckblick?.(); } }
      const jw = el.querySelector('#h-jahr-w'); if (jw.hidden && (SP.merk || R.stufe !== 3)) jw.hidden = false;
      if (!jw.hidden) { const Q = M.jahresWaerme(M.soll(R.stufe)), Q0 = M.jahresWaerme(20);
        setz('h-jahr', 'Wärme pro Jahr bei ' + M.soll(R.stufe) + ' °C: ' + M.fmt(Math.round(Q / 10) * 10) + ' kWh' + (R.stufe === 3 ? '.' : ' (' + M.vz((Q - Q0) / (Q0 - W('warmwasser')) * 100, 0) + ' % Heizenergie gegenüber 20 °C).'));
        setz('h-merk', 'Faustregel: 1 °C mehr Raumtemperatur kostet rund ' + M.fmt(M.prozentJeGrad(), 0) + ' % mehr Heizenergie. Grund: Im Mittel der Heizperiode ist es drinnen etwa ' + M.fmt(20 - W('tMittel'), 1) + ' K wärmer als draußen. 1 K mehr ist davon etwa ein Sechzehntel.'); } }; }

  function wegTab(h, el) {
    SP.quelle = SP.quelle || {}; SP.quelle[h] = 1; sichern();
    const t = x => tz(M, x); let tick = null;
    const knopf = (id, txt) => '<button class="btn soft" type="button" id="' + id + '">' + txt + '</button>';
    if (h === 'gas') { const b = M.band('gas'), D = bandDaten(M, 'gas');
      el.innerHTML = '<p class="st-p">Aus 10 Teilen Energie im Erdgas werden ' + teile(M, b.aus[0][1]) + ' Wärme fürs Zimmer. ' + teile(M, b.aus[1][1]) + ' geht mit dem Abgas übers Dach. Energie geht nicht verloren, sie wird entwertet: Sie verteilt sich in der kalten Luft.</p>'
        + bandSvg(D.ein, D.aus, D.o)
        + '<p class="mini">Nutzungsgrad ' + M.fmt(W('nutzungsgrad'), 1) + ' (Modellannahme). Die Quelle ist das Erdgas aus dem Netz, gemessen am Gaszähler im Flur. In der Szene zeigen die Bänder den Weg: braun das Gas zur Flamme, rot die Wärme ins Zimmer und nach draußen, grau das Abgas.</p>'
        + '<div class="row">' + knopf('b-q1', 'Zur Flamme in der Therme') + '</div>';
      el.querySelector('#b-q1').onclick = () => A.geheZu('gas-geraet'); }
    else if (h === 'fw') { const k = bandDaten(M, 'kwk'), f = bandDaten(M, 'fwn');
      el.innerHTML = '<p class="st-p">Die Quelle ist das Heizkraftwerk. Aus 10 Teilen Brennstoff macht es Strom und Wärme zugleich. Durch die Trasse unter der Straße kommt die Wärme in den Keller. Ein Achtel kommt nicht an: Es wärmt den Boden um die Rohre. Die Energie ist nicht weg, aber entwertet.</p>'
        + bandSvg(k.ein, k.aus, k.o) + bandSvg(f.ein, f.aus, f.o)
        + '<p class="st-p">Fernwärme ist also nicht ohne Verluste und nicht ohne CO2: Das Kraftwerk verbrennt Brennstoff.</p>'
        + '<p class="mini">Netzverlust ' + M.fmt(W('netzverlust'), 1) + ' % (Median aus 75 Netzen). Im Wärmebild siehst du ihn als warmen Streifen über der Trasse.</p><div class="row">' + knopf('b-q1', 'Zur Trasse') + knopf('b-zumkw', 'Zum Kraftwerk') + '</div>';
      el.querySelector('#b-q1').onclick = () => A.geheZu('trasse'); el.querySelector('#b-zumkw').onclick = () => A.oeffne('kw'); }
    else { el.innerHTML = '<p class="st-p" id="wp-satz"></p><div id="wp-band"></div><p class="mini" id="wp-info"></p><p class="mini">' + 'Übers Jahr rechnet das Modell mit ' + M.fmt(W('jaz'), 1) + '. Das ist weniger als an einem milden Tag, weil an kalten Tagen am meisten geheizt wird und das Warmwasser 55 °C braucht.</p><div class="row">' + knopf('b-q1', 'Zum Außengerät') + '</div>';
      el.querySelector('#b-q1').onclick = () => A.geheZu('wp-aussen');
      let alt = '';
      tick = () => { const c = M.cop(Z.ta, Z.raum.wp.stufe), k = Z.ta + '|' + Z.raum.wp.stufe; if (k === alt) return; alt = k;
        setz('wp-satz', 'Aus 1 Teil Strom werden ' + t(c) + ' Teile Wärme. Die Wärmepumpe erzeugt keine Energie aus dem Nichts: ' + t(c - 1) + ' Teile Wärme holt sie aus der Außenluft, auch bei ' + grad(Z.ta, 0) + '. Die Luft ist kalt, enthält aber noch thermische Energie.');
        const D = bandDaten(M, 'wp', Z.ta, Z.raum.wp.stufe); document.getElementById('wp-band').innerHTML = bandSvg(D.ein, D.aus, D.o);
        setz('wp-info', 'Die Quelle ist zweifach: Strom aus dem Netz und Wärme aus der Luft. Messungen des Fraunhofer ISE an ' + W('jazAnlagen') + ' Luft-Wärmepumpen in älteren Häusern ergaben im Jahresmittel ' + M.fmt(W('jazBestand'), 1) + ' (Spanne ' + M.fmt(W('jazMin'), 1) + ' bis ' + M.fmt(W('jazMax'), 1) + ').'); }; }
    return tick; }

  function geraetTab(h, el) {
    if (h === 'wp') return wpKreis(el);
    const gas = h === 'gas';
    el.innerHTML = '<p class="st-p">' + (gas ? 'Teilchenmodell in der Therme: Erdgas und Sauerstoff reagieren in der Flamme zu Kohlenstoffdioxid und Wasser. Diese Teilchen sind sehr schnell. Sie stoßen die Wand des Wärmeübertragers an, die Wand stößt die Teilchen im Heizwasser an.' : 'Teilchenmodell im Plattenwärmeübertrager: Links fließt heißes Wasser aus der Trasse, rechts das Heizwasser des Hauses. Die schnellen Teilchen stoßen die Metallplatte an, die Platte stößt die langsamen an. Die beiden Kreise mischen sich nie.') + '</p>'
      + '<svg class="st-svg" viewBox="0 0 400 236" role="img" aria-label="Teilchen an der Wand eines Wärmeübertragers"><rect x="8" y="20" width="184" height="182" rx="10" fill="' + (gas ? '#fff6c9' : '#fde3da') + '"/><rect x="208" y="20" width="184" height="182" rx="10" fill="#eef3fb"/>'
      + (gas ? '<path d="M70 200 q20 -40 30 -10 q10 -40 30 0" fill="#4a97f2" opacity="0.5" class="fl"/>' : '') + '<g class="wt"></g>'
      + '<text x="100" y="14" text-anchor="middle" class="bt">' + (gas ? 'Brennraum' : 'Trasse, ca. 85 °C') + '</text><text x="300" y="14" text-anchor="middle" class="bt">Heizwasser im Haus</text><text x="200" y="226" text-anchor="middle" class="bt bt2">' + (gas ? 'Wand des Wärmeübertragers' : 'Metallplatte') + '</text></svg>'
      + (gas ? '<p class="mini">Gas und Sauerstoff → Kohlenstoffdioxid und Wasser. Grau: Kohlenstoffdioxid, hellblau: Wasserdampf. Rechts: langsam blau, schneller gelb, sehr schnell rot.</p>' : '<p class="mini">Fernwärmewasser bleibt im Netz und fließt kühler zurück. Das Heizwasser bleibt im Haus.</p>')
      + '<p class="mini">Modell: Die Bewegung ist stark verlangsamt und überzeichnet.</p>';
    const tk = wandTeilchen(el, h); return dt => tk(dt, gas ? Z.raum.gas.ventil : 0.3 + 0.7 * Z.raum.fw.ventil); }

  function wpKreis(el) {
    el.innerHTML = '<p class="st-p">Das Kältemittel läuft im Kreis. Tipp auf eine der vier Stationen.</p>'
      + '<svg class="st-svg kr" viewBox="0 0 400 290" role="img" aria-label="Kreisprozess der Wärmepumpe mit vier Stationen">'
      + '<rect x="200" y="6" width="194" height="278" rx="12" fill="#eef3fb"/><rect x="6" y="6" width="194" height="278" rx="12" fill="#fde3da"/>'
      + '<text x="190" y="24" text-anchor="end" class="bt bt2">drinnen</text><text x="210" y="24" class="bt bt2">draußen</text>'
      + '<path class="kr-pfad" d="M300 216 H100 V86 H300 Z" fill="none" stroke="#cfc6bb" stroke-width="14" stroke-linejoin="round"/>'
      + '<g class="kr-t"></g>'
      + '<g class="kr-st" data-s="verdampfer" tabindex="0" role="button" aria-label="Verdampfer"><rect x="215" y="198" width="120" height="36" rx="10"/><text x="275" y="221" text-anchor="middle">Verdampfer</text></g>'
      + '<g class="kr-st" data-s="verdichter" tabindex="0" role="button" aria-label="Verdichter"><rect x="40" y="198" width="120" height="36" rx="10"/><text x="100" y="221" text-anchor="middle">Verdichter</text></g>'
      + '<g class="kr-st" data-s="verfluessiger" tabindex="0" role="button" aria-label="Verflüssiger"><rect x="40" y="68" width="120" height="36" rx="10"/><text x="100" y="91" text-anchor="middle">Verflüssiger</text></g>'
      + '<g class="kr-st" data-s="drossel" tabindex="0" role="button" aria-label="Drossel"><rect x="240" y="68" width="120" height="36" rx="10"/><text x="300" y="91" text-anchor="middle">Drossel</text></g>'
      + '<path d="M384 262 L342 244" stroke="#9a948c" stroke-width="9" marker-end="url(#pg)"/><path d="M16 262 L44 244" stroke="#ff9f1c" stroke-width="7" marker-end="url(#po)"/><path d="M70 64 L70 40" stroke="#d63e3e" stroke-width="10" marker-end="url(#pr)"/>'
      + '<defs><marker id="pg" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0 L4 2 L0 4Z" fill="#9a948c"/></marker><marker id="po" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0 L4 2 L0 4Z" fill="#ff9f1c"/></marker><marker id="pr" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0 L4 2 L0 4Z" fill="#d63e3e"/></marker></defs>'
      + '<text x="392" y="280" text-anchor="end" class="bt bt2">Wärme aus der Luft</text><text x="12" y="280" class="bt bt2">Strom</text><text x="84" y="50" class="bt bt2">Wärme ans Heizwasser</text>'
      + '</svg><div class="kr-info" id="kr-info" aria-live="polite"></div>';
    /* Pfad M300 216 H100 V86 H300 Z: unten rechts verdampft das Kältemittel (draußen), unten links kaltes Gas zum Verdichter,
       links hoch heißes Gas, oben links kondensiert es (drinnen), oben rechts warme Flüssigkeit bis zur Drossel, rechts runter kalt */
    const sv = el.querySelector('svg');
    const ab = [{ len: 100, dicht: 1.3, farbe: '#9cc3e6' }, { len: 100, dicht: 0.55, farbe: '#4a97f2' }, { len: 130, dicht: 0.45, farbe: '#d63e3e' }, { len: 100, dicht: 1.3, farbe: '#f6bd3b' }, { len: 100, dicht: 2.4, farbe: '#f6bd3b' }, { len: 130, dicht: 2.2, farbe: '#4a97f2' }];
    const tk = kreis(el, null, ab, 64);
    const TXT = { verdampfer: () => 'Verdampfer (draußen): Das flüssige Kältemittel ist mit ' + grad(M.tKalt(Z.ta), 0) + ' kälter als die Luft (' + grad(Z.ta, 0) + '). Darum fließt Wärme aus der Luft ins Kältemittel. Es verdampft und wird zu Gas. Auch kalte Luft enthält Energie.',
      verdichter: () => 'Verdichter: Ein Motor mit Strom drückt das Gas zusammen. Dabei wird es heiß, etwa ' + grad(M.tWarm(Z.ta, Z.raum.wp.stufe) + 12, 0) + '. Hier geht der Strom hinein, 1 Teil von ' + M.fmt(M.cop(Z.ta, Z.raum.wp.stufe), 1) + '.',
      verfluessiger: () => 'Verflüssiger (drinnen): Das heiße Gas gibt Wärme an das Heizwasser ab, Vorlauf ' + grad(M.vorlauf(Z.ta, Z.raum.wp.stufe), 0) + '. Es kühlt ab und wird wieder flüssig. Die Teilchen rücken zusammen und werden langsamer.',
      drossel: () => 'Drossel: Das flüssige Kältemittel strömt durch eine Engstelle. Der Druck fällt, es wird sehr kalt, ' + grad(M.tKalt(Z.ta), 0) + '. Jetzt kann es draußen wieder Wärme aufnehmen.' };
    let akt = 'verdampfer'; const zeig = s => { akt = s; sv.querySelectorAll('.kr-st').forEach(g => g.classList.toggle('on', g.dataset.s === s)); };
    sv.addEventListener('click', e => { const g = e.target.closest('.kr-st'); if (g) zeig(g.dataset.s); }); sv.addEventListener('keydown', e => { const g = e.target.closest('.kr-st'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); zeig(g.dataset.s); } });
    zeig(akt);
    const zusatz = document.createElement('p'); zusatz.className = 'mini'; zusatz.id = 'kr-cop'; el.appendChild(zusatz);
    const vt = document.createElement('details'); vt.className = 'vt-auf'; vt.innerHTML = '<summary>Vertiefung: Woher kommt der größtmögliche Wert?</summary><p class="mini" id="kr-carnot"></p>'; el.appendChild(vt);
    return dt => { tk(dt, 0.4 + 1.2 * Z.raum.wp.ventil); setz('kr-info', TXT[akt]());
      const tw = M.tWarm(Z.ta, Z.raum.wp.stufe) + 273.15, tc = M.tKalt(Z.ta) + 273.15;
      setz('kr-cop', 'Leistungszahl jetzt: ' + M.fmt(M.cop(Z.ta, Z.raum.wp.stufe), 2) + '. Je größer der Unterschied zwischen ' + grad(M.tKalt(Z.ta), 0) + ' und ' + grad(M.tWarm(Z.ta, Z.raum.wp.stufe), 0) + ', desto mehr Strom braucht der Verdichter. Kein Kreisprozess kann besser sein als ' + M.fmt(M.carnotCop(Z.ta, Z.raum.wp.stufe), 1) + ' (größtmöglicher Wert aus den Temperaturen in Kelvin).');
      setz('kr-carnot', 'Größtmöglicher Wert = T warm : (T warm − T kalt) = ' + M.fmt(tw) + ' K : (' + M.fmt(tw) + ' K − ' + M.fmt(tc) + ' K) = ' + M.fmt(M.carnotCop(Z.ta, Z.raum.wp.stufe), 1) + '. Echte Wärmepumpen erreichen etwa die Hälfte davon, im Modell ' + M.fmt(M.ETA * 100) + ' %.'); }; }

  function vnTab(h, el) {
    const st = (SP.vn = SP.vn || {})[h] = (SP.vn[h] || {}); const L = AUSSAGEN[h];
    el.innerHTML = '<p class="st-p">Sortiere jede Aussage. Bei manchen gibt es kein klares Richtig: Dann ist „kommt darauf an“ die ehrliche Antwort.</p><ol class="vn"></ol><div class="row"><button class="btn" type="button" id="vn-los">Auflösen</button></div><p class="mini" id="vn-erg"></p>';
    const ol = el.querySelector('.vn');
    const male = () => { ol.innerHTML = L.map(([t, r, g], i) => { const w = st[i], auf = st.auf; return '<li><p>' + t + '</p><div class="vn-w" role="group" aria-label="Einordnen">' + ['v', 'n', 'k'].map(k => '<button type="button" data-i="' + i + '" data-k="' + k + '" class="' + (w === k ? 'on' : '') + '" aria-pressed="' + (w === k) + '">' + WAHL[k] + '</button>').join('') + '</div>'
      + (auf ? '<p class="vn-a ' + (w === r || w === 'k' || r === 'k' ? 'r' : 'f') + '">' + (w === r ? 'Wie wir es sehen: ' : w === 'k' ? 'Kann man so sehen. Wir sagen eher „' + WAHL[r] + '“: ' : r === 'k' ? 'Das kann man vertreten. Es kommt aber darauf an: ' : 'Wir sehen es anders, eher „' + WAHL[r] + '“: ') + g + '</p>' : '') + '</li>'; }).join(''); };
    male();
    ol.onclick = e => { const b = e.target.closest('button'); if (!b) return; st[+b.dataset.i] = b.dataset.k; sichern(); male(); };
    el.querySelector('#vn-los').onclick = () => { const n = L.filter((_, i) => st[i]).length; if (n < L.length) { setz('vn-erg', 'Noch ' + (L.length - n) + ' Aussagen ohne Einordnung.'); return; } st.auf = 1; sichern(); male();
      const gleich = L.filter((a, i) => st[i] === a[1]).length; setz('vn-erg', gleich + ' von ' + L.length + ' wie unsere Einordnung. Wichtiger als die Zahl ist die Begründung: Lies sie und prüfe, ob du anderer Meinung bleibst.');
      flou.say('Gut, dass du jede Aussage selbst eingeordnet hast. Bei Heizungen hängt vieles vom Haus und von der Zukunft ab. Begründen ist hier mehr wert als Raten.', 'nod'); }; }

  /* ---------- Kraftwerk: Kraft-Wärme-Kopplung als Kreisprozess */
  const kwBlatt = { titel: 'Heizkraftwerk', baue(el) {
    el.innerHTML = '<p class="st-p">Im Heizkraftwerk verbrennt Brennstoff im Kessel. Das Wasser wird zu Dampf, der Dampf treibt die Turbine mit dem Generator an. Danach muss der Dampf abkühlen und wieder flüssig werden. Die Wärme, die er dabei abgibt, heizt das Wasser der Fernwärme.</p>'
      + '<div class="toggle st-tabs" id="kw-t"><button type="button" data-v="0">mit Fernwärme</button><button type="button" data-v="1">ohne Fernwärme</button></div>'
      + '<svg class="st-svg kr" viewBox="0 0 400 260" role="img" aria-label="Kreisprozess im Heizkraftwerk"><rect x="6" y="6" width="388" height="248" rx="12" fill="#f8f4ef"/>'
      + '<path class="kr-pfad" d="M90 200 V70 H310 V200 Z" fill="none" stroke="#cfc6bb" stroke-width="14" stroke-linejoin="round"/><g class="kr-t"></g>'
      + '<g class="kr-st"><rect x="30" y="112" width="120" height="36" rx="10"/><text x="90" y="135" text-anchor="middle">Kessel</text></g>'
      + '<g class="kr-st"><rect x="130" y="52" width="140" height="36" rx="10"/><text x="200" y="75" text-anchor="middle">Turbine, Generator</text></g>'
      + '<g class="kr-st"><rect x="250" y="112" width="120" height="36" rx="10"/><text x="310" y="135" text-anchor="middle" id="kw-kond">Kondensator</text></g>'
      + '<g class="kr-st"><rect x="140" y="182" width="120" height="36" rx="10"/><text x="200" y="205" text-anchor="middle">Pumpe</text></g>'
      + '<path d="M20 230 L60 210" stroke="#a8763e" stroke-width="10"/><text x="14" y="250" class="bt bt2">Brennstoff</text>'
      + '<path d="M200 48 L200 24" stroke="#ff9f1c" stroke-width="9"/><text x="210" y="24" class="bt bt2">Strom</text>'
      + '<path id="kw-ab" d="M372 130 L396 130" stroke="#d63e3e" stroke-width="12"/><text x="392" y="104" text-anchor="end" class="bt bt2" id="kw-ab-t">Wärme ins Netz</text></svg><div id="kw-band"></div>'
      + '<p class="st-p" id="kw-net"></p>';
    let ohne = Z.ohneFw; const tg = el.querySelector('#kw-t');
    const ab = [{ len: 130, dicht: 1.1, farbe: '#4a97f2' }, { len: 220, dicht: 0.4, farbe: '#d63e3e' }, { len: 130, dicht: 0.55, farbe: '#f6bd3b' }, { len: 220, dicht: 2.2, farbe: '#4a97f2' }];
    const tk = kreis(el, null, ab, 40);
    const male = () => { Z.ohneFw = ohne; tg.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === (ohne ? 1 : 0)));
      el.querySelector('#kw-ab').setAttribute('stroke', ohne ? '#9a948c' : '#d63e3e'); setz('kw-ab-t', ohne ? 'Abwärme zum Kühlturm' : 'Wärme ins Netz');
      const D = bandDaten(M, ohne ? 'kw-ohne' : 'kwk'); el.querySelector('#kw-band').innerHTML = bandSvg(D.ein, D.aus, { ...D.o, id: 'kwb' + ohne });
      const k = M.band('kwk'), o = M.band('kw-ohne'), t = x => tz(M, x);
      setz('kw-net', ohne ? 'Ohne Fernwärme gewinnt das Kraftwerk etwas mehr Strom (' + t(o.aus[0][1]) + ' statt ' + t(k.aus[0][1]) + ' Teile), weil der Dampf bis auf etwa 30 °C abkühlen darf. Die Abwärme ist dann aber so kühl, dass sie niemanden mehr wärmt: ' + t(o.aus[1][1]) + ' Teile gehen über den Kühlturm in die Umgebung. Schau in die Szene: Über dem Kühlturm steht jetzt eine Dampfwolke.'
        : 'Mit Fernwärme gibt das Kraftwerk ein halbes Teil Strom her und bekommt dafür ' + t(k.aus[1][1]) + ' Teile Wärme mit etwa 90 °C, die Häuser heizen kann. Genutzt werden ' + t(k.aus[0][1] + k.aus[1][1]) + ' von 10 Teilen. Auf dem Weg durch die Trasse gehen davon noch ' + M.fmt(W('netzverlust'), 1) + ' % der Wärme verloren.'); };
    tg.onclick = e => { const b = e.target.closest('button'); if (!b) return; ohne = b.dataset.v === '1'; if (ohne) { SP.ohneFw = 1; sichern(); if (SP.kwF) erledigt('kw'); } male(); };
    male(); SP.quelle = SP.quelle || {}; SP.quelle.kw = 1; sichern();
    frage(el, { q: 'Warum entsteht im Kraftwerk überhaupt Abwärme?', o: ['Der Dampf muss nach der Turbine abkühlen und flüssig werden, sonst läuft der Kreis nicht weiter.', 'Das Kraftwerk ist schlecht gebaut. Ein gutes Kraftwerk macht aus allem Brennstoff Strom.', 'Abwärme entsteht nur im Winter, weil die kalte Luft die Rohre von außen abkühlt.'], r: 0,
      fb: ['Genau. Kein Kreisprozess kann die ganze Energie in Strom umwandeln: Ein Teil muss bei niedriger Temperatur abgegeben werden. Die Energie ist dann entwertet, aber nicht weg. Zum Heizen taugt sie noch, darum fließt sie hier ins Fernwärmenetz statt in den Kühlturm.', 'Auch das beste Kraftwerk braucht eine kalte Seite. Ohne Abkühlen würde der Dampf nicht wieder flüssig, und der Kreis stünde still.', 'Abwärme entsteht das ganze Jahr. Im Sommer geht sie ohne Abnehmer in den Kühlturm oder in den Fluss.'] },
      () => { SP.kwF = 1; sichern(); if (SP.ohneFw) erledigt('kw'); else flou.say('Schalte noch auf „ohne Fernwärme“ und schau, wohin die Abwärme dann geht.', 'look'); });
    return dt => tk(dt, 0.5 + 1.0 * Z.raum.fw.ventil); },
    weg() { Z.ohneFw = false; } };

  /* ---------- Auftrag 1: Teilziele abhaken, dann Energieträger zuordnen */
  const QZ = [['gas', 'Erdgas aus dem Netz'], ['fw', 'Brennstoff im Heizkraftwerk'], ['wp', 'Strom und Wärme aus der Außenluft']];
  const quelleZiele = () => { const q = SP.quelle || {}, s4 = SP.q4 || {}; return [...M.HAEUSER.map(h => ({ k: h, n: M.NAME[h] + ': Thermostat auf Stufe 4 oder höher, Energieweg angesehen', ok: !!(q[h] && s4[h]) })), { k: 'kw', n: 'Heizkraftwerk besucht', ok: !!q.kw }]; };
  const quelleBlatt = { titel: 'Auftrag 1 · Der Weg zurück zur Quelle', baue(el) {
    el.innerHTML = '<p class="st-p">Verfolge die Wärme von jedem Zimmer zurück bis zur Quelle. Dreh dazu in jedem Haus das Thermostat mindestens auf Stufe 4 und sieh dir im Tab „Energieweg“ an, woher die Energie kommt. Besuch auch das Kraftwerk.</p><ul class="ziele"></ul><div class="q-zu"></div>';
    const ul = el.querySelector('.ziele'), zu = el.querySelector('.q-zu'); let alt = '';
    const wahl = SP.qWahl || (SP.qWahl = {});
    const zuordnung = () => { zu.innerHTML = '<h3 class="schritt">Zum Schluss: Woher kommt die Energie?</h3><p class="st-p">Ordne jedem Energieträger das Haus zu, in dem er heizt.</p>' + QZ.map(([k, t]) => '<div class="zo"><p>' + t + '</p><div class="vn-w" role="group" aria-label="' + t + '">' + M.HAEUSER.map(h => '<button type="button" data-k="' + k + '" data-h="' + h + '" class="' + (wahl[k] === h ? 'on' : '') + '" aria-pressed="' + (wahl[k] === h) + '">' + M.NAME[h] + '</button>').join('') + '</div></div>').join('') + '<div class="row"><button class="btn" type="button" id="q-los">Prüfen</button></div><p class="fq-fb" id="q-fb" aria-live="polite"></p>';
      zu.querySelectorAll('.vn-w').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; wahl[b.dataset.k] = b.dataset.h; sichern(); g.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); });
      zu.querySelector('#q-los').onclick = () => { const fb = zu.querySelector('#q-fb'); if (QZ.some(([k]) => !wahl[k])) { fb.className = 'fq-fb'; fb.textContent = 'Ordne erst allen drei Energieträgern ein Haus zu.'; return; }
        const ok = QZ.every(([k]) => wahl[k] === k); fb.className = 'fq-fb ' + (ok ? 'r' : 'f');
        fb.textContent = ok ? 'Passt. Nr. 12 verbrennt Erdgas im Haus. Nr. 14 bekommt Wärme aus dem Kraftwerk, das Brennstoff verbrennt. Nr. 16 nutzt Strom und holt Wärme aus der Außenluft.' : 'Noch nicht ganz. Schau in den Energiewegen nach: Wo steht links im Band „Erdgas“, wo „Brennstoff“, wo „Strom“?';
        if (ok) erledigt('quelle'); }; };
    return () => { const Zl = quelleZiele(), k = Zl.map(z => +z.ok).join(''); if (k === alt) return; alt = k;
      ul.innerHTML = Zl.map(z => '<li class="' + (z.ok ? 'ok' : '') + '"><span class="hk" aria-hidden="true">' + (z.ok ? '✓' : '') + '</span><span>' + z.n + (z.ok ? ' <i class="erl">erledigt</i>' : '') + '</span>' + (z.ok ? '' : '<button type="button" class="zur" data-k="' + z.k + '">hin</button>') + '</li>').join('');
      ul.querySelectorAll('button').forEach(b => b.onclick = () => A.oeffne(b.dataset.k));
      if (Zl.every(z => z.ok) && !zu.innerHTML) zuordnung(); }; } };

  /* ---------- Drei Energiewege nebeneinander (nach dem dritten Haus) */
  const wegeBlatt = { titel: 'Drei Energiewege nebeneinander', baue(el) {
    const g = bandDaten(M, 'gas'), f = bandDaten(M, 'fwn'), w = bandDaten(M, 'wp', Z.ta, 3);
    el.innerHTML = '<p class="st-p">Alle drei Familien bekommen gleich viel Wärme ins Zimmer. Was ist bei allen gleich, was ist anders?</p>'
      + bandSvg(g.ein, g.aus, { ...g.o, id: 'vg', h: 110 }) + bandSvg(f.ein, f.aus, { ...f.o, id: 'vf', h: 90, titel: 'Fernwärme: die letzte Strecke' }) + bandSvg(w.ein, w.aus, { ...w.o, id: 'vw', h: 110 })
      + '<div class="ein"><label for="wg-t">Deine Antwort: Was ist gleich, was ist anders?</label><textarea id="wg-t" rows="3"></textarea></div><div class="row"><button class="btn soft" type="button" id="wg-los">Mögliche Antworten zeigen</button></div><div id="wg-a" hidden><ul class="ket3"><li><b>Gleich</b>Am Ende fließt in allen drei Häusern Wärme vom Heizkörper ins Zimmer, und gleich viel davon fließt durch die Wände nach draußen.</li><li><b>Anders</b>Woher die Energie kommt: aus Erdgas im Haus, aus Brennstoff im Kraftwerk, aus Strom und Außenluft.</li><li><b>Anders</b>Wo Energie entwertet wird: mit dem Abgas übers Dach, im Kraftwerk und in der Trasse, bei der Wärmepumpe kaum im Haus (dafür im Kraftwerk, das den Strom macht).</li></ul></div>';
    const ta = el.querySelector('#wg-t'); ta.value = SP.wegeT || ''; ta.oninput = () => { SP.wegeT = ta.value; sichern(); };
    el.querySelector('#wg-los').onclick = () => { if (ta.value.trim().split(/\s+/).length < 3) { flou.say('Schreib zuerst deine eigene Antwort, ein, zwei Sätze reichen. Dann vergleichst du.', 'nod'); ta.focus(); return; } el.querySelector('#wg-a').hidden = false; }; } };

  /* ---------- Woher die Zahlen kommen */
  const zahlenBlatt = { titel: 'Woher die Zahlen kommen', baue(el) {
    const fw = e => { const v = e.wert; if (Array.isArray(v)) return v.map(s => (s[0] === Infinity ? 'ab 52' : 'unter ' + s[0]) + ' kg: ' + s[1] + ' %').join(', ');
      return (typeof v === 'number' ? (Number.isInteger(v) && v > 1900 && v < 2100 ? String(v) : M.fmt(v, Math.min(3, (String(v).split('.')[1] || '').length))) : v) + (e.einheit ? ' ' + e.einheit : ''); };
    const gruppen = [['quelle', 'Quellen'], ['modellannahme', 'Modellannahmen'], ['modellschaetzung', 'Modellschätzungen'], ['vergleich', 'Zum Vergleich (im Modell nicht verwendet)']];
    const li = e => '<li><b>' + esc(e.titel) + '</b><span class="zw">' + esc(fw(e)) + '</span><span class="zq">'
      + (e.url ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.quelle) + '</a>' : esc(e.quelle)) + ' · Stand ' + esc(e.stand) + ' · <i class="art-' + e.art + '">' + ARTEN[e.art] + '</i></span>' + (e.hinweis ? '<span class="zh">' + esc(e.hinweis) + '</span>' : '') + '</li>';
    el.innerHTML = '<p class="stand">Stand der Zahlen: ' + STAND + '</p><p class="st-p">Jede Zahl in dieser Straße kommt von hier. Quellen sind belegte Werte. Modellannahmen haben wir festgelegt, damit gerechnet werden kann. Modellschätzungen sind begründete Vermutungen für die Schlagzeilen.</p>'
      + gruppen.map(([g, t]) => '<h3 class="zg">' + t + '</h3><ul class="zl">' + Object.values(ZAHLEN).filter(e => g === 'vergleich' ? e.vergleich : e.art === g && !e.vergleich).map(li).join('') + '</ul>').join('');
    } };

  const B = { gas: hausBlatt('gas'), fw: hausBlatt('fw'), wp: hausBlatt('wp'), kw: kwBlatt, zahlen: zahlenBlatt, quelle: quelleBlatt, wege: wegeBlatt };
  Object.assign(B, teil2(A, { frage, tabs, esc, gauge }), teil3(A, { frage, tabs, esc, gauge }));
  /* Auftrag 1: wenn alle Teilziele erreicht sind, einmal auf die Zuordnung hinweisen */
  B.pruefe = () => { if (!SP.qHinweis && !SP.m_quelle && quelleZiele().every(z => z.ok)) { SP.qHinweis = 1; sichern(); flou.say('Alle drei Wege und das Kraftwerk hast du verfolgt. Öffne jetzt Auftrag 1 in der Übersicht und ordne die Energieträger zu.', 'cheer'); } };
  B.quelleZiele = quelleZiele;
  return B;
}

