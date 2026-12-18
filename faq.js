(()=>{
 const copy={
 'pt-BR':[
 ['Dúvidas comuns','Perguntas','frequentes','Associar-se','Entre em contato','Três participantes conversam em um evento da ASPIE'],
 ['Quais são os benefícios de se associar à ASPIE?','Você participa de encontros online mensais e de grupos de networking no WhatsApp, tem acesso à programação da sua unidade e recebe um cupom de 10% de desconto na Studio Immagine.'],
 ['Como faço para me associar?','Separe os documentos exigidos para a sua modalidade. Clique em “Entrar” no canto superior direito do site e selecione “Cadastre-se”. Preencha seus dados, escolha a modalidade e envie os documentos. Você só receberá o link de pagamento após a aprovação da ASPIE.'],
 ['Como funciona o desconto na Studio Immagine?','Associados recebem um cupom de 10% de desconto na Studio Immagine, que produz materiais para consultoria de imagem e coloração pessoal. O desconto não vence e pode ser usado quantas vezes você quiser. Consulte a seção Benefícios na área do associado.'],
 ['Como são os encontros online?','Uma vez por mês, os associados participam de um encontro online de uma hora. Convidados e palestrantes do setor compartilham técnicas e experiências da prática profissional.'],
 ['A ASPIE realiza eventos presenciais?','Sim. Cada unidade organiza um encontro anual para aproximar os profissionais da região. A ASPIE também promove eventos maiores, como o Congresso ASPIE.'],
 ['Onde consulto o calendário de eventos?','Para saber as datas dos próximos encontros online e presenciais, clique em “Entre em contato” e peça a programação à equipe pelo WhatsApp.'],
 ['Como funciona o networking entre associados?','No grupo de WhatsApp da ASPIE, você pode trocar experiências com outros profissionais, discutir desafios dos atendimentos e encontrar colegas para desenvolver parcerias.'],
 ['Como funcionam as unidades da ASPIE?','As unidades reúnem profissionais de uma mesma região. Cada uma tem seu próprio grupo de WhatsApp e organiza encontros locais. Entre em contato para saber qual unidade atende sua região.']],
 en:[
 ['Common questions','Frequently asked','questions','Join ASPIE','Contact us','Three participants talking at an ASPIE event'],
 ['What are the benefits of joining ASPIE?','Members have access to monthly online sessions, WhatsApp networking groups, local activities and a 10% discount code for Studio Immagine.'],
 ['How do I join?','Gather the required documents. Click “Sign in” at the top right, then select “Cadastre-se” to register. Enter your details, choose your membership category and upload your documents. You will receive a payment link only after ASPIE approves your application.'],
 ['How does the Studio Immagine discount work?','Members receive a 10% discount code for Studio Immagine, a supplier of image consulting and personal color analysis materials. The discount never expires and can be used repeatedly. See Benefits in the member area.'],
 ['What are the online sessions like?','Every month, members meet online for an hour with guest speakers who share techniques and experiences from their work.'],
 ['Does ASPIE hold in-person events?','Yes. Each local unit holds an annual gathering. We also organize larger events such as the ASPIE Congress.'],
 ['Where can I find the event calendar?','Select “Contact us” to request dates for upcoming online and in-person events via WhatsApp.'],
 ['How do members network?','Our WhatsApp group is a place to share experiences, discuss challenges in client work and find colleagues for joint projects.'],
 ['How do local units work?','Each unit connects professionals in the same area through its own WhatsApp group and local events. Contact us to find your nearest unit.']],
 es:[
 ['Dudas comunes','Preguntas','frecuentes','Asociarse','Contáctanos','Tres participantes conversan en un evento de ASPIE'],
 ['¿Qué beneficios tiene asociarse a ASPIE?','Tendrás acceso a encuentros mensuales en línea, grupos de networking en WhatsApp, actividades de tu unidad y un cupón del 10 % de descuento en Studio Immagine.'],
 ['¿Cómo puedo asociarme?','Prepara los documentos requeridos. Haz clic en “Entrar” en la esquina superior derecha y selecciona “Cadastre-se” para registrarte. Completa tus datos, elige la modalidad y envía los documentos. Solo recibirás el enlace de pago después de que ASPIE apruebe tu solicitud.'],
 ['¿Cómo funciona el descuento en Studio Immagine?','Los socios reciben un cupón del 10 % de descuento en Studio Immagine, que fabrica materiales de asesoría de imagen y colorimetría personal. El descuento no caduca y se puede usar tantas veces como quieras. Consulta Beneficios en el área de socios.'],
 ['¿Cómo son los encuentros en línea?','Cada mes, los socios participan en una sesión de una hora con invitados del sector que comparten técnicas y experiencias profesionales.'],
 ['¿ASPIE organiza eventos presenciales?','Sí. Cada unidad organiza un encuentro anual en su zona. También celebramos eventos más grandes, como el Congreso ASPIE.'],
 ['¿Dónde puedo consultar el calendario de eventos?','Pulsa “Contáctanos” para pedir por WhatsApp las fechas de los próximos encuentros en línea y presenciales.'],
 ['¿Cómo puedo conectar con otros socios?','En el grupo de WhatsApp de ASPIE puedes intercambiar experiencias, compartir dudas sobre las consultas y encontrar colegas para colaborar.'],
 ['¿Cómo funcionan las unidades de ASPIE?','Cada unidad reúne a profesionales de la misma zona, tiene su propio grupo de WhatsApp y organiza encuentros locales. Contáctanos para conocer la unidad más cercana.']]
 }
 const root=document.querySelector('#faq')
 const list=root.querySelector('.faq-list')
 const rows=copy['pt-BR'].slice(1).map((_,i)=>{
  const row=document.createElement('div')
  row.className='faq-row'
  row.innerHTML='<button type="button" aria-expanded="false" aria-controls="faq-answer-'+i+'"></button><div class="faq-answer" id="faq-answer-'+i+'" aria-hidden="true"><div><p></p></div></div>'
  list.append(row)
  const button=row.firstElementChild
  button.onclick=()=>{
   const open=button.getAttribute('aria-expanded')==='false'
   rows.forEach(other=>{
    const active=other===row&&open
    other.firstElementChild.setAttribute('aria-expanded',String(active))
    other.lastElementChild.setAttribute('aria-hidden',String(!active))
   })
  }
  return row
 })
 function render(){
  const [labels,...items]=copy[document.documentElement.lang]||copy['pt-BR']
  ;['.eyebrow','h2 span','h2 em','.faq-cta .join-link','.faq-cta a:last-child'].forEach((s,i)=>root.querySelector(s).textContent=labels[i])
  root.querySelector('img').alt=labels[5]
  rows.forEach((r,i)=>{
   r.firstElementChild.textContent=items[i][0]
   r.querySelector('p').textContent=items[i][1]
  })
 }
 render()
 new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']})
})()
