/* Das Baumhaus: aktive Fotopunkte (Konzept 6.10, Bildprompts 7.3 und ideen/sk5_baumhaus_fotos.md).
   An elf Orten hängt eine Schnur mit Polaroids (stadt/polaroid.js), je Foto eins. Antippen öffnet genau dieses Foto in der Fotokarte: Foto, Titel, ein Satz, „Was passiert hier?“.
   Dateien: img/foto/<ort>-<n>.jpg (1600 × 1067 px). Fehlt die Datei, zeigt die Karte ein ruhiges Platzhalterfeld mit dem Bildtitel.
   Seit 10.12.2026 eigene KI-Bilder (1536 × 1024 px). Fehlt eine Datei, wieder platzhalter: true setzen. */

export const ORTE = [
  { id: 'batterie', nr: 1, name: 'Batteriekasten' },
  { id: 'laterne', nr: 2, name: 'Laterne im Ausguck' },
  { id: 'kette', nr: 3, name: 'Lichterkette' },
  { id: 'schalter', nr: 4, name: 'Schalter am Schaltbrett' },
  { id: 'sicherung', nr: 5, name: 'Sicherungshalter' },
  { id: 'kabelrolle', nr: 6, name: 'Kabelrolle' },
  { id: 'klingel', nr: 7, name: 'Klingel' },
  { id: 'tuer', nr: 8, name: 'Türschloss' },
  { id: 'motor', nr: 9, name: 'Seilbahn-Motor' },
  { id: 'pinnwand', nr: 10, name: 'Pinnwand mit Schaltplan' },
  { id: 'fernrohr', nr: 11, name: 'Fernrohr im Ausguck' }];

const F = (ort, n, titel, satz, los, alt) => ({ ort, n, titel, satz, los, alt, datei: 'img/foto/' + ort + '-' + n + '.jpg', platzhalter: false, nachweis: 'KI-Bild, lizenzfrei' });
export const FOTOS = [
  F('batterie', 1, 'Eine Batterie von innen', 'Eine Blockbatterie, aufgeschnitten.', 'In ihr stecken sechs kleine Zellen hintereinander. Jede hat 1,5 V, zusammen sind das 9 V. Wie in deinem Batteriekasten, nur enger gepackt.', 'Aufgeschnittene 9-Volt-Blockbatterie mit sechs kleinen Zellen'),
  F('batterie', 2, 'Der Boden eines Elektroautos', 'Das Auto steht auf der Hebebühne. Von unten sieht man eine große flache Kiste.', 'Das ist die Batterie. In ihr stecken Tausende Zellen. Viele hintereinander ergeben mehrere Hundert Volt. Darum dürfen daran nur Fachleute arbeiten.', 'Elektroauto auf der Hebebühne, von unten die flache Batteriewanne'),
  F('batterie', 3, 'Batterien, groß wie ein Fußballfeld', 'Hunderte weiße Container stehen in Reihen in der Wüste.', 'Jeder Container ist voll mit Batterien. Tagsüber laden Solarzellen sie auf, nachts geben sie den Strom an eine ganze Stadt ab. Wie die kleine Solarzelle auf deinem Dach.', 'Batteriespeicher aus weißen Containern vor einem Solarfeld'),
  F('laterne', 1, 'Ein Draht, der glüht', 'Der Glühfaden einer Lampe, hundertfach vergrößert.', 'Der Draht ist gewickelt wie eine winzige Feder. Fließt Strom hindurch, wird er über 2000 Grad heiß und leuchtet. Der Strom fließt am anderen Ende wieder hinaus.', 'Glühender, gewendelter Glühfaden in Großaufnahme'),
  F('laterne', 2, 'Lampen wie vor 140 Jahren', 'Eine Glühlampe mit einem Faden aus verkohltem Bambus.', 'So sahen die ersten Glühlampen aus. Hunderte Stoffe wurden ausprobiert, bis ein Faden lange genug hielt. Auch große Erfindungen brauchen viele Versuche.', 'Nachbau einer frühen Kohlefadenlampe mit schlaufenförmigem Faden'),
  F('laterne', 3, 'Das Licht des Leuchtturms', 'Eine einzige Lampe hinter einem Berg aus Glas.', 'Die Lampe selbst ist nicht größer als eine Faust. Die Glasringe bündeln ihr Licht so, dass man es 40 Kilometer weit sieht. Dahinter steckt ein Stromkreis wie deiner.', 'Große Fresnel-Linse aus Glasringen im Leuchtturm, in der Mitte eine kleine Lampe'),
  F('kette', 1, 'Eine dunkel, alle dunkel', 'Eine alte Lichterkette auf dem Dachboden. Sie bleibt dunkel.', 'Die Lämpchen liegen in Reihe. Eins ist locker oder durchgebrannt, und der Kreis ist offen. Früher hat man dann jedes Lämpchen einzeln geprüft.', 'Alte, dunkle Lichterkette über einem Dachbalken'),
  F('kette', 2, 'Weihnachtsmarkt', 'Tausend Lämpchen über den Buden, ein paar sind dunkel.', 'Die anderen leuchten weiter. Diese Ketten sind so gebaut, dass jedes Lämpchen einen eigenen Weg hat: Parallelschaltung.', 'Weihnachtsmarkt bei Nacht mit vielen Lichterketten, einzelne Lämpchen dunkel'),
  F('kette', 3, 'Ein Riesenrad bei Nacht', 'Zehntausende Lichter drehen sich am Himmel.', 'Jede Speiche hat eigene Stromkreise. Fällt einer aus, bleibt der Rest hell. Der Strom kommt über Schleifkontakte an der Achse ins drehende Rad.', 'Leuchtendes Riesenrad in Langzeitbelichtung'),
  F('schalter', 1, 'Ein Lichtschalter von innen', 'Die Abdeckung ist abgeschraubt.', 'Hinter der Wippe sitzt eine kleine Metallzunge. Drückst du, schließt sie eine Lücke im Stromkreis. Mehr ist ein Schalter nicht. Aufschrauben dürfen ihn nur Fachleute, wenn die Sicherung aus ist.', 'Lichtschalter ohne Abdeckung mit Metallkontakten'),
  F('schalter', 2, 'Über den Köpfen der Piloten', 'Die Decke im Cockpit eines Flugzeugs.', 'Hunderte Schalter, jeder öffnet und schließt einen Stromkreis: Licht, Pumpen, Funk. Alle sind beschriftet, und für alles gibt es Schaltpläne.', 'Deckenpaneel eines Flugzeugcockpits mit vielen Schaltern'),
  F('sicherung', 1, 'Durchgebrannt', 'Eine Schmelzsicherung, stark vergrößert.', 'Der feine Draht im Glasröhrchen ist geschmolzen. An seiner Stelle ist eine Lücke. Die Sicherung hat sich geopfert, damit kein Kabel heiß wurde.', 'Durchgebrannte Glasrohrsicherung mit geschmolzenem Draht'),
  F('sicherung', 2, 'Der Kasten im Keller', 'Eine Reihe kleiner Schalter, einer steht unten.', 'Das sind Sicherungsautomaten. Jeder schützt die Leitungen eines Zimmers. Einer hat ausgelöst. Bevor man ihn wieder einschaltet, sucht man den Grund.', 'Sicherungskasten, ein Automat hat ausgelöst'),
  F('sicherung', 3, 'Ein Schalter für eine ganze Stadt', 'Im Umspannwerk springt ein gleißender Lichtbogen zwischen zwei Armen.', 'Hier wird eine Leitung mit über 100 000 V getrennt. Beim Öffnen springt der Strom einen Moment durch die Luft. Darum sind diese Schalter riesig und stehen hinter Zäunen.', 'Trennschalter im Umspannwerk mit Lichtbogen'),
  F('kabelrolle', 1, 'Ein Kabel im Querschnitt', 'Ein armdickes Erdkabel, glatt durchgeschnitten.', 'Innen Kupfer, der Leiter. Darum mehrere Schichten Kunststoff, die Isolatoren. Je mehr Volt, desto dicker die Isolierung.', 'Querschnitt eines dicken Erdkabels mit Kupferkern und Isolierschichten'),
  F('kabelrolle', 2, 'Werkzeug mit dicken Griffen', 'Zangen und Schraubendreher in Rot und Gelb.', 'Die Griffe sind aus Kunststoff und halten 1000 V aus. Elektrikerinnen und Elektriker arbeiten trotzdem fast immer erst, wenn der Strom abgeschaltet ist.', 'Isolierte Werkzeuge mit roten und gelben Griffen an einer Werkstattwand'),
  F('kabelrolle', 3, 'Ein Kabel durch den Ozean', 'Auf einem Schiff liegt ein Kabel aufgerollt, so hoch wie ein Haus.', 'Dieses Kabel wird auf dem Meeresgrund verlegt, Hunderte Kilometer weit. Es verbindet die Stromnetze zweier Länder. Seine Isolierung muss das Salzwasser für Jahrzehnte draußen halten.', 'Riesige Rolle Seekabel auf einem Kabelleger'),
  F('klingel', 1, 'Fünfzig Taster', 'Das Klingelbrett eines Hochhauses.', 'Jeder Taster schließt einen eigenen Stromkreis zu einer Wohnung. Alle hängen an derselben Quelle, jeder mit eigenem Weg.', 'Klingelbrett mit vielen gleichen Tastern'),
  F('klingel', 2, 'Nachrichten mit einem Taster', 'Eine Morsetaste aus Messing auf einem Holzbrett.', 'Vor 180 Jahren war das die schnellste Nachricht der Welt. Ein Taster schließt den Kreis, und Hunderte Kilometer weiter zieht ein Elektromagnet einen Stift aufs Papier. Kurz, lang, kurz: So wurden Buchstaben daraus.', 'Alte Morsetaste aus Messing neben einem Empfänger mit zwei Spulen'),
  F('tuer', 1, 'Der Türöffner', 'Ein kleines Metallkästchen im Türrahmen, aufgeschraubt.', 'Innen sitzt eine Spule aus Kupferdraht. Drückt oben jemand den Taster, wird sie zum Magneten und gibt die Tür frei. Das Summen kommt vom Magneten.', 'Geöffneter elektrischer Türöffner mit Kupferspule und Riegel'),
  F('tuer', 2, 'Die Tür im Schulflur', 'Eine schwere Tür steht offen, an der Wand dahinter eine runde Platte.', 'Ein Elektromagnet hält die Tür offen. Bei Feueralarm wird der Stromkreis geöffnet, und die Tür fällt von selbst zu. Schau morgen in deiner Schule nach.', 'Brandschutztür, von einem Haftmagneten an der Wand offen gehalten'),
  F('tuer', 3, 'Ein Ring aus Magneten', 'Ein Tunnel tief unter der Erde, darin eine endlose blaue Röhre.', 'Das ist ein Teilchenbeschleuniger. Über tausend Elektromagnete zwingen winzige Teilchen auf eine Kreisbahn, 27 Kilometer lang. Es sind mit die stärksten Elektromagnete der Welt.', 'Tunnel eines Teilchenbeschleunigers mit blauer Magnetröhre'),
  F('motor', 1, 'Ein Motor von innen', 'Das Gehäuse ist offen. Man sieht dicke Wicklungen aus Kupfer.', 'Im Motor stecken Spulen, also Elektromagnete. Sie werden im richtigen Takt ein- und ausgeschaltet und ziehen so den drehbaren Teil immer weiter im Kreis.', 'Geöffneter Elektromotor mit Kupferwicklungen'),
  F('motor', 2, 'Die Bergstation', 'Ein Rad, größer als ein Auto, um das ein Stahlseil läuft.', 'Ein Elektromotor dreht dieses Rad. Das Seil läuft im Kreis den Berg hinauf und hinunter und trägt hundert Gondeln. Wie deine Seilbahn, nur tausendmal stärker.', 'Großes Umlenkrad mit Stahlseil in der Bergstation einer Seilbahn'),
  F('pinnwand', 1, 'Der Plan im Deckel', 'Auf der Innenseite einer Waschmaschinen-Klappe klebt ein Blatt mit Linien und Zeichen.', 'Das ist der Schaltplan des Geräts. Wer es repariert, findet damit jedes Kabel, ohne alles auseinanderzunehmen.', 'Schaltplan auf der Innenseite einer Geräteklappe'),
  F('pinnwand', 2, 'Der Netzplan', 'Bunte gerade Linien, Punkte, Namen von Haltestellen.', 'Auch dieser Plan lässt alles weg, was nicht zählt: Kurven, Entfernungen, Häuser. Er zeigt nur, was womit verbunden ist. Genau wie ein Schaltplan.', 'Liniennetzplan an der Wand einer U-Bahn-Station'),
  F('pinnwand', 3, 'Eine Stadt aus Leitungen', 'Ein Computerchip unter dem Mikroskop.', 'Was aussieht wie eine Stadt von oben, sind Milliarden winziger Schalter und Leitungen. Der Schaltplan dafür ist so groß, dass ihn nur Computer zeichnen können.', 'Mikroskopbild einer Chipoberfläche'),
  F('fernrohr', 1, 'Störche auf dem Mast', 'Ein großes Nest ganz oben auf einem Strommast.', 'Die Störche berühren nur den Mast oder nur ein Seil, nie zwei Seile zugleich. Damit das so bleibt, bauen Fachleute ihnen eigene Plattformen über den Leitungen.', 'Storchennest auf einer Plattform über Stromleitungen'),
  F('fernrohr', 2, 'Das gelbe Schild', 'Ein Dreieck mit einem Blitz am Zaun eines Umspannwerks.', 'Das Zeichen heißt: gefährliche elektrische Spannung. Hinter dem Zaun sind es über 100 000 V. Schon die Nähe ist lebensgefährlich. Abstand halten, auch wenn ein Ball hineinfliegt. Dann holt man Erwachsene.', 'Gelbes Warnschild mit Blitz am Zaun eines Umspannwerks'),
  F('fernrohr', 3, 'Wenn der Himmel kurzschließt', 'Ein Blitz schlägt in die Spitze eines hohen Turms.', 'Ein Blitz hat viele Millionen Volt. Der Turm hat einen Blitzableiter: einen dicken Leiter, der den Strom außen am Gebäude vorbei in die Erde führt. Bei Gewitter gilt: runter vom Baumhaus und ins Haus.', 'Blitzeinschlag in die Spitze eines Fernsehturms bei Nacht')];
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
      + '<img alt="' + esc(f.alt) + '" src="' + f.datei + '" onload="this.classList.add(\'da\')" onerror="this.remove()"></div>'; }
  function zeigen() { const L = fotosVon(ort), f = L[i]; const o = ORTE.find(x => x.id === ort);
    gesehen()[fotoId(f)] = 1; app.sichern(); app.emit && app.emit('foto');
    el.querySelector('.fk-ort').textContent = o.name + ' · Foto ' + (i + 1) + ' von ' + L.length;
    el.querySelector('.fk-bild').innerHTML = bildHtml(f);
    el.querySelector('.fk-text').innerHTML = '<b>' + esc(f.titel) + '</b>' + esc(f.satz);
    const los = el.querySelector('.fk-los'); los.textContent = f.los; los.hidden = true; el.querySelector('.fk-was').hidden = false;
    el.querySelector('.fk-punkte').innerHTML = L.map((_, k) => '<button type="button" aria-label="Foto ' + (k + 1) + '"' + (k === i ? ' class="on" aria-current="true"' : '') + ' data-k="' + k + '"></button>').join('');
    el.querySelector('.fk-zur').disabled = i === 0; el.querySelector('.fk-vor').textContent = i === L.length - 1 ? 'Fertig' : 'Weiter'; }
  el.innerHTML = '<div class="fk-in" role="dialog" aria-modal="true" aria-labelledby="fk-ort"><div class="fk-kopf"><span class="fk-ort" id="fk-ort"></span><button type="button" class="zur fk-x">Schließen</button></div>'
    + '<div class="fk-bild"></div><p class="fk-text"></p><p class="fk-los ad-los" hidden></p>'
    + '<div class="fk-leiste"><button type="button" class="btn soft fk-zur">Zurück</button><div class="fk-punkte"></div><button type="button" class="btn soft fk-was">Was passiert hier?</button><button type="button" class="btn fk-vor">Weiter</button></div></div>';
  const zu = () => { el.hidden = true; document.body.classList.remove('foto-offen'); try { zuvor && zuvor.focus(); } catch (e) {} };
  el.querySelector('.fk-x').onclick = zu;
  el.addEventListener('click', e => { if (e.target === el) zu(); const p = e.target.closest('.fk-punkte button'); if (p) { i = +p.dataset.k; zeigen(); } });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });
  el.querySelector('.fk-was').onclick = () => { el.querySelector('.fk-los').hidden = false; el.querySelector('.fk-was').hidden = true; };
  el.querySelector('.fk-zur').onclick = () => { if (i > 0) { i--; zeigen(); } };
  el.querySelector('.fk-vor').onclick = () => { const L = fotosVon(ort); if (i < L.length - 1) { i++; zeigen(); } else zu(); };
  /* Wischen auf dem Bild */
  let x0 = null; el.addEventListener('pointerdown', e => { if (e.target.closest('.fk-bild')) x0 = e.clientX; });
  el.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; const L = fotosVon(ort); if (d < -50 && i < L.length - 1) { i++; zeigen(); } else if (d > 50 && i > 0) { i--; zeigen(); } });
  return {
    oeffne(o, n = 0) { zuvor = document.activeElement; ort = o; i = n; el.hidden = false; document.body.classList.add('foto-offen'); zeigen(); el.querySelector('.fk-vor').focus({ preventScroll: true }); },
    zu, gesehen: zaehler, istGesehen: (o, n) => !!gesehen()[o + '-' + n], offen: () => !el.hidden };
}
