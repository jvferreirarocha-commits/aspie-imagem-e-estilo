(()=>{
 const section=document.querySelector('#valores')
 const controls=section.querySelectorAll('.billing button')
 const cards=section.querySelectorAll('.price-card')
 const prices=[{annual:39990,monthly:3990},{annual:49990,monthly:4990}]
 const translations={
  'pt-BR':{
   heading:['Planos e valores','Invista no seu','crescimento profissional.'],
   billing:['Forma de pagamento','Anual','Recorrente'],
   titles:['Estudante ou Afiliado','Membro Efetivo'],
   annual:'Pagamento anual no cartão',total:'Total em 12 meses',join:'Associar-se',
   benefits:['Aulas online e acesso às revistas','Encontros online mensais com convidados','Participação em eventos presenciais','Networking e grupos de WhatsApp','15% de desconto na Estúdio Imagine'],
   note:'Valor reduzido para estudantes e profissionais de áreas relacionadas à imagem e ao estilo.',
   soon:'Em breve',extra:'Prova de certificação e divulgação de consultores certificados no site da ASPIE.'
  },
  es:{
   heading:['Planes y precios','Invierte en tu','crecimiento profesional.'],
   billing:['Forma de pago','Anual','Recurrente'],
   titles:['Estudiante o Afiliado','Miembro Efectivo'],
   annual:'Pago anual con tarjeta',total:'Total en 12 meses',join:'Asociarse',
   benefits:['Clases en línea y acceso a revistas','Encuentros mensuales en línea con invitados','Participación en eventos presenciales','Networking y grupos de WhatsApp','15 % de descuento en Estúdio Imagine'],
   note:'Tarifa reducida para estudiantes y profesionales de áreas relacionadas con la imagen y el estilo.',
   soon:'Próximamente',extra:'Examen de certificación y publicación de los perfiles de consultores certificados en el sitio web de ASPIE.'
  },
  en:{
   heading:['Plans and pricing','Invest in your','professional growth.'],
   billing:['Payment schedule','Annual','Recurring'],
   titles:['Student or Affiliate','Full Member'],
   annual:'Annual card payment',total:'12-month total',join:'Join ASPIE',
   benefits:['Online classes and magazine access','Monthly online sessions with guest speakers','Participation in in-person events','Networking and WhatsApp groups','15% off at Estúdio Imagine'],
   note:'Reduced rate for students and professionals in fields related to image and style.',
   soon:'Coming soon',extra:'Certification exam and a listing for certified consultants on the ASPIE website.'
  }
 }
 let recurring=false
 function render(){
  const lang=document.documentElement.lang
  const t=translations[lang]||translations['pt-BR']
  const money=cents=>(cents/100).toLocaleString(lang,{minimumFractionDigits:2,maximumFractionDigits:2})
  section.querySelectorAll('.eyebrow,h2 span,h2 em').forEach((el,i)=>el.textContent=t.heading[i])
  section.querySelector('.billing').setAttribute('aria-label',t.billing[0])
  controls.forEach((button,i)=>{
   button.textContent=t.billing[i+1]
   button.setAttribute('aria-pressed',String(i===Number(recurring)))
  })
  cards.forEach((card,i)=>{
   const {annual,monthly}=prices[i]
   card.querySelector('h3').textContent=t.titles[i]
   card.querySelector('.price-info span').textContent=recurring?'12× R$':'R$'
   card.querySelector('strong').textContent=money(recurring?monthly:annual)
   card.querySelector('small').textContent=recurring?t.total+' · R$ '+money(12*monthly):t.annual
   card.querySelector('ul').replaceChildren(...t.benefits.map(item=>{
    const li=document.createElement('li')
    li.textContent=item
    return li
   }))
   const extra=card.querySelector('.price-extra')
   extra.textContent=i?t.extra:t.note
   if(i){
    const badge=document.createElement('b')
    badge.textContent=t.soon
    extra.prepend(badge)
   }
   card.querySelector('.join-link').textContent=t.join
  })
 }
 controls.forEach((button,i)=>button.onclick=()=>{
  if(recurring===Boolean(i))return
  recurring=Boolean(i)
  render()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   cards.forEach(card=>card.querySelector('.price-info').animate([{opacity:.25,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'}))
 })
 new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']})
 render()
})()
