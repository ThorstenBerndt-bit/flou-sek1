const ids=new Set(['mix','wolke','klotz','blub']);
export class LearningCharacter extends HTMLElement {
 static observedAttributes=['character'];
 constructor(){super();this.attachShadow({mode:'open'});this.shadowRoot.innerHTML='<style>:host{display:block;width:260px;max-width:100%;aspect-ratio:7/8}iframe{width:100%;height:100%;border:0;background:transparent;display:block}</style>';}
 connectedCallback(){this.mount();}
 disconnectedCallback(){this.dispose();}
 attributeChangedCallback(){if(this.isConnected)this.mount();}
 dispose(){try{this.frame?.contentWindow.character?.destroy();}catch{}this.frame?.remove();this.frame=null;}
 mount(){this.dispose();let id=this.getAttribute('character')||'mix';if(id==='fussel')id='mix';if(!ids.has(id))throw new RangeError('Unknown character '+id);
 const frame=document.createElement('iframe');this.frame=frame;frame.title=id[0].toUpperCase()+id.slice(1);
 this.ready=new Promise((resolve,reject)=>{frame.onload=()=>{if(this.frame!==frame)return;try{const api=frame.contentWindow.character;if(!api)throw Error('Character API unavailable: serve the package from the same origin.');frame.contentWindow.addEventListener('character-gesture',e=>this.dispatchEvent(new CustomEvent('gesture',{detail:e.detail})));resolve(api);this.dispatchEvent(new CustomEvent('character-ready',{detail:{id}}));}catch(e){reject(e)}};frame.onerror=()=>reject(Error('Character could not load'));});
 frame.src=new URL('../characters/'+id+'.html',import.meta.url).href;this.shadowRoot.append(frame);
 }
 async playGesture(id,options){return(await this.ready).playGesture(id,options);}
 async idle(){return(await this.ready).idle();}
 async setAccessories(ids){return(await this.ready).setAccessories(ids);}
 async equip(id){return(await this.ready).equip(id);}
 async unequip(id){return(await this.ready).unequip(id);}
 async pause(){return(await this.ready).pause();}
 async resume(){return(await this.ready).resume();}
 async setSpeed(v){return(await this.ready).setSpeed(v);}
}
if(!customElements.get('learning-character'))customElements.define('learning-character',LearningCharacter);
