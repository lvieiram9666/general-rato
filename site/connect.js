const webEl=id=>document.getElementById(id)
let state={},owner=null,origin='',counter=0,last=0,ready=false
const pending=new Map()
const db={get:async key=>typeof key==='string'?{[key]:state[key]}:state}
function request(command){
 if(!ready)return Promise.reject(Error('Abra o painel online pelo ícone da extensão General Rato 2.6.'))
 const id=++counter
 return new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{pending.delete(id);reject(Error('Sem resposta. Confira a atividade antes de repetir.'))},90000)
 pending.set(id,value=>{clearTimeout(timer);resolve(value)})
 owner.postMessage({gr:'request',id,command},origin)
 })
}
function offline(){
 ready=false
 owner=null
 for(const fn of pending.values())fn('Conexão encerrada.')
 pending.clear()
 webEl('dashboard').hidden=true
 webEl('offline').hidden=false
 document.querySelector('nav').hidden=true
 webEl('badge').textContent='Web · Desconectado'
}
offline()
window.addEventListener('message',e=>{
 if(!/^chrome-extension:\/\/[a-p]{32}$/.test(e.origin)||!e.source||!e.data||owner&&e.source!==owner)return
 const {gr,id,error}=e.data
 if(gr==='hello'){
 owner=e.source;origin=e.origin;last=Date.now()
 owner.postMessage({gr:'ready'},origin)
 return
 }
 if(!owner||e.origin!==origin)return
 if(gr==='bye'){offline();return}
 if(gr==='reply'){pending.get(id)?.(error);pending.delete(id);return}
 if(gr!=='state')return
 const init=!ready||(!dirty&&Object.keys(defaults).some(k=>state[k]!==e.data.state[k]))
 state=e.data.state
 ready=true;last=Date.now()
 webEl('badge').textContent='Web · Conectado'
 webEl('dashboard').hidden=false
 webEl('offline').hidden=true
 document.querySelector('nav').hidden=false
 render(init)
})
setInterval(()=>{if(owner&&(owner.closed||Date.now()-last>125000))offline()},3000)
