from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 t=b.new_page()
 def route(r):
  key=r.request.url.split('/')[-1] or 'index.html'
  if key=='radar':
   r.fulfill(json={'config':{'channel':'General Rato','info':True,'paper':True,'tech':'mouse','office':'lápis','minimum':20,'maximum':300,'rating':4.5,'reviews':10,'opening':'ATENÇÃO, TROPA!','operation':'OPERAÇÃO PREÇO BAIXO','closing':'Dispensados, soldados!'},'active':r.request.method=='POST' and r.request.post_data_json['action']=='start','stats':{'pages':0,'read':0,'checked':0,'good':0},'items':[],'events':[]})
  else:r.fulfill(path=Path('site')/key)
 t.route('**/*',route)
 t.on('pageerror',lambda e:print(e))
 t.set_default_timeout(2600)
 t.goto('https://local.test/')
 t.click('#runCloud')
 t.wait_for_function('document.querySelector("#state").innerText.includes("Monitorando")')
 t.click('#pauseCloud')
 t.wait_for_function('document.querySelector("#state").innerText.includes("pausadas")')
 for w in (390,1280):
  t.set_viewport_size({'width':w,'height':800})
  for i in range(4):
   t.locator('[data-tab]').nth(i).click()
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 t.locator('[data-tab]').first.click()
 def card(id,title,amount):
  return f'<li class="poly-card"><a href="https://www.mercadolivre.com.br/p/MLB{id}?tracking=456" class="poly-component__title">{title}</a><s><span class="andes-money-amount__fraction">500</span></s><div class="poly-price__current"><span class="andes-money-amount__fraction">{amount}</span></div><span class="poly-reviews__rating">4.8</span><span class="poly-reviews__total">(110)</span></li>'
 html='<ul>'+card(100,'Mouse USB',49)*2+card(101,'Notebook Intel Core',200)+card(102,'Teclado',301)+card(103,'Caderno',30)+'</ul>'
 source=b.new_page()
 source.set_content(html)
 source.keyboard.press('Control+a')
 source.keyboard.press('Control+c')
 t.bring_to_front()
 t.locator('#pasteResults').press('Control+v')
 print(t.inner_text('#batchStatus'))
 assert t.locator('#batchList article').count()==2
 t.locator('#batchList button').first.click()
 assert 'tracking' not in t.input_value('#productCode')
 t.fill('#affiliate','https://meli.la/test')
 assert 'ATENÇÃO, TROPA!' in t.inner_text('#preview')
 print('UI OK')
 b.close()
