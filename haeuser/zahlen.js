/* Drei Häuser im Winter: alle Preis- und Klimazahlen an einer Stelle.
   Jeder Eintrag: wert, einheit, titel, quelle (Name), url, stand, art ('quelle' | 'modellannahme' | 'modellschaetzung'), optional hinweis.
   Das Modell (modell.js) rechnet nur mit diesen Werten. Texte in der Welt greifen auf berechnete, gerundete Werte zu.
   Das Seitenblatt „Woher die Zahlen kommen“ wird aus ZAHLEN erzeugt. */

export const STAND = 'Dezember 2026';

const BDEW_GAS = ['BDEW-Gaspreisanalyse Oktober 2026', 'https://www.bdew.de/media/documents/BDEW_Gaspreisanalyse_102026_1.pdf', 'Oktober 2026'];
const BDEW_STROM = ['BDEW-Strompreisanalyse August 2026', 'https://www.bdew.de/media/documents/BDEW_Strompreisanalyse_082026.pdf', 'August 2026'];
const TGA = ['TGA+E Fachplaner, Heizenergiekosten-Barometer 2026-08', 'https://www.tga-fachplaner.de/service/heizenergiekosten-waermepumpenstrom-gaspreis-barometer-2026-08', '15.08.2026'];
const AGFW = ['AGFW, Halbjahresbericht Fernwärmepreise', 'https://www.agfw.de/energiewirtschaft-recht-politik/energiewende-politik/aktuelles-aus-dem-bereich/newsdetail/fernwaerme-im-aktuellen-halbjahresbericht-erneut-preisstabil', '01.04.2026'];
const BT = ['Deutscher Bundestag, Beschluss zum Brennstoffemissionshandelsgesetz', 'https://www.bundestag.de/dokumente/textarchiv/2026/kw39-de-brennstoffemissionshandelsgesetz-1211312', '15.10.2026'];
const UBA_MIX = ['Umweltbundesamt, Climate Change 16/2026', 'https://www.umweltbundesamt.de/system/files/medien/11850/publikationen/2026-03/16_2026_CC.pdf', 'März 2026'];
const GEG9 = ['Gebäuderecht, Anlage 9 (Emissionsfaktoren)', 'https://www.buzer.de/Anlage_9_GModG.htm', '2026'];
const FW_MIX = ['BDEW (vorläufig), zitiert nach likka-immobilien.de', 'https://www.likka-immobilien.de/magazin-fernwaerme-co2-neutral', '2025'];
const DUH = ['Deutsche Umwelthilfe, Hintergrundpapier Netzverluste in Wärmenetzen', 'https://www.duh.de/fileadmin/user_upload/download/Pressemitteilungen/Energie/Fernw%C3%A4rme/220923_Hintergrundpapier_Netzverluste-W%C3%A4rmenetze_final.pdf', '2022'];
const ISE = ['Fraunhofer ISE, Presseinformation vom 03.11.2025', 'https://www.ise.fraunhofer.de/content/dam/ise/de/documents/presseinformationen/2025/3025_ISE_PI_Waermepumpen-heizen-auch-im-Altbau-klimafreundlich.pdf', '03.11.2025'];
const UBA_FLUG = ['Umweltbundesamt, Wie klimaschädlich sind Flugreisen?', 'https://www.umweltbundesamt.de/service/uba-fragen/wie-klimaschaedlich-sind-flugreisen-kreuzfahrten', '2026'];
const EIS = ['Notz und Stroeve, Science 2016 (Max-Planck-Gesellschaft)', 'https://www.mpg.de/10815762/meereis-arktis-rueckgang', '2016'];
const UBA_FUSS = ['Umweltbundesamt, Durchschnittlicher CO2-Fußabdruck pro Kopf', 'https://www.umweltbundesamt.de/bild/durchschnittlicher-co2-fussabdruck-pro-kopf-in', '2026'];
const CO2KA = ['Kohlendioxidkostenaufteilungsgesetz (CO2KostAufG), Anlage', 'https://www.gesetze-im-internet.de/co2kostaufg/anlage.html', '2023'];
const WPG = ['Wärmeplanungsgesetz (WPG), § 29', 'https://www.gesetze-im-internet.de/wpg/__29.html', '2024'];
const MODELL = ['Modell dieser Lernumgebung', '', 'Dezember 2026'];

const E = (titel, wert, einheit, [quelle, url, stand], art = 'quelle', hinweis = '') => ({ titel, wert, einheit, quelle, url, stand, art, hinweis });

export const ZAHLEN = {
  /* ---------- Preise (Quellen) */
  gasPreis: E('Gaspreis Haushalt im Mehrfamilienhaus 2026', 11.67, 'ct/kWh', BDEW_GAS),
  gasAnteilBeschaffung: E('Gaspreis: Anteil Beschaffung und Vertrieb', 50.5, '%', BDEW_GAS),
  gasAnteilNetz: E('Gaspreis: Anteil Netzentgelte', 18.8, '%', BDEW_GAS),
  gasAnteilSteuern: E('Gaspreis: Anteil Steuern und Abgaben (mit CO2-Preis)', 30.7, '%', BDEW_GAS),
  stromPreis: E('Strompreis Haushalt 2026', 37.0, 'ct/kWh', BDEW_STROM),
  stromsteuer: E('Stromsteuer', 2.05, 'ct/kWh', BDEW_STROM),
  stromNetz: E('Strompreis: Netzentgelt', 9.24, 'ct/kWh', BDEW_STROM),
  stromMwSt: E('Strompreis: Mehrwertsteuer', 5.91, 'ct/kWh', BDEW_STROM),
  wpStromNeu: E('Wärmepumpenstrom, Neuvertrag, ein Zähler', 27.24, 'ct/kWh', TGA),
  wpStromEigen: E('Wärmepumpenstrom, Neuvertrag, eigener Zähler', 21.86, 'ct/kWh', TGA),
  fwPreis: E('Fernwärme, Mischpreis Mehrfamilienhaus (brutto)', 15.6, 'ct/kWh', AGFW),
  co2Min: E('Nationaler CO2-Preis 2026 und 2027, untere Grenze des Korridors', 55, '€/t', BT),
  co2Max: E('Nationaler CO2-Preis 2026 und 2027, obere Grenze des Korridors', 65, '€/t', BT),
  ets2Start: E('Start des EU-Emissionshandels für Gebäude und Verkehr (ETS 2)', 2028, '', BT),
  mwst: E('Mehrwertsteuer auf Gas, Strom und Fernwärme', 19, '%', ['Umsatzsteuergesetz, § 12', 'https://www.gesetze-im-internet.de/ustg_1980/__12.html', '2026']),

  /* ---------- Klima (Quellen) */
  stromMixDirekt: E('Strommix 2025 (geschätzt), nur Verbrennung', 344, 'g CO2/kWh', UBA_MIX),
  stromMix: E('Strommix 2025 (geschätzt), mit Vorketten', 406, 'g CO2-Äq./kWh', UBA_MIX),
  efGas: E('Emissionsfaktor Erdgas mit Vorketten', 240, 'g CO2-Äq./kWh', GEG9, 'quelle', 'Gilt je kWh Heizwert. Abgerechnet wird nach Brennwert; der Unterschied von rund 10 % ist im Modell vernachlässigt, die CO2-Werte für Gas liegen deshalb an der oberen Grenze.'),
  efFwGas: E('Emissionsfaktor Fernwärme aus Kraft-Wärme-Kopplung mit Erdgas', 180, 'g CO2-Äq./kWh', GEG9),
  efFwKohle: E('Emissionsfaktor Fernwärme aus Kraft-Wärme-Kopplung mit Kohle', 300, 'g CO2-Äq./kWh', GEG9),
  efFwEE: E('Emissionsfaktor Fernwärme aus erneuerbaren Quellen', 40, 'g CO2-Äq./kWh', GEG9),
  gasDirekt: E('Erdgas, CO2 nur aus der Verbrennung (je kWh Heizwert)', 201, 'g CO2/kWh', ['Standardwert (DEHSt, Umweltbundesamt)', 'https://www.dehst.de', '2026'], 'modellannahme', 'Standardwert. Für den CO2-Preis zählt nur dieses direkte CO2. Gilt je kWh Heizwert; abgerechnet wird nach Brennwert, der Unterschied von rund 10 % ist im Modell vernachlässigt (CO2-Preis für Gas eher an der oberen Grenze).'),
  fwMixGas: E('Fernwärme-Erzeugung 2025: Anteil Erdgas', 49.6, '%', FW_MIX),
  fwMixKohle: E('Fernwärme-Erzeugung 2025: Anteil Kohle', 12.0, '%', FW_MIX),
  fwMixEE: E('Fernwärme-Erzeugung 2025: Anteil Erneuerbare und Abwärme', 33.7, '%', FW_MIX),
  netzverlust: E('Netzverluste in Wärmenetzen, Median aus 75 Netzen', 12.4, '%', DUH),
  jazBestand: E('Luft-Wärmepumpen in älteren Häusern: mittlere Jahresarbeitszahl', 3.4, '', ISE),
  jazMin: E('Luft-Wärmepumpen: kleinste gemessene Jahresarbeitszahl', 2.6, '', ISE),
  jazMax: E('Luft-Wärmepumpen: größte gemessene Jahresarbeitszahl', 4.9, '', ISE),
  jazAnlagen: E('Zahl der gemessenen Wärmepumpen', 61, 'Anlagen', ISE),
  flug: E('Flug Deutschland–Kanaren und zurück, je Person', 1.2, 't CO2-Äq.', UBA_FLUG),
  eis: E('Verlust an arktischem Sommermeereis je Tonne CO2', 3, 'm²/t', EIS),
  fussabdruck: E('CO2-Fußabdruck pro Kopf in Deutschland', 9.8, 't CO2-Äq.', UBA_FUSS),
  fussWohnen: E('davon Wohnen', 1.9, 't CO2-Äq.', UBA_FUSS),
  co2Dichte: E('Dichte von CO2 bei 0 °C und Normaldruck', 1.977, 'kg/m³', ['Tabellenwert (Stoffdaten)', 'https://de.wikipedia.org/wiki/Kohlenstoffdioxid', '2026']),
  wpgZiel2030: E('Wärmenetze: Anteil erneuerbare Wärme und Abwärme bis 2030', 30, '%', WPG),
  wpgZiel2040: E('Wärmenetze: Anteil erneuerbare Wärme und Abwärme bis 2040', 80, '%', WPG),
  wpgZiel2045: E('Wärmenetze: klimaneutral bis', 2045, '', ['Wärmeplanungsgesetz (WPG), § 31', 'https://www.gesetze-im-internet.de/wpg/__31.html', '2024']),
  /* CO2-Kosten zwischen Mieter und Vermieter: Stufen nach kg CO2 je m² Wohnfläche und Jahr. Vermieteranteil in %. */
  co2Stufen: E('Aufteilung des CO2-Preises: Vermieteranteil nach Stufen (kg CO2 je m² und Jahr)', [[12, 0], [17, 10], [22, 20], [27, 30], [32, 40], [37, 50], [42, 60], [47, 70], [52, 80], [Infinity, 95]], '', CO2KA, 'quelle', 'Unter 12 kg tragen Mieter alles, ab 52 kg trägt die Vermieterseite 95 %.'),

  /* ---------- Modellannahmen */
  waermebedarf: E('Wärmebedarf je Wohnung und Jahr bei 20 °C (Heizung und Warmwasser)', 6000, 'kWh', MODELL, 'modellannahme'),
  warmwasser: E('davon Warmwasser (hängt nicht von der Raumtemperatur ab)', 1000, 'kWh', MODELL, 'modellannahme'),
  flaeche: E('Wohnfläche je Wohnung', 80, 'm²', MODELL, 'modellannahme'),
  wohnzimmer: E('Wohnzimmer in der Modellwohnung', 20, 'm²', MODELL, 'modellannahme', 'Nur für den Flächenvergleich mit dem Meereis.'),
  personen: E('Personen je Familie', 4, '', MODELL, 'modellannahme'),
  tMittel: E('Mittlere Außentemperatur während der Heizperiode', 3.5, '°C', MODELL, 'modellannahme', 'Daraus folgt die Faustregel: 1 °C mehr Raumtemperatur kostet rund 6 % mehr Heizenergie.'),
  nutzungsgrad: E('Nutzungsgrad der Gastherme', 0.9, '', MODELL, 'modellannahme'),
  jaz: E('Jahresarbeitszahl der Wärmepumpe im Modellhaus', 3.0, '', MODELL, 'modellannahme'),
  wpStrom: E('Wärmepumpenstrom im Modell', 27.2, 'ct/kWh', MODELL, 'modellannahme', 'gerundet aus dem Neuvertrag mit einem Zähler'),
  co2Preis: E('Mittlerer CO2-Preis im Modell', 60, '€/t', MODELL, 'modellannahme', 'Mitte des Korridors 55–65 €/t'),
  gasBrennwert: E('Energie in einem Kubikmeter Erdgas (für den Gaszähler)', 10, 'kWh/m³', MODELL, 'modellannahme'),
  kwkBrennstoff: E('Kraft-Wärme-Kopplung: Brennstoff', 10, 'Teile', MODELL, 'modellannahme'),
  kwkStrom: E('Kraft-Wärme-Kopplung: daraus Strom', 3.5, 'Teile', MODELL, 'modellannahme'),
  kwkWaerme: E('Kraft-Wärme-Kopplung: daraus Wärme fürs Netz', 5, 'Teile', MODELL, 'modellannahme'),
  kwkVerlust: E('Kraft-Wärme-Kopplung: Verluste', 1.5, 'Teile', MODELL, 'modellannahme'),
  kwkStromOhne: E('Kraftwerk ohne Fernwärme: Strom', 4.0, 'Teile', MODELL, 'modellannahme', 'Der Dampf darf bis auf etwa 30 °C abkühlen, die Turbine gewinnt etwas mehr Strom.'),
  kwkAbwaermeOhne: E('Kraftwerk ohne Fernwärme: Abwärme (etwa 30 °C) in den Kühlturm', 4.5, 'Teile', MODELL, 'modellannahme'),
  /* Preisbestandteile, die keine Quelle aufschlüsselt */
  fwNetz: E('Fernwärme: Anteil Netz und Betrieb am Preis (netto)', 4.4, 'ct/kWh', MODELL, 'modellannahme'),
  fwCo2: E('Fernwärme: CO2-Kosten im Preis (netto, EU-Handel der Kraftwerke)', 0.8, 'ct/kWh', MODELL, 'modellannahme'),
  wpNetz: E('Wärmepumpenstrom: Netzentgelt (ermäßigt, steuerbar)', 6.5, 'ct/kWh', MODELL, 'modellannahme'),
  wpUmlagen: E('Wärmepumpenstrom: Umlagen und Konzessionsabgabe', 1.2, 'ct/kWh', MODELL, 'modellannahme'),
  /* Raum und Heizung (Teil 1) */
  ua: E('Wärmedurchgang der Wohnung nach draußen (Wände, Fenster, Lüften)', 65, 'W/K', MODELL, 'modellannahme'),
  pMax: E('Größte Heizleistung in der Wohnung', 4000, 'W', MODELL, 'modellannahme'),
  tau: E('Zeitkonstante der Raumluft mit Möbeln (vereinfacht)', 3, 'h', MODELL, 'modellannahme'),
  vlMild: E('Vorlauftemperatur der Wärmepumpe bei +10 °C außen', 35, '°C', MODELL, 'modellannahme'),
  vlKalt: E('Vorlauftemperatur der Wärmepumpe bei −10 °C außen', 50, '°C', MODELL, 'modellannahme'),
  vlStufe: E('Vorlauftemperatur: Zuschlag je Thermostatstufe über 3', 2, 'K', MODELL, 'modellannahme'),
  copZiel: E('Leistungszahl der Wärmepumpe bei −2 °C und Stufe 3 (Eichpunkt)', 3.0, '', MODELL, 'modellannahme'),
  /* Zukunft (Teil 3) */
  stromMix2035: E('Strommix 2035, wenn die gesetzlichen Ziele erreicht werden', 150, 'g CO2-Äq./kWh', MODELL, 'modellannahme', 'Ziele sind keine Garantie.'),
  stromMix2045: E('Strommix 2045, wenn die gesetzlichen Ziele erreicht werden', 30, 'g CO2-Äq./kWh', MODELL, 'modellannahme', 'Ziele sind keine Garantie.'),
  fw2035: E('Fernwärme 2035, entlang der Ziele des Wärmeplanungsgesetzes', 110, 'g CO2-Äq./kWh', MODELL, 'modellannahme', 'Ziele sind keine Garantie.'),
  fw2045: E('Fernwärme 2045, klimaneutral (Rest aus Vorketten)', 20, 'g CO2-Äq./kWh', MODELL, 'modellannahme', 'Ziele sind keine Garantie.'),

  /* ---------- Modellschätzungen (Wirkungen der Schlagzeilen) */
  co2Neu: E('Schlagzeile 1: CO2-Preis im EU-Handel', 120, '€/t', MODELL, 'modellschaetzung'),
  gasBoerse: E('Schlagzeile 2: Beschaffungsanteil des Gaspreises steigt um', 50, '%', MODELL, 'modellschaetzung'),
  fwFolgtGas: E('Fernwärme folgt Gaspreisänderungen zu etwa', 50, '%', MODELL, 'modellschaetzung', 'Netz hängt zu etwa der Hälfte am Erdgas; wirkt verzögert.'),
  stromGasEffekt: E('Schlagzeile 2: Wärmepumpenstrom wird teurer um', 2, 'ct/kWh', MODELL, 'modellschaetzung', 'Gaskraftwerke bestimmen den Strompreis oft mit.'),
  stromsteuerNeu: E('Schlagzeile 3: Stromsteuer nach der Senkung', 0.1, 'ct/kWh', MODELL, 'modellschaetzung'),
  gasNetzPlus: E('Schlagzeile 4: Gasnetzentgelt steigt um (brutto)', 1, 'ct/kWh', MODELL, 'modellschaetzung'),
  fwUmbauPlus: E('Schlagzeile 5: Fernwärme kurzfristig teurer um (brutto)', 0.5, 'ct/kWh', MODELL, 'modellschaetzung'),
  fwUmbauCo2: E('Schlagzeile 5: Emissionen der Fernwärme sinken um', 40, '%', MODELL, 'modellschaetzung'),
  stromNetzPlus: E('Schlagzeile 7: Stromnetzentgelt steigt um (netto)', 3, 'ct/kWh', MODELL, 'modellschaetzung', 'Ausbau der Stromnetze für Wärmepumpen, Elektroautos und Windstrom; wird über die Netzentgelte bezahlt.'),
};
/* Belegt, im Modell aber nicht verwendet: im Zahlenblatt unter „Zum Vergleich“ */
for (const k of ['stromPreis', 'stromNetz', 'stromMwSt', 'wpStromNeu', 'wpStromEigen', 'stromMixDirekt', 'fwMixGas', 'fwMixKohle', 'fwMixEE', 'wpgZiel2030', 'wpgZiel2040', 'wpgZiel2045']) ZAHLEN[k].vergleich = true;

/* Kurzer Zugriff auf den Wert */
export const W = k => { const e = ZAHLEN[k]; if (!e) throw new Error('Zahl fehlt: ' + k); return e.wert; };
export const ARTEN = { quelle: 'Quelle', modellannahme: 'Modellannahme', modellschaetzung: 'Modellschätzung' };
