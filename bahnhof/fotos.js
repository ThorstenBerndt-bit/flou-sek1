/* Nachtzug-Bahnhof: Fotos aus der echten Welt (Bildprompts: ideen/bahnhof_fotos.md).
   Vier Orte mit je drei Fotos, das dritte spektakulär. Dateien (KI-Bilder, ChatGPT, 23.12.2026): fotos/<ort>-<n>.jpg (1500 × 1000 px, 3:2), dazu <ort>-<n>-klein.jpg (360 × 240).
   Mechanik wie im Freizeitpark (Vorlage). */
export const ORTE = [
  { id: 'spule', name: 'Gleisspule' },
  { id: 'bremse', name: 'Bremsgleis' },
  { id: 'lok', name: 'Lok von innen' },
  { id: 'werk', name: 'Umspannwerk' }];

const F = (ort, n, titel, satz, los, alt) => ({ ort, n, titel, satz, los, alt, datei: 'fotos/' + ort + '-' + n + '.jpg', platzhalter: false, nachweis: 'KI-Bild (ChatGPT, 23.12.2026), keine reale Anlage' });
export const FOTOS = [
  F('spule', 1, 'Die Schleife im Asphalt',
    'Woher weiß die Ampel, dass ein Auto wartet?',
    'Unter dem Asphalt liegt eine Drahtschleife. Durch sie fließt Wechselstrom, also ändert sich ihr Magnetfeld ständig. Steht ein Auto darüber, entstehen in seinem Metall Ströme, und die verändern das Feld der Schleife. Das misst die Ampelsteuerung.',
    'Rechteckige Fugen einer Induktionsschleife im Asphalt vor einer Ampel'),
  F('spule', 2, 'Der Zähler an der Schiene',
    'Woher weiß das Stellwerk, dass ein ganzer Zug den Abschnitt verlassen hat?',
    'An der Schiene sitzt ein Achszähler. Darin erzeugt eine Spule ein wechselndes Magnetfeld, eine zweite Spule misst die induzierte Spannung. Jedes Rad verändert das Feld und damit die Spannung. Fahren genauso viele Achsen hinaus wie hinein, ist der Abschnitt frei.',
    'Kleiner gelber Sensor mit Kabel, seitlich an eine Schiene geschraubt'),
  F('spule', 3, 'Die Bahn, die schwebt',
    'Was hält diesen Zug in der Luft, und was schiebt ihn an?',
    'Magnete tragen den Zug, Spulen im Fahrweg erzeugen ein wanderndes Magnetfeld und ziehen ihn mit. Beim Bremsen läuft es andersherum: Der Zug induziert Spannungen in den Spulen und gibt Energie zurück.',
    'Magnetschwebebahn auf einer aufgeständerten Teststrecke in weiter Landschaft'),
  F('bremse', 1, 'Die Bremse an der Achterbahn',
    'Warum quietscht diese Bremse nie?',
    'Am Wagen sitzt ein Metallschwert, an der Schiene stehen Magnete. Fährt das Schwert hindurch, entstehen Ringströme, deren Magnetfeld bremst. Nichts reibt, also quietscht auch nichts.',
    'Reihe von Magnetbremsen zwischen den Schienen einer Achterbahn'),
  F('bremse', 2, 'Der Topf auf dem Induktionsfeld',
    'Die Platte bleibt fast kalt. Wieso kocht das Wasser?',
    'Unter dem Glas liegt eine Spule mit schnellem Wechselstrom. Ihr Magnetfeld ändert sich im Topfboden, dort entstehen Ringströme und erwärmen den Boden. Es ist dieselbe Ursache wie bei der Wirbelstrombremse.',
    'Topf mit kochendem Wasser auf einem dunklen Induktionskochfeld'),
  F('bremse', 3, 'Die Bremse unter dem ICE',
    'Zwischen den Rädern hängt ein langer Balken. Was macht er bei einer Vollbremsung?',
    'Im Balken sitzen Elektromagnete. Bei hohem Tempo senken sie sich bis dicht über die Schiene. In der Schiene entstehen Ringströme, und deren Magnetfeld bremst den Zug, ohne dass sich etwas berührt.',
    'Drehgestell eines Hochgeschwindigkeitszugs in der Werkstatt mit Wirbelstrombremse zwischen den Rädern'),
  F('lok', 1, 'Ein Motor, aufgeschnitten',
    'Warum steckt in einem Motor so viel Kupferdraht?',
    'Jede Windung trägt zur Kraft bei. Viele Schleifen hintereinander ergeben ein großes und gleichmäßiges Drehmoment. In unserer Modellmaschine dreht sich nur eine einzige Schleife.',
    'Aufgeschnittener Elektromotor mit dicht gewickelten Kupferspulen'),
  F('lok', 2, 'Der Dynamo am Reifen',
    'Warum tritt es sich schwerer, sobald das Licht brennt?',
    'Der Dynamo ist ein Generator. Fließt Strom durch seine Spule, wirkt im Magnetfeld eine Kraft gegen die Drehung. Ohne Lampe ist der Stromkreis offen, und diese Kraft fehlt.',
    'Fahrraddynamo, der am Reifen anliegt, Nahaufnahme'),
  F('lok', 3, 'Die Halle im Berg',
    'Diese Maschinen laufen mal als Motor und mal als Generator. Wozu?',
    'Gibt es viel elektrische Energie, pumpen sie Wasser in einen höheren See. Wird Energie gebraucht, strömt das Wasser zurück und treibt dieselben Maschinen an. Die Talfahrt unseres Zugs ist ganz ähnlich.',
    'Große Maschinenhalle eines Pumpspeicherwerks im Fels'),
  F('werk', 1, 'Das Häuschen an der Ecke',
    'Was brummt in diesem kleinen Haus?',
    'Darin steht ein Transformator. Er setzt die Spannung des Ortsnetzes auf 230 V für die Häuser herab. Das wechselnde Magnetfeld lässt den Eisenkern ein klein wenig schwingen, das hörst du als Brummen.',
    'Kleine Trafostation am Rand eines Wohngebiets'),
  F('werk', 2, 'Der Trafo im Netzteil',
    'Warum hat dieses Netzteil zwei Spulen, die sich nicht berühren?',
    'Die Energie kommt über das wechselnde Magnetfeld im Eisenkern hinüber. So ist das Gerät von der Netzspannung getrennt, und auf der zweiten Seite ist die Spannung klein.',
    'Geöffnetes altes Netzteil mit kleinem Transformator'),
  F('werk', 3, 'Der Riese auf der Straße',
    'Hunderte Tonnen unterwegs bei Nacht. Was wird hier gefahren?',
    'Es ist ein Transformator für ein Umspannwerk. Sein Eisenkern und die Wicklungen sind so schwer, dass ein Spezialfahrzeug mit sehr vielen Achsen ihn langsam an sein Ziel bringt.',
    'Schwertransport mit vielen Achsen und einem Großtransformator, nachts')];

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
