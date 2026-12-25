/* Nachtzug-Bahnhof in den Bergen: alle Zahlen an einer Stelle (Stand Dezember 2026).
   Jeder Eintrag: titel, wert, einheit, quelle (Name), url, stand, art ('quelle' | 'modellannahme' | 'modellschaetzung'), optional hinweis.
   Das Modell (modell.js) rechnet nur mit diesen Werten. Texte setzen berechnete, gerundete Werte ein.
   Das Seitenblatt „Woher die Zahlen kommen“ wird aus ZAHLEN erzeugt. KC: die Zeilen des Lehrplans, die diese Welt berührt. */
export const STAND = 'Dezember 2026';
export const ARTEN = { quelle: 'Quelle', modellannahme: 'Modellannahme', modellschaetzung: 'Modellschätzung' };

/* KC Naturwissenschaften Gymnasium 5–10 Niedersachsen, Physik, Elektrik II (Klasse 9/10) */
export const KC = [
  ['el2-F4', 'beschreiben Motor und Generator sowie Transformator als black boxes anhand ihrer Energie wandelnden bzw. übertragenden Funktion.'],
  ['el2-F5', 'nennen alltagsbedeutsame Unterschiede von Gleich- und Wechselstrom.'],
  ['el2-K3', 'nutzen zur Beschreibung Energieflussdiagramme.'],
  ['el2-B3', 'erläutern die Bedeutung von Hochspannung für die Energieübertragung im Verteilungsnetz der Elektrizitätswirtschaft.'],
  ['ueber-NI', 'Induktion: in Niedersachsen Blick in die Black Box, in den anderen Ländern Teil des Lehrplans der Sek I']];

const M = ['Modell dieser Lernumgebung', '', 'Dezember 2026'];
const TAB = ['Tabellenwert (Formelsammlung)', '', 'Dezember 2026'];
const AB = 'geprüft 21.12.2026';
const KVAC = ['Wikipedia: 15 kV AC railway electrification', 'https://en.wikipedia.org/wiki/15kVAC', AB];
const E = (titel, wert, einheit, [quelle, url, stand], art = 'quelle', hinweis = '', anzeige = '') => ({ titel, wert, einheit, quelle, url, stand, art, hinweis, ...(anzeige ? { anzeige } : {}) });
const a = (titel, wert, einheit, hinweis = '') => E(titel, wert, einheit, M, 'modellannahme', hinweis);
const s = (titel, wert, einheit, hinweis = '') => E(titel, wert, einheit, M, 'modellschaetzung', hinweis);

export const ZAHLEN = {
  /* ---------- Quellen */
  g: E('Ortsfaktor in Mitteleuropa', 9.81, 'N/kg', TAB),
  uFahr: E('Spannung der Fahrleitung', 15000, 'V', KVAC, 'quelle', 'Deutschland, Österreich, Schweiz und andere.'),
  fBahn: E('Frequenz des Bahnstroms', 16.7, 'Hz', KVAC),
  uBahn: E('Spannung der Bahnstromleitung', 110000, 'V', KVAC, 'quelle', 'Deutschland und Österreich. Transformatoren im Umspannwerk setzen auf 15 000 V herab.'),
  rueckDB: E('Von Zügen zurückgespeiste Energie (Deutsche Bahn, 2025)', 1500, 'GWh', ['Deutsche Bahn: Bremsenergie', 'https://www.deutschebahn.com/de/nachhaltigkeit/massnahmen/bremsenergie', AB], 'quelle', 'Über 1 500 GWh in einem Jahr.', 'über 1 500 GWh'),
  abstand: E('Abstand, ab dem der Strom von der Fahrleitung überspringen kann', 1.5, 'm', ['Deutsche Bahn: Vorsicht Strom', 'https://www.deutschebahn.com/de/nachhaltigkeit/verantwortung_gesellschaft/unfallpraevention/Vorsicht-Strom--8763908', AB], 'quelle', 'Klettere nie auf Bahnwagen oder Masten.'),
  vectron: E('Größenordnung einer E-Lok', '80 bis 90 t, 6 400 kW, Anfahrzugkraft 300 kN', '', ['Wikipedia: Vectron (locomotive)', 'https://en.wikipedia.org/wiki/Vectron_(locomotive)', AB]),
  pzb: E('Echte Zugsicherung (PZB)', 'Schwingkreise an Gleis und Fahrzeug, 500, 1000 und 2000 Hz', '', ['dewiki: PZB 90', 'https://dewiki.de/Lexikon/PZB90', AB], 'quelle', 'Unser Aufbau mit Dauermagnet ist eine Modellannahme.'),
  achs: E('Echte Achszähler', 'Sendespule und Empfangsspulen am Gleis', '', ['Patent AT397069B', 'https://patents.google.com/patent/AT397069B/de', AB], 'quelle', 'Das Rad verändert die induzierte Spannung.'),
  ice: E('Wirbelstrombremse im ICE 3', 'bis 7 mm über der Schiene', '', ['wandernundmehr.at: Bremsen eines ICE', 'https://www.wandernundmehr.at/faq/wie-funktionieren-die-bremsen-eines-ice', AB], 'quelle', 'Sie bremst berührungslos und wird mit sinkendem Tempo schwächer.'),
  phaeno: E('Magnetbremse und Erwärmung der Schiene', 'Bewegungsenergie wird thermische Energie', '', ['phaeno Wolfsburg: Magnetbremse, Vertiefung', 'https://exponate.phaeno.de/media/pages/experimente/0720/4b36a9dbcf-1708694598/0720_Magnetbremse_Vertiefung_de.pdf', AB]),
  dichteCu: E('Dichte von Kupfer', 8960, 'kg/m³', TAB), cCu: E('Spezifische Wärmekapazität von Kupfer', 385, 'J/(kg · K)', TAB),
  dichteAl: E('Dichte von Aluminium', 2700, 'kg/m³', TAB), cAl: E('Spezifische Wärmekapazität von Aluminium', 897, 'J/(kg · K)', TAB),

  /* ---------- Gleisspule */
  phi0: a('Größter magnetischer Fluss in der Spule (Magnet genau darüber)', 0.004, 'Wb', 'Das sind 4,0 mWb.'),
  breiteA: a('Breite der Feldglocke a', 0.30, 'm', 'Im Abstand a von der Spulenmitte ist der Fluss auf 37 % gesunken.'),
  nMin: a('Spule: kleinste Windungszahl', 20, ''), nMax: a('Spule: größte Windungszahl', 200, ''),
  uRelais: a('Relais schaltet ab', 2, 'V'), uSchutz: a('Relais verträgt höchstens', 20, 'V', 'Darüber löst die Schutzschaltung aus.'),
  vLang: a('Langsamster Zug', 10, 'km/h'), vMaxZug: a('Größtes Tempo auf diesem Gleis', 80, 'km/h'),

  /* ---------- Bremsgleis */
  mWagen: a('Masse des Bahnwagens', 4000, 'kg'),
  kBrems: a('Bremskraft je Magnetpaar und je m/s (Kupferplatte)', 300, 'N · s/m', 'Gilt für kleine Tempi: Die Kraft wächst gleichmäßig mit v.'),
  lPlatte: a('Länge der Platte', 8, 'm', 'Jedes Magnetpaar wirkt, solange die Platte in seinem Spalt ist, also auf 8,0 m Weg.'),
  hPlatte: a('Höhe der Platte', 0.4, 'm', 'In der Szene doppelt so hoch gezeichnet.'), dPlatte: a('Dicke der Platte', 0.004, 'm'),
  abstandM: a('Abstand der Magnetpaare', 0.3, 'm'),
  sAl: a('Bremswirkung von Aluminium gegenüber Kupfer', 0.6, ''), sSchlitz: a('Bremswirkung der geschlitzten Kupferplatte gegenüber der vollen', 0.1, ''),
  aRoll: a('Verzögerung durch Rollreibung', 0.02, 'm/s²'), vSanft: a('Prellbock: höchstens', 0.8, 'm/s'), neigung: a('Gleis leicht geneigt', 1, '°'),

  /* ---------- Lok von innen */
  lSchleife: a('Schleife: Länge einer Längsseite', 0.4, 'm'), rSchleife: a('Schleife: Abstand der Längsseite von der Welle', 0.15, 'm'),
  bFeld: a('Magnetfeld zwischen den Polen', 0.5, 'T'), iMotor: a('Größte Stromstärke in der Schleife', 400, 'A'),
  jRotor: a('Trägheitsmoment der Schleife mit Welle und Zahnrad', 2, 'kg · m²', 'Groß gewählt, damit man jede Drehung verfolgen kann.'), dRotor: a('Bremsendes Drehmoment je rad/s (Last)', 3, 'N · m · s'),
  mLok: a('Masse der Lok', 90000, 'kg', 'Passt zur Größenordnung echter E-Loks.'), mZugwagen: a('Masse eines Wagens', 50000, 'kg'), nWagen: a('Wagen im Zug', 7, '', 'In der Szene sind weniger Wagen zu sehen.'),
  gefaelle: a('Gefälle der Bergstrecke', 25, '‰', 'Das sind 1,4°. In der Szene steht das Gleis 5° schräg.'), fWider: a('Fahrwiderstand des Zugs', 26000, 'N', 'Rollen und Luft, hier unabhängig vom Tempo gerechnet.'),
  kGen: a('Bremskraft des Generators je Ampere', 250, 'N/A'), fGenMax: a('Größte Bremskraft des Generators', 150000, 'N'),
  vKlotz: a('Reibbremse greift ab', 80, 'km/h'), wirk: a('Wirkungsgrad zwischen Rad und Fahrleitung', 0.85, '', 'In beide Richtungen gleich angenommen.'),
  hoehe: a('Höhenunterschied der Bergstrecke', 200, 'm'), strecke: a('Länge der Bergstrecke', 8000, 'm'),

  /* ---------- Umspannwerk */
  n1: a('Transformator: Windungen der Primärspule', 2200, ''), pFern: a('Eingespeiste Leistung des Kraftwerks', 5e6, 'W'),
  rFern: a('Widerstand der Fernleitung (Hin- und Rückleitung)', 4, 'Ω'),

  /* ---------- Modellschätzungen */
  bilanz: { ...s('Energiebilanz der Berg- und Talfahrt', 0, '', 'Weggelassen: Anfahren und Halten, Heizung und Licht im Zug, Kurven, Wind.'), anzeige: 'etwa 44 % kommen zurück' },
  dT: { ...s('Erwärmung der Kupferplatte bei einer Bremsung', 0, '', 'Weggelassen: Wärmeabgabe an die Luft. Die Platte erwärmt sich gleichmäßig.'), anzeige: 'etwa 0,4 K' },
  trafoIdeal: { ...s('Transformator ohne Verluste', 0, '', 'Echte Transformatoren verlieren wenige Prozent der Energie.'), anzeige: 'U₂ = U₁ · N₂ : N₁' } };
export const W = k => ZAHLEN[k].wert;
