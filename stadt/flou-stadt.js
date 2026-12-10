/* Flou in der Energiestadt: steht links neben dem Aufbau-Dialog und neben der Tagesbilanz. Spricht nicht, zeigt nur Gesten. */
(function () {
  'use strict';
  if (!window.Wolke) return;
  const el = document.createElement('div'); el.id = 'flou-st'; el.className = 'weg'; el.setAttribute('aria-hidden', 'true');
  const host = document.createElement('div'); host.style.cssText = 'width:100%;height:100%'; el.appendChild(host); document.body.appendChild(el);
  const W = window.Wolke(host, { char: 'wolke' });
  let ziel = null, war = null;
  function lage() {
    const boxen = ['hinweis', 'tag'].map(id => document.getElementById(id)).filter(b => b && !b.hidden);
    const b = boxen[0] || null;
    if (b !== war) { war = b; if (b) W.act(b.id === 'tag' ? 'joyHop' : 'welcome'); }
    if (!b) { el.classList.add('weg'); return; }
    const r = b.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    const links = r.left - w - 6 > 4;
    el.style.left = (links ? r.left - w - 6 : r.right - w - 10) + 'px';
    el.style.top = (links ? r.bottom - h : r.top - h + 14) + 'px';
    el.classList.remove('weg'); ziel = b;
  }
  const mo = new MutationObserver(lage);
  const an = () => { ['hinweis', 'tag'].forEach(id => { const b = document.getElementById(id); if (b) mo.observe(b, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true }); }); lage(); };
  addEventListener('resize', lage);
  /* Dialoge entstehen erst mit dem Labor */
  let n = 0; const warte = setInterval(() => { if (document.getElementById('hinweis') && document.getElementById('tag') || ++n > 80) { clearInterval(warte); an(); } }, 100);
  window.FLOU_STADT = g => { try { W.act(g); } catch (e) {} };
})();
