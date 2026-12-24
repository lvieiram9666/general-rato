const defaults={
 info:true,paper:true,minimum:20,maximum:300,rating:4.5,reviews:10,pages:2,
 tech:'mouse, teclado, mousepad, pen drive, headset, webcam, cabo USB, suporte para notebook, hub USB, adaptador USB',
 office:'caderno, caneta, lápis, borracha escolar, papel A4, marca-texto, estojo escolar, lapiseira, fichário, agenda',
 exclude:'',query:'',channel:'Exército das Ofertas | General Rato',strict:false,opening:'ATENÇÃO, TROPA!',operation:'OPERAÇÃO PREÇO BAIXO',closing:'Dispensados, soldados!'
}
const DAY=86400000
function jobs(s){
 const a=s.info?terms(s.tech):[],b=s.paper?terms(s.office):[]
 const mix=[]
 for(let i=0;i<Math.max(a.length,b.length);i++)mix.push(a[i],b[i])
 return [...new Set(mix.filter(Boolean))].map(term=>({term,page:1,url:'https://lista.mercadolivre.com.br/'+term.replaceAll(' ','-')}))
}
function validate(s){
 for(const k of ['opening','operation','closing']){
 if(!s[k]?.trim()||s[k].length>72||/https?:|www[.]|wa[.]me|meli[.]la|[\r\n]/i.test(s[k]))throw Error('Use frases de até 72 caracteres sem links.')
 }
 if(!jobs(s).length||jobs(s).length>40)throw Error('Escolha de 1 a 40 buscas nos nichos ativos.')
 for(const [key,min,max] of [['minimum',1,99],['maximum',0.01,999999],['rating',1,5],['reviews',1,1000000],['pages',1,5]]){
 if(!(Number(s[key])>=min&&Number(s[key])<=max))throw Error('Confira os limites dos filtros.')
 }
}
function dayOf(ms){return Math.floor((ms-10800000)/DAY)}
function record(history,rows,time){
 const day=dayOf(time)
 for(const p of rows){
 const points=(history[p.id]||[]).filter(([d])=>d>=day-30)
 const last=points.at(-1)
 if(last?.[0]===day)last[1]=Math.min(p.now,last[1])
 else points.push([day,p.now])
 history[p.id]=points
 }
 if(Object.keys(history).length>4000){
 const keys=Object.keys(history).sort((a,b)=>history[b].at(-1)[0]-history[a].at(-1)[0])
 for(const key of keys.slice(4000))delete history[key]
 }
}
function baseline(points,time){
 const day=dayOf(time)
 const prices=(points||[]).filter(([d])=>d>=day-30&&d<day).map(x=>x[1]).sort((a,b)=>a-b)
 const mid=prices.length>>1
 return {days:prices.length,median:prices.length?Math.round((prices[mid]+prices[(prices.length-1)>>1])/2):0}
}
function assess(p,s,history,time){
 const {days,median}=baseline(history[p.id],time)
 const ref=days>=3?Math.min(p.old,median):p.old
 const off=ref>p.now?Math.floor(100*(ref-p.now)/ref):0
 return {...p,ref,off,days,median}
}
function eligible(p,s){
 return !/https?:|www\.|wa\.me|meli\.la/i.test(p.title)&&matches(p,s)&&(!s.strict||p.days>=3)&&p.rating>=s.rating&&p.reviews>=s.reviews&&p.rating<=5
}
function ranked(rows,s,history,sent,now){
 const out=new Map()
 for(const row of rows){
 const p=assess(row,s,history,now)
 if(!eligible(p,s)||now-(sent[p.id]||0)<DAY)continue
 const key=normalizeTitle(p.title)
 if(!out.has(key)||p.now<out.get(key).now)out.set(key,p)
 }
 return [...out.values()].sort((a,b)=>b.off-a.off||b.rating-a.rating||b.reviews-a.reviews)
}
function detailOK(p,d,s){
 return d&&d.id===p.id&&p.now===d.now&&d.old===p.old&&d.reputation&&d.seller&&(!p.seller||p.seller===d.seller)&&eligible({...p,...d},s)
}


// Executado no mundo isolado do Chrome, somente no painel de produção.
if(typeof document!=='undefined' && location.origin==='https://general-rato.netlify.app' &&
 window.top===window && ['/', '/index.html','/index'].includes(location.pathname) && globalThis.chrome?.runtime?.id){
 const emit=data=>window.postMessage({source:'gr-local-27',...data},location.origin)
 const fields=['diagnostics','pending','active','auto','stats','status','time','verified','next','items','attempts','log','preview','sent',...Object.keys(defaults)]
 let reading=0
 async function refreshRobot(){
 const seq=++reading
 try{
 const state=await chrome.storage.local.get(fields)
 if(seq!==reading)return
 if(state.pending)state.pending={reason:state.pending.reason,signal:state.pending.signal}
 if(state.auto===undefined)state.auto=true
 emit({event:'state',state,version:chrome.runtime.getManifest().version})
 }catch{emit({event:'lost'})}
 }
 const controlIds=['start','stop','auto','disable','verifyChannel','focus','resume','test']
 let editing=false
 async function dispatch(msg){
 try{
 const error=await chrome.runtime.sendMessage(msg)
 if(error)throw Error(error)
 if(msg.type==='save')editing=false
 emit({event:'reply',type:msg.type,error:''})
 }catch(e){emit({event:'reply',type:msg.type,error:e.message})}
 await refreshRobot()
 }
 window.addEventListener('click',e=>{
 if(!e.isTrusted||!document.hasFocus())return
 const button=e.target.closest('button')
 if(!button||button.disabled)return
 const type=button.id
 if(type==='cancel'){editing=false;return}
 if(!controlIds.includes(type))return
 const channel=document.getElementById('dest')?.textContent
 if(type==='auto'&&!confirm('Ativar as publicações automáticas no canal “'+channel+'”?'))return
 dispatch({type,channel})
 },true)
 window.addEventListener('input',e=>{
 if(e.isTrusted&&e.target.closest('#config')&&!editing){
 editing=true
 dispatch({type:'stop'})
 }
 },true)
 window.addEventListener('submit',e=>{
 if(e.target.id!=='config')return
 e.preventDefault()
 if(!e.isTrusted||!navigator.userActivation.isActive)return
 const config={}
 for(const k of Object.keys(defaults)){
 const i=e.target.elements.namedItem(k)
 if(!i)return
 config[k]=i.type==='checkbox'?i.checked:i.type==='number'?i.valueAsNumber:i.value.trim()
 }
 dispatch({type:'save',config})
 },true)
 chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&fields.some(k=>k in changes))refreshRobot()
 })
 window.addEventListener('pageshow',refreshRobot)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRobot()})
 setInterval(()=>{if(!document.hidden)refreshRobot()},12000)
 refreshRobot()
}
