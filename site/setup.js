'use strict'
;(()=>{
 const button=document.getElementById('setup'),apply=document.getElementById('apply'),status=document.getElementById('setupStatus')
 const files=['scan.js','engine.js','filters.js','auto.js','painel.js','painel.html','worker.js','manifest.json']
 const say=text=>{status.textContent=text;status.scrollIntoView({block:'nearest'})}
 const read=async(dir,name)=>{try{return await (await dir.getFileHandle(name)).getFile()}catch(e){if(e.name==='NotFoundError')return null;throw e}}
 const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')
 const write=async(dir,name,bytes)=>{
 const h=await dir.getFileHandle(name,{create:true})
 const stream=await h.createWritable()
 try{await stream.write(bytes);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
 }
 function failure(e){
 if(e.name==='AbortError')return 'Conexão cancelada.'
 if(['NotAllowedError','SecurityError','NoModificationAllowedError'].includes(e.name))return 'O Chrome ou o sistema não permitiu gravar os arquivos. Verifique a pasta e a autorização.'
 return e.message
 }
 async function inspect(dir){
 if(dir.name.toLowerCase()!=='radar')throw Error('Selecione apenas a pasta chamada radar, onde fica o manifest.json.')
 const f=await read(dir,'manifest.json')
 if(!f){
 for await(const name of dir.keys())throw Error('Pasta sem manifesto. Para uma instalação nova, use uma pasta radar vazia.')
 return ''
 }
 if(f.size>16384)throw Error('Manifesto desconhecido.')
 const old=JSON.parse(await f.text())
 if(old.name!=='General Rato • Exército das Ofertas'||old.manifest_version!==3||old.background?.service_worker!=='worker.js'||!/^2\.[4-7]$/.test(old.version))throw Error('Esta pasta não contém uma versão compatível do General Rato (2.4 a 2.7).')
 return old.version
 }
 async function prepare(dir,version){
 const res=await fetch('/extension.json',{cache:'no-store'})
 if(!res.ok)throw Error('Pacote indisponível. Recarregue o site.')
 const data=await res.json()
 const manifest=JSON.parse(data.Files['manifest.json'])
 if(data.Version!=='2.7'||manifest.version!==data.Version||manifest.name!=='General Rato • Exército das Ofertas'||manifest.content_scripts?.[0]?.matches?.[0]!==location.origin+'/*')throw Error('O pacote e o site não correspondem.')
 const updates=new Map(),backups=new Map()
 for(const name of files){
 const content=new TextEncoder().encode(data.Files[name])
 if(!content.length||await hash(content)!==data.Hashes[name])throw Error('Falha na integridade do pacote.')
 updates.set(name,content)
 }
 if(!await read(dir,'general.png')){
 const img=await fetch('/general.png')
 if(!img.ok||!img.headers.get('content-type')?.startsWith('image/png'))throw Error('Logo indisponível.')
 updates.set('general.png',await img.arrayBuffer())
 }
 for(const name of updates.keys()){
 const f=await read(dir,name)
 if(f&&f.size>1000000)throw Error('Arquivo inesperado em radar. A instalação foi interrompida.')
 backups.set(name,f?await f.arrayBuffer():null)
 }
 return async()=>{
 if(await inspect(dir)!==version)throw Error('A pasta mudou. Selecione novamente.')
 const touched=[]
 try{
 for(const name of [...updates.keys()].filter(k=>k!=='manifest.json').concat('manifest.json')){
 const previous=backups.get(name),f=await read(dir,name)
 if(f?(!previous||await hash(await f.arrayBuffer())!==await hash(previous)):previous!==null)throw Error('A pasta foi modificada. Selecione novamente.')
 touched.push(name)
 await write(dir,name,updates.get(name))
 if(await hash(await (await read(dir,name)).arrayBuffer())!==await hash(updates.get(name)))throw Error('Não foi possível verificar a gravação.')
 }
 }catch(e){
 let incomplete=false
 for(const name of touched.reverse()){
 try{const old=backups.get(name)
 if(old)await write(dir,name,old)
 else if(await read(dir,name))await dir.removeEntry(name)
 }catch{incomplete=true}
 }
 if(incomplete)throw Error('Atualização incompleta. Não inicie o robô. Confira a permissão de escrita e tente de novo.')
 throw e
 }
 }
 }
 button.onclick=async()=>{
 document.getElementById('guide').hidden=false
 apply.hidden=true;apply.onclick=null
 if(!window.showDirectoryPicker){say('Abra o site no Chrome para computador.');return}
 button.disabled=true
 try{
 const dir=await window.showDirectoryPicker({mode:'readwrite',id:'general-rato'})
 const version=await inspect(dir)
 say('Conferindo a versão e os arquivos…')
 const install=await prepare(dir,version)
 say((version?'General Rato '+version+' encontrado.':'Pasta radar vazia.')+' Ao confirmar, o site gravará a extensão 2.7 em radar, com acesso ao painel, ao Mercado Livre e ao WhatsApp Web. A instalação não inicia uma nova rodada.')
 apply.textContent=version?'Atualizar o robô para 2.7':'Preparar a pasta radar'
 apply.hidden=false
 apply.onclick=async()=>{
 apply.disabled=button.disabled=true
 try{
 say('Gravando e conferindo os arquivos…')
 await install()
 say(version?'Arquivos atualizados. Em chrome://extensions, clique em Recarregar no General Rato. Depois volte aqui e clique em Verificar novamente.':'Em chrome://extensions, ative o Modo do desenvolvedor e use Carregar sem compactação na pasta radar. Volte aqui e clique em Verificar novamente.')
 }catch(e){say(failure(e))}
 finally{apply.onclick=null;apply.hidden=true;apply.disabled=button.disabled=false}
 }
 }catch(e){say(failure(e))}
 finally{button.disabled=false}
 }
})()
