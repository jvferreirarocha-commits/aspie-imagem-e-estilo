if(isOverdue){
 const main=document.querySelector('main')
 const support=document.querySelector('#support')
 const renewal=new URL(support.href)
 // Só 'vencida' é atraso de mensalidade; pendente, suspensa e cancelada têm texto próprio.
 const motivo=aspieSessao.semAcesso(aspieSessao.pessoa())
 const atraso=motivo==='vencida'
 renewal.searchParams.set('text',atraso?'Olá, ASPIE! Gostaria de renovar minha assinatura e regularizar a mensalidade em atraso. Podem me enviar o link de pagamento?':'Olá, ASPIE! Estou sem acesso à área da associada e gostaria de entender minha situação.')
 // Keep the portal frame visible, but remove all navigation for this demo state.
 for(const region of document.querySelectorAll('header,nav')){
  region.inert=true
  for(const link of region.querySelectorAll('a'))link.removeAttribute('href')
  for(const button of region.querySelectorAll('button'))button.disabled=true
 }
 for(const dialog of document.querySelectorAll('dialog'))dialog.remove()
 main.replaceChildren()
 main.setAttribute('aria-labelledby','renew-title')
 main.innerHTML=`
  <section class="renew">
   <div class="renew-art" aria-hidden="true">
    <div class="renew-card">
     <img src="../assets/aspie.webp" alt="">
     <svg viewBox="0 0 260 158" preserveAspectRatio="none">
      <defs><path id="thread" d="M-30 142 C50 46 136 175 292 8"/></defs>
      ${Array.from({length:18},(_,i)=>'<use href="#thread" transform="translate(0 '+(i*3-25)+') rotate('+(-i*.6)+' 130 79)"/>').join('')}
     </svg>
     <span>ASPIE &nbsp; • &nbsp; ${aspieSessao.numeroFormatado(aspieSessao.pessoa()?.associada?.numero)}</span>
    </div>
    <div class="seal"><svg viewBox="0 0 32 32"><rect x="6" y="14" width="20" height="15" rx="4"/><path d="M10 14V9a6 6 0 0 1 12 0v5M16 20v3"/><circle cx="16" cy="20" r=".85"/></svg></div>
   </div>
   <div class="renew-status"></div>
   <h1 id="renew-title"></h1>
   <p class="renew-copy"></p>
   <a id="renew-link" rel="noreferrer"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>
   <small class="renew-note"></small>
  </section>`
 const renderRenewal=()=>{
  const t=(pt,en,es)=>document.documentElement.lang==='en'?en:document.documentElement.lang==='es'?es:pt
  $('#calendarLink span').textContent=t('Calendário','Calendar','Calendario')
  $('#galleryLink span').textContent=t('Galeria','Gallery','Galería')
  const textos={
   vencida:[t('Mensalidade em atraso','Overdue payment','Mensualidad vencida'),t('Acesso suspenso','Access suspended','Acceso suspendido'),t('Sua mensalidade venceu. Renove a assinatura para voltar a acessar sua agenda, a galeria e os benefícios da ASPIE.','Your payment is overdue. Renew your membership to regain access to your calendar, the gallery and ASPIE benefits.','Tu mensualidad ha vencido. Renueva tu suscripción para recuperar el acceso a tu agenda, la galería y los beneficios de ASPIE.')],
   pendente:[t('Cadastro em análise','Registration pending','Registro pendiente'),t('Acesso ainda não liberado','Access not yet available','Acceso aún no disponible'),t('Seu cadastro aguarda a confirmação do pagamento. Assim que ele for confirmado, o acesso é liberado.','Your registration is waiting for payment confirmation. Access is granted as soon as it is confirmed.','Tu registro espera la confirmación del pago. El acceso se libera en cuanto se confirme.')],
   suspensa:[t('Acesso suspenso','Access suspended','Acceso suspendido'),t('Acesso suspenso','Access suspended','Acceso suspendido'),t('Seu acesso à área da associada está suspenso. Fale com a diretoria da ASPIE para saber o motivo e como regularizar.','Your access to the member area is suspended. Contact the ASPIE board to find out why and how to resolve it.','Tu acceso al área de asociados está suspendido. Habla con la dirección de ASPIE para saber el motivo y cómo regularizarlo.')],
   cancelada:[t('Associação cancelada','Membership cancelled','Asociación cancelada'),t('Associação cancelada','Membership cancelled','Asociación cancelada'),t('Sua associação foi cancelada. Para voltar, fale com a diretoria da ASPIE.','Your membership was cancelled. To rejoin, contact the ASPIE board.','Tu asociación fue cancelada. Para volver, habla con la dirección de ASPIE.')]
  }[motivo]
  $('.renew-status').textContent=textos[0]
  document.title=$('#renew-title').textContent=textos[1]
  document.title+=' | ASPIE'
  $('.renew-copy').textContent=textos[2]
  $('#renew-link span').textContent=atraso?t('Renovar assinatura','Renew membership','Renovar suscripción'):t('Falar com a ASPIE','Contact ASPIE','Hablar con ASPIE')
  $('.renew-note').textContent=atraso?t('Solicite o link de pagamento pelo WhatsApp da ASPIE.','Request a payment link via ASPIE’s WhatsApp.','Solicita el enlace de pago por WhatsApp de ASPIE.'):t('O atendimento é pelo WhatsApp da ASPIE.','Support is available via ASPIE’s WhatsApp.','La atención es por WhatsApp de ASPIE.')
 }
 $('#renew-link').href=renewal.href
 renderRenewal()
 new MutationObserver(renderRenewal).observe(document.documentElement,{attributeFilter:['lang']})
 document.body.classList.add('suspended')
 document.body.hidden=false
}
