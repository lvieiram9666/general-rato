import {handle} from '../../lib/radar.mjs'
export default async(req)=>{
 const send=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 const production='https://general-rato.netlify.app'
 if(new URL(req.url).origin!==production)return send({error:'Use o painel de produção.'},403)
 try{
 if(req.method==='GET')return send(await handle('status'))
 if(req.method!=='POST'||req.headers.get('origin')!==production||req.headers.get('x-general-rato')!=='painel'||!req.headers.get('content-type')?.includes('application/json'))return send({error:'Comando não autorizado.'},403)
 const raw=await req.text()
 if(raw.length>9000)return send({error:'Configuração muito grande.'},400)
 const {action,config}=JSON.parse(raw)
 if(!['start','pause','save'].includes(action))return send({error:'Comando desconhecido.'},400)
 return send(await handle(action,config))
 }catch(e){
 console.error('radar',e.name,e.message.slice(0,90))
 return send({error:/^(Confira|Escolha|Use frases|Outro comando|O Mercado Livre limitou)/.test(e.message)?e.message:'Erro ao acessar o radar no servidor. Tente novamente.'},500)
 }
}
