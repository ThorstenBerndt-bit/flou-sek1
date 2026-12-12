/* Der Planetenhafen: Teil 3, Fracht pünktlich zustellen. Drei Lieferungen und eine Bewertungsfrage.
   Jede Lieferung: (1) Auftrag lesen, (2) vorher rechnen oder planen, (3) „Los“: der Ablauf spielt sich in der Szene ab, (4) Auflösung mit Rechnung in Schritten.
   Klappt es nicht, kommt die Fracht zu spät oder bleibt am Boden; Flou ermutigt und man plant neu. Keine Punkte, keine Zeitnot. */
import * as M from './modell.js';
import { W } from './zahlen.js';

export function teil3(A, T) {
  const { Z, SP, sichern, flou, erledigt, setz, H } = A; const { BAND0, BAHN0, BAHN_Z, ORT, STRASSE_Z } = A.K; const { frage, zahl, ziele, toggle, knopf, div, takt, plot, hafenWahl } = T;
  const f = M.fmt, mit = M.mit; const S = k => (SP.a[k] = SP.a[k] || {});
  const MUT = 'Die Rechnung hat dir gezeigt, wo es hakt. Was änderst du?';
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ================= Lieferung 1: Frachtschiff legt in 60 s ab ================= */
  const l1 = { titel: 'Lieferung 1 · Frachtschiff legt ab', baue(el) { const a = S('l1'); if (a.b == null) { a.b = 0; a.s = 0; }
    const TA = W('ablegen');
    el.innerHTML = '<div class="brief"><p class="br-k">Auftrag</p><p class="st-p">Das Frachtschiff legt in ' + mit(TA, 0, 's') + ' ab. Eine Kiste fährt ' + mit(W('lBand'), 0, 'm') + ' auf dem Förderband. Umladen dauert ' + mit(W('lUmladen'), 0, 's') + '. Dann fährt sie ' + mit(W('lShuttle'), 0, 'm') + ' mit dem Shuttle. Wähle eine Kombination, die rechtzeitig ist. Die höchste Bandstufe kostet mehr Energie, und ab ' + mit(M.BAND[2], 1, 'm/s') + ' können Kisten kippen.</p></div>';
    div(el, 'wl', 'Bandstufe'); const tb = toggle(el, M.BAND.map((v, i) => [i, mit(v, 2, 'm/s')]), a.b, k => { a.b = +k; a.T_ok = 0; a.T = null; sichern(); tb.sync(k); neu(); }, 'Bandstufe');
    div(el, 'wl', 'Tempo des Shuttles'); const ts = toggle(el, M.SHUTTLE.map((v, i) => [i, mit(v, 0, 'm/s')]), a.s, k => { a.s = +k; a.T_ok = 0; a.T = null; sichern(); ts.sync(k); neu(); }, 'Shuttle-Tempo');
    const dg = div(el, 'dgw'), plan = div(el, ''), lauf = div(el, ''), aufl = div(el, ''), auf = div(el, ''); const tk = takt();
    let R = null;   /* laufende Fahrt */
    const vb = () => M.BAND[a.b], vs = () => M.SHUTTLE[a.s];
    const planPts = () => { const L = M.lieferung1(vb(), vs()), P = []; for (let t = 0; t <= L.T + 1e-6; t += 0.5) P.push([t, M.lieferung1Weg(vb(), vs(), t).s]); P.push([L.T, 132]); return P; };
    const zeichne = () => { const P = a.T_ok ? planPts() : []; const ist = R ? R.pts : a.letzte || [];
      dg.innerHTML = plot({ xmax: 120, ymax: 140, xs: 20, ys: 20, xl: 't in s', yl: 's in m', aria: 't-s-Diagramm der Lieferung', reihen: [{ pts: P, farbe: '#9a948c', linie: true, strich: true, name: P.length ? 'Plan' : '' }, { pts: ist, farbe: '#e9602b', linie: true }],
        extra: (X, Y) => '<line x1="' + X(TA) + '" y1="' + Y(0) + '" x2="' + X(TA) + '" y2="' + Y(140) + '" stroke="#de5a3c" stroke-width="2" stroke-dasharray="5 4"/><text x="' + (X(TA) + 4) + '" y="' + Y(128) + '" class="gt">Schiff legt ab</text>' }); };
    const neu = () => { plan.innerHTML = '<h3 class="schritt">Vorher rechnen</h3>'; zahl(plan, { key: 'T', sp: a, label: 'Gesamtzeit für ' + mit(vb(), 2, 'm/s') + ' und ' + mit(vs(), 0, 'm/s') + ': T =', einheit: 's', d: 0, pruef: x => PR.lief1T(x, vb(), vs()),
        ok: () => 'Deine Rechnung stimmt. Unten siehst du den Plan als gestrichelte Linie.', no: () => 'Rechne in drei Schritten: Zeit auf dem Band (Weg : Geschwindigkeit), Umladen, Zeit im Shuttle. Dann zusammenzählen.', dann: () => { neu(); } });
      lauf.innerHTML = ''; if (a.T_ok) { const L = M.lieferung1(vb(), vs()); div(lauf, 'mini', L.rechtzeitig ? 'Nach deiner Rechnung schafft es die Kiste. Prüf es.' : L.T <= TA + 10 ? 'Nach deiner Rechnung ist das knapp über ' + mit(TA, 0, 's') + '. Du kannst trotzdem losfahren und zusehen.' : 'Nach deiner Rechnung kommt die Kiste erst nach ' + mit(Math.round(L.T), 0, 's') + ' an, das Schiff legt nach ' + mit(TA, 0, 's') + ' ab. Du kannst trotzdem losfahren und zusehen.'); const row = div(lauf, 'row'); knopf(row, 'Los: Lieferung starten', los); }
      zeichne(); auftrag(); };
    const PR = { lief1T: (x, b, s) => M.nahe(x, M.lieferung1(b, s).T, { abs: 1 }) };
    const los = () => { const L = M.lieferung1(vb(), vs()); R = { t: 0, L, b: vb(), s: vs(), pts: [] }; Z.lief = { ort: 'foerderband', ort2: 'shuttle' }; aufl.innerHTML = '';
      A.geheZu('l1'); flou.say('Los! Die Uhr läuft. Die Fahrt läuft hier 4-fach schneller, damit du nicht so lange wartest.', 'look', { ersetzt: 'lauf' }); A.lief = schritt; };
    const schritt = dt => { if (!R) return; R.t += dt * 4 / Z.tempo; const t = Math.min(R.t, R.L.T), w = M.lieferung1Weg(R.b, R.s, t); if (!R.pts.length || t - R.pts[R.pts.length - 1][0] >= 0.5) R.pts.push([t, w.s]);
      /* Szene: Kiste auf dem Band, dann Umladen (Bogen), dann auf dem Shuttle (Fahrt im Bild auf die 40-m-Bahn verkürzt) */
      const k = H.bandKiste, sh = H.shuttleA, z = ORT.foerderband.z;
      if (w.teil === 'band') { k.position.set(BAND0 - 1 + w.s, H.bandY + 0.56, z); sh.position.x = BAHN0 - 1; }
      else if (w.teil === 'umladen') { const u = cl((t - R.L.tb) / R.L.tu, 0, 1); k.position.set(BAND0 + 11 + (BAHN0 - 1 - BAND0 - 11) * u, H.bandY + 0.56 + Math.sin(u * Math.PI) * 6 + u * 1.6, z + (BAHN_Z[0] - z) * u); }
      else { const ds = (w.s - W('lBand')) / W('lShuttle') * 41; sh.position.x = BAHN0 - 1 + ds; k.position.set(sh.position.x, 3.0, BAHN_Z[0]);
        /* rechtzeitig angekommen: die Kiste wird sichtbar durch die Ladeluke eingeladen (Bogen zum Schiff) */
        if (w.teil === 'da' && R.L.rechtzeitig) { const u = cl((R.t - R.L.T) / Math.max(2, Math.min(6, TA - R.L.T - 0.5)), 0, 1), lx = ORT.schiff.x, lz = ORT.schiff.z + 6.2;
          k.position.set(sh.position.x + (lx - sh.position.x) * u, 3.0 + Math.sin(u * Math.PI) * 10 + u * 3.4, BAHN_Z[0] + (lz - BAHN_Z[0]) * u); k.visible = u < 1; } }
      H.shuttleB.position.x = BAHN0;
      /* nach 60 s legt das Schiff ab: Düsenwolke, dann steigt es senkrecht auf und verschwindet (ohne Flug bei „Bewegung reduzieren“) */
      const ab = R.t >= TA; H.blinker.material.color.setHex(ab ? 0xde5a3c : 0x46a35f); const tf = R.t - TA;
      if (ab) { if (A.RM) H.schiff.visible = false; else { H.schiff.position.y = tf < 1 ? 0 : 0.9 * (tf - 1) * (tf - 1); H.schiff.visible = H.schiff.position.y < 70; H.schiffWolke.visible = tf < 4;
          H.schiffWolke.scale.setScalar(1 + tf * 0.5); H.schiffWolke.children.forEach(c => c.material.opacity = Math.max(0, 0.6 - tf * 0.15)); }
        if (!R.abSchon) { R.abSchon = true; flou.say(k.visible === false || R.L.rechtzeitig && R.t >= R.L.T ? 'Das Schiff legt ab, mit deiner Kiste an Bord.' : 'Das Schiff legt ab. Die Kiste ist noch unterwegs.', 'look', { ersetzt: 'lauf' }); } }
      if (R.t >= Math.max(R.L.T, TA) + 4 || R.t > TA + 6 && !R.L.rechtzeitig) ende(); };
    const schiffZurueck = () => { H.schiff.position.y = 0; H.schiff.visible = true; H.schiffWolke.visible = false; H.bandKiste.visible = true; };
    const ende = () => { const L = R.L; a.letzte = R.pts; R = null; Z.lief = null; A.lief = null; H.blinker.material.color.setHex(0xd63e3e); Z.band.lauf = null; a.gefahren = 1; schiffZurueck();
      const ok = L.rechtzeitig, sparsam = PRUEF1(vb(), vs()); sichern();
      aufl.innerHTML = '<h3 class="schritt">Auflösung</h3><div class="rech">Band: ' + mit(W('lBand'), 0, 'm') + ' : ' + mit(vb(), 2, 'm/s') + ' = <b>' + mit(L.tb, 0, 's') + '</b><br>Umladen: <b>' + mit(L.tu, 0, 's') + '</b><br>Shuttle: ' + mit(W('lShuttle'), 0, 'm') + ' : ' + mit(vs(), 0, 'm/s') + ' = <b>' + mit(L.ts, 0, 's') + '</b><br>Zusammen: <b>' + mit(L.T, 0, 's') + '</b> ' + (ok ? '≤ ' : '> ') + mit(W('ablegen'), 0, 's') + '</div>'
        + '<p class="merk">' + (ok ? (sparsam ? 'Rechtzeitig, und das Band läuft nicht unnötig auf der höchsten Stufe.' : 'Rechtzeitig! Geht es auch mit einer kleineren Bandstufe? Das spart Energie und schont die Kisten.') : 'Zu spät: Das Schiff ist ohne die Kiste abgelegt. ' + MUT) + '</p>';
      flou.zurueck('lauf'); if (ok && sparsam && a.T_ok) erledigt('l1'); else flou.say(ok ? 'Rechtzeitig! Schau, ob es auch mit weniger Bandtempo geht.' : MUT, ok ? 'cheer' : 'sense', { ersetzt: 'lieferung' }); zeichne(); auftrag(); };
    const PRUEF1 = (b, s) => M.lieferung1(b, s).rechtzeitig && !M.BAND.some(b2 => b2 < b && M.SHUTTLE.some(s2 => M.lieferung1(b2, s2).rechtzeitig));
    const auftrag = () => { auf.innerHTML = ''; const z = div(auf, ''); ziele(z, [['Gesamtzeit vorher ausrechnen', !!a.T_ok], ['Lieferung fahren lassen', !!a.gefahren], ['Rechtzeitig, ohne höchste Bandstufe', !!SP.erl.l1]]); };
    this.weg = () => { if (R) { R = null; Z.lief = null; A.lief = null; } schiffZurueck(); };
    neu(); return dt => { if (!tk(dt)) return; if (R) { zeichne(); } }; } };

  /* ================= Lieferung 2: Kran hebt eine 3-t-Kiste ================= */
  const l2 = { titel: 'Lieferung 2 · Die 3-t-Kiste', baue(el) { const a = S('l2'); a.heb = a.heb || {};
    el.innerHTML = '<div class="brief"><p class="br-k">Auftrag</p><p class="st-p">Eine Kiste mit ' + mit(M.KISTE3T, 0, 'kg') + ' soll auf das Frachtschiff. Auf dem Kranschild steht: „Seilkraft höchstens ' + mit(M.KRAN_MAX / 1000, 0, 'kN') + '“. In welchem Hafen kann der Kran die Kiste heben?</p></div>';
    const r = div(el, ''), lauf = div(el, ''), aufl = div(el, ''), auf = div(el, ''); let R = null; const tk = takt();
    const neu = () => { r.innerHTML = '<h3 class="schritt">Vorher rechnen: F_G = m · g</h3>';
      for (const h of M.HAEFEN) { zahl(r, { key: 'F_' + h, sp: a, label: M.NAME[h] + ' (g = ' + mit(M.g(h), 2, 'N/kg') + '): F_G =', einheit: 'kN', d: 1, pruef: x => M.nahe(x, M.kranLast(M.KISTE3T, h) / 1000, { rel: 0.05 }),
          ok: () => 'Stimmt: ' + mit(M.KISTE3T, 0, 'kg') + ' · ' + mit(M.g(h), 2, 'N/kg') + ' ≈ ' + mit(M.kranLast(M.KISTE3T, h) / 1000, 1, 'kN') + '.', no: () => 'Masse mal Ortsfaktor ergibt Newton. 1 kN sind 1000 N.', dann: neu });
        if (a['F_' + h + '_ok']) { const d = div(r, ''); const t = toggle(d, [['ja', 'heben'], ['nein', 'nicht heben']], a.heb[h], k => { const neuH = !a.heb[h]; a.heb[h] = k; sichern(); t.sync(k); if (neuH) neu(); else auftrag(); }, 'Entscheidung ' + M.NAME[h]); } }
      if (M.HAEFEN.every(h => a['F_' + h + '_ok'])) zahl(r, { key: 'max', sp: a, label: 'Wie viel Masse darf der Kran auf der Erde höchstens heben?', einheit: 'kg', d: 0, pruef: x => M.nahe(x, M.kranMaxMasse('erde'), { rel: 0.05 }),
        ok: () => 'Richtig: ' + mit(M.KRAN_MAX, 0, 'N') + ' : ' + mit(M.g('erde'), 2, 'N/kg') + ' ≈ ' + mit(Math.round(M.kranMaxMasse('erde')), 0, 'kg') + '.', no: () => 'Rechne rückwärts: Seilkraft durch Ortsfaktor. 20 kN sind 20 000 N.', dann: auftrag });
      lauf.innerHTML = ''; hafenWahl(lauf, 'Hafen für den Versuch:'); const h = Z.hafen;
      /* erst rechnen und entscheiden, dann ausprobieren */
      if (a['F_' + h + '_ok'] && a.heb[h]) { const row = div(lauf, 'row'); knopf(row, 'Los: Kran hebt', los); }
      else div(lauf, 'mini', 'Rechne zuerst F_G für den ' + M.HAFEN[h] + ' und entscheide oben: heben oder nicht heben. Dann kannst du es hier ausprobieren.');
      auftrag(); };
    A.nachHafen = () => { if (A.offen === 'l2' && !R) neu(); };
    const los = () => { R = { t: 0, h: Z.hafen, ok: M.kranHebt(M.KISTE3T, Z.hafen) }; Z.lief = { ort: 'kran' }; A.lief = schritt; A.geheZu('l2'); aufl.innerHTML = ''; };
    const schritt = dt => { if (!R) return; R.t += dt; const k = H.kran, hub = R.ok ? cl((R.t - 1) / 3, 0, 1) * 2.6 : 0; const top = k.top;
      k.feder.visible = false; k.stuecke.forEach(s => s.visible = false); k.fracht.visible = false; k.schwer.visible = true; k.schwer.position.set(k.x, 1.1 + 0.16 + hub, k.z);
      const yH = 1.1 + 1.1 + 0.4 + hub + 0.2 + (R.ok ? 0 : 0.9);   /* Überlast: Der Haken hält oben an, das Seil trägt nichts */ k.haken.position.set(k.x, yH, k.z); A.seil(k.seil, [k.x, top, k.z], [k.x, yH + 0.1, k.z]);
      const an = !R.ok && R.t > 1 && Math.sin(R.t * 8) > 0; k.lampe.forEach(l => l.visible = an);
      /* Kraftbild am Schwerpunkt der Kiste (1 m ≙ 10 kN). Kann der Kran heben: Seilkraft gleich F_G. Bei Überlast stoppt er: Seil schlaff, der Boden trägt die Kiste. */
      if (Z.pfeile) { const F = M.kranLast(M.KISTE3T, R.h), sc = 1 / 10000, y = 1.26 + hub, x = k.x - 1.9, z = k.z + 1.3; A.massstab('Pfeillänge: 1 m ≙ 10 kN');
        A.pfeil('l2G', [x - 0.3, y, z], [0, -F * sc, 0], 'k', 'F_G = ' + mit(F / 1000, 1, 'kN'));
        if (R.ok) A.pfeil('l2S', [x + 0.3, y, z], [0, F * sc, 0], 'k', 'Seil zieht: ' + mit(F / 1000, 1, 'kN'));
        else A.pfeil('l2B', [x + 0.3, y, z], [0, F * sc, 0], 'k', 'Boden trägt: ' + mit(F / 1000, 1, 'kN')); }
      if (R.t > 5) ende(); };
    const ende = () => { const h = R.h, ok = R.ok; R = null; Z.lief = null; A.lief = null; H.kran.lampe.forEach(l => l.visible = false); a.versucht = 1; sichern();
      const F = M.kranLast(M.KISTE3T, h); aufl.innerHTML = '<h3 class="schritt">Auflösung im ' + M.HAFEN[h] + '</h3><div class="rech">F_G = ' + mit(M.KISTE3T, 0, 'kg') + ' · ' + mit(M.g(h), 2, 'N/kg') + ' = <b>' + mit(Math.round(F), 0, 'N') + '</b> ≈ ' + mit(F / 1000, 1, 'kN') + '<br>Grenze des Krans: ' + mit(M.KRAN_MAX / 1000, 0, 'kN') + ' → ' + (ok ? 'Der Kran hebt. Das Seil zieht so stark, wie die Kiste nach unten gezogen wird.' : 'Überlast. Der Kran stoppt, das Seil bleibt schlaff. Die Kiste bleibt am Boden: Der Boden trägt sie.') + '</div>';
      const falsch = a.heb[h] && (a.heb[h] === 'ja') !== ok; if (falsch) flou.say(MUT, 'sense', { ersetzt: 'lieferung' }); auftrag(); };
    const auftrag = () => { auf.innerHTML = ''; const fOk = M.HAEFEN.every(h => a['F_' + h + '_ok']), eOk = M.HAEFEN.every(h => a.heb[h] === (M.kranHebt(M.KISTE3T, h) ? 'ja' : 'nein'));
      ziele(div(auf, ''), [['Gewichtskraft in allen drei Häfen', fOk], ['Entscheiden: heben oder nicht', eOk], ['Höchstmasse auf der Erde', !!a.max_ok], ['Einmal ausprobieren', !!a.versucht]]);
      if (fOk && M.HAEFEN.every(h => a.heb[h]) && !eOk) div(auf, 'mini', 'Vergleiche jede Gewichtskraft mit ' + mit(M.KRAN_MAX / 1000, 0, 'kN') + '.');
      if (fOk && eOk && a.max_ok && a.versucht) erledigt('l2'); };
    this.weg = () => { if (R) { R = null; Z.lief = null; A.lief = null; } };
    neu(); return dt => {}; } };

  /* ================= Lieferung 3: Zubringer bremst mit Ladung, Bewertung ================= */
  const SICHT = [
    { t: 'Fahrplan', s: 'Mit 2 m/s statt ' + mit(M.V_ZUB, 0, 'm/s') + ' dauert jede Fahrt mehr als doppelt so lange. Lieferungen kommen später an.', g: 'Gewinner: niemand im Zeitplan', v: 'Verlierer: alle, die auf Fracht warten' },
    { t: 'Sicherheit', s: 'Der Anhalteweg sinkt auf etwa ' + mit(Math.round(M.anhalteweg('mond', M.V_LIMIT)), 0, 'm') + ' statt ' + mit(M.anhalteweg('mond'), 0, 'm') + '. Kisten und Menschen am Rand sind besser geschützt.', g: 'Gewinner: alle, die im Hafen arbeiten', v: 'Verlierer: Fahrerinnen und Fahrer, die schneller fertig sein wollen' },
    { t: 'Kosten', s: 'Es gibt weniger Schäden an Fracht und Fahrzeugen. Für dieselbe Menge Fracht braucht der Hafen aber mehr Zubringer.', g: 'Gewinner: Versicherung, Besitzer der Fracht', v: 'Verlierer: der Hafen muss mehr Fahrzeuge kaufen' }];
  const l3 = { titel: 'Lieferung 3 · Zubringer bremst', baue(el) { const a = S('l3'); a.sch = a.sch || { mond: null, mars: null, erde: null }; a.bw = a.bw || {}; if (a.ges == null) a.ges = true;
    el.innerHTML = '<div class="brief"><p class="br-k">Auftrag</p><p class="st-p">Ein Lastenzubringer fährt mit ' + mit(M.V_ZUB, 0, 'm/s') + '. Plötzlich rollt eine Kiste auf die Fahrbahn. Bis der Fahrer bremst, vergeht ' + mit(W('reaktion'), 0, 's') + '. Dann bremst er voll. Wie viel Abstand braucht er in jedem Hafen?</p></div>';
    const mess = div(el, ''), sch = div(el, ''), aufl = div(el, ''), lauf = div(el, ''), bew = div(el, ''), auf = div(el, ''); let R = null;
    const gemessen = () => M.HAEFEN.every(h => a['bw_' + h + '_ok']);
    const geschaetzt = () => M.HAEFEN.every(h => a.sch[h] != null);
    /* 1 Erst messen: Probebremsung ohne Hindernis, ab der Marke 0 am Messband. Den Bremsweg liest man am Band ab. */
    const baueMess = () => { mess.innerHTML = '<h3 class="schritt">Erst messen: Probebremsung</h3><p class="mini">Der Zubringer fährt mit ' + mit(M.V_ZUB, 0, 'm/s') + ' auf die Marke 0 zu und bremst dort sofort voll. Lies am Messband ab, wo er steht. Miss in allen drei Häfen.</p>';
      hafenWahl(mess, 'Hafen:'); const row = div(mess, 'row'); knopf(row, 'Probebremsung im ' + M.HAFEN[Z.hafen], probe);
      for (const h of M.HAEFEN) zahl(mess, { key: 'bw_' + h, sp: a, label: 'Bremsweg im ' + M.HAFEN[h] + ' =', einheit: 'm', d: 1, pruef: x => M.nahe(x, M.bremsweg(h), { abs: 0.6 }),
        ok: () => 'Abgelesen: etwa ' + mit(M.bremsweg(h), 1, 'm') + '.', no: () => a['probe_' + h] ? 'Schau noch einmal auf das Messband: Wo steht die Front des Zubringers?' : 'Mach zuerst eine Probebremsung im ' + M.HAFEN[h] + ' (Hafen oben wählen).', dann: () => { baueSch(); auftrag(); } }); };
    /* 2 Dann den Abstand wählen: Regler beginnen leer („?“), Auflösen erst, wenn alle drei gesetzt sind */
    const baueSch = () => { sch.innerHTML = '<h3 class="schritt">Dann rechnen und Abstand wählen</h3><p class="mini">Anhalteweg = Reaktionsweg + Bremsweg. Der Reaktionsweg ist der Weg in ' + mit(W('reaktion'), 0, 's') + ' ungebremster Fahrt.</p>';
      for (const h of M.HAEFEN) T.regler(sch, { id: 'l3-' + h, label: 'Abstand im ' + M.HAFEN[h], min: 0, max: 25, step: 0.5, wert: a.sch[h] ?? 0, text: v => a.sch[h] == null ? '?' : mit(v, 1, 'm'), fn: v => { a.sch[h] = v; sichern(); if (a.aufgeloest) zeigAufl(); else knopfAuf(); } });
      if (!a.aufgeloest) { const row = div(sch, 'row'); const b = knopf(row, 'Auflösen', () => { if (!geschaetzt() || !gemessen()) return; a.aufgeloest = 1; sichern(); zeigAufl(); baueSch(); baueLauf(); auftrag(); }); b.id = 'l3-auf'; knopfAuf(); } };
    const knopfAuf = () => { const b = sch.querySelector('#l3-auf'); if (!b) return; b.disabled = !geschaetzt() || !gemessen(); b.title = !gemessen() ? 'Erst die Bremswege messen' : !geschaetzt() ? 'Erst alle drei Abstände wählen' : ''; };
    /* Auflösung linear: Anhalteweg = Reaktionsweg + gemessener Bremsweg */
    const zeigAufl = () => { const rw = M.reaktionsweg(); aufl.innerHTML = '<h3 class="schritt">Auflösung</h3><div class="rech">Reaktionsweg: ' + mit(M.V_ZUB, 0, 'm/s') + ' · ' + mit(W('reaktion'), 0, 's') + ' = <b>' + mit(rw, 0, 'm') + '</b>. So weit fährt er ungebremst weiter.<br>Bremsweg: dein Messwert am Messband. Auf dem Mond drücken die Räder schwächer auf den Boden, deshalb bremsen sie schwächer.</div>'
      + '<table class="tab2"><tr><th>Hafen</th><th>Reaktionsweg + Bremsweg</th><th>Anhalteweg</th><th>dein Abstand</th></tr>' + M.HAEFEN.map(h => '<tr><td>' + M.NAME[h] + '</td><td>' + mit(rw, 0, 'm') + ' + ' + mit(M.bremsweg(h), 1, 'm') + '</td><td><b>' + mit(M.anhalteweg(h), 1, 'm') + '</b></td><td>' + mit(a.sch[h] ?? 0, 1, 'm') + ((a.sch[h] ?? 0) >= M.anhalteweg(h) ? ' reicht' : ' zu knapp') + '</td></tr>').join('') + '</table><p class="mini">Bremsweg und Anhalteweg sind Modellschätzungen (trockene Fahrbahn).</p>'; };
    const baueLauf = () => { lauf.innerHTML = ''; if (!a.aufgeloest) return; lauf.innerHTML = '<h3 class="schritt">Ausprobieren</h3>'; hafenWahl(lauf, 'Hafen:');
      div(lauf, 'wl', 'Ladung'); const tg = toggle(lauf, [['ja', 'gesichert (Gurte)'], ['nein', 'ungesichert']], a.ges ? 'ja' : 'nein', k => { a.ges = k === 'ja'; sichern(); tg.sync(k); }, 'Ladung');
      const row = div(lauf, 'row'); knopf(row, 'Los: mit deinem Abstand fahren', los); };
    const probe = () => { if (R) return; const h = Z.hafen; R = { t: -2, h, probe: true, ges: true, rutsch: 0, rv: 0 }; Z.lief = { ort: 'strasse' }; A.lief = schritt; A.geheZu('l3'); };
    const los = () => { if (R) return; const h = Z.hafen; R = { t: -1.5, h, d: a.sch[h] ?? 0, ges: a.ges, rutsch: 0, rv: 0 }; Z.lief = { ort: 'strasse' }; A.lief = schritt; A.geheZu('l3'); };
    const x0 = -16;
    const schritt = dt => { if (!R) return; R.t += dt; const zb = H.zub; let s, v;
      if (R.probe) { const av = M.bremsVerz(R.h); if (R.t < 0) { s = R.t * M.V_ZUB; v = M.V_ZUB; } else { const tb = Math.min(R.t, M.V_ZUB / av); s = M.V_ZUB * tb - 0.5 * av * tb * tb; v = Math.max(0, M.V_ZUB - av * tb); } zb.hind.visible = false; }
      else { if (R.t < 0) { s = R.t * M.V_ZUB; v = M.V_ZUB; } else { const b = M.bremsFahrt(R.h, R.t); s = b.s; v = b.v; }
        /* hält vor der Kiste oder berührt sie sanft (nichts passiert, keine Dramatik) */
        const smax = R.d - 0.2; if (s > smax) { s = smax; v = 0; R.beruehrt = true; } zb.hind.visible = true; zb.hind.position.set(x0 + R.d + 0.5, 0.6, STRASSE_Z - 1.6); }
      zb.g.position.x = x0 + s - 2.3;
      /* Ladung: gesichert bleibt sie, ungesichert rutscht sie beim Bremsen nach vorn (Trägheit) bis an die Kabine */
      const bremst = (R.probe ? R.t > 0 : R.t > W('reaktion')) && v > 0; zb.gurt.visible = R.ges; if (!R.ges && bremst) { R.rv += M.bremsVerz(R.h) * 0.55 * dt; } if (!R.ges && !bremst) R.rv = Math.max(0, R.rv - 3 * dt);
      R.rutsch = Math.min(0.9, R.rutsch + R.rv * dt); zb.ladung.position.x = -0.8 + R.rutsch;
      if (Z.pfeile && bremst) { const m = 300, F = m * M.bremsVerz(R.h); A.massstab('Pfeillänge: 1 m ≙ 1 kN'); if (R.ges) A.pfeil('l3G', [zb.g.position.x - 0.8, 3.2, zb.g.position.z + 1.3], [-F / 1000, 0, 0], 'k', 'Gurte halten die Ladung: ' + mit(F, 0, 'N')); }
      const tEnde = R.probe ? M.V_ZUB / M.bremsVerz(R.h) + 1.2 : Math.max(W('reaktion') + M.V_ZUB / M.bremsVerz(R.h), 1) + 1.5; if (R.t > tEnde) ende(); };
    const ende = () => { const r = R; R = null; Z.lief = null; A.lief = null; H.zub.gurt.visible = true; H.zub.ladung.position.x = -0.8;
      if (r.probe) { a['probe_' + r.h] = 1; sichern(); flou.say('Probebremsung im ' + M.HAFEN[r.h] + ': Lies am Messband ab, wo die Front des Zubringers steht, und trag den Bremsweg ein.', 'look', { ersetzt: 'lieferung' }); auftrag(); return; }
      a.gefahren = 1; if (!r.ges) a.ungesichert = 1; sichern();
      flou.say(r.beruehrt ? 'Der Zubringer hat die Kiste berührt: Der Abstand war für den ' + M.HAFEN[r.h] + ' zu knapp. ' + MUT : 'Rechtzeitig gestanden.' + (r.ges ? ' Die Gurte haben die Ladung gehalten.' : ' Die Ladung ist nach vorn gerutscht: Sie wollte weiterfahren. Das ist Trägheit.'), r.beruehrt ? 'sense' : 'cheer', { ersetzt: 'lieferung' }); baueBew(); auftrag(); };
    const baueBew = () => { bew.innerHTML = ''; if (!a.gefahren) return; bew.innerHTML = '<h3 class="schritt">Bewerten: Soll im Mondhafen ein Tempolimit von ' + mit(M.V_LIMIT, 0, 'm/s') + ' für Zubringer gelten?</h3>';
      const e = div(bew, 'ein', '<label for="l3-txt">Deine Meinung mit Begründung</label><textarea id="l3-txt" rows="3"></textarea>'); const ta = e.querySelector('textarea'); ta.value = a.text || ''; ta.oninput = () => { a.text = ta.value; sichern(); };
      const row = div(bew, 'row'); knopf(row, 'Drei Sichtweisen zeigen', () => { if ((a.text || '').trim().length < 15) { flou.say('Schreib zuerst deine eigene Meinung auf, mit einem Grund.', 'nod'); return; } a.sicht = 1; sichern(); baueBew(); auftrag(); }, 'btn soft');
      if (a.sicht) div(bew, '', '<ul class="sicht">' + SICHT.map(s => '<li><b>' + s.t + '</b>' + s.s + '<div class="gv"><span>' + s.g + '</span><span>' + s.v + '</span></div></li>').join('') + '</ul><p class="mini">Es gibt keine richtige Antwort. Wichtig ist, dass du die Folgen für alle Seiten bedenkst. Deine Meinung bleibt auf diesem Gerät gespeichert.</p>'); };
    const auftrag = () => { auf.innerHTML = ''; ziele(div(auf, ''), [['Bremsweg in drei Häfen messen (' + M.HAEFEN.filter(h => a['bw_' + h + '_ok']).length + ' von 3)', gemessen()], ['Abstand in drei Häfen wählen und auflösen', !!a.aufgeloest], ['Einmal fahren', !!a.gefahren], ['Ladung einmal ungesichert fahren', !!a.ungesichert], ['Tempolimit bewerten', !!a.sicht]]);
      if (gemessen() && a.aufgeloest && a.gefahren && a.ungesichert && a.sicht) { erledigt('l3'); div(auf, 'merk', 'Erledigt. Abstand schützt, weil der Zubringer erst nach dem Anhalteweg steht. Gurte schützen, weil die Ladung wegen ihrer Trägheit weiterrutschen will.'); } };
    A.nachHafen = () => { if (A.offen === 'l3' && !R) { baueMess(); baueLauf(); } };
    this.weg = () => { if (R) { R = null; Z.lief = null; A.lief = null; } H.zub.hind.visible = false; H.zub.g.position.x = 34; };   /* geparkt, nicht vor einem Ort */
    baueMess(); baueSch(); if (a.aufgeloest) zeigAufl(); baueLauf(); baueBew(); auftrag(); return dt => {}; } };

  return { l1, l2, l3 };
}
