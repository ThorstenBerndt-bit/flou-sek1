/* Stammdaten: Figuren, Accessoires, Themenbereiche. Eine Quelle für alle Seiten. */
window.TEAMDATA=(function(){
  const CHARS={
    klotz:{id:'klotz',name:'Klotz',role:'Planung und Lernpläne',color:'#27857f'},
    wolke:{id:'wolke',name:'Flou',role:'Begleiterin durch die Physik',color:'#716496'},
    blub:{id:'blub',name:'Blubb',role:'Safe Space und Garten',color:'#b66185'},
    mix:{id:'mix',name:'Mix',role:'Training, Shop und Garderobe',color:'#9b7514'}
  };
  const ORDER=['klotz','wolke','blub','mix'];

  /* Seltenheit: Gewicht = Anteil an den Ziehungen */
  const RARITY={
    common:{id:'common',n:'Gewöhnlich',w:60,c:'#a99f93',soft:'#efeae3',stars:1},
    rare:{id:'rare',n:'Selten',w:28,c:'#4a97f2',soft:'#e1eefc',stars:2},
    epic:{id:'epic',n:'Episch',w:10,c:'#7558cc',soft:'#ebe5fa',stars:3},
    legend:{id:'legend',n:'Legendär',w:2,c:'#f2a81d',soft:'#fdf0cf',stars:4}
  };
  const SLOTS={head:'Kopf',face:'Gesicht',body:'Körper',feet:'Füße'};
  const A=(id,label,slot,rarity,blurb)=>({id,label,slot,rarity,blurb,preview:'team/accessories/previews/'+id+'.svg'});
  const ACC=[
    A('cap','Cap','head','common','Sitzt schief und sitzt gut.'),
    A('sweatband','Schweißband','head','common','Für alle, die gleich loslegen.'),
    A('bandana','Bandana','head','common','Ein Hauch Abenteuer.'),
    A('glasses','Normale Brille','face','common','Klarer Blick auf alles.'),
    A('badge','42-Anstecker','body','common','Die Antwort auf alles.'),
    A('scarf','Rot-weißes Halstuch','body','common','Kariert und gemütlich.'),
    A('socks','Ringelsocken','feet','common','Kleine Füße, große Wirkung.'),
    A('sneakers','Sneaker','feet','common','Schnürsenkel inklusive.'),
    A('bow','Pinke Schleife','head','common','Ein bisschen Glanz fürs Kopfende.'),
    A('hat','Pudelmütze','head','rare','Mit Bommel, wie es sich gehört.'),
    A('headphones','Große Kopfhörer','head','rare','Konzentration, laut gestellt.'),
    A('quiff','Blonde Tolle','head','rare','Frisur mit Schwung.'),
    A('flower','Blume','head','rare','Frisch gepflückt.'),
    A('bowtie','Gepunktete Fliege','body','rare','Festlich bis in die Punkte.'),
    A('shirt','COOL-Shirt','body','rare','Steht drauf, ist drin.'),
    A('boots','Große Stiefel','feet','rare','Gemacht für lange Wege.'),
    A('sunglasses','Runde Sonnenbrille','face','epic','Strahlt von innen, schirmt nach außen.'),
    A('mask','Räubermaske','face','epic','Wer war das? Niemand weiß es.'),
    A('tophat','Zylinder','head','epic','Hoch hinaus.'),
    A('pearls','Dicke Perlenkette','body','epic','Jede Perle ein Aha.'),
    A('hawaii','Offenes Hawaiihemd','body','epic','Urlaub für den Kopf.'),
    A('skates','Rollschuhe','feet','epic','Ab geht die Post.'),
    A('gold','Goldkette','body','legend','Schwer, golden, selten.'),
    A('santa','Weihnachtsmütze','head','legend','Ho, ho, Physik!'),
    /*gen*/
    A('party','Partyhütchen','head','common','Jede gelöste Aufgabe ist ein Anlass.'),
    A('helmet','Bauhelm','head','common','Für alle, die ranklotzen.'),
    A('chef','Kochmütze','head','common','Rezept: Formel, Einheit, fertig.'),
    A('earmuffs','Ohrenschützer','head','common','Prüfungsruhe für die Ohren.'),
    A('propeller','Propellermütze','head','rare','Auftrieb nach Bernoulli, so ungefähr.'),
    A('cowboy','Cowboyhut','head','rare','Schnell gezogen, sauber gerechnet.'),
    A('wreath','Blumenkranz','head','rare','Frühling auf dem Kopf.'),
    A('antennae','Antennen','head','rare','Empfängt jede Welle.'),
    A('viking','Wikingerhelm','head','epic','Erobert jede Klausur.'),
    A('wizard','Zauberhut','head','epic','Formeln, die zaubern.'),
    A('thinker','Denkerfrisur','head','epic','Wild, weiß und relativ ordentlich.'),
    A('mortar','Abi-Hut','head','epic','Hut ab, Abi da.'),
    A('halo','Heiligenschein','head','epic','Hat nie abgeschrieben.'),
    A('raincloud','Gewitterwölkchen','head','epic','Hat immer eine Idee, mit Donner.'),
    A('crown','Krone','head','legend','Königin oder König der Physik.'),
    A('atom','Atommodell','head','legend','Bohr wäre stolz.'),
    A('headlamp','Stirnlampe','head','rare','Bringt Licht in jede Optikaufgabe.'),
    A('goggles','Laborschutzbrille','face','common','Sicherheit geht vor, auch beim Denken.'),
    A('glasses3d','3D-Brille','face','rare','Rot links, Cyan rechts, Tiefe überall.'),
    A('monocle','Monokel','face','rare','Ein Auge für Details.'),
    A('eyepatch','Augenklappe','face','rare','Ahoi, Abiturient*in.'),
    A('snorkel','Taucherbrille','face','rare','Taucht tief in jedes Thema.'),
    A('heartglasses','Herzchenbrille','face','epic','Verliebt in Physik.'),
    A('skigoggles','Skibrille','face','epic','Volle Fahrt durchs Formelgelände.'),
    A('pixelglasses','Pixelbrille','face','legend','Läuft bei dir.'),
    A('mustache','Schnurrbart','face','common','Gezwirbelt und gewichtig.'),
    A('clownnose','Clownsnase','face','common','Lachen hilft beim Lernen.'),
    A('tie','Krawatte','body','common','Seriös bis zur Spitze.'),
    A('lei','Blumenkette','body','common','Aloha, Abitur.'),
    A('suspenders','Hosenträger','body','common','Hält alles zusammen.'),
    A('medal','Goldmedaille','body','rare','Platz eins im Durchhalten.'),
    A('sash','Abi-Schärpe','body','rare','Offiziell geschafft.'),
    A('camera','Kamera','body','rare','Für die Beweisfotos vom Experiment.'),
    A('balloon','Heliumballon','body','rare','Auftrieb inklusive.'),
    A('cape','Heldenumhang','body','epic','Heldin oder Held der Hausaufgaben.'),
    A('labcoat','Laborkittel','body','epic','Ab jetzt wird experimentiert.'),
    A('emc2','E=mc²-Shirt','body','epic','Masse ist auch nur Energie.'),
    A('wings','Flügel','body','legend','Schwebt durchs Abitur.'),
    A('jetpack','Raketenrucksack','body','legend','Abheben mit Rückstoß.'),
    A('rainboots','Gummistiefel','feet','common','Für Pfützen und Regenwetter.'),
    A('flipflops','Flip-Flops','feet','common','Sommer, Sonne, Selbstlernen.'),
    A('slippers','Puschen','feet','common','Gemütlich lernt es sich besser.'),
    A('flippers','Schwimmflossen','feet','rare','Gleitet durch jede Welle.'),
    A('clownshoes','Clownsschuhe','feet','rare','Große Schritte, großer Auftritt.'),
    A('iceskates','Schlittschuhe','feet','rare','Elegant über die Eisfläche der Formeln.'),
    A('springs','Sprungfedern','feet','epic','Hooke lässt grüßen.'),
    A('rocketshoes','Raketenschuhe','feet','legend','Vollgas zur Abgabe.')
    /*/gen*/
  ];
  const ACCBY=Object.fromEntries(ACC.map(a=>[a.id,a]));

  /* Themenbereiche und Kapitel kommen aus dem Build (team/man.js: LPTB, LPMAN). Vorkurs ist Themenbereich 0. */
  const TB=window.LPTB, MAN=window.LPMAN||{};
  const EXIST=new Set(Object.keys(MAN));
  const pageOf=c=>MAN[c]?MAN[c].page:c.toLowerCase()+'.html';
  const MIN={};Object.keys(MAN).forEach(c=>{const l=MAN[c].levels;MIN[MAN[c].page.replace('.html','')]=[l.n1,l.n2,l.n3];});
  const minOf=code=>{const m=MAN[code];return m?[m.levels.n1,m.levels.n2,m.levels.n3]:[34,65,56];};
  const PAGE={};
  return {CHARS,ORDER,RARITY,SLOTS,ACC,ACCBY,TB,PAGE,EXIST,pageOf,MIN,minOf};
})();
