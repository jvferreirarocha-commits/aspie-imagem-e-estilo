const partnerClub=(()=>{
 const svg=paths=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`
 const insta=svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.6" r=".55" fill="currentColor"/>')
 const globe=svg('<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M3 9h18M3 15h18"/>')
 const wa=svg('<path d="M3.6 16.5a9.5 9.5 0 1 1 3.8 3.8L2 22z"/><path stroke="none" fill="currentColor" d="M8.2 6.8c.5 0 .9 0 1.1.5l1 2.3c.2.5-.4 1.1-1 1.7a8.2 8.2 0 0 0 3.8 3.3l1.1-1.3q.2-.3.7-.1l2.3 1.1c.6.3.3 1.5-.1 2.1-1 1.5-3.1 1.4-5.7 0C8.8 15 5 10.8 6.8 7.9q.6-1.1 1.4-1.1Z"/>')
 const mail=svg('<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3 6 9 7 9-7"/>')
 const pin=svg('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>')
  const about=Array.of('Fundada em 2009 por Luciana Ulrich, a Studio Immagine é pioneira no Brasil em consultoria de imagem com foco em coloração pessoal.', 'Founded in 2009 by Luciana Ulrich, Studio Immagine pioneered image consulting with a focus on personal color analysis in Brazil.', 'Fundada en 2009 por Luciana Ulrich, Studio Immagine es pionera en Brasil en asesoría de imagen con enfoque en colorimetría personal.')
  const more=Array.of('A escola já formou mais de 6 mil profissionais no Brasil e no exterior. Também oferece consultorias, mentorias e palestras, cria materiais de coloração e conecta consultoras pelo mapa de indicações do aplicativo Colormais.', 'The school has trained over 6,000 professionals in Brazil and abroad. It also offers consultations, mentoring and talks, develops color analysis tools and connects consultants through the Colormais app’s referral map.', 'La escuela ha formado a más de 6.000 profesionales en Brasil y en el extranjero. También ofrece consultorías, mentorías y conferencias, crea materiales de colorimetría y conecta a consultoras mediante el mapa de recomendaciones de la aplicación Colormais.')

 const key='aspie:club:v1'
 const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})
 const studio={name:'Studio Immagine',logo:'/plataforma/studio-immagine.webp',texts:about.map((s,i)=>s+'\n\n'+more[i]),address:'Rua Ouro Branco, 160 e 168\nJardim Paulista, São Paulo – SP',instagram:'@studioimmagine.br',site:'https://studioimmagine.com.br/',whatsapp:'+55 11 91593-1584',email:'falecom@studioimmagine.com.br',discount:10,code:'',expires:'',usage:'unlimited',notify:false}
 function load(){
  return JSON.parse(localStorage.getItem(key)||'null')??[{id:'studio',live:studio}]
 }
 const expired=x=>!!x.expires&&x.expires<today()
 const active=()=>load().map(r=>r.live).filter(x=>x&&!expired(x))
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 function contact(k,value){
  const v=value.trim()
  if(!v)return ''
  if(k==='email')return /^[^@\s?&#]+@[^@\s?&#]+\.[^@\s?&#]+$/.test(v)?'mailto:'+v:''
  if(k==='whatsapp'){
   let n=v.replace(/\D/g,'')
   if(!v.startsWith('+')&&[10,11].includes(n.length))n='55'+n
   return /^[+()\s.0-9-]+$/.test(v)&&/^\d{10,15}$/.test(n)?'https://wa.me/'+n:''
  }
  if(k==='instagram'){
   const name=v.replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i,'').replace(/^@/,'').replace(/\/$/,'')
   return /^(?!.*\.\.)[a-zA-Z0-9_][a-zA-Z0-9_.]{0,29}$/.test(name)&&!name.endsWith('.')?'https://www.instagram.com/'+name+'/':''
  }
  try{
   const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v)
   if(['https:','http:'].includes(u.protocol)&&u.hostname.includes('.')&&!u.username&&!u.password)return u.href
  }catch{}
  return ''
 }
 // Logo enviado pelo painel (link do próprio site, /api/...), o da Studio Immagine ou a prévia do painel (data:).
 function logoSeguro(v){
  if(v==='/plataforma/studio-immagine.webp')return '../plataforma/studio-immagine.webp'
  if(/^data:image\/(webp|png|jpeg);base64,/.test(v))return v
  try{const u=new URL(v,location.href);if(u.origin===location.origin&&u.pathname.startsWith('/api/'))return u.href}catch{}
  return ''
 }
 // usar(x): na área da associada, resgata o benefício na API e devolve {code}. Sem ele (prévia do painel), mostra o código direto.
 function voucher(x,lang=0,usar){
  const t=(...a)=>a[lang],el=document.createElement('article')
  el.className='voucher'
  const links=[['instagram','Instagram',insta],['site',t('Site','Website','Sitio web'),globe],['whatsapp','WhatsApp',wa],['email','E-mail',mail]].map(([k,label,icon])=>{
   const href=contact(k,x[k])
   if(!href)return ''
   const title=escape(label+' · '+x[k])
   return `<a href="${escape(href)}" title="${title}" aria-label="${title}" ${k==='email'?'':'target="_blank" rel="noopener noreferrer"'}>${icon}</a>`
  }).join('')
  const terms=x.usage==='once'?t('Uso único','Single use','Un solo uso'):t('Uso ilimitado','Unlimited use','Uso ilimitado')
  const expiry=x.expires?t('Até ','Until ','Hasta ')+x.expires.split('-').reverse().join('/'):t('Sem vencimento','No expiration','Sin vencimiento')
  const logo=x.logo?logoSeguro(x.logo):''
  // Sem código, o resgate só aparece antes do primeiro: cada clique contaria mais um uso (e o uso único daria 409).
  const acao=x.code?'copiar':x.resgatado?'resgatado':usar?'resgatar':''
  const mostre=t('Benefício ativado. Mostre esta tela à parceira para usar o desconto.','Benefit activated. Show this screen to the partner to get the discount.','Beneficio activado. Muestra esta pantalla al aliado para usar el descuento.')
  el.innerHTML=`<div class="voucher-body">
   <div class="voucher-brand">${logo?'<img alt="" src="'+escape(logo)+'">':'<span class="voucher-initial">'+escape(x.name.trim().slice(0,1).toUpperCase()||'A')+'</span>'}
    <div><span class="eyebrow">${t('Parceira ASPIE','ASPIE partner','Empresa asociada a ASPIE')}</span><h2 class="voucher-name">${escape(x.name||t('Nome da empresa','Partner name','Nombre de la empresa'))}</h2></div>
   </div>
   ${(x.texts[lang]||x.texts[0]||'').split(/\n+/).filter(Boolean).map(s=>'<p>'+escape(s)+'</p>').join('')}
   ${x.address||links?'<div class="voucher-footer">'+(x.address?'<address>'+pin+'<span>'+escape(x.address)+'</span></address>':'')+'<div class="voucher-links">'+links+'</div></div>':''}
  </div>
  <div class="voucher-stub">
     <svg class="voucher-art" viewBox="0 0 420 520" preserveAspectRatio="none" aria-hidden="true">${Array.from({length:19},(_,i)=>`<path d="M-40 ${165+i*6} Q180 ${175+i*11} 480 ${-215+i*13} M-40 ${570+i*10} Q225 ${315+i*6} 470 ${364+i*5}"/>`).join('')}</svg>

   <span class="eyebrow">${t('Exclusivo para associados','Members only','Exclusivo para socios')}</span>
   <div class="voucher-value"><strong>${escape(x.discount||'—')}<span>%</span></strong>${t('de desconto','off','de descuento')}</div>
   <div class="voucher-terms">${terms} <span>·</span> ${expiry}</div>
   ${acao==='copiar'?'<button class="voucher-copy" type="button"><b>'+escape(x.code)+'</b><span>'+t('Copiar','Copy','Copiar')+'</span></button>':acao==='resgatar'?'<button class="voucher-use voucher-copy" type="button"><b>'+t('Usar benefício','Use benefit','Usar beneficio')+'</b><span>'+t('Ver código','Show code','Ver código')+'</span></button>':''}
   <p role="status" tabindex="-1">${acao==='resgatado'?mostre:''}</p>
  </div>`
  const copy=el.querySelector('.voucher-copy')
  if(copy)copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(x.code);copy.lastChild.textContent=t('Copiado!','Copied!','¡Copiado!')}
   catch{prompt(t('Copie o código','Copy code','Copia el código'),x.code)}
  }
  const use=el.querySelector('.voucher-use')
  if(use)use.onclick=async()=>{
   use.disabled=true
   try{
    const r=await usar(x)
    const novo=voucher({...x,code:r.code,resgatado:true},lang,usar)
    el.replaceWith(novo)
    const status=novo.querySelector('[role=status]')
    if(r.code)status.textContent=t('Código liberado.','Code unlocked.','Código liberado.')
    ;(novo.querySelector('.voucher-copy')||status).focus()
   }catch(erro){
    use.disabled=false
    el.querySelector('[role=status]').textContent=erro.message
   }
  }
  return el
 }
 return {key,load,expired,active,voucher,contact,today,logoSeguro}
})()

// Benefícios vigentes da API (/api/beneficios); o resgate conta o uso e libera o código.
function setupBenefits({q,t}){
 const link=q('#benefitsLink'),root=q('#benefits')
 link.onclick=()=>{if(mobile.matches)sidebar(false)}
 let lista=[],carregando=true,falha=''
 async function carregar(){
  try{lista=(await aspieApi.get('/api/beneficios')).data.map(aspieConteudo.beneficio);falha=''}
  catch(erro){falha=erro.message}
  carregando=false
  if(location.hash==='#beneficios')route()
 }
 async function usar(x){
  const r=await aspieApi.post('/api/beneficios/'+x.id+'/resgatar')
  lista=lista.map(b=>b.id===x.id?{...b,code:r.data.code,resgatado:true,usos:r.data.usos}:b)
  return r.data
 }
 function mensagem(texto,papel){
  const p=document.createElement('p');p.setAttribute('role',papel);p.textContent=texto
  return p
 }
 function route(){
  const name=t('Benefícios','Benefits','Beneficios'),on=location.hash==='#beneficios'
  link.querySelector('span').textContent=name
  link.setAttribute('aria-current',on?'page':'false')
  root.hidden=!on
  if(!on)return false
  if(carregando)root.replaceChildren(mensagem(t('Carregando benefícios…','Loading benefits…','Cargando beneficios…'),'status'))
  else if(falha)root.replaceChildren(mensagem(falha,'alert'))
  else if(!lista.length)root.replaceChildren(mensagem(t('Nenhum benefício disponível no momento.','No benefits available yet.','No hay beneficios disponibles.'),'status'))
  else root.replaceChildren(...lista.map(x=>partnerClub.voucher(x,t(0,1,2),usar)))
  return true
 }
 const recente=x=>x.published&&Date.now()-Date.parse(x.published)<30*864e5
 q('#bell').addEventListener('click',()=>queueMicrotask(()=>{
  if(localStorage.getItem('aspie-demo-alert-30')==='0')return
  const notices=q('#notifications>p')
  notices.querySelectorAll('[data-partner]').forEach(a=>a.remove())
  for(const x of lista.filter(recente).sort((a,b)=>Date.parse(a.published)-Date.parse(b.published)).slice(-3)){
   if(!notices.querySelector('a'))notices.replaceChildren()
   const a=document.createElement('a');a.href='#beneficios';a.dataset.partner='1'
   a.textContent=t('Nova parceria · ','New partner · ','Nueva alianza · ')+x.name
   a.onclick=closePanel;notices.prepend(a)
  }
 }))
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&location.hash==='#beneficios')carregar()})
 carregar()
 return route
}
