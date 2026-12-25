/* ---------- sim: Designsprache der Simulationen (themen/Simulationen_Leitfaden.md) ---------- */
/* Farben mit Aufgabe (wie in den Laboren), Federn, Regler mit Rastung oder Gewicht, Geräte in 2D. */
var SIM=(function(){
  const C={kupfer:'#c98a4b',ink:'var(--ink)',mech:'#5a5650',gelb:'#f6bd3b',lila:'#7558cc',front:'#fbf6ef',rot:'#de5a3c',blau:'#4a97f2',gruen:'#46a35f',orange:'#e9602b',metall:'#b8bcc4',dunkel:'#3f3c38'};
  const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const DYN=1; /* Dynamik: 0 nüchtern, 1 Standard, 2 überdreht */
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const S=(x)=>({x:x,v:0});
  /* gedämpfte Feder, bildratenunabhängig durch feste Teilschritte */
  function feder(o,ziel,k,d,dt){
    if(RM){o.x=ziel;o.v=0;return;}
    const dd=d*(DYN<1?1+(1-DYN)*1.6:1-(DYN-1)*0.6);let n=Math.max(1,Math.ceil(dt/0.008)),h=dt/n;
    while(n--){o.v+=(-k*(o.x-ziel)-dd*o.v)*h;o.x+=o.v*h;}
  }
  const ruht=(o,ziel,eps)=>Math.abs(o.x-ziel)<(eps||0.002)&&Math.abs(o.v)<(eps||0.002)*20;
  const ticks=[];let last=0;
  function loop(now){const dt=Math.min(0.05,(now-(last||now))/1000);last=now;ticks.forEach(t=>{const e=t.el();if(e&&e.offsetParent!==null)t.fn(dt);});requestAnimationFrame(loop);}
  requestAnimationFrame(loop);
  const on=(el,fn)=>ticks.push({el:typeof el==='function'?el:()=>el,fn});

  /* Regler: ersetzt die Optik eines input[type=range]. Das input bleibt (Tastatur, Wert, input-Ereignis). */
  function regler(inp){
    if(!inp||inp._rg) return;inp._rg=1;
    const min=+inp.min,max=+inp.max,st=+inp.step||1,n=Math.round((max-min)/st);
    const rast=inp.dataset.art?inp.dataset.art==='rast':n<=16;
    const mk=(c,p)=>{const e=document.createElement('div');e.className=c;if(p)p.appendChild(e);return e;};
    const rg=mk('rg'),bahn=mk('rg-bahn',rg),fuell=mk('rg-fuell',bahn);
    if(rast) for(let k=0;k<=n;k++) mk('rg-rast',bahn).style.left=(k/n*100)+'%';
    const knopf=mk('rg-knopf',bahn);
    inp.parentNode.insertBefore(rg,inp);rg.appendChild(inp);inp.classList.add('rg-nativ');
    const fr=()=>(+inp.value-min)/(max-min);
    const K=S(fr()),Fl=S(fr()),G=S(0);let grab=false,roh=K.x,kst=0,prev=K.x,puls=0,alt='',gleit=null;
    const setze=f=>{const v=String(+(min+Math.round(cl(f,0,1)*(max-min)/st)*st).toFixed(6));
      if(inp.value!==v){inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}));if(rast)puls=1;}};
    const zieh=e=>{const r=bahn.getBoundingClientRect();let f=(e.clientX-r.left)/r.width;
      roh=rast?cl(f,0,1):(f<0?f*0.25:f>1?1+(f-1)*0.25:f);
      /* Tippen weit weg vom Knopf: der Wert gleitet hin, die Szene fließt mit */
      if(!rast&&!RM&&e.type==='pointerdown'&&Math.abs(cl(f,0,1)-fr())>0.04){G.x=fr();G.v=0;gleit=cl(f,0,1);return;}
      gleit=null;setze(f);};
    rg.addEventListener('pointerdown',e=>{grab=true;rg.classList.add('greif');try{rg.setPointerCapture(e.pointerId);}catch(x){}zieh(e);e.preventDefault();inp.focus({preventScroll:true});});
    rg.addEventListener('pointermove',e=>{if(grab)zieh(e);});
    const los=()=>{if(grab)inp.dispatchEvent(new Event('change',{bubbles:true}));grab=false;rg.classList.remove('greif');};
    rg.addEventListener('pointerup',los);rg.addEventListener('pointercancel',los);
    inp.addEventListener('keydown',()=>{gleit=null;});
    on(rg,dt=>{
      if(gleit!==null){feder(G,gleit,170,26,dt);setze(G.x);if(ruht(G,gleit,0.002)){setze(gleit);gleit=null;}}
      const z=fr();
      if(grab){K.x=roh;K.v=0;}else feder(K,z,rast?700:520,rast?24:22,dt);
      feder(Fl,z,rast?900:260,rast?44:24,dt);
      const v=(K.x-prev)/Math.max(dt,0.001);prev=K.x;
      kst+=((rast||RM?0:Math.min(1,Math.abs(v)/2.5))-kst)*0.3;puls*=Math.exp(-dt*9);
      const s=(K.x*100).toFixed(2)+'|'+(1+0.34*kst+0.16*puls).toFixed(3)+'|'+(1-0.12*kst+0.16*puls).toFixed(3)+'|'+(cl(Fl.x,0,1)*100).toFixed(2);
      if(s===alt) return;alt=s;const p=s.split('|');
      knopf.style.left=p[0]+'%';knopf.style.transform='scale('+p[1]+','+p[2]+')';fuell.style.width=p[3]+'%';
    });
  }
  const reglerIn=root=>[].forEach.call(root.querySelectorAll('input[type=range]'),regler);
  /* jede Simulation nach Leitfaden bekommt die Regler, auch ohne eigenen Aufruf */
  const alle=()=>[].forEach.call(document.querySelectorAll('.lab[data-simstil]'),reglerIn);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(alle,0));else setTimeout(alle,0);

  /* Messwert fliegt als Kärtchen vom Gerät an sein Ziel */
  function flug(text,von,ziel,fertig){
    if(RM||!ziel||!document.body.animate){fertig&&fertig();return;}
    const e=document.createElement('div');e.className='sim-flug';e.textContent=text;document.body.appendChild(e);
    const w=e.offsetWidth,h=e.offsetHeight,x0=von.x-w/2,y0=von.y-h/2,z=ziel.getBoundingClientRect(),x1=z.left+z.width/2-w/2,y1=z.top+z.height/2-h/2;
    const a=e.animate([{transform:'translate('+x0+'px,'+y0+'px) scale(.7)',opacity:.4},{transform:'translate('+((x0+x1)/2)+'px,'+(Math.min(y0,y1)-34)+'px) scale(1.08)',opacity:1,offset:.45},{transform:'translate('+x1+'px,'+y1+'px) scale(.92)',opacity:1}],{duration:460,easing:'cubic-bezier(.3,.1,.3,1)'});
    a.onfinish=()=>{e.remove();fertig&&fertig();};
  }

  /* ---- Zeichnen (SVG-Text). Echte Dinge: Fläche + Kontur. Modellgrößen: flach, ohne Kontur. ---- */
  const KT='stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  const box=(x,y,w,h,r,f)=>'<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="'+r+'" fill="'+f+'" '+KT+'/>';
  const txt=(x,y,s,o)=>{o=o||{};return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+(o.a||'start')+'" style="font-size:'+(o.g||14)+'px;font-weight:'+(o.w||700)+';fill:'+(o.f||'var(--ink)')+';font-variant-numeric:tabular-nums">'+s+'</text>';};
  const tisch=(TY,W,H)=>box(40,TY+10,10,H,0,'var(--bg)')+box(W-50,TY+10,10,H,0,'var(--bg)')+box(14,TY,W-28,13,5,'var(--bg)');
  const schatten=(x,w,TY)=>'<rect x="'+(x-w/2).toFixed(1)+'" y="'+(TY+2)+'" width="'+w+'" height="4" rx="2" fill="var(--ink)" opacity=".13"/>';
  function stativ(xs,ya,xe,TY){
    return schatten(xs,76,TY)+'<path d="M'+(xs-36)+' '+TY+' h72 l-20 -15 h-32z" fill="'+C.mech+'" '+KT+'/>'+box(xs-4,ya-14,8,TY-15-ya+14,3,C.mech)
      +box(Math.min(xs,xe)-8,ya-4,Math.abs(xs-xe)+16,8,3,C.mech)+box(xs-12,ya-12,24,24,5,C.front)+'<circle cx="'+xs+'" cy="'+ya+'" r="4" fill="var(--ink)"/>';
  }
  /* Quelle: gelber Kasten, Anzeige oben links, Drehknopf unten links, Buchsen rechts, Betriebsleuchte */
  function netz(x,y,o){
    const w=112,h=72,a=-135+270*cl(o.dreh,0,1);
    return box(x,y,w,h,9,C.gelb)+box(x+7,y+7,w-14,h-14,5,C.front)
      +box(x+12,y+12,64,23,4,'var(--lcd)')+txt(x+71,y+28.5,o.wert,{a:'end',g:13.5,w:800,f:'var(--lcd-ink)'})
      +'<g transform="rotate('+a.toFixed(1)+' '+(x+26)+' '+(y+51)+')"><circle cx="'+(x+26)+'" cy="'+(y+51)+'" r="9.5" fill="'+C.dunkel+'" '+KT+'/><path d="M'+(x+26)+' '+(y+50)+' v-7" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>'
      +'<circle cx="'+(x+93)+'" cy="'+(y+20)+'" r="4" fill="'+(o.an?C.gruen:'#cfc6bb')+'" stroke="var(--ink)" stroke-width="1.5"/>'
      +'<circle cx="'+(x+78)+'" cy="'+(y+50)+'" r="5.5" fill="'+C.blau+'" '+KT+'/><circle cx="'+(x+95)+'" cy="'+(y+50)+'" r="5.5" fill="'+C.rot+'" '+KT+'/>';
  }
  /* Messgerät: lila Gehäuse, Ziffernanzeige mit Einheit, Titel sagt, was es misst */
  function messgeraet(x,y,o){
    const w=o.w||84,h=52;
    return box(x,y,w,h,9,C.lila)+txt(x+w/2,y+14.5,o.titel,{a:'middle',g:12,w:800,f:'#fff'})
      +box(x+8,y+20,w-16,24,4,'var(--lcd)')+txt(x+w-13,y+37.5,o.wert,{a:'end',g:14.5,w:800,f:'var(--lcd-ink)'});
  }
  const kabel=(f,d)=>'<path d="'+d+'" fill="none" stroke="var(--ink)" stroke-width="6.4" stroke-linecap="round"/><path d="'+d+'" fill="none" stroke="'+f+'" stroke-width="3.6" stroke-linecap="round"/>';
  /* Modellgröße: Pfeil ohne Kontur mit Formelzeichen */
  function pfeil(x1,y1,x2,y2,f,name){
    const L=Math.hypot(x2-x1,y2-y1);if(L<3) return '';const ux=(x2-x1)/L,uy=(y2-y1)/L,k=Math.min(11,L*0.6);
    return '<path d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+' L'+(x2-ux*k).toFixed(1)+' '+(y2-uy*k).toFixed(1)+'" stroke="'+f+'" stroke-width="4" stroke-linecap="round" opacity=".92"/>'
      +'<path d="M'+x2.toFixed(1)+' '+y2.toFixed(1)+' l'+(-ux*k-uy*k*.6).toFixed(1)+' '+(-uy*k+ux*k*.6).toFixed(1)+' l'+(uy*k*1.2).toFixed(1)+' '+(-ux*k*1.2).toFixed(1)+'z" fill="'+f+'" opacity=".92"/>'
      +(name?'<text x="'+(x2+uy*14+ux*2+ (uy?10:0)).toFixed(1)+'" y="'+(y2-ux*12-uy*4+4).toFixed(1)+'" style="font-size:14px;font-weight:800;font-style:italic;fill:'+f+'">'+name+'</text>':'');
  }
  /* Metallkugel mit Glanz */
  const kugel=(x,y,r)=>'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r+'" fill="'+C.metall+'" '+KT+'/><circle cx="'+(x-r*.32).toFixed(1)+'" cy="'+(y-r*.32).toFixed(1)+'" r="'+(r*.3).toFixed(1)+'" fill="#e3e6ea"/>';
  /* Isolierstativ: Fuß, Stange, weißes Isolierstück oben */
  const isostab=(x,yo,TY)=>schatten(x,60,TY)+'<path d="M'+(x-28)+' '+TY+' h56 l-14 -12 h-28z" fill="'+C.mech+'" '+KT+'/>'+box(x-3.5,yo+16,7,TY-12-yo-16,3,C.mech)+box(x-4.5,yo,9,22,3,C.front);
  /* Maßstab auf dem Tisch von x0 nach x1, Marken je cm (pxcm Pixel je cm), Aufschrift */
  function massstab(x0,x1,y,pxcm,txtr){let s=box(x0-4,y,x1-x0+8,12,2,C.front);const n=Math.floor((x1-x0)/pxcm);
    for(let k=0;k<=n;k++){const x=x0+k*pxcm,L=k%10===0?7:k%5===0?5:3;s+='<line x1="'+x.toFixed(1)+'" y1="'+y+'" x2="'+x.toFixed(1)+'" y2="'+(y+L)+'" stroke="#3f3c38" stroke-width="1"/>';}
    return s+(txtr?txt((x0+x1)/2,y+26,txtr,{a:'middle',g:13,w:800}):'');}
  /* Zeigerinstrument: lila Gehäuse, helle Skala, oranger Zeiger, Null in der Mitte (wert -1 … 1, darf leicht überschießen) */
  function zeiger(x,y,w,h,o){
    const W=50*Math.PI/180,fx=x+7,fy=y+22,fw=w-14,fh=h-44,px=x+w/2,py=fy+fh-8,r=Math.min((fw/2-12)/Math.sin(W)-11,fh-22),a=cl(o.wert,-1.08,1.08)*W;
    let s=box(x,y,w,h,10,C.lila)+txt(px,y+15.5,o.titel,{a:'middle',g:12,w:800,f:'#fff'})+box(fx,fy,fw,fh,6,C.front);
    for(let k=-10;k<=10;k++){const b=k/10*W,L=k%5?4:8;s+='<line x1="'+(px+r*Math.sin(b)).toFixed(1)+'" y1="'+(py-r*Math.cos(b)).toFixed(1)+'" x2="'+(px+(r-L)*Math.sin(b)).toFixed(1)+'" y2="'+(py-(r-L)*Math.cos(b)).toFixed(1)+'" stroke="#3f3c38" stroke-width="'+(k%5?1:1.6)+'"/>';}
    (o.ziffern||[]).forEach((z,i,A)=>{const b=(A.length>1?i/(A.length-1)*2-1:0)*W;s+=txt(px+(r+10)*Math.sin(b),py-(r+10)*Math.cos(b)+3.5,z,{a:'middle',g:10.5,w:700,f:'#3f3c38'});});
    s+=txt(fx+fw-5,fy+fh-5,o.einheit||'',{a:'end',g:10.5,w:800,f:'#3f3c38'});
    s+='<path d="M'+px+' '+py+' L'+(px+(r-1)*Math.sin(a)).toFixed(1)+' '+(py-(r-1)*Math.cos(a)).toFixed(1)+'" stroke="'+C.orange+'" stroke-width="2.6" stroke-linecap="round"/><circle cx="'+px+'" cy="'+py+'" r="4.5" fill="#3f3c38"/>';
    s+='<circle cx="'+(px-14)+'" cy="'+(y+h-12)+'" r="5.5" fill="'+C.blau+'" '+KT+'/><circle cx="'+(px+14)+'" cy="'+(y+h-12)+'" r="5.5" fill="'+C.rot+'" '+KT+'/>';
    return {svg:s,minus:[px-14,y+h-12],plus:[px+14,y+h-12]};
  }
  /* Spule von der Seite, Achse waagerecht. Zwei Teile, damit ein Magnet hindurchfahren kann. */
  function spule(cx,cy,w,h,n,teil){
    const x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2,d=w/n;let s='';
    if(teil==='hinten'){
      s+=box(x0-6,y0-6,w+12,h+12,8,'var(--bg3)');
      for(let i=0;i<n;i++){const xx=x0+d*(i+.5);s+='<path d="M'+xx.toFixed(1)+' '+y0+' q'+(-d*.45).toFixed(1)+' '+(h/2)+' 0 '+h+'" stroke="#a9733f" stroke-width="2.4" fill="none" opacity=".8"/>';}
      return s;}
    for(let i=0;i<n;i++){const xx=x0+d*(i+.5);s+='<path d="M'+xx.toFixed(1)+' '+y0+' q'+(d*.45).toFixed(1)+' '+(h/2)+' 0 '+h+'" stroke="#3f3c38" stroke-width="4.6" fill="none" stroke-linecap="round"/><path d="M'+xx.toFixed(1)+' '+y0+' q'+(d*.45).toFixed(1)+' '+(h/2)+' 0 '+h+'" stroke="'+C.kupfer+'" stroke-width="2.4" fill="none" stroke-linecap="round"/>';}
    s+=box(x0-9,y0-10,7,h+20,3,C.front)+box(x1+2,y0-10,7,h+20,3,C.front);
    return s;
  }
  /* Stabmagnet, Nordpol rot, Südpol grün. dreh = cos des Drehwinkels (1: Nordpol rechts, -1: Nordpol links) */
  function stabmagnet(cx,cy,L,h,dreh){
    const k=Math.abs(dreh)<0.04?0.04:dreh,half=L/2*Math.abs(k),re=k>0?C.rot:C.gruen,li=k>0?C.gruen:C.rot;
    let s=box(cx-half,cy-h/2,half,h,4,li)+box(cx,cy-h/2,half,h,4,re);
    if(Math.abs(k)>0.45){const g=Math.max(11,h*.5);s+=txt(cx-half/2,cy+g*.36,k>0?'S':'N',{a:'middle',g:g,w:900,f:'#fff'})+txt(cx+half/2,cy+g*.36,k>0?'N':'S',{a:'middle',g:g,w:900,f:'#fff'});}
    return s;
  }
  const griff=(x,y)=>'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="9" fill="#3f3c38"/><circle cx="'+(x-2.5).toFixed(1)+'" cy="'+(y-2.5).toFixed(1)+'" r="2.4" fill="#fff" opacity=".5"/>';
  /* Zeiger-Ereignis in Koordinaten des viewBox */
  function pos(svg,e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=svg.getScreenCTM();return m?(q=>[q.x,q.y])(p.matrixTransform(m.inverse())):[0,0];}
  /* Ziehen in der Szene: trifft(q) liefert, was unter dem Finger liegt, oder null. tippen(q) für Tipps ins Leere. */
  function zieh(svg,o){
    let g=null,hov=null;svg.style.touchAction=o.touch||'pan-y';if(o.touch!=='none')svg.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;const q=pos(svg,e.touches[0]);if(o.trifft(q))e.preventDefault();},{passive:false}); /* Sek I: Griff auf Touch auch senkrecht ziehbar */
    svg.addEventListener('pointerdown',e=>{const q=pos(svg,e),h=o.trifft(q);
      if(!h){if(o.tippen&&o.tippen(q)!==false){}else return;}
      g=h||'tipp';try{svg.setPointerCapture(e.pointerId);}catch(x){}svg.style.cursor=h?'grabbing':'default';e.preventDefault();if(h&&o.start)o.start(g,q);});
    svg.addEventListener('pointermove',e=>{const q=pos(svg,e);if(g){if(g!=='tipp'&&o.weiter)o.weiter(g,q);return;}const h=o.trifft(q);if(h!==hov){hov=h;svg.style.cursor=h?'grab':(o.tippen?'crosshair':'default');o.hover&&o.hover(h);}});
    const los=e=>{if(!g)return;const a=g;g=null;svg.style.cursor=hov?'grab':'default';if(a!=='tipp'&&o.ende)o.ende(a,e?pos(svg,e):null);};
    svg.addEventListener('pointerup',los);svg.addEventListener('pointercancel',()=>los());
    svg.addEventListener('pointerleave',()=>{if(!g&&hov){hov=null;o.hover&&o.hover(null);}});
    return {g:()=>g,h:()=>hov};
  }
  /* blauer Ring: z = 1 Zeigen, 2 Greifen */
  const ring=(x,y,r,z)=>z?'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r.toFixed(1)+'" fill="none" stroke="#4a97f2" stroke-width="'+(z===2?3:2)+'" opacity="'+(z===2?1:.6)+'"/>':'';
  /* Wertschild am Objekt: helle Pille, feste dunkle Schrift (lesbar in beiden Modi) */
  function pille(x,y,t,o){o=o||{};const g=o.g||13,w=t.replace(/<[^>]+>/g,'').length*g*0.56+18,sc=o.k||1,ax=o.a==='end'?x-w*sc:o.a==='middle'?x-w*sc/2:x;
    return '<g transform="translate('+ax.toFixed(1)+' '+y.toFixed(1)+') scale('+sc.toFixed(3)+')" style="pointer-events:none"><rect x="0" y="-13" width="'+w.toFixed(1)+'" height="26" rx="13" fill="'+(o.f||'#fff')+'" stroke="'+(o.s||'#3f3c38')+'" stroke-width="1.6"/><text x="'+(w/2).toFixed(1)+'" y="4.5" text-anchor="middle" style="font-size:'+g+'px;font-weight:800;fill:'+(o.tf||'#3f3c38')+';font-variant-numeric:tabular-nums">'+t+'</text></g>';}
  /* mehrere Wertschilder, die sich nicht überdecken (weichen senkrecht aus, bleiben im Bereich b = [x0,y0,x1,y1]) */
  function schilder(L,b){const box=[],bw=s=>s.t.replace(/<[^>]+>/g,'').length*(s.o.g||13)*0.56+18;let out='';
    L.forEach(s=>{const w=bw(s),a=s.o.a||'start';let x=a==='end'?s.x-w:a==='middle'?s.x-w/2:s.x;x=Math.max(b[0]+4,Math.min(b[2]-w-4,x));let y=Math.max(b[1]+16,Math.min(b[3]-16,s.y));
      const hit=yy=>box.some(r=>x<r[2]&&x+w>r[0]&&Math.abs(yy-r[1])<28);
      for(let k=1;k<9&&hit(y);k++){const yy=s.y+(k%2?1:-1)*Math.ceil(k/2)*30;if(yy>b[1]+16&&yy<b[3]-16&&!hit(yy)){y=yy;break;}}
      box.push([x,y,x+w]);out+=pille(x,y,s.t,Object.assign({},s.o,{a:'start'}));});return out;}
  /* Bildausschnitt je Breite: liefert die sichtbaren Grenzen [x0,y0,x1,y1] */
  function ausschnitt(svg,breit,schmal){let e=null,b=breit;return ()=>{const n=svg.clientWidth>0&&svg.clientWidth<470;if(n!==e){e=n;b=n?schmal:breit;svg.setAttribute('viewBox',b.join(' '));}return [b[0],b[1],b[0]+b[2],b[1]+b[3]];};}
  /* Pillen-Auswahl: genau eine gedrückt */
  function wahl(id,cb){const g=document.getElementById(id);[].forEach.call(g.querySelectorAll('button'),b=>b.addEventListener('click',()=>{[].forEach.call(g.querySelectorAll('button'),x=>x.setAttribute('aria-pressed',x===b?'true':'false'));cb(b);}));}
  /* Einblendung: an oder aus */
  function schalter(b,cb){b.addEventListener('click',()=>{const an=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',an?'true':'false');cb(an);});}
  /* Ruhe-Zähler: zeichnet nur, solange sich etwas bewegt */
  function ruhe(){let n=0;return {weck:()=>{n=0;},still:s=>{n=s?n+1:0;return n>=3;}};}
  const kreuz=(x,y,f)=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="none" stroke="'+f+'" stroke-width="1.5"/><path d="M'+(x-4)+' '+(y-4)+' l8 8 m0 -8 l-8 8" stroke="'+f+'" stroke-width="1.5"/>';
  /* Handy-Ansicht ohne eigenen Zeichencode.
     data-schmal="x y b h": unter 470 px nur dieser Ausschnitt.
     data-stapel="x y b h | x y b h | …": unter 470 px stehen die Felder untereinander, das erste bleibt an seinem Platz.
     Die Teile der Szene werden nach ihrer Lage zugeordnet und verschoben, die Zeichenfunktion bleibt unberührt. */
  const GRENZE=470;
  function stapelAuf(svg){
    const breit=svg.getAttribute('viewBox');const sm=svg.getAttribute('data-schmal');const st=svg.getAttribute('data-stapel');
    const zahl=s=>s.trim().split(/[\s,]+/).map(Number);
    const RG=st?st.split('|').map(zahl):[],gap=+(svg.getAttribute('data-luecke')||12);
    const W=RG.length?Math.max.apply(null,RG.map(r=>r[2])):0;let yc=RG.length?RG[0][1]+RG[0][3]+gap:0;
    /* Feld 0 bleibt, wo es ist (Bedienung in der Szene), alle weiteren stehen darunter, mittig */
    const OFF=RG.map((r,i)=>{if(!i)return [0,0];const o=[RG[0][0]-r[0]+(W-r[2])/2,yc-r[1]];yc+=r[3]+gap;return o;});
    const schmal=sm?sm:(RG.length?[RG[0][0],RG[0][1],W,yc-gap-RG[0][1]].join(' '):breit);
    const breiteSumme=RG.reduce((s,r)=>s+r[2],0);
    let ob=null,war=null;
    const feld=(cx,cy)=>{for(let i=0;i<RG.length;i++){const r=RG[i];if(cx>=r[0]-2&&cx<=r[0]+r[2]+8&&cy>=r[1]-4&&cy<=r[1]+r[3]+8)return i;}
      /* nur nach der Spalte, wenn kein Feld passt */
      for(let i=RG.length-1;i>=0;i--){const r=RG[i];if(cx>=r[0]-2&&cx<=r[0]+r[2]+8)return i;}return 0;};
    const ordne=()=>{if(!RG.length)return;const G=[];
      for(let i=1;i<RG.length;i++){let g=svg.querySelector(':scope>g.st-'+i);if(!g){g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','st-'+i);g.setAttribute('transform','translate('+OFF[i][0]+' '+OFF[i][1]+')');}G[i]=g;}
      [].slice.call(svg.children).forEach(el=>{if(G.indexOf(el)>=0||el.dataset.st||/^(defs|style|title|desc)$/i.test(el.tagName))return;
        let b;try{b=el.getBBox();}catch(e){return;}if(!b||(b.width===0&&b.height===0))return;
        const t=el.transform&&el.transform.baseVal&&el.transform.baseVal.consolidate();let cx=b.x+b.width/2,cy=b.y+b.height/2;if(t){const m=t.matrix;const x=m.a*cx+m.c*cy+m.e;cy=m.b*cx+m.d*cy+m.f;cx=x;}
        if(RG.length>1&&b.width>W+20){el.dataset.st='x';el.setAttribute('display','none');
          /* breite Hintergrundfläche: je Feld ein passend zugeschnittenes Stück */
          if(el.tagName.toLowerCase()==='rect')RG.forEach((r,i)=>{const x0=Math.max(b.x,r[0]),y0=Math.max(b.y,r[1]),x1=Math.min(b.x+b.width,r[0]+r[2]),y1=Math.min(b.y+b.height,r[1]+r[3]);
            if(x1-x0<20||y1-y0<20)return;const c=el.cloneNode(false);c.removeAttribute('display');c.setAttribute('x',x0);c.setAttribute('y',y0);c.setAttribute('width',x1-x0);c.setAttribute('height',y1-y0);c.dataset.st='k';
            if(i)G[i].insertBefore(c,G[i].firstChild);else svg.insertBefore(c,el);});
          return;}
        /* Linien, die zwei Felder verbinden (Kabel), passen nach dem Stapeln nicht mehr: ausblenden */
        if(RG.length>1&&/^(path|line|polyline)$/i.test(el.tagName)&&b.width*b.height>400){let n=0;RG.forEach(r=>{const ox=Math.min(b.x+b.width,r[0]+r[2])-Math.max(b.x,r[0]),oy=Math.min(b.y+b.height,r[1]+r[3])-Math.max(b.y,r[1]);if(ox>0&&oy>0&&ox*oy>0.15*b.width*b.height)n++;});
          if(n>=2){el.dataset.st='x';el.setAttribute('display','none');return;}}
        const i=feld(cx,cy);el.dataset.st=String(i);if(i)G[i].appendChild(el);});
      for(let i=1;i<RG.length;i++)if(G[i].parentNode!==svg)svg.appendChild(G[i]);};
    const auf=()=>{[].slice.call(svg.querySelectorAll('[data-st="x"]')).forEach(e=>e.removeAttribute('display'));[].slice.call(svg.querySelectorAll(':scope>g[class^="st-"]')).forEach(g=>{while(g.firstChild)svg.insertBefore(g.firstChild,g);g.remove();});[].slice.call(svg.querySelectorAll('[data-st]')).forEach(e=>delete e.dataset.st);};
    const pruef=()=>{const n=svg.clientWidth>0&&svg.clientWidth<GRENZE;
      if(n!==war){war=n;svg.setAttribute('viewBox',n?schmal:breit);svg.classList.toggle('sim-schmal',n);if(!n)auf();}
      if(n){ordne();if(ob)ob.takeRecords();}};
    ob=new MutationObserver(()=>pruef());ob.observe(svg,{childList:true,subtree:true});
    if(window.ResizeObserver)new ResizeObserver(()=>pruef()).observe(svg);else window.addEventListener('resize',pruef);pruef();}
  const stapelAlle=()=>[].forEach.call(document.querySelectorAll('.lab[data-simstil] svg[data-stapel],.lab[data-simstil] svg[data-schmal]'),s=>{if(!s._st){s._st=1;stapelAuf(s);}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(stapelAlle,0));else setTimeout(stapelAlle,0);
  return {C,RM,cl,S,feder,ruht,on,regler,reglerIn,flug,box,txt,tisch,schatten,stativ,netz,messgeraet,zeiger,spule,stabmagnet,griff,kabel,pfeil,kreuz,KT,kugel,isostab,massstab,pos,zieh,ring,pille,schilder,ausschnitt,wahl,schalter,ruhe};
})();
