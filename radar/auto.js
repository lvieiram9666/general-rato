async function generate(url){
 const sleep=ms=>new Promise(r=>setTimeout(r,ms))
 const visible=e=>e.getClientRects().length
 const links=()=>[...new Set([...document.querySelectorAll('textarea,input,a[href],span,p,code')].filter(visible).map(e=>(e.value||e.href||e.textContent||'').trim()).filter(v=>/^https:\/\/(meli\.la\/[\w-]+|(www\.)?mercadolivre\.com(\.br)?\/sec\/[\w-]+)\/?$/.test(v)))]
 if(location.origin!=='https://www.mercadolivre.com.br'||!location.pathname.startsWith('/afiliados/linkbuilder'))return ''
 const prior=links()
 const fields=[...document.querySelectorAll('textarea,input[type=text],input[type=url]')].filter(e=>visible(e)&&!e.readOnly&&!e.disabled&&!e.closest('header,nav')&&!e.value)
 const field=fields.find(e=>/url|link|endereç/i.test(e.placeholder))||(fields.length===1&&fields[0])
 if(!field)return ''
 Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field),'value').set.call(field,url)
 field.dispatchEvent(new Event('input',{bubbles:true}))
 field.dispatchEvent(new Event('change',{bubbles:true}))
 await sleep(750)
 const btn=[...document.querySelectorAll('button')].find(b=>visible(b)&&!b.disabled&&/^gerar (o |meu )?links?$/i.test(b.innerText.trim()))
 if(!btn)return ''
 btn.click()
 for(let i=0;i<20;i++){
 await sleep(500)
 const fresh=links().filter(l=>!prior.includes(l))
 if(fresh.length===1&&/^(https:\/\/meli\.la\/|https:\/\/(www\.)?mercadolivre\.com(\.br)?\/sec\/)/.test(fresh[0]))return fresh[0]
 }
 return ''
}
async function publish(name,path,msg,dry,session){
 const root=document.querySelector('#main')||document.querySelector('main')
 const check=()=>location.origin==='https://web.whatsapp.com'&&root?.isConnected&&location.pathname===path&&/^\/channel\/[A-Za-z0-9_-]+\/?$/.test(path)&&[...root.querySelectorAll('header [title],header span,header h1,header h2')].some(e=>e.getClientRects().length&&(e.title===name||(e.innerText||"").trim()===name))
 const input=root?.querySelector('footer [contenteditable=true]')
 if(!check()||!input||input.innerText.trim()||!input.getClientRects().length)return 'Confira endereço, nome, permissão de administrador e campo vazio do canal.'
 if(dry)return 'ok'
 input.focus()
 if(!check()||!document.execCommand('insertText',false,msg))return 'Não consegui preencher a publicação.'
 await new Promise(r=>setTimeout(r,1100))
 const send=root.querySelector('footer [data-icon="send"],footer [data-icon="wds-ic-send-filled"],footer button[aria-label="Enviar"]')
 const state=await chrome.storage.local.get(['auto','active','verified','channel','session'])
 if(state.session!==session||!state.auto||!state.active||state.channel!==name||state.verified!==path)return 'Envio interrompido. Confira o rascunho.'
 if(!check()||input.innerText.trim().replace(/\s+/g,' ')!==msg.replace(/\s+/g,' ')||!send)return 'Envio cancelado. Confira o rascunho.'
 ;(send.closest('button,[role=button]')||send).click()
 await new Promise(r=>setTimeout(r,2000))
 return input.innerText.trim()?'Confira se a mensagem saiu.':'ok'
}
function message(p,link,copy=defaults){
 const br=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\s/g,' ')
 const title=p.title.replace(/[\r\n*_~`]/g,' ').replace(/\s+/g,' ').trim()
 const t=normalizeTitle(title)
 const icon=/mouse/.test(t)?'🖱️':/teclado/.test(t)?'⌨️':/headset/.test(t)?'🎧':/webcam/.test(t)?'📷':/caneta|lapis|lapiseira|marca texto/.test(t)?'✏️':categories(title,{}).includes('Papelaria')?'📚':'💻'
 return ['🚨 *'+copy.opening+'*','🪖 '+copy.operation,icon+' '+title,
 '❌ De '+br(p.old)+'\n✅ Por *'+br(p.now)+'*','🎯 Missão liberada!','🔗 '+link,
 '_'+copy.closing+'_ 🫡','Publicidade • Posso receber comissão pela compra.'].join('\n\n')
}
async function targetChannel(s){
 if(!s.channel)throw Error('Salve o nome do canal.')
 let tabs=await chrome.tabs.query({url:'https://web.whatsapp.com/*'})
 if(!tabs.length&&s.verified&&/^\/channel\/[A-Za-z0-9_-]+\/?$/.test(s.verified)){
 const t=await chrome.tabs.create({url:'https://web.whatsapp.com'+s.verified,active:false})
 for(let i=0;i<20;i++){
 if(!await alive(s.session))throw Error('Operação cancelada.')
 await sleep(1000)
 if(await execute(t.id,publish,s.channel,s.verified,'',true).catch(()=>null)==='ok')break
 }
 tabs=await chrome.tabs.query({url:'https://web.whatsapp.com/*'})
 }
 const path=tabs.length===1?new URL(tabs[0].url).pathname:''
 if(!/^\/channel\/[A-Za-z0-9_-]+\/?$/.test(path))throw Error('Abra apenas uma aba do WhatsApp Web no canal. O endereço deve conter /channel/.')
 if(s.verified&&s.verified!==path)throw Error('O endereço do canal difere do destino salvo.')
 const check=await execute(tabs[0].id,publish,s.channel,path,'',true)
 if(check!=='ok')throw Error(check||'Canal não confirmado.')
 const latest=await db.get(['session','verified','channel'])
 if(latest.session!==s.session||latest.channel!==s.channel||latest.verified&&latest.verified!==path)throw Error('O destino mudou. Verifique o canal.')
 if(!s.verified)await db.set({verified:path})
 return {path,id:tabs[0].id}
}
let busy=false
async function run(dry){
 if(busy)return
 busy=true
 let generator
 try{
 const s={...defaults,...await db.get([...opts,'items','time','session','last','sent','active','auto','verified','attempts'])}
 if(!dry&&(!s.auto||!s.active||Date.now()-(s.last||0)<1800000))return
 if(!s.channel||!s.active)throw Error('Informe o canal e inicie as buscas.')
 const p=s.items.find(x=>x.reputation&&eligible(x,s)&&Date.now()-x.checkedAt<1200000&&Date.now()-(s.sent?.[x.id]||0)>86400000)
 if(!p){await db.set({log:'Aguarde a próxima rodada. Não há oferta nova verificada nos últimos 20 minutos.'});return}
 const {path,id}=await targetChannel(s)
 await db.set({log:'Revalidando preço e vendedor…'})
 const d=await visit(p.url,true,s.session)
 if(!detailOK(p,d,s)||p.title!==d.title)throw Error('O anúncio mudou ou não pôde ser confirmado. Aguarde outra rodada.')
 await db.set({log:'Gerando link de afiliado…'})
 generator=await chrome.tabs.create({url:'https://www.mercadolivre.com.br/afiliados/linkbuilder',active:false})
 for(let i=0;i<25;i++){
 await new Promise(r=>setTimeout(r,800))
 const t=await chrome.tabs.get(generator.id)
 if(t.status==='complete'&&t.url.startsWith('https://www.mercadolivre.com.br/afiliados/linkbuilder'))break
 if(i===24)throw Error('Abra o gerador de links e confira seu login.')
 }
 const link=await execute(generator.id,generate,p.url)
 if(!link)throw Error('Link não reconhecido. Confira o gerador de afiliados.')
 const preview=message(p,link,s)
 const current={...defaults,...await db.get([...opts,'time','active','auto','session','verified'])}
 if(current.session!==s.session||current.channel!==s.channel||!matches(p,current)||current.time!==s.time)throw Error('Configuração ou ofertas alteradas. Teste novamente.')
 if(dry){await db.set({verified:path,preview,log:'Teste sem envio concluído. Confira o produto e o link antes de ativar.'});return}
 if(!current.auto||!current.active||current.verified!==path)return
 const last=Date.now()
 const sent=Object.fromEntries(Object.entries(s.sent||{}).filter(([,t])=>last-t<DAY))
 sent[p.id]=last
 const attempts=[{last,channel:s.channel,path,title:p.title,now:p.now},...(s.attempts||[])].slice(0,50)
 await db.set({last,sent,attempts,preview,log:'Tentando publicar…'})
 const finalTabs=await chrome.tabs.query({url:'https://web.whatsapp.com/*'})
 if(finalTabs.length!==1||finalTabs[0].id!==id||new URL(finalTabs[0].url).pathname!==path||!await alive(s.session))throw Error('Canal alterado antes da publicação.')
 const result=await execute(id,publish,s.channel,path,preview,false,s.session)
 if(result!=='ok')throw Error(result||'Verifique a publicação.')
 await db.set({log:'Envio acionado às '+new Date().toLocaleTimeString('pt-BR')+'. Confira a entrega no canal.'})
 }catch(e){
 if(e.pending)await waitForMarket(e)
 await db.set({log:'Sem publicação confirmada. '+e.message})
 }
 finally{if(generator)await chrome.tabs.remove(generator.id).catch(()=>{});busy=false}
}
