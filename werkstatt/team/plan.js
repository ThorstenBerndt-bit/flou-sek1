/* Lernplan-Rechnung. Eine Quelle für Lernplanbauer (lernplan.html) und Planübersicht (lernplaene.html).
   Ein Plan besteht aus Bausteinen „Kapitel × Niveau“ (Schlüssel 'E3|n2'). Erledigt wird ein Baustein durch echten
   Fortschritt im Kapitel (lernpfad-index, wird von jeder Kapitelseite geschrieben) oder durch Abhaken im Plan (credit).
   Der Rest wird jedes Mal neu auf die verbleibenden Lerntage verteilt: Rückstand und Vorsprung gleichen sich so von selbst aus. */
(function(){
const D=window.TEAMDATA,Team=window.Team,MAN=window.LPMAN||{};
const LV=['n1','n2','n3'],LVN={n1:'Ankommen',n2:'Erarbeiten',n3:'Abiturniveau'};
const ZONES={
  turbo:{id:'turbo',n:'Turbo',c:'var(--orange)',k:'Basis-BEs sicher abräumen.',p:'Damit du sicher die Basis-BEs abräumst. Wir holen die Punkte, die in jeder Klausur drankommen.',l:['Ankommen in jedem Kapitel','die wichtigsten Teile vom Erarbeiten']},
  normalo:{id:'normalo',n:'Normalo',c:'var(--blue)',k:'Verstehen und anwenden.',p:'Der rund laufende Plan. Du verstehst die Themen und kannst sie anwenden.',l:['Ankommen und Erarbeiten komplett','Teile vom Abiturniveau','etwas Luft zum Wiederholen']},
  ruhe:{id:'ruhe',n:'In aller Ruhe',c:'var(--green)',k:'Alles, mit Zeit zum Wiederholen.',p:'Du nimmst alles mit, Schritt für Schritt. Für ein gutes Gefühl am Klausurtag.',l:['alle drei Niveaus','alle Abituraufgaben','reichlich Zeit zum Wiederholen']}
};
/* Anteil je Niveau und Zeitfaktor (Puffer zum Wiederholen) je Tempo */
const SHARE={turbo:{n1:1,n2:.5,n3:0},normalo:{n1:1,n2:1,n3:.5},ruhe:{n1:1,n2:1,n3:1}};
const FACT={turbo:1,normalo:1.1,ruhe:1.25};
const mins=code=>D.minOf(code);
const chMin=(code,zone)=>{const[a,b,c]=mins(code),s=SHARE[zone];return (a*s.n1+b*s.n2+c*s.n3)*FACT[zone];};
const total=(codes,zone)=>codes.reduce((s,c)=>s+chMin(c,zone),0);
const fmtH=m=>m<55?Math.max(5,Math.round(m/5)*5)+' min':(Math.round(m/30)/2).toString().replace('.',',')+' h';
const r5=m=>Math.max(5,Math.round(m/5)*5);
const daysUntil=iso=>{const d=new Date(iso+'T00:00:00'),t=new Date(Team.today()+'T00:00:00');return Math.round((d-t)/864e5);};
const dateDe=iso=>new Date(iso+'T00:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'});
const dateShort=iso=>new Date(iso+'T00:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'long'});
const chInfo=code=>{for(const t of D.TB){const c=t.ch.find(x=>x[0]===code);if(c)return{code,title:c[1],area:t.short,color:t.color};}return{code,title:code,area:'',color:'#999'};};
const ORDER=D.TB.flatMap(t=>t.ch.map(c=>c[0])).filter(c=>D.EXIST.has(c));

/* Lerntage: JS-Wochentag (0 = Sonntag) */
const WD=[['Mo',1],['Di',2],['Mi',3],['Do',4],['Fr',5],['Sa',6],['So',0]];
const PRESET={1:[3],2:[2,5],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5],6:[1,2,3,4,5,6],7:[1,2,3,4,5,6,0]};
const addDays=(iso,n)=>{const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+n);return Team.iso(d);};
const sessionDates=(from,to,wd)=>{const out=[];let d=from,g=0;while(d<=to&&g++<800){const w=new Date(d+'T00:00:00').getDay();if(wd.includes(w))out.push(d);d=addDays(d,1);}return out;};
const wdLabel=wd=>WD.filter(([n,v])=>wd.includes(v)).map(x=>x[0]).join(', ');
const dayDe=iso=>new Date(iso+'T00:00:00').toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric'});
const dayLong=iso=>new Date(iso+'T00:00:00').toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
/* letzter Lerntag: bei Klausur und Abitur der Tag vor dem Termin, beim Auffrischen der Termin selbst */
const lastDay=p=>p.ziel==='auffrischen'?p.date:addDays(p.date,-1);

/* Bausteine: je Themenbereich erst Ankommen und Erarbeiten aller gewählten Kapitel, danach das Abiturniveau.
   m = Ziel-Minuten des Bausteins (ohne Puffer).
   skip (aus dem Klotz-Check): {Kapitel: 1} = Ankommen entfällt, {Kapitel: 1.5} = Ankommen entfällt und Erarbeiten zählt zur Hälfte.
   Das erste verbleibende Niveau zählt mindestens zur Hälfte. */
function buildItems(codes,zone,skip){
  const sel=new Set(codes),out=[];skip=skip||{};
  const push=(c,l)=>{const i=LV.indexOf(l),sk=Math.min(skip[c]||0,2),from=Math.floor(sk);if(i<from)return;
    const tot=mins(c)[i]||0,s=i===from&&sk%1?.5:Math.max(SHARE[zone][l],from&&i===from?.5:0);if(tot>0&&s>0)out.push({k:c+'|'+l,c,l,s,m:Math.round(tot*s)});};
  for(const t of D.TB){const cs=t.ch.map(c=>c[0]).filter(c=>sel.has(c)&&D.EXIST.has(c));
    cs.forEach(c=>{push(c,'n1');push(c,'n2');});cs.forEach(c=>push(c,'n3'));}
  return out;
}

/* echter Fortschritt aus den Kapiteln: erledigte Minuten je Niveau, skaliert auf die Minuten aus dem Build */
function index(){try{return JSON.parse(localStorage.getItem('lernpfad-index')||'{}')||{};}catch(e){return {};}}
function realDone(ix,c,l){
  const ch=ix.chapters&&ix.chapters[c],lv=ch&&ch.levels&&ch.levels[l];if(!lv||!lv.tot)return 0;
  const full=mins(c)[LV.indexOf(l)]||lv.tot;return full*Math.max(0,Math.min(1,(lv.tot-lv.left)/lv.tot));
}
/* Stand je Baustein: done (Minuten), left, fertig, Quelle */
function status(p,ix){
  ix=ix||index();const out={};
  for(const it of p.items){const real=Math.min(it.m,realDone(ix,it.c,it.l)),cr=Math.min(it.m,(p.credit&&p.credit[it.k])||0),done=Math.max(real,cr);
    out[it.k]={done,left:Math.max(0,it.m-done),fin:it.m-done<=.5,real};}
  return out;
}
const leftAll=(p,st)=>p.items.reduce((s,it)=>s+st[it.k].left,0);

/* Rest auf Lerntage verteilen. reserved[k] = bis wohin ein Baustein schon für heute eingeplant ist. */
function schedule(p,from,st,reserved){
  reserved=reserved||{};const f=FACT[p.zone]||1;
  const pieces=[];for(const it of p.items){const a=Math.max(st[it.k].done,reserved[it.k]||0);if(it.m-a>.5)pieces.push({k:it.k,c:it.c,l:it.l,a,b:it.m});}
  let dates=sessionDates(from,lastDay(p),p.weekdays);if(!dates.length)return [];
  const tot=pieces.reduce((s,x)=>s+(x.b-x.a),0);if(!tot)return [];
  const cap=Math.max(10/f,tot/dates.length),out=[];let i=0,pos=pieces.length?pieces[0].a:0;
  for(const date of dates){let room=cap;const rows=[];
    while(i<pieces.length&&room>.5){const pc=pieces[i],rest=pc.b-pos;
      let take=Math.min(rest,room);if(rest-take<5)take=rest;          /* keine Schnipsel unter 5 min */
      else if(take<10&&rows.length)break;
      rows.push({k:pc.k,c:pc.c,l:pc.l,a:pos,b:pos+take});room-=take;pos+=take;
      if(pc.b-pos<=.5){i++;pos=i<pieces.length?pieces[i].a:0;}}
    if(rows.length)out.push({date,rows,min:rows.reduce((s,r)=>s+(r.b-r.a),0)*f});
    if(i>=pieces.length)break;}
  if(i<pieces.length){const last=out[out.length-1]||{date:dates[dates.length-1],rows:[],min:0};if(!out.length)out.push(last);
    for(;i<pieces.length;i++){last.rows.push({k:pieces[i].k,c:pieces[i].c,l:pieces[i].l,a:pos,b:pieces[i].b});last.min+=(pieces[i].b-pos)*f;pos=i+1<pieces.length?pieces[i+1].a:0;}}
  return out;
}

/* neuen Plan anlegen */
function create(o){
  const items=buildItems(o.chapters,o.zone,o.skip);
  const p={v:2,id:'p'+Date.now().toString(36),name:o.name,ziel:o.ziel,date:o.date,zone:o.zone,weekdays:[...o.weekdays],chapters:[...o.chapters],items,credit:{},day:null};if(o.skip&&Object.keys(o.skip).length)p.skip=Object.assign({},o.skip);
  rebase(p);return p;
}
/* Ergebnis eines Klotz-Checks in einen laufenden Plan übernehmen: Kürzungen für die geprüften Kapitel, Zusatzkapitel, neu verteilen */
function applyDiag(p,codes,skip,extra){
  const old=p.items;p.skip=p.skip||{};codes.forEach(c=>{if(skip[c])p.skip[c]=skip[c];else delete p.skip[c];});
  const all=new Set(p.chapters.concat(extra||[]));p.chapters=ORDER.filter(c=>all.has(c));
  p.items=buildItems(p.chapters,p.zone,p.skip);
  p.items.forEach(it=>{const o=old.find(x=>x.k===it.k);if(o&&p.credit[it.k])p.credit[it.k]=Math.min(it.m,p.credit[it.k]*it.m/o.m);});
  Object.keys(p.credit).forEach(k=>{if(!p.items.some(it=>it.k===k))delete p.credit[k];});
  return rebase(p);
}
/* Neustart ab heute: Rückstand vergessen, Rest gleichmäßig verteilen */
function rebase(p,ix){
  const st=status(p,ix),left=leftAll(p,st),n=Math.max(1,sessionDates(Team.today(),lastDay(p),p.weekdays).length);
  p.start=Team.today();p.base=left;p.sessions=n;p.perDay=r5(left*(FACT[p.zone]||1)/n);p.day=null;return p;
}
/* alte Pläne (nur Kapitel abgehakt) übernehmen */
function migrate(p){
  if(p.v===2&&p.items)return false;
  p.items=buildItems(p.chapters||[],p.zone||'normalo',p.skip);p.credit={};
  (p.done||[]).forEach(c=>p.items.filter(it=>it.c===c).forEach(it=>p.credit[it.k]=it.m));
  p.weekdays=p.weekdays||[1,3,5];p.v=2;delete p.done;delete p.minutes;rebase(p);return true;
}

/* Soll und Ist: wie viel sollte seit Planstart geschafft sein (Lerntage vor heute), wie viel ist es */
function pace(p,st){
  const today=Team.today(),past=sessionDates(p.start,addDays(today,-1),p.weekdays).length;
  const all=Math.max(1,past+sessionDates(today,lastDay(p),p.weekdays).length);
  const soll=p.base*Math.min(1,past/all),ist=p.base-leftAll(p,st),unit=p.base/all||1;
  return {soll,ist,diff:ist-soll,units:(ist-soll)/unit,past,all};
}

/* Heute: Einheit festhalten, damit die Liste beim Abhaken stehen bleibt */
function today(p,st){
  const t=Team.today();
  if(p.day&&p.day.date===t)return p.day;
  const sch=schedule(p,t,st);
  if(sch.length&&sch[0].date===t){p.day={date:t,rows:sch[0].rows.map(r=>({k:r.k,a:r.a,b:r.b}))};return p.day;}
  return null;
}
/* einen Baustein vorziehen (für heute dazunehmen) */
function pull(p,st){
  const t=Team.today(),res={};if(!p.day||p.day.date!==t)p.day={date:t,rows:[]};
  p.day.rows.forEach(r=>res[r.k]=Math.max(res[r.k]||0,r.b));
  const it=p.items.find(it=>Math.max(st[it.k].done,res[it.k]||0)<it.m-.5);if(!it)return null;
  const a=Math.max(st[it.k].done,res[it.k]||0),b=Math.min(it.m,a+Math.max(15,p.perDay/(FACT[p.zone]||1)));
  const row={k:it.k,a,b:it.m-b<5?it.m:b};p.day.rows.push(row);return row;
}
const reservedOf=p=>{const r={};if(p.day&&p.day.date===Team.today())p.day.rows.forEach(x=>r[x.k]=Math.max(r[x.k]||0,x.b));return r;};
const itemOf=(p,k)=>p.items.find(it=>it.k===k);
const pageOf=c=>D.pageOf(c);

Team.plan={LV,LVN,ZONES,SHARE,FACT,chMin,total,fmtH,r5,daysUntil,dateDe,dateShort,chInfo,ORDER,WD,PRESET,addDays,sessionDates,wdLabel,dayDe,dayLong,lastDay,
  buildItems,applyDiag,index,status,leftAll,schedule,create,rebase,migrate,pace,today,pull,reservedOf,itemOf,pageOf};
})();
