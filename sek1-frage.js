/* Sek I: Frage an die Lehrkraft (Thorsten 16.12.2026). Wie die Klassensitzung im Lernpfad (Lernpfad/src/klasse.js, gleiche Bausteine .kl-…),
   aber für geteilte Kompetenzstapel.
   - teilen.html legt beim ersten QR-Code eine Sitzung an: Code und PIN, 120 Minuten. Der Code steckt im Link der Klasse
     (auswahl.html#w=…&s=CODE, Kapitel <k>.html?auswahl=…&s=CODE), die PIN nur im Link der Lehrkraft (fragen.html#s=CODE&k=PIN).
   - Der Knopf „Frage“ erscheint nur, wenn ein Code da ist. Die Frage geht ohne Namen an die Server-Funktion sek1-fragen.
   - Fragen-Ansicht der Lehrkraft: fragen.html.
   - Vorschau ohne Server (alles außer *.github.io): Fragen liegen im Speicher dieses Browsers. So lässt sich der Ablauf ansehen, ohne dass etwas online geht.
   Server: server/supabase/functions/sek1-fragen, Tabellen server/supabase/sek1_fragen.sql. */
window.S1F=(function(){
  const URL_FN='https://ojixwmqyqdypridlktcq.supabase.co/functions/v1/sek1-fragen';
  const HOSTS=['thorstenberndt-bit.github.io'];   /* hier läuft der echte Server (passend zu FRAGEN_HERKUNFT der Funktion) */
  const ECHT=HOSTS.includes(location.hostname);
  const DAUER=120;
  const $=(s,r)=>(r||document).querySelector(s);
  const E=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
  const ok=c=>/^[A-Z0-9]{5}$/.test(c||'');

  /* ---------- Vorschau-Modus: dieselbe Schnittstelle, Daten im localStorage ---------- */
  const DK='sek1-fragen-vorschau';
  const dl=()=>{try{return JSON.parse(localStorage.getItem(DK)||'{}')||{};}catch(e){return {};}};
  const ds=o=>{try{localStorage.setItem(DK,JSON.stringify(o));}catch(e){}};
  const zz=(n,abc)=>Array.from({length:n},()=>abc[Math.floor(Math.random()*abc.length)]).join('');
  function vorschau(b){
    const d=dl(), jetzt=Date.now(); Object.keys(d).forEach(c=>{if(!(d[c].bis>jetzt)) delete d[c];});
    const r=(status,j)=>{ds(d); return {status,j:Object.assign({vorschau:true},j)};};
    if(b.aktion==='neu'){const c=zz(5,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'), p=zz(32,'0123456789abcdef'); d[c]={pin:p,bis:jetzt+DAUER*60e3,fragen:[]};
      return r(200,{ok:true,code:c,pin:p,bis:new Date(d[c].bis).toISOString()});}
    const s=d[b.code]; if(!s) return r(410,{ok:false,grund:'vorbei'});
    if(b.aktion==='frage'){ if(s.fragen.some(f=>f.id===b.id)) return r(200,{ok:true});
      s.fragen.push({id:b.id,text:String(b.text||'').slice(0,1000),thema:b.thema||'',stapel:b.stapel||'',karte:b.karte||'',ziel:b.ziel||'',zeit:new Date().toISOString()}); return r(200,{ok:true});}
    if(b.aktion==='liste'){ if(b.pin!==s.pin) return r(403,{ok:false,grund:'pin'});
      return r(200,{ok:true,bis:new Date(s.bis).toISOString(),fragen:s.fragen});}
    return r(400,{ok:false});
  }

  /* ---------- Schnittstelle: {status, j}. Netzfehler im Netz: status 0; in der Vorschau: Vorschau-Modus ---------- */
  async function api(b){
    if(!ECHT) return vorschau(b);
    try{
      const r=await fetch(URL_FN,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(b)});
      return {status:r.status,j:await r.json().catch(()=>({}))};
    }catch(e){ return {status:0,j:{}}; }
  }

  /* ---------- Code der Sitzung: aus der Adresse, sonst aus der gemerkten Auswahl (auswahl.html) ---------- */
  function code(){
    const a=new URLSearchParams(location.search).get('s')||new URLSearchParams(location.hash.slice(1)).get('s');
    if(ok((a||'').toUpperCase())) return a.toUpperCase();
    if(!/[?&]auswahl=/.test(location.search)) return '';
    let h=''; try{h=localStorage.getItem('sek1-auswahl')||'';}catch(e){}
    const c=(new URLSearchParams(h.slice(1)).get('s')||'').toUpperCase();
    return ok(c)?c:'';
  }

  /* ---------- Bausteine aus der Klassensitzung des Lernpfads (klasse.js), unverändert ---------- */
  let css=false;
  function stile(){ if(css) return; css=true; const st=document.createElement('style'); st.textContent=
    '.kl-frage{appearance:none;border:0;font:inherit;font-weight:800;font-size:14px;line-height:1;display:inline-flex;align-items:center;gap:6px;padding:9px 13px;border-radius:999px;background:var(--bg2,#f1efe9);color:var(--ink,#2a2a2a);cursor:pointer;white-space:nowrap;flex:none}'
    +'.kl-frage:hover{background:var(--bg3,#e6e2d9)}.kl-frage svg{width:16px;height:16px}'
    +'.kl-tip{position:fixed;z-index:400;max-width:250px;background:var(--ink,#2a2a2a);color:var(--bg,#fff);font-weight:700;font-size:14.5px;line-height:1.4;padding:11px 14px;border-radius:6px 18px 18px 18px;box-shadow:0 8px 24px rgba(0,0,0,.16);opacity:0;transform:translateY(-4px);transition:opacity .3s,transform .3s;pointer-events:none}'
    +'.kl-tip.on{opacity:1;transform:none}'
    +'.kl-dlg{border:0;border-radius:24px;padding:0;max-width:min(560px,calc(100vw - 24px));width:100%;background:var(--bg,#fff);color:var(--ink,#2a2a2a);box-shadow:0 20px 60px rgba(0,0,0,.25)}'
    +'.kl-dlg::backdrop{background:rgba(30,28,40,.42)}.kl-dlg form,.kl-dlg .kl-in{padding:22px 22px 18px;display:grid;gap:10px}'
    +'.kl-dlg h2{margin:0;font-size:22px;line-height:1.2}.kl-dlg p{margin:0;font-size:15px;line-height:1.45}.kl-dlg .kl-st{color:var(--ink2,#6b6b6b);font-weight:700;font-size:13.5px}'
    +'.kl-dlg textarea{font:inherit;font-size:16px;line-height:1.45;border:2px solid var(--line,#ddd);border-radius:16px;padding:12px 14px;background:var(--bg,#fff);color:var(--ink,#2a2a2a);resize:vertical;min-height:110px;box-sizing:border-box;width:100%}'
    +'.kl-dlg textarea:focus{outline:none;border-color:var(--acc,#3a3d42)}.kl-dlg .kl-msg{min-height:1.2em;font-weight:700;font-size:14.5px}'
    +'.kl-row{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:4px}'
    +'.kl-b{appearance:none;border:0;font:inherit;font-weight:700;font-size:15.5px;padding:12px 18px;border-radius:999px;cursor:pointer;background:var(--acc,var(--ink,#3a3d42));color:var(--acc-ink,#fff);text-decoration:none;display:inline-flex;align-items:center}'
    +'.kl-b.lt{background:var(--bg2,#f1efe9);color:var(--ink,#2a2a2a)}.kl-b:disabled{opacity:.5;cursor:default}'
    +'@media (max-width:520px){.kl-row .kl-b{flex:1 1 auto;justify-content:center}}'
    +'@media (max-width:420px){.kl-frage.kl-kopf span{display:none}}';
    document.head.append(st); }
  const ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const uuid=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16);});
  function dialog(html){const d=document.createElement('dialog'); d.className='kl-dlg'; d.innerHTML=html; document.body.append(d); d.addEventListener('close',()=>d.remove()); if(d.showModal) d.showModal(); else d.setAttribute('open',''); return d;}
  function tip(anchor,text){
    let t=$('.kl-tip'); if(!t){t=document.createElement('div'); t.className='kl-tip'; t.setAttribute('role','status'); document.body.append(t);}
    t.textContent=text; const r=anchor.getBoundingClientRect();
    t.style.left=Math.max(8,Math.min(r.left,innerWidth-260))+'px'; t.style.top=(r.bottom+8)+'px';
    requestAnimationFrame(()=>t.classList.add('on')); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('on'),6500);
  }

  /* ---------- Frage stellen ---------- */
  let vorbei=false;
  function frage(c,ort){
    if($('.kl-dlg')) return;
    const o=(typeof ort==='function'?ort():ort)||{}, id=uuid();
    const d=dialog('<form><h2>Frage an deine Lehrkraft</h2><p class="kl-st"></p><p>Deine Frage geht ohne deinen Namen an deine Lehrkraft. Schreib keine Namen hinein. Nach der Stunde wird sie gelöscht.</p>'
      +'<textarea maxlength="1000" required placeholder="Was ist dir noch unklar?" aria-label="Deine Frage"></textarea><p class="kl-msg" role="status"></p>'
      +'<div class="kl-row"><button type="button" class="kl-b lt">Abbrechen</button><button type="submit" class="kl-b">Frage abschicken</button></div></form>');
    $('.kl-st',d).textContent=[o.thema,o.stapel,o.karte].filter(Boolean).join(' · ');
    const ta=$('textarea',d), msg=$('.kl-msg',d), sub=$('[type=submit]',d), cl=$('[type=button]',d);
    cl.onclick=()=>d.close(); setTimeout(()=>ta.focus(),40);
    if(vorbei){ msg.textContent='Diese Stunde ist schon vorbei. Deine Lehrkraft bekommt keine Fragen mehr.'; ta.readOnly=true; sub.hidden=true; cl.textContent='Schließen'; return; }
    $('form',d).onsubmit=async e=>{e.preventDefault(); const t=ta.value.trim(); if(!t){ta.focus();return;}
      let zuletzt=0; try{zuletzt=+sessionStorage.getItem('sek1-frage-zeit')||0;}catch(e){}
      const warte=Math.ceil((zuletzt+20e3-Date.now())/1e3); if(warte>0){ msg.textContent='Deine letzte Frage ist gerade erst angekommen. In '+warte+' Sekunden kannst du die nächste schicken.'; return; }
      sub.disabled=true; msg.textContent='Wird geschickt …';
      const r=await api({aktion:'frage',code:c,id:id,text:t,thema:o.thema||'',stapel:o.stapel||'',karte:o.karte||'',ziel:o.ziel||''});
      if(r.status===200&&r.j.ok){ try{sessionStorage.setItem('sek1-frage-zeit',String(Date.now()));}catch(e){} msg.textContent='Angekommen. Deine Lehrkraft sieht die Frage jetzt.'; ta.readOnly=true; sub.hidden=true; cl.textContent='Schließen'; cl.focus(); return; }
      if(r.status===410||r.status===404){ vorbei=true; msg.textContent='Diese Stunde ist schon vorbei. Deine Lehrkraft bekommt keine Fragen mehr.'; sub.hidden=true; cl.textContent='Schließen'; return; }
      if(r.status===503&&r.j.grund==='aus'){ msg.textContent='Fragen sind gerade ausgeschaltet. Frag deine Lehrkraft direkt.'; sub.hidden=true; cl.textContent='Schließen'; return; }
      msg.textContent=r.status===0?'Keine Verbindung. Versuch es gleich noch einmal.':r.status===429?'Gerade kommen sehr viele Fragen an. Versuch es gleich noch einmal.':'Das hat nicht geklappt. Versuch es gleich noch einmal.'; sub.disabled=false; };
  }
  function knopf(c,ort){ stile(); const b=document.createElement('button'); b.type='button'; b.className='kl-frage'; b.innerHTML=ICON+'<span>Frage</span>';
    b.setAttribute('aria-label','Frage an deine Lehrkraft'); b.onclick=()=>frage(c,ort); return b; }

  /* ---------- In den Kapiteln: Knopf vor „zur Übersicht“, wie in der Klassensitzung ---------- */
  function kapitel(){
    const c=code(); if(!c||!window.SEK1_STAPEL||window.self!==window.top) return;
    const ST={}; window.SEK1_STAPEL.forEach(s=>ST[s.id]=s);
    const ort=()=>{const b=$('.blk.k-cur'), h=b&&$('h3',b), s=b&&ST[b.dataset.stapel];
      return {thema:(document.title.split(' · ')[0]||'').slice(0,80), stapel:s&&!s.auftakt?String(s.titel||'').slice(0,120):'', karte:h?h.textContent.trim().replace(/\s+/g,' ').slice(0,160):'',
        /* Link zur Karte für die Lehrkraft (Deep-Link des Kerns: <k>.html?karte=<id>) */
        ziel:b&&b.dataset.id?(location.pathname.split('/').pop()||'')+'?karte='+encodeURIComponent(b.dataset.id):''};};
    let n=0; (function setzen(){ const back=$('.k-back');
      if(!back&&++n<40){ setTimeout(setzen,100); return; }
      const b=knopf(c,ort);
      if(back){ b.classList.add('kl-kopf'); back.parentNode.insertBefore(b,back); } else { b.style.cssText='position:fixed;left:12px;top:12px;z-index:300'; document.body.append(b); }
      /* Einmal zeigen, wo die Fragen hingehen, sobald die erste Karte offen ist */
      let k=0; const iv=setInterval(()=>{ if(++k>120){clearInterval(iv);return;}
        if(!document.body.classList.contains('k-deckopen')&&!$('dialog[open]')&&$('.blk.k-cur')){ clearInterval(iv);
          let schon=false; try{schon=sessionStorage.getItem('sek1-frage-tipp')===c; sessionStorage.setItem('sek1-frage-tipp',c);}catch(e){}
          if(!schon) setTimeout(()=>tip(b,'Ist etwas unklar? Hier schickst du deine Frage an deine Lehrkraft.'),1200); } },1000);
    })();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(kapitel,0)); else setTimeout(kapitel,0);

  return {api, code, knopf, frage, ECHT, DAUER};
})();
