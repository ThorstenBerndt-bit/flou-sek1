/* Fortschritt der Kapitel: liest 'lernpfad-index' (von jeder Kapitelseite geschrieben) und das Kapitelverzeichnis aus dem Build (LPMAN).
   Gleiche Regeln wie früher auf dem Dashboard. */
(function(){
'use strict';
const LV=['n1','n2','n3'], LVN={n1:'Niveau 1 · Ankommen',n2:'Niveau 2 · Erarbeiten',n3:'Niveau 3 · Abiturniveau'}, RN={n1:'Niveau 1',n2:'Niveau 2',n3:'Niveau 3'};
const MAN=window.LPMAN||{}, TB=window.LPTB||[];
const hm=m=>m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min';
let ix={}; try{ix=JSON.parse(localStorage.getItem('lernpfad-index')||'{}')||{};}catch(e){}
const CH=ix.chapters||{};
function state(id){
  const m=MAN[id]; if(!m) return null; const c=CH[id];
  const lv={}; LV.forEach(l=>{const tot=m.levels[l]; const left=c&&c.levels&&c.levels[l]?Math.min(tot,c.levels[l].left):tot; lv[l]={tot,left};});
  return {id,page:m.page,title:m.title,levels:lv,abi:c&&c.abi?c.abi:{done:0,total:m.abi},level:c&&c.level||'n1',t:c&&c.t||0};
}
function status(s){
  const d=l=>s.levels[l].left===0, started=LV.some(l=>s.levels[l].left<s.levels[l].tot);
  if(LV.every(d)) return ['geschafft','done'];
  if(d('n2')&&d('n1')) return ['Niveau 2 ✓','r2'];
  if(d('n1')) return ['Niveau 1 ✓','r1'];
  return started?['angefangen','go']:['bereit','go'];
}
const firstOpen=s=>{for(const l of LV) if(s.levels[l].left>0) return l; return 'n3';};
/* Prozent je Niveau über alle vorhandenen Kapitel eines Themenbereichs */
function rounds(tb){
  const av=tb.ch.map(c=>state(c[0])).filter(Boolean); if(!av.length) return null;
  return LV.map(l=>{let tot=0,left=0;av.forEach(s=>{tot+=s.levels[l].tot;left+=s.levels[l].left;});return {l,name:RN[l],pc:tot?Math.round(100*(tot-left)/tot):0};});
}
/* Nächster Schritt: zuletzt bearbeitetes Kapitel, sonst Spirale (erst alle Kapitel eines Themenbereichs auf Niveau 1, dann 2, dann 3). Vorkurs und Methoden zählen nicht für die Spirale. */
function next(){
  const last=ix.last&&state(ix.last);
  if(last&&last.levels[last.level]&&last.levels[last.level].left>0&&last.t) return {s:last,l:last.level,cont:true};
  for(const tb of TB.filter(t=>!t.methods&&!t.vorkurs)){const av=tb.ch.map(c=>state(c[0])).filter(Boolean);
    for(const l of LV) for(const s of av) if(s.levels[l].left>0) return {s,l,cont:false};}
  return null;
}
function abi(){let done=0,total=0;Object.keys(MAN).forEach(id=>{const s=state(id);if(s){done+=s.abi.done;total+=s.abi.total;}});return {done,total};}
window.LPProgress={LV,LVN,RN,hm,state,status,firstOpen,rounds,next,abi,index:()=>ix,name:()=>ix.name||''};
})();
