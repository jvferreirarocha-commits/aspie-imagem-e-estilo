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
function categories(){
 const titles=t(['Conta e segurança','Pagamento','Notificações','Aparência e idioma','Privacidade','Preferências de aprendizagem','Documentos e termos'],
 ['Account and security','Payment','Notifications','Appearance and language','Privacy','Learning preferences','Documents and terms'],
 ['Cuenta y seguridad','Pago','Notificaciones','Apariencia e idioma','Privacidad','Preferencias de aprendizaje','Documentos y términos'])
 const allowed=board?[0,2,3]:titles.map((_,i)=>i)
 $('#categories').innerHTML=allowed.map(i=>'<button data-id="'+keyNames[i]+'" aria-pressed="'+(current===i)+'" aria-controls="detail"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+titles[i]+'</button>').join('')
 function show(){
  const panels=[account,payment,notifications,appearance,privacy]
  $('#detail').innerHTML='<article><h2>'+titles[current]+'</h2>'+(panels[current]?.()||'')+'</article>'
  if(!board)for(const btn of document.querySelectorAll('[data-request]'))btn.onclick=()=>{aspieAdmin.request(btn.dataset.request);show()}
  if(!board)for(const btn of document.querySelectorAll('[data-request]')){
   const entry=aspieAdmin.requests().find(r=>r.name===pessoa?.nome&&r.type===btn.dataset.request)
   if(entry?.result){
    const msg=document.createElement('p')
    msg.textContent='Última análise · '+entry.result+(entry.reason?' · '+entry.reason:'')
    btn.after(msg)
   }
  }
  if(current===2)alertsControl.mount($('#detail h2'))
  if(current===0)$('#end').onclick=()=>aspieSessao.sair(true)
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
const demo=()=>'<span class="fixture">'+t('Demonstração','Demo','Demostración')+'</span>'
function requestButton(type,label){
 const x=aspieAdmin.requests().find(r=>r.name===pessoa?.nome&&r.type===type)
 return '<button class="setting" data-request="'+type+'" '+(x&&!x.result?'disabled':'')+'>'+label+'<small>'+(x?(x.result?'Análise concluída':'Em análise'):'→')+'</small></button>'
}
function privacy(){
 return requestButton('Cópia de dados','Solicitar cópia dos meus dados')+'<p>Os pedidos ficam neste navegador. A entrega de arquivos depende da conexão com o servidor.</p>'
}
function account(){
 const senha='<a id="manage" href="../../login/senha/">'+t('Alterar senha','Change password','Cambiar contraseña')+'<span>→</span></a>'
 const sairTodas='<button id="end" class="setting">'+t('Sair de todas as sessões','Sign out of all sessions','Cerrar todas las sesiones')+'<span>→</span></button>'
 if(board)return '<p>'+esc(pessoa?.nome)+' · '+esc(pessoa?.cargo?.nome||t('Diretoria','Board','Dirección'))+'</p>'+senha+sairTodas
 const later=t('Indisponível na demonstração','Unavailable in demo','No disponible en la demostración')
 const actions=t(['Alterar senha','Dispositivos conectados','Histórico de acessos','Solicitar exclusão da conta'],['Change password','Connected devices','Login history','Request account deletion'],['Cambiar contraseña','Dispositivos conectados','Historial de accesos','Solicitar eliminación de la cuenta'])
 return '<a id="manage" href="../perfil/">'+t('Editar perfil','Edit profile','Editar perfil')+'<span>→</span></a>'+
 actions.map((a,i)=>i===0?senha.replace('id="manage"','class="setting"'):i===3?requestButton('Exclusão de conta',a):'<button class="setting" disabled>'+a+'<small>'+later+'</small></button>').join('')+sairTodas
}
function payment(now=new Date()){
 // Demonstration only. The fifth installment is due on December 20 in São Paulo.
 const due='2026-12-20'
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(now)
 const overdue=today>due
 const status=overdue?t('Em atraso','Overdue','Vencida'):t('Em aberto','Open','Pendiente')
 const charge=overdue?t('Cobrança em atraso','Overdue payment','Cobro vencido'):t('Cobrança em aberto','Open payment','Cobro pendiente')
 const date=new Date(due+'T12:00:00Z').toLocaleDateString(document.documentElement.lang,{timeZone:'America/Sao_Paulo'})
 const controls=[t('Trocar cartão','Change card','Cambiar tarjeta'),t('Renovação automática','Automatic renewal','Renovación automática'),t('Mudar método de pagamento','Change payment method','Cambiar método de pago')]
 const total=12,paid=4,cents=4990
 const money=n=>(n*cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 const row=(name,value)=>'<div class="line"><span>'+name+'</span><b>'+value+'</b></div>'
 const parts=Array.from({length:total},(_,i)=>i<paid?'paid':'')
 return demo()+'<div class="plan">'+t('Plano anual','Annual plan','Plan anual')+'<strong>'+t('Membro efetivo','Full member','Miembro efectivo')+'</strong>'+
 t('Pagamento recorrente','Recurring payment','Pago recurrente')+' · '+total+' × '+money(1)+'</div>'+
 '<div class="bill-actions">'+controls.map(label=>'<button type="button" disabled>'+label+'</button>').join('')+'</div>'+
 '<div class="charge '+(overdue?'overdue':'')+'"><strong>'+charge+'</strong><span>'+money(1)+' · '+t('Vencimento','Due date','Vencimiento')+' <time datetime="'+due+'">'+date+'</time></span></div>'+
 '<b>'+t(paid+' de '+total+' parcelas pagas',paid+' of '+total+' installments paid',paid+' de '+total+' cuotas pagadas')+'</b>'+
 '<div class="meter" aria-hidden="true">'+parts.map(x=>'<i class="'+x+'"></i>').join('')+'</div>'+
 '<p>'+t('Restam '+(total-paid)+' cobranças mensais de ',(total-paid)+' monthly payments remaining at ','Quedan '+(total-paid)+' pagos mensuales de ')+money(1)+'.</p>'+
 row(t('Total do plano','Plan total','Total del plan'),money(total))+row(t('Valor pago','Paid','Pagado'),money(paid))+row(t('Saldo restante','Balance','Saldo pendiente'),money(total-paid))+
 '<details><summary>'+t('Ver parcelas','View installments','Ver cuotas')+'</summary><ol>'+parts.map((x,i)=>'<li>'+money(1)+'<span>'+(x?t('Paga','Paid','Pagada'):i===paid?status:t('A vencer','Upcoming','Pendiente'))+'</span></li>').join('')+'</ol></details>'
}
function notifications(){
 if(board)return '<p>'+t('Mostrar o indicador de pendências no sino do painel.','Show the pending tasks indicator on the dashboard bell.','Mostrar el indicador de pendientes en la campana del panel.')+'</p>'
 const channels=[t('Plataforma','Platform','Plataforma'),'E-mail','WhatsApp']
 const events=t(['Novas aulas','Novas revistas','Próximos eventos','Novas parcerias','Comunicados da ASPIE','Renovação da associação'],['New classes','New magazines','Upcoming events','New partnerships','ASPIE news','Membership renewal'],['Nuevas clases','Nuevas revistas','Próximos eventos','Nuevas alianzas','Noticias de ASPIE','Renovación de membresía'])
 const defaults=['110','110','111','100','111','111']
 return '<p>'+t('As escolhas ficam salvas neste navegador. A demonstração não envia avisos.','Preferences are saved in this browser. The demo does not send alerts.','Las preferencias se guardan en este navegador. La demostración no envía avisos.')+'</p><table><thead><tr><th></th>'+channels.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+events.map((event,i)=>'<tr><th scope="row">'+event+'</th>'+channels.map((c,j)=>{
  const id='aspie-demo-alert-'+i+j
  const on=(localStorage.getItem(id)??defaults[i][j])==='1'
  return '<td data-label="'+c+'"><input type="checkbox" role="switch" data-key="'+id+'" aria-label="'+event+' · '+c+'" '+(on?'checked':'')+'></td>'
 }).join('')+'</tr>').join('')+'</tbody></table>'
}
$('#detail').onchange=e=>{
 if(e.target.dataset.key&&alertsControl.enabled())localStorage.setItem(e.target.dataset.key,e.target.checked?'1':'0')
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
 if(e.key==='aspie:admin:requests'&&!board)categories()
 if(e.key===textKey){scale();categories()}
 if(e.key?.startsWith('aspie-demo-alert-')&&current===2)categories()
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
