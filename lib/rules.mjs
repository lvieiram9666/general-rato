// Expressões aplicadas a títulos sem acentos e com espaços no lugar da pontuação.
function normalizeTitle(value){
 return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
}
const niches={
 info:{
  label:'Informática',
  include:/\b(?:computador(?:es)?|desktops?|mini pc|pc gamer|monitor(?:es)?|teclados?|mouses?|mouse ?pads?|headsets?|webcams?|impressoras?|multifuncional (?:hp|epson|canon|brother)|toner|cartucho de tinta|scanner|ssd|nvme|hd (?:interno|externo)|disco rigido|pen ?drives?|memoria (?:ram|ddr\d)|ddr[345]|placa (?:de (?:video|rede|som)|mae)|geforce|radeon|processador(?:es)? (?:amd|intel|ryzen)|ryzen|intel core|gabinete gamer|water cooler|cooler para (?:pc|notebook)|fonte (?:atx|para pc)|roteador(?:es)?|repetidor wi fi|switch gigabit|hub usb|adaptador(?:es)? (?:usb|hdmi|wi fi|bluetooth)|cabo usb|nobreak|cabo (?:hdmi|de rede)|mesa digitalizadora)\b/,
  reject:/\b(?:mickey|disney|minnie|brinquedo|piano|musical|arranjador|sintetizador|midi|bebes?|baba eletronica|cardiaco|glicose|pressao|oximetro|fetal|automotivo|veicular|obd2|cozinha|alimentos|liquidificador|barbeador|lavadora|maquiagem|camiseta)\b/
 },
 paper:{
  label:'Papelaria',
  include:/\b(?:cadernos?|cadernetas?|agendas?|planners?|ficharios?|canetas?|canetinhas?|lapis|lapiseiras?|marca ?textos?|marcador(?:es)? (?:permanente|para quadro|de texto|artistico)|papel (?:a[345]|sulfite|fotografico|couche|offset|verg[e]|cartao|adesivo|para impressao|chamex)|folhas? (?:a[345]|sulfite)|resmas?|cartolinas?|blocos? (?:de notas|adesivo|de desenho)|post it|notas adesivas|grampeador(?:es)?|perfurador de papel|clipes de papel|envelopes?|pastas? (?:sanfonada|catalogo|suspensa|com elastico|escolar|arquivo)|estojo escolar|borracha escolar|apontador(?:es)?|regua escolar|tesoura escolar|cola (?:bastao|escolar)|material escolar|kit escolar|corretivo em fita|giz de cera|tinta guache|pincel atomico)\b/,
  reject:/\b(?:maquiagem|olhos|olho|labial|delineador|sobrancelhas?|unhas?|esmalte|depiladora|insulina|emagrecedora|injetavel|dermapen|micropigmentacao|tatuagem|tattoo|medidor|teste de tensao|detector|laser|3d|touch|stylus|tablet|ipad|digitalizadora|pneumatico|tapeceiro|culinaria|comestivel|eletricista|automotiva|retoque|smartphone|celular)\b/
 }
}
function categories(title,s){
 const t=normalizeTitle(title)
 const portable=/\b(?:note ?books?|net ?books?|lap ?tops?|mac ?books?|chrome ?books?|ultra ?books?|thinkpads?|ideapads?|vivobooks?|zenbooks?|galaxy book|computador portatil)\b/
 if(portable.test(t)){
  const accessory=/^(?:kit |combo )?(?:mouse|teclado|cooler|ssd|memoria ram|suporte|base refrigerada|carregador|capa|fonte|hub usb)\b.*\b(?:para|p|compativel com) /.test(t)
  if(!accessory||portable.test(t.split(/\b(?:para|p|compativel com) /)[0]))return []
  return s.info===false||niches.info.reject.test(t)?[]:['Informática']
 }
 return Object.entries(niches).filter(([key,n])=>s[key]!==false&&n.include.test(t)&&!n.reject.test(t)).map(([,n])=>n.label)
}
function terms(value){
 return (value||'').split(',').map(normalizeTitle).filter(Boolean)
}
function matches(p,s){
 const value=String(s.maximum??300).trim().replace(',','.')
 if(!/^\d+(?:\.\d{1,2})?$/.test(value))return false
 const cap=Math.round(Number(value)*100)
 if(!Number.isSafeInteger(cap)||!Number.isSafeInteger(p.now)||p.now<=0||p.now>cap)return false
 const min=Number(s.minimum||20)
 if(!(min>=1&&min<=99&&p.off>=min)||!categories(p.title,s).length)return false
 const title=' '+normalizeTitle(p.title)+' '
 const contains=term=>title.includes(' '+term+' ')
 const allow=terms(s.query)
 return (!allow.length||allow.some(contains))&&!terms(s.exclude).some(contains)
}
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
export {defaults,jobs,validate,record,ranked,detailOK,categories}
