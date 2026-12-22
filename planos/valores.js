// Planos e valores: preços das modalidades de GET /api/publico/configuracoes (nada fixo no código).
const aspieValores=(()=>{
 // Cartão "Estudante ou Afiliado" junta duas modalidades: mostra o menor preço entre as que cobram.
 const CARTOES={effective:['efetivo'],student:['estudante','afiliado']}
 function precoCartao(modalidades,plano){
  const lista=(modalidades||[]).filter(m=>m.cobra&&(CARTOES[plano]||[]).includes(m.slug))
  if(!lista.length)return null
  return {annual:Math.min(...lista.map(m=>m.precoAnual)),monthly:Math.min(...lista.map(m=>m.precoMensal))}
 }
 // Link "Associar-se": abre o cadastro já com a modalidade (quando o cartão é de uma só) e a forma de pagamento.
 function linkCadastro(plano,recorrente){
  const slugs=CARTOES[plano]||[]
  const p=new URLSearchParams()
  if(slugs.length===1)p.set('modalidade',slugs[0])
  p.set('plano',recorrente?'recorrente':'anual')
  return '../cadastro/?'+p
 }
 const publico={precoCartao,linkCadastro}
 if(typeof document!=='object')return publico
 const section=document.querySelector('#valores')
 const controls=section.querySelectorAll('.billing button')
 const cards=section.querySelectorAll('.price-card')
 let modalidades=null,falhou=false
 const translations={
  'pt-BR':{
   heading:['Planos e valores','Invista no seu','crescimento profissional.'],
   billing:['Forma de pagamento','Anual','Recorrente'],
   titles:['Estudante ou Afiliado','Membro Efetivo'],
   annual:'Pagamento anual no cartão',total:'Total em 12 meses',join:'Associar-se',loading:'Carregando valores…',error:'Valores indisponíveis no momento. Fale com a ASPIE.',
   benefits:['Aulas online e acesso às revistas','Encontros online mensais com convidados','Congressos e Experiência ASPIE','Networking e grupos de WhatsApp','Descontos exclusivos com marcas parceiras do Clube de Benefícios'],
   note:'Valor reduzido para estudantes e profissionais de áreas relacionadas à imagem e ao estilo.',
   soon:'Em breve',cert:'Certificação e indicação como consultor certificado no site da ASPIE',excluded:'Não inclui certificação nem indicação no site da ASPIE',terms:'Consulte as condições de inscrição e os valores de cada evento presencial.',detail:'O programa de certificação está em desenvolvimento e será exclusivo para membros efetivos.'
  },
  es:{
   heading:['Planes y precios','Invierte en tu','crecimiento profesional.'],
   billing:['Forma de pago','Anual','Recurrente'],
   titles:['Estudiante o Afiliado','Miembro Efectivo'],
   annual:'Pago anual con tarjeta',total:'Total en 12 meses',join:'Asociarse',loading:'Cargando precios…',error:'Precios no disponibles en este momento. Contacta a ASPIE.',
   benefits:['Clases en línea y acceso a revistas','Encuentros mensuales en línea con invitados','Congresos y Experiência ASPIE','Networking y grupos de WhatsApp','Descuentos exclusivos con marcas asociadas al Club de Beneficios'],
   note:'Tarifa reducida para estudiantes y profesionales de áreas relacionadas con la imagen y el estilo.',
   soon:'Próximamente',cert:'Certificación y recomendación como consultor certificado en el sitio de ASPIE',excluded:'No incluye certificación ni recomendación en el sitio de ASPIE',terms:'Consulta las condiciones de inscripción y los precios de cada evento presencial.',detail:'El programa de certificación está en desarrollo y será exclusivo para miembros efectivos.'
  },
  en:{
   heading:['Plans and pricing','Invest in your','professional growth.'],
   billing:['Payment schedule','Annual','Recurring'],
   titles:['Student or Affiliate','Full Member'],
   annual:'Annual card payment',total:'12-month total',join:'Join ASPIE',loading:'Loading prices…',error:'Prices are unavailable right now. Please contact ASPIE.',
   benefits:['Online classes and magazine access','Monthly online sessions with guest speakers','Conferences and Experiência ASPIE events','Networking and WhatsApp groups','Exclusive discounts from Benefits Club partners'],
   note:'Reduced rate for students and professionals in fields related to image and style.',
   soon:'Coming soon',cert:'Certification and a listing as a certified consultant on the ASPIE website',excluded:'Certification and a listing on the ASPIE website are not included',terms:'Check registration terms and fees for each in-person event.',detail:'The certification program is in development and will be exclusive to full members.'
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
  cards.forEach(card=>{
   const effective=card.dataset.plan==='effective'
   const i=effective?1:0
   const price=precoCartao(modalidades,card.dataset.plan)
   card.querySelector('h3').textContent=t.titles[i]
   card.querySelector('.price-info span').textContent=price?(recurring?'12× R$':'R$'):''
   card.querySelector('strong').textContent=price?money(recurring?price.monthly:price.annual):'—'
   card.querySelector('small').textContent=!price?(falhou||modalidades?t.error:t.loading):recurring?t.total+' · R$ '+money(12*price.monthly):t.annual
   card.querySelector('.join-link').href=linkCadastro(card.dataset.plan,recurring)
   const cert=document.createElement('li')
   cert.className=effective?'certIncluded':'certExcluded'
   cert.textContent=effective?t.cert:t.excluded
   if(effective){
    const badge=document.createElement('b')
    badge.textContent=t.soon
    cert.append(' ',badge)
   }
   card.querySelector('ul').replaceChildren(cert,...t.benefits.map((item,index)=>{
    const li=document.createElement('li')
    li.textContent=item
    if(index===2){
     const note=document.createElement('small')
     note.textContent=t.terms
     li.append(note)
    }
    return li
   }))
   card.querySelector('.price-extra').textContent=effective?t.detail:t.note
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
 aspieApi.get('/api/publico/configuracoes').then(r=>{
  modalidades=r.data?.modalidades||[]
  // WhatsApp e Instagram da pÃ¡gina vÃªm das mesmas configuraÃ§Ãµes (publico.js).
  if(typeof aspiePublico==='object')aspiePublico.aplicarContatos(r.data?.contato)
 },()=>{falhou=true}).finally(render)
 return publico
})()
if(typeof module==='object')module.exports=aspieValores
