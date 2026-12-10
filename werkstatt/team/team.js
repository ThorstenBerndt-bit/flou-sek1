/* Lernteam: gemeinsamer Speicher, Kopfzeile, Figuren-Einbindung. Alle Seiten laden diese Datei. */
(function(){
'use strict';
const D=window.TEAMDATA, KEY='lernpfad-team', OLDKEY='lernteam.v1', BRAND='Flou';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Speicher: Besitz, Outfits, Quanten, Garten, Pläne, Tagebuch ---------- */
function defaults(){return {v:1,name:'',quants:10,gold:1,owned:[],outfits:{wolke:[],klotz:[],blub:[],mix:[]},
  garden:{plots:[],seeds:{},days:[]},plans:[],activePlan:null,diary:[],lastChapter:'e1.html'};}
function merge(def,o){o=o&&typeof o==='object'?o:{};const r=Object.assign(def,o);
  r.outfits=Object.assign({wolke:[],klotz:[],blub:[],mix:[]},o.outfits||{});
  for(const k of D.ORDER) r.outfits[k]=(r.outfits[k]||[]).filter(id=>D.ACCBY[id]);
  r.owned=(r.owned||[]).filter(id=>D.ACCBY[id]);
  const seen=new Set();for(const k of D.ORDER){r.outfits[k]=r.outfits[k].filter(id=>{if(seen.has(id))return false;seen.add(id);return true;});}
  r.garden=Object.assign({plots:[],seeds:{},days:[]},o.garden||{});
  return r;}
let mem=null;
function read(){try{const t=localStorage.getItem(KEY)||localStorage.getItem(OLDKEY);return merge(defaults(),t?JSON.parse(t):null);}catch(e){return mem||merge(defaults(),null);}}
let S=read();
const listeners=new Set();
function emit(why){listeners.forEach(f=>{try{f(S,why)}catch(e){console.error(e)}});}
function save(why){mem=S;try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){} emit(why);}
addEventListener('storage',e=>{if(e.key===KEY){S=read();emit('remote');}});

const Team={D,get:()=>S,on:f=>{listeners.add(f);return()=>listeners.delete(f);},esc,$,$$,reduced,
  update(fn,why){fn(S);save(why);},
  today:()=>Team.iso(new Date()),
  iso:d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* Besitz und Outfits */
Team.owns=id=>S.owned.includes(id);
Team.wearers=id=>D.ORDER.filter(c=>S.outfits[c].includes(id));
Team.wear=(c,id)=>{if(!Team.owns(id))return false;Team.update(s=>{D.ORDER.forEach(k=>{if(k!==c)s.outfits[k]=s.outfits[k].filter(x=>x!==id);});if(!s.outfits[c].includes(id))s.outfits[c].push(id);},'outfit');return true;};
Team.unwear=(c,id)=>Team.update(s=>{s.outfits[c]=s.outfits[c].filter(x=>x!==id);},'outfit');
Team.toggleWear=(c,id)=>{Team.wearers(id).includes(c)?Team.unwear(c,id):Team.wear(c,id);return Team.wearers(id).includes(c);};
Team.setOutfit=(c,list)=>Team.update(s=>{const ok=list.filter(id=>s.owned.includes(id));D.ORDER.forEach(k=>{if(k!==c)s.outfits[k]=s.outfits[k].filter(x=>!ok.includes(x));});s.outfits[c]=ok;},'outfit');

/* Quanten: Verdienen ist hier nur als Schnittstelle da. Die Plattform ruft earn() nur für geprüfte Leistung auf. */
Team.earn=(n,why)=>Team.update(s=>{s.quants+=n;},'quant:'+(why||''));
Team.earnGold=(n,why)=>Team.update(s=>{s.gold+=n;},'gold:'+(why||''));
Team.spend=n=>{if(S.quants<n)return false;Team.update(s=>{s.quants-=n;},'quant');return true;};
Team.logDay=()=>Team.update(s=>{const t=Team.today();if(!s.garden.days.includes(t))s.garden.days.push(t);},'day');

/* Zufallsziehung: Seltenheit nach Gewicht. Doppelte bringen das Quant zurück. */
Team.draw=function(opts){
  opts=opts||{};
  let item;
  if(opts.pick){item=D.ACCBY[opts.pick];}
  /* Erster Zug liefert immer ein gut sichtbares Teil (Review Branddesign 04.12.2026) */
  else if(!S.owned.length&&D.ACCBY.rainboots){item=D.ACCBY.rainboots;}
  else{
    const tot=Object.values(D.RARITY).reduce((a,r)=>a+r.w,0);let x=Math.random()*tot,rar='common';
    for(const r of Object.values(D.RARITY)){if(x<r.w){rar=r.id;break;}x-=r.w;}
    const pool=D.ACC.filter(a=>a.rarity===rar);item=pool[Math.floor(Math.random()*pool.length)];
  }
  const dup=Team.owns(item.id);
  Team.update(s=>{if(!dup)s.owned.push(item.id);},'draw');
  return {item,dup};
};

/* ---------- Icons ---------- */
Team.icon=kind=>kind==='gold'
 ?'<svg class="q" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#f6bd3b"/><path d="M12 5l1.6 4.4L18 11l-4.4 1.6L12 17l-1.6-4.4L6 11l4.4-1.6z" fill="#fff" opacity=".95"/></svg>'
 :'<svg class="q" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#4a97f2"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff" stroke-width="2" opacity=".92"/><circle cx="12" cy="12" r="2.3" fill="#fff"/></svg>';
Team.arrow='<svg viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8.5l6-6M3.5 2.5h5v5"/></svg>';

/* ---------- Kopfzeile ---------- */
/* Menü: Punkt in der Farbe der zuständigen Figur (Review Branddesign 04.12.2026): Flou lehrt und hütet den Karteikasten, Klotz plant, Blubb gärtnert, Mix trainiert */
const NAV=[['kapitel','Kapitel','index.html#kapitel','#b69be2'],['lernplan','Lernplan','lernplaene.html','#35b7b0'],['karteikasten','Karteikasten','karteikasten.html','#b69be2'],['garten','Garten','garten.html','#f5a9c7'],['mixer','Training','mixer.html','#f6be18']];
function buildHeader(){
  const cur=document.body.dataset.nav||'';
  const h=document.createElement('header');h.className='top';h.id='top';
  /* Öffentliche Seiten ohne Konto (Klassensitzung): nur die Marke, Link zur Startseite */
  if(document.body.hasAttribute('data-nonav')){h.innerHTML=`<div class="top-in"><a class="brand" href="/" aria-label="${BRAND} – Startseite"><img class="bm" src="img/brand/marke.svg" alt=""><span>${BRAND}</span></a></div>`;document.body.prepend(h);
    const on=()=>h.classList.toggle('on',scrollY>8);on();addEventListener('scroll',on,{passive:true});return;}
  h.innerHTML=`<div class="top-in"><a class="brand" href="index.html" aria-label="Flou – Startseite"><img class="bm" src="img/brand/marke.svg" alt=""><span>${BRAND}</span></a>
  <nav class="nav" aria-label="Hauptnavigation"><div class="links" id="links">${NAV.map(n=>`<a class="l" href="${n[2]}" style="--dot:${n[3]}"${n[0]===cur?' aria-current="page"':''}>${n[1]}</a>`).join('')}</div>
  ${document.body.hasAttribute('data-q')?`<a class="qpill" id="qpill" href="shop.html" aria-label="Quanten und goldene Quanten, zum Shop"><span>${Team.icon('q')}<b id="qn">0</b></span><span class="g">${Team.icon('gold')}<b id="gn">0</b></span></a>`:''}
  <button class="btn ghost menu" id="menu" aria-expanded="false" aria-controls="links">Menü</button></nav></div>`;
  document.body.prepend(h);
  const on=()=>h.classList.toggle('on',scrollY>8);on();addEventListener('scroll',on,{passive:true});
  $('#menu').onclick=()=>{const o=$('#links').classList.toggle('open');$('#menu').setAttribute('aria-expanded',o);};
  let last=[S.quants,S.gold];
  const upd=()=>{if(!$('#qn'))return;$('#qn').textContent=S.quants;$('#gn').textContent=S.gold;
    if(last[0]!==S.quants||last[1]!==S.gold){const p=$('#qpill');p.classList.remove('pop');void p.offsetWidth;p.classList.add('pop');}last=[S.quants,S.gold];};
  upd();Team.on(upd);
}

/* ---------- Toast, Konfetti ---------- */
let toastT;Team.toast=t=>{let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.className='toast';e.setAttribute('role','status');document.body.append(e);}
  e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2800);};
let cv,cx,parts=[],raf=0;
Team.confetti=function(o){
  if(reduced())return;o=o||{};
  if(!cv){cv=document.createElement('canvas');cv.id='confetti';document.body.append(cv);cx=cv.getContext('2d');}
  const dpr=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;
  const colors=o.colors||['#f47d31','#f6bd3b','#4a97f2','#7558cc','#46a35f','#f2a7c8'];
  const x=o.x==null?innerWidth/2:o.x,y=o.y==null?innerHeight/2:o.y,n=o.count||90;
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(o.speed||9)*(.35+Math.random());
    parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(o.lift||4),w:6+Math.random()*7,h:4+Math.random()*6,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:colors[i%colors.length],life:1,round:Math.random()<.3});}
  if(!raf)raf=requestAnimationFrame(tick);
  function tick(){cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,innerWidth,innerHeight);
    parts=parts.filter(p=>p.life>0&&p.y<innerHeight+30);
    for(const p of parts){p.vy+=.28;p.vx*=.985;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;p.life-=.0085;
      cx.save();cx.globalAlpha=Math.max(0,Math.min(1,p.life*1.6));cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;
      if(p.round){cx.beginPath();cx.arc(0,0,p.w/2.4,0,7);cx.fill();}else cx.fillRect(-p.w/2,-p.h/2,p.w,p.h);cx.restore();}
    raf=parts.length?requestAnimationFrame(tick):0;if(!parts.length)cx.clearRect(0,0,innerWidth,innerHeight);}
};

/* ---------- Figuren: iframe je Figur, Outfit kommt aus dem Speicher ---------- */
const insts=[];const waits=[];
Team.insts=insts;
function mountFrame(host,id,extra){
  const c=D.CHARS[id];
  const fr=document.createElement('iframe');fr.title=c.name;fr.tabIndex=-1;fr.setAttribute('aria-hidden','true');
  fr.src='team/characters/'+id+'.html';host.append(fr);
  const inst={id,frame:fr,last:'',ready:false,
    send(d){if(!fr.contentWindow)return;fr.contentWindow.postMessage(Object.assign({type:'lernteam-v2'},d),'*');},
    outfit(force){const list=S.outfits[id].filter(a=>D.ACCBY[a]);const j=JSON.stringify(list);if(!force&&j===inst.last)return;inst.last=j;inst.send({accessories:list});},
    play(g){return new Promise(res=>{if(reduced()){inst.send({gesture:g});return res({id:g,status:'completed'});}
      const w={inst,g,res};waits.push(w);inst.send({gesture:g});setTimeout(()=>{const i=waits.indexOf(w);if(i>-1){waits.splice(i,1);res({id:g,status:'timeout'});}},7000);});},
    idle(){inst.send({idle:true});}};
  fr.addEventListener('load',()=>{inst.ready=true;inst.outfit(true);if(extra&&extra.onload)extra.onload(inst);});
  insts.push(inst);return inst;
}
addEventListener('message',e=>{const d=e.data;if(!d||d.type!=='lernteam-event')return;
  if(d.event==='end'){for(let i=waits.length-1;i>=0;i--){const w=waits[i];if(w.inst.frame.contentWindow===e.source&&(w.g===d.id)){waits.splice(i,1);w.res({id:d.id,status:d.status});}}}});
Team.on(()=>{insts.forEach(i=>i.ready&&i.outfit());});

/* Eine Figur frei einbetten */
Team.character=function(host,id,extra){host.classList.add('figure-host');return mountFrame(host,id,extra);};
/* Gemeinsame Bühne mit allen vieren. opts: ids, named, onPick, select */
Team.stage=function(el,opts){
  opts=opts||{};const ids=opts.ids||D.ORDER;el.classList.add('stage');if(opts.named)el.classList.add('named');
  el.innerHTML='';const out={};
  ids.forEach(id=>{const c=D.CHARS[id];
    const m=document.createElement('div');m.className='member';m.dataset.id=id;m.style.setProperty('--c',c.color);
    m.innerHTML=`<button class="figure" type="button" aria-label="${esc(c.name)}: ${esc(c.role)}" data-id="${id}"></button><span class="nm">${esc(c.name)}</span>`;
    el.append(m);out[id]=mountFrame($('.figure',m),id);
    $('.figure',m).addEventListener('click',e=>{e.stopPropagation();opts.onPick&&opts.onPick(id,e);});});
  out.select=id=>{$$('.member',el).forEach(m=>m.classList.toggle('sel',m.dataset.id===id));};
  /* Figur unter dem Zeiger (für Ziehen und Ablegen) */
  out.at=(x,y)=>{const ms=$$('.member',el);let best=null,bd=1e9;
    for(const m of ms){const r=$('.figure',m).getBoundingClientRect();const w=r.width;
      if(x>r.left+w*.04&&x<r.right-w*.04&&y>r.top+r.height*.12&&y<r.bottom){const d=Math.hypot(x-(r.left+w/2),y-(r.top+r.height*.5));if(d<bd){bd=d;best=m.dataset.id;}}}
    return best;};
  out.hover=id=>{$$('.member',el).forEach(m=>m.classList.toggle('drop',m.dataset.id===id));};
  return out;
};

/* Gelegentliche Zusatzbewegungen (nur Startseite) */
Team.ambient=function(list,busyFn){
  const turns=new Map(),timers=[];let lastAt=-1e9;
  const sched=(i,idx,delay)=>timers.push(setTimeout(()=>{
    if(document.hidden||reduced()||(busyFn&&busyFn(i.id))||Date.now()-lastAt<2800){sched(i,idx,2000+Math.random()*2000);return;}
    const n=turns.get(i)||0,g=i.id==='mix'&&n%2===0?'shake':n%2===0?'bounce':'sway';
    turns.set(i,n+1);lastAt=Date.now();i.play(g);sched(i,idx,13000+Math.random()*14000);},delay));
  list.forEach((i,idx)=>sched(i,idx,6500+idx*1500+Math.random()*1500));
  return()=>timers.forEach(clearTimeout);
};

/* ---------- Testmodus ---------- */
function devPanel(){
  const b=document.createElement('button');b.className='devlink';b.type='button';b.textContent='Testmodus';
  const p=document.createElement('div');p.className='dev';p.innerHTML=`<b>Testwerkzeuge für die Vorschau</b>
    <button data-a="q">+5 Quanten</button><button data-a="q100">+100 Quanten</button><button data-a="g">+1 goldener Quant</button><button data-a="d">Lerntag hinzufügen</button><button data-a="all">Alles freischalten</button><button data-a="r">Alles zurücksetzen</button>`;
  document.body.append(p);
  if(/[?&]dev=1/.test(location.search)||localStorage.getItem('lernpfad-dev')==='1')document.body.append(b);
  b.onclick=()=>p.classList.toggle('on');
  p.onclick=e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;
    if(a==='q')Team.earn(5,'test');
    if(a==='q100'){Team.earn(100,'test');Team.earnGold(5,'test');}
    if(a==='g')Team.earnGold(1,'test');
    if(a==='d')Team.update(s=>{const d=Team.iso(new Date(Date.now()+864e5*(s.garden.days.length+1)));s.garden.days.push(d);},'day');
    if(a==='all')Team.update(s=>{s.owned=D.ACC.map(x=>x.id);},'draw');
    if(a==='r'&&confirm('Alle Daten dieser Vorschau löschen?')){S=defaults();save('reset');location.reload();}};
  if(/[?&]dev=1/.test(location.search))p.classList.add('on');
}


/* ---------- Belohnung (1.12.2026): Jeder geschlossene Niveau-Ring bringt Quanten (Ankommen 1, Erarbeiten 2, Abi 3).
   Jedes abgeschlossene Unterkapitel schaltet Pflanzenarten frei. Die Reihenfolge ist gemischt, nach dem letzten Unterkapitel ist alles frei. ---------- */
const GSTART=["klee", "gaenseblume", "loewenzahn", "ziergras", "margerite"];
const GORDER=["mohn", "kornblume", "basilikum", "karotte", "ehrenpreis", "hasel", "ringelblume", "farn", "minze", "seerose", "kamille", "birke", "tulpe", "erdbeere", "storchschnabel", "lavendel", "petersilie", "apfel", "wegwarte", "schnittlauch", "glockenblume", "pilz", "teichrose", "kosmee", "tomate", "holunder", "aster", "melisse", "fingerkraut", "sonnenblume", "weide", "rudbeckia", "thymian", "kirsche", "akelei", "hyazinthe", "kuerbis", "lupine", "brennnessel", "tanne", "sonnenhut", "rosmarin", "malve", "johannisbeere", "schwertlilie", "rittersporn", "linde", "kornrade", "oregano", "zinnie", "pampasgras", "birne", "salbei", "rohrkolben", "lilie", "mais", "ahorn", "dahlie", "fingerhut", "seerose2", "buche", "koenigskerze", "pflaume", "blutweiderich", "pfingstrose", "kastanie", "pfeilkraut", "vergiss", "eiche", "rose"];
const GNAME={"klee": "Klee", "gaenseblume": "Gänseblümchen", "loewenzahn": "Löwenzahn", "ziergras": "Ziergras", "margerite": "Margerite", "mohn": "Mohn", "kornblume": "Kornblume", "basilikum": "Basilikum", "karotte": "Karotte", "ehrenpreis": "Ehrenpreis", "hasel": "Haselstrauch", "ringelblume": "Ringelblume", "farn": "Farn", "minze": "Minze", "seerose": "Seerose", "kamille": "Kamille", "birke": "Birke", "tulpe": "Tulpe", "erdbeere": "Erdbeere", "storchschnabel": "Storchschnabel", "lavendel": "Lavendel", "petersilie": "Petersilie", "apfel": "Apfelbäumchen", "wegwarte": "Wegwarte", "schnittlauch": "Schnittlauch", "glockenblume": "Glockenblume", "pilz": "Fliegenpilz", "teichrose": "Teichrose", "kosmee": "Schmuckkörbchen", "tomate": "Tomate", "holunder": "Holunder", "aster": "Aster", "melisse": "Zitronenmelisse", "fingerkraut": "Fingerkraut", "sonnenblume": "Sonnenblume", "weide": "Weide", "rudbeckia": "Rudbeckie", "thymian": "Thymian", "kirsche": "Kirschbaum", "akelei": "Akelei", "hyazinthe": "Wasserhyazinthe", "kuerbis": "Kürbis", "lupine": "Lupine", "brennnessel": "Brennnessel", "tanne": "Tanne", "sonnenhut": "Sonnenhut", "rosmarin": "Rosmarin", "malve": "Malve", "johannisbeere": "Johannisbeere", "schwertlilie": "Sumpf-Schwertlilie", "rittersporn": "Rittersporn", "linde": "Linde", "kornrade": "Kornrade", "oregano": "Oregano", "zinnie": "Zinnie", "pampasgras": "Pampasgras", "birne": "Birnbaum", "salbei": "Salbei", "rohrkolben": "Rohrkolben", "lilie": "Lilie", "mais": "Mais", "ahorn": "Ahorn", "dahlie": "Dahlie", "fingerhut": "Fingerhut", "seerose2": "Weiße Seerose", "buche": "Buche", "koenigskerze": "Königskerze", "pflaume": "Pflaumenbaum", "blutweiderich": "Blutweiderich", "pfingstrose": "Pfingstrose", "kastanie": "Kastanie", "pfeilkraut": "Pfeilkraut", "vergiss": "Vergissmeinnicht", "eiche": "Eiche", "rose": "Rose"};
const RINGQ={n1:1,n2:2,n3:3},RINGN={n1:'Ankommen',n2:'Erarbeiten',n3:'Abiturniveau'};
Team.plantsAll=()=>GSTART.concat(GORDER);
Team.plantName=id=>GNAME[id]||id;
Team.plantsUnlocked=()=>{const N=Object.keys(window.LPMAN||{}).length||1,c=((S.rew&&S.rew.ch)||[]).length,R=GORDER.length;return GSTART.concat(GORDER.slice(0,c>=N?R:Math.floor(c*R/N)));};
/* Auf der Plattform (Lovable) rechnet der Server die Quanten aus Lerntagen und geschlossenen Ringen (src/lib/ring-quants.ts). Hier werden die Ringe nur vermerkt, damit sie nach einem Kapitel-Reset erhalten bleiben. */
const PLATFORM=()=>!!(window.LPTeamBridge||document.querySelector('script[src*="lernpfad-sync"]'));
function rewards(){const MAN=window.LPMAN;if(!MAN)return null;const plat=PLATFORM();let ix={};try{ix=JSON.parse(localStorage.getItem('lernpfad-index')||'{}')||{};}catch(e){}
  const CH=ix.chapters||{},rw=S.rew||{},have=new Set(rw.rings||[]),haveC=new Set(rw.ch||[]),newR=[],newC=[];
  for(const id in MAN){const m=MAN[id],c=CH[id];let any=false,all=true;
    for(const l of ['n1','n2','n3']){const tot=(m.levels&&m.levels[l])||0;if(!tot)continue;any=true;
      const left=c&&c.levels&&c.levels[l]?Math.min(tot,c.levels[l].left):tot;
      if(left===0){if(!have.has(id+':'+l))newR.push([id,l]);}else all=false;}
    if(any&&all&&!haveC.has(id))newC.push(id);}
  if(!newR.length&&!newC.length)return null;
  const before=Team.plantsUnlocked();let q=0;
  Team.update(s=>{s.rew=s.rew||{};s.rew.rings=s.rew.rings||[];s.rew.ch=s.rew.ch||[];newR.forEach(([id,l])=>{s.rew.rings.push(id+':'+l);q+=RINGQ[l];});newC.forEach(id=>s.rew.ch.push(id));if(!plat)s.quants+=q;},'quant:ring');
  const neu=Team.plantsUnlocked().filter(x=>!before.includes(x));
  if(neu.length)Team.update(s=>{s.garden.neu=[...new Set([...(s.garden.neu||[]),...neu])];},'garden');
  return {q,rings:newR,ch:newC,neu,MAN};}
function rewardToast(r){if(!r)return;const L=[];
  if(r.q){const one=r.rings.length===1?r.rings[0]:null;L.push('<b>+'+r.q+(r.q===1?' Quant':' Quanten')+'</b> '+(one?'· '+RINGN[one[1]]+' in '+esc((r.MAN[one[0]]||{}).title||one[0])+' geschafft':'für '+r.rings.length+' geschaffte Niveaus'));}
  if(r.neu.length)L.push('<b>Neu im Garten:</b> '+r.neu.map(id=>esc(GNAME[id]||id)).join(', '));
  if(!L.length)return;const t=document.createElement('div');t.className='rew-toast';t.setAttribute('role','status');t.innerHTML=L.map(x=>'<div>'+x+'</div>').join('');
  t.style.cssText='position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:999;max-width:min(520px,calc(100vw - 32px));background:var(--bg,#fff);color:var(--ink,#222);border-radius:18px;padding:12px 18px;box-shadow:0 8px 30px rgba(0,0,0,.18);font-size:15px;line-height:1.4;transition:opacity .6s';
  document.body.append(t);setTimeout(()=>{t.style.opacity='0';setTimeout(()=>t.remove(),700);},7000);}
Team.rewards=()=>{const r=rewards();rewardToast(r);return r;};

/* ---------- Start ---------- */
Team.ready=fn=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn):fn();
Team.ready(()=>{try{Team.rewards();}catch(e){console.error(e);}buildHeader();devPanel();});

/* Sprüche: Beutelprinzip, damit sich nichts wiederholt, bis alle durch sind. Der Stand bleibt zwischen Besuchen erhalten. */
Team.wearer=id=>Team.wearers(id)[0]||null;
(function(){
  const QK='lernpfad-team-quips';let bag={};
  try{bag=JSON.parse(localStorage.getItem(QK)||'{}')||{};}catch(e){}
  Team.nextQuip=id=>{
    const pool=(window.TEAMQUIPS||{})[id]||[];if(!pool.length)return '';
    let b=bag[id];if(!b||!Array.isArray(b.left)||b.n!==pool.length){b={n:pool.length,left:[],last:-1};}
    if(!b.left.length){b.left=pool.map((_,i)=>i).filter(i=>i!==b.last||pool.length<2);
      for(let i=b.left.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b.left[i],b.left[j]]=[b.left[j],b.left[i]];}}
    const i=b.left.pop();b.last=i;bag[id]=b;
    try{localStorage.setItem(QK,JSON.stringify(bag));}catch(e){}
    return pool[i];};
  /* Zwischendurch ein Spruch in der Sprechblase der Seite, danach kehrt der alte Text zurück */
  Team.chatter=(id,el,opts)=>{opts=opts||{};let t=null,hold=null;
    const go=()=>{ if(document.hidden||(opts.busy&&opts.busy())){t=setTimeout(go,4000);return;}
      if(el.querySelector('a,button,input,select')){t=setTimeout(go,8000);return;}
      const old=el.innerHTML,q=Team.nextQuip(id);if(!q){return;}
      el.textContent=q;el.dataset.chat='1';
      hold=setTimeout(()=>{if(el.dataset.chat==='1'&&el.textContent===q){el.innerHTML=old;}delete el.dataset.chat;},2000+q.length*60);
      t=setTimeout(go,(opts.min||16000)+Math.random()*(opts.span||14000));};
    t=setTimeout(go,(opts.first||9000)+Math.random()*5000);return()=>{clearTimeout(t);clearTimeout(hold);};};
})();
window.Team=Team;
})();
