const webEl=id=>document.getElementById(id)
let state={},ready=false,last=Date.now()
const db={get:async()=>state}
function offline(){
 ready=false
 webEl('dashboard').hidden=true
 webEl('offline').hidden=false
 document.querySelector('nav').hidden=true
 webEl('badge').textContent='Desconectado'
 webEl('connectionStatus').textContent='O Chrome não detectou o robô 2.7. Faça a conexão uma vez ou verifique se ele está ativado neste perfil.'
 webEl('setup').hidden=false
}
document.querySelector('nav').hidden=true
webEl('retry').onclick=()=>location.reload()
window.addEventListener('message',e=>{
 if(e.source!==window||e.origin!==location.origin||e.data?.source!=='gr-local-27')return
 const msg=e.data
 if(msg.event==='lost'){offline();return}
 if(msg.event==='reply'){
 if(msg.error){webEl('notice').textContent=msg.error;return}
 if(msg.type==='save'){dirty=false;view(0)}
 if(!dirty)webEl('notice').textContent=''
 return
 }
 if(msg.event!=='state'||!msg.state)return
 const init=!ready||(!dirty&&Object.keys(defaults).some(k=>state[k]!==msg.state[k]))
 state=msg.state;last=Date.now();ready=true
 webEl('badge').textContent='Conectado · '+msg.version
 webEl('dashboard').hidden=false
 webEl('offline').hidden=true
 document.querySelector('nav').hidden=false
 render(init)
})
setTimeout(()=>{if(!ready)offline()},1600)
setInterval(()=>{if(ready&&!document.hidden&&Date.now()-last>35000)offline()},5000)
