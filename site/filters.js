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
