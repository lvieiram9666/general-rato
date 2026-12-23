// Esta função é injetada isoladamente, sem acesso às variáveis do painel.
function readMarket(detail){
 const one=(scope,selector)=>scope?.querySelector(selector)
 const txt=node=>(node?.textContent||'').trim().replace(/\s+/g,' ')
 const get=(scope,selector)=>txt(one(scope,selector))
 const money=node=>{
 if(!node)return 0
 const whole=get(node,'.andes-money-amount__fraction').replace(/\./g,'')
 const cents=get(node,'.andes-money-amount__cents')||'00'
 if(/^\d+$/.test(whole)&&/^\d{1,2}$/.test(cents))return Number(whole)*100+Number(cents.padEnd(2,'0'))
 const label=node.getAttribute('aria-label')||''
 const named=label.match(/^(\d[\d.]*)\s*rea(?:l|is)(?:\s+e\s+(\d{1,2})\s+centavos?)?$/i)
 if(named)return Number(named[1].replaceAll('.',''))*100+Number(named[2]||0)
 const value=txt(node).replace(/\s+/g,' ')
 const match=value.match(/^R\$\s*(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{2}))?(?:\s+no pix)?$/i)
 if(match)return Number(match[1].replaceAll('.',''))*100+Number(match[2]||0)
 return 0
 }
 function prices(scope){
 const previous='s,del,.andes-money-amount--previous,[class*="price--original"],[class*="price__previous"]'
 const excluded='.poly-price__installments,.ui-pdp-price__subtitles,[class*="installment"],[class*="shipping"],[class*="coupon"],[class*="price__unit"],[class*="per-unit"],[class*="price-per-unit"],[class*="price__discount"]'
 const candidates='.andes-money-amount,[aria-label*=" reais"],[itemprop="price"],[data-testid="price"],.price-tag-fraction,.poly-price__current,.ui-pdp-price__second-line'
 let now=0,old=0
 const main=one(scope,'.poly-price__current,.ui-pdp-price__second-line,.ui-search-price__second-line')
 const amounts=[...(main?[main,...main.querySelectorAll(candidates)]:[]),...scope.querySelectorAll(candidates+',s,del')]
 for(const node of amounts){
 if(node.closest(excluded)||!rendered(node))continue
 const val=money(node)
 if(!Number.isSafeInteger(val)||val<=0)continue
 if(node.closest(previous))old=old||val
 else now=now||val
 }
 return {now,old}
 }
 const itemId=u=>{
 const path=u.pathname.match(/\bMLBU?-?\d+(?![a-z0-9])/i)?.[0]
 const wid=u.searchParams?.get('wid')||new URLSearchParams((u.hash||'').slice(1)).get('wid')
 return (path||(/^MLB-?\d+$/i.test(wid||'')?wid:null))?.replace('-','').toUpperCase()
 }
 const score=scope=>{
 const rating=Number(get(scope,'.poly-reviews__rating,.ui-pdp-review__rating,.ui-search-reviews__rating-number').replace(',','.'))||0
 const n=get(scope,'.poly-reviews__total,.ui-pdp-review__amount,.ui-search-reviews__amount')
 const reviews=Number(n.replace(/\./g,'').match(/\d+/)?.[0]||0)
 return {rating,reviews}
 }
 // Um componente de segurança carregado pelo site não é uma solicitação de ação.
 const fold=v=>(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const rendered=e=>{
 if(!e?.getClientRects().length)return false
 for(let a=e;a;a=a.parentElement){
 const css=getComputedStyle(a)
 if(css.display==='none'||css.visibility==='hidden'||Number(css.opacity)===0)return false
 }
 return true
 }
 const path=location.pathname
 const block=(reason,signal)=>({blocked:true,reason,signal})
 const cards=[...new Set([...document.querySelectorAll('.poly-card,.ui-search-result,.ui-search-layout__item,[data-testid="result-item"],article.product-card')].filter(c=>!c.querySelector('.poly-card,.ui-search-result')))]
 if(!cards.length&&!detail){
 for(const a of document.querySelectorAll('a[href*="/p/MLB"],a[href*="/up/MLB"],a[href*="/MLB-"]')){
 const parent=a.closest('article,li,[class*="product-card"]')
 if(parent&&!cards.includes(parent))cards.push(parent)
 }
 }
 const hasPrices=detail?rendered(one(document,'.ui-pdp-price .andes-money-amount__fraction,[data-testid="price-part"] .andes-money-amount__fraction')):
 cards.some(c=>rendered(one(c,'.andes-money-amount__fraction'))&&one(c,'a[href]'))
 const alerts=[...document.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"],[role="alert"],h1,h2,form[action*="challenge"]')].filter(rendered)
 const text=fold([document.title,...alerts.map(e=>e.innerText),...(hasPrices?[]:[document.body?.innerText?.slice(0,3000)])].join(' '))
 if(/para continuar,? acesse\s+sua conta/.test(text))return block('login','o site exige login')
 if(/(?:^|\/)(?:login|authwall|registration)(?:\/|$)/i.test(path)||/digite seu e-mail ou telefone para iniciar sessao|entre na sua conta para continuar/.test(text))return block('login','login')
 if(/too many requests|muitas solicitacoes|limite de requisicoes|acesso temporariamente|tente novamente mais tarde/.test(text))return block('limit','limite de acesso')
 if(/acesso negado|access denied|acesso bloqueado|trafego incomum/.test(text))return block('denied','acesso negado')
 const challenge=/confirme que voce e humano|verifique (?:se )?(?:que )?voce e humano|nao sou um robo|confirme (?:sua identidade|que voce nao e um robo)|valide sua identidade|complete o captcha|verifique sua identidade/
 if(challenge.test(text))return block('check','pedido visível de verificação')
 const widget=[...document.querySelectorAll('iframe[src*="captcha" i],#captcha,.g-recaptcha,.h-captcha')].some(e=>{
 if(e.closest('.grecaptcha-badge')||!rendered(e))return false
 const box=e.getBoundingClientRect()
 if(box.width<120||box.height<55||box.bottom<=0||box.right<=0||box.left>=innerWidth||box.top>=innerHeight)return false
 if(!hasPrices||e.closest('dialog[open],[role="dialog"],[aria-modal="true"]')||challenge.test(fold(e.innerText)))return true
 return e.matches('iframe')&&(!/invisible/i.test(e.src)||/challenge|bframe|checkbox/i.test(e.src+' '+e.title)||box.height>110)
 })
 if(widget)return block('check','verificação visível')
 if(!hasPrices&&/(?:^|\/)(?:captcha|challenge|account-verification|security-check)(?:\/|$)/i.test(path))return block('check','página de segurança')
 if(detail){
 const area=one(document,'.ui-pdp-price,[data-testid="price-part"]')
 const {now,old}=area?prices(area):{now:0,old:0}
 const seller=get(document,'.ui-pdp-seller__header__title,.ui-pdp-seller__header__info-container h3,.ui-pdp-seller__name,.ui-pdp-seller__header__title-container,.ui-pdp-seller__header__title-container h3')||get(document,'.ui-pdp-seller__link-trigger')
 const shop=[...document.querySelectorAll('.ui-pdp-seller,.ui-pdp-seller__reputation,.ui-pdp-seller__reputation-info,.ui-pdp-seller__status-info,.ui-pdp-seller__reputation-title')].map(txt).join(' ')
 const leader=/não (?:é |e )?(?:um )?mercado\s*l[ií]der/i.test(shop)?null:shop.match(/Mercado\s*L[ií]der(?:\s*(?:Platinum|Gold))?/i)
 const reputation=leader?.[0]||(/(?:[ée] )?um dos melhores do site|excelente reputa[cç][aã]o/i.test(shop)?'Reputação excelente':'')
 return {id:itemId(location),title:get(document,'h1.ui-pdp-title,h1'),seller:seller.slice(0,120),reputation,now,old,...score(document)}
 }
 const rows=[]
 const diag={cards:cards.length,link:0,id:0,title:0,price:0,discount:0,rated:0,amounts:document.querySelectorAll('.andes-money-amount__fraction').length}
 for(const c of cards){
 const anchors=[...c.querySelectorAll('a[href]')].sort((a,b)=>Number(b.matches('.poly-component__title,.ui-search-link'))-Number(a.matches('.poly-component__title,.ui-search-link')))
 let url,id
 for(const a of anchors){
 let u
 try{u=new URL(a.href)}catch{continue}
 if(u.protocol!=='https:'||!['www.mercadolivre.com.br','produto.mercadolivre.com.br'].includes(u.hostname)||u.username||u.password||u.port)continue
 url=u;id=itemId(u)
 if(id)break
 }
 if(!url){diag.link++;continue}
 if(!id){diag.id++;continue}
 const title=get(c,'.poly-component__title,.ui-search-item__title,h2,h3')||txt(anchors.find(a=>txt(a)))
 if(!title){diag.title++;continue}
 const {now,old}=prices(c)
 if(!now){diag.price++;continue}
 if(old>now)diag.discount++
 const scores=score(c)
 if(scores.rating)diag.rated++
 url.hash=''
 rows.push({id,title:title.slice(0,220),now,old,url:url.href,...scores})
 }
 const next=one(document,'li.andes-pagination__button--next:not(.andes-pagination__button--disabled) a[href],a[rel="next"],a[aria-label="Seguinte"],a[aria-label="Próxima"]')?.href
 return {rows,diag,next:next&&new URL(next).origin==='https://lista.mercadolivre.com.br'?next:'',empty:!!one(document,'.ui-search-rescue,.ui-search-no-results')||/não encontramos resultados/i.test(document.body.innerText)}
}
