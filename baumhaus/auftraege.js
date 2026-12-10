/* Das Baumhaus: zehn Aufträge (Konzept 6.6) mit Prüfung der Funktion, nicht einer Musterlösung.
   Prüfungen laufen auf Kopien des Netzes (modell.loese mit Abweichungen) und probieren Schalter und Taster durch. Der sichtbare Zustand bleibt.
   Jeder Auftrag nennt seine KC-Zeile im Kompetenz-Schild. Flou würdigt beim Lösen das Vorgehen und gibt bei typischen Fehlversuchen einmal einen Hinweis (nach 20 s). */
import * as M from './modell.js';
import { FUNDBILD } from './brett.js';

export const AUFTRAEGE = [
  { id: 'raeume', ort: 'pinnwand', bereich: 'licht', titel: 'Licht in drei Räumen', text: 'Bau zuerst das Licht im Ausguck nach dem Plan an der Pinnwand. Dann bekommt jeder Raum seine eigene Lampe mit eigenem Schalter.',
    kb: 'Erkenntnisgewinnung · nach Schaltplan aufbauen (sk-E2) · Kommunikation · Schaltpläne benutzen (sk-K2)',
    teile: ['Ausguck nach dem Plan: Quelle, Schalter, Lampe', 'Jede Lampe hell, jede mit eigenem Schalter (alle Stellungen geprüft)', 'Den passenden Schaltplan gewählt'],
    lob: 'Drei Räume, drei eigene Wege. Du hast zuerst den Plan gebaut und dann erweitert. So gehen Fachleute auch vor.' },
  { id: 'kette', ort: 'kette', bereich: 'kette', titel: 'Die Lichterkette retten', text: 'Die Lichterkette glimmt nur. Und sitzt ein Lämpchen locker, ist alles aus. Bau sie so um, dass alle hell leuchten und der Rest anbleibt, wenn eins fehlt.',
    kb: 'Fachwissen · Reihen- und Parallelschaltung unterscheiden und anwenden (sk-F4, sk-F5)',
    teile: ['Alle fünf Lämpchen hell', 'Jedes einzeln herausgedreht: Die anderen vier bleiben an'],
    lob: 'Jedes Lämpchen hat jetzt seinen eigenen Weg. Du hast aus einer Reihenschaltung eine Parallelschaltung gemacht.' },
  { id: 'schloss', ort: 'tuer', bereich: 'tuer', titel: 'Das geheime Türschloss', text: 'Eine Feder hält den Riegel zu. Bau einen Elektromagneten ein, der ihn zurückzieht. Versteck den Taster. Nur wer ihn kennt, kommt hinein.',
    kb: 'Erkenntnisgewinnung · Einsatz von Elektromagneten erläutern (sk-E6) · Fachwissen · Wirkungsweise (sk-F9)',
    teile: ['Riegel offen genau dann, wenn der Geheimtaster gedrückt ist', 'Erklärt, wie das Schloss arbeitet'],
    lob: 'Das Schloss gehorcht nur dem Geheimtaster. Du hast Spule und Kern ausprobiert, bis der Magnet stark genug war.' },
  { id: 'klingel', ort: 'klingel', bereich: 'tuer', titel: 'Klingel für zwei', text: 'Unten am Stamm und oben an der Tür sitzt je ein Taster. Von beiden aus soll es klingeln.',
    kb: 'Kommunikation · Aufbau und Wirkungsweise technischer Geräte beschreiben (sk-K4)',
    teile: ['Es klingelt, wenn unten oder oben gedrückt wird', 'Beschrieben, wie die Taster geschaltet sind'],
    lob: 'Unten oder oben, beide klingeln. Jeder Taster hat seinen eigenen Weg zur Klingel.' },
  { id: 'seilbahn', ort: 'motor', bereich: 'bahn', titel: 'Seilbahn mit Sicherheit', text: 'Der Korb soll nur fahren, wenn der Hauptschalter an ist und jemand am Korb den Taster drückt. Und er soll nicht kriechen: Schau auf die Volt-Zahl am Motor.',
    kb: 'Erkenntnisgewinnung · Spannungsangaben auf Geräten nutzen (sk-E5) · Fachwissen · Reihenschaltung anwenden (sk-F5)',
    teile: ['Fährt nur mit Hauptschalter und Taster zugleich', 'Am Motor liegen fast 6 V an'],
    lob: 'Zwei Schalter hintereinander, und die Volt-Zahl passt. Du hast das Schild gelesen und die Zellen ergänzt.' },
  { id: 'tester', ort: 'garten', bereich: null, titel: 'Was leitet?', text: 'Im Garten und im Baumhaus liegen zehn Fundstücke. Sammle sie ein. Vermute, prüfe mit dem Prüfkabel und sortiere sie in die Kisten „Leiter“ und „Isolatoren“.',
    kb: 'Erkenntnisgewinnung · Leitfähigkeit untersuchen (sk-E4) · Kommunikation · dokumentieren und austauschen (sk-K3, sk-K5)',
    teile: ['Zehn Fundstücke gesammelt', 'Alle vermutet, geprüft und eingetragen', 'Richtig in die Kisten sortiert'],
    lob: 'Zehn Fundstücke, zehn Vermutungen, zehn Prüfungen. Dein Protokoll ist vollständig.' },
  { id: 'bruecke', ort: 'fernrohr', bereich: 'licht', titel: 'Die Notbrücke', text: 'Das Kabel zum Ausguck ist zu kurz, und neue Kabel sind alle. Leg den Weg zur Laterne über die Lücke auf dem Brett und schließ sie mit einem Fundstück.',
    kb: 'Fachwissen · Leiter und Isolatoren unterscheiden (sk-F6)',
    teile: ['Die Laterne leuchtet über die Lücke', 'Ohne das Fundstück bliebe sie dunkel'],
    lob: 'Ein Fundstück als Brücke. Du wusstest aus dem Protokoll, was leitet.' },
  { id: 'sicher', ort: 'batterie', bereich: 'quelle', titel: 'Die Sicherung', text: 'Bau die Sicherung so ein, dass sie alles schützt. Dann trau dich: Leg absichtlich ein Kabel von Schiene zu Schiene. Das machst du nur hier, in der Simulation.',
    kb: 'Bewertung · Sicherheitsmaßnahmen bewerten (sk-B2) · Fachwissen · Gefährdung und Regeln (sk-F8)',
    teile: ['Jeder Weg vom Pluspol führt durch die Sicherung', 'Ein Kurzschluss wurde von der Sicherung abgeschaltet', 'Die Büroklammer bewertet'],
    lob: 'Die Sicherung war schneller als jede Hitze. Und du kannst begründen, warum eine Büroklammer keine Sicherung ist.' },
  { id: 'maus', ort: 'schaltbrett', bereich: null, titel: 'Die Maus war da', text: 'Über Nacht hat eine Maus ein Kabel angeknabbert. Es sieht fast heil aus. Etwas geht nicht mehr. Finde das Kabel.',
    kb: 'Erkenntnisgewinnung · Experimente durchführen, Fehler suchen (sk-E3) · Fachwissen · auf Beispiele anwenden (sk-F2)',
    teile: ['Die Maus hat zugebissen', 'Das kaputte Kabel ist ersetzt, das Gerät läuft wieder'],
    lob: 'Gefunden. Du bist den Weg Stück für Stück abgegangen, statt alles neu zu bauen.' },
  { id: 'nacht', ort: 'solar', bereich: null, kuer: true, titel: 'Eine Nacht mit Licht', text: 'Lass die Lichter von 20 Uhr bis 6 Uhr brennen. Die Batterie muss durchhalten. Was lässt du an, was schaltest du ab?',
    kb: 'Fachwissen · Parallelschaltung anwenden (sk-F5) · Kür',
    teile: ['Um 20 Uhr: eine Raumlampe und die Lichterkette an, die Zeit läuft', 'Bis 6 Uhr ohne Unterbrechung, Batterie nie leer'],
    lob: 'Licht die ganze Nacht. Du hast abgewogen, was wirklich brennen muss.' }];
export const A = Object.fromEntries(AUFTRAEGE.map(a => [a.id, a]));

const FRAGEN = {
  raeume: { q: 'Welcher Schaltplan passt zu deiner Schaltung?', plaene: true, o: ['Plan A', 'Plan B', 'Plan C'], r: 1,
    fb: ['In Plan A liegen alle drei Lampen in einem einzigen Weg. Dann schaltet jeder Schalter alle, und alle glimmen nur.', 'Ja. Drei Wege nebeneinander, jeder mit eigener Lampe und eigenem Schalter: eine Parallelschaltung.', 'In Plan C sitzt der einzige Schalter im gemeinsamen Stück. Er schaltet alle drei zusammen.'] },
  schloss: { q: 'Wie arbeitet dein Schloss?', o: ['Der Taster schließt den Stromkreis. Die Spule wird zum Magneten und zieht den Riegel aus Eisen zurück.', 'Der Taster schiebt den Riegel mit einem Draht weg.', 'Der Riegel ist ein Dauermagnet und fällt von selbst.'], r: 0,
    fb: ['Genau. Lässt man los, ist der Stromkreis offen, der Magnet ist weg, und die Feder schiebt den Riegel zu.', 'Der Taster bewegt nichts direkt. Er schließt nur den Stromkreis. Was passiert dann in der Spule?', 'Dann würde er immer ziehen, auch ohne Strom. Probier: Lass den Taster los.'] },
  klingel: { q: 'Wie hast du die Taster geschaltet?', o: ['Nebeneinander, also parallel. Jeder Taster schließt einen eigenen Weg.', 'Hintereinander, also in Reihe.', 'Jeder Taster hat seine eigene Batterie.'], r: 0,
    fb: ['Richtig. Jeder Taster für sich schließt einen Weg zur Klingel.', 'In Reihe müsstest du beide zugleich drücken. Probier es aus.', 'Es gibt nur eine Quelle im Baumhaus. Beide Wege führen zu ihr.'] },
  sicher: { q: 'Dein Freund will statt der Sicherung eine Büroklammer einsetzen, damit sie nicht mehr herausspringt. Klug oder gefährlich?', o: ['Gefährlich. Die Büroklammer schmilzt nicht. Bei einem Kurzschluss schaltet dann nichts mehr ab.', 'Klug. Dann gibt es keine Unterbrechung mehr.'], r: 0,
    fb: ['Richtig. Die Sicherung soll schmelzen, bevor ein Kabel heiß wird. Springt sie immer wieder, sucht man den Fehler.', 'Die Unterbrechung ist gerade der Schutz. Ohne sie glühen die Kabel wie eben auf dem Brett.'] } };

export function auftraege(app, el) {
  const SP = app.SP; SP.auftr = SP.auftr || {}; SP.tester = SP.tester || {}; SP.funde = SP.funde || {}; SP.frage = SP.frage || {};
  const zust = id => (SP.auftr[id] = SP.auftr[id] || { teile: {} });
  const fertig = id => !!SP.auftr[id]?.ok;
  let offen = null;

  /* ---------- Prüfungen (Kopie, volle Batterie, Schalter durchprobiert) */
  const loese = o => M.loese(app.S, Object.assign({ voll: true }, o));
  const an = r => r.h >= 0.9 && r.u < 1.3;
  function pr_raeume() { const S = app.S, sw = M.schalterIds(S).slice(0, 5), B = M.belegungen(sw); const muster = { lw: '', lz: '', la: '' }, hellAlle = [];
    B.forEach(z => { const R = loese({ zu: z }); M.LAMPEN.forEach(l => muster[l] += an(R.lampe[l]) ? '1' : '0'); hellAlle.push(M.LAMPEN.map(l => R.lampe[l].h)); });
    const sm = Object.fromEntries(sw.map(s => [s, B.map(z => z[s] ? '1' : '0').join('')]));
    const passt = l => sw.find(s => sm[s] === muster[l] && muster[l].includes('1'));
    const a = !!passt('la'); const zu = M.LAMPEN.map(passt); const b = zu.every(Boolean) && new Set(zu).size === 3;
    /* Fehlerbilder für Flou */
    let fb = null; if (!b) { if (hellAlle.some(h => h.every(x => x > M.DUNKEL && x < 0.3))) fb = 'raeume-reihe';
      else if (sw.some(s => M.LAMPEN.filter(l => muster[l] === sm[s]).length >= 2)) fb = 'raeume-gemein'; }
    return { teile: [a, b, !!SP.frage.raeume], fb }; }
  function pr_kette() { const R = loese({}); const alle = M.KETTE.every(k => R.lampe[k].h >= 0.9 && R.lampe[k].u < 1.3);
    const einzeln = alle && M.KETTE.every(k => { const Q = loese({ raus: new Set([k]) }); return M.KETTE.every(j => j === k || Q.lampe[j].h >= 0.5); });
    let fb = null; if (!alle && M.KETTE.every(k => R.lampe[k].h > M.DUNKEL && R.lampe[k].h < 0.3)) fb = 'kette-reihe';
    return { teile: [alle, einzeln], fb }; }
  function pr_schloss() { if (!app.S.spule) return { teile: [false, !!SP.frage.schloss], fb: null };
    const B = M.belegungen(['tg', 'tu', 'to']); let ok = true, je = false, zuckt = false;
    B.forEach(z => { const R = loese({ zu: z }); if (R.riegel.offen !== z.tg) ok = false; if (z.tg && R.riegel.offen) je = true; if (z.tg && R.riegel.zuckt) zuckt = true; });
    const ab = ok && je; let fb = null; if (!ab && zuckt) fb = app.S.spule.kern === 'eisen' ? 'schloss-wdg' : 'schloss-kern';
    return { teile: [ab, !!SP.frage.schloss], fb }; }
  function pr_klingel() { const B = M.belegungen(['tu', 'to']); let ok = true, und = true;
    B.forEach(z => { const R = loese({ zu: z }); if (R.klingel.laeutet !== (z.tu || z.to)) ok = false; if (R.klingel.laeutet !== (z.tu && z.to)) und = false; });
    return { teile: [ok, !!SP.frage.klingel], fb: !ok && und ? 'klingel-und' : null }; }
  function pr_seilbahn() { const B = M.belegungen(['hs', 'kt']); let ok = true, U = 0, faehrt = false;
    B.forEach(z => { const R = loese({ zu: z }); const d = R.motor.dreht !== 0; if (d !== (z.hs && z.kt)) ok = false; if (z.hs && z.kt) { U = Math.abs(R.motor.U); faehrt = d; } });
    let fb = null; if (ok && U < 5.4 && U >= 1) fb = 'seilbahn-volt';
    return { teile: [ok, ok && U >= 5.4], fb }; }
  function pr_tester() { const T = SP.tester, ids = M.FUNDE.map(f => f.id);
    const ges = ids.every(id => SP.funde[id]); const geprueft = ids.every(id => T[id] && T[id].verm && T[id].erg !== undefined);
    const sortiert = geprueft && ids.every(id => T[id].kiste === (T[id].erg ? 'leiter' : 'isolator'));
    return { teile: [ges, geprueft, sortiert], fb: null }; }
  function pr_bruecke() { const S = app.S; if (!S.pruef) return { teile: [false, false], fb: null }; const R = loese({});
    const leucht = R.lampe.la.h >= M.GLIMMT && R.Ipr > 0.01; const Q = M.kopie(S); Q.pruef = null; const ohne = M.loese(Q, { voll: true }).lampe.la.h < M.DUNKEL;
    const f = M.fund(S.pruef); let fb = null; if (!leucht && f && !isFinite(f.R)) fb = 'bruecke-iso';
    return { teile: [leucht, leucht && ohne], fb }; }
  function pr_sicher() { const S = app.S; const zu = {}; [...M.schalterIds(S), ...M.tasterIds(S), 'hs', ...M.FTASTER].forEach(id => zu[id] = true);
    const mit = loese({ zu }), ohne = loese({ zu, ohneSich: true }); const schuetzt = S.sich === 'ok' && mit.Iq > 0.01 && ohne.Iq < 1e-3;
    return { teile: [schuetzt || !!zust('sicher').teile[0], !!SP.sichAusgeloest, !!SP.frage.sicher], fb: null }; }
  function pr_maus() { const m = SP.maus; if (!m) return { teile: [false, false], fb: null }; const weg = !app.S.kabel.some(k => k.id === m.kabel);
    const R = app.R; const I = Math.abs(R.feld[m.feld] || 0); return { teile: [true, weg && I >= m.I0 * 0.5], fb: null }; }
  function pr_nacht() { const n = SP.nachtLauf; return { teile: [!!(n && n.ok), !!SP.nachtOk], fb: null }; }
  const PR = { raeume: pr_raeume, kette: pr_kette, schloss: pr_schloss, klingel: pr_klingel, seilbahn: pr_seilbahn, tester: pr_tester, bruecke: pr_bruecke, sicher: pr_sicher, maus: pr_maus, nacht: pr_nacht };

  /* ---------- Hinweise bei typischen Fehlversuchen (einmal, nach 20 s ohne Fortschritt) */
  const HINWEIS = {
    'raeume-reihe': 'Alle drei glimmen nur, und jeder Schalter schaltet alle. Wie viele Wege führen bei dir von Pol zu Pol?',
    'raeume-gemein': 'Dieser Schalter sitzt im gemeinsamen Stück. Wo muss ein Schalter sitzen, der nur eine Lampe schaltet?',
    'kette-reihe': 'Jetzt glimmen alle fünf. Das ist ein Anfang. Warum sind sie so schwach? Denk an die Lampen hintereinander im Lernweg.',
    'schloss-kern': 'Der Riegel zuckt nur. Was hat den Nagel im Lernweg stark gemacht?',
    'schloss-wdg': 'Der Riegel zuckt nur. Die Spule ist noch zu schwach. Was macht einen Elektromagneten stärker?',
    'klingel-und': 'Jetzt klingelt es nur, wenn unten und oben zugleich gedrückt wird. Welche Schaltung macht aus dem „und“ ein „oder“?',
    'seilbahn-volt': 'Lies das Schild am Motor und das Sichtfenster am Batteriekasten.',
    'bruecke-iso': 'Dieses Fundstück schließt die Lücke nicht. Schau in dein Protokoll vom Leiter-Tester.' };
  let fbJetzt = null, fbSeit = 0; SP.hinw = SP.hinw || {};

  /* ---------- Laufende Prüfung */
  let letzte = {};
  function pruefe(stumm) { AUFTRAEGE.forEach(a => { const z = zust(a.id); if (z.ok) return; const r = PR[a.id]();
      r.teile.forEach((v, i) => { if (v && !z.teile[i]) { z.teile[i] = true; if (!stumm && i < r.teile.length - 1 && a.id !== 'maus') app.flou.say(a.titel + ': ' + a.teile[i] + '. ' + (FRAGEN[a.id] && i === r.teile.length - 2 ? 'Beantworte noch die Frage im Auftrag.' : 'Weiter so.'), 'nod'); } });
      if (r.teile.every(Boolean)) { z.ok = true; if (!stumm) { app.flou.say(a.lob, 'cheer'); app.emit('geloest', a.id); } }
      letzte[a.id] = r; });
    app.sichern(); liste(); if (offen) detail(offen, true); }
  function tick(dt) { /* Fehlerbild der offenen oder ersten ungelösten Aufträge */
    let fb = null; for (const a of AUFTRAEGE) { if (fertig(a.id)) continue; const r = letzte[a.id]; if (r && r.fb && !SP.hinw[r.fb]) { fb = r.fb; break; } }
    if (fb !== fbJetzt) { fbJetzt = fb; fbSeit = 0; } else if (fb) { fbSeit += dt; if (fbSeit > 20) { SP.hinw[fb] = 1; app.sichern(); app.flou.say(HINWEIS[fb], 'look'); fbJetzt = null; } } }

  /* ---------- Liste und Detail im Panel */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function liste() { const ul = el.querySelector('#auftr'); if (!ul) return;
    ul.innerHTML = AUFTRAEGE.map((a, i) => { const ok = fertig(a.id), n = (letzte[a.id]?.teile || []).filter(Boolean).length;
      return '<li class="' + (ok ? 'ok' : '') + '" data-a="' + a.id + '" data-kc="' + kbKc(a) + '" tabindex="0" role="button"><span class="no">' + (i + 1) + '</span><div><b>' + esc(a.titel) + (a.kuer ? ' · Kür' : '') + '</b><p>' + esc(a.text) + '</p><i class="kb">' + esc(kbText(a)) + '</i></div>'
        + (ok ? '<span class="erl">erledigt</span>' : n ? '<span class="erl teil">' + n + ' von ' + a.teile.length + '</span>' : '') + '</li>'; }).join('');
    const n = AUFTRAEGE.filter(a => fertig(a.id)).length; app.emit('fortschritt', n); }
  el.addEventListener('click', e => { const li = e.target.closest('#auftr li'); if (li) detail(li.dataset.a); });
  el.addEventListener('keydown', e => { const li = e.target.closest('#auftr li'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); detail(li.dataset.a); } });
  function detail(id, still) { offen = id; const a = A[id], z = zust(id), r = letzte[id] || PR[id](); const d = el.querySelector('#a-det'); if (!d) return;
    if (!still) { el.querySelector('#a-liste').hidden = true; d.hidden = false; }
    if (still && d.contains(document.activeElement) && document.activeElement.closest('.fq')) { /* Frage nicht neu zeichnen, während man antwortet */ teileSetzen(d, a, r); return; }
    let o = '<button type="button" class="zur2" id="a-zur">← Alle Aufträge</button><h2>' + (AUFTRAEGE.indexOf(a) + 1) + '. ' + esc(a.titel) + (a.kuer ? ' · Kür' : '') + '</h2><p class="st-p">' + esc(a.text) + '</p><i class="kb" data-kc="' + kbKc(a) + '">' + esc(kbText(a)) + '</i>'
      + '<ol class="teile"></ol><div class="row">' + (a.ort ? '<button type="button" class="btn soft" id="a-ort">Zum Ort</button>' : '') + (a.bereich ? '<button type="button" class="btn soft" id="a-brett">Zum Schaltbrett</button>' : '') + '</div>';
    if (id === 'raeume') o += '<p class="mini">Der Plan an der Pinnwand:</p>' + PLAN_PIN;
    if (id === 'tester') o += '<div class="row"><button type="button" class="btn" id="a-tester">Prüfkabel und Protokoll</button></div>';
    if (id === 'maus') o += SP.maus ? '<p class="mini">Tipp: Nimm den Rundgang und tipp das Gerät an, das nicht mehr geht. Aus der Nähe sieht man winzige Bissspuren.</p>' : '<div class="row"><button type="button" class="btn" id="a-maus">Die Nacht vergehen lassen</button></div><p class="mini">Bau zuerst eine Schaltung, in der etwas läuft.</p>';
    if (id === 'nacht') o += '<p class="mini">Stell die Uhr vor 20 Uhr, dann „Zeit läuft“. Den Regler nicht mehr anfassen. Die Solarzelle auf dem Dach lädt die Batterie zwischen 8 und 18 Uhr.</p>';
    if (id === 'seilbahn') o += '<p class="mini">Für diesen Auftrag liegen nur zwei Zellen im Kasten. Zwei weitere sind in der Kiste.</p>';
    o += '<div id="a-frage"></div>';
    d.innerHTML = o; teileSetzen(d, a, r);
    d.querySelector('#a-zur').onclick = () => { offen = null; d.hidden = true; el.querySelector('#a-liste').hidden = false; };
    d.querySelector('#a-ort')?.addEventListener('click', () => app.emit('zumOrt', a.ort));
    d.querySelector('#a-brett')?.addEventListener('click', () => app.emit('zumBrett', a.bereich));
    d.querySelector('#a-tester')?.addEventListener('click', () => app.emit('tester'));
    d.querySelector('#a-maus')?.addEventListener('click', maus);
    const F = FRAGEN[id]; if (F && (a.teile.slice(0, -1).every((_, i) => z.teile[i]) || SP.frage[id])) frage(d.querySelector('#a-frage'), id, F);
    if (id === 'seilbahn' && !SP.seilZellen && !fertig(id)) { SP.seilZellen = 1; app.sichern(); if (!app.S.block && app.S.zellen > 2) { app.aendern(S => { S.zellen = 2; }, { stumm: true }); app.flou.say('Für die Seilbahn liegen nur zwei Zellen im Kasten. Zwei weitere sind in der Kiste.', 'look'); } }
    if (!still) { el.scrollTop = 0; d.querySelector('h2').focus?.(); } }
  function teileSetzen(d, a, r) { const z = zust(a.id); d.querySelector('.teile').innerHTML = a.teile.map((t, i) => '<li class="' + (z.teile[i] || (r.teile || [])[i] ? 'ok' : '') + '"><span>' + esc(t) + '</span><b>' + (z.teile[i] || (r.teile || [])[i] ? 'geschafft' : 'noch offen') + '</b></li>').join(''); }
  function frage(box, id, F) { const gew = SP.frage[id + '_w'];
    box.innerHTML = '<div class="fq"><p class="fq-t">' + esc(F.q) + '</p>' + (F.plaene ? '<div class="plaene">' + PLAENE.map((p, i) => '<figure><div>' + p + '</div><figcaption>Plan ' + 'ABC'[i] + '</figcaption></figure>').join('') + '</div>' : '')
      + F.o.map((t, i) => '<button type="button" class="fq-o' + (gew === i ? (i === F.r ? ' r' : ' f') : '') + '" data-i="' + i + '">' + esc(t) + '</button>').join('') + '<p class="fq-fb' + (gew !== undefined ? (gew === F.r ? ' r' : ' f') : '') + '"' + (gew === undefined ? ' hidden' : '') + '>' + (gew !== undefined ? esc(F.fb[gew]) : '') + '</p></div>';
    box.onclick = e => { const b = e.target.closest('.fq-o'); if (!b) return; const i = +b.dataset.i; SP.frage[id + '_w'] = i; if (i === F.r) SP.frage[id] = 1; app.sichern(); frage(box, id, F); box.querySelector('.fq-o[data-i="' + i + '"]').focus(); pruefe(); }; }
  function maus() { const S = app.S, R = app.R; const kand = [];
    S.kabel.forEach(k => { if (k.bruch || Math.abs(R.kabel[k.id] || 0) < 0.01) return; const Q = M.loese(S, { ohneKabel: new Set([k.id]) });
      let best = null, d = 0; [...M.LAMPEN, ...M.KETTE, 'kl', 'tm', 'mo'].forEach(f => { const i0 = Math.abs(R.feld[f] || 0), i1 = Math.abs(Q.feld[f] || 0); if (i0 > 0.02 && i1 < i0 * 0.3 && i0 - i1 > d) { d = i0 - i1; best = f; } });
      if (best) kand.push({ k: k.id, f: best, I0: Math.abs(R.feld[best]) }); });
    if (!kand.length) { app.flou.say('Noch läuft nichts, was die Maus stören könnte. Bau zuerst eine Schaltung, in der ein Gerät arbeitet.', 'look'); return; }
    const w = kand[Math.floor(Math.random() * kand.length)]; SP.maus = { kabel: w.k, feld: w.f, I0: w.I0 }; app.aendern(S => { S.kabel.find(k => k.id === w.k).bruch = true; }, { stumm: true, keinUndo: true });
    app.flou.say('Die Nacht ist vorbei. Etwas geht nicht mehr. Welches Kabel hat die Maus erwischt?', 'look'); app.emit('mausBiss', w); detail('maus'); }

  /* ---------- Leiter-Tester mit Protokoll (Auftrag 6) */
  function tester(box) { const T = SP.tester; let wahl = M.FUNDE.find(f => SP.funde[f.id] && !(T[f.id] && T[f.id].kiste))?.id || M.FUNDE.find(f => SP.funde[f.id])?.id || null, stelle = 'spitzen', zeigerZ = 0, zeigerV = 0, lampe = 0, ziel = 0;
    const n = M.FUNDE.filter(f => SP.funde[f.id]).length;
    function R_obj() { const f = M.fund(wahl); if (!f) return Infinity; if (f.id === 'bleistift' && stelle === 'holz') return Infinity; return f.R; }
    function zeichne() { const f = wahl && M.fund(wahl), t = f && T[f.id] || {};
      box.innerHTML = '<p class="st-p">Das Prüfkabel hat eine kleine Batterie, ein Lämpchen und einen Zeiger. Halte die Prüfspitzen an ein Fundstück. Leitet es, schließt es den Kreis.</p>'
        + '<p class="mini">' + n + ' von 10 Fundstücken gesammelt.' + (n < 10 ? ' Die anderen liegen im Garten und im Baumhaus. Tipp sie in der Welt an.' : '') + '</p>'
        + '<div class="chips fu">' + M.FUNDE.filter(x => SP.funde[x.id]).map(x => '<button type="button" class="chip' + (x.id === wahl ? ' on' : '') + '" data-f="' + x.id + '">' + x.name + (T[x.id] && T[x.id].kiste ? ' · ' + (T[x.id].kiste === 'leiter' ? 'L' : 'I') : '') + '</button>').join('') + '</div>'
        + (f ? '<svg class="st-svg" id="pk" viewBox="0 0 360 170" role="img" aria-label="Prüfkabel an ' + f.name + '"></svg>'
          + (f.id === 'bleistift' ? '<div class="toggle st-tabs" id="pk-st"><button type="button" data-v="spitzen" class="' + (stelle === 'spitzen' ? 'on' : '') + '">an beiden Spitzen</button><button type="button" data-v="holz" class="' + (stelle === 'holz' ? 'on' : '') + '">am Holz</button></div>' : '')
          + '<span class="wl">Deine Vermutung</span><div class="toggle st-tabs" id="pk-v"><button type="button" data-v="leiter" class="' + (t.verm === 'leiter' ? 'on' : '') + '">leitet</button><button type="button" data-v="isolator" class="' + (t.verm === 'isolator' ? 'on' : '') + '">leitet nicht</button></div>'
          + '<div class="row"><button type="button" class="btn" id="pk-p"' + (t.verm ? '' : ' disabled') + '>Prüfen</button></div>'
          + (t.erg !== undefined ? '<p class="st-erg">' + (t.erg ? (t.schwach ? 'Das Lämpchen glimmt, der Zeiger schlägt ein wenig aus: Es leitet, aber schwächer als Metall.' : 'Das Lämpchen leuchtet, der Zeiger schlägt aus: Es leitet.') : 'Das Lämpchen bleibt dunkel, der Zeiger rührt sich nicht: Es leitet nicht.') + (t.verm ? (t.verm === (t.erg ? 'leiter' : 'isolator') ? ' Deine Vermutung stimmt.' : ' Anders als vermutet. Gut, dass du geprüft hast.') : '') + '</p>'
            + '<span class="wl">In welche Kiste?</span><div class="toggle st-tabs" id="pk-k"><button type="button" data-v="leiter" class="' + (t.kiste === 'leiter' ? 'on' : '') + '">Leiter</button><button type="button" data-v="isolator" class="' + (t.kiste === 'isolator' ? 'on' : '') + '">Isolatoren</button></div>' : '') : '')
        + '<span class="wl">Protokoll</span><div class="tabw"><table><thead><tr><th style="text-align:left">Fundstück</th><th>Vermutung</th><th>Ergebnis</th><th>Kiste</th></tr></thead><tbody>'
        + M.FUNDE.map(x => { const q = T[x.id] || {}; return '<tr><td class="leer">' + x.name + '</td><td>' + (q.verm ? (q.verm === 'leiter' ? 'leitet' : 'leitet nicht') : '–') + '</td><td>' + (q.erg === undefined ? '–' : q.erg ? (q.schwach ? 'leitet schwach' : 'leitet') : 'leitet nicht') + '</td><td>' + (q.kiste ? (q.kiste === 'leiter' ? 'Leiter' : 'Isolatoren') + (q.kiste === (q.erg ? 'leiter' : 'isolator') ? '' : ' (prüfen)') : '–') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        + (fertig('tester') || pr_tester().teile[2] ? '<div class="row"><button type="button" class="btn soft" id="pk-bild">Protokoll als Bild</button></div><div class="fq"><p class="fq-t">Zu zweit</p><p class="st-p">Vergleicht eure Protokolle. Bei welchem Fundstück lagt ihr beide daneben? Woran lag es?</p></div>' : '');
      box.querySelectorAll('.fu .chip').forEach(b => b.onclick = () => { wahl = b.dataset.f; stelle = 'spitzen'; ziel = 0; zeichne(); });
      box.querySelector('#pk-st')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { stelle = b.dataset.v; zeichne(); } });
      box.querySelector('#pk-v')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; T[wahl] = Object.assign(T[wahl] || {}, { verm: b.dataset.v }); app.sichern(); zeichne(); });
      box.querySelector('#pk-p')?.addEventListener('click', () => { const R = R_obj(), I = 4.5 / (45 + R); ziel = isFinite(I) ? Math.min(1, I / 0.1) : 0; const leit = isFinite(R); T[wahl] = Object.assign(T[wahl] || {}, { erg: leit, schwach: leit && R > 5 }); delete T[wahl].kiste; app.sichern(); zeichne(); pruefe(); });
      box.querySelector('#pk-k')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; T[wahl].kiste = b.dataset.v; app.sichern(); const nx = M.FUNDE.find(x => SP.funde[x.id] && !(T[x.id] && T[x.id].kiste)); pruefe(); if (nx) { wahl = nx.id; stelle = 'spitzen'; ziel = 0; } zeichne(); });
      box.querySelector('#pk-bild')?.addEventListener('click', protokollBild);
      geraet(); }
    function geraet() { const s = box.querySelector('#pk'); if (!s || !wahl) return; const th = -50 + 100 * zeigerZ;
      s.innerHTML = '<rect x="0" y="0" width="360" height="170" fill="#fff"/><rect x="20" y="146" width="320" height="8" rx="4" fill="#f1ebe3"/>'
        + '<rect x="24" y="30" width="96" height="104" rx="16" fill="#7558cc" stroke="#3f3c38" stroke-width="2.2"/><rect x="34" y="40" width="76" height="46" rx="8" fill="#fbf6ef" stroke="#3f3c38" stroke-width="1.6"/>'
        + '<path d="M44 80 A28 28 0 0 1 100 80" fill="none" stroke="#3f3c38" stroke-width="1.4"/><path d="M72 80 L' + (72 + 26 * Math.sin(th * Math.PI / 180)).toFixed(1) + ' ' + (80 - 26 * Math.cos(th * Math.PI / 180)).toFixed(1) + '" stroke="#e9602b" stroke-width="3" stroke-linecap="round"/><circle cx="72" cy="80" r="3.5" fill="#3f3c38"/>'
        + '<circle cx="72" cy="110" r="' + (12 + 14 * lampe) + '" fill="#ffd457" opacity="' + (lampe * 0.5).toFixed(2) + '"/><circle cx="72" cy="110" r="10" fill="' + (lampe > 0.05 ? '#ffd457' : '#d8e6f0') + '" stroke="#3f3c38" stroke-width="2"/>'
        + '<text x="72" y="25" text-anchor="middle" style="font:800 13px var(--f);fill:#3f3c38">Prüfkabel</text>'
        + '<path d="M120 60 C170 40 190 40 214 70" fill="none" stroke="#5a5650" stroke-width="5" stroke-linecap="round"/><path d="M120 110 C180 140 280 140 300 100" fill="none" stroke="#5a5650" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M210 66 l12 10" stroke="#c98a4b" stroke-width="5" stroke-linecap="round"/><path d="M302 96 l-10 -8" stroke="#c98a4b" stroke-width="5" stroke-linecap="round"/>'
        + '<g transform="translate(258 84) scale(2.2) rotate(' + (wahl === 'bleistift' && stelle === 'spitzen' ? 90 : 0) + ')">' + fundKlein(wahl) + '</g>'
        + '<text x="258" y="160" text-anchor="middle" style="font:800 13px var(--f);fill:#3f3c38">' + M.fund(wahl).name + '</text>'; }
    const loop = dt => { if (!box.isConnected) return false; const k = 260, d = 15; zeigerV += (-k * (zeigerZ - ziel) - d * zeigerV) * dt; zeigerZ += zeigerV * dt; lampe += (ziel - lampe) * Math.min(1, dt * 8); geraet(); return true; };
    zeichne(); return loop; }
  function fundKlein(id) { const [f] = FUNDBILD[id] || ['#b8bcc4']; return '<rect x="-12" y="-5" width="24" height="10" rx="4" fill="' + f + '" stroke="#3f3c38" stroke-width="1.2"/>'; }
  function protokollBild() { const c = document.createElement('canvas'); c.width = 900; c.height = 620; const g = c.getContext('2d'); g.fillStyle = '#fbf6ef'; g.fillRect(0, 0, 900, 620);
    g.fillStyle = '#3f3c38'; g.font = '800 34px Figtree, sans-serif'; g.fillText('Protokoll: Was leitet?', 40, 60); g.font = '600 20px Figtree, sans-serif'; g.fillStyle = '#77716a'; g.fillText('Das Baumhaus · Prüfkabel mit Lämpchen und Zeiger · ' + new Date().toLocaleDateString('de-DE'), 40, 92);
    const col = [40, 300, 500, 700]; g.fillStyle = '#3f3c38'; g.font = '800 22px Figtree, sans-serif'; ['Fundstück', 'Vermutung', 'Ergebnis', 'Kiste'].forEach((t, i) => g.fillText(t, col[i], 140));
    g.font = '600 21px Figtree, sans-serif'; M.FUNDE.forEach((f, j) => { const q = SP.tester[f.id] || {}, y = 180 + j * 42; g.fillStyle = j % 2 ? '#fbf6ef' : '#f1ebe3'; g.fillRect(30, y - 28, 840, 42); g.fillStyle = '#3f3c38';
      g.fillText(f.name, col[0], y); g.fillText(q.verm ? (q.verm === 'leiter' ? 'leitet' : 'leitet nicht') : '–', col[1], y); g.fillText(q.erg === undefined ? '–' : q.erg ? (q.schwach ? 'leitet schwach' : 'leitet') : 'leitet nicht', col[2], y); g.fillText(q.kiste ? (q.kiste === 'leiter' ? 'Leiter' : 'Isolatoren') : '–', col[3], y); });
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'protokoll-was-leitet.png'; document.body.appendChild(a); a.click(); a.remove(); }

  /* ---------- Nacht (Kür): von 20 bis 6 Uhr, Zeit läuft wirklich */
  function nacht(h, laeuft, verstellt) { const R = app.R, S = app.S; const licht = M.LAMPEN.some(l => R.lampe[l].h >= M.GLIMMT) && M.KETTE.every(k => R.lampe[k].h >= M.GLIMMT);
    let n = SP.nachtLauf; const istNacht = h >= 20 || h < 6;
    if (verstellt && n) { SP.nachtLauf = null; app.flou.say('Du hast die Uhr verstellt. Die Nacht zählt nur, wenn die Zeit wirklich vergeht. Um 20 Uhr geht es von vorn los.', 'look'); return; }
    if (!n && laeuft && h >= 20 && h < 20.5) { SP.nachtLauf = n = { ok: licht && !S.notaus && (S.block || S.zellen > 0) }; app.flou.say(n.ok ? '20 Uhr. Jetzt muss dein Licht bis 6 Uhr durchhalten. Ich passe auf.' : '20 Uhr. Für die Nacht brauchst du jetzt eine Raumlampe und die Lichterkette.', 'look'); pruefe(); }
    if (n && n.ok && istNacht && (!licht || !laeuft)) { n.ok = false; app.flou.say(!laeuft ? 'Die Zeit steht. Die Nacht zählt nur, wenn sie wirklich vergeht.' : 'Das Licht ist ausgegangen. Was braucht weniger Energie aus der Batterie?', 'look'); }
    if (n && h >= 6 && h < 7 && laeuft) { if (n.ok) { SP.nachtOk = 1; } SP.nachtLauf = null; pruefe(); } }

  pruefe(true);
  return { pruefe, tick, liste, detail, tester, nacht, fertig, letzte, AUFTRAEGE };
}

/* Kompetenzzeile für Kinder: ohne Bereichsnamen und KC-Kürzel; die Kürzel stehen in data-kc */
const BEREICH = /^(Erkenntnisgewinnung|Kommunikation|Fachwissen|Bewertung|Kür)$/;
function kbKc(a) { return (a.kb.match(/sk-[A-Z]\d/g) || []).join(' '); }
function kbText(a) { return 'Das übst du: ' + a.kb.split(' · ').map(t => t.replace(/\s*\([^)]*\)/g, '').trim()).filter(t => t && !BEREICH.test(t)).join(', '); }

/* Schaltpläne für die Pinnwand und Auftrag 1c (Schaltzeichen nach Konzept 4.1) */
const s = 'stroke="#3f3c38" stroke-width="2.4" fill="none" stroke-linecap="round"';
const lampe = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="10" ' + s.replace('fill="none"', 'fill="#fff"') + '/><path d="M' + (x - 7) + ' ' + (y - 7) + ' L' + (x + 7) + ' ' + (y + 7) + ' M' + (x + 7) + ' ' + (y - 7) + ' L' + (x - 7) + ' ' + (y + 7) + '" ' + s + '/>';
/* Quelle in einer senkrechten Leitung (Lücke y-7 … y+7): oben der lange dünne Strich (Pluspol, mit +), unten der kurze dicke */
const quelle = (x, y) => '<path d="M' + (x - 11) + ' ' + (y - 7) + ' H' + (x + 11) + '" stroke="#3f3c38" stroke-width="2.4"/><path d="M' + (x - 6) + ' ' + (y + 7) + ' H' + (x + 6) + '" stroke="#3f3c38" stroke-width="6"/>'
  + '<text x="' + (x - 16) + '" y="' + (y - 4) + '" style="font:800 13px var(--f);fill:#3f3c38" text-anchor="middle">+</text>';
const schalterH = (x, y) => '<circle cx="' + (x - 12) + '" cy="' + y + '" r="2.6" fill="#3f3c38"/><circle cx="' + (x + 12) + '" cy="' + y + '" r="2.6" fill="#3f3c38"/><path d="M' + (x - 12) + ' ' + y + ' L' + (x + 10) + ' ' + (y - 10) + '" ' + s + '/>';
const svgw = (vb, inner, label) => '<svg viewBox="' + vb + '" class="plan" role="img" aria-label="' + label + '">' + inner + '</svg>';
const PLAN_PIN = svgw('0 0 220 120', '<path d="M30 53 V20 H90 M114 20 H190 V60 M190 60 V100 H30 V67" ' + s + '/>' + quelle(30, 60) + schalterH(102, 20) + lampe(190, 70)
  + '<text x="100" y="44" style="font:700 12px var(--f);fill:#77716a" text-anchor="middle">Schalter</text><text x="166" y="96" style="font:700 12px var(--f);fill:#77716a" text-anchor="end">Lampe Ausguck</text>', 'Schaltplan: Quelle, Schalter und Lampe Ausguck in einem Kreis');
const PLAENE = [
  svgw('0 0 200 120', '<path d="M24 57 V14 H40 M64 14 H90 M114 14 H140 M164 14 H186 V106 H24 V71" ' + s + '/>' + quelle(24, 64) + schalterH(52, 14) + schalterH(102, 14) + schalterH(152, 14) + lampe(186, 40) + lampe(186, 64) + lampe(186, 88), 'Plan A: drei Lampen und drei Schalter in einem einzigen Weg'),
  svgw('0 0 200 120', '<path d="M24 57 V14 H180 M24 71 V106 H180 M76 14 V30 M76 54 V70 M76 90 V106 M128 14 V30 M128 54 V70 M128 90 V106 M180 14 V30 M180 54 V70 M180 90 V106" ' + s + '/>' + quelle(24, 64) + vs(76) + vs(128) + vs(180) + lampe(76, 80) + lampe(128, 80) + lampe(180, 80) + '<circle cx="76" cy="14" r="3.4" fill="#3f3c38"/><circle cx="128" cy="14" r="3.4" fill="#3f3c38"/><circle cx="76" cy="106" r="3.4" fill="#3f3c38"/><circle cx="128" cy="106" r="3.4" fill="#3f3c38"/>', 'Plan B: drei parallele Wege mit je einer Lampe und einem Schalter'),
  svgw('0 0 200 120', '<path d="M24 57 V14 H40 M64 14 H180 M24 71 V106 H180 M100 14 V70 M100 90 V106 M140 14 V70 M140 90 V106 M180 14 V70 M180 90 V106" ' + s + '/>' + quelle(24, 64) + schalterH(52, 14) + lampe(100, 80) + lampe(140, 80) + lampe(180, 80) + '<circle cx="100" cy="14" r="3.4" fill="#3f3c38"/><circle cx="140" cy="14" r="3.4" fill="#3f3c38"/><circle cx="100" cy="106" r="3.4" fill="#3f3c38"/><circle cx="140" cy="106" r="3.4" fill="#3f3c38"/>', 'Plan C: drei Lampen parallel, ein Schalter an der Quelle')];
function vs(x) { return '<circle cx="' + x + '" cy="30" r="2.6" fill="#3f3c38"/><circle cx="' + x + '" cy="54" r="2.6" fill="#3f3c38"/><path d="M' + x + ' 54 L' + (x - 9) + ' 34" ' + s + '/>'; }
export { PLAN_PIN };
