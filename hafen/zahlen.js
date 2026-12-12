/* Der Planetenhafen: alle Zahlen an einer Stelle.
   Jeder Eintrag: titel, wert, einheit, quelle (Name), url, stand, art ('quelle' | 'modellannahme' | 'modellschaetzung'), optional hinweis.
   Das Modell (modell.js) rechnet nur mit diesen Werten. Texte in der Welt setzen berechnete, gerundete Werte ein.
   Das Seitenblatt „Woher die Zahlen kommen“ wird aus ZAHLEN erzeugt. */

export const STAND = 'Dezember 2026';

const NASA = ['NASA Planetary Fact Sheet (dort gerundet 9,8 / 1,6 / 3,7 N/kg; genauere Werte aus den Einzelblättern Moon und Mars Fact Sheet)', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/', '13.11.2026'];
const MODELL = ['Modell dieser Lernumgebung', '', 'Dezember 2026'];
const TABELLE = ['Modell dieser Lernumgebung (Größenordnung aus Tabellenwerken)', '', 'Dezember 2026'];
const PKW = ['Modell dieser Lernumgebung (trockene Fahrbahn, Größenordnung Pkw-Reifen)', '', 'Dezember 2026'];

const E = (titel, wert, einheit, [quelle, url, stand], art = 'quelle', hinweis = '') => ({ titel, wert, einheit, quelle, url, stand, art, hinweis });

export const ZAHLEN = {
  /* ---------- Ortsfaktoren (Quelle) */
  gErde: E('Ortsfaktor auf der Erde', 9.81, 'N/kg', NASA),
  gMond: E('Ortsfaktor auf dem Mond', 1.62, 'N/kg', NASA),
  gMars: E('Ortsfaktor auf dem Mars', 3.71, 'N/kg', NASA),

  /* ---------- Teil 1: Bewegung (Modellannahmen) */
  band1: E('Förderband, Stufe 1', 0.25, 'm/s', MODELL, 'modellannahme', 'Größenordnung eines Gepäckbands am Flughafen: etwa 0,5 m/s.'),
  band2: E('Förderband, Stufe 2', 0.5, 'm/s', MODELL, 'modellannahme'),
  band3: E('Förderband, Stufe 3', 1.0, 'm/s', MODELL, 'modellannahme'),
  bandMess: E('Förderband: Messstrecke', 10, 'm', MODELL, 'modellannahme', 'Lichtschranken alle 2 m.'),
  shuttleA: E('Shuttle A: Geschwindigkeit (gleichförmig, fliegender Start)', 2, 'm/s', MODELL, 'modellannahme'),
  shuttleB: E('Shuttle B: Beschleunigung aus dem Stand', 0.5, 'm/s²', MODELL, 'modellannahme'),
  shuttleBmax: E('Shuttle B: Höchstgeschwindigkeit', 8, 'm/s', MODELL, 'modellannahme'),
  bahn: E('Shuttle-Bahn: Länge', 40, 'm', MODELL, 'modellannahme'),
  kisteLeer: E('Kiste an der Andockrampe, leer', 20, 'kg', MODELL, 'modellannahme'),
  kisteVoll: E('Kiste an der Andockrampe, voll', 200, 'kg', MODELL, 'modellannahme'),
  /* Im Modell: gleicher Anschub heißt 80 N · s (Kraft mal Dauer). Das Wort und die Einheit gehören nicht in Klasse 7/8, das Blatt zeigt nur „gleich“. */
  anschub: { ...E('Anschub an der Rampe: immer gleich fest und gleich lang', 80, '', MODELL, 'modellannahme', 'Leere Kiste startet mit 4 m/s, volle mit 0,4 m/s.'), anzeige: 'gleich' },
  rampe: E('Andockrampe: Länge bis zum Prellbock', 30, 'm', MODELL, 'modellannahme'),
  muGummi: E('Gleitreibungszahl Kiste auf Gummi', 0.6, '', TABELLE, 'modellannahme'),
  muEis: E('Gleitreibungszahl Kiste auf Eis', 0.03, '', TABELLE, 'modellannahme'),
  muLuft: E('Luftkissen: reibungsfrei', 0, '', MODELL, 'modellannahme', 'Echte Luftkissen bremsen ein wenig. Im Modell gar nicht, damit sich nur die Trägheit zeigt.'),

  /* ---------- Teil 2: Kräfte (Modellannahmen) */
  federD: E('Kranfeder: Federhärte', 1000, 'N/m', MODELL, 'modellannahme', 'Das sind 10 N/cm.'),
  federGrenze: E('Kranfeder: Elastizitätsgrenze', 500, 'N', MODELL, 'modellannahme', 'Das sind 50 cm Verlängerung. Darüber bleibt die Feder länger.'),
  stueck: E('Massestück am Kran', 10, 'kg', MODELL, 'modellannahme'),
  stueckMax: E('Massestücke am Kran, höchstens', 6, 'Stück', MODELL, 'modellannahme'),
  fracht: E('Unbekannte Fracht am Kran', 35, 'kg', MODELL, 'modellannahme'),
  kiste: E('Kiste auf der Frachtwaage', 50, 'kg', MODELL, 'modellannahme'),
  ausruestung: E('Ausrüstung für einen Außeneinsatz', 80, 'kg', MODELL, 'modellannahme'),
  zugMax: E('Zugkraft am Container (Regler), höchstens', 10, 'kN', MODELL, 'modellannahme'),
  seilTau: E('Seilkraft beim Tauziehen', 'ergibt sich aus der Haftung beider Schlepper', '', MODELL, 'modellannahme', 'Wer sich fester vom Boden abstößt, gewinnt. Das Seil zieht an beiden Enden gleich stark.'),
  zugSchritt: E('Schlepper: Schritt beim Einstellen', 0.5, 'kN', MODELL, 'modellannahme'),
  container: E('Container auf dem Luftkissen', 20, 't', MODELL, 'modellannahme'),
  schlepperLeicht: E('Schlepper ohne Ballast', 8, 't', MODELL, 'modellannahme'),
  schlepperSchwer: E('Schlepper mit Ballast', 12, 't', MODELL, 'modellannahme'),
  haftRad: E('Haftung der Räder auf dem Boden', 0.7, '', MODELL, 'modellannahme'),
  motor: E('Schlepper: größte Kraft des Antriebs an den Rädern', 60, 'kN', MODELL, 'modellannahme', 'Haften die Räder schwächer, als der Antrieb drückt, drehen sie durch: auf dem Mond und dem Mars immer, auf der Erde beim Schlepper ohne Ballast (0,7 · 8 t · 9,81 N/kg ≈ 55 kN).'),
  duese: E('Schlepper: Schub der Düse', 40, 'kN', MODELL, 'modellannahme'),

  /* ---------- Teil 3: Lieferungen (Modellannahmen) */
  ablegen: E('Lieferung 1: Frachtschiff legt ab nach', 60, 's', MODELL, 'modellannahme'),
  lBand: E('Lieferung 1: Strecke auf dem Förderband', 12, 'm', MODELL, 'modellannahme'),
  lUmladen: E('Lieferung 1: Umladen', 10, 's', MODELL, 'modellannahme'),
  lShuttle: E('Lieferung 1: Strecke mit dem Shuttle', 120, 'm', MODELL, 'modellannahme'),
  shuttle1: E('Lieferung 1: Shuttle, Tempo 1', 2, 'm/s', MODELL, 'modellannahme'),
  shuttle2: E('Lieferung 1: Shuttle, Tempo 2', 4, 'm/s', MODELL, 'modellannahme'),
  shuttle3: E('Lieferung 1: Shuttle, Tempo 3', 6, 'm/s', MODELL, 'modellannahme'),
  kranMax: E('Lieferung 2: Lastenkran, Seilkraft höchstens', 20, 'kN', MODELL, 'modellannahme'),
  kiste3t: E('Lieferung 2: schwere Kiste', 3000, 'kg', MODELL, 'modellannahme'),
  zubringer: E('Lieferung 3: Tempo des Zubringers', 5, 'm/s', MODELL, 'modellannahme'),
  tempolimit: E('Lieferung 3: vorgeschlagenes Tempolimit im Mondhafen', 2, 'm/s', MODELL, 'modellannahme'),
  haftBremse: E('Lieferung 3: Haftung beim Bremsen', 0.7, '', PKW, 'modellschaetzung', 'Bremsverzögerung = Haftung · Ortsfaktor.'),
  reaktion: E('Lieferung 3: Reaktionszeit', 1, 's', PKW, 'modellschaetzung'),
};

/* Kurzer Zugriff auf den Wert */
export const W = k => { const e = ZAHLEN[k]; if (!e) throw new Error('Zahl fehlt: ' + k); return e.wert; };
export const ARTEN = { quelle: 'Quelle', modellannahme: 'Modellannahme', modellschaetzung: 'Modellschätzung' };
