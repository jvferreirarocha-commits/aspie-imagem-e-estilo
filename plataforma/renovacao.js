if(isOverdue){
 const main=document.querySelector('main')
 const support=document.querySelector('#support')
 const renewal=new URL(support.href)
 renewal.searchParams.set('text','Olá, ASPIE! Gostaria de renovar minha assinatura e regularizar a mensalidade em atraso. Podem me enviar o link de pagamento?')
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
  $('.renew-status').textContent=t('Mensalidade em atraso','Overdue payment','Mensualidad vencida')
  document.title=$('#renew-title').textContent=t('Acesso suspenso','Access suspended','Acceso suspendido')
  document.title+=' | ASPIE'
  $('.renew-copy').textContent=t('Sua mensalidade venceu. Renove a assinatura para voltar a acessar sua agenda, a galeria e os benefícios da ASPIE.','Your payment is overdue. Renew your membership to regain access to your calendar, the gallery and ASPIE benefits.','Tu mensualidad ha vencido. Renueva tu suscripción para recuperar el acceso a tu agenda, la galería y los beneficios de ASPIE.')
  $('#renew-link span').textContent=t('Renovar assinatura','Renew membership','Renovar suscripción')
  $('.renew-note').textContent=t('Solicite o link de pagamento pelo WhatsApp da ASPIE.','Request a payment link via ASPIE’s WhatsApp.','Solicita el enlace de pago por WhatsApp de ASPIE.')
 }
 $('#renew-link').href=renewal.href
 renderRenewal()
 new MutationObserver(renderRenewal).observe(document.documentElement,{attributeFilter:['lang']})
 document.body.classList.add('suspended')
 document.body.hidden=false
}
