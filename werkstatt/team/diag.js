/* Klotz-Check: Logik der Diagnose. Eine Quelle für klotzcheck.html, den Planbauer (lernplan.html) und tools/diag_sim.js.
   Daten je Themenbereich: team/diag_<b>.js (window.DIAG.<KEY>), erzeugt von tools/diag_<b>.py.
   Ergebnis je Kapitel: s = 0 Grundlage fehlt · 1 neu aufbauen · 2 Kern sitzt · 3 sitzt.
   Speicher (im Team-Speicher, wird mit synchronisiert): diag[kap], diagMeth[methode], diagSeen, diagLog, diagOpen. */
(function(root){
'use strict';
const MT=new Set(['MRG','MEX','MDG','MOP','MMU','MBW','MDV','MVK']);
const METH={'X-RG':['Regression','MRG'],'X-EX':['Experimente beschreiben und planen','MEX'],'X-DL':['Diagramme lesen','MDG'],'X-DZ':['Diagramme zeichnen','MDG'],
  'X-MU':['Messunsicherheit','MMU'],'X-BW':['Beurteilen und bewerten','MOP'],'X-HL':['Herleiten',null],'SK':['Skizzieren',null]};
/* Einstufung = Hinweis aus zwei bis drei Aufgaben. Die Folgen sind Vorschläge und vorsichtig: „Sitzt“ kürzt Erarbeiten nur. */
const STUFE=[['Grundlage fehlt','Hier fehlt wohl eine Grundlage. Vorschlag: erst die Grundlage, dann ab Ankommen.'],['Neu aufbauen','Vorschlag: das Kapitel von Ankommen an.'],
  ['Kern sitzt','Vorschlag: Start bei Erarbeiten.'],['Sitzt','Vorschlag: Erarbeiten in Kurzform, dann Abiturniveau.']];
const EINORDNUNG=['Der Check liefert einen Hinweis für deinen Plan. Je Kapitel sind es zwei bis drei kurze Aufgaben.','Das ist ein grobes Maß. Die Stufenchecks in den Kapiteln schärfen das Bild, in beide Richtungen.','Es gibt keine Note. Antworte ehrlich und tippe auf „Weiß ich nicht“, wenn du raten müsstest.'];
const VK={v1:'V1',v2:'V2',v3:'V3','v:e-lehre':'V5'};
const shuffle=(a,rnd)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

/* Kern einer Diagnose-Etappe. items: alle Aufgaben der beteiligten Bereiche. kaps: Kapitel dieser Etappe.
   opt: {mode:'gruendlich'|'kurz', seen:Set, rnd} */
function Run(items,kaps,opt){
  opt=opt||{};const rnd=opt.rnd||Math.random,seen=opt.seen||new Set(),used=new Set(),byId={};
  items.forEach(a=>byId[a.id]=a);
  const inK=new Set(kaps),log=[],queue=[];
  const kern=a=>a.typ!=='selbstcheck'&&(a.bereich==='fach'||MT.has(a.kap));
  const gesperrt=a=>(a.nicht_mit||[]).some(x=>used.has(x));
  function take(f){
    const p=items.filter(a=>inK.has(a.kap)&&!used.has(a.id)&&!gesperrt(a)&&f(a));if(!p.length)return null;
    const fresh=p.filter(a=>!seen.has(a.id)),pool=fresh.length?fresh:p,a=pool[Math.floor(rnd()*pool.length)];used.add(a.id);return a;}
  const order=shuffle(kaps,rnd);
  order.forEach(k=>queue.push({k,rolle:'K'}));
  shuffle(kaps,rnd).forEach(k=>queue.push({k,rolle:'F'}));
  const nM=opt.mode==='kurz'?1:Math.min(3,kaps.length+1),nS=opt.mode==='kurz'?0:Math.min(2,kaps.length);
  for(let i=0;i<nM;i++)queue.push({rolle:'M'});
  if(nS)queue.push({ansage:true});
  for(let i=0;i<nS;i++)queue.push({rolle:'S',i});
  const mUsed=new Set();
  /* nächste Aufgabe: {a, rolle} · {ansage:true} · null (fertig) */
  function next(){
    while(queue.length){const q=queue.shift();
      if(q.ansage){if(queue.some(x=>x.rolle==='S'))return q;continue;}
      let a=null,rolle=q.rolle;
      const stufe=(k,s)=>take(x=>kern(x)&&x.kap===k&&x.stufe===s)||take(x=>x.typ!=='selbstcheck'&&x.kap===k&&x.stufe===s);
      if(q.rolle==='K')a=stufe(q.k,'K');
      else if(q.rolle==='F'){const K=log.find(l=>l.rolle==='K'&&l.a.kap===q.k);if(!K)continue;
        rolle=K.score>=1?'A':'G';a=stufe(q.k,rolle);}
      else if(q.rolle==='K2'){a=stufe(q.k,'K');}
      else if(q.rolle==='M'){a=take(x=>!MT.has(x.kap)&&x.methode&&x.typ!=='selbstcheck'&&x.zeit_s<=90&&!mUsed.has(x.methode));if(a)mUsed.add(a.methode);}
      else if(q.rolle==='S'){a=take(x=>x.typ==='selbstcheck'&&(q.i===0?x.methode==='X-EX':x.methode!=='X-EX'))||take(x=>x.typ==='selbstcheck');}
      if(a)return {a,rolle};}
    return null;}
  /* Antwort eintragen. Widerspruch (Kern falsch, Grundlage richtig) → zweite Kern-Aufgabe */
  function answer(cur,score,info){
    const e=Object.assign({a:cur.a,rolle:cur.rolle,score},info||{});log.push(e);
    if(opt.k2!==false&&cur.rolle==='G'&&score>=1&&!log.some(l=>l.rolle==='K2'&&l.a.kap===cur.a.kap))queue.unshift({k:cur.a.kap,rolle:'K2'});
    return e;}
  const rest=()=>queue.filter(q=>!q.ansage).length;
  return {next,answer,log,rest,kaps};
}

/* Einstufung je Kapitel und je Methode aus dem Protokoll einer Etappe */
function grade(log,kaps){
  const kap=kaps.map(k=>{const l=log.filter(x=>x.a.kap===k);
    const K=l.find(x=>x.rolle==='K'),A=l.find(x=>x.rolle==='A'),G=l.find(x=>x.rolle==='G'),K2=l.find(x=>x.rolle==='K2');
    if(!K)return null;
    let s;if(K.score>=1)s=A&&A.score>=1?3:2;else if(G&&G.score>=1)s=K2&&K2.score>=1?2:1;else s=G?0:1;
    const vk=s===0&&G?(G.a.karten||[]).map(c=>VK[c]).filter(Boolean):[];
    return {k,s,vk:[...new Set(vk)],fv:l.filter(x=>x.score<1&&!x.dk&&x.fehler).map(x=>x.fehler)};}).filter(Boolean);
  const meth={};
  log.filter(x=>x.a.methode&&!MT.has(x.a.kap)).forEach(x=>{const m=x.a.methode;(meth[m]=meth[m]||{sum:0,n:0});meth[m].sum+=x.score;meth[m].n++;});
  const ml=Object.keys(meth).map(m=>({m,v:meth[m].sum/meth[m].n,n:meth[m].n}));
  return {kap,meth:ml};
}
/* Methodenkapitel empfehlen: erst bei zwei Aufgaben zur Methode und weniger als der Hälfte der Punkte */
const methRat=x=>x.v>=1?'sitzt':(x.n>=2&&x.v<.5&&METH[x.m]&&METH[x.m][1])?'kapitel':x.v>=.5?'teilweise':'achten';

/* Etappen: bis sechs Kapitel eine Etappe, sonst eine je Themenbereich (große Bereiche geteilt) */
function stages(kaps,areaOf){
  if(kaps.length<=6)return [kaps.slice()];
  const by=[];kaps.forEach(k=>{const a=areaOf(k);let g=by.find(x=>x.a===a);if(!g)by.push(g={a,k:[]});g.k.push(k);});
  const out=[];by.forEach(g=>{for(let i=0;i<g.k.length;i+=6)out.push(g.k.slice(i,i+6));});return out;}
const estimate=(n,mode)=>Math.max(3,Math.round((n*2*55+(mode==='kurz'?1:Math.min(3,n+1))*60+(mode==='kurz'?0:Math.min(2,n))*170)/60));

const Core={MT,METH,STUFE,EINORDNUNG,VK,Run,grade,methRat,stages,estimate};
if(typeof module!=='undefined'&&module.exports){module.exports=Core;return;}

/* ---------- Anbindung an den Team-Speicher (Browser) ---------- */
const Team=root.Team,D=root.TEAMDATA;
const AREA={};D.TB.forEach(t=>t.ch.forEach(c=>AREA[c[0]]=String(t.key||t.no)));
const KEYS=['E','M','I','S','W','QO','A','K','MT'];
const areaOf=c=>AREA[c],hat=c=>KEYS.includes(AREA[c])&&D.EXIST.has(c);
const loaded={};
function load(keys){return Promise.all([...new Set(keys)].filter(k=>KEYS.includes(k)).map(k=>loaded[k]||(loaded[k]=new Promise((ok,err)=>{
  if(root.DIAG&&root.DIAG[k])return ok();const s=document.createElement('script');s.src='team/diag_'+k.toLowerCase()+'.js';s.onload=()=>ok();s.onerror=()=>{delete loaded[k];err(new Error('Aufgaben für '+k+' nicht geladen'));};document.head.append(s);}))));}
const items=keys=>keys.flatMap(k=>(root.DIAG&&root.DIAG[k]?root.DIAG[k].aufgaben:[]));
const bild=name=>{for(const k of KEYS){const d=root.DIAG&&root.DIAG[k];if(d&&d.bilder[name])return d.bilder[name];}return '';};
const ansage=()=>{for(const k of KEYS){const d=root.DIAG&&root.DIAG[k];if(d)return d.meta.selbstcheck.ansage;}return [];};
const S=()=>Team.get();
/* Kapitel, deren Ankommen im Lernpfad schon erledigt ist, fragt Klotz nicht noch einmal ab */
function bekannt(c){try{const ix=JSON.parse(localStorage.getItem('lernpfad-index')||'{}'),lv=ix.chapters&&ix.chapters[c]&&ix.chapters[c].levels&&ix.chapters[c].levels.n1;return !!(lv&&lv.tot&&lv.left/lv.tot<=.1);}catch(e){return false;}}
const stand=c=>(S().diag||{})[c]||null;
const frisch=(c,tage)=>{const r=stand(c);if(!r)return false;return (new Date(Team.today())-new Date(r.d))/864e5<=(tage||30);};
/* Kürzungen im Plan: Kern sitzt → Ankommen entfällt (1). Sitzt → dazu Erarbeiten zur Hälfte (1.5) */
function skip(codes){const o={};codes.forEach(c=>{const r=stand(c);if(r&&r.s>=2)o[c]=r.s>=3?1.5:1;});return o;}
/* Kapitel ohne Hinweis: nie geprüft und Ankommen noch offen */
const offen=codes=>codes.filter(c=>hat(c)&&!stand(c)&&!bekannt(c));
/* Kapitel, die Klotz zusätzlich einplant: Vorkurs bei fehlender Grundlage, Methodenkapitel nach der Regel oben */
function extras(codes){const out=[];
  codes.forEach(c=>{const r=stand(c);if(r&&r.s===0)(r.vk||[]).forEach(v=>{if(D.EXIST.has(v)&&!out.includes(v))out.push(v);});});
  const m=S().diagMeth||{};Object.keys(m).forEach(k=>{if(methRat(m[k])==='kapitel'){const c=METH[k][1];if(D.EXIST.has(c)&&!out.includes(c)&&!codes.includes(c))out.push(c);}});
  return out;}
function save(res,log,mode){
  Team.update(s=>{s.diag=s.diag||{};s.diagMeth=s.diagMeth||{};s.diagSeen=s.diagSeen||[];s.diagLog=s.diagLog||[];const d=Team.today();
    res.kap.forEach(x=>{s.diag[x.k]={s:x.s,d,vk:x.vk,fv:x.fv.slice(0,4)};});
    res.meth.forEach(x=>{const o=s.diagMeth[x.m];s.diagMeth[x.m]=o&&o.d===d?{v:(o.v*o.n+x.v*x.n)/(o.n+x.n),n:o.n+x.n,d}:{v:x.v,n:x.n,d,m:x.m};s.diagMeth[x.m].m=x.m;});
    s.diagSeen=s.diagSeen.concat(log.map(l=>l.a.id)).slice(-260);
    s.diagLog.push({d,mode,items:log.map(l=>[l.a.id,l.score,l.dk?1:0,l.sec||0])});s.diagLog=s.diagLog.slice(-12);},'diag');}
const seen=()=>new Set(S().diagSeen||[]);
/* Übergabe zwischen Planbauer und Klotz-Check */
const DKEY='lernpfad-plan-draft';
const draft={get(){try{return JSON.parse(sessionStorage.getItem(DKEY)||'null');}catch(e){return null;}},set(o){try{sessionStorage.setItem(DKEY,JSON.stringify(o));}catch(e){}},clear(){try{sessionStorage.removeItem(DKEY);}catch(e){}}};

Team.diag=Object.assign({},Core,{KEYS,areaOf,hat,load,items,bild,ansage,bekannt,stand,frisch,skip,offen,extras,save,seen,draft,
  stagesFor:kaps=>stages(kaps,areaOf)});
})(typeof window!=='undefined'?window:globalThis);
