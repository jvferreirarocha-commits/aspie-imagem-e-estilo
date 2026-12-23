(()=>{
const $=s=>document.querySelector(s)
const access=()=>sessionStorage.getItem('aspie-demo')==='board'
if(!access()){location.replace('../login/');return}
const pessoa=aspieSessao.pessoa()
document.body.hidden=false
const lang=localStorage.getItem('aspie-lang')
const locale=['en','es'].includes(lang)?lang:'pt-BR'
const t=(pt,en,es)=>locale==='en'?en:locale==='es'?es:pt
document.documentElement.lang=locale
function preferences(){
 const size=Number(localStorage.getItem('aspie-board-text'))
 document.documentElement.style.setProperty('--text',([14,16,18,20].includes(size)?size:16)+'px')
}
preferences()
function languages(open){
 $('#languages').hidden=!open
 $('#language').setAttribute('aria-expanded',open)
}
$('#language use').setAttribute('href','#'+t('br','us','es'))
$('#language').onclick=()=>languages($('#languages').hidden)
for(const option of $('#languages').children){
 option.setAttribute('aria-pressed',String(option.lang===locale))
 option.onclick=()=>{
  languages(false)
  if(option.lang!==locale){localStorage.setItem('aspie-lang',option.lang);location.reload()}
  else $('#language').focus()
 }
}
document.addEventListener('click',e=>{if(!e.target.closest('#language'))languages(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#languages').hidden){languages(false);$('#language').focus()}})
addEventListener('pageshow',e=>{
 if(lang!==localStorage.getItem('aspie-lang'))location.reload()
 preferences();render()
 if(e.persisted)carregarPainel()
})
addEventListener('storage',e=>{
 if(e.key==='aspie-lang')location.reload()
 if(e.key==='aspie-board-text')preferences()
 if(e.key==='aspie-board-notifications')render()
})
addEventListener('pagehide',()=>document.body.hidden=true)
addEventListener('pageshow',()=>{if(access())document.body.hidden=false;else location.replace('../login/')})
const labels=[
 ['h1','Board dashboard','Panel de la dirección'],
 ['#viewMember span','View as member','Ver como asociado'],
  ['#drafts','My drafts','Mis borradores'],['#exit','Sign out','Salir'],
 ['.priorities h2','Needs your attention','Requiere tu atención'],
 ['.card h2','Members in good standing','Miembros al día'],
 ['#all','View all','Ver todos'],['#inicio>section:nth-child(3) h2','Stalled registrations','Registros pendientes'],
 ['.agenda h2','Upcoming classes and events','Próximas clases y eventos']
]
for(const [selector,en,es] of labels){
 const el=$(selector)
 el.textContent=t(el.textContent,en,es)
}
document.title=$('h1').textContent+' | ASPIE'
$('#greeting').textContent=t('Olá','Hello','¡Hola')+', '+aspieSessao.primeiroNome(pessoa)+'!'
$('#account strong').textContent=pessoa?.nome||''
$('#profile').textContent=aspieSessao.iniciais(pessoa?.nome)
// Menu só com os módulos que o cargo pode ver. A API também recusa (403) o que estiver fora da permissão.
for(const [seletor,modulos] of [['#msgLink','contatos'],['#newsLink','novidades'],['#agendaLink','calendario'],['#peopleNav','associados solicitacoes'],['#peopleLink','associados'],['#peopleSub,#peopleFold','solicitacoes'],['#lessonsLink','aulas'],['#clubLink','beneficios'],['#photosLink','galeria'],['#pressLink','revista'],['#payNav,#paySub','financeiro'],['#siteNav','paginas'],['#adminNav,#adminSub','administracao']]){
 if(modulos.split(' ').some(m=>aspieSessao.podeVer(pessoa,m)))continue
 for(const el of document.querySelectorAll(seletor))el.style.setProperty('display','none','important')
}
$('#calendar').firstChild.textContent=t('Abrir calendário ','Open calendar ','Abrir calendario ')
$('.card .number').textContent='—'
for(const b of document.querySelectorAll('.stats b'))b.textContent='—'
$('.growth').lastChild.textContent=t('— novos no mês','— new this month','— nuevos este mes')
document.querySelectorAll('.stats span').forEach((el,i)=>{
 el.lastChild.textContent=t(el.lastChild.textContent,[' in grace period',' overdue',' suspended'][i],[' en período de gracia',' vencidos',' suspendidos'][i])
})
for(const [id,en,es] of [['language','Language','Idioma'],['settings','Settings','Configuración'],['bell','Pending tasks','Pendientes'],['profile','Board account','Cuenta de la dirección'],['close','Close','Cerrar'],['actions','Shortcuts','Atajos'],['money','Financial overview','Resumen financiero']]){
 const el=$('#'+id)
 el.setAttribute('aria-label',t(el.getAttribute('aria-label'),en,es))
 if(id==='settings')el.title=el.getAttribute('aria-label')
}
const mobile=matchMedia('(max-width:700px)')
function sidebar(open){
 document.body.classList.toggle('closed',!open)
 $('#sidebar').inert=!open
 $('#menu').setAttribute('aria-expanded',open)
}
sidebar(!mobile.matches)
mobile.onchange=()=>sidebar(!mobile.matches)
$('#menu').onclick=()=>sidebar(document.body.classList.contains('closed'))
$('main').onclick=()=>{if(mobile.matches)sidebar(false)}
$('#home').onclick=()=>{if(mobile.matches)sidebar(false);$('main').scrollTop=0}
function account(open){$('#account').hidden=!open;$('#profile').setAttribute('aria-expanded',open)}
$('#profile').onclick=()=>account($('#account').hidden)
document.addEventListener('click',e=>{if(!e.target.closest('#profile'))account(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){account(false);if(mobile.matches)sidebar(false)}})
const viewMember=$('#viewMember')
// A prévia usa a sessão real: sem registro de associada, a API da área dela responde 403.
viewMember.hidden=!pessoa?.associada
viewMember.title=t(viewMember.title,'Open member area in a new tab','Abrir el área del asociado en otra pestaña')
viewMember.onclick=()=>{
 if(!access())return
 const tab=window.open('about:blank','_blank')
 if(!tab){alert(t('Permita a abertura de uma nova aba para visualizar a área do associado.','Allow pop-ups to preview the member area.','Permite abrir una pestaña para ver el área del asociado.'));return}
 tab.sessionStorage.setItem('aspie-demo','1')
 tab.sessionStorage.setItem('aspie-member-preview','1')
 tab.sessionStorage.setItem('aspie-sessao',JSON.stringify(pessoa))
 tab.opener=null
 tab.location.replace(new URL('../plataforma/#home',location.href).href)
}
$('#exit').onclick=()=>aspieSessao.sair()
for(let n=0;n<22;n++){
 const line=document.createElementNS('http://www.w3.org/2000/svg','use')
 line.setAttribute('href','#sweep')
 line.setAttribute('transform','translate('+n*3+' '+(-n*5)+') rotate('+n*.55+' 440 180)')
 $('.wave').append(line)
}
const key='aspie:002:board:1'
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
// Rascunhos antigos da demonstração. A chave some no logout e na troca de conta (aspieSessao.chavePessoal).
const state={drafts:read(key).drafts||[]}
function save(){localStorage.setItem(key,JSON.stringify(state));render()}
function add(parent,tag,value,cls){
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(value!=null)el.textContent=value
 parent.append(el)
 return el
}
function button(parent,text,action,cls='pill'){
 const el=add(parent,'button',text,cls);el.type='button';el.onclick=action;return el
}
const modal=$('dialog'),content=$('#content')
const photoKey=key+':photo',profile=$('#profile'),initials=profile.textContent
function paintPhoto(){
 const src=localStorage.getItem(photoKey)
 profile.textContent=initials
 if(src?.startsWith('data:image/jpeg;base64,')){
  const img=new Image()
  img.alt='';img.src=src
  profile.replaceChildren(img)
 }
}
paintPhoto()
window.addEventListener('storage',e=>{if(e.key===photoKey||!e.key)paintPhoto()})
const changePhoto=$('#changePhoto')
changePhoto.textContent=t('Trocar foto de perfil','Change profile photo','Cambiar foto de perfil')
changePhoto.onclick=()=>{
 profile.focus()
 show(changePhoto.textContent)
 const box=add(content,'div',null,'boardPhoto')
 const preview=add(box,'div',initials,'photoCircle')
 const original=profile.querySelector('img')
 if(original)preview.replaceChildren(original.cloneNode())
 const file=add(box,'input')
 file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true
 const pick=button(box,t('Escolher imagem','Choose image','Elegir imagen'),()=>file.click())
 add(box,'small','JPG, PNG '+t('ou','or','o')+' WebP · 10 MB')
 const error=add(box,'span')
 error.setAttribute('role','alert')
 const adjust=add(box,'label',t('Enquadramento','Framing','Encuadre'))
 const slider=add(adjust,'input')
 slider.type='range';slider.min=0;slider.max=100
 adjust.hidden=true
 const actions=add(box,'div')
 let photo,bitmap
 const remove=button(actions,t('Remover foto','Remove photo','Eliminar foto'),()=>{
  preview.textContent=initials
  photo=null;adjust.hidden=true;remove.hidden=true;savePhoto.disabled=false;error.textContent=''
 })
 remove.hidden=!original
 button(actions,t('Cancelar','Cancel','Cancelar'),()=>modal.close())
 const savePhoto=button(actions,t('Salvar','Save','Guardar'),()=>{
  try{
   if(photo) localStorage.setItem(photoKey,photo.toDataURL('image/jpeg',.89))
   else localStorage.removeItem(photoKey)
   paintPhoto();modal.close()
  }catch{error.textContent=t('Não foi possível salvar neste navegador.','Unable to save in this browser.','No se pudo guardar en este navegador.')}
 },'pill photoSave')
 savePhoto.disabled=true
 modal.addEventListener('close',()=>{bitmap?.close();profile.focus()},{once:true})
 file.onchange=async()=>{
  const image=file.files[0]
  if(!image)return
  file.value='';error.textContent=''
  const unchanged=savePhoto.disabled
  pick.disabled=remove.disabled=savePhoto.disabled=true
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>10485760)throw Error()
   const next=await createImageBitmap(image)
   if(!modal.open||!box.isConnected){next.close();return}
   bitmap?.close();bitmap=next
   const {width:w,height:h}=bitmap,s=Math.min(w,h)
   photo=document.createElement('canvas');photo.width=photo.height=480
   const ctx=photo.getContext('2d')
   slider.value=50;adjust.hidden=w===h
   slider.oninput=()=>{
    const pos=slider.value/100
    ctx.fillStyle='#f8f4ed';ctx.fillRect(0,0,480,480)
    ctx.drawImage(bitmap,(w-s)*pos,(h-s)*pos,s,s,0,0,480,480)
   }
   slider.oninput();preview.replaceChildren(photo)
   savePhoto.disabled=false;remove.hidden=false
  }catch{
   savePhoto.disabled=unchanged
   error.textContent=t('Escolha uma imagem válida de até 10 MB.','Choose a valid image up to 10 MB.','Elige una imagen válida de hasta 10 MB.')
  }finally{pick.disabled=remove.disabled=false}
 }
}
function show(title){
 modal.classList.remove('newMember')
 $('#title').textContent=title;content.replaceChildren()
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;$('#close').focus()
}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){
 const r=modal.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
}}
function row(parent,title,detail,badge,action){
 const line=action?button(parent,'',action,'item click'):add(parent,'div',null,'item')
 if(badge)add(line,'span',badge,'badge')
 const info=add(line,'div');add(info,'b',title);add(info,'small',detail);return line
}
const now=new Date(),fmt=(date,opt)=>new Date(date).toLocaleDateString(locale,opt)
const day=d=>fmt(d,{day:'2-digit',month:'2-digit'})
const clock=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
const shift=n=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+n,15)
const month=fmt(now,{month:'long'})
const cap=s=>s[0].toUpperCase()+s.slice(1)
add($('#date'),'span',cap(fmt(now,{weekday:'long'})))
const dayNumber=add($('#date'),'strong',now.getDate(),'number')
// Playfair usa algarismos com alturas e descendentes diferentes.
document.fonts.ready.then(()=>{
 const ctx=document.createElement('canvas').getContext('2d')
 if(!ctx)return
 ctx.font='400 100px '+getComputedStyle(dayNumber).fontFamily
 const m=ctx.measureText(dayNumber.textContent)
 const offset=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent-m.fontBoundingBoxAscent+m.fontBoundingBoxDescent)/200
 if(Number.isFinite(offset))dayNumber.style.setProperty('--date-offset',offset+'em')
})
add($('#date'),'span',cap(month)+t(' de ',' ',' de ')+now.getFullYear())
// Números do painel, vindos da API. null = carregando ou sem permissão para ver.
const G=aspieGestao,ver=m=>aspieSessao.podeVer(pessoa,m)
// eventos: publicados de hoje em diante que a pessoa logada vê (GET /api/eventos filtra o público no backend).
const painel={carregando:true,resumo:null,erroResumo:'',fila:[null,null,null],erroFila:false,prazoLgpd:null,parados:null,erroParados:'',eventos:[],erroEventos:''}
if(!ver('associados'))$('.card').hidden=true
if(!ver('solicitacoes'))$('#tabs').parentElement.hidden=true
$('#stalled').setAttribute('aria-live','polite')
async function carregarPainel(){
 const pedir=(pode,url)=>pode?aspieApi.get(url).then(r=>({r}),erro=>({erro})):Promise.resolve({})
 const [resumo,analise,corrigidos,lgpd,parados,eventos]=await Promise.all([
  pedir(ver('associados'),'/api/diretoria/associadas/resumo'),
  pedir(ver('solicitacoes'),'/api/diretoria/solicitacoes?etapa=analise&per_page=1'),
  pedir(ver('solicitacoes'),'/api/diretoria/solicitacoes?corrigidos=1&per_page=1'),
  pedir(ver('administracao'),'/api/diretoria/lgpd?per_page=100'),
  pedir(ver('solicitacoes'),'/api/diretoria/cadastros-parados'),
  pedir(true,'/api/eventos?per_page=100&de='+aspieAgenda.iso(new Date()))
 ])
 painel.carregando=false
 painel.resumo=resumo.r?.data||null
 painel.erroResumo=resumo.erro?t('Não foi possível carregar os indicadores. ','Could not load the indicators. ','No se pudieron cargar los indicadores. ')+resumo.erro.message:''
 painel.erroFila=[analise,corrigidos,lgpd].some(x=>x.erro)
 painel.fila=[analise.r?.meta?.total??null,corrigidos.r?.meta?.total??null,lgpd.r?(lgpd.r.meta?.total??lgpd.r.data.length):null]
 painel.prazoLgpd=G.proximoPrazo(lgpd.r?.data)
 painel.parados=parados.r?.data||null
 painel.erroParados=parados.erro?.message||''
 painel.eventos=eventos.r?.data||[]
 painel.erroEventos=eventos.erro?t('Não foi possível carregar a agenda. ','Could not load the calendar. ','No se pudo cargar la agenda. ')+eventos.erro.message:''
 render()
}
const queues=[
 [t('Solicitações para analisar','Applications to review','Solicitudes por revisar')],
 [t('Documentos corrigidos','Corrected documents','Documentos corregidos')],
 [t('Pedidos LGPD abertos','Open LGPD requests','Solicitudes LGPD abiertas')],
 [t('Mensagens sem resposta','Unanswered messages','Mensajes sin respuesta')]
]
const pending=i=>i<3?painel.fila[i]||0:aspieChat.pending().length
function queue(i){
 modal.close()
 if(i===3)location.hash='mensagens'
 else if(i===2)location.hash='lgpd'
 else directory.requests(i)
}
function drawQueue(target){
 target.replaceChildren()
 queues.forEach(([label],i)=>{
  const count=pending(i)
  if(i===2&&count&&painel.prazoLgpd)label=t('Pedidos LGPD · prazo ','LGPD requests · due ','Solicitudes LGPD · plazo ')+G.dataBr(painel.prazoLgpd).slice(0,5)
  if(!count)return
  const b=button(target,'',()=>queue(i),'')
  add(b,'b',count);add(b,'span',label)
 })
 // Falha na carga não pode parecer "Tudo em dia".
 if(painel.erroFila){
  add(target,'p',t('Não foi possível carregar as pendências.','Could not load pending tasks.','No se pudieron cargar los pendientes.'),'error').setAttribute('role','status')
  button(target,t('Tentar de novo','Try again','Intentar de nuevo'),carregarPainel,'link')
 }
 if(!target.children.length)add(target,'p',painel.carregando?t('Carregando pendências…','Loading pending tasks…','Cargando pendientes…'):t('Tudo em dia.','All caught up.','Todo al día.'))
}
$('#bell').onclick=()=>{show(t('Pendências do dia','Today’s tasks','Pendientes de hoy'));drawQueue(add(content,'div',null,'pending'))}
const directory=setupDirectory({$,t,add,button,show,content,modal,row,atualizarPainel:carregarPainel})
const members=directory.members
$('#all').onclick=directory.list
function indicadores(){
 const r=painel.resumo,p=r?.porSituacao||{}
 $('.card .number').textContent=r?p.em_dia??0:'—'
 document.querySelectorAll('.stats b').forEach((b,i)=>b.textContent=r?p[['carencia','vencida','suspensa'][i]]??0:'—')
 $('.growth').lastChild.textContent=(r?r.novosNoMes:'—')+t(' novos no mês',' new this month',' nuevos este mes')
 $('#peopleSub b').textContent=painel.fila[0]||''
 $('#peopleSub b').hidden=!painel.fila[0]
 let aviso=$('.card .erroResumo')
 if(painel.erroResumo&&!aviso){aviso=add($('.card'),'p',null,'error erroResumo');aviso.setAttribute('role','status')}
 if(aviso)aviso.textContent=painel.erroResumo
}
let tab=0
function registrations(){
 const tabsEl=$('#tabs'),list=$('#stalled'),d=painel.parados
 tabsEl.replaceChildren();list.replaceChildren()
 if(!d){add(list,'p',painel.erroParados||t('Carregando cadastros parados…','Loading stalled registrations…','Cargando registros pendientes…'),painel.erroParados?'error':'');return}
 const grupos=[['pagouIncompleto',t('Pagou, cadastro incompleto','Paid, incomplete','Pagó, registro incompleto')],['aprovadoSemPagamento',t('Aguardando pagamento','Awaiting payment','Esperando pago')]]
 grupos.forEach(([k,v],i)=>button(tabsEl,v+' · '+d[k].length,()=>{tab=i;registrations()},'').setAttribute('aria-pressed',i===tab))
 const itens=d[grupos[tab][0]]
 if(!itens.length)add(list,'p',t('Nenhum cadastro parado.','No stalled registrations.','No hay registros pendientes.'))
 for(const item of itens){
  const dias=item.diasParado===1?t(' dia',' day',' día'):t(' dias',' days',' días')
  const info=tab?t('Na etapa de pagamento desde ','At the payment step since ','En la etapa de pago desde ')+day(item.desde):t('Parado há ','Stalled for ','Pendiente hace ')+item.diasParado+dias+(item.pendencia?' · '+item.pendencia:'')
  const line=row(list,item.nome,item.modalidade+' · '+info,aspieSessao.iniciais(item.nome))
  line.firstChild.classList.add('avatar')
  if(item.ultimoLembrete)add(line.children[1],'small',t('Último lembrete em ','Last reminder on ','Último recordatorio el ')+G.dataHora(item.ultimoLembrete)+' · '+item.lembretes+t(' no total',' in total',' en total'))
  if(!aspieSessao.podeEditar(pessoa,'solicitacoes'))continue
  const lembrar=button(line,t('Lembrar','Remind','Recordar'),()=>{
   show(t('Lembrete de cadastro','Registration reminder','Recordatorio de registro'))
   add(content,'p',item.nome+' · '+info)
   add(content,'p',t('A ASPIE envia por e-mail um lembrete para ','ASPIE will email a reminder to ','ASPIE enviará un recordatorio a ')+item.email+(tab?t(' concluir o pagamento.',' to complete payment.',' para completar el pago.'):t(' concluir o cadastro.',' to complete the registration.',' para completar el registro.')))
   const erro=add(content,'p','','error');erro.setAttribute('role','alert')
   const enviar=button(content,t('Enviar lembrete','Send reminder','Enviar recordatorio'),async()=>{
    enviar.disabled=true;erro.textContent=''
    try{
     const r=await aspieApi.post('/api/diretoria/cadastros-parados/'+item.id+'/lembrete')
     painel.parados={...d,[grupos[tab][0]]:itens.map(x=>x.id===item.id?{...x,...r.data}:x)}
     modal.close();registrations()
    }catch(e){erro.textContent=e.message;enviar.disabled=false}
   },'primary')
  })
  lembrar.setAttribute('aria-label',t('Lembrar ','Remind ','Recordar a ')+item.nome)
 }
}
function schedule(){
 const attendance=c=>{
  const n=Array.isArray(c.presencas)?c.presencas.length:c.presencas
  if(n==null||!Number.isInteger(Number(n)))return ''
  return ' · '+n+(Number(n)===1?t(' presença',' confirmed',' asistencia'):t(' presenças',' confirmed',' asistencias'))
 }
 const lessons=catalogoAulas.map(c=>({id:c.id,title:c.title,date:new Date(c.start),desc:t('Aula · ','Class · ','Clase · ')+lessonTime(c)+attendance(c),detail:c.name+' · '+c.desc}))
 const A=aspieAgenda
 const meetings=painel.eventos.map(e=>({event:e.id,title:A.title(e),date:A.stamp(e),desc:[e.city||e.format,e.time].join(' · '),detail:e.about||e.place||e.format}))
 return [...lessons,...meetings].filter(c=>c.date>=new Date()).sort((a,b)=>a.date-b.date)
}
function events(target,all=false){
 target.replaceChildren()
 const list=schedule()
 if(painel.erroEventos)add(target,'p',painel.erroEventos,'error').setAttribute('role','status')
 else if(!list.length)add(target,'p',painel.carregando?t('Carregando a agenda…','Loading the calendar…','Cargando la agenda…'):t('Nenhum compromisso agendado.','No upcoming events.','No hay eventos programados.'))
 list.slice(0,all?list.length:3).forEach(c=>{
  const line=row(target,c.title,c.desc,day(c.date))
  const modulo=c.id?'aulas':'calendario'
  if(!ver(modulo))return
  const edit=button(line,!aspieSessao.podeEditar(pessoa,modulo)?t('Ver detalhes','View details','Ver detalles'):c.id?t('Editar aula','Edit class','Editar clase'):t('Editar evento','Edit event','Editar evento'),()=>{
   if(c.id)location.hash='aulas/'+c.id
   else calendar(c.event)
  })
  edit.setAttribute('aria-label',edit.textContent+' · '+c.title)
 })

}
function calendar(id){modal.close();location.hash='calendario'+(id?'/'+id:'')}
$('#calendar').onclick=()=>calendar()
const brl=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const ledger=setupFinance({$,members,brl,shift,now,t})
function finance(){
 const box=$('#money');box.replaceChildren()
 // Sem o resumo da API (carregando, erro ou cargo sem acesso) o card não mostra números.
 const {status,sums,upcoming}=ledger.summary()
 box.hidden=status==='sem-acesso'
 ;(status==='ok'?[...sums.map(brl),upcoming]:Array(4).fill('—')).forEach((v,i)=>{
  const cell=add(box,'div');add(cell,'div',v,'amount')
  add(cell,'small',[t('Recebido em ','Received in ','Recibido en ')+month,t('Em aberto no mês','Open this month','Pendiente del mes'),t('Em atraso no mês','Overdue this month','En mora del mes'),t('Vencem em 30 dias','Due within 30 days','Vencen en 30 días')][i])
 })
 button(box,t('Ver pagamentos','View payments','Ver pagos'),()=>location.hash='pagamentos','pill')
 if(status==='erro')add(box,'small',t('Não foi possível carregar o resumo financeiro.','Could not load the financial summary.','No fue posible cargar el resumen financiero.')).style.gridColumn='1/-1'
}
addEventListener('financechange',finance)
const actions=[
 [t('Novidade','New announcement','Nuevo anuncio'),t('Título','Title','Título'),t('Texto da novidade','Announcement text','Texto del anuncio')],
 [t('Nova aula','New class','Nueva clase'),t('Título da aula','Class title','Título de la clase'),t('Data e hora','Date and time','Fecha y hora'),'datetime-local'],
 [t('Novo evento','New event','Nuevo evento'),t('Nome do evento','Event name','Nombre del evento'),t('Data e hora','Date and time','Fecha y hora'),'datetime-local'],
 [t('Nova cobrança','New charge','Nuevo cobro'),t('Associado','Member','Miembro'),t('Valor em reais','Amount in BRL','Importe en reales'),'number'],
 [t('Cadastrar associado','Register member','Registrar miembro'),t('Nome','Name','Nombre'),'E-mail','email']
]
function draft(i,old){
 const [title,label,extra,type]=actions[i]
 show(title)
 add(content,'small',t('O rascunho fica salvo apenas neste navegador.','Drafts are saved only in this browser.','El borrador solo se guarda en este navegador.'))
 const form=add(content,'form')
 const field=(text,kind,value)=>{
  const input=add(add(form,'label',text),kind?'input':'textarea')
  if(kind)input.type=kind
  if(kind==='number'){input.min='.01';input.step='.01'}
  input.required=true;input.maxLength=kind?100:1200;input.value=value||''
  return input
 }
 const first=field(label,'text',old?.first),second=field(extra,type,old?.second)
 const submit=add(form,'button',t('Salvar rascunho','Save draft','Guardar borrador'),'primary');submit.type='submit'
 form.onsubmit=e=>{
  e.preventDefault()
  if(!first.value.trim()||!second.value.trim())return
  const record={i,first:first.value.trim(),second:second.value.trim()}
  if(old)Object.assign(old,record);else state.drafts.unshift(record)
  save();drafts()
 }
}
function drafts(){
 show(t('Meus rascunhos','My drafts','Mis borradores'))
 if(!state.drafts.length)add(content,'p',t('Nenhum rascunho salvo.','No saved drafts.','No hay borradores guardados.'))
 state.drafts.forEach((d,i)=>row(content,d.first,actions[d.i][0],null,()=>{if(d.i===0){modal.close();location.hash='novidades/antiga-'+i}else draft(d.i,d)}))
 const empty=content.querySelector('p')
 if(empty)empty.hidden=true
 const target=add(content,'div')
 const groups=[
  ['novidades','novidades','Novidade',r=>aspieConteudoPainel.registro(r).draft?.pt?.title],
  ['aulas','aulas','Aula',r=>!r.published||r.alteracoesNaoPublicadas?r.title:undefined],
  ['calendario','eventos','Evento',r=>aspieCalendarioDiretoria.registro(r).draft?.names?.[0]]
 ]
 for(const [module,resource,label,title] of groups){
  if(!ver(module))continue
  const area=add(target,'div')
  const loading=add(area,'small','Carregando · '+label+'…')
  aspieConteudoPainel.todas(aspieApi.get,'/api/diretoria/'+resource).then(rows=>{
   if(!modal.open||!area.isConnected)return
   loading.remove()
   for(const item of rows){
    const name=title(item)
    if(name===undefined)continue
    empty?.remove()
    row(area,name||'Sem título',label,null,()=>{modal.close();location.hash=module+'/'+item.id})
   }
  }).catch(err=>{empty?.remove();loading.textContent='Falha ao carregar · '+label+' · '+err.message;loading.role='alert'})
    .finally(()=>{if(empty&&!target.querySelector('small'))empty.hidden=false})
 }
 if(empty&&!target.children.length)empty.hidden=false
}
$('#drafts').onclick=drafts
// Atalhos de criação só para quem edita o módulo: novidade, aula, evento, cobrança, associado.
;['novidades','aulas','calendario','financeiro','associados'].flatMap((m,i)=>aspieSessao.podeEditar(pessoa,m)?[i]:[]).forEach(i=>button($('#actions'),actions[i][0],()=>i===3?location.hash="cobrancas":i===4?directory.create():i===1?location.hash="aulas/nova":i===2?location.hash="calendario/novo":location.hash="novidades/nova",''))
const bellLabel=$('#bell').getAttribute('aria-label')
function bell(){
 const total=queues.reduce((n,q,i)=>n+pending(i),0)
 $('#bell').classList.toggle('alert',localStorage.getItem('aspie-board-notifications')!=='0'&&(total>0||painel.erroFila))
 $('#bell').setAttribute('aria-label',bellLabel+(total?' · '+total:'')+(painel.erroFila?' · '+t('erro ao carregar','failed to load','error al cargar'):''))
}
function render(){indicadores();drawQueue($('#queue'));bell();registrations();events($('#events'));finance()}
setupLessons({$,add,button,modal,show,content,render,read,t,members})
ledger.start()
setupAdmin({$,show,modal,content,atualizarPainel:carregarPainel})
setupSiteEditor({$,show,modal,content})
setupClub({$})
setupPhotos({$})
setupPress({$})
setupBoardCalendar({$,members,render:carregarPainel})
setupNewsBoard({$,state,save})
aspieChat.start(render)
// Dúvidas de aula usam a API de aulas e exigem a permissão desse módulo.
if(ver('contatos')&&ver('aulas')){
 const header=$('#inbox .imTitle')
 header.style.flexWrap='wrap'
 header.querySelector('small').textContent='Conversas gerais locais. A caixa geral ainda não recebe mensagens do servidor.'
 button(header,'Dúvidas das aulas',async()=>{
  show('Dúvidas das aulas')
  const target=add(content,'div')
  const status=add(target,'p','Buscando dúvidas sem resposta…')
  status.role='status'
  try{
   const rows=await aspieConteudoPainel.todas(aspieApi.get,'/api/diretoria/aulas')
   if(!target.isConnected)return
   const pending=rows.filter(x=>x.duvidasPendentes>0)
   status.textContent=pending.length?'Selecione a aula para ler e responder.':'Nenhuma dúvida pendente.'
   for(const x of pending)row(target,x.title,'Ver dúvidas',x.duvidasPendentes,()=>{
    modal.close();location.hash='aulas/'+x.id+'/duvidas'
   })
  }catch(e){status.textContent=e.message;status.role='alert'}
 })
}
carregarPainel()
const quick=$('#quickBtn')
if(!$('#actions').children.length)$('#quick').style.display='none'
function shortcuts(open){
 $('#actions').hidden=!open
 quick.setAttribute('aria-expanded',open)
}
quick.onclick=()=>shortcuts($('#actions').hidden)
document.addEventListener('click',e=>{if(!quick.contains(e.target))shortcuts(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#actions').hidden){shortcuts(false);quick.focus()}})
addEventListener('hashchange',()=>shortcuts(false))
$('#quick').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!$('#quick').contains(e.relatedTarget))shortcuts(false)
})
render()
})()
