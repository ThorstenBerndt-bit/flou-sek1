/* Die Hütte am Bergsee: Fotos aus der echten Welt (Bildprompts: ideen/wa9_huette_fotos.md).
   Elf Orte mit je drei Fotos, eines davon spektakulär. Sieben Orte haben ein Seitenblatt (Fotos stehen unten darin),
   vier sind reine Fotopunkte in der Szene (Holzstapel, Kamin, Dach, Fichten).
   Dateien: fotos/<ort>-<n>.jpg (1500 × 1000 px). Fehlt eine Datei, zeigt die Karte ein ruhiges Platzhalterfeld mit dem Bildtitel. */

export const ORTE = [
  { id: 'ofen', name: 'Ofen' },
  { id: 'holz', name: 'Holzstapel', nurFoto: true },
  { id: 'kamin', name: 'Kamin und Rauch', nurFoto: true },
  { id: 'luft', name: 'Raumluft und Fenster' },
  { id: 'dach', name: 'Dach mit Schnee', nurFoto: true },
  { id: 'topf', name: 'Topf mit Schnee' },
  { id: 'kocher', name: 'Wasserkocher' },
  { id: 'tasse', name: 'Tasse und Zuber' },
  { id: 'gel', name: 'Geländer und Bank' },
  { id: 'fels', name: 'Fels und See' },
  { id: 'fichte', name: 'Fichten am Hang', nurFoto: true }];

const F = (ort, n, titel, satz, los, alt) => ({ ort, n, titel, satz, los, alt, datei: 'fotos/' + ort + '-' + n + '.jpg', platzhalter: false, nachweis: 'KI-Bild, lizenzfrei' });
export const FOTOS = [
  F("ofen", 1, "Die Katze weiß es",
    "Warum liegt die Katze genau hier?",
    "Vom heißen Ofen fließt ständig Energie zu allem, was kälter ist. Die Katze sitzt mitten in diesem Fluss. Weiter weg kommt weniger bei ihr an.",
    "Eine rote Katze schläft auf einer Decke direkt vor einem brennenden Holzofen"),
  F("ofen", 2, "Hände vor der Glut",
    "Die Handflächen werden warm, die Handrücken nicht. Warum?",
    "Der heiße Ofen strahlt Energie ab, vor allem durch die Scheibe nach vorn. Die Handflächen bekommen viel davon ab, die Rücken kaum. Am Ofen kannst du das selbst ausprobieren.",
    "Zwei Hände in Pulswärmern vor der Glasscheibe eines Ofens mit Glut"),
  F("ofen", 3, "Glühendes Eisen in der Schmiede",
    "Über 1000 °C. Man spürt die Hitze noch zwei Meter entfernt.",
    "Das glühende Eisen strahlt Energie in alle Richtungen ab. Diese Strahlung braucht keine Luft und kommt auch zwei Meter weit an. Je heißer das Eisen, desto mehr strahlt es ab. Darum kühlt es erst schnell ab und dann immer langsamer, genau wie dein Ofen in der Nacht.",
    "Ein glühendes Eisenstück auf dem Amboss in einer dunklen Schmiede, Funken fliegen"),
  F("holz", 1, "Der Holzstapel an der Hüttenwand",
    "Wie viele Tage Wärme liegen hier gestapelt?",
    "Ein großes Scheit (etwa 2 kg) hat etwa 30 Megajoule. Damit kann der Ofen über eine Stunde lang heizen. Ein Stapel wie dieser reicht für viele Winterabende.",
    "Ein hoher Stapel Holzscheite an einer Hüttenwand, oben Schnee"),
  F("holz", 2, "Jahresringe im Gegenlicht",
    "Jeder Ring ist ein Sommer. Was hat der Baum in all den Sommern gesammelt?",
    "Der Baum hat mit Sonnenlicht Holz aufgebaut. Diese Energie steckt jetzt im Holz. Beim Verbrennen wird sie wieder frei.",
    "Die Schnittfläche eines Baumstamms mit vielen Jahresringen, am Rand Raureif"),
  F("holz", 3, "Ein Wald aus der Luft im Abendlicht",
    "Ein riesiges Lager für Sonnenenergie.",
    "Jeder Baum hat jahrzehntelang Energie aus Sonnenlicht in Holz gespeichert. Ein Ofen gibt sie in wenigen Stunden wieder ab.",
    "Ein verschneiter Fichtenwald von oben im rosa Abendlicht"),
  F("kamin", 1, "Rauchfahne am Abend",
    "Was steckt in diesem Rauch außer Rauch?",
    "Die Luft im Kamin ist heiß. Mit ihr verlässt Energie die Hütte, bevor sie den Raum wärmen konnte. Bei einem Ofen ist das etwa ein Viertel.",
    "Eine Berghütte in der Abenddämmerung, aus dem Kamin steigt Rauch"),
  F("kamin", 2, "Ein Dorf atmet aus",
    "Jede Fahne ist ein Ofen. Wie viel Energie zieht hier in die Luft?",
    "In jedem Haus brennt ein Feuer, und aus jedem Kamin zieht warme Luft ab. Gute Öfen holen mehr Energie aus dem Holz, bevor sie hinausgeht.",
    "Ein verschneites Bergdorf im Tal, aus vielen Kaminen steigt Rauch"),
  F("luft", 1, "Eisblumen an der Scheibe",
    "Die Eisblumen wachsen innen an der Scheibe. Wie kommen sie dahin?",
    "Die Scheibe ist so kalt, weil durch sie viel Energie nach draußen fließt. Der Wasserdampf aus der Raumluft gefriert daran. Neue Fenster mit drei Scheiben bleiben innen fast warm.",
    "Eisblumen innen an einer alten Fensterscheibe, daneben eine Kerze"),
  F("luft", 2, "Stoßlüften im Winter",
    "Fünf Minuten ganz auf oder Stunden gekippt?",
    "Beim Stoßlüften ist die Luft schnell getauscht, Wände und Möbel bleiben warm. Beim Kippen kühlen die Wände rund ums Fenster stundenlang aus. Probier beides in der Hütte.",
    "Ein weit geöffnetes Fenster im Winter, der Vorhang weht nach draußen, warme Luft dampft"),
  F("luft", 3, "Das Iglu leuchtet",
    "Draußen −25 °C, drinnen knapp über null. Nur mit Schnee?",
    "Schnee enthält viel eingeschlossene Luft und bremst den Energiefluss nach draußen, wie die gelben Dämmplatten in der Hütte. Die Wärme kommt von der Kerze und den Menschen.",
    "Ein Iglu leuchtet von innen orange in der blauen Dämmerung"),
  F("dach", 1, "Zwei Dächer, ein Unterschied",
    "Gleiche Sonne, gleiche Luft. Warum ist ein Dach schon frei?",
    "Unter dem freien Dach fließt viel Energie aus dem Haus nach oben und schmilzt den Schnee. Das andere Dach ist gut gedämmt. Der Schnee verrät, wer Energie verschwendet.",
    "Zwei Reihenhäuser: Ein Dach ist voller Schnee, das Nachbardach ist schon frei"),
  F("dach", 2, "Eiszapfen an der Regenrinne",
    "Woher kommt das Wasser, wenn draußen Frost ist?",
    "Das Dach ist von innen gewärmt, der Schnee darauf schmilzt. Das Wasser läuft zur kalten Dachkante und gefriert dort wieder. Auch die Sonne kann Schnee schmelzen, aber lange Eiszapfen an der kalten Kante zeigen oft ein schlecht gedämmtes Dach.",
    "Lange Eiszapfen hängen an der Regenrinne eines verschneiten Dachs"),
  F("dach", 3, "Der Schnee verrät die Wärme",
    "Hier kannst du sehen, welches Haus heizt und welches nicht.",
    "Wo Schnee fehlt, fließt Energie durchs Dach. Ein ungeheizter Stall bleibt weiß. Ein Foto nach Neuschnee zeigt grob, was eine Wärmebildkamera genau misst.",
    "Ein Dorf nach Neuschnee von oben, auf einem Dach ist der Schnee um die Dachfenster schon weg, die Scheune bleibt weiß"),
  F("topf", 1, "Tee aus Schnee im Zelt",
    "Warum dauert es so lange, bis aus Schnee Tee wird?",
    "Zuerst muss der ganze Schnee schmelzen. In dieser Zeit bleibt er bei 0 °C, obwohl der Kocher brennt. Fürs Schmelzen braucht man fast so viel Energie wie fürs Erwärmen bis 80 °C.",
    "Ein Topf voller Schnee auf einem Gaskocher im Zelteingang, draußen Berge"),
  F("topf", 2, "Der Topf sprudelt",
    "Mehr Gas, wird das Wasser dann heißer?",
    "Nein. Kochendes Wasser bleibt bei etwa 100 °C. Mehr Energie lässt nur mehr Wasser verdampfen. Auf einer Berghütte in 2000 m Höhe siedet es schon bei etwa 93 °C.",
    "Wasser sprudelt kochend in einem Topf auf dem Gasherd"),
  F("topf", 3, "Der Geysir springt",
    "Unter der Erde ist das Wasser heißer als 100 °C. Wie geht das?",
    "Tief unten drückt das Wasser von oben stark. Dann siedet es erst bei höherer Temperatur. Steigt es auf, sinkt der Druck, und plötzlich verdampft ein großer Teil auf einmal.",
    "Eine Wasserkuppel wölbt sich aus dem Boden, kurz bevor ein Geysir ausbricht, ringsum Dampf und Schnee"),
  F("kocher", 1, "Das Messgerät zählt mit",
    "Was zeigt das kleine Gerät eigentlich an?",
    "Oben steht die Leistung: 2,04 kW fließen gerade in den Kocher. Unten steht die Energie seit dem Einstecken: 0,317 kWh. Ein Liter Teewasser braucht etwa 0,1 kWh, das kostet ungefähr 4 Cent.",
    "Ein Energiemessgerät in der Steckdose, daneben ein dampfender Wasserkocher"),
  F("kocher", 2, "Der alte Stromzähler",
    "Wenn der Wasserkocher läuft, dreht sich die Scheibe schneller. Warum?",
    "Die Scheibe dreht sich umso schneller, je größer die Leistung ist. Jede Umdrehung steht für ein kleines Stück Energie. So hat man jahrzehntelang Kilowattstunden gezählt.",
    "Ein alter Stromzähler mit Drehscheibe und Zählwerk an einer Kellerwand"),
  F("kocher", 3, "Leitungen im Raureif",
    "Über diese Leitung kommt die Energie für deinen Tee.",
    "Die Energie für den Wasserkocher kommt aus einem Kraftwerk, vielleicht viele Kilometer entfernt. Kilowattstunden sind das, was am Ende auf der Rechnung steht.",
    "Ein Strommast und seine Leitungen sind dick mit Raureif bedeckt"),
  F("tasse", 1, "Der vergessene Tee",
    "Vor einer Stunde war der Tee noch heiß. Wo ist die Energie hin?",
    "Sie ist in den Raum geflossen, bis Tee und Luft fast gleich warm waren. In einer Tasse ist wenig Wasser. Damit sie um 50 Grad abkühlt, muss nur wenig Energie abfließen. Das geht in einer Stunde.",
    "Eine Tasse Tee steht vergessen auf dem Fensterbrett, an der Scheibe Eisblumen"),
  F("tasse", 2, "Das Badefass im Schnee",
    "Die Luft hat −10 °C. Warum ist das Wasser nach Stunden noch warm?",
    "Im Fass sind über tausend Liter Wasser. Darin steckt riesig viel innere Energie. Es dauert viele Stunden, bis so viel davon in die kalte Luft abgeflossen ist, dass man es merkt.",
    "Ein dampfendes Badefass aus Holz auf einer verschneiten Terrasse vor den Bergen"),
  F("tasse", 3, "Funken auf dem Handschuh",
    "Die Funken sind über 1000 °C heiß. Warum brennt der Handschuh nicht?",
    "Jeder Funke ist winzig. Er hat eine hohe Temperatur, aber kaum innere Energie. Eine Tasse Tee mit 60 °C hat viel mehr Energie als ein ganzer Funkenregen.",
    "Funken einer Wunderkerze fallen auf einen Strickhandschuh"),
  F("gel", 1, "Raureif auf dem Geländer",
    "Dieses Holzgeländer hat −10 °C, genau wie das Metallgeländer an der Hütte. Welches würdest du lieber anfassen?",
    "Das Holz. Metall leitet die Energie deiner Hand sehr schnell weg, darum fühlt es sich eisig an. Holz nimmt sie nur langsam auf. Ein Thermometer zeigt bei beiden dasselbe.",
    "Ein Holzgeländer, dick mit Raureif bedeckt, dahinter Berge"),
  F("gel", 2, "Barfuß am Morgen",
    "Fliesen und Teppich liegen im selben Raum. Warum fühlen sich die Fliesen kälter an?",
    "Beide haben die gleiche Temperatur. Stein leitet Energie viel besser als Wolle. Deine Füße verlieren auf den Fliesen schneller Energie und melden: kalt!",
    "Nackte Füße: einer auf einem Wollteppich, einer auf Steinfliesen"),
  F("gel", 3, "Barfuß über Glut",
    "Die Glut ist mehrere hundert Grad heiß. Wie geht das?",
    "Holzkohle und Asche leiten Energie sehr schlecht. In einem kurzen Schritt fließt wenig in den Fuß. Bitte nicht nachmachen! Glühendes Metall würde dieselben Füße sofort verbrennen.",
    "Nackte Füße gehen über glühende Holzkohle"),
  F("fels", 1, "Der Fels hat einen Ring",
    "Rund um den Fels ist der Schnee weg. Der Fels hat doch keine Heizung?",
    "Der dunkle Fels nimmt viel Sonnenlicht auf. Gestein braucht für jedes Grad viel weniger Energie als Wasser, darum wird er warm. Seine Wärme schmilzt den Schnee rundherum. Nachts kühlt er auch wieder ab, der See kaum.",
    "Ein großer Fels im Schnee an einem Bergsee, rund um den Fels ist der Schnee geschmolzen"),
  F("fels", 2, "Heißer Sand, kühles Meer",
    "Gleiche Sonne, gleicher Tag. Warum verbrennt der Sand die Füße und das Meer ist kühl?",
    "Sand braucht wenig Energie für jedes Grad, Wasser viel. Dazu ist im Meer unvorstellbar viel Wasser. Darum ändert das Meer seine Temperatur nur langsam. Wie der See an der Hütte.",
    "Flipflops im heißen Sand am Strand, dahinter das Meer in praller Sonne"),
  F("fels", 3, "Seerauch bei Sonnenaufgang",
    "Der See dampft wie ein Topf. Ist er etwa warm?",
    "Ja, im Vergleich zur Luft. Der See hat seine Energie aus dem Sommer gespeichert und ist noch einige Grad warm. Die Luft hat −20 °C. Was aus dem Wasser verdunstet, wird sofort zu Nebel.",
    "Nebel steigt bei Sonnenaufgang über einem Bergsee auf, im Vordergrund ein Fels mit Raureif"),
  F("fichte", 1, "Die Fichte ist schon frei",
    "Überall liegt noch Schnee. Warum nicht auf der Fichte?",
    "Die dunklen Nadeln nehmen viel Sonnenlicht auf und werden wärmer als die Luft. Der Schnee darauf schmilzt und rutscht ab. Der helle Schnee am Boden wirft das meiste Licht zurück.",
    "Eine Fichte ohne Schnee in einer verschneiten Wiese, um den Stamm ist der Boden frei"),
  F("fichte", 2, "Schwarze Jacke, weiße Jacke",
    "Welche Jacke ist nach zehn Minuten in der Sonne wärmer?",
    "Die schwarze. Sie nimmt mehr Sonnenlicht auf. Die weiße wirft viel davon zurück. Genau wie der dunkle Fels und die Fichten neben der Hütte.",
    "Eine schwarze und eine weiße Jacke hängen in der Sonne an einer Hüttenwand"),
  F("fichte", 3, "Der Gletschertisch",
    "Warum steht der Stein auf einem Eissockel?",
    "Der große Stein beschattet das Eis darunter, ringsum schmilzt es weg. Kleine dunkle Steinchen dagegen werden von der Sonne warm und sinken ins Eis ein. Es kommt darauf an, wer wie viel Sonnenlicht abbekommt.",
    "Ein großer flacher Stein liegt auf einem Sockel aus grauem Gletschereis, ringsum ist das Eis weggeschmolzen, hinten Wanderer und Berge im Nebel")];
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
      + '<img alt="' + esc(f.alt) + '" src="' + f.datei + '" onload="this.classList.add(\'da\')" onerror="this.remove()"></div>'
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
