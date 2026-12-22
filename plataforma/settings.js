const board=sessionStorage.getItem('aspie-demo')==='board'
const $=selector=>document.querySelector(selector)
const pessoa=aspieSessao.pessoa()
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
function exitSettings(){
 sessionStorage.removeItem('aspie-demo')
 location.replace('../../login/')
}
function session(){
 if(sessionStorage.getItem('aspie-demo')==='overdue'){location.replace('../');return}
 if(board!==(sessionStorage.getItem('aspie-demo')==='board')){location.reload();return}
 if(!board&&sessionStorage.getItem('aspie-demo')!=='1'){exitSettings();return}
 document.body.hidden=false
}
window.addEventListener('pageshow',session)
window.addEventListener('pagehide',()=>document.body.hidden=true)
const sizes=[14,16,18,20]
const textKey=board?'aspie-board-text':'aspie-demo-text'
function scale(){
 const size=Number(localStorage.getItem(textKey))
 document.documentElement.style.setProperty('--text',(sizes.includes(size)?size:16)+'px')
}
scale()
const icons=[
 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z M8 12l3 3 5-6',
 'M3 5h18v14H3zM3 10h18M6 15h4',
 'M5 10a7 7 0 0 1 14 0c0 5 3 5 2 7H3c-1-2 2-2 2-7ZM10 20q2 3 4 0',
 'M2 20 9 4l7 16M5 14h8M17 7h5M19.5 7v13',
 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 'm2 8 10-5 10 5-10 5zM6 10v7q6 5 12 0v-7M22 8v9',
 'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6'
]
const keyNames=['conta','pagamento','notificacoes','aparencia','privacidade','aprendizagem','documentos']
let current=board?3:0
const t=(pt,en,es)=>document.documentElement.lang==='en'?en:document.documentElement.lang==='es'?es:pt
let vez=0
function categories(){
 const titles=t(['Conta e segurança','Pagamento','Notificações','Aparência e idioma','Privacidade','Preferências de aprendizagem','Documentos e termos'],
 ['Account and security','Payment','Notifications','Appearance and language','Privacy','Learning preferences','Documents and terms'],
 ['Cuenta y seguridad','Pago','Notificaciones','Apariencia e idioma','Privacidad','Preferencias de aprendizaje','Documentos y términos'])
 const allowed=board?[0,2,3]:titles.map((_,i)=>i)
 $('#categories').innerHTML=allowed.map(i=>'<button data-id="'+keyNames[i]+'" aria-pressed="'+(current===i)+'" aria-controls="detail"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+titles[i]+'</button>').join('')
 function show(){
  const panels=[account,payment,notifications,appearance,privacy]
  const aqui=++vez
  $('#detail').innerHTML='<article><h2>'+titles[current]+'</h2>'+(panels[current]?.()||'')+'</article>'
  if(current===2)alertsControl.mount($('#detail h2'))
  if(current===0)$('#end').onclick=()=>aspieSessao.sair(true)
  if(!board){
   if(current===0)exclusao(aqui)
   if(current===1)financeiro(aqui)
   if(current===2)preferenciasApi(aqui)
   if(current===4)privacidade(aqui)
  }
  if(current===3){
   $('select').value=document.documentElement.lang
   $('select').onchange=e=>{
    localStorage.setItem('aspie-lang',e.target.value)
    translate(e.target.value)
    $('select').focus()
   }
  }
 }
 Array.from($('#categories').children).forEach((button,index)=>button.onclick=()=>{
  const i=allowed[index]
  $('#categories [aria-pressed=true]').setAttribute('aria-pressed','false')
  current=i
  button.setAttribute('aria-pressed','true')
  button.scrollIntoView({block:'nearest',inline:'nearest'})
  show()
 })
 show()
}
const conta=aspieConta
const dataCurta=v=>conta.dataCurta(v,document.documentElement.lang)
const dinheiro=conta.dinheiro
const carregando=()=>'<div id="painel" role="status" aria-busy="true">'+t('Carregando…','Loading…','Cargando…')+'</div>'
// Pinta o painel só se a pessoa continua nele: a resposta da API pode chegar depois de trocar de aba.
function pintar(aqui,html){
 const p=aqui===vez?$('#painel'):null
 if(!p)return null
 p.removeAttribute('aria-busy')
 p.removeAttribute('role')
 p.innerHTML=html
 return p
}
function falhou(aqui,erro,tentar){
 const p=pintar(aqui,'<p class="erro" role="alert"></p><button class="setting" type="button">'+t('Tentar de novo','Try again','Intentar de nuevo')+'<span>→</span></button>')
 if(!p)return
 p.querySelector('.erro').textContent=erro.message
 p.querySelector('button').onclick=()=>{p.setAttribute('aria-busy','true');p.textContent=t('Carregando…','Loading…','Cargando…');tentar()}
}
const aviso=texto=>{const el=$('#painel-msg');if(el)el.textContent=texto}
// Link de arquivo da API (cópia dos dados): só do próprio site.
function mesmoSite(url){
 try{const u=new URL(url,location.href);return u.origin===location.origin?u.href:null}catch{return null}
}
async function pedidosLgpd(){return (await aspieApi.get('/api/associada/lgpd/pedidos')).data||[]}

function privacy(){
 return '<p>'+t('Peça uma cópia dos dados que a ASPIE guarda sobre você. Ela vem num arquivo ZIP com seus dados (dados.json) e seus arquivos, como documentos e foto. Fica pronta em alguns minutos, o aviso chega pelo sino e o link vale 7 dias.','Request a copy of the data ASPIE keeps about you. It comes as a ZIP file with your data (dados.json) and your files, such as documents and photo. It is ready in a few minutes, you get a notification and the link is valid for 7 days.','Solicita una copia de los datos que ASPIE guarda sobre ti. Viene en un archivo ZIP con tus datos (dados.json) y tus archivos, como documentos y foto. Está lista en unos minutos, te avisamos y el enlace vale 7 días.')+'</p>'+carregando()
}
const tiposPedido=()=>({copia:t('Cópia dos dados','Data copy','Copia de datos'),exclusao:t('Exclusão da conta','Account deletion','Eliminación de la cuenta')})
const situacoesPedido=()=>({aberto:t('Em análise','In review','En análisis'),concluido:t('Concluído','Completed','Concluido'),recusado:t('Recusado','Declined','Rechazado')})
function htmlPedidos(pedidos){
 if(!pedidos.length)return ''
 return '<ul class="pedidos">'+pedidos.map(p=>{
  const url=p.url&&mesmoSite(p.url)
  return '<li><b>'+esc(tiposPedido()[p.tipo]||p.tipo)+'</b><span>'+esc(situacoesPedido()[p.situacao]||p.situacao)+' · '+t('pedido em ','requested on ','solicitado el ')+esc(dataCurta(p.criadoEm))+
   (p.situacao==='aberto'?' · '+t('prazo ','due ','plazo ')+esc(dataCurta(p.prazoEm)):'')+'</span>'+
   (p.motivo?'<span>'+esc(p.motivo)+'</span>':'')+
   (url?'<a href="'+esc(url)+'" download>'+t('Baixar cópia (ZIP)','Download copy (ZIP)','Descargar copia (ZIP)')+'</a>':'')+'</li>'
 }).join('')+'</ul>'
}
// Link da política (nova aba) e contato do encarregado de dados, quando configurado.
function htmlPolitica(encarregado){
 return '<a class="setting" href="../../privacidade/" target="_blank" rel="noopener">'+t('Política de privacidade','Privacy policy','Política de privacidad')+'<span>↗<span class="sr">'+t(' (abre em nova aba)',' (opens in a new tab)',' (abre en otra pestaña)')+'</span></span></a>'+
  (encarregado?'<p>'+t('Dúvidas sobre seus dados? Fale com o encarregado de dados da ASPIE: ','Questions about your data? Contact the ASPIE data protection officer: ','¿Dudas sobre tus datos? Habla con el encargado de datos de ASPIE: ')+esc(encarregado.nome)+', <a href="mailto:'+esc(encarregado.email)+'">'+esc(encarregado.email)+'</a>.</p>':'')
}
async function privacidade(aqui){
 try{
  // Encarregado das configurações públicas: se não vier, a aba segue sem ele.
  const [pedidos,encarregado]=await Promise.all([pedidosLgpd(),aspieApi.get('/api/publico/configuracoes',{redirecionar:false}).then(r=>aspiePublico.encarregado(r?.data?.encarregado),()=>null)])
  const aberto=conta.pedidoAberto(pedidos,'copia')
  const p=pintar(aqui,htmlPolitica(encarregado)+'<button id="copia" class="setting" type="button"'+(aberto?' disabled':'')+'>'+t('Solicitar cópia dos meus dados','Request a copy of my data','Solicitar copia de mis datos')+'<small>'+(aberto?t('Em preparação','Being prepared','En preparación'):'→')+'</small></button><p id="painel-msg" role="status"></p>'+htmlPedidos(pedidos))
  if(!p||aberto)return
  const botao=p.querySelector('#copia')
  botao.onclick=async()=>{
   botao.disabled=true
   aviso(t('Enviando pedido…','Sending request…','Enviando solicitud…'))
   try{await aspieApi.post('/api/associada/lgpd/copia');await privacidade(aqui);aviso(t('Pedido registrado. Avisamos quando a cópia estiver pronta.','Request received. We will let you know when the copy is ready.','Solicitud registrada. Te avisaremos cuando la copia esté lista.'))}
   catch(erro){botao.disabled=false;aviso(erro.message)}
  }
 }catch(erro){falhou(aqui,erro,()=>privacidade(aqui))}
}

// Pedido de exclusão: confirma com a senha e vira pedido para a diretoria.
async function exclusao(aqui){
 const botao=$('#exclusao'),form=$('#form-exclusao'),estado=$('#exclusao small')
 if(!botao)return
 botao.onclick=()=>{
  form.hidden=!form.hidden
  botao.setAttribute('aria-expanded',String(!form.hidden))
  if(!form.hidden)form.senha.focus()
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const msg=form.querySelector('[role=status]'),enviar=form.querySelector('button')
  enviar.disabled=true
  msg.textContent=t('Enviando pedido…','Sending request…','Enviando solicitud…')
  try{
   const r=await aspieApi.post('/api/associada/lgpd/exclusao',{senha:form.senha.value})
   form.reset()
   form.hidden=true
   botao.disabled=true
   botao.setAttribute('aria-expanded','false')
   estado.textContent=t('Em análise até ','In review until ','En análisis hasta ')+dataCurta(r.data?.prazoEm)
   // O botão desabilitado não recebe foco: a confirmação vai para um texto focável.
   const feito=$('#exclusao-msg')
   feito.textContent=t('Pedido enviado. A diretoria responde até ','Request sent. The board replies by ','Solicitud enviada. La dirección responde hasta ')+dataCurta(r.data?.prazoEm)+'.'
   feito.focus()
  }catch(erro){
   msg.textContent=erro.message
   aspieApi.marcarErros(form,erro)
  }finally{enviar.disabled=false;if(form.hidden)msg.textContent=''}
 }
 try{
  const ultimo=conta.ultimoPedido(await pedidosLgpd(),'exclusao')
  if(aqui!==vez)return
  if(ultimo?.situacao==='aberto'){botao.disabled=true;form.hidden=true;estado.textContent=t('Em análise até ','In review until ','En análisis hasta ')+dataCurta(ultimo.prazoEm)}
  else if(ultimo?.situacao==='recusado')estado.textContent=t('Último pedido recusado','Last request declined','Última solicitud rechazada')+(ultimo.motivo?' · '+ultimo.motivo:'')
 }catch{
  // Sem a lista, o botão continua (a API recusa pedido repetido com 422), mas a pessoa sabe que o estado não veio.
  if(aqui===vez)estado.textContent=t('Não foi possível verificar pedidos anteriores','Unable to check previous requests','No se pudieron verificar solicitudes anteriores')
 }
}
function account(){
 const senha='<a id="manage" href="../../login/senha/">'+t('Alterar senha','Change password','Cambiar contraseña')+'<span>→</span></a>'
 const sairTodas='<button id="end" class="setting">'+t('Sair de todas as sessões','Sign out of all sessions','Cerrar todas las sesiones')+'<span>→</span></button>'
 if(board)return '<p>'+esc(pessoa?.nome)+' · '+esc(pessoa?.cargo?.nome||t('Diretoria','Board','Dirección'))+'</p>'+senha+sairTodas
 const later=t('Indisponível no momento','Unavailable for now','No disponible por ahora')
 const actions=t(['Alterar senha','Dispositivos conectados','Histórico de acessos'],['Change password','Connected devices','Login history'],['Cambiar contraseña','Dispositivos conectados','Historial de accesos'])
 const pedirExclusao='<button id="exclusao" class="setting" type="button" aria-expanded="false" aria-controls="form-exclusao">'+t('Solicitar exclusão da conta','Request account deletion','Solicitar eliminación de la cuenta')+'<small>→</small></button>'+
  '<form id="form-exclusao" class="confirmar" hidden><p>'+t('A diretoria confere o pedido em até 15 dias e apaga seus dados pessoais. A exclusão encerra a associação, cancela as cobranças em aberto e não pode ser desfeita. Os registros financeiros ficam guardados sem identificação, como a lei exige.','The board reviews the request within 15 days and erases your personal data. Deletion ends your membership, cancels open charges and cannot be undone. Financial records are kept without identification, as required by law.','La dirección revisa la solicitud en hasta 15 días y borra tus datos personales. La eliminación termina tu membresía, cancela los cobros pendientes y no se puede deshacer. Los registros financieros se conservan sin identificación, como exige la ley.')+'</p>'+
  '<label for="senha-exclusao">'+t('Sua senha, para confirmar','Your password, to confirm','Tu contraseña, para confirmar')+'</label><input id="senha-exclusao" name="senha" type="password" autocomplete="current-password" required maxlength="255">'+
  '<button type="submit">'+t('Enviar pedido de exclusão','Send deletion request','Enviar solicitud de eliminación')+'</button><p role="status"></p></form><p id="exclusao-msg" role="status" tabindex="-1"></p>'
 return '<a id="manage" href="../perfil/">'+t('Editar perfil','Edit profile','Editar perfil')+'<span>→</span></a>'+
 actions.map((a,i)=>i===0?senha.replace('id="manage"','class="setting"'):'<button class="setting" disabled>'+a+'<small>'+later+'</small></button>').join('')+pedirExclusao+sairTodas
}

function payment(){return carregando()}
async function financeiro(aqui){
 try{
  const [f,s,h]=await Promise.all(['/api/associada/financeiro','/api/associada/situacao','/api/associada/financeiro/cobrancas?per_page=12'].map(u=>aspieApi.get(u)))
  const p=pintar(aqui,htmlFinanceiro(f.data,s.data,h.data||[]))
  const botao=p?.querySelector('#renovar')
  if(!botao)return
  const cupom=conta.campoCupom(p.querySelector('#renovar-cupom'),{modalidade:s.data?.modalidade?.slug,plano:f.data?.plano,t})
  botao.onclick=async()=>{
   // aria-disabled em vez de disabled: o botão está com o foco e não pode perdê-lo.
   if(botao.getAttribute('aria-disabled')==='true')return
   const codigo=cupom.codigo()
   if(codigo===null)return
   botao.setAttribute('aria-disabled','true')
   aviso(t('Gerando a cobrança…','Creating the payment…','Generando el cobro…'))
   try{
    const url=conta.linkPagamento((await aspieApi.post('/api/associada/financeiro/renovar',codigo?{cupom:codigo}:undefined)).data?.url)
    if(!url)throw new Error(t('A cobrança foi criada, mas o link de pagamento não chegou. Atualize a página.','The payment was created, but the link did not arrive. Reload the page.','El cobro fue creado, pero el enlace no llegó. Recarga la página.'))
    location.assign(url)
   }catch(erro){botao.removeAttribute('aria-disabled');aviso(erro.message);cupom.erro(erro)}
  }
 }catch(erro){falhou(aqui,erro,()=>financeiro(aqui))}
}
function htmlFinanceiro(f,s,cobrancas){
 const row=(name,value)=>'<div class="line"><span>'+name+'</span><b>'+value+'</b></div>'
 const quando=v=>'<time datetime="'+esc(v)+'">'+esc(dataCurta(v))+'</time>'
 const recorrente=f.plano==='recorrente'
 if(!s.modalidade?.cobra)return '<div class="plan">'+t('Sem cobrança','No charge','Sin cobro')+'<strong>'+esc(f.modalidade)+'</strong></div><p>'+t('Sua modalidade não tem cobrança.','Your membership type has no charge.','Tu modalidad no tiene cobro.')+'</p>'
 const preco=s.valor?(recorrente?'12 × '+dinheiro(s.valor.precoMensal):dinheiro(s.valor.precoAnual)+t(' por ano',' per year',' por año')):''
 let html='<div class="plan">'+(recorrente?t('Plano recorrente','Recurring plan','Plan recurrente'):t('Plano anual','Annual plan','Plan anual'))+'<strong>'+esc(f.modalidade)+'</strong>'+esc(preco)+'</div>'+
  row(t('Situação','Status','Situación'),esc(conta.nomeSituacao(f.situacao)))+(f.venceEm?row(t('Vencimento','Due date','Vencimiento'),quando(f.venceEm)):'')
 const prox=f.proxima
 if(prox){
  const atraso=prox.status==='em_atraso',url=conta.linkPagamento(prox.url)
  html+='<div class="charge '+(atraso?'overdue':'')+'"><strong>'+(atraso?t('Cobrança em atraso','Overdue payment','Cobro vencido'):t('Cobrança em aberto','Open payment','Cobro pendiente'))+'</strong><span>'+esc(dinheiro(prox.amount))+' · '+t('Vencimento','Due date','Vencimiento')+' '+quando(prox.due)+'</span>'+
   (url?'<a class="pagar" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+t('Pagar agora','Pay now','Pagar ahora')+' ↗<span class="sr"> '+t('(abre a página de pagamento em nova aba)','(opens the payment page in a new tab)','(abre la página de pago en otra pestaña)')+'</span></a>':'')+'</div>'
 }
 const parc=conta.parcelas(f.assinatura)
 if(parc)html+='<b>'+t(parc.pagas+' de '+parc.total+' parcelas pagas',parc.pagas+' of '+parc.total+' installments paid',parc.pagas+' de '+parc.total+' cuotas pagadas')+'</b>'+
  '<div class="meter" aria-hidden="true">'+Array.from({length:parc.total},(_,i)=>'<i class="'+(i<parc.pagas?'paid':'')+'"></i>').join('')+'</div>'+
  '<p>'+t('A assinatura renova sozinha todo mês, no cartão.','The subscription renews automatically every month by card.','La suscripción se renueva sola cada mes con la tarjeta.')+'</p>'
 if(f.podeRenovar&&!prox)html+='<div id="renovar-cupom" class="confirmar"></div><button id="renovar" class="setting" type="button">'+t('Renovar associação','Renew membership','Renovar asociación')+'<span>→</span></button>'
 html+='<p id="painel-msg" role="status"></p>'
 html+='<details><summary>'+t('Ver cobranças','View payments','Ver cobros')+'</summary>'+(cobrancas.length?'<ol>'+cobrancas.map(c=>'<li>'+esc(dinheiro(c.amount))+' · '+quando(c.due)+'<span>'+esc(c.statusName)+'</span></li>').join('')+'</ol>':'<p>'+t('Nenhuma cobrança ainda.','No payments yet.','Aún no hay cobros.')+'</p>')+'</details>'
 return html
}

function notifications(){
 if(board)return '<p>'+t('Mostrar o indicador de pendências no sino do painel.','Show the pending tasks indicator on the dashboard bell.','Mostrar el indicador de pendientes en la campana del panel.')+'</p>'
 return '<p>'+t('Escolha como receber cada aviso. Avisos de cadastro e pagamento chegam sempre.','Choose how to receive each alert. Registration and payment notices are always sent.','Elige cómo recibir cada aviso. Los avisos de registro y pago llegan siempre.')+'</p>'+carregando()
}
const nomesTipo={aulas:['Novas aulas','New classes','Nuevas clases'],revistas:['Novas revistas','New magazines','Nuevas revistas'],eventos:['Próximos eventos','Upcoming events','Próximos eventos'],parcerias:['Novas parcerias','New partnerships','Nuevas alianzas'],comunicados:['Comunicados da ASPIE','ASPIE news','Noticias de ASPIE'],renovacao:['Renovação da associação','Membership renewal','Renovación de membresía'],mensagens:['Mensagens da diretoria','Board messages','Mensajes de la dirección']}
async function preferenciasApi(aqui){
 try{
  const prefs=await alertsControl.preferencias()
  const canais=[['plataforma',t('Plataforma','Platform','Plataforma')],['email','E-mail'],['whatsapp','WhatsApp']]
  const p=pintar(aqui,'<table><thead><tr><th></th>'+canais.map(c=>'<th>'+c[1]+'</th>').join('')+'</tr></thead><tbody>'+prefs.tipos.map(tp=>{
   const nome=nomesTipo[tp.tipo]?t(...nomesTipo[tp.tipo]):tp.nome
   return '<tr><th scope="row">'+esc(nome)+'</th>'+canais.map(([canal,rotulo])=>'<td data-label="'+rotulo+'"><input type="checkbox" role="switch" data-tipo="'+esc(tp.tipo)+'" data-canal="'+canal+'" aria-label="'+esc(nome)+' · '+rotulo+'" '+(tp[canal]?'checked':'')+'></td>').join('')+'</tr>'
  }).join('')+'</tbody></table>'+(prefs.whatsappDisponivel?'':'<p>'+t('O WhatsApp ainda não está disponível. Suas escolhas ficam guardadas para quando estiver.','WhatsApp is not available yet. Your choices are kept for when it is.','WhatsApp aún no está disponible. Tus preferencias quedan guardadas.')+'</p>')+'<p id="painel-msg" role="status"></p>')
  if(p)alertsControl.sync()
 }catch(erro){falhou(aqui,erro,()=>preferenciasApi(aqui))}
}
$('#detail').onchange=async e=>{
 const el=e.target
 if(!el.dataset.tipo)return
 const ligado=el.checked,tinhaFoco=document.activeElement===el
 el.disabled=true
 aviso('')
 try{await alertsControl.salvar({tipos:{[el.dataset.tipo]:{[el.dataset.canal]:ligado}}})}
 catch(erro){el.checked=!ligado;aviso(erro.message)}
 finally{alertsControl.sync();if(tinhaFoco)el.focus()}
}
function appearance(){
 const names=t(['Pequeno','Padrão','Grande','Extra'],['Small','Default','Large','Extra'],['Pequeño','Normal','Grande','Extra'])
 return '<label class="line">'+t('Idioma','Language','Idioma')+'<select><option value="pt-BR">Português</option><option value="es">Español</option><option value="en">English</option></select></label>'+
 '<div class="line">'+t('Tamanho dos textos','Text size','Tamaño del texto')+'</div>'+
 '<div class="sizes">'+sizes.map((n,i)=>'<button data-size="'+n+'" aria-pressed="'+(n===(Number(localStorage.getItem(textKey))||16))+'"><span style="font-size:'+(n*2-10)+'px">Aa</span>'+names[i]+'</button>').join('')+'</div>'+
 '<div class="sample"><strong>'+t('Sua próxima aula','Your next class','Tu próxima clase')+'</strong>'+t('Imagem e estilo na prática','Image and style in practice','Imagen y estilo en la práctica')+'</div>'
}
$('#detail').onclick=e=>{
 const b=e.target.closest('[data-size]')
 if(!b)return
 localStorage.setItem(textKey,b.dataset.size)
 scale()
 for(const el of b.parentElement.children)el.setAttribute('aria-pressed',String(el===b))
}

window.addEventListener('storage',e=>{
 if(e.key===textKey){scale();categories()}
})

function translate(lang){
 document.documentElement.lang=['pt-BR','es','en'].includes(lang)?lang:'pt-BR'
 $('h1').textContent=t('Configurações','Settings','Configuración')
 document.title=$('h1').textContent+' | ASPIE'
 if(board)$('#back').href='../../diretoria/'
 $('#back').textContent=t('← Voltar à Home','← Back to Home','← Volver a Home')
 $('aside span').textContent=t('Sua experiência.','Your experience.','Tu experiencia.')
 $('aside em').textContent=t('Do seu jeito.','Your way.','A tu manera.')
 categories()
}
window.addEventListener('storage',e=>{
 if(e.key==='aspie-lang')translate(e.newValue)
 if(!board&&e.key==='aspie-demo-end')exitSettings()
})
translate(localStorage.getItem('aspie-lang'))
session()
