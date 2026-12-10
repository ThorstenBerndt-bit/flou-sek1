/* Fenster-Folge: Gerüst für Seiten, die eine Frage pro Fenster stellen (Lernplan bauen, Mixer).
   Erwartet im Markup #q und #c (Sprechblase), #win (Fenster), #nav (Zurück/Weiter), #dots. Styles: team/wiz.css */
(function(){
const Team=window.Team,$=Team.$;
Team.wiz=function(){
  const win=$('#win'),navEl=$('#nav');
  /* Frage und Zusatzsatz der Figur. html=true erlaubt Auszeichnung im Zusatzsatz. */
  function ask(q,c,html){$('#q').textContent=q;const e=$('#c');if(html)e.innerHTML=c||'';else e.textContent=c||'';e.hidden=false;}
  /* Passt das Fenster nicht, verschwindet zuerst der Zusatzsatz */
  function fit(){const c=$('#c');c.hidden=false;if(win.scrollHeight>win.clientHeight+2)c.hidden=true;}
  addEventListener('resize',fit);
  /* o: back (Funktion oder null), sum (Text), extra (HTML links), next (Beschriftung), onNext, off */
  function nav(o){
    o=o||{};
    navEl.innerHTML=(o.back?`<button class="btn ghost" id="bk">${o.backLabel||'Zurück'}</button>`:'')+(o.extra||'')+(o.sum!==undefined?`<span class="sum" id="sum">${o.sum}</span>`:'')+(o.next?`<button class="btn" id="nx">${o.next}</button>`:'');
    if(o.back)$('#bk').onclick=o.back;
    if(o.next){$('#nx').onclick=o.onNext;$('#nx').disabled=!!o.off;}
  }
  /* Richtung der Einblendung (1 vor, -1 zurück) und Fenster nach oben */
  function dir(d){win.classList.toggle('back',d<0);win.scrollTop=0;}
  /* Fenster setzen: Inhalt in einen Block, damit die Einblendung greift */
  function show(html,d){dir(d||1);win.onclick=null;win.innerHTML='<div>'+html+'</div>';return win.firstElementChild;}
  return {ask,fit,nav,dir,show,win};
};
})();
