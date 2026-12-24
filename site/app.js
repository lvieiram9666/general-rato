const defaults={
 info:true,paper:true,minimum:20,maximum:300,rating:4.5,reviews:10,pages:2,
 tech:'mouse, teclado, mousepad, pen drive, headset, webcam, cabo USB, suporte para notebook, hub USB, adaptador USB',
 office:'caderno, caneta, lápis, borracha escolar, papel A4, marca-texto, estojo escolar, lapiseira, fichário, agenda',
 exclude:'',query:'',channel:'',strict:false,opening:'ATENÇÃO, TROPA!',operation:'OPERAÇÃO PREÇO BAIXO',closing:'Dispensados, soldados!'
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
const fields=['info','tech','paper','office','maximum','minimum','exclude','opening','operation','closing']
function get(k,fallback){try{return JSON.parse(localStorage.getItem('gr-web-'+k))??fallback}catch{return fallback}}
function put(k,v){try{localStorage.setItem('gr-web-'+k,JSON.stringify(v));return true}catch{return false}}
let settings={...defaults,...get('prefs',{})},historyList=get('history',[])
function view(i){
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===String(i)))
 for(const p of document.querySelectorAll('[data-view]'))p.hidden=p.dataset.view!==String(i)
 el('notice').textContent=''
 window.scrollTo(0,0)
}
for(const b of document.querySelectorAll('[data-tab],[data-goto]'))b.onclick=()=>view(b.dataset.tab??b.dataset.goto)
function refresh(){
 for(const k of fields){const input=el(k);input[input.type==='checkbox'?'checked':'value']=settings[k]}
 el('criteria').textContent=jobs(settings).length+' buscas · até R$ '+Number(settings.maximum).toLocaleString('pt-BR',{minimumFractionDigits:2})+' · a partir de '+settings.minimum+'% de desconto'
 el('searches').replaceChildren()
 for(const job of jobs(settings)){
 const a=document.createElement('a')
 a.href=job.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=job.term+' ↗';a.className='pill';el('searches').append(a)
 }
 el('history').textContent=historyList.length?'':'Nenhuma mensagem copiada.'
 for(const x of historyList){
 const p=document.createElement('p')
 p.textContent=new Date(x.time).toLocaleString('pt-BR')+' · '+x.title+' · R$ '+(x.now/100).toFixed(2).replace('.',',')
 el('history').append(p)
 }
}
function clearDraft(){el('preview').textContent='';el('copy').disabled=true;el('hint').textContent='Confira os dados antes de copiar.'}
el('prefs').onsubmit=e=>{
 e.preventDefault()
 const next={...defaults}
 for(const k of fields){const i=el(k);next[k]=i.type==='checkbox'?i.checked:i.type==='number'?i.valueAsNumber:i.value.trim()}
 try{validate(next)}catch(err){el('notice').textContent=err.message;return}
 settings=next;clearDraft();refresh();view(0)
 el('notice').textContent=put('prefs',settings)?'Filtros salvos neste navegador.':'Filtros disponíveis apenas nesta aba.'
}
el('draft').oninput=clearDraft
let item
el('draft').onsubmit=e=>{
 e.preventDefault();clearDraft()
 const title=el('product').value.trim(),old=Math.round(el('old').valueAsNumber*100),now=Math.round(el('now').valueAsNumber*100)
 const off=Math.floor(100*(old-now)/old),link=el('link').value.trim()
 if(!matches({title,now,off},settings)||/https?:|www\.|meli\.la|wa\.me/i.test(title)){el('hint').textContent='Fora dos filtros. Confira o produto, o preço e o desconto de '+off+'%.';return}
 if(!/^https:\/\/(meli\.la\/[\w-]+|(www\.)?mercadolivre\.com(\.br)?\/sec\/[\w-]+)\/?$/.test(link)){el('hint').textContent='Use o link curto gerado pelo Mercado Livre.';return}
 item={title,now,old}
 el('preview').textContent=message(item,link,settings)
 el('hint').textContent=off+'% de desconto. Confira se o link pertence à sua conta.'
 el('copy').disabled=false
}
el('copy').onclick=async()=>{
 const snapshot=item
 try{await navigator.clipboard.writeText(el('preview').textContent)}catch{el('hint').textContent='Selecione o texto da prévia para copiar.';return}
 historyList=[{...snapshot,time:Date.now()},...historyList].slice(0,50)
 put('history',historyList);refresh();el('hint').textContent='Mensagem copiada. Cole no canal do WhatsApp.'
}
refresh();view(0)
