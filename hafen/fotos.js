/* Der Planetenhafen: Fotos aus der echten Welt (Bildprompts: ideen/planetenhafen_fotos.md).
   Sechs Orte mit je drei Fotos, das dritte spektakulär. Alle 18 Fotos sind da (KI-Bilder, ChatGPT, 12.12.2026; kran-3 neu aus Bildpaket 45 vom 14.12.2026).
   Dateien: fotos/<ort>-<n>.jpg (1500 × 1000 px, 3:2), dazu <ort>-<n>-klein.jpg (360 × 240 px). Fehlt eine Datei, zeigt die Karte ein ruhiges Platzhalterfeld mit dem Bildtitel.
   Mechanik wie in den Drei Häusern (haeuser/fotos.js). */

export const ORTE = [
  { id: 'foerderband', name: 'Förderband' },
  { id: 'shuttle', name: 'Shuttle-Bahn' },
  { id: 'rampe', name: 'Andockrampe' },
  { id: 'kran', name: 'Lastenkran' },
  { id: 'waage', name: 'Frachtwaage' },
  { id: 'schlepper', name: 'Schlepperfeld' }];

const F = (ort, n, titel, satz, los, alt) => ({ ort, n, titel, satz, los, alt, datei: 'fotos/' + ort + '-' + n + '.jpg', platzhalter: false, nachweis: 'KI-Bild (ChatGPT, 12.12.2026), keine reale Anlage' });
export const FOTOS = [
  F('foerderband', 1, 'Das Gepäckband am Flughafen',
    'Wie lange braucht dein Koffer vom einen Ende bis zum anderen?',
    'Ein Gepäckband läuft etwa einen halben Meter in jeder Sekunde. Kennst du die Länge, kannst du ausrechnen, wann dein Koffer ankommt: Zeit = Weg : Geschwindigkeit.',
    'Ein langes Gepäckband in einer Flughafenhalle mit einigen Koffern, ohne Menschen'),
  F('foerderband', 2, 'Die Rolltreppe im Bahnhof',
    'Warum kommst du oben schneller an, wenn du auf der Rolltreppe gehst?',
    'Die Rolltreppe trägt dich mit gleichbleibender Geschwindigkeit. Gehst du selbst noch, kommen beide Geschwindigkeiten zusammen. In derselben Zeit schaffst du mehr Weg.',
    'Eine lange Rolltreppe in einem Bahnhof, leer, im warmen Abendlicht'),
  F('foerderband', 3, 'Ein Paketzentrum von oben',
    'Wie findet ein Paket in diesem Gewirr seinen Weg?',
    'Hunderte Bänder laufen mit festen Geschwindigkeiten. Weil man Tempo und Länge jedes Bands kennt, weiß die Anlage genau, wann ein Paket an welcher Weiche ankommt.',
    'Blick von oben auf ein riesiges Paketsortierzentrum mit vielen Förderbändern'),
  F('shuttle', 1, 'Die S-Bahn fährt an',
    'Warum spürst du beim Anfahren einen Ruck nach hinten?',
    'Die Bahn wird schneller, dein Körper will aber in Ruhe bleiben. Erst der Sitz oder die Haltestange nimmt dich mit. Während die Bahn beschleunigt, wird ihre t-s-Linie immer steiler.',
    'Eine S-Bahn, die gerade an einem Bahnsteig anfährt, leicht verwischt'),
  F('shuttle', 2, 'Ein Flugzeug im Startlauf',
    'Wie lang muss eine Startbahn sein?',
    'Ein Flugzeug beschleunigt aus dem Stand, bis es schnell genug zum Abheben ist. Je größer die Beschleunigung, desto kürzer der Weg. Große Flugzeuge brauchen bis zu drei Kilometer.',
    'Ein Passagierflugzeug rollt mit hoher Geschwindigkeit über die Startbahn'),
  F('shuttle', 3, 'Die Magnetschwebebahn',
    'Wie schnell kann ein Zug werden, der gar keine Räder auf der Schiene hat?',
    'Die Magnetschwebebahn schwebt über ihrem Fahrweg. Sie wird von Magnetfeldern im Fahrweg angetrieben, nicht über Räder, die durchrutschen könnten. Deshalb kann sie stark beschleunigen. Manche fahren über 400 km/h, das sind mehr als 110 m in jeder Sekunde.',
    'Eine Magnetschwebebahn auf einem erhöhten Fahrweg in der Landschaft'),
  F('rampe', 1, 'Der Curlingstein auf dem Eis',
    'Warum gleitet der Stein so weit, obwohl ihn niemand mehr schiebt?',
    'Auf glattem Eis bremst kaum etwas. Der Stein behält seine Geschwindigkeit fast, weil er träge ist. Die Spieler wischen vor ihm, damit das Eis noch glatter wird.',
    'Ein Curlingstein gleitet über eine Eisbahn, im Hintergrund das Ziel'),
  F('rampe', 2, 'Der Airhockey-Tisch',
    'Warum flitzt der Puck hin und her, ohne langsamer zu werden?',
    'Aus vielen kleinen Löchern strömt Luft. Der Puck schwebt auf einem Luftkissen wie die Kiste an der Andockrampe. Fast ohne Reibung bleibt er so schnell, wie er angestoßen wurde.',
    'Nahaufnahme eines Airhockey-Tischs mit Puck und Lochraster'),
  F('rampe', 3, 'Ein Luftkissenboot über dem Watt',
    'Wie kann ein Boot über Schlick und Wasser fahren?',
    'Große Gebläse drücken Luft unter das Boot. Es schwebt auf einem Luftkissen und berührt den Boden kaum. Deshalb braucht es zum Anfahren vor allem Kraft wegen seiner großen Masse.',
    'Ein Luftkissenboot fährt über das Wattenmeer, Gischt und Luftwirbel um den Rand'),
  F('kran', 1, 'Die Fischwaage am Haken',
    'Wie misst diese Waage, ohne dass sie eine Gegenmasse braucht?',
    'In der Waage steckt eine Feder. Je stärker der Fisch nach unten zieht, desto länger wird sie. Eine Skala rechnet die Verlängerung in eine Anzeige um. Auf dem Mond zeigte sie weniger an.',
    'Eine Federwaage mit Haken hängt an einem Holzbalken am Hafen, ohne Fisch und ohne Menschen'),
  F('kran', 2, 'Das Trampolin',
    'Warum federt das Trampolin bei einem großen Sprung tiefer ein?',
    'Am Rand sitzen viele Stahlfedern. Je größer die Kraft, desto weiter dehnen sie sich. Solange sie nicht überdehnt werden, gehen sie danach wieder auf ihre alte Länge zurück.',
    'Ein Gartentrampolin von unten mit den Stahlfedern am Rand, ohne Menschen'),
  F('kran', 3, 'Ein Bungeeseil an einer Brücke',
    'Wie lang darf das Seil sein?',
    'Ein Bungeeseil dehnt sich wie eine sehr lange Feder. Wer springt, muss vorher rechnen: Wie weit dehnt sich das Seil bei dieser Gewichtskraft? Über die Grenze darf es nie gedehnt werden.',
    'Von der Mitte einer hohen Bogenbrücke über einer nebligen Schlucht hängt ein Bungeeseil straff und senkrecht nach unten, am Ende ein schwerer Sack, oben auf der Brücke kleine Menschen am Geländer'),
  F('waage', 1, 'Mehl auf der Küchenwaage',
    'Was misst die Küchenwaage eigentlich?',
    'Eine elektronische Küchenwaage misst, wie stark das Mehl nach unten drückt, also eine Kraft. Sie zeigt aber Gramm an, weil sie mit dem Ortsfaktor der Erde umrechnet. Auf dem Mond zeigte sie zu wenig an.',
    'Eine Küchenwaage mit einer Glasschüssel voll Mehl auf einer Holzarbeitsplatte, die Anzeige ist dunkel'),
  F('waage', 2, 'Ein Lkw auf der Fahrzeugwaage',
    'Wie wiegt man ein Fahrzeug mit vielen Tonnen?',
    'Unter der Platte sitzen Kraftsensoren. Sie messen die Gewichtskraft des Lkw. Daraus wird die Masse berechnet. So sieht man, ob er zu schwer beladen ist.',
    'Ein Kipplaster steht auf einer großen, flachen Fahrzeugwaage an einem Kieswerk'),
  F('waage', 3, 'Ein Raumanzug neben der Mondfähre',
    'Warum konnten Astronauten mit so viel Ausrüstung auf dem Mond hüpfen?',
    'Ein Raumanzug mit Rucksack hat eine Masse von rund 80 bis 90 kg. Auf der Erde zieht er mit fast 800 N nach unten. Auf dem Mond ist der Ortsfaktor kleiner, die Gewichtskraft nur etwa ein Sechstel.',
    'Ein Raumanzug ohne Person steht in einem Museum neben einer Mondfähre'),
  F('schlepper', 1, 'Ein Tauziehseil im Gras',
    'Wer gewinnt beim Tauziehen: Die stärkeren Arme oder die besseren Schuhe?',
    'Am Seil ziehen beide Mannschaften gleich stark. Das Seil kann gar nicht anders. Gewonnen wird am Boden: Wer sich fester abstoßen kann, ohne zu rutschen, bewegt die anderen.',
    'Ein dickes Tauziehseil liegt im Gras, in der Mitte ein rotes Band'),
  F('schlepper', 2, 'Schlepper drücken ein Containerschiff',
    'Wie bringen kleine Boote ein riesiges Schiff an die Kaimauer?',
    'Mehrere Schlepper drücken und ziehen aus verschiedenen Richtungen. Ihre Kräfte setzen sich zu einer Ersatzkraft zusammen. Ziehen sie im Gleichgewicht, bewegt sich das Schiff nicht schneller oder langsamer.',
    'Zwei Hafenschlepper drücken mit Gischt gegen den Rumpf eines großen Containerschiffs an der Kaimauer, dahinter Containerkräne im Abendlicht'),
  F('schlepper', 3, 'Eine Rakete beim Start',
    'Wogegen stößt sich eine Rakete ab, wenn da oben gar nichts ist?',
    'Die Rakete stößt heißes Gas mit großer Kraft nach unten aus. Das Gas drückt genauso stark auf die Rakete zurück, nach oben. Kräfte kommen immer zu zweit, an zwei verschiedenen Körpern.',
    'Eine Rakete hebt mit einem langen, hellen Abgasstrahl von der Startrampe ab')];

export const fotosVon = ort => FOTOS.filter(f => f.ort === ort);
export const fotoId = f => f.ort + '-' + f.n;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* Fotokarte über der Welt. app: {SP, sichern, flou}. Gibt {oeffne(ort, n), album()} zurück. */
export function fotoKarte(app, el) {
  let ort = null, i = 0, zuvor = null;
  const gesehen = () => (app.SP.fotos = app.SP.fotos || {});
  const zaehler = () => Object.keys(gesehen()).length;
  function bildHtml(f) {
    return '<div class="fk-rahmen"><div class="fk-platz"><span class="fk-pt">' + esc(f.titel) + '</span><span class="fk-pd" title="' + esc(f.datei) + '">Hier kommt bald ein echtes Foto hin.</span></div>'
      + (f.platzhalter ? '' : '<img alt="' + esc(f.alt) + '" src="' + f.datei + '" onload="this.classList.add(\'da\')" onerror="this.remove()">') + '</div>'
      + (f.nachweis ? '<p class="fk-nw">' + esc(f.nachweis) + '</p>' : ''); }
  function zeigen() { const L = fotosVon(ort), f = L[i]; const o = ORTE.find(x => x.id === ort);
    gesehen()[fotoId(f)] = 1; app.sichern(); app.emit && app.emit('foto');
    el.querySelector('.fk-ort').textContent = o.name + ' · Foto ' + (i + 1) + ' von ' + L.length;
    el.querySelector('.fk-bild').innerHTML = bildHtml(f);
    el.querySelector('.fk-text').innerHTML = '<b>' + esc(f.titel) + '</b>' + esc(f.satz);
    const los = el.querySelector('.fk-los'); los.textContent = f.los; los.hidden = true; el.querySelector('.fk-was').hidden = false;
    el.querySelector('.fk-punkte').innerHTML = L.map((_, k) => '<button type="button" aria-label="Foto ' + (k + 1) + '"' + (k === i ? ' class="on" aria-current="true"' : '') + ' data-k="' + k + '"></button>').join('');
    el.querySelector('.fk-zur').disabled = i === 0; el.querySelector('.fk-vor').textContent = i === L.length - 1 ? 'Fertig' : 'Weiter'; }
  el.innerHTML = '<div class="fk-in" role="dialog" aria-modal="true" aria-labelledby="fk-ort"><div class="fk-kopf"><span class="fk-ort" id="fk-ort"></span><button type="button" class="zur fk-x">Schließen</button></div>'
    + '<div class="fk-bild"></div><p class="fk-text"></p><p class="fk-los ad-los" tabindex="-1" aria-live="polite" hidden></p>'
    + '<div class="fk-leiste"><button type="button" class="btn soft fk-zur">Zurück</button><div class="fk-punkte"></div><button type="button" class="btn soft fk-was">Was passiert hier?</button><button type="button" class="btn fk-vor">Weiter</button></div></div>';
  const zu = () => { el.hidden = true; document.body.classList.remove('foto-offen'); try { zuvor && zuvor.focus(); } catch (e) {} };
  el.querySelector('.fk-x').onclick = zu;
  el.addEventListener('click', e => { if (e.target === el) zu(); const p = e.target.closest('.fk-punkte button'); if (p) { i = +p.dataset.k; zeigen(); } });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') zu();
    if (e.key === 'Tab') { const F = [...el.querySelectorAll('.fk-in button:not([hidden]):not(:disabled), .fk-in [tabindex="-1"]:not([hidden])')].filter(x => x.offsetParent !== null); if (!F.length) return;
      const a = F[0], z = F[F.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
  el.querySelector('.fk-was').onclick = () => { const l = el.querySelector('.fk-los'); l.hidden = false; el.querySelector('.fk-was').hidden = true; l.focus({ preventScroll: true }); };
  el.querySelector('.fk-zur').onclick = () => { if (i > 0) { i--; zeigen(); } };
  el.querySelector('.fk-vor').onclick = () => { const L = fotosVon(ort); if (i < L.length - 1) { i++; zeigen(); } else zu(); };
  /* Wischen auf dem Bild */
  let x0 = null; el.addEventListener('pointerdown', e => { if (e.target.closest('.fk-bild')) x0 = e.clientX; });
  el.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; const L = fotosVon(ort); if (d < -50 && i < L.length - 1) { i++; zeigen(); } else if (d > 50 && i > 0) { i--; zeigen(); } });
  return {
    oeffne(o, n = 0) { zuvor = document.activeElement; ort = o; i = n; el.hidden = false; document.body.classList.add('foto-offen'); zeigen(); el.querySelector('.fk-vor').focus({ preventScroll: true }); },
    zu, gesehen: zaehler, istGesehen: (o, n) => !!gesehen()[o + '-' + n], offen: () => !el.hidden };
}
