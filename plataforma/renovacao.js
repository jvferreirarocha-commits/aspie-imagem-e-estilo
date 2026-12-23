if(isOverdue){
 const main=document.querySelector('main')
 const support=document.querySelector('#support')
 const renewal=new URL(support.href)
 // Vencida e suspensa por atraso voltam pagando; pendente, suspensa por outro motivo e cancelada têm texto próprio.
 // A sessão (/api/auth/eu) traz a situação e suspensaPor; a cobrança vem da API logo abaixo.
 const associada=aspieSessao.pessoa()?.associada
 const motivo=aspieConta.motivo(associada?.situacao,associada?.suspensaPor)
 let cobranca=null,podeRenovar=false,incompleto=false,cupom=null
 const t=(pt,en,es)=>document.documentElement.lang==='en'?en:document.documentElement.lang==='es'?es:pt
 const atraso=()=>aspieConta.podePagar(motivo)
 const whatsapp=()=>{
  renewal.searchParams.set('text',atraso()?'Olá, ASPIE! Gostaria de renovar minha assinatura e regularizar a mensalidade em atraso. Podem me enviar o link de pagamento?':'Olá, ASPIE! Estou sem acesso à área da associada e gostaria de entender minha situação.')
  return renewal.href
 }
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
   <p class="renew-charge" hidden></p>
   <div class="renew-coupon" hidden></div>
   <a id="renew-link" rel="noreferrer"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>
   <small class="renew-note" role="status"></small>
  </section>`
 const renderRenewal=()=>{
  $('#calendarLink span').textContent=t('Calendário','Calendar','Calendario')
  $('#galleryLink span').textContent=t('Galeria','Gallery','Galería')
  const vencida=[t('Mensalidade em atraso','Overdue payment','Mensualidad vencida'),t('Acesso suspenso','Access suspended','Acceso suspendido'),t('Sua mensalidade venceu. Renove a assinatura para voltar a acessar sua agenda, a galeria e os benefícios da ASPIE.','Your payment is overdue. Renew your membership to regain access to your calendar, the gallery and ASPIE benefits.','Tu mensualidad ha vencido. Renueva tu suscripción para recuperar el acceso a tu agenda, la galería y los beneficios de ASPIE.')]
  const textos={
   vencida,
   atraso:[vencida[0],vencida[1],t('Seu acesso foi suspenso por falta de pagamento. Assim que o pagamento for confirmado, o acesso volta sozinho.','Your access was suspended for non-payment. As soon as the payment is confirmed, access is restored automatically.','Tu acceso fue suspendido por falta de pago. En cuanto se confirme el pago, el acceso vuelve solo.')],
   pendente:[t('Cadastro em análise','Registration pending','Registro pendiente'),t('Acesso ainda não liberado','Access not yet available','Acceso aún no disponible'),t('Seu cadastro aguarda a confirmação do pagamento. Assim que ele for confirmado, o acesso é liberado.','Your registration is waiting for payment confirmation. Access is granted as soon as it is confirmed.','Tu registro espera la confirmación del pago. El acceso se libera en cuanto se confirme.')],
   suspensa:[t('Acesso suspenso','Access suspended','Acceso suspendido'),t('Acesso suspenso','Access suspended','Acceso suspendido'),t('Seu acesso à área da associada está suspenso. Fale com a diretoria da ASPIE para saber o motivo e como regularizar.','Your access to the member area is suspended. Contact the ASPIE board to find out why and how to resolve it.','Tu acceso al área de asociados está suspendido. Habla con la dirección de ASPIE para saber el motivo y cómo regularizarlo.')],
   cancelada:[t('Associação cancelada','Membership cancelled','Asociación cancelada'),t('Associação cancelada','Membership cancelled','Asociación cancelada'),t('Sua associação foi cancelada. Para voltar, fale com a diretoria da ASPIE.','Your membership was cancelled. To rejoin, contact the ASPIE board.','Tu asociación fue cancelada. Para volver, habla con la dirección de ASPIE.')]
  }[motivo]
  $('.renew-status').textContent=textos[0]
  document.title=$('#renew-title').textContent=textos[1]
  document.title+=' | ASPIE'
  $('.renew-copy').textContent=textos[2]
  const pagar=atraso()&&aspieConta.linkPagamento(cobranca?.url)
  const renovar=atraso()&&!pagar&&podeRenovar
  const link=$('#renew-link')
  link.href=pagar||whatsapp()
  link.target=pagar?'_blank':''
  link.onclick=renovar?gerarCobranca:null
  // Cupom opcional (R6), só quando a renovação gera a cobrança aqui.
  $('.renew-coupon').hidden=!renovar
  if(renovar&&!cupom)cupom=aspieConta.campoCupom($('.renew-coupon'),{modalidade:associada?.modalidadeSlug,plano:associada?.plano,t})
  cupom?.textos()
  $('.renew-charge').hidden=!cobranca
  if(cobranca)$('.renew-charge').textContent=(cobranca.status==='em_atraso'?t('Cobrança em atraso: ','Overdue: ','Cobro vencido: '):t('Cobrança em aberto: ','Open payment: ','Cobro pendiente: '))+aspieConta.dinheiro(cobranca.amount)+' · '+t('vencimento ','due ','vencimiento ')+aspieConta.dataCurta(cobranca.due,document.documentElement.lang)
  $('#renew-link span').textContent=pagar?t('Pagar agora','Pay now','Pagar ahora'):renovar?t('Renovar assinatura','Renew membership','Renovar suscripción'):t('Falar com a ASPIE','Contact ASPIE','Hablar con ASPIE')
  $('.renew-note').textContent=(incompleto?t('Não foi possível carregar todos os dados da sua conta; atualize a página para tentar de novo. ','Unable to load all your account data; reload the page to try again. ','No se pudieron cargar todos los datos de tu cuenta; recarga la página para intentar de nuevo. '):'')+(pagar?t('O pagamento abre na página segura do Asaas, em nova aba. O acesso volta quando ele for confirmado.','Payment opens on Asaas’s secure page in a new tab. Access returns once it is confirmed.','El pago se abre en la página segura de Asaas, en otra pestaña. El acceso vuelve cuando se confirme.'):renovar?t('Geramos a cobrança e levamos você à página de pagamento.','We create the payment and take you to the payment page.','Generamos el cobro y te llevamos a la página de pago.'):t('O atendimento é pelo WhatsApp da ASPIE.','Support is available via ASPIE’s WhatsApp.','La atención es por WhatsApp de ASPIE.'))
 }
 // Renovar: a API cria a cobrança (o valor sai da modalidade) e devolve o link do Asaas.
 async function gerarCobranca(e){
  e.preventDefault()
  const link=$('#renew-link')
  if(link.getAttribute('aria-disabled')==='true')return
  const codigo=cupom?cupom.codigo():''
  if(codigo===null)return
  link.setAttribute('aria-disabled','true')
  $('.renew-note').textContent=t('Gerando a cobrança…','Creating the payment…','Generando el cobro…')
  try{
   const url=aspieConta.linkPagamento((await aspieApi.post('/api/associada/financeiro/renovar',codigo?{cupom:codigo}:undefined)).data?.url)
   if(!url)throw new Error(t('O link de pagamento não chegou. Atualize a página.','The payment link did not arrive. Reload the page.','El enlace de pago no llegó. Recarga la página.'))
   location.assign(url)
  }catch(erro){
   // Cupom recusado: a renovação continua disponível para tentar sem ele ou com outro.
   if(cupom?.erro(erro)){$('.renew-note').textContent='';link.removeAttribute('aria-disabled');return}
   // Sem a cobrança, o caminho que sobra é o WhatsApp da ASPIE.
   podeRenovar=false
   renderRenewal()
   $('.renew-note').textContent=erro.message+t(' Se preferir, fale com a ASPIE pelo WhatsApp.',' If you prefer, contact ASPIE on WhatsApp.',' Si prefieres, habla con ASPIE por WhatsApp.')
   link.removeAttribute('aria-disabled')
  }
 }
 renderRenewal()
 new MutationObserver(renderRenewal).observe(document.documentElement,{attributeFilter:['lang']})
 document.body.classList.add('suspended')
 document.body.hidden=false
 // O financeiro dá a cobrança. Sem ele, fica o WhatsApp, com aviso.
 aspieApi.get('/api/associada/financeiro').then(r=>{cobranca=r.data?.proxima||null;podeRenovar=!!r.data?.podeRenovar},()=>{incompleto=true}).then(renderRenewal)
}
