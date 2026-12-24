import {getStore} from '@netlify/blobs'
import {parseHTML} from 'linkedom'
import {readMarket} from './read.mjs'
import {defaults,jobs,validate,record,ranked,detailOK,categories} from './rules.mjs'

const key='radar-v3'
const minute=60000
const initial=()=>({config:defaults,active:false,stats:{pages:0,read:0,checked:0,good:0},cursor:0,history:{},items:[],events:[],status:'Pronto para iniciar as buscas.',next:0})
const summary=({history,lock,...s})=>({...s,running:lock>Date.now()})
const note=(s,text)=>{s.status=text;s.events=[{at:Date.now(),text},...s.events].slice(0,40)}
function filters(input){
 const c={...defaults}
 for(const [k,v] of Object.entries(c)){
 if(k==='channel')continue
 const value=input?.[k]
 if(typeof value!==typeof v||typeof value==='string'&&value.length>1200)throw Error('Confira os filtros.')
 c[k]=value
 }
 validate(c)
 if(![c.pages,c.minimum,c.reviews].every(Number.isInteger))throw Error('Confira os números.')
 return c
}
class Blocked extends Error{}
async function page(url,detail,signal){
 const u=new URL(url)
 const allowed=detail?['www.mercadolivre.com.br','produto.mercadolivre.com.br']:['lista.mercadolivre.com.br','www.mercadolivre.com.br']
 if(u.protocol!=='https:'||u.port||u.username||u.password||!allowed.includes(u.hostname))throw new Blocked('Endereço fora do Mercado Livre.')
 const r=await fetch(u,{signal,redirect:'manual',headers:{Accept:'text/html','Accept-Language':'pt-BR'}})
 if([401,403,429].includes(r.status))throw new Blocked('O Mercado Livre restringiu a consulta pública (HTTP '+r.status+').')
 if(r.status>=300&&r.status<400){
 const target=new URL(r.headers.get('location')||'/',u)
 if(/login|authwall|challenge|registration|account-verification/.test(target.pathname))throw new Blocked('O Mercado Livre exigiu login ou verificação do servidor.')
 throw Error('redirecionamento')
 }
 if(!r.ok)throw Error('HTTP '+r.status)
 const parts=[];let size=0
 for await(const buf of r.body){
 size+=buf.length
 if(size>6500000)throw Error('resposta grande')
 parts.push(buf)
 }
 const {document}=parseHTML(Buffer.concat(parts).toString('utf8'))
 const parsed=readMarket(document,u,detail)
 if(parsed.blocked)throw new Blocked('Mercado Livre · '+parsed.signal+'.')
 return parsed
}
async function scan(s,signal){
 const list=jobs(s.config), job=list[s.cursor%list.length]
 const term=job.term
 let url=job.url,read=0,checked=0,good=0,pages=0
 const seen=new Set(), rows=[]
 s.cursor=(s.cursor+1)%list.length
 while(url&&pages<s.config.pages&&!seen.has(url)&&!signal.aborted){
 seen.add(url)
 const data=await page(url,false,signal)
 pages++;s.stats.pages++
 read+=data.rows.length;s.stats.read+=data.rows.length
 const relevant=data.rows.filter(p=>categories(p.title,s.config).length&&p.url.length<1500)
 rows.push(...relevant)
 record(s.history,relevant,Date.now())
 url=data.next
 }
 const now=Date.now()
 s.items=s.items.filter(p=>now-p.at<86400000&&!rows.some(r=>r.id===p.id))
 for(const p of ranked(rows,s.config,s.history,{},now).slice(0,3)){
 if(signal.aborted)break
 s.stats.checked++;checked++
 const d=await page(p.url,true,signal)
 if(detailOK(p,d,s.config)&&d.title&&d.title.trim()===p.title.trim()){
 good++;s.stats.good++
 s.items.unshift({...p,...d,at:now,term})
 }
 }
 s.items=s.items.slice(0,30)
 if(!read)note(s,term+' · '+pages+' página(s) consultada(s), nenhum preço legível na resposta pública.')
 else note(s,term+' · Preços lidos: '+read+' · Conferidos: '+checked+' · Aprovados: '+good)
}
export async function handle(action,input,store=getStore({name:'general-rato-cloud',consistency:'strong'})){
 const result=await store.getWithMetadata(key,{type:'json'})
 const s=result?.data||initial()
 if(action==='status')return summary(s)
 const now=Date.now()
 if(action==='tick'&&(!s.active||s.next>now||s.lock>now))return summary(s)
 const save=async(tag)=>{
 const write=await store.setJSON(key,s,tag?{onlyIfMatch:tag}:{onlyIfNew:true})
 if(!write.modified)throw Error('Outro comando foi registrado. Atualize a página.')
 return write.etag
 }
 if(action==='pause'||action==='save'){
 if(action==='save'){s.config=filters(input);s.cursor=0;s.stats=initial().stats;s.items=[]}
 s.active=false;s.lock=0;s.next=0
 note(s,action==='pause'?'Buscas pausadas.':'Filtros salvos. Inicie as buscas.')
 await save(result?.etag)
 return summary(s)
 }
 if(!['start','tick'].includes(action))throw Error('Comando inválido.')
 if(s.lock>now||s.active&&action==='start')return summary(s)
 if(s.retry>now)throw Error('O Mercado Livre limitou o acesso. Aguarde o horário indicado.')
 s.active=true;s.lock=now+60000;s.next=(Math.floor(now/(15*minute))+1)*15*minute
 s.status='Consultando '+jobs(s.config)[s.cursor]?.term+' no Mercado Livre…'
 const lockTag=await save(result?.etag)
 if(!lockTag)throw Error('Falha ao confirmar a execução.')
 try{await scan(s,AbortSignal.timeout(15500))}
 catch(e){
 if(e instanceof Blocked){
 s.active=false;s.next=0;s.retry=Date.now()+30*minute
 note(s,e.message+' Buscas pausadas para respeitar o aviso do site.')
 }else note(s,'Não foi possível concluir a leitura pública. '+(/^(HTTP \d+|redirecionamento|resposta grande)$/.test(e.message)?e.message+'. ':'')+'Nova tentativa no próximo horário.')
 }
 s.lock=0
 try{await save(lockTag)}catch(e){
 const latest=await store.get(key,{type:'json'})
 if(latest&&!latest.active)return summary(latest)
 throw e
 }
 return summary(s)
}
