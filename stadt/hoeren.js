/* Flou erzählt: Hör-Einführung für offene Umgebungen.
   Einbau mit einer Zeile am Ende der Seite:
     <script src="../stadt/hoeren.js" data-ton="audio/einfuehrung.mp3" data-dauer="52"></script>
   Startet nie von selbst (Klassenraum). Der Knopf steht im Startdialog; nach „Los geht’s“ läuft die Erzählung weiter,
   ein Knopf in der Kopfzeile bzw. in der unteren Leiste hält sie an oder spielt sie noch einmal. */
(function () {
  'use strict';
  const S = document.currentScript, ton = S.dataset.ton, dauer = +S.dataset.dauer || 0;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('hoeren.css', S.src).href; document.head.appendChild(css);
  const a = new Audio(); a.preload = 'none'; a.src = new URL(ton, location.href).href;
  const PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 .8v10.4L11 6z"/></svg>', PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1h3v10h-3zM7.5 1h3v10h-3z"/></svg>';
  const zeit = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  let fehler = false; const K = [];
  const laeuft = () => !fehler && !a.paused && !a.ended, mitten = () => !fehler && a.currentTime > 0 && !a.ended;

  function knopf(cls, mitZeit) { const b = document.createElement('button'); b.type = 'button'; b.className = 'hoer ' + cls; b.mitZeit = mitZeit; b.key = ''; b.innerHTML = '<span class="hz" aria-hidden="true"></span><span></span>';
    b.addEventListener('click', e => { e.stopPropagation(); schalten(); }); K.push(b); return b; }
  function schalten() { if (laeuft()) { a.pause(); return; } if (a.ended) a.currentTime = 0; if (fehler) { fehler = false; a.load(); }
    a.play().catch(e => { if (e.name !== 'AbortError') { fehler = true; zeigen(); } }); }
  function zeigen() { const l = laeuft(), m = mitten(), rest = zeit((a.duration || dauer) - (m ? a.currentTime : 0));
    for (const b of K) { const wort = fehler ? 'Ton lädt nicht' : l ? 'Anhalten' : m ? 'Weiterhören' : 'Flou erzählt';
      const key = wort + (b.mitZeit && !fehler ? rest : ''); /* nur Text und Zeichen ändern: Ein ersetztes Element würde einen Klick verschlucken */
      if (b.key !== key) { b.key = key; b.lastChild.textContent = wort + (b.mitZeit && !fehler ? ' · ' + rest : ''); if (b.zeichen !== l) { b.zeichen = l; b.firstChild.innerHTML = l ? PAUSE : PLAY; } }
      const aria = fehler ? 'Ton lädt nicht. Noch einmal versuchen' : l ? 'Flous Erzählung anhalten' : m ? 'Flous Erzählung weiterhören' : 'Flou erzählt: Einführung anhören, ' + dauer + ' Sekunden'; if (b.getAttribute('aria-label') !== aria) b.setAttribute('aria-label', aria);
      b.classList.toggle('on', l && b.classList.contains('pill')); b.classList.toggle('laeuft', l); b.classList.toggle('mitten', m); }
    /* Einführung in Schritten: Angebot im ersten Schritt, danach nur, solange Flou erzählt oder angehalten ist. Nie bei einer Vermutung (Knopfreihe aus). */
    const hin = zeile.closest('#hinweis'), ws = zeile.closest('#wsDlg');
    if (hin) { const n = document.getElementById('hin-n')?.textContent || ''; zeile.hidden = !!hin.querySelector('.hin-b')?.hidden || !(l || m || !n || n.startsWith('1 ')); }
    if (ws) zeile.hidden = !(l || m || wsErster); }
  const start = knopf('hoer-start', true), dauerhaft = knopf('pill', false), blase = knopf('hoer-blase', false);
  const zeile = document.createElement('div'); zeile.className = 'hoer-zeile'; let wsErster = true, wsText = null;
  ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata'].forEach(t => a.addEventListener(t, zeigen));
  a.addEventListener('error', () => { fehler = true; a.pause(); zeigen(); weiter(); });
  /* Begrüßungstexte warten, bis Flou zu Ende erzählt hat oder angehalten wurde: nicht gleichzeitig hören und Neues lesen */
  let WARTET = []; const weiter = () => { if (!laeuft()) WARTET.splice(0).forEach(f => f()); };
  ['pause', 'ended'].forEach(t => a.addEventListener(t, weiter));
  document.addEventListener('visibilitychange', () => { if (document.hidden && laeuft()) a.pause(); });

  /* Orte: Startdialog und dauerhafter Platz. Manche Reihen werden neu gezeichnet, deshalb wird der Knopf wieder eingesetzt. */
  function setzen() {
    const orb = document.querySelector('.or-k-b'), reihe = document.querySelector('#hinweis .hin-b') || document.getElementById('wsDb');
    if (orb) { if (start.parentElement !== orb) orb.prepend(start); }
    else if (reihe && zeile.nextElementSibling !== reihe) { zeile.append(start); reihe.before(zeile); }
    if (reihe?.id === 'wsDb') { const t = document.getElementById('wsDt')?.textContent || ''; if (wsText === null && t) wsText = t; wsErster = wsText === null || t === wsText; }
    const kopf = document.querySelector('.or-kopfzeile'), leiste = document.getElementById('leiste'), bar = document.getElementById('bar'), wsTon = document.getElementById('wsTon');
    if (kopf) { const f = kopf.querySelector('.or-fragen'); if (f && dauerhaft.nextElementSibling !== f) kopf.insertBefore(dauerhaft, f);
      const bk = document.querySelector('.or-b-k'); if (bk && blase.parentElement !== bk) bk.append(blase); }
    else if (leiste) { const pk = document.querySelector('#panel .p-kopf'); if (pk && blase.parentElement !== pk) pk.insertBefore(blase, pk.lastElementChild);
      if (dauerhaft.parentElement !== leiste) leiste.insertBefore(dauerhaft, document.getElementById('l-flou')); }
    else if (wsTon) { if (dauerhaft.parentElement !== wsTon.parentElement) { wsTon.after(dauerhaft); } }
    else if (bar && bar.childElementCount && dauerhaft.parentElement !== bar) bar.append(dauerhaft);
    zeigen(); }
  let geplant = false; const planen = () => { if (geplant) return; geplant = true; requestAnimationFrame(() => { geplant = false; setzen(); }); };
  const mo = new MutationObserver(L => { if (L.some(m => { const t = m.target; return t === document.body || t.nodeType === 1 && t.matches('#bar,#wsDb,#hinweis,.hin-b,.or-kopfzeile,#leiste,#hin-n'); })) planen(); });
  mo.observe(document.body, { childList: true, subtree: true }); setzen();
  const hb = document.getElementById('hin-b'); if (hb) new MutationObserver(planen).observe(hb, { attributes: true, attributeFilter: ['hidden'] });

  /* Kamera-Werkstatt am Handy: Der Blick durch die Kamera verdeckt den Knopf, deshalb hält die Erzählung dort an */
  if (document.getElementById('wsMatt') || location.pathname.includes('/werkstatt/')) document.addEventListener('click', e => { if (e.target.closest?.('#wsMatt') && innerWidth <= 700) a.pause(); }, true);

  /* Flou erzählt mit kleinen Gesten, solange der Ton läuft */
  const GESTEN = ['nod', 'smile', 'look', 'nod', 'sway']; let gi = 0;
  const geste = () => { if (!laeuft() || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    for (const w of window.Wolke?.all || []) { const r = w.host.getBoundingClientRect(); if (r.width > 10 && !w.busy()) w.act(GESTEN[gi % GESTEN.length]); } gi++; };
  a.addEventListener('play', geste); setInterval(geste, 4200);
  window.FLOU_HOEREN = { ton: a, schalten, get laeuft() { return laeuft(); }, danach(f) { if (laeuft()) WARTET.push(f); else f(); } };
})();
