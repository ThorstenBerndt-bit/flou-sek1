/* Leuchtturm in der Gewitternacht: Fotos aus der echten Welt (Bildprompts: ideen/leuchtturm_fotos.md).
   Drei Orte mit je drei Fotos, das dritte spektakulär. Alle neun Fotos sind da (KI-Bilder, 14.12.2026).
   Dateien: fotos/<ort>-<n>.jpg (1500 × 1000 px, 3:2), dazu <ort>-<n>-klein.jpg (360 × 240) für Polaroids und Fotoreihe. Fehlt eine Datei, zeigt die Karte ein ruhiges Platzhalterfeld mit dem Bildtitel.
   Mechanik wie im Planetenhafen (hafen/fotos.js). Zahlen in den Texten kommen aus zahlen.js. */
import { ZAHLEN } from './zahlen.js';

export const ORTE = [
  { id: 'blitz', name: 'Blitz' },
  { id: 'feuer', name: 'Leuchtfeuer' },
  { id: 'haus', name: 'Wärterhaus' }];

const F = (ort, n, titel, satz, los, alt) => ({ ort, n, titel, satz, los, alt, datei: 'fotos/' + ort + '-' + n + '.jpg', platzhalter: false, nachweis: 'KI-Bild (14.12.2026), keine reale Anlage' });
export const FOTOS = [
  F('blitz', 1, 'Der Blitzableiter auf dem Kirchturm',
    'Warum hat fast jeder Kirchturm oben eine Metallstange?',
    'Die Stange ist der höchste Punkt weit und breit. Schlägt der Blitz ein, trifft er sie zuerst. Ein dicker Metalldraht führt die Ladung außen am Turm entlang in die Erde, nicht durch das Mauerwerk.',
    'Die Spitze eines Kirchturms mit Fangstange und einem Metalldraht, der außen an der Mauer nach unten läuft, Abendhimmel'),
  F('blitz', 2, 'Haare stehen zu Berge',
    'Warum stehen die Haare ab, wenn man einen Luftballon an ihnen reibt?',
    'Beim Reiben wechseln Elektronen vom Haar auf den Ballon. Die Haare sind danach alle gleichartig geladen und stoßen sich gegenseitig ab. In der Gewitterwolke trennen sich Ladungen ganz ähnlich, nur viel stärker.',
    'Ein Luftballon schwebt dicht über abstehenden Wollfäden auf einem Pullover, Nahaufnahme, ohne Gesicht'),
  F('blitz', 3, 'Blitze über einer Stadt',
    'Wie viele Blitze gibt es auf der ganzen Erde?',
    'In jeder Sekunde blitzt es auf der Erde etwa ' + ZAHLEN.blitzRate.anzeige + '. In einem Blitz fließen im Mittel kurz rund ' + ZAHLEN.blitzI.wert.toLocaleString('de-DE').replace('.', ' ') + ' A. Er dauert aber nur Bruchteile einer Sekunde.',
    'Mehrere verzweigte Blitze schlagen nachts über einer Stadtsilhouette ein, Langzeitbelichtung, keine Menschen'),
  F('feuer', 1, 'Die Lampe in der Laterne',
    'Wie kann eine einzige Lampe 30 km weit über das Meer leuchten?',
    'Die Lampe selbst ist gar nicht so hell. Ringe aus geschliffenem Glas, die Fresnel-Linse, bündeln ihr Licht zu einem schmalen Strahl. Er dreht sich, damit die Schiffe ihn als Blinken sehen.',
    'Eine große gestufte Fresnel-Linse aus Glas in einer Leuchtturmlaterne, innen eine Lampe, warmes Licht'),
  F('feuer', 2, 'Kabeltrommeln im Baumarkt',
    'Warum gibt es Kabel mit so unterschiedlich dicken Drähten?',
    'Ein dicker Kupferdraht hat einen kleineren Widerstandswert als ein dünner. Bei großer elektrischer Stromstärke wird ein dünner Draht warm: Am dünnen Kabel wird je Elektron mehr Energie abgegeben, für das Gerät bleibt weniger. Deshalb steht auf jeder Rolle der Querschnitt in mm².',
    'Mehrere Kabeltrommeln mit unterschiedlich dicken Kabeln in einem Regal, die Kupferadern an den Enden sichtbar'),
  F('feuer', 3, 'Ein Leuchtturm in der Brandung',
    'Wer wartet so einen Leuchtturm, wenn niemand mehr dort wohnt?',
    'Heute brennen die meisten Leuchtfeuer automatisch, oft mit Akku und Solarzellen. Techniker fahren nur noch zur Wartung hin. Bei Sturm müssen Lampe, Akku und Kabel trotzdem zuverlässig arbeiten.',
    'Ein Leuchtturm auf einem Felsen, hohe Wellen brechen an seinem Fuß, Dämmerung, der Lichtstrahl ist sichtbar'),
  F('haus', 1, 'Der Sicherungskasten',
    'Was passiert, wenn man zu viele Geräte an eine Steckdosenleiste hängt?',
    'Alle Geräte hängen parallel an derselben Leitung. Ihre elektrischen Stromstärken addieren sich in der Zuleitung. Wird es zu viel, schaltet der Sicherungsautomat ab, bevor die Leitung zu heiß wird.',
    'Ein geöffneter Sicherungskasten mit einer Reihe von Sicherungsautomaten, einer davon steht unten'),
  F('haus', 2, 'Der Wasserkocher',
    'Warum hat ein Wasserkocher so einen dicken Stecker und ein kurzes Kabel?',
    'Ein Wasserkocher nimmt etwa 2000 J/s (2000 W) auf. Bei 230 V fließen dann fast 9 A. Mehr als die meisten anderen Geräte in der Küche. Das Kabel ist dafür gebaut.',
    'Ein Wasserkocher auf einer Küchenarbeitsplatte, Dampf steigt auf, daneben der Stecker'),
  F('haus', 3, 'Ein Seekabel wird verlegt',
    'Wie kommt die elektrische Energie auf eine Insel?',
    'Ein Spezialschiff legt ein dickes Kabel auf den Meeresgrund. Es verbindet die Insel mit dem Festland. Reißt es im Sturm, braucht die Insel einen Akku oder einen Generator.',
    'Ein Kabelleger-Schiff auf See, ein dickes schwarzes Kabel läuft über eine große Trommel am Heck ins Wasser')];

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
