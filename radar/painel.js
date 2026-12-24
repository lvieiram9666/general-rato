const el=id=>document.getElementById(id), db=chrome.storage.local
const br=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const timestamp=t=>new Date(t).toLocaleString('pt-BR')
const keys=['diagnostics','pending','active','auto','stats','status','time','verified','next','items','attempts','log','preview','sent',...Object.keys(defaults)]
let dirty=false
function view(index){
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===String(index)))
 for(const panel of document.querySelectorAll('[data-view]'))panel.hidden=panel.dataset.view!==String(index)
 window.scrollTo(0,0)
}
for(const b of document.querySelectorAll('[data-tab],[data-goto]'))b.onclick=()=>view(b.dataset.tab??b.dataset.goto)
view(0)
function sample(){
 el('sample').textContent=['🚨 *'+el('opening').value+'*','🪖 '+el('operation').value,'[Produto e preços]','🎯 Missão liberada!','🔗 [Link de afiliado]','_'+el('closing').value+'_ 🫡','Publicidade • Posso receber comissão pela compra.'].join('\n\n')
}
el('cancel').onclick=async()=>{
 dirty=false
 el('notice').textContent=''
 await render(true)
 view(0)
}
el('reload').onclick=async()=>{
 try{
 const file=await fetch(chrome.runtime.getURL('manifest.json'),{cache:'no-store'})
 if(!file.ok)throw Error()
 const local=(await file.json()).version
 el('updateInfo').textContent=local===chrome.runtime.getManifest().version?'Versão '+local+' carregada. A consulta ao GitHub é feita pelo atualizador do Windows.':'Versão '+local+' na pasta. O robô tentará recarregar entre as operações. Reabra o app pelo ícone da extensão.'
 }catch{el('updateInfo').textContent='Não consegui consultar a pasta. Reabra o app pelo ícone da extensão.'}
}

async function render(init=false){
 const s={...defaults,...await db.get(keys)}
 if(init)for(const key of Object.keys(defaults)){
 const input=el(key)
 if(input.type==='checkbox')input.checked=s[key]
 else input.value=s[key]
 }
 if(init)sample()
 document.body.classList.toggle('live',!!s.active)
 el('stop').disabled=!s.active&&!s.pending
 const bound=/^\/channel\/[A-Za-z0-9_-]+\/?$/.test(s.verified||'')?'https://web.whatsapp.com'+s.verified:''
 el('targetLine').textContent='Canal de destino · '+(s.channel||'Não configurado')
 el('channelDetails').textContent=bound?'Endereço salvo. O nome e o endereço serão conferidos em cada envio.':'Endereço pendente. Abra o canal no WhatsApp Web e clique em Conferir canal sem enviar.'
 el('bound').textContent=bound||'Endereço ainda não confirmado'
 el('channelLink').hidden=!bound
 el('channelLink').href=bound||'https://web.whatsapp.com/'
 el('channelLink').textContent=bound
 el('verifyChannel').disabled=dirty||!s.channel
 el('mode').textContent=s.auto?'Envio automático ligado':'Envio desligado'
 el('sendState').textContent=el('mode').textContent
 el('brief').textContent=s.log||'Confira o destino antes de iniciar.'
 el('dest').textContent=s.channel||'Cadastre o canal em Buscas e filtros.'
 el('state').textContent=(s.active?'Monitorando':s.pending?'Aguardando acesso':'Pausado')+' · '+(s.info&&s.paper?'Informática e papelaria':s.info?'Informática':'Papelaria')
 el('status').textContent=s.status||'Configure os filtros e inicie as buscas.'
 el('timing').textContent=jobs(s).length+' buscas · até '+s.pages+(s.pages===1?' página':' páginas')+' por termo · '+br(s.maximum*100)+' no máximo · '+s.minimum+'% ou mais'+(s.active&&s.next>Date.now()?' · Retomada prevista para '+timestamp(s.next):'')+(s.stats?.skipped?' · Páginas sem leitura: '+s.stats.skipped:'')
 el('readouts').textContent=(s.diagnostics||[]).join('\n')||'Nenhuma leitura registrada nesta rodada.'
 el('pagesDone').textContent=s.stats?.pages||0
 for(const k of ['read','checked','good'])el(k).textContent=s.stats?.[k]||0
 el('destination').textContent=s.channel||'Cadastre o nome do canal em Buscas e filtros.'
 el('log').textContent=s.log||''
 el('preview').textContent=s.preview||''
 el('help').hidden=!s.pending||s.active
 el('why').textContent=s.pending?.signal?'Sinal detectado: '+s.pending.signal+'.':''
 el('resume').hidden=['login','check'].includes(s.pending?.reason)
 el('resume').disabled=dirty||s.active
 el('start').disabled=(s.auto&&!s.channel)||s.active||dirty||!!s.pending
 el('start').textContent=s.auto?'Iniciar com envio automático':'Iniciar só buscas'
 el('test').disabled=dirty||s.auto||!s.active||!s.items?.length||!s.channel
 el('auto').disabled=dirty||!s.channel||s.auto
 el('disable').disabled=!s.auto
 el('summary').textContent=s.time?timestamp(s.time)+' · '+(s.items||[]).length+' aprovadas':'A lista aparece ao fim da primeira rodada. Até 10 candidatos têm o vendedor conferido por rodada.'
 el('offers').replaceChildren()
 for(const item of s.items||[]){
 const a=document.createElement('article')
 a.innerHTML='<b></b><h3></h3><p></p><p></p><p></p><a target="_blank" rel="noopener">Ver anúncio ↗</a>'
 a.querySelector('b').textContent=br(item.now)+' · '+item.off+'% de desconto'+(Date.now()-(s.sent?.[item.id]||0)<DAY?' · Processado':'')
 a.querySelector('h3').textContent=item.title
 const lines=a.querySelectorAll('p')
 lines[0].textContent='★ '+item.rating+' ('+item.reviews+') · '+item.seller+' · '+item.reputation
 lines[1].textContent='Preço riscado '+br(item.old)+' · Referência '+br(item.ref)
 lines[2].textContent=item.days>=3?'Mediana de '+item.days+' dias: '+br(item.median):'Histórico inicial · '+item.days+' de 3 dias anteriores'
 a.querySelector('a').href=item.url
 el('offers').append(a)
 }
 el('attempts').textContent=s.attempts?.length?'':'Nenhuma tentativa registrada.'
 for(const x of s.attempts||[]){
 const p=document.createElement('p')
 p.textContent=timestamp(x.last)+' · '+(x.channel?x.channel+' · ':'')+x.title+' · '+br(x.now)
 el('attempts').append(p)
 }
}
async function send(msg){
 try{
 const error=await chrome.runtime.sendMessage(msg)
 if(error)throw Error(error)
 if(!dirty||msg.type==='save')el('notice').textContent=''
 return true
 }catch(e){el('notice').textContent=e.message;return false}
}
el('config').oninput=()=>{
 sample()
 if(!dirty){
 dirty=true
 chrome.runtime.sendMessage({type:'stop'}).catch(()=>{})
 el('notice').textContent='Alterações pendentes. Salve os filtros antes de reiniciar.'
 render()
 }
}
el('config').onsubmit=async e=>{
 e.preventDefault()
 const config={}
 for(const k of Object.keys(defaults)){
 const i=el(k)
 config[k]=i.type==='checkbox'?i.checked:i.type==='number'?i.valueAsNumber:i.value.trim()
 }
 if(await send({type:'save',config})){
 dirty=false
 view(0)
 render(true)
 }
}
for(const type of ['focus','resume','start','stop','test','auto','disable','verifyChannel'])el(type).onclick=async()=>{
 const {channel}=await db.get('channel')
 if(type==='auto'&&!confirm('Autorizar o envio de ofertas ao canal “'+channel+'”? A primeira tentativa pode ocorrer agora. As próximas serão automáticas.'))return
 el(type).disabled=true
 await send({type,channel})
 el(type).disabled=false
 render()
}
chrome.storage.onChanged.addListener(changes=>{if(keys.some(k=>k in changes))render()})
render(true)

