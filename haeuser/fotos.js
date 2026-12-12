/* Drei Häuser im Winter: Fotos aus der echten Welt (Bildprompts: ideen/drei_haeuser_fotos.md).
   Zehn Orte mit je drei Fotos, eines davon spektakulär. Alle 30 Fotos sind da (KI-Bilder, 1500 × 1000 px).
   Dateien: fotos/<ort>-<n>.jpg (1500 × 1000 px, 3:2). Fehlt eine Datei, zeigt die Karte ein ruhiges Platzhalterfeld mit dem Bildtitel.
   Mechanik wie in der Hütte (huette/fotos.js). */

export const ORTE = [
  { id: 'therme', name: 'Gastherme' },
  { id: 'heizkoerper', name: 'Heizkörper mit Thermostat' },
  { id: 'zaehler', name: 'Zählerschrank' },
  { id: 'uebergabe', name: 'Übergabestation' },
  { id: 'trasse', name: 'Fernwärmetrasse' },
  { id: 'aussengeraet', name: 'Außengerät der Wärmepumpe' },
  { id: 'kraftwerk', name: 'Kühlturm und Schornstein' },
  { id: 'dach', name: 'Schornstein und Dach' },
  { id: 'schneedach', name: 'Dach ohne Schnee' },
  { id: 'briefkasten', name: 'Briefkasten' }];

const F = (ort, n, titel, satz, los, alt) => ({ ort, n, titel, satz, los, alt, datei: 'fotos/' + ort + '-' + n + '.jpg', platzhalter: false, nachweis: 'KI-Bild (ChatGPT, 11.12.2026), keine reale Anlage' });
export const FOTOS = [
  F('therme', 1, 'Die Flamme in der Therme',
    'Warum ist die Flamme in der Therme blau und nicht gelb wie bei einer Kerze?',
    'Erdgas verbrennt hier mit genug Sauerstoff fast vollständig. Dabei entsteht kaum Ruß, der gelb glühen könnte. Die Energie der Flamme geht über eine Metallwand ins Heizwasser.',
    'Blick durch ein kleines Sichtfenster auf die blauen Flammen eines Gasbrenners'),
  F('therme', 2, 'Weißer Kasten an der Küchenwand',
    'Welche Rohre an der Unterseite gehören zum Gas, welche zum Heizwasser?',
    'Eine Leitung bringt Gas, zwei führen Heizwasser hin und zurück, oft kommt Warmwasser dazu. Oben geht das Abgasrohr nach draußen. Die Therme ist ein Wärmeübertrager mit Brenner.',
    'Eine weiße Gastherme an einer gefliesten Küchenwand mit mehreren Rohren an der Unterseite'),
  F('therme', 3, 'Eine Gasfackel bei Nacht',
    'Warum verbrennt man hier Gas, ohne die Energie zu nutzen?',
    'An Förderanlagen wird Gas, das nicht verkauft oder gespeichert werden kann, aus Sicherheitsgründen abgefackelt. Das CO2 entsteht trotzdem. Solche Verluste gehören zur Vorkette des Erdgases.',
    'Eine hohe Gasfackel an einer Förderanlage, die in der Dämmerung lodert'),
  F('heizkoerper', 1, 'Thermostat auf Stufe 3',
    'Was passiert im Heizkörper, wenn du von Stufe 3 auf Stufe 5 drehst?',
    'Das Thermostat ist ein Regler: Es öffnet das Ventil, bis die Luft am Fühler die eingestellte Temperatur hat. Stufe 5 heizt nicht schneller, sie stellt nur ein höheres Ziel ein.',
    'Nahaufnahme eines weißen Heizkörperthermostats mit Zahlen von 1 bis 5'),
  F('heizkoerper', 2, 'Ein Heizkörper unter dem Fenster',
    'Warum hängen Heizkörper oft genau unter dem Fenster?',
    'Am Fenster kühlt die Luft ab und sinkt. Die warme Luft vom Heizkörper steigt dort auf und hält dagegen. So entsteht eine Luftwalze durch den ganzen Raum.',
    'Ein Plattenheizkörper unter einem Fenster, draußen liegt Schnee'),
  F('heizkoerper', 3, 'Ein Wärmespeicher-Turm',
    'Wozu baut ein Stadtwerk einen Turm voller heißem Wasser?',
    'Der Speicher nimmt Wärme auf, wenn viel da ist, zum Beispiel aus Abwärme oder billigem Strom, und gibt sie ab, wenn viele heizen. So muss das Kraftwerk nicht genau dem Bedarf folgen.',
    'Ein hoher, runder Wärmespeicher aus Stahl neben einem Heizkraftwerk am Abend'),
  F('zaehler', 1, 'Der Gaszähler',
    'Was misst dieser Zähler eigentlich: Energie oder Volumen?',
    'Der Gaszähler misst das Volumen in Kubikmetern. Erst mit dem Brennwert des Gases rechnet der Versorger daraus Kilowattstunden. Ein Kubikmeter Erdgas enthält etwa 10 kWh.',
    'Ein gelber Balgengaszähler mit Zählwerk in einem Hausflur'),
  F('zaehler', 2, 'Zähler für Wärme',
    'Wie kann ein Zähler messen, wie viel Wärme ins Haus geflossen ist?',
    'Der Wärmemengenzähler misst, wie viel Wasser durchfließt und wie warm es hin- und zurückfließt. Aus Menge und Temperaturunterschied rechnet er die Energie.',
    'Ein digitaler Wärmemengenzähler mit Anzeige an einem Heizungsrohr'),
  F('zaehler', 3, 'Ein Umspannwerk im Winter',
    'Woher kommt der Strom für die Wärmepumpe, bevor er im Zählerschrank ankommt?',
    'Strom aus Wind, Sonne und Kraftwerken fließt über Hochspannungsleitungen zu Umspannwerken. Dort wird die Spannung Stufe für Stufe gesenkt, bis sie im Haus 230 V hat.',
    'Ein Umspannwerk mit Isolatoren und Leitungen, bedeckt mit Raureif'),
  F('uebergabe', 1, 'Die Übergabestation im Keller',
    'Warum fließt das Wasser aus dem Kraftwerk nicht direkt durch die Heizkörper?',
    'Das Wasser der Fernwärme ist heißer und steht unter höherem Druck. Ein Plattenwärmeübertrager gibt seine Energie durch dünne Metallplatten an das Heizwasser im Haus ab. Die Kreisläufe bleiben getrennt.',
    'Eine kompakte Fernwärme-Übergabestation mit roten und blauen Rohren in einem Kellerraum'),
  F('uebergabe', 2, 'Der Plattenwärmeübertrager',
    'Warum sind die Platten so dünn und gewellt?',
    'Je größer die Fläche und je dünner die Wand, desto mehr Energie fließt in jeder Sekunde. Die Wellen wirbeln das Wasser auf, so kommt mehr warmes Wasser an die Wand.',
    'Ein aufgeschnittener Plattenwärmeübertrager mit vielen gewellten Edelstahlplatten'),
  F('uebergabe', 3, 'Eine Großwärmepumpe am Fluss',
    'Wie kann kaltes Flusswasser eine ganze Stadt heizen?',
    'Die Großwärmepumpe entzieht dem Flusswasser einige Grad und hebt die Energie mit Strom auf Heiztemperatur. Weil der Fluss riesig ist, reicht schon eine kleine Abkühlung für viele Häuser.',
    'Eine große Industriehalle mit Rohrleitungen direkt an einem Flussufer im Winter'),
  F('trasse', 1, 'Rohre in der offenen Baugrube',
    'Warum stecken die Fernwärmerohre in so dicken Hüllen?',
    'Im Stahlrohr fließt heißes Wasser, drum herum liegt dicker Dämmschaum und außen ein Kunststoffmantel. Trotzdem geht unterwegs Energie verloren, im Modell etwa ein Achtel.',
    'Zwei dicke, gedämmte Fernwärmerohre in einer offenen Baugrube in einer Straße'),
  F('trasse', 2, 'Der Schnee schmilzt in einer Linie',
    'Warum ist auf dieser Straße ein schneefreier Streifen?',
    'Unter dem Streifen liegt die Fernwärmeleitung. Ein kleiner Teil ihrer Energie fließt durch Dämmung und Boden nach oben und schmilzt den Schnee. So wird ein Wärmeverlust sichtbar.',
    'Eine verschneite Straße mit einem langen, schneefreien Streifen über einer Leitung'),
  F('trasse', 3, 'Eine Stadt im Wärmebild von oben',
    'Was verraten die hellen Linien und Flecken über die Stadt?',
    'Eine Wärmebildkamera zeigt, wo Oberflächen wärmer sind. Helle Linien können Fernwärmeleitungen sein, helle Dächer schlecht gedämmte Häuser. Die Farben stehen für Temperaturen, nicht für Licht.',
    'Ein Luftbild einer Stadt im Wärmebild, mit hellen Linien und warmen Dächern'),
  F('aussengeraet', 1, 'Das Außengerät im Schnee',
    'Warum bläst das Außengerät im Winter kalte Luft heraus?',
    'Die Wärmepumpe entzieht der Außenluft Energie. Die Luft, die herauskommt, ist deshalb noch kälter. Auch Luft bei minus 10 °C enthält noch Energie, die sich nutzen lässt.',
    'Ein Außengerät einer Wärmepumpe mit großem Ventilator vor einer Hauswand im Schnee'),
  F('aussengeraet', 2, 'Raureif am Verdampfer',
    'Warum bildet sich auf den Lamellen Eis, obwohl die Wärmepumpe heizt?',
    'Das Kältemittel im Verdampfer ist kälter als die Luft. Wasserdampf aus der Luft friert an den Lamellen fest. Ab und zu taut das Gerät sich selbst ab, das kostet etwas Energie.',
    'Die Lamellen eines Wärmepumpen-Verdampfers mit einer dünnen Schicht Raureif'),
  F('aussengeraet', 3, 'Ein Geothermiekraftwerk auf Island',
    'Woher kommt hier die Wärme für Strom und Fernwärme?',
    'In Island liegt heißes Gestein nah an der Oberfläche. Bohrungen holen heißes Wasser und Dampf nach oben. Ein Teil treibt Turbinen an, der Rest heizt über Leitungen ganze Städte.',
    'Ein Geothermiekraftwerk mit Dampfwolken in einer verschneiten Lavalandschaft'),
  F('kraftwerk', 1, 'Der Kühlturm dampft',
    'Was steigt aus dem Kühlturm auf: Rauch oder Wasser?',
    'Aus dem Kühlturm steigt Wasserdampf, der in der kalten Luft zu kleinen Tröpfchen kondensiert. Er trägt Abwärme fort, die das Kraftwerk nicht mehr nutzen kann.',
    'Ein großer Kühlturm, aus dem eine weiße Dampfwolke in einen klaren Winterhimmel steigt'),
  F('kraftwerk', 2, 'Turbine in der Maschinenhalle',
    'Warum muss der Dampf nach der Turbine wieder abkühlen?',
    'Nur wenn der Dampf hinter der Turbine kälter ist als davor, kann er die Turbine antreiben. Die Wärme, die er beim Abkühlen abgibt, heizt im Heizkraftwerk das Wasser der Fernwärme.',
    'Eine große Dampfturbine in einer hellen Maschinenhalle, ohne Menschen'),
  F('kraftwerk', 3, 'Ein LNG-Tanker im Hafen',
    'Wie kommt Erdgas über das Meer?',
    'Erdgas wird auf etwa minus 160 °C gekühlt und dadurch flüssig. So passt viel mehr in einen Tanker. Kühlen, Transport und Wiederverdampfen kosten Energie und gehören zur Vorkette.',
    'Ein großer Flüssiggastanker mit runden Tanks an einem Hafenterminal in der Dämmerung'),
  F('dach', 1, 'Abgas über dem Dach',
    'Warum sieht man das Abgas der Therme im Winter, im Sommer aber nicht?',
    'Beim Verbrennen von Erdgas entstehen CO2 und Wasserdampf. In kalter Luft kondensiert der Wasserdampf zu einer weißen Fahne. Das CO2 ist unsichtbar.',
    'Ein Abgasrohr auf einem verschneiten Dach mit einer weißen Dampffahne'),
  F('dach', 2, 'Schornsteine einer Altbaustraße',
    'Warum haben alte Häuser so viele Schornsteine?',
    'Früher hatte jedes Zimmer einen eigenen Ofen mit eigenem Abzug. Heute nutzen Gasthermen die alten Schächte oft für ein dünnes Abgasrohr.',
    'Eine Reihe gemauerter Schornsteine auf alten Stadthäusern im Abendlicht'),
  F('dach', 3, 'Eine Geothermie-Bohrung in der Stadt',
    'Wie tief muss man bohren, um eine Stadt mit Erdwärme zu heizen?',
    'Für Fernwärme bohrt man oft mehrere tausend Meter tief, wo das Wasser 100 °C und mehr hat. Der Bohrturm steht nur einige Monate, danach bleibt eine kleine Station.',
    'Ein hoher Bohrturm für eine Geothermie-Bohrung zwischen Stadthäusern bei Nacht'),
  F('schneedach', 1, 'Ein Dach ohne Schnee',
    'Warum liegt auf diesem Dach kein Schnee, auf dem Nachbardach aber schon?',
    'Unter dem schneefreien Dach ist schlecht gedämmt. Wärme aus dem Haus fließt durchs Dach nach draußen und schmilzt den Schnee. Gut gedämmte Dächer bleiben weiß.',
    'Zwei Nachbarhäuser im Winter, eines mit verschneitem Dach, eines mit freiem Dach'),
  F('schneedach', 2, 'Eiszapfen an der Regenrinne',
    'Was haben lange Eiszapfen mit der Dämmung zu tun?',
    'Wenn Wärme durchs Dach entweicht, taut der Schnee oben. Das Wasser läuft zur kalten Dachkante und friert dort wieder. So wachsen Eiszapfen besonders an schlecht gedämmten Dächern.',
    'Lange Eiszapfen an einer Regenrinne eines Wohnhauses'),
  F('schneedach', 3, 'Dämmung im Dach',
    'Warum hält diese weiche Wolle Wärme so gut im Haus?',
    'In der Dämmwolle steckt viel eingeschlossene Luft. Luft leitet Wärme schlecht und kann sich zwischen den Fasern kaum bewegen. So fließt nur wenig Energie nach draußen.',
    'Ein offenes Dach mit eingebauter Dämmwolle zwischen den Holzsparren'),
  F('briefkasten', 1, 'Die Heizkostenabrechnung',
    'Welche Teile stehen auf der Rechnung, und welcher wird mit dem CO2-Preis größer?',
    'Auf der Rechnung stehen Energie, Netz, Steuern und Abgaben, bei Gas auch der CO2-Preis. Steigt der CO2-Preis, wächst nur dieser Teil. Die anderen bleiben gleich.',
    'Ein Briefumschlag mit Fensterfeld in einem Briefkasten, ohne lesbaren Text'),
  F('briefkasten', 2, 'Briefkästen im Hausflur',
    'Wer bekommt hier welche Rechnung?',
    'In einem Mehrfamilienhaus verteilt die Vermieterseite die Heizkosten auf alle Wohnungen, meist nach Verbrauch und Fläche. Mit Gas-Etagenheizung hat jede Wohnung ihren eigenen Vertrag.',
    'Eine Reihe metallener Briefkästen in einem hellen Hausflur, ohne Namen'),
  F('briefkasten', 3, 'Ein Fernwärme-Netz auf dem Plan',
    'Woran erkennt man auf diesem Plan, wo Fernwärme liegt?',
    'Stadtwerke zeichnen ihr Netz in Pläne ein. Die Wärmeplanung legt fest, wo neue Leitungen kommen und wo Häuser eher Wärmepumpen bekommen. So können Familien besser planen.',
    'Ein großer Stadtplan auf einem Tisch mit farbigen Linien, ohne lesbare Beschriftung')];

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
