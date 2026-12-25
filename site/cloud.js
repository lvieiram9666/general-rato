function message(p,link,copy=defaults){
 const br=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\s/g,' ')
 const title=p.title.replace(/[\r\n*_~`]/g,' ').replace(/\s+/g,' ').trim()
 const t=normalizeTitle(title)
 const icon=/mouse/.test(t)?'🖱️':/teclado/.test(t)?'⌨️':/headset/.test(t)?'🎧':/webcam/.test(t)?'📷':/caneta|lapis|lapiseira|marca texto/.test(t)?'✏️':categories(title,{}).includes('Papelaria')?'📚':'💻'
 return ['🚨 *'+copy.opening+'*','🪖 '+copy.operation,icon+' '+title,
 '❌ De '+br(p.old)+'\n✅ Por *'+br(p.now)+'*','🎯 Missão liberada!','🔗 '+link,
 '_'+copy.closing+'_ 🫡','Publicidade • Posso receber comissão pela compra.'].join('\n\n')
}
const el=id=>document.getElementById(id)
const stamp=ms=>new Date(ms).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})
const price=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
let last,edited=false,chosen,seq=0,waiting=false
function view(i){
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(+b.dataset.tab===+i))
 for(const p of document.querySelectorAll('[data-view]'))p.hidden=+p.dataset.view!==+i
 window.scrollTo(0,0)
}
for(const b of document.querySelectorAll('[data-tab],[data-goto]'))b.onclick=()=>view(b.dataset.tab??b.dataset.goto)
view(0)
function draft(){
 el('copied').textContent=''
 const url=el('affiliate').value.trim()
 const ok=/^https:\/\/(meli\.la\/[\w-]+|(www\.)?mercadolivre\.com(\.br)?\/sec\/[\w-]+)\/?$/.test(url)
 el('copyMessage').disabled=!ok
 el('preview').textContent=message(chosen,ok?url:'[Link de afiliado]',last.config)
}
el('affiliate').oninput=draft
el('copyMessage').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('preview').textContent);el('copied').textContent='Mensagem copiada. Confira o destino e publique no canal.'}
 catch{el('copied').textContent='Selecione e copie a prévia acima.'}
}
function render(s){
 last=s
 const c=s.config
 updateTerms(c)
 if(!edited)for(const k in defaults){
 const i=el(k)
 i[i.type==='checkbox'?'checked':'value']=c[k]
 }
 el('badge').textContent='Servidor · Netlify'
 el('state').textContent=!s.active&&s.retry&&s.status.includes('HTTP 403')?'Consulta recusada pelo Mercado Livre':s.running?'Buscando ofertas':s.active?'Monitorando ofertas':'Buscas pausadas'
 el('status').textContent=s.status
 document.body.classList.toggle('live',s.active)
 el('runCloud').disabled=s.active||edited||s.retry>Date.now()
 el('pauseCloud').disabled=!s.active
 el('saveCloud').disabled=false
 el('pagesDone').textContent=s.stats.pages
 for(const k of ['read','checked','good'])el(k).textContent=s.stats[k]
 el('timing').textContent=jobs(c).length+' buscas · até '+price(c.maximum*100)+' · mínimo de '+c.minimum+'%'+(s.active?' · Próximo horário previsto em '+stamp(s.next):s.retry>Date.now()?' · Tente depois de '+stamp(s.retry):'')
 el('mode').textContent='Envio manual'
 el('dest').textContent=c.channel
 el('brief').textContent='O servidor procura ofertas. Geração do link de afiliado e envio ao canal ainda exigem sua conta.'
 const list=s.items.filter(p=>Date.now()-p.at<86400000)
 el('summary').textContent=list.length?'Confira o preço de cada anúncio antes de publicar.':'Nenhuma oferta aprovada nas últimas 24 horas.'
 el('offers').replaceChildren()
 for(const p of list){
 el('offers').append(offerCard(p))
 }
 el('activity').textContent=s.events.length?'':'Ainda não há consultas.'
 for(const event of s.events){
 const p=document.createElement('p')
 p.textContent=stamp(event.at)+' · '+event.text
 el('activity').append(p)
 }
}
async function sync(action,config){
 if(waiting&&action!=='pause')return
 const id=++seq
 waiting=true
 if(action==='start'){
 el('runCloud').disabled=true;el('pauseCloud').disabled=false
 el('state').textContent='Iniciando no servidor…'
 el('status').textContent='Consultando a primeira página do Mercado Livre.'
 }
 try{
 const r=await fetch('/.netlify/functions/radar',{cache:'no-store',signal:AbortSignal.timeout(26000),...(action?{method:'POST',headers:{'content-type':'application/json','x-general-rato':'painel'},body:JSON.stringify({action,config})}:{})})
 const s=await r.json()
 if(id!==seq)return
 if(!r.ok||!s.config)throw Error(s.error||'O servidor não confirmou o comando.')
 if(action==='save'){clearBatch();edited=false;view(0);el('compose').hidden=true}
 el('notice').textContent=edited?'Salve os filtros antes de iniciar.':''
 render(s)
 }catch(e){
 if(id!==seq)return
 el('notice').textContent=(e.name==='Error'?e.message:'Não foi possível confirmar o estado do servidor.')+' Clique em Atualizar status.'
 el('badge').textContent='Sem confirmação'
 el('state').textContent='Estado desconhecido'
 el('status').textContent=''
 el('pauseCloud').disabled=false
 }finally{if(id===seq)waiting=false}
}
el('cloudFilters').oninput=()=>{edited=true;el('runCloud').disabled=true}
el('cloudFilters').onsubmit=e=>{
 e.preventDefault()
 const c={}
 for(const k in defaults){
 const i=el(k)
 c[k]=i.type==='checkbox'?i.checked:i.type==='number'?i.valueAsNumber:i.value.trim()
 }
 sync('save',c)
}
el('undo').onclick=()=>{edited=false;if(last)render(last);view(0)}
el('runCloud').onclick=()=>sync('start')
el('pauseCloud').onclick=()=>sync('pause')
el('sync').onclick=()=>sync()
setInterval(()=>{if(!document.hidden&&!edited)sync()},60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!edited)sync()})
sync()

function offerCard(p){
 const card=document.createElement('article')
 const title=document.createElement('h3'),info=document.createElement('p'),btn=document.createElement('button')
 title.textContent=p.title
 info.textContent=price(p.now)+' · '+p.off+'% de desconto · '+p.seller+' · '+stamp(p.at)
 btn.textContent='Preparar mensagem'
 btn.onclick=()=>{
 chosen=p;el('compose').hidden=false;el('product').textContent=p.title
 el('productCode').value=el('productUrl').href=p.url
 el('affiliate').value='';draft();view(2)
 }
 card.append(title,info,btn)
 return card
}
let termKey='', batch=new Map()
function updateTerms(c){
 const options=jobs(c)
 const key=JSON.stringify(c)
 if(termKey===key)return
 if(termKey)clearBatch()
 termKey=key
 el('searchTerm').replaceChildren(...options.map(j=>new Option(j.term,j.url)))
 el('searchTerm').onchange=()=>{el('openResults').href=el('searchTerm').value}
 el('searchTerm').onchange()
}
function clearBatch(){
 batch.clear()
 el('batchList').replaceChildren()
 el('clearBatch').hidden=true
 el('batchStatus').textContent='Nenhum resultado copiado nesta aba.'
 if(chosen?.local){chosen=null;el('compose').hidden=true;el('affiliate').value='';el('preview').textContent=''}
}
el('clearBatch').onclick=clearBatch
el('pasteResults').oninput=e=>{e.target.value=''}
el('pasteResults').onpaste=e=>{
 e.preventDefault()
 const status=el('batchStatus')
 if(!last||edited){status.textContent='Aguarde o painel carregar e salve ou descarte alterações antes de colar.';return}
 const html=e.clipboardData.getData('text/html')
 if(!html||html.length>12000000){status.textContent='Copie os cartões com preços diretamente da página de resultados, sem passar por um editor de texto.';return}
 try{
 // Never attach copied markup to the active document.
 const template=document.createElement('template')
 template.innerHTML=html
 const {rows=[]}=readMarket(template.content,new URL(el('openResults').href),false)
 if(!rows.length)throw Error()
 const now=Date.now(), c=last.config
 for(const p of rows){
 const url=new URL(p.url)
 if(!/\/(?:p\/MLB\d+|up\/MLBU\d+|MLB-\d+)(?:[-/]|$)/i.test(url.pathname))continue
 const wid=url.searchParams.get('wid')
 url.search=/^MLB\d+$/.test(wid)?'?wid='+wid:''
 batch.set(p.id,{...p,url:url.href,local:true,at:now,seller:'Vendedor a conferir'})
 }
 for(const [id,p] of batch)if(now-p.at>86400000||batch.size>300)batch.delete(id)
 const selected=ranked([...batch.values()],c,{}, {},now)
 el('batchList').replaceChildren(...selected.map(offerCard))
 el('clearBatch').hidden=!batch.size
 status.textContent=rows.length+' preços lidos agora · '+batch.size+' anúncios únicos nesta aba · '+selected.length+' para conferir. '+(c.strict?'O modo de histórico exige três dias de dados do servidor.':selected.length?'Confira o preço e a reputação do vendedor.':'Confira desconto, nota, avaliações e filtros. Anúncios sem os dados necessários ficam de fora.')
 }catch{status.textContent='Não reconheci os anúncios. Copie diretamente da lista com os preços visíveis ou use o preenchimento manual na aba WhatsApp.'}
}
updateTerms(defaults)
