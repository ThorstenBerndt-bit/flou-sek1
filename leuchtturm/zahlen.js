/* Leuchtturm in der Gewitternacht: alle Zahlen an einer Stelle.
   Jeder Eintrag: titel, wert, einheit, quelle (Name), url, stand, art ('quelle' | 'modellannahme' | 'modellschaetzung'), optional hinweis.
   Das Modell (modell.js) rechnet nur mit diesen Werten. Texte in der Welt setzen berechnete, gerundete Werte ein.
   Das Seitenblatt „Woher die Zahlen kommen“ wird aus ZAHLEN erzeugt. */

export const STAND = 'Dezember 2026';

const LERNHELFER_BLITZ = ['Lernhelfer (Duden Schülerlexikon): Blitze und Blitzschutzanlagen', 'https://www.lernhelfer.de/schuelerlexikon/physik-abitur/artikel/blitze-und-blitzschutzanlagen', 'abgerufen 14.12.2026'];
const VDE = ['VDE: Wie wirken Blitze?', 'https://www.vde.com/wie-wirken-blitze', 'abgerufen 14.12.2026'];
const WETTERONLINE = ['WetterOnline Wetterlexikon: Blitze', 'https://www.wetteronline.de/wetterlexikon/blitze', 'abgerufen 14.12.2026'];
const LERNHELFER_METALL = ['Lernhelfer (Duden Schülerlexikon): Leitung in Metallen', 'https://www.lernhelfer.de/schuelerlexikon/physik-abitur/artikel/leitung-metallen', 'abgerufen 14.12.2026'];
const WIKI_RHO = ['Tabellenwert, z. B. Wikipedia: Spezifischer Widerstand', 'https://de.wikipedia.org/wiki/Spezifischer_Widerstand', 'abgerufen 14.12.2026'];
const DIN = ['DIN EN 60038 (Normspannungen)', 'https://www.vde-verlag.de/normen/0100004/din-en-60038-vde-0175-1-2012-04.html', 'Dezember 2026'];
const MODELL = ['Modell dieser Lernumgebung', '', 'Dezember 2026'];
const NASA = ['NASA Global Hydrology Resource Center: Lightning (Satellitenmessungen LIS/OTD)', 'https://ghrc.nsstc.nasa.gov/lightning/overview.html', 'abgerufen 14.12.2026'];
const TAB = ['CODATA, Elementarladung (NIST)', 'https://physics.nist.gov/cgi-bin/cuu/Value?e', 'Dezember 2026'];

const E = (titel, wert, einheit, [quelle, url, stand], art = 'quelle', hinweis = '') => ({ titel, wert, einheit, quelle, url, stand, art, hinweis });

export const ZAHLEN = {
  /* ---------- Gewitter (Quellen) */
  blitzI: E('Blitz: mittlere elektrische Stromstärke', 40000, 'A', LERNHELFER_BLITZ),
  blitzRate: { ...E('Blitze auf der ganzen Erde je Sekunde', '40 bis 50', '', NASA, 'quelle', 'Mittelwert aus Satellitenmessungen: etwa 44 Blitze je Sekunde.'), anzeige: '40- bis 50-mal' },
  blitzImax: { ...E('Blitz: Spitzenwerte der elektrischen Stromstärke', 200000, 'A', VDE, 'quelle', 'Spitzen von 200 000 A und mehr.'), anzeige: '200 000 A und mehr' },
  blitzDauer: { ...E('Blitz: Dauer einer Teilentladung', '0,2 bis 2', 'ms', VDE), anzeige: '0,2 bis 2 ms' },
  sicherung: E('Sicherung eines Stromkreises in der Wohnung', 16, 'A', VDE),
  gewitterU: { ...E('Spannung im Gewitter', 'mehrere Millionen', 'V', WETTERONLINE, 'quelle', 'Die Wolke ist unten meist negativ, oben positiv geladen.'), anzeige: 'mehrere Millionen Volt' },
  donner: E('Donner: Verzögerung je Kilometer Abstand (Faustregel)', 3, 's', WETTERONLINE, 'quelle', 'Der Schall braucht für 1 km etwa 3 s.'),
  blitzAbstand: { ...E('Blitze über dem Meer in dieser Nacht: Abstand', '2 bis 6', 'km', MODELL, 'modellannahme'), anzeige: '2 bis 6 km' },

  /* ---------- Leitung in Metallen */
  drift: { ...E('Driftgeschwindigkeit der Elektronen im Draht', 'Größenordnung Millimeter je Sekunde', '', LERNHELFER_METALL), anzeige: 'Größenordnung mm/s und kleiner' },
  nKupfer: { ...E('Freie Elektronen in Kupfer je Kubikmeter', 8.5e28, '', MODELL, 'modellschaetzung', 'Etwa ein freies Elektron je Kupferatom. Damit rechnet das Modell v = I : (n · e · A).'), anzeige: '8,5 · 10²⁸ je m³' },
  e: { ...E('Ladung eines Elektrons (Betrag)', 1.602e-19, 'C', TAB), anzeige: '1,602 · 10⁻¹⁹ C' },
  rhoCu: E('Spezifischer Widerstand von Kupfer', 0.0178, 'Ω · mm²/m', WIKI_RHO),
  netz: E('Netzspannung im Haus', 230, 'V', DIN),

  /* ---------- Leuchtfeuer (Modellannahmen) */
  akkuU: E('Akku im Turmfuß: Spannung', 24, 'V', MODELL, 'modellannahme'),
  akkuAh: E('Akku im Turmfuß: Ladung', 200, 'Ah', MODELL, 'modellannahme', '24 V · 200 Ah = 4,8 kWh.'),
  akkuNutzbar: E('Akku: nutzbarer Anteil (Schutz vor Tiefentladung)', 80, '%', MODELL, 'modellannahme', 'Ganz leer darf ein Akku nicht werden.'),
  lampeU: E('Leuchtfeuerlampe: Nennspannung', 24, 'V', MODELL, 'modellannahme'),
  lampeP: E('Leuchtfeuerlampe: Nennleistung', 100, 'W', MODELL, 'modellannahme'),
  lampeR0: E('Lampe: Widerstandswert kalt', 0.6, 'Ω', MODELL, 'modellannahme', 'R(U) = 0,6 Ω + 5,16 Ω · √(U : 24 V). Heiß bei 24 V: 5,76 Ω, das sind 100 W. Gilt im Turm und an der Werkbank.'),
  lampeRk: E('Lampe: Zuwachs des Widerstandswerts bis 24 V', 5.16, 'Ω', MODELL, 'modellannahme'),
  kabelL: E('Kabel im Turm: Länge je Leitung (Hin- und Rückleitung)', 45, 'm', MODELL, 'modellannahme'),
  querschnitte: { ...E('Kabel im Turm: Querschnitte zur Auswahl', '0,75 / 1,5 / 4', 'mm²', MODELL, 'modellannahme'), anzeige: '0,75 mm², 1,5 mm², 4 mm²' },
  vorgabe: E('Logbuch-Vorgabe: Spannung an der Lampe mindestens', 22, 'V', MODELL, 'modellannahme'),
  lichtAnteil: E('Lampe: Anteil der Energie, der als Licht abgegeben wird', 10, '%', MODELL, 'modellannahme', 'Die Lampe ist eine Halogenlampe, also eine Glühlampe. Der Rest wird zu thermischer Energie. Echte Halogenlampen geben eher 5 % als Licht ab, 10 % ist großzügig gerundet.'),
  draht: E('Drahtwendel aus Konstantan: Widerstandswert', 12, 'Ω', MODELL, 'modellannahme', 'Konstantan ändert seinen Widerstandswert beim Erwärmen kaum.'),

  /* ---------- Wärterhaus (Modellannahmen, Typenschild) */
  gLampe: E('Deckenlampe (LED)', 10, 'W', MODELL, 'modellannahme'),
  gKuehl: E('Kühlschrank', 100, 'W', MODELL, 'modellannahme', 'Im Modell läuft er die ganze Zeit mit 100 W. Echte Kühlschränke schalten sich immer wieder ab. Im Mittel brauchen sie weniger, etwa 15 bis 40 W.'),
  gFunk: E('Funkgerät', 50, 'W', MODELL, 'modellannahme'),
  gHeiz: E('Heizlüfter', 2000, 'W', MODELL, 'modellannahme'),
  gKocher: E('Wasserkocher', 2000, 'W', MODELL, 'modellannahme', 'Im Notstrom-Plan: dreimal 5 Minuten in der Nacht.'),
  ausloese: E('Sicherung löst aus nach', 1, 's', MODELL, 'modellannahme', 'Ein echter Sicherungsautomat braucht bei wenig Überlast Minuten, bei sehr großer Überlast nur Millisekunden.'),
  nacht: E('Notstrom: bis zum Morgen', 12, 'h', MODELL, 'modellannahme', 'Von 20 Uhr bis 8 Uhr.'),
  kocherH: E('Notstrom: Wasserkocher läuft insgesamt', 0.25, 'h', MODELL, 'modellannahme'),
};

/* Kurzer Zugriff auf den Wert */
export const W = k => { const e = ZAHLEN[k]; if (!e) throw new Error('Zahl fehlt: ' + k); return e.wert; };
export const ARTEN = { quelle: 'Quelle', modellannahme: 'Modellannahme', modellschaetzung: 'Modellschätzung' };
