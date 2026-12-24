import {handle} from '../lib/radar.mjs'
import assert from 'node:assert/strict'
let etag=0,data=null
const store={getWithMetadata:async()=>data?{etag:String(etag),data:structuredClone(data)}:null,get:async()=>data,setJSON:async(k,v,opt)=>{
if(opt.onlyIfNew?data:opt.onlyIfMatch!==String(etag))return {modified:false}
data=structuredClone(v)
return {modified:true,etag:String(++etag)}
}}
const amount=v=>'<span class="andes-money-amount"><span class="andes-money-amount__fraction">'+v+'</span></span>'
const costs='<s>'+amount(100)+'</s><span class="poly-price__current">'+amount(49)+'</span><span class="poly-reviews__rating">4.8</span><span class="poly-reviews__total">110</span>'
global.fetch=async u=>new Response('<html><head><title>Mouse</title></head><body>'+(u.host.startsWith('lista.')?'<div class="poly-card"><a class="poly-component__title" href="https://www.mercadolivre.com.br/p/MLB123">Mouse USB</a>'+costs+'</div>':'<h1>Mouse USB</h1><div class="ui-pdp-price">'+costs+'</div><div class="ui-pdp-seller"><span class="ui-pdp-seller__name">Loja</span>MercadoLíder</div>')+'</body></html>')
const run=(act,c)=>handle(act,c,store)
let s=await run('start')
console.log(s.status,s.stats)
assert.equal(s.items.length,1)
assert.equal((await run('tick')).stats.pages,1)
data.next=0
await Promise.allSettled([run('tick'),run('tick')])
assert.equal(data.stats.pages,2)
await run('pause')
assert.equal((await run('tick')).active,false)
await run('save',{...s.config,maximum:25})
assert.equal((await run('start')).stats.good,0)
await run('pause')
global.fetch=async()=>new Response('',{status:403})
assert.equal((await run('start')).active,false)
console.log(data.status)
