/* Lernteam v2: independent named actions, asynchronous calm idle, separate accessories. */
(()=>{'use strict';
const cfg=window.CHARACTER_DATA, root=document.getElementById('character-scene');
const $=id=>root.querySelector('[id="'+id+'"]');
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},ramp=(t,a,b)=>smooth((t-a)/(b-a)),pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d)),mix=(a,b,k)=>a+(b-a)*k;
const rand=(a,b)=>a+Math.random()*(b-a);
const G=cfg.gestures,body=$('body'),face=$('face'),feet=$('feet'),fur=$('fur'),mouth=$('mouth');
const tufts=[...fur.children].map((node,i)=>({node,base:node.getAttribute('transform')||'',phase:i*.83}));
const accessoryNodes=new Map(cfg.accessories.map(id=>[id,$('accessory-'+id)]));
const heavy=cfg.id==='klotz'?.5:1;
let clock=0,speed=1,paused=false,last=performance.now(),active=null,settle=null,outfit=[],phase=Math.random()*6.28,destroyed=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let idle={blinkAt:rand(1.2,5.6),nodAt:rand(3,8),lookAt:rand(1.5,5),from:[0,0],to:[0,0],lookStart:0};
function rest(){return {smile:.22,blink:0,wink:0,gx:0,gy:0,nod:0,tilt:0,y:0,sx:1,sy:1,faceY:0,lift:0,follow:0,shake:0,sleep:0,feetY:0};}
function idlePose(t){const p=rest();if(reduced.matches)return p;
 p.sy+=Math.sin(t*1.25+phase)*.004*heavy;p.sx-=Math.sin(t*1.25+phase)*.002*heavy;
 if(t>idle.blinkAt+.30)idle.blinkAt=t+(Math.random()<.12?.15:rand(3.5,8));
 p.blink=pulse(t,idle.blinkAt,idle.blinkAt+.075,idle.blinkAt+.105,idle.blinkAt+.30);
 if(t>idle.nodAt+1.8)idle.nodAt=t+rand(12,23);
 p.nod=pulse(t,idle.nodAt,idle.nodAt+.52,idle.nodAt+.65,idle.nodAt+1.8)*.35;
 p.faceY=p.nod*3;p.y=p.nod*1.5;p.sy-=p.nod*.008;
 if(t>idle.lookAt){const f=smooth((t-idle.lookStart)/.2);idle.from=[mix(idle.from[0],idle.to[0],f),mix(idle.from[1],idle.to[1],f)];idle.to=Math.random()<.35?[0,0]:[rand(-7,7),rand(-3,2)];idle.lookStart=t;idle.lookAt=t+rand(3.5,8.5);}
 const f=smooth((t-idle.lookStart)/.2);p.gx=mix(idle.from[0],idle.to[0],f);p.gy=mix(idle.from[1],idle.to[1],f);return p;
}
function jump(p,t){for(const [start,height,flight]of [[.12,15,.30],[.72,20,.34]]){
 const launch=start+.16,land=launch+flight,u=(t-launch)/flight;
 let squash=pulse(t,start,start+.11,launch-.025,launch+.035)*.055+pulse(t,land-.025,land+.045,land+.09,land+.30)*.065;
 const stretch=pulse(t,launch-.015,launch+.045,launch+.09,launch+.17)*.035;
 if(u>0&&u<1)p.lift+=4*height*heavy*u*(1-u);
 p.sx+=squash*.55-stretch*.35;p.sy-=squash-stretch;
 const d=t-land;if(d>=0&&d<.6)p.follow+=Math.sin(d*29)*Math.exp(-d*9)*5;
}p.smile=.8;}
function actionPose(id,t){const p=rest();
 if(id==='smile')p.smile=.22+.65*pulse(t,0,.34,1.0,1.8);
 if(id==='nod'){p.smile=.45;p.nod=pulse(t,.12,.52,.64,1.45);p.y=p.nod*2;p.faceY=p.nod*8;p.sy-=p.nod*.018;}
 if(id==='blink')p.blink=pulse(t,.06,.135,.165,.37);
 if(id==='look'){p.gx=-8*pulse(t,.15,.33,.88,1.08)+8*pulse(t,1.12,1.30,1.95,2.25);p.gy=-2*pulse(t,1.12,1.30,1.95,2.25);}
 if(id==='wink'){p.wink=pulse(t,.15,.235,.49,.72);p.smile=.5;p.tilt=-1.5*pulse(t,.06,.30,.53,.9);}
 if(id==='shake'){const env=pulse(t,.22,.285,.92,1.18);p.shake=env*Math.sin((t-.22)*Math.PI*20);p.tilt=p.shake*7*heavy;p.blink=pulse(t,.08,.18,1.20,1.48);p.follow=env*Math.sin((t-.22)*Math.PI*20-.7)*9;}
 if(id==='joyHop')jump(p,t);
 if(id==='sway'){const env=pulse(t,0,.5,3.25,4.1),wave=Math.sin(t*4.4)*env;p.tilt=wave*2*heavy;p.y=wave*.5;p.follow=wave*2;}
 if(id==='bounce'){for(const hit of [.15,.75,1.35]){const d=t-hit;if(d>=0){p.y+=Math.sin(d*12.5)*Math.exp(-d*3.6)*12*heavy;p.faceY+=Math.sin(d*12.5-.65)*Math.exp(-d*3.6)*ramp(d,0,.065)*5;p.follow+=Math.sin(d*12.5-1)*Math.exp(-d*3.6)*ramp(d,0,.09)*7;}}p.sx+=p.y*.0011;p.sy-=p.y*.0018;}
 if(id==='sleep'||id==='asleep'){
 const u=id==='asleep'?12+t:t;
 const nod=pulse(u,.15,1.65,1.8,2.12),startle=pulse(u,1.92,2.04,2.13,2.55),sink=ramp(u,2.65,9.4),reopen=pulse(u,5.72,5.84,6.02,6.55);
 p.sleep=sink;p.blink=clamp(nod*.88+(1-startle)*ramp(u,3.05,8.95)*(1-reopen*.88));p.smile=.14;
 p.y=nod*7-startle*8+sink*51;p.faceY=nod*8-startle*6+sink*8;p.tilt=nod*3-startle*2.8+sink*3;p.sx+=sink*.055;p.sy-=sink*.17;p.feetY=-sink*28;
 if(id==='asleep'){const breath=Math.sin(t*Math.PI*2/4.6);p.sy+=breath*.003;p.y+=breath*.8;}
 }
 if(id==='wake'){const q=actionPose('asleep',0),k=1-ramp(t,.1,1.55);for(const key in p)p[key]=mix(p[key],q[key],k);p.blink=1-ramp(t,.45,1.25);}
 if(id==='welcome'){p.smile=.22+.6*pulse(t,0,.5,3.3,4.5);p.nod=pulse(t,.55,.95,1.08,1.7);p.faceY=p.nod*6;p.sy-=p.nod*.012;if(t>=2.0){const happy=p.smile;jump(p,t-2);p.smile=happy;}}
 return p;
}
function draw(p,t){
 $('hopper').setAttribute('transform',`translate(0 ${-p.lift}) translate(360 449) scale(${p.sx} ${p.sy}) translate(-360 -449)`);
 body.setAttribute('transform',`translate(${p.shake*4*heavy} ${p.y}) translate(350 392) rotate(${p.tilt}) translate(-350 -392)`);
 face.setAttribute('transform',`translate(${cfg.face[0]} ${cfg.face[1]+p.faceY})`);
 feet.setAttribute('transform',`translate(0 ${p.feetY})`);
 $('footL').setAttribute('d',`M${325+p.tilt*.3} ${392+p.y} Q${324+p.tilt*.7} 424 325 449 L307 449`);
 $('footR').setAttribute('d',`M${395+p.tilt*.3} ${392+p.y} Q${396+p.tilt*.7} 424 395 449 L413 449`);
 const awake=1-p.sleep;
 for(const part of tufts){const drift=reduced.matches?0:Math.sin(t*1.3+part.phase)*.65*awake;const rot=(drift+p.follow*Math.sin(part.phase)+p.shake*8*Math.cos(part.phase))*heavy;part.node.setAttribute('transform',part.base+` translate(0 ${p.follow*Math.sin(part.phase)*.25}) rotate(${rot})`);}
 for(const [i,side]of ['L','R'].entries()){
  const cx=i?390:318,restTop=cfg.eyeRest[i],happyTop=cfg.eyeHappy[i],loTarget=cfg.eyeLower[i];
  const up=restTop.map((v,k)=>mix(v,happyTop[k],p.smile)),down=loTarget.map(v=>mix(313,v,p.smile));
  const b=Math.max(p.blink,i?p.wink:0),seam=up.map((v,k)=>mix(v,down[k],.83));
  const u=up.map((v,k)=>mix(v,seam[k]+.45,b)),l=down.map((v,k)=>mix(v,seam[k]-.45,b));
  const x=[cx-38,cx-14,cx+14,cx+38];
  $('brow'+side).setAttribute('d',`M${x[0]} 229 L${x[3]} 229 L${x[3]} ${u[3]} C${x[2]} ${u[2]} ${x[1]} ${u[1]} ${x[0]} ${u[0]} Z`);
  $('lowerLid'+side).setAttribute('d',`M${x[0]} ${l[0]} C${x[1]} ${l[1]} ${x[2]} ${l[2]} ${x[3]} ${l[3]} L${x[3]} 321 L${x[0]} 321 Z`);
  const opening=$('openingPath'+side);if(opening)opening.setAttribute('d',b>.995?'M0 0':`M${x[0]} ${u[0]} C${x[1]} ${u[1]} ${x[2]} ${u[2]} ${x[3]} ${u[3]} L${x[3]} ${l[3]} C${x[2]} ${l[2]} ${x[1]} ${l[1]} ${x[0]} ${l[0]} Z`);
  $('pupil'+side).setAttribute('cx',cx+p.gx);$('pupil'+side).setAttribute('cy',278+p.gy-p.smile*2);
  $('eyeShine'+side).setAttribute('cx',cx+p.gx-5);$('eyeShine'+side).setAttribute('cy',271+p.gy-p.smile*2);
 }
 const width=cfg.id==='klotz'?83:14.5,left=325-p.smile,right=325-p.smile*2.6-p.wink*2,curve=(cfg.id==='klotz'?328:331)+p.smile*3;
 mouth.setAttribute('d',`M${354-width} ${left} C${354-width*.40} ${curve} ${354+width*.40} ${curve} ${354+width} ${right}`);
 const shadow=$('shadow');if(shadow){shadow.setAttribute('rx',100-p.lift*.6);shadow.setAttribute('opacity',.20-p.lift*.003);}
}
let currentPose=rest();
function notify(type,id,status){const detail={type,id,status,character:cfg.id};window.dispatchEvent(new CustomEvent('character-gesture',{detail}));if(typeof parent.postMessage==='function')parent.postMessage({...detail,type:'lernteam-event',event:type},'*');}
function cancel(){if(active?.resolve){active.resolve({id:active.id,status:'interrupted'});notify('end',active.id,'interrupted');}active=null;}
function finish(){const old=active;if(!old)return;old.resolve?.({id:old.id,status:'completed'});notify('end',old.id,'completed');
 if(old.loop){active={...old,start:clock,resolve:null};return;}
 if(old.after==='asleep'){active={id:'asleep',start:clock,loop:true,after:'asleep',resolve:null};}
 else if(old.after==='hold'){active=null;paused=true;}
 else{active=null;settle={from:{...currentPose},start:clock};}
}
function frame(now){if(destroyed)return;const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;
 if(!paused&&!document.hidden){clock+=dt*speed;
  if(active){const age=clock-active.start;currentPose=actionPose(active.id,Math.min(age,G[active.id].duration));draw(currentPose,clock);if(age>=G[active.id].duration)finish();}
  else{let p=idlePose(clock);if(settle){const k=ramp(clock,settle.start,settle.start+.35);for(const key in p)p[key]=mix(settle.from[key],p[key],k);if(k===1)settle=null;}currentPose=p;draw(p,clock);}
 }
 requestAnimationFrame(frame);
}
function playGesture(id,options={}){
 if(id==='idle'){cancel();settle={from:{...currentPose},start:clock};paused=false;return Promise.resolve({id,status:'started'});}
 if(!Object.hasOwn(G,id))return Promise.reject(new RangeError('Unknown gesture '+id));
 const after=options.after??G[id].after;if(!['idle','asleep','hold'].includes(after))return Promise.reject(new RangeError('after must be idle, asleep, or hold'));
 cancel();settle=null;paused=false;last=performance.now();notify('start',id,'started');
 if(reduced.matches&&!options.forceMotion){currentPose=actionPose(id,G[id].duration);draw(currentPose,clock);if(after==='asleep'){active={id:'asleep',start:clock,loop:true,after:'asleep',resolve:null};paused=true;}else if(after==='hold')paused=true;notify('end',id,'completed');return Promise.resolve({id,status:'completed',reducedMotion:true});}
 return new Promise(resolve=>{active={id,start:clock,after,loop:!!options.loop,resolve};});
}
function setAccessories(ids){if(!Array.isArray(ids)||ids.some(id=>!accessoryNodes.has(id)))throw new RangeError('Unknown accessory');outfit=[...new Set(ids)];for(const[id,node]of accessoryNodes)node.style.display=outfit.includes(id)?'':'none';return [...outfit];}
window.character=Object.freeze({version:'2.0.0',id:cfg.id,gestures:G,playGesture,
 idle:()=>playGesture('idle'),pause(){paused=true;},resume(){paused=false;last=performance.now();},
 setSpeed(value){if(!Number.isFinite(value)||value<.1||value>3)throw new RangeError('speed 0.1–3');speed=value;},
 setAccessories,equip(id){return setAccessories([...outfit,id]);},unequip(id){return setAccessories(outfit.filter(x=>x!==id));},
 sampleGesture(id,seconds){if(!Object.hasOwn(G,id)||!Number.isFinite(seconds))throw new RangeError('Invalid sample');return actionPose(id,Math.max(0,Math.min(seconds,G[id].duration)));},
 get state(){return {character:cfg.id,gesture:active?.id||'idle',phaseTime:active?clock-active.start:clock,paused,speed,accessories:[...outfit]};},
 destroy(){cancel();destroyed=true;}
});
// Restricted local preview bridge. No arbitrary method execution.
window.addEventListener('message',event=>{
 if(event.source!==parent||event.data?.type!=='lernteam-v2')return;
 const d=event.data;
 if(d.accessories)setAccessories(d.accessories);
 if(d.gesture)playGesture(d.gesture,d.options||{}).catch(()=>{});
 if(d.pause)window.character.pause();
 if(d.idle)window.character.idle();
});
setAccessories([]);draw(rest(),0);requestAnimationFrame(frame);
})();
