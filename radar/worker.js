importScripts('filters.js','engine.js','scan.js','auto.js')
const db=chrome.storage.local
const opts=Object.keys(defaults)
const settings=async()=>({...defaults,...await db.get(opts)})
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const execute=async(id,func,...args)=>(await chrome.scripting.executeScript({target:{tabId:id},func,args}))[0]?.result
const panel=chrome.runtime.getURL('painel.html')
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:panel}))
async function pause(status='Monitoramento pausado.'){
 await db.set({active:false,session:crypto.randomUUID(),status})
 await chrome.alarms.clear('radar')
 await releaseTab()
}
chrome.runtime.onInstalled.addListener(async()=>{
 const state=await db.get(['active','modeVersion','pending'])
 if(state.modeVersion>=24){
 if(state.active)await chrome.alarms.create('radar',{periodInMinutes:0.5})
 return
 }
 await pause('Pronto para iniciar uma rodada.')
 const {modeVersion,auto,channel}=await db.get(['modeVersion','auto','channel'])
 await db.set({modeVersion:24,auto:modeVersion>=22?auto!==false:true,channel:channel||'Exército das Ofertas | General Rato',pending:null,items:[],cycle:null,preview:'',log:'O destino será conferido automaticamente ao iniciar.'})
})
chrome.runtime.onStartup.addListener(async()=>{
 const {active,pending}=await db.get(['active','pending'])
 if(pending)return pause('Chrome reiniciado com uma verificação pendente. Confira o acesso e reinicie as buscas.').then(()=>db.set({pending:null}))
 if(active)await chrome.alarms.create('radar',{periodInMinutes:0.5})
})
const alive=async session=>(await db.get('session')).session===session
const instructions={
 login:'O Mercado Livre pediu login. Entre na sua conta na aba aberta.',
 check:'Verificação de acesso. A leitura volta automaticamente quando os produtos aparecerem.',
 limit:'O Mercado Livre solicitou uma pausa. Aguarde o prazo indicado no site antes de retomar.',
 denied:'O Mercado Livre negou o acesso. Confira o aviso na aba aberta antes de prosseguir.',
 redirect:'A página mudou de endereço. Confira se o Mercado Livre abriu a busca ou o anúncio correto.',
 slow:'A página ainda não terminou de carregar. Confira a aba aberta.',
 read:'Não consegui ler os dados. Confira a página e a permissão de acesso da extensão ao Mercado Livre.',
 empty:'Duas buscas seguidas sem preços reconhecidos. Confira se a aba mostra produtos e preços.'
}
// Reutilizar somente a aba criada pelo radar, se ninguém estiver usando.
async function searchTab(url){
 const store=chrome.storage.session
 const {owned}=await store.get('owned')
 if(owned){
 const tab=await chrome.tabs.get(owned.id).catch(()=>null)
 await store.remove('owned')
 if(tab&&!tab.active&&!tab.pinned&&!tab.audible&&!tab.pendingUrl&&tab.status==='complete'&&tab.url===owned.url){
 const updated=await chrome.tabs.update(tab.id,{url})
 return updated
 }
 }
 return chrome.tabs.create({url,active:false})
}
async function releaseTab(){
 const store=chrome.storage.session
 const {owned}=await store.get('owned')
 if(!owned)return
 await store.remove('owned')
 const tab=await chrome.tabs.get(owned.id).catch(()=>null)
 if(tab&&!tab.active&&!tab.pinned&&!tab.audible&&!tab.pendingUrl&&tab.url===owned.url)await chrome.tabs.remove(tab.id).catch(()=>{})
}
async function visit(url,detail,session,previous=null){
 const t=previous?await chrome.tabs.get(previous).catch(()=>null):await searchTab(url)
 if(!t)throw Error('A aba foi fechada. Clique em Iniciar buscas para recomeçar.')
 let keep=!!previous
 let reason='slow',signal='',failure='Página não ficou disponível em 20 segundos'
 try{
 for(let i=0;i<20;i++){
 await sleep(600)
 if(!await alive(session))throw Error('Operação cancelada.')
 const tab=await chrome.tabs.get(t.id).catch(()=>null)
 if(!tab)return detail?null:{rows:[],empty:false,issue:'A aba foi fechada antes da leitura'}
 if(tab.pendingUrl||!tab.url||tab.url==='about:blank')continue
 if(!tab.url||!/^https:\/\/(lista|www|produto)\.mercadolivre\.com\.br\//.test(tab.url)){reason='redirect';break}
 await sleep(400)
 if(!await alive(session))throw Error('Operação cancelada.')
 let data
 try{data=await execute(t.id,readMarket,detail)}catch(e){
 reason='read'
 failure=/permission|access/i.test(e.message)?'Chrome negou acesso ao site':'O Chrome não executou o leitor na aba'
 if(i<5)continue
 break
 }
 if(!data){reason='read';failure='Leitor não retornou dados';if(i<5)continue;break}
 if(data.blocked){reason=data.reason;signal=data.signal||'';if(reason==='check'&&i<4)continue;break}
 if(!detail&&new URL(tab.url).hostname!=='lista.mercadolivre.com.br'){reason='redirect';break}
 if(detail&&previous&&data.id!==new URL(url).pathname.match(/\bMLBU?-?\d+(?![a-z0-9])/i)?.[0].replace('-','').toUpperCase()){reason='redirect';break}
 if(i<12&&((detail&&(!data.now||!data.seller||!data.reputation))||(!detail&&!data.rows.length&&!data.empty)))continue
 if(i<3&&tab.status==='loading')continue
 if(!previous&&!tab.active&&await alive(session)){
 await chrome.storage.session.set({owned:{id:t.id,url:tab.url}})
 keep=true
 }
 return data
 }
 if(!await alive(session))throw Error('Operação cancelada.')
 if(['slow','read'].includes(reason)&&!previous)return detail?null:{rows:[],empty:false,issue:failure}
 keep=true
 const error=Error(instructions[reason]||instructions.read)
 error.pending={id:t.id,reason,url,detail,signal}
 throw error
 }finally{if(!keep){const tab=await chrome.tabs.get(t.id).catch(()=>null);if(tab&&!tab.active&&!tab.pinned)await chrome.tabs.remove(t.id).catch(()=>{})}}
}
function newCycle(s){
 const queue=jobs(s)
 return {queue,visited:[],rows:{},checks:null,good:[],read:0,checked:0,skipped:0,failed:0,started:Date.now()}
}
let working=false
async function step(previous=null){
 if(working||busy)return
 working=true
 let session
 try{
 const st=await db.get(['active','session','cycle','next','sent'])
 if(!st.active||Date.now()<st.next)return
 session=st.session
 const s=await settings()
 validate(s)
 const c=st.cycle||newCycle(s)
 if(!st.cycle)await db.set({cycle:c})
 if(c.queue.length){
 const job=c.queue.shift()
 await db.set({status:'Buscando '+job.term+' · página '+job.page})
 const data=await visit(job.url,false,session,previous)
 if(!await alive(session))return
 const {diagnostics=[]}=await db.get('diagnostics')
 const d=data.diag
 const note=data.issue||(data.empty?'Nenhum resultado':!d?'Sem diagnóstico':!d.cards?'Nenhum cartão reconhecido · '+d.amounts+' campos de preço na página':d.cards+' cartões · '+data.rows.length+' preços · '+d.discount+' descontos · '+d.rated+' com nota · '+d.link+' sem link direto · '+d.id+' sem código · '+d.title+' sem título · '+d.price+' sem preço válido')
 await db.set({diagnostics:[job.term+' ('+job.page+') — '+note,...diagnostics].slice(0,10)})
 if(!await alive(session))return
 c.visited.push(job.url)
 const {history={}}=await db.get('history')
 if(!data.rows.length&&!data.empty){
 c.skipped++
 c.failed++
 }else c.failed=0
 const rows=data.rows.filter(p=>categories(p.title,s).length)
 record(history,rows,Date.now())
 for(const p of rows)c.rows[p.id]={...p,term:job.term}
 c.read+=data.rows.length
 if(data.next&&job.page<Number(s.pages)&&!c.visited.includes(data.next)&&!c.queue.some(x=>x.url===data.next))
 c.queue.push({...job,url:data.next,page:job.page+1})
 if(!c.queue.length){
 c.checks=ranked(Object.values(c.rows),s,history,st.sent||{},Date.now()).slice(0,10)
 c.rows={}
 }
 await db.set({history})
 }else if(c.checks?.length){
 const p=c.checks.shift()
 await db.set({status:'Conferindo vendedor e preço · '+p.title})
 const detail=await visit(p.url,true,session,previous)
 if(!await alive(session))return
 c.checked++
 if(!detail){c.skipped++;c.failed++}else c.failed=0
 if(detailOK(p,detail,s))c.good.push({...p,...detail,checkedAt:Date.now()})
 }
 if(!await alive(session))return
 const stats={pages:c.visited.length,read:c.read,checked:c.checked,good:c.good.length,skipped:c.skipped}
 if(c.queue.length||c.checks?.length){
 if(c.failed>=3){
 c.failed=0
 await db.set({cycle:c,stats,next:Date.now()+300000,status:'Três leituras falharam. Retomada automática em cinco minutos.'})
 return
 }
 await db.set({cycle:c,stats,next:0,status:c.queue.length?'Próxima busca · '+c.queue[0].term+' · página '+c.queue[0].page:'Verificação de anúncios · faltam '+c.checks.length})
 return
 }
 const items=c.good.filter(p=>Date.now()-p.checkedAt<1200000).sort((a,b)=>b.off-a.off||b.rating-a.rating)
 await db.set({cycle:null,stats,items,time:Date.now(),next:Date.now()+900000,status:'Rodada concluída. '+(items.length?'':'Nenhuma oferta passou por todos os filtros.')})
 await chrome.action.setBadgeText({text:String(items.length)})
 if(items.length&&await alive(session))await run(false)
 await releaseTab()
 }catch(e){
 if(session&&await alive(session)){
 await waitForMarket(e)
 }
 }
 finally{working=false}
}
async function waitForMarket(e){
 await pause('Aguardando · '+e.message)
 await db.set({pending:e.pending||null})
 if(['login','check'].includes(e.pending?.reason))await chrome.alarms.create('radar',{periodInMinutes:0.5})
}
// Quando há verificação, observar somente a aba já aberta. Não recarregar nem
// enviar novas buscas até que o conteúdo solicitado esteja de volta.
async function tickRadar(){
 if(working||busy)return
 const {active,pending,session,auto,verified,channel}=await db.get(['active','pending','session','auto','verified','channel'])
 if(active){
 if(auto&&!verified&&channel){
 try{
 await targetChannel({session,verified,channel})
 if(await alive(session))await db.set({log:'Canal conferido · '+channel})
 }catch(e){
 if(await alive(session))await db.set({log:'Envio aguardando o canal. '+e.message})
 }
 }
 return step()
 }
 if(!pending||!['login','check'].includes(pending.reason))return
 const tab=await chrome.tabs.get(pending.id).catch(()=>null)
 if(!tab){
 if(!await alive(session))return
 await chrome.alarms.clear('radar')
 await db.set({pending:null,status:'A aba de verificação foi fechada. Confira o acesso antes de iniciar.'})
 return
 }
 if(tab.status!=='complete'||!tab.url)return
 const current=new URL(tab.url), desired=new URL(pending.url)
 if(pending.detail){
 if(!['https://www.mercadolivre.com.br','https://produto.mercadolivre.com.br'].includes(current.origin))return
 }else if(current.origin!=='https://lista.mercadolivre.com.br')return
 const result=await execute(tab.id,readMarket,pending.detail).catch(()=>null)
 if(!result||result.blocked||!(pending.detail?result.now:result.rows?.length||result.empty))return
 if(pending.detail&&result.id!==desired.pathname.match(/\bMLBU?-?\d+(?![a-z0-9])/i)?.[0].replace('-','').toUpperCase())return
 if(await alive(session))await command({type:'resume'})
}
async function checkLocalUpdate(){
 if(working||busy||!chrome.runtime.getManifest)return false
 try{
 const live=chrome.runtime.getManifest().version
 const file=await fetch(chrome.runtime.getURL('manifest.json'),{cache:'no-store'})
 const next=(await file.json()).version
 if(next&&next!==live&&!working&&!busy){chrome.runtime.reload();return true}
 }catch{}
 return false
}
chrome.alarms.onAlarm.addListener(async a=>{
 if(await checkLocalUpdate())return
 if(a.name==='radar')tickRadar().catch(console.error)
})
if(chrome.runtime.getManifest)chrome.alarms.create('local-version',{periodInMinutes:5})
async function command(msg){
 if(msg.type==='stop'){await db.set({pending:null});return pause()}
 if(msg.type==='focus'||msg.type==='resume'){
 const {pending,active,cycle}=await db.get(['pending','active','cycle'])
 if(!pending||active)throw Error('Não há uma página pendente.')
 const tab=await chrome.tabs.get(pending.id).catch(()=>null)
 if(!tab){
 await db.set({pending:null,status:'A aba foi fechada. Inicie uma nova rodada.'})
 return
 }
 if(msg.type==='focus'){await chrome.tabs.update(tab.id,{active:true});return}
 if(working||busy)throw Error('Aguarde o fim da operação.')
 if(!cycle){
 const result=await execute(tab.id,readMarket,true).catch(()=>null)
 if(!result||result.blocked||!result.now)return
 await db.set({active:true,pending:null,session:crypto.randomUUID(),status:'Acesso restabelecido. Aguardando a próxima rodada.'})
 await chrome.alarms.create('radar',{periodInMinutes:0.5})
 return
 }
 await db.set({active:true,session:crypto.randomUUID(),pending:null,status:'Conferindo a aba aberta…'})
 await chrome.alarms.create('radar',{periodInMinutes:0.5})
 await step(pending.id)
 return
 }
 if(msg.type==='verifyChannel'){
 if(working||busy)throw Error('Aguarde o fim da leitura atual.')
 const s=await db.get(['session','verified','channel'])
 if(!s.channel||s.channel!==msg.channel)throw Error('Confira o canal salvo.')
 busy=true
 try{
 const result=await targetChannel(s)
 await db.set({log:'Canal conferido sem envio · '+s.channel+' · '+result.path})
 }catch(e){await db.set({log:'Não foi possível confirmar o canal. '+e.message});throw e}
 finally{busy=false}
 return
 }
 if(msg.type==='disable')return db.set({auto:false,log:'Envio desativado por você.'})
 if(msg.type==='save'){
 const s=Object.fromEntries(opts.map(k=>[k,msg.config[k]??defaults[k]]))
 validate(s)
 await pause('Filtros salvos. Inicie uma rodada.')
 const prior=await db.get(['channel','verified','auto'])
 await db.set({...s,auto:prior.auto!==false,verified:s.channel===prior.channel?prior.verified||'':'',pending:null,cycle:null,items:[],stats:null,diagnostics:[],next:0,time:0,preview:'',log:'Filtros salvos. O destino será conferido ao iniciar.'})
 await chrome.action.setBadgeText({text:''})
 return
 }
 if(busy||working&&msg.type==='start')throw Error('Aguarde o fim da operação em andamento.')
 if(msg.type==='start'){
 const s=await settings()
 validate(s)
 if((await db.get('active')).active)throw Error('Já existe uma rodada ativa.')
 const {auto,verified}=await db.get(['auto','verified'])
 const session=crypto.randomUUID()
 await db.set({active:true,session,auto:auto!==false,pending:null,cycle:newCycle(s),diagnostics:[],next:0,stats:null,items:[],preview:'',time:0,log:auto===false?'Envio desativado por você.':'Conferindo o canal…'})
 if(auto!==false){
 try{
 await targetChannel({...s,verified,session})
 if(await alive(session))await db.set({log:'Canal conferido. Aguardando oferta aprovada.'})
 }catch(e){if(await alive(session))await db.set({log:'Envio aguardando o canal. '+e.message})}
 }
 if(!await alive(session))return
 await chrome.alarms.create('radar',{periodInMinutes:0.5})
 await step()
 return
 }
 if(msg.type==='test'){
 await db.set({preview:''})
 return run(true)
 }
 if(msg.type==='auto'){
 const s=await db.get(['active','verified','channel'])
 if(!s.channel||s.channel!==msg.channel)throw Error('Confira o canal salvo.')
 await db.set({auto:true,log:'Envio automático ativado.'})
 return run(false)
 }
 throw Error('Comando desconhecido.')
}
const webOrigin='https://general-rato.netlify.app'
async function siteCommand(msg,sender){
 if(sender.id!==chrome.runtime.id||sender.frameId!==0||!sender.tab||sender.origin!==webOrigin||
 ![webOrigin+'/',webOrigin+'/index.html',webOrigin+'/index'].includes(sender.url.split(/[?#]/)[0]))throw Error('Origem não permitida.')
 const allowed=['start','stop','auto','disable','verifyChannel','focus','resume','test','save']
 if(!allowed.includes(msg?.type))throw Error('Comando indisponível.')
 const {channel}=await db.get('channel')
 if(msg.type==='save'){
 for(const [key,value] of Object.entries(defaults)){
 const v=msg.config?.[key]
 if(typeof v!==typeof value||typeof v==='string'&&v.length>3000)throw Error('Confira os campos do formulário.')
 }
 if(!channel||msg.config.channel!==channel)throw Error('O canal de destino diverge do cadastro local.')
 validate(msg.config)
 }else if(['start','auto','verifyChannel','resume','test'].includes(msg.type)&&(!channel||channel!==msg.channel)){
 throw Error('O destino mudou. Confira o canal antes de iniciar.')
 }
 return command({type:msg.type,channel,config:msg.type==='save'?msg.config:undefined})
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 const action=sender.url===panel?command(msg):siteCommand(msg,sender)
 action.then(()=>reply('')).catch(e=>reply(e.message))
 return true
})
