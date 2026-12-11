/* Drei Häuser im Winter: Teil 2 (Schlagzeilen, eigene Schlagzeile, Briefkasten) und Teil 3 (Klimabilanz, Würfel, Vergleiche, Empfehlung).
   Alle Zahlen kommen aus modell.js und zahlen.js. Texte ohne Parteien und ohne Empfehlung; Wertungen beziehen sich auf die Schätzung, nie auf die Person. */
import { SZENARIEN, EIGEN } from './szenarien.js';
import { W } from './zahlen.js';

const el1 = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

/* Regler im Stil der Labore (sim.js macht daraus den Schieber mit Rasten) */
function regler(A, parent, o) {
  const d = el1('div', 'sl'); d.innerHTML = '<div class="slt"><label for="' + o.id + '">' + o.label + '</label><b id="' + o.id + '-w"></b></div><input type="range" id="' + o.id + '" min="' + o.min + '" max="' + o.max + '" step="' + o.step + '" value="' + o.wert + '" aria-label="' + (o.aria || o.label) + '">';
  parent.appendChild(d); const r = d.querySelector('input'), b = d.querySelector('b');
  const zeig = () => { b.textContent = o.zeig(+r.value); r.setAttribute('aria-valuetext', o.zeig(+r.value)); };
  r.addEventListener('input', () => { o.neu?.(+r.value); zeig(); }); zeig(); window.SIM?.reglerIn(d); return r;
}
const legende = '<p class="leg"><span><i class="k1"></i>Energie</span><span><i class="k2"></i>Netz</span><span><i class="k3"></i>CO2-Preis</span><span><i class="k4"></i>Steuern, Abgaben</span></p>';

/* ======================================================================= Teil 2 */
export function teil2(A, U) {
  const { Z, M, SP, sichern, flou, erledigt } = A; const { tabs, esc, frage } = U;
  const T = () => Object.fromEntries(M.HAEUSER.map(h => [h, M.soll(Z.raum[h].stufe)]));
  const rechen = lage => { const t = T(), K = M.alleKosten(M.LAGE0, t);
    return { f: M.fmt, vz: M.vz, d: M.wirkung(lage, t), kwhGas: K.gas.kwh, kwhWp: K.wp.kwh, Q: K.fw.Q, tDirekt: M.direktCo2(t.gas), gasB: M.preis('gas').energie,
      fwT0: M.bilanz('fw', 2026, M.LAGE0, t.fw), fwT1: M.bilanz('fw', 2026, lage, t.fw) }; };
  const setLage = lage => { Z.lage = { ...M.LAGE0, ...lage }; };
  SP.sz = SP.sz || {};
  const eur = v => M.vz(Math.round(v)) + ' €';
  const trefferN = () => SZENARIEN.filter(s => SP.sz[s.id]?.alle).length;
  const ZAHLW = ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];

  function zeitungListe(el, waehle) {
    el.appendChild(el1('p', 'st-p', ZAHLW[SZENARIEN.length].replace(/^./, c => c.toUpperCase()) + ' Schlagzeilen aus dem Kasten an der Laterne. Bei jeder gehst du in drei Schritten vor: <b>schätzen</b>, was sich für jede Familie im Jahr ändert, <b>begründen</b>, warum, und dann <b>auflösen</b> und mit dem Modell vergleichen.'));
    const ul = el1('ul', 'szl'); SZENARIEN.forEach((s, i) => { const st = SP.sz[s.id]; const li = el1('li');
      const b = el1('button', 'szb' + (st?.fertig ? ' ok' : ''), '<span class="szn">' + (i + 1) + '</span><span class="szt">' + esc(s.titel) + '<small>' + (st?.fertig ? 'aufgelöst' + (st.alle ? ' · Richtung bei allen getroffen' : '') : s.hinweis) + '</small></span>');
      b.type = 'button'; b.onclick = () => waehle(s); li.appendChild(b); ul.appendChild(li); }); el.appendChild(ul);
    el.appendChild(el1('p', 'mini', 'Auftrag 4: bei drei Schlagzeilen für alle drei Familien die Richtung treffen. Es zählt jeweils die erste Auflösung. Bisher: ' + Math.min(trefferN(), 3) + ' von 3.'));
  }

  function zeitungDetail(el, s, zurueck) {
    setLage({}); A.preisAuffrischen?.();
    const st = SP.sz[s.id] || (SP.sz[s.id] = { s: { gas: null, fw: null, wp: null }, k: null });
    const z = el1('div', 'zt'); z.innerHTML = '<span class="zt-k">Stadtanzeiger · ' + esc(s.hinweis) + '</span><b>' + esc(s.titel) + '</b>'; el.appendChild(z);
    /* 1 Schätzen */
    el.appendChild(el1('h3', 'schritt', '1 · Schätzen'));
    el.appendChild(el1('p', 'st-p', 'Wie ändern sich die Heizkosten im Jahr? Schieb für jede Familie den Marker. Heute: Aydın ' + M.fmt(M.kosten('gas', M.LAGE0, T().gas).gesamt) + ' €, Petersen ' + M.fmt(M.kosten('fw', M.LAGE0, T().fw).gesamt) + ' €, Nowak ' + M.fmt(M.kosten('wp', M.LAGE0, T().wp).gesamt) + ' €.'));
    /* Marker starten ohne Wert („noch nicht geschätzt“); Skala −200 … +300 € mit Marken */
    const SK = [-200, 300], marken = '<div class="skm" aria-hidden="true">' + [-200, -100, 0, 100, 200, 300].map(v => '<span style="left:' + ((v - SK[0]) / (SK[1] - SK[0]) * 100).toFixed(1) + '%">' + (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '</span>').join('') + '</div>';
    const regl = {}; M.HAEUSER.forEach(h => { regl[h] = regler(A, el, { id: 'sz-' + h, label: M.FAMILIE[h] + ' (' + M.HEIZUNG[h] + ')', min: SK[0], max: SK[1], step: 5, wert: st.s[h] ?? 0, aria: 'Schätzung ' + M.FAMILIE[h] + ' in Euro pro Jahr',
      zeig: v => st.s[h] == null ? 'noch nicht geschätzt' : (v === 0 ? '±0' : M.vz(v)) + ' € im Jahr', neu: v => { st.s[h] = v; sichern(); bereit(); } });
      regl[h].closest('.sl').insertAdjacentHTML('beforeend', marken); });
    { const K0 = M.alleKosten(M.LAGE0, T()), d = el1('details', 'vt-auf');
      d.innerHTML = '<summary>Rechenhilfe</summary><p class="st-p">1 ct je kWh mehr (mit Mehrwertsteuer) bedeutet im Jahr: Aydın etwa ' + M.fmt(K0.gas.kwh / 100) + ' €, Petersen etwa ' + M.fmt(K0.fw.kwh / 100) + ' €, Nowak etwa ' + M.fmt(K0.wp.kwh / 100) + ' €. Der Unterschied kommt von den Kilowattstunden, die jede Familie kauft.</p>'; el.appendChild(d); }
    /* 2 Begründen */
    el.appendChild(el1('h3', 'schritt', '2 · Begründen'));
    const kb = el1('div', 'kett'); kb.setAttribute('role', 'radiogroup'); kb.setAttribute('aria-label', 'Welche Wirkungskette passt?');
    s.ketten.forEach((t, i) => { const b = el1('button', 'fq-o' + (st.k === i ? ' gew' : ''), esc(t)); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', st.k === i);
      b.onclick = () => { st.k = i; sichern(); kb.querySelectorAll('button').forEach((x, j) => { x.classList.toggle('gew', j === i); x.setAttribute('aria-checked', j === i); }); bereit(); }; kb.appendChild(b); });
    el.appendChild(el1('p', 'mini', 'Welche Kette erklärt am besten, was passiert?')); el.appendChild(kb);
    const los = el1('button', 'btn', 'Auflösen'); los.type = 'button'; el.appendChild(los); const losH = el1('p', 'mini'); el.appendChild(losH);
    function bereit() { const offen = M.HAEUSER.filter(h => st.s[h] == null).length; los.disabled = offen > 0 || st.k == null;
      losH.textContent = los.disabled ? 'Auflösen geht, wenn du für alle drei Familien geschätzt und eine Kette gewählt hast.' : ''; }
    bereit();
    const erg = el1('div', 'aufl'); erg.setAttribute('aria-live', 'polite'); el.appendChild(erg);
    const zur = el1('button', 'btn soft', '← Alle Schlagzeilen'); zur.type = 'button'; zur.style.marginTop = '10px'; zur.onclick = zurueck; el.appendChild(zur);
    los.onclick = () => aufloesen();
    if (st.fertig) aufloesen(true);

    function aufloesen(still) {
      const r = rechen(s.lage); setLage(s.lage); if (!still) A.geheZu?.('strasse');
      const zeilen = M.HAEUSER.map(h => { const b = M.bewerte(st.s[h], r.d[h]); return { h, b }; });
      const alle = zeilen.every(z => z.b.richtung); if (!st.fertig) st.alle = alle; st.fertig = 1; sichern(); if (!still) A.preisHinweis?.(s.lage);
      const kOk = st.k === s.richtig;
      erg.innerHTML = '<h3 class="schritt">3 · Auflösen</h3><p class="mini">Die Preisschilder über den Häusern rechnen jetzt mit dieser Lage.</p>'
        + '<table class="vt"><thead><tr><th>Familie</th><th>Deine Schätzung</th><th>Modell</th></tr></thead><tbody>'
        + zeilen.map(({ h, b }) => '<tr><td>' + M.FAMILIE[h].replace('Familie ', '') + '</td><td>' + (st.s[h] === 0 ? '±0 €' : eur(st.s[h])) + '</td><td><b>' + (Math.abs(r.d[h]) < 0.5 ? '±0 €' : eur(r.d[h])) + '</b></td></tr>'
          + '<tr class="vt-w"><td colspan="3">' + (b.richtung ? 'Richtung getroffen' : 'Richtung: Das Modell geht ' + (M.richtung(r.d[h]) > 0 ? 'nach oben' : M.richtung(r.d[h]) < 0 ? 'nach unten' : 'kaum weg von null')) + ' · '
          + (b.groesse ? 'Größenordnung getroffen' : 'Größenordnung: ' + M.fmt(Math.abs(st.s[h] - r.d[h])) + ' € Abstand') + '</td></tr>').join('') + '</tbody></table>'
        + '<p class="st-p">' + (kOk ? 'Deine Begründung ist auch die Kette im Modell:' : 'Im Modell läuft die Kette so:') + ' <i>' + esc(s.ketten[s.richtig]) + '</i></p>'
        + '<ol class="ket3"><li><b>Schlagzeile</b>' + esc(s.schritte(r)[0]) + '</li><li><b>Preisbestandteil</b>' + esc(s.schritte(r)[1]) + '</li><li><b>Rechnung</b>' + esc(s.schritte(r)[2]) + '</li></ol>'
        + (s.id === 's2' ? '<p class="mini">Die Werte für Fernwärme und Strom sind Modellschätzungen.</p>' : '');
      /* 4 Bewerten: erst die eigene Meinung, dann mehrere Sichtweisen (keine einzige richtige Antwort) */
      SP.bew = SP.bew || {}; const bw = el1('div', 'ein bew');
      bw.innerHTML = '<h3 class="schritt">4 · Bewerten</h3><label for="bw-t">' + esc(s.frage) + ' Deine Meinung:</label><textarea id="bw-t" rows="3"></textarea>'
        + '<button type="button" class="btn soft" id="bw-los">Sichtweisen zeigen</button><div id="bw-s" hidden><p class="st-p">Darüber wird gestritten. Hier stehen Sichtweisen, die man oft hört:</p><ul class="zl">'
        + s.sichten.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul><p class="mini">Eine einzige richtige Antwort gibt es hier nicht. Welche Sichtweise ist deiner am nächsten, und welche Begründung fehlt dir noch?</p></div>';
      erg.appendChild(bw); const ta = bw.querySelector('textarea'), sv = bw.querySelector('#bw-s'); ta.value = SP.bew[s.id] || ''; ta.oninput = () => { SP.bew[s.id] = ta.value; sichern(); };
      if (SP.bew[s.id + '_z']) sv.hidden = false;
      bw.querySelector('#bw-los').onclick = () => { if (ta.value.trim().split(/\s+/).length < 3) { flou.say('Schreib zuerst deine eigene Meinung, ein Satz reicht. Dann vergleichst du mit anderen Sichtweisen.', 'nod'); ta.focus(); return; } sv.hidden = false; SP.bew[s.id + '_z'] = 1; sichern(); };
      if (!still) {
        setTimeout(() => erg.scrollIntoView({ block: 'start', behavior: A.RM ? 'auto' : 'smooth' }), 60);
        const n = zeilen.filter(z => z.b.richtung).length;
        flou.say((kOk ? 'Du hast deine Schätzung mit der passenden Kette begründet. ' : 'Du hast erst geschätzt und dann eine Kette gewählt, so lässt sich prüfen, wo das Modell anders denkt. ')
          + (n === 3 ? 'Die Richtung stimmt bei allen drei Familien.' : 'Bei ' + n + ' von 3 Familien stimmt die Richtung. Schau dir an, welcher Preisbestandteil sich bewegt.'), n === 3 ? 'cheer' : 'nod');
        if (trefferN() >= 3) erledigt('schaetzen');
      }
    }
  }

  function eigene(el) {
    const gp = W('gasPreis'), g0 = gp - M.gasCo2ct(W('co2Preis'));
    const E = SP.eigen || (SP.eigen = { co2: W('co2Preis'), gas: Math.round(g0 * 10) / 10, wp: W('wpStrom'), t: '', g: '', v: '' });
    el.appendChild(el1('p', 'st-p', 'Stell selbst eine Lage ein. Die Preisschilder über den Häusern rechnen mit. Die Fernwärme folgt dem Gaspreis etwa zur Hälfte.'));
    const lage = () => ({ co2: E.co2, gasOhneCo2: Math.abs(E.gas - g0) < 0.06 ? null : E.gas, wpPreis: Math.abs(E.wp - W('wpStrom')) < 0.06 ? null : E.wp });
    const tab = el1('div', 'egk'); const neu = () => { setLage(lage()); sichern(); const K = M.alleKosten(Z.lage, T()), K0 = M.alleKosten(M.LAGE0, T());
      tab.innerHTML = M.HAEUSER.map(h => '<div><span>' + M.FAMILIE[h].replace('Familie ', '') + '</span><b>' + M.fmt(K[h].gesamt) + ' €</b><small>' + (Math.abs(K[h].gesamt - K0[h].gesamt) < 0.5 ? 'wie 2026' : eur(K[h].gesamt - K0[h].gesamt)) + '</small></div>').join('');
      if (Math.abs(K.gas.gesamt - K.wp.gesamt) < 15) erledigt('gleich'); };
    regler(A, el, { id: 'eg-co2', label: 'CO2-Preis', min: EIGEN.co2[0], max: EIGEN.co2[1], step: EIGEN.co2[2], wert: E.co2, zeig: v => M.fmt(v) + ' € je Tonne', neu: v => { E.co2 = v; E.bewegt = 1; neu(); } });
    regler(A, el, { id: 'eg-gas', label: 'Gaspreis ohne CO2-Preis', min: EIGEN.gas[0], max: EIGEN.gas[1], step: EIGEN.gas[2], wert: E.gas, zeig: v => M.fmt(v, 1) + ' ct je kWh', neu: v => { E.gas = v; E.bewegt = 1; neu(); } });
    regler(A, el, { id: 'eg-wp', label: 'Strompreis für Wärmepumpen', min: EIGEN.wp[0], max: EIGEN.wp[1], step: EIGEN.wp[2], wert: E.wp, zeig: v => M.fmt(v, 1) + ' ct je kWh', neu: v => { E.wp = v; E.bewegt = 1; neu(); } });
    el.appendChild(tab); neu();
    el.appendChild(el1('p', 'mini', 'Auftrag 5: Finde eine Lage, in der Gas und Wärmepumpe gleich viel kosten (auf 15 € genau).'));
    const f = el1('div', 'ein'); f.innerHTML = '<label for="eg-t">Deine Schlagzeile</label><input id="eg-t" type="text" maxlength="140" autocomplete="off">'
      + '<label for="eg-g">Wer gewinnt?</label><textarea id="eg-g" rows="2"></textarea><label for="eg-v">Wer verliert?</label><textarea id="eg-v" rows="2"></textarea>'
      + '<p class="mini">Bleibt nur auf diesem Gerät gespeichert und wird nicht übertragen.</p>'; el.appendChild(f);
    const [it, ig, iv] = ['#eg-t', '#eg-g', '#eg-v'].map(q => f.querySelector(q)); it.value = E.t; ig.value = E.g; iv.value = E.v;
    const w2 = t => t.trim().split(/\s+/).filter(w => /[a-zäöüß]{2,}/i.test(w)).length >= 2;
    const pruef = () => { E.t = it.value; E.g = ig.value; E.v = iv.value; sichern(); if (E.bewegt && w2(E.t) && w2(E.g) && w2(E.v)) erledigt('eigene'); };
    [it, ig, iv].forEach(x => x.addEventListener('input', pruef));
    const z = el1('button', 'btn soft', 'Zurück zur Lage 2026'); z.type = 'button'; z.style.marginTop = '8px'; z.onclick = () => { setLage({}); flou.say('Alle Preise stehen wieder auf der Lage von 2026.'); }; el.appendChild(z);
  }

  return {
    zeitung: { titel: 'Zeitungskasten', weg() { setLage({}); }, baue(el) {
      const abw = M.HAEUSER.filter(h => Z.raum[h].stufe !== 3);
      if (abw.length) { const K = M.alleKosten(M.LAGE0, T()), K3 = M.alleKosten(M.LAGE0, 20), mehr = M.HAEUSER.reduce((a, h) => a + K[h].gesamt - K3[h].gesamt, 0);
        const d = el1('div', 'merk'); d.innerHTML = 'Eure Heizungen stehen noch nicht alle auf Stufe 3 (20 °C). Zusammen kostet das im Jahr ' + M.fmt(Math.abs(mehr)) + ' € ' + (mehr >= 0 ? 'mehr' : 'weniger') + '. Für die Schlagzeilen ist es besser, wenn alle dieselbe Ausgangslage haben. <div class="row"><button type="button" class="btn soft">Alle auf 20 °C stellen</button></div>';
        d.querySelector('button').onclick = () => { M.HAEUSER.forEach(h => A.stufe?.(h, 3, true)); d.remove(); flou.say('Alle drei Thermostate stehen auf Stufe 3. Jetzt rechnen die Schlagzeilen mit 20 °C in jeder Wohnung.', 'nod'); }; el.appendChild(d); }
      el.insertAdjacentHTML('beforeend', '<p class="mini">Nur laufende Kosten: Energie, Netz, CO2-Preis, Steuern und Abgaben. Kauf und Einbau der Heizung sind nicht dabei. Gerechnet für die Temperaturen, die in den Wohnungen eingestellt sind.</p>' + legende);
      tabs(el, [['sz', 'Schlagzeilen'], ['eigen', 'Eigene Schlagzeile']], 'sz', (k, inh) => {
        if (k === 'eigen') return eigene(inh);
        const liste = () => { inh.innerHTML = ''; setLage({}); zeitungListe(inh, s => { inh.innerHTML = ''; zeitungDetail(inh, s, liste); document.getElementById('ui-in').scrollTop = 0; }); };
        liste(); }); } },
    brief: { titel: 'Briefkasten: Heizkostenabrechnung', baue(el) {
      const t = T(), K = M.kosten('gas', Z.lage, t.gas), C = M.co2Aufteilung(Z.lage, t.gas);
      el.appendChild(el1('p', 'st-p', 'Alle drei Familien wohnen zur Miete. Welche Heizung im Haus steckt, entscheidet die Vermieterin oder der Vermieter. Den CO2-Preis für Gas teilen sich beide Seiten nach einem Stufenmodell: Je mehr CO2 ein Haus je Quadratmeter Wohnfläche ausstößt, desto größer ist der Anteil der Vermieterseite.'));
      const b = el1('div', 'brief'); b.innerHTML = '<p class="br-k">Heizkostenabrechnung 2026 · Nr. 12 · Familie Aydın</p>'
        + '<table class="vt"><tbody>'
        + [['Energie (Gas)', K.teile.energie], ['Netz', K.teile.netz], ['CO2-Preis', K.teile.co2], ['Steuern und Abgaben', K.teile.steuern]].map(([n, v]) => '<tr><td>' + n + '</td><td class="r">' + M.fmt(v) + ' €</td></tr>').join('')
        + '<tr class="sum"><td>Summe</td><td class="r">' + M.fmt(K.gesamt) + ' €</td></tr></tbody></table>'
        + '<p class="br-k">Aufteilung des CO2-Preises</p>'
        + '<p class="st-p">Das Haus stößt im Modell ' + M.fmt(C.proM2, 1) + ' kg CO2 je m² und Jahr aus. Damit liegt es in der Stufe, in der die Vermieterseite ' + C.vermieter + ' % trägt und die Mieterseite ' + C.mieter + ' %.</p>'
        + '<div class="split"><i style="width:' + C.mieter + '%">Mieterin, Mieter ' + C.mieter + ' %</i><i style="width:' + C.vermieter + '%"></i></div>'
        + '<p class="st-p">Von ' + M.fmt(K.teile.co2) + ' € CO2-Preis zahlt Familie Aydın ' + M.fmt(C.euroMieter) + ' €, die Vermieterseite ' + M.fmt(C.euroVermieter) + ' €.</p>';
      el.appendChild(b);
      el.appendChild(el1('p', 'st-p', 'Bei Fernwärme und Strom steckt der CO2-Preis der Kraftwerke schon im Preis: Sie zahlen im Markt für Kraftwerke und Industrie.'));
      frage(el, { q: 'Warum trägt Familie Aydın den größten Teil des CO2-Preises selbst?', o: ['Weil das Haus gut gedämmt ist und wenig CO2 je Quadratmeter ausstößt. Dann ist der Anteil der Vermieterseite klein.', 'Weil Mieter immer alles zahlen müssen.', 'Weil Gas kein CO2 ausstößt.'], r: 0,
        fb: ['Genau. Das Stufenmodell soll dort die Vermieterseite stärker beteiligen, wo schlecht gedämmt ist, denn sie entscheidet über Dämmung und Heizung.', 'Nicht ganz: Es gibt ein Stufenmodell. In schlecht gedämmten Häusern trägt die Vermieterseite bis zu 95 %.', 'Erdgas setzt beim Verbrennen CO2 frei, hier etwa ' + M.fmt(C.kg) + ' kg im Jahr.'] });
      el.appendChild(el1('p', 'mini', 'Rechnung mit der Lage, die gerade eingestellt ist. Grundlage: Kohlendioxidkostenaufteilungsgesetz, siehe „Woher die Zahlen kommen“.')); } } };
}

/* ======================================================================= Teil 3 */
export function teil3(A, U) {
  const { Z, M, SP, sichern, flou, erledigt } = A; const { tabs, esc, frage } = U;
  const T = () => Object.fromEntries(M.HAEUSER.map(h => [h, M.soll(Z.raum[h].stufe)]));
  const B = () => M.alleBilanzen(Z.jahr, Z.lage, T());
  const FARBE = { gas: '#a8763e', fw: '#d63e3e', wp: '#ff9f1c' };

  function bilanzTab(el) {
    el.appendChild(el1('p', 'st-p', 'Wie viel CO2 entsteht im Jahr, damit es bei einer Familie warm ist? Gezählt wird alles, auch Förderung, Transport und Lecks bis zum Haus (Vorketten), umgerechnet in CO2-Äquivalente.'));
    const tg = el1('div', 'toggle st-tabs'); tg.setAttribute('role', 'tablist'); tg.innerHTML = M.JAHRE.map(j => '<button type="button" data-j="' + j + '">' + j + '</button>').join(''); el.appendChild(tg);
    const hin = el1('p', 'mini'); el.appendChild(hin);
    /* Zuerst ordnen (Vermutung), dann erscheinen Balken und Würfel als Auflösung */
    const vorher = el1('div'); el.appendChild(vorher);
    const bars = el1('div', 'bal'); el.appendChild(bars);
    const co2 = el1('button', 'btn soft', ''); co2.type = 'button'; el.appendChild(co2);
    const zeigBalken = an => { bars.hidden = co2.hidden = tg.hidden = hin.hidden = !an; };
    const zeig = () => { tg.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.j === Z.jahr));
      hin.textContent = Z.jahr === 2026 ? 'Stand 2026 (Strommix: Wert für 2025).' : 'Wenn die gesetzlichen Ziele erreicht werden. Ziele sind keine Garantie.';
      const b = B(), mx = Math.max(1.9, ...Object.values(b));
      /* Spanne der Fernwärme je nach Netz: erneuerbar bis Kohle-KWK (gleiche Wärmemenge) */
      const fwE = b.fw / M.faktor('fw', Z.jahr, Z.lage), sp0 = fwE * W('efFwEE'), sp1 = fwE * W('efFwKohle');
      bars.innerHTML = '<p class="mini">Farbe = Energieträger des Hauses.</p>' + M.HAEUSER.map(h => '<div class="bz"><span>' + M.FAMILIE[h].replace('Familie ', '') + ' · ' + M.HEIZUNG[h] + '</span><div><i style="width:' + (b[h] / mx * 100).toFixed(1) + '%;background:' + FARBE[h] + '"></i>'
        + (h === 'fw' ? '<s class="spn" style="left:' + (sp0 / mx * 100).toFixed(1) + '%;width:' + ((sp1 - sp0) / mx * 100).toFixed(1) + '%"></s>' : '') + '<b>' + M.fmt(b[h], 2) + ' t</b></div></div>').join('')
        + '<p class="mini">Strich bei der Fernwärme: je nach Netz ' + M.fmt(sp0, 1) + ' t (erneuerbar) bis ' + M.fmt(sp1, 1) + ' t (Kohle). Mit Kohle liegt die Fernwärme über der Gastherme. Das Modellnetz rechnet mit Erdgas.</p>';
      co2.textContent = Z.co2 ? 'CO2 ausblenden' : 'CO2 sichtbar machen (Würfel über den Häusern)'; };
    tg.onclick = e => { const b = e.target.closest('button'); if (!b) return; Z.jahr = +b.dataset.j; zeig(); };
    co2.onclick = () => { document.getElementById('b-co2').click(); zeig(); if (Z.co2) A.geheZu?.('klima'); };
    zeig();
    el.appendChild(el1('p', 'merk', 'Für den CO2-Preis in Teil 2 zählt nur das CO2, das beim Verbrennen im Haus entsteht (' + M.fmt(W('gasDirekt')) + ' g je kWh Gas). Fürs Klima zählt alles, auch die Vorketten (' + M.fmt(W('efGas')) + ' g je kWh).'));
    /* Auftrag 7: ordnen, zuerst als Vermutung ohne Balken */
    const ordK = el1('div'); (SP.ordVers ? el : vorher).appendChild(ordK);
    ordK.appendChild(el1('h3', 'schritt', 'Ordnen'));
    ordK.appendChild(el1('p', 'st-p', SP.ordVers ? 'Tipp die Häuser der Reihe nach an: zuerst das mit der größten Klimabilanz.' : 'Bevor du Zahlen siehst: Welches Haus verursacht wohl am meisten CO2? Tipp die Häuser der Reihe nach an, zuerst das mit der größten Klimabilanz.'));
    const ord = el1('div', 'ord'); const wahl = []; ordK.appendChild(ord); const ofb = el1('p', 'fq-fb'); ofb.setAttribute('aria-live', 'polite'); ordK.appendChild(ofb);
    const male = () => { ord.innerHTML = ''; M.HAEUSER.forEach(h => { const i = wahl.indexOf(h); const b = el1('button', 'vn-w-b' + (i >= 0 ? ' on' : ''), (i >= 0 ? (i + 1) + '. ' : '') + M.NAME[h] + ' · ' + M.HEIZUNG[h]); b.type = 'button';
      b.onclick = () => { if (i >= 0) wahl.splice(i, 1); else wahl.push(h); male(); if (wahl.length === 3) pruefe(); }; ord.appendChild(b); }); };
    const pruefe = () => { const b = B(); const soll = [...M.HAEUSER].sort((x, y) => b[y] - b[x]); const ok = soll.every((h, i) => wahl[i] === h);
      if (!SP.ordVers) { SP.ordVers = 1; sichern(); zeigBalken(true); zeig();
        flou.say('Du hattest ' + M.NAME[wahl[0]] + ' vorn. ' + (ok ? 'Das passt zum Modell. ' : 'Das Modell sieht ' + M.NAME[soll[0]] + ' vorn. ') + 'Überrascht dich etwas? Die Fernwärme liegt zwischen Gas und Wärmepumpe, weil das Kraftwerk Gas verbrennt, aber Strom und Wärme zugleich macht.', 'look'); }
      ofb.className = 'fq-fb ' + (ok ? 'r' : 'f');
      ofb.textContent = ok ? (SP.wuerfelGesehen ? 'Die Reihenfolge passt zu den Würfeln: ' + soll.map(h => M.NAME[h]).join(', ') + '.' : 'Die Reihenfolge passt. Prüf sie jetzt mit den Würfeln: Schalte „CO2 sichtbar“ ein.')
        : 'Das Modell ordnet anders. Vergleiche die Würfel über den Häusern und versuch es noch einmal (tipp ein Haus an, um es aus der Liste zu nehmen).';
      if (ok) { SP.ordnungOk = 1; sichern(); if (SP.wuerfelGesehen) erledigt('ordnen'); } };
    male(); zeigBalken(!!SP.ordVers);
    /* Auftrag 8: das Jahr */
    el.appendChild(el1('h3', 'schritt', 'Über die Zeit'));
    const jh = M.jahrHalb(Z.lage);
    frage(el, { q: 'Schalte die Jahre durch: Ab welchem Jahr stößt die Fernwärme deutlich weniger aus als die Gastherme, also weniger als die Hälfte?', o: M.JAHRE.map(String), r: M.JAHRE.indexOf(jh),
      fb: M.JAHRE.map(j => j === jh ? 'Richtig. Gas bleibt bei ' + M.fmt(W('efGas')) + ' g je kWh, weil Erdgas Erdgas bleibt. Die Fernwärme ändert, woher ihre Wärme kommt: mehr Abwärme, Großwärmepumpen und erneuerbare Quellen.' : (j < jh ? 'In ' + j + ' ist die Fernwärme noch nicht unter der Hälfte. Vergleiche die Balken.' : 'In ' + j + ' stimmt es auch, aber es geht schon früher.')) }, () => erledigt('jahr'));
  }

  function vergleichTab(el) {
    el.appendChild(el1('p', 'st-p', 'Was bedeutet eine Tonne CO2? Drei Vergleiche, je Familie und Jahr. Die Familien bestehen im Modell aus ' + W('personen') + ' Personen.'));
    const tf = el1('div', 'toggle st-tabs'); tf.innerHTML = M.HAEUSER.map(h => '<button type="button" data-h="' + h + '">' + M.FAMILIE[h].replace('Familie ', '') + '</button>').join(''); el.appendChild(tf);
    const inh = el1('div', 'vgl'); el.appendChild(inh); let h = SP.vglH || 'gas', s = 0;
    const leiste = el1('div', 'row'); const vor = el1('button', 'btn soft', '← zurück'), nach = el1('button', 'btn soft', 'weiter →'); vor.type = nach.type = 'button'; leiste.append(vor, nach); el.appendChild(leiste);
    const zeig = () => { tf.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.h === h)); const t = B()[h];
      const kopf = '<p class="vgl-k">' + M.FAMILIE[h] + ' · ' + Z.jahr + ' · ' + M.fmt(t, 2) + ' t CO2-Äq.</p>';
      if (s === 0) { const n = M.fluege(t), ganz = Math.floor(n), rest = n - ganz; let sv = '';
        for (let i = 0; i < Math.ceil(n); i++) sv += '<rect x="' + (4 + (i % 6) * 52) + '" y="' + (6 + Math.floor(i / 6) * 34) + '" width="' + (46 * (i < ganz ? 1 : rest)).toFixed(1) + '" height="26" rx="8" fill="#4a97f2"/>';
        inh.innerHTML = kopf + '<p class="st-p">Ein Flug von Deutschland auf die Kanaren und zurück: etwa ' + M.fmt(W('flug'), 1) + ' t pro Person. Das Heizen eines Jahres entspricht <b>' + M.fmt(n, 1) + ' solchen Flügen</b>.</p>'
          + '<svg class="st-svg" viewBox="0 0 320 ' + (12 + Math.ceil(Math.max(1, n) / 6) * 34) + '" role="img" aria-label="' + M.fmt(n, 1) + ' Flüge als Balken">' + sv + '</svg><p class="mini">Ein Balken steht für einen Flug hin und zurück, für eine Person.</p>'; }
      else if (s === 1) { const m2 = M.eisflaeche(t), wz = W('wohnzimmer'), k = 140 / Math.sqrt(Math.max(m2, wz)), a = Math.sqrt(m2) * k, b = Math.sqrt(wz) * k;
        inh.innerHTML = kopf + '<p class="st-p">Je Tonne CO2 schmelzen im Sommer etwa ' + M.fmt(W('eis')) + ' m² arktisches Meereis. Für dieses Jahr Heizen: <b>' + M.fmt(m2, 1) + ' m² Eis</b>. Daneben das Wohnzimmer im Modell (' + M.fmt(wz) + ' m²).</p>'
          + '<svg class="st-svg" viewBox="0 0 320 160" role="img" aria-label="Eisfläche ' + M.fmt(m2, 1) + ' Quadratmeter neben Wohnzimmer ' + M.fmt(wz) + ' Quadratmeter">'
          + '<rect x="10" y="' + (150 - a) + '" width="' + a + '" height="' + a + '" rx="4" fill="#eef3fb" stroke="#4a97f2" stroke-width="2"/><text x="' + (10 + a / 2) + '" y="' + (150 - a / 2 + 5) + '" text-anchor="middle" class="bt">Eis</text>'
          + '<rect x="' + (30 + a) + '" y="' + (150 - b) + '" width="' + b + '" height="' + b + '" rx="4" fill="#fbb98e" stroke="#3f3c38" stroke-width="2"/><text x="' + (30 + a + b / 2) + '" y="' + (150 - b / 2 + 5) + '" text-anchor="middle" class="bt">Wohnzimmer</text></svg>'; }
      else { const p = t / W('personen'), wo = W('fussWohnen'), fu = W('fussabdruck');
        inh.innerHTML = kopf + '<p class="st-p">Pro Person sind das <b>' + M.fmt(p, 2) + ' t</b> im Jahr. Im Durchschnitt verursacht ein Mensch in Deutschland ' + M.fmt(fu, 1) + ' t, davon ' + M.fmt(wo, 1) + ' t fürs Wohnen.</p>'
          + '<div class="bal"><div class="bz"><span>Durchschnitt, alles</span><div><i style="width:100%;background:#9a948c"></i><b>' + M.fmt(fu, 1) + ' t</b></div></div>'
          + '<div class="bz"><span>Durchschnitt, Wohnen</span><div><i style="width:' + (wo / fu * 100).toFixed(1) + '%;background:#77716a"></i><b>' + M.fmt(wo, 1) + ' t</b></div></div>'
          + '<div class="bz"><span>Heizen hier, je Person</span><div><i style="width:' + (p / fu * 100).toFixed(1) + '%;background:' + FARBE[h] + '"></i><b>' + M.fmt(p, 2) + ' t</b></div></div></div>'
          + '<p class="mini">Das sind ' + M.fmt(M.anteilWohnen(t) * 100) + ' % des durchschnittlichen Wohnanteils und ' + M.fmt(M.anteilFuss(t) * 100) + ' % des ganzen Fußabdrucks.</p>'; }
      vor.disabled = s === 0; nach.disabled = s === 2; };
    tf.onclick = e => { const b = e.target.closest('button'); if (b) { h = b.dataset.h; SP.vglH = h; zeig(); } };
    vor.onclick = () => { s = Math.max(0, s - 1); zeig(); }; nach.onclick = () => { s = Math.min(2, s + 1); zeig(); };
    zeig(); return () => {};
  }

  function empfehlungTab(el) {
    const E = SP.empf || (SP.empf = { h: '', wahl: '', tech: '', kost: '', klima: '', frei: '' });
    el.appendChild(el1('p', 'st-p', 'Die Hausversammlung eines der drei Häuser stimmt ab, wie das Haus künftig heizt. Schreib der Familie, wofür sie stimmen soll, und begründe aus drei Blickwinkeln. Es gibt keine richtige Wahl, es zählt die Begründung.'));
    const f = el1('div', 'ein'); f.innerHTML = '<label for="em-h">Für Familie …</label><select id="em-h"><option value="">bitte wählen</option>' + M.HAEUSER.map(h => '<option value="' + h + '">' + M.FAMILIE[h] + ' (' + M.NAME[h] + ', heute ' + M.HEIZUNG[h] + ')</option>').join('') + '</select>'
      + '<label for="em-w">Ich empfehle …</label><select id="em-w"><option value="">bitte wählen</option><option value="bleiben">bei der Heizung bleiben</option><option value="gas">wechseln zu Gas</option><option value="fw">wechseln zu Fernwärme</option><option value="wp">wechseln zur Wärmepumpe</option></select>'
      + '<label for="em-t">Technik: Wie kommt die Wärme ins Zimmer, was braucht die Heizung?</label><textarea id="em-t" rows="2"></textarea>'
      + '<label for="em-k">Kosten: Was zahlt die Familie, und wovon hängt es ab?</label><textarea id="em-k" rows="2"></textarea>'
      + '<label for="em-c">Klima: Wie viel CO2 entsteht, und wie ändert sich das?</label><textarea id="em-c" rows="2"></textarea>'
      + '<label for="em-f">Was du sonst noch sagen willst</label><textarea id="em-f" rows="2"></textarea><p class="mini">Bleibt nur auf diesem Gerät gespeichert und wird nicht übertragen.</p>';
    el.appendChild(f); const q = s => f.querySelector(s); const fe = { h: q('#em-h'), wahl: q('#em-w'), tech: q('#em-t'), kost: q('#em-k'), klima: q('#em-c'), frei: q('#em-f') };
    for (const k in fe) { fe[k].value = E[k] || ''; fe[k].addEventListener('input', () => { E[k] = fe[k].value; sichern(); }); fe[k].addEventListener('change', () => { E[k] = fe[k].value; sichern(); }); }
    const b = el1('button', 'btn', 'Rückmeldung zur Struktur'); b.type = 'button'; el.appendChild(b); const fb = el1('div', 'strk'); fb.setAttribute('aria-live', 'polite'); el.appendChild(fb);
    b.onclick = () => {
      const zahl = s => /\d/.test(s), weil = s => /\b(weil|denn|da|deshalb|darum|daher|wenn|also)\b/i.test(s), woerter = s => (s || '').trim().split(/\s+/).filter(w => /[a-zäöüß]{2,}/i.test(w)).length;
      /* Zahl mit passender Einheit: Kosten in €, Klima in t */
      const einheit = { Kosten: /\d[\d.,]*\s*(€|euro)/i, Klima: /\d[\d.,]*\s*(t\b|tonne)/i };
      const teile = [['Technik', E.tech], ['Kosten', E.kost], ['Klima', E.klima]].map(([n, t]) => { const ok = woerter(t) >= 6;
        return { n, ok, z: einheit[n] ? einheit[n].test(t || '') : zahl(t || ''), w: weil(t || '') }; });
      const alle = teile.every(x => x.ok) && !!E.h && !!E.wahl;
      const zt = { Kosten: 'Eine Zahl mit € aus dem Modell macht das Argument stärker.', Klima: 'Eine Zahl mit t CO2 aus dem Modell macht das Argument stärker.', Technik: 'Eine Zahl aus dem Modell macht das Argument stärker.' };
      fb.innerHTML = '<ul class="zl">' + (E.h ? '' : '<li><b>Familie</b>Wähle oben aus, für wen deine Empfehlung gilt.</li>') + (E.wahl ? '' : '<li><b>Empfehlung</b>Wähle oben, wofür die Familie stimmen soll.</li>') + teile.map(x => '<li><b>' + x.n + ': ' + (x.ok ? 'belegt' : 'noch offen') + '</b>'
        + (x.ok ? (x.z ? 'mit einer Zahl' : zt[x.n]) + (x.w ? ', mit Begründung.' : ' Ein „weil“ zeigt, wie du schließt.') : 'Schreib hier mindestens einen ganzen Satz (sechs Wörter oder mehr).') + '</li>').join('') + '</ul>';
      flou.say(alle ? 'Alle drei Blickwinkel sind belegt. Ich sage nichts zu deiner Wahl, aber deine Empfehlung hat eine klare Struktur.' : 'Noch ' + teile.filter(x => !x.ok).length + ' Blickwinkel offen. Eine gute Empfehlung zeigt Technik, Kosten und Klima.', alle ? 'cheer' : 'nod');
      if (alle) erledigt('empfehlung'); };
  }

  return { klima: { titel: 'Litfaßsäule: Was es das Klima kostet', baue(el) {
    tabs(el, [['bil', 'Klimabilanz'], ['vgl', 'Vergleiche'], ['emp', 'Empfehlung']], 'bil', (k, inh) => { if (k === 'bil') bilanzTab(inh); else if (k === 'vgl') vergleichTab(inh); else empfehlungTab(inh); }); } } };
}
