/* Orientierung für offene 3D-Umgebungen (Sek I), nach den Prinzipien vom 14.12.2026 (sek1-orientierung/prinzipien.md).
   Leitsatz: Erst schauen, dann tun – und immer wissen, wo man ist und was als Nächstes kommt. Zuerst im Leuchtturm eingebaut.

   Nutzung in einer Welt (ES-Modul; die CSS-Datei orientierung.css daneben lädt das Modul selbst):
     import { orientierung } from '../stadt/orientierung.js';
     const OR = orientierung({
       titel, untertitel,                          Startkarte nach dem stillen Kameraflug („Los geht's“)
       abschnitte: [{ id, name, kurz }],           3–5 Orte in empfohlener Reihenfolge (Ortsleiste „1 … · 2 … · 3 …“ + „Totale“)
       auftraege: [{ id, ort, nr, titel }],        Aufträge; ort = id eines Abschnitts
       stufe: id => 0 | 1 | 2 | 3,                 Dreischritt: 0 Vermuten, 1 Tun, 2 Erklären, 3 erledigt
       besucht: ort => bool,                       für den Stand je Abschnitt (offen / angefangen / erledigt)
       wo: () => ort | 'totale',                   aktuelle Ansicht (markiert die Ortsleiste)
       aktuell: () => { ort, auftrag } | null,     der eine nächste Schritt (Zeile oben, „Hinführen“, „Flou fragen“)
       naechsterSatz: (auftrag, stufe) => Text,    optional: kurzer Tu-Satz für die Zeile („Halte den Magneten an die Dose“) statt „Vermuten: Titel“
       gehe: ort | 'totale' => void,               Ortsleiste
       hinfuehren: (auftrag, stufe) => void,       Kamera hinfahren, Blatt öffnen; die Welt ruft danach OR.leuchte(el)
       tipp: (auftrag, stufe) => Text,             „Flou fragen“: Tipp zum nächsten Schritt, nicht die Lösung
       schritte: ['Vermuten', 'Ausprobieren', 'Erklären'],   optional: Namen der drei Schritte (z. B. für Klasse 5/6), Standard Vermuten · Tun · Erklären
       figur: host => Wolke-Instanz,               optional, z. B. host => window.Wolke(host, { char: 'wolke' })
       blatt: Element,                             Seitenblatt; am Handy (≤ 700 px) wird es zur unteren Schublade (zu / halb / voll)
       leiste: Element,                            <nav> für die Ortsleiste (Inhalt wird ersetzt; Knöpfe #p-<id>, #p-totale)
       startflug: fertig => abbrechen,             stiller Kameraflug; ruft fertig() am Ende, abbrechen() springt ans Ende
       los: () => void,                            nach „Los geht's“
       kopf: { zurueck: { href, text }, uebersicht, schliessen, rechts: [Element] }   optional: Kopfzeile wie im Baumhaus (← Lernweg, Titel, „Aufträge n/N“,
                                                   nächster Schritt, Pillen der Welt, „Flou fragen“); das Blatt bekommt einen Kopf mit Titel und „Schließen“
       geaendert: () => void                       Schublade oder Flou haben die freie Fläche geändert (Kamera-Versatz neu)
     });
     OR.start();                                   Kameraflug, dann Startkarte
     OR.auffrischen();                             nach jeder Zustandsänderung (Zeile, Ortsleiste)
     OR.flou.begruessung(t) · .ankommen(t, ort) · .rueckblick(t, ort) · .wuerdigung(t)   die drei Momente (+ einmal nach „Los geht's“)
     OR.flou.ort(k)                                Ortswechsel: Blase eines anderen Ortes klappt zu
     OR.dreischritt(stufe) → HTML                  Zeile „Schritt 2 von 3 · Tun“ (aktueller Schritt in --sun; auch einzeln: dreischritt(stufe, namen))
     OR.messgeraet(el, { name, modi, modus, wahl }) → { el, dreh, setze(zeilen, hinweis) }   ein Gerät, immer gleich: Gerät → Wert → Bedeutung
     OR.leuchte(el, verzug)                        Bedienelement leuchtet kurz auf
     OR.frei(rect, art)                            freie Fläche für die Kamera ohne Flou ('rechts' oder 'unten' abschneiden)
     OR.hindernisse()                              Rechtecke, die Griffe in der Szene meiden sollen (Flou, Zeile)
     OR.schublade(stand) / OR.schubladeStand       'zu' | 'halb' | 'voll'
   Flou spricht nur in den drei Momenten und auf „Flou fragen“; die Blase öffnet sich nach links oben und klappt nach der Lesezeit
   zur Figur mit „…“ zusammen (Antippen öffnet wieder). Sachliche Hinweise stehen als normaler Satz in derselben Schrift in der Welt, nicht bei Flou.
   Ökosystem vor allem (Nachtrag 14.12. spät): nur Tokens und Bausteine der Welten; Maßstab für Aussehen und Bedienmuster ist das Baumhaus
   (Kopfzeile, Panel mit „Schließen“, Flou-Fläche mit Figur, Einführungsdialog, untere Leiste). Ruhe entsteht durch weniger gleichzeitig (orientierung.css). */

export const SCHRITTE = ['Vermuten', 'Tun', 'Erklären'];
const handy = () => innerWidth <= 700;
const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const knopf = (cls, text, aria) => { const b = mk('button', cls, text); b.type = 'button'; if (aria) b.setAttribute('aria-label', aria); return b; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

function cssLaden() { if (document.querySelector('link[data-orientierung]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./orientierung.css', import.meta.url).href; l.dataset.orientierung = '1'; document.head.appendChild(l); }

export function dreischritt(stufe, namen = SCHRITTE) {
  if (stufe >= 3) return '<span class="or-drei fertig" role="img" aria-label="Alle drei Schritte erledigt">erledigt</span>';
  return '<span class="or-drei" role="img" aria-label="Schritt ' + (stufe + 1) + ' von 3: ' + namen[stufe] + '">Schritt ' + (stufe + 1) + ' von 3 · <i class="jetzt">' + namen[stufe] + '</i></span>'; }

export function orientierung(c) {
  cssLaden();
  const body = document.body; body.classList.add('or-welt', 'or-ankommen');
  const A = c.auftraege, AB = c.abschnitte;

  /* ---------- Zeile oben: „Abschnitt 2 von 3 · Leuchtfeuer · Als Nächstes: …“ + „Hinführen“ */
  const zeile = mk('div', 'or-zeile'); zeile.id = 'or-zeile'; zeile.setAttribute('role', 'status');
  const zt = mk('p', 'or-z-t'); const hinK = knopf('btn or-hin', 'Hinführen', 'Hinführen zum nächsten Schritt'); zeile.append(zt, hinK);
  /* Kopfzeile wie #leiste im Baumhaus */
  const kopf = mk('header', 'or-kopfzeile'); kopf.id = 'or-kopf'; const K = c.kopf || {};
  if (K.zurueck) { const a = mk('a', 'zur or-nurdesk'); a.href = K.zurueck.href; a.textContent = K.zurueck.text || '← Lernweg'; a.setAttribute('aria-label', K.zurueck.aria || 'Zurück zum Lernweg'); kopf.append(a); }
  const titelK = mk('span', 'or-titel'); titelK.textContent = c.titel; kopf.append(titelK);
  const auftrK = knopf('pill or-auftr', 'Aufträge <span class="or-auftr-n"></span>'); auftrK.setAttribute('aria-controls', c.blatt?.id || ''); auftrK.onclick = () => K.uebersicht?.();
  if (K.uebersicht) kopf.append(auftrK);
  kopf.append(mk('span', 'or-luft'), zeile, mk('span', 'or-luft')); (K.rechts || []).forEach(e => kopf.append(e)); body.prepend(kopf);
  let akt = null;
  hinK.onclick = () => { if (akt) c.hinfuehren(akt.auftrag.id, akt.stufe); };

  /* ---------- Ortsleiste */
  const leiste = c.leiste; leiste.classList.add('or-leiste'); leiste.setAttribute('aria-label', 'Abschnitte');
  leiste.innerHTML = AB.map((a, i) => '<button class="pill or-ort" type="button" id="p-' + a.id + '" data-ort="' + a.id + '"><span class="or-nr">' + (i + 1) + '</span><span class="or-lang">' + a.name + '</span><span class="or-kurz" aria-hidden="true">' + (a.kurz || a.name) + '</span><i class="or-stand" aria-hidden="true"></i></button>').join('')
    + '<i class="or-trenn" aria-hidden="true"></i><button class="pill or-tot" type="button" id="p-totale">Totale</button>';
  leiste.onclick = e => { const b = e.target.closest('button'); if (!b) return; c.gehe(b.id === 'p-totale' ? 'totale' : b.dataset.ort); };

  const standVon = ort => { const L = A.filter(a => a.ort === ort); const s = L.map(a => c.stufe(a.id));
    if (s.every(x => x >= 3)) return 'fertig'; if (c.besucht(ort) || s.some(x => x > 0)) return 'halb'; return 'offen'; };
  const STAND_T = { offen: 'offen', halb: 'angefangen', fertig: 'erledigt' };

  function auffrischen() { const wo = c.wo();
    for (const a of AB) { const b = leiste.querySelector('[data-ort="' + a.id + '"]'), st = standVon(a.id); b.classList.toggle('on', wo === a.id); b.setAttribute('aria-current', wo === a.id ? 'true' : 'false');
      const i = b.querySelector('.or-stand'); i.className = 'or-stand ' + st; b.classList.toggle('fertig', st === 'fertig'); b.setAttribute('aria-label', (AB.indexOf(a) + 1) + ' ' + a.name + ', ' + STAND_T[st]); }
    leiste.querySelector('#p-totale').classList.toggle('on', wo === 'totale');
    auftrK.querySelector('.or-auftr-n').textContent = A.filter(a => c.stufe(a.id) >= 3).length + '/' + A.length;
    const r = c.aktuell(); akt = r ? { ...r, auftrag: A.find(a => a.id === r.auftrag), stufe: c.stufe(r.auftrag) } : null;
    if (!akt || !akt.auftrag) { zt.innerHTML = '<b>Alle ' + AB.length + ' Abschnitte erledigt.</b> <span class="or-lang">Schau dich frei um.</span>'; hinK.hidden = true; return; }
    const ab = AB.find(a => a.id === akt.auftrag.ort), nr = AB.indexOf(ab) + 1, hier = AB.find(a => a.id === r.ort) || ab;
    const fertigHier = hier !== ab ? '<span class="or-lang">' + hier.name + ' erledigt · </span>' : '';
    const satz = c.naechsterSatz?.(akt.auftrag.id, akt.stufe);
    const html = fertigHier + '<span class="or-lang">Abschnitt </span>' + nr + '<span class="or-lang"> von ' + AB.length + '</span><span class="or-kurz">/' + AB.length + '</span> · <b>' + ab.name + '</b> · <span class="or-lang">Als Nächstes: </span><span class="or-n">'
      + (satz != null ? satz : (akt.stufe === 0 ? 'Vermuten: ' : akt.stufe === 2 ? 'Erklären: ' : '') + akt.auftrag.titel) + '</span>';
    if (zt.innerHTML !== html) zt.innerHTML = html; hinK.hidden = false; }

  /* ---------- Flou: fester Platz unten rechts; spricht Flou, öffnet sich darüber der Flou-Dialog nach links oben */
  const fl = mk('div', 'or-flou zu'); fl.id = 'or-flou';
  const blase = mk('div', 'or-blase'); blase.setAttribute('role', 'status'); blase.setAttribute('aria-live', 'polite'); blase.hidden = true;
  const bt = mk('p', 'or-b-t'); const bzu = knopf('zur or-b-zu', 'Schließen', 'Flou zusammenklappen'); const bk = mk('div', 'or-b-k'); bk.append(bzu); blase.append(bt, bk);
  const fragen = knopf('pill or-fragen', 'Flou fragen');
  const figK = knopf('or-figur', '', 'Flou: letzte Nachricht öffnen'); const fig = mk('span', 'or-fig'); fig.setAttribute('aria-hidden', 'true'); figK.append(fig, mk('span', 'or-punkte', '…'));
  fl.append(blase, figK); body.appendChild(fl); kopf.append(fragen);
  blase.onclick = e => { if (e.target.closest('button')) return; Q = []; zuklappen(); };
  let W = null; try { W = c.figur?.(fig) || null; } catch (e) {}
  let letzte = null, bis = 0, Q = [];
  const lesezeit = t => Math.max(5000, t.length * 65);
  /* Flou spricht in seiner Fläche unten rechts (wie #sag im Baumhaus); „Flou fragen“ steht als Pille in der Kopfzeile */
  function oeffnen(m) { letzte = m; bt.textContent = m.t; blase.hidden = false; fl.classList.remove('zu'); fl.classList.add('hat'); bis = performance.now() + lesezeit(m.t); try { W?.act(m.g || 'nod'); } catch (e) {} c.geaendert?.(); }
  function zuklappen() { blase.hidden = true; fl.classList.add('zu'); if (Q.length) { const n = Q.shift(); setTimeout(() => oeffnen(n), 250); } c.geaendert?.(); }
  bzu.onclick = e => { e.stopPropagation(); Q = []; zuklappen(); };
  figK.onclick = () => { if (!blase.hidden) { Q = []; zuklappen(); return; } if (letzte) oeffnen(letzte); else tippGeben(); };
  const tippGeben = () => { if (!akt?.auftrag) { oeffnen({ t: 'Du hast alle Abschnitte bearbeitet. Schau dir an, was dich noch neugierig macht.', g: 'cheer', art: 'tipp' }); return; }
    oeffnen({ t: c.tipp(akt.auftrag.id, akt.stufe), g: 'look', art: 'tipp' }); };
  fragen.onclick = () => { auffrischen(); Q = []; tippGeben(); };
  setInterval(() => { if (!blase.hidden && performance.now() > bis && !fl.matches(':hover') && !fl.contains(document.activeElement)) zuklappen(); }, 300);
  const sag = (t, g, art, ort) => { const m = { t, g, art, ort }; if (!blase.hidden && letzte && performance.now() < bis - lesezeit(letzte.t) + 2500) { Q.push(m); Q = Q.slice(-2); return; } oeffnen(m); };
  const flou = { begruessung: t => sag(t, 'welcome', 'begruessung'), ankommen: (t, ort) => sag(t, 'look', 'ankommen', ort), rueckblick: (t, ort, gut) => sag(t, gut ? 'cheer' : 'look', 'rueckblick', ort),
    wuerdigung: t => sag(t, 'cheer', 'wuerdigung'), tipp: tippGeben, zu: () => { Q = []; zuklappen(); }, get offen() { return !blase.hidden; }, get text() { return blase.hidden ? '' : bt.textContent; }, get art() { return letzte?.art || ''; },
    ort(k) { Q = Q.filter(m => !m.ort || m.ort === k); if (!blase.hidden && letzte?.ort && letzte.ort !== k) zuklappen(); } };

  /* ---------- Schublade am Handy: zu / halb / voll; die Szene behält mindestens die halbe Höhe */
  const blatt = c.blatt; blatt.classList.add('or-schublade', 'or-halb'); let stand = 'halb';
  const pKopf = mk('div', 'or-p-kopf', '<h2></h2>'); if (K.schliessen) { const x = knopf('zur or-blatt-x', 'Schließen', 'Blatt schließen'); x.onclick = () => K.schliessen(); pKopf.append(x); blatt.prepend(pKopf); }
  const griff = knopf('or-griff', '<span aria-hidden="true"></span><b></b>'); blatt.prepend(griff);
  const STUFEN = ['zu', 'halb', 'voll'];
  function schublade(s) { if (!STUFEN.includes(s)) return; stand = s; STUFEN.forEach(x => blatt.classList.toggle('or-' + x, x === s)); griff.setAttribute('aria-label', 'Blatt ' + { zu: 'zugeklappt', halb: 'halb offen', voll: 'ganz offen' }[s] + '. Tippen: ' + { zu: 'halb öffnen', halb: 'ganz öffnen', voll: 'zuklappen' }[s]); messen(); }
  let gy = null; griff.addEventListener('pointerdown', e => { gy = e.clientY; });
  griff.addEventListener('click', e => { const dy = gy == null ? 0 : e.clientY - gy; gy = null; const i = STUFEN.indexOf(stand);
    if (Math.abs(dy) > 24) schublade(STUFEN[Math.max(0, Math.min(2, i + (dy < 0 ? 1 : -1)))]); else schublade(STUFEN[(i + 1) % 3]); });
  const titelSetzen = t => { griff.querySelector('b').textContent = t; pKopf.querySelector('h2').textContent = t; };
  function messen() { requestAnimationFrame(() => { const h = handy() ? Math.max(0, innerHeight - blatt.getBoundingClientRect().top) : 0; document.documentElement.style.setProperty('--or-unten', h + 'px'); c.geaendert?.(); }); }
  addEventListener('resize', messen); try { new ResizeObserver(messen).observe(blatt); } catch (e) {}
  schublade('halb');

  /* ---------- Start: stiller Kameraflug (überspringbar), dann Totale mit Titel und „Los geht's“ */
  const st = mk('div', 'or-start'); st.id = 'or-start';
  const skip = knopf('btn soft or-skip', 'Überspringen', 'Kameraflug überspringen');
  const karte = mk('div', 'or-karte', '<h1></h1><p></p><div class="or-k-b"></div>'); karte.hidden = true; karte.querySelector('h1').textContent = c.titel; karte.querySelector('p').textContent = c.untertitel || '';
  const los = knopf('btn or-los', 'Los geht’s'); karte.querySelector('.or-k-b').appendChild(los); st.append(skip, karte); body.appendChild(st);
  let abbrechen = null;
  function start() { body.classList.add('or-ankommen'); karte.hidden = true; skip.hidden = false;
    const fertig = () => { skip.hidden = true; karte.hidden = false; los.focus({ preventScroll: true }); };
    abbrechen = c.startflug ? c.startflug(fertig) : null; if (!c.startflug) fertig(); }
  skip.onclick = () => { skip.hidden = true; abbrechen?.(); };
  los.onclick = () => { st.hidden = true; body.classList.remove('or-ankommen'); auffrischen(); messen(); c.los?.(); };

  /* ---------- Messgerät: ein Gerät, immer gleich. Reihenfolge Gerät → Wert → Bedeutung; Größe und Einheit ausgeschrieben */
  function messgeraet(el, o) { const d = mk('div', 'or-mg'); d.innerHTML = '<div class="or-mg-k"><span class="or-mg-n"></span></div><div class="or-mg-a"></div><p class="or-mg-b"></p>';
    d.querySelector('.or-mg-n').textContent = o.name || 'Vielfachmessgerät'; el.appendChild(d);
    let dreh = null;
    if (o.modi) { dreh = mk('div', 'toggle or-mg-dreh'); dreh.setAttribute('role', 'group'); dreh.setAttribute('aria-label', 'Drehschalter');
      dreh.innerHTML = o.modi.map(([k, n]) => '<button type="button" data-k="' + k + '" aria-pressed="false">' + n + '</button>').join(''); d.appendChild(dreh);
      dreh.sync = k => dreh.querySelectorAll('button').forEach(b => { const on = b.dataset.k === String(k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      dreh.onclick = e => { const b = e.target.closest('button'); if (b) { o.wahl?.(b.dataset.k); dreh.sync(b.dataset.k); } }; dreh.sync(o.modus); }
    const an = d.querySelector('.or-mg-a'), bd = d.querySelector('.or-mg-b'); let key = '';
    /* zeilen: [{ groesse: 'Spannung', zeichen: 'U', wert: '21,6', einheit: 'V', einheitLang: 'Volt', wo: 'an der Lampe (B–C)', bedeutung: '…' }]
       ohne Formel (z. B. Werkzeuge in Klasse 5/6): [{ titel: 'Federzug', anzeige: 'zieht stark', wo, bedeutung }] */
    const setze = (zeilen, hinweis) => { const k = JSON.stringify([zeilen, hinweis]); if (k === key) return; key = k;
      an.innerHTML = zeilen.length ? zeilen.map(z => '<div class="or-mg-z"><span>' + (z.titel != null ? z.titel : z.groesse + ' ' + z.zeichen + ' · ' + z.einheitLang) + '</span><b>' + (z.anzeige != null ? z.anzeige : z.zeichen + ' = ' + z.wert + ' ' + z.einheit) + '</b>' + (z.wo ? '<small>' + z.wo + '</small>' : '') + '</div>').join('')
        : '<div class="or-mg-z leer"><b>–</b><small>' + (hinweis || '') + '</small></div>';
      const b = zeilen.map(z => z.bedeutung).filter(Boolean).join(' '); bd.textContent = b; bd.hidden = !b; d.classList.toggle('zwei', zeilen.length > 1); };
    setze([], o.hinweis || ''); return { el: d, dreh, setze }; }

  /* ---------- Aufleuchten eines Bedienelements (Hinführen, Vermutung) */
  function leuchte(el, verzug = 0) { if (!el) return; setTimeout(() => { for (let d = el.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
    if (el.closest('#ui, .or-schublade')) el.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' });
    el.classList.remove('or-leuchten'); void el.offsetWidth; el.classList.add('or-leuchten'); setTimeout(() => el.classList.remove('or-leuchten'), 2600); }, verzug); }

  /* ---------- Freie Fläche für die Kamera: der Platz der offenen Blase bleibt frei */
  /* die Flou-Fläche liegt unten rechts und wächst von der Figur nach links (und bei langen Texten etwas nach oben); Maße wie in orientierung.css */
  function flouZone() { if (!fl.isConnected || body.classList.contains('or-ankommen')) return null; const f = fl.getBoundingClientRect();
    if (handy()) { const bw = Math.min(340, innerWidth - 12), bh = blase.hidden ? 120 : blase.getBoundingClientRect().height + 4;   /* über der Figur */
      return { left: f.right - bw, top: f.top - bh, right: f.right, bottom: f.bottom }; }
    const bw = Math.min(440, innerWidth - 20), bh = blase.hidden ? 130 : Math.max(blase.getBoundingClientRect().height, f.height);
    return { left: f.right - bw, top: f.bottom - bh, right: f.right, bottom: f.bottom }; }
  function frei(r, art = handy() ? 'unten' : 'rechts') { const z = flouZone(); if (!z) return r;
    if (art === 'rechts') return { ...r, x1: Math.min(r.x1, z.left - 10) }; return { ...r, y1: Math.min(r.y1, z.top - 6) }; }
  function hindernisse() { const L = [figK, kopf].map(e => e.getBoundingClientRect()).filter(q => q.width > 0); if (!blase.hidden) L.push(blase.getBoundingClientRect()); return L; }

  return { start, auffrischen, flou, dreischritt: st => dreischritt(st, c.schritte || SCHRITTE), messgeraet, leuchte, frei, hindernisse, schublade, titelSetzen,
    get schubladeStand() { return stand; }, get aktuell() { return akt; }, zeile, kopf, el: fl };
}
