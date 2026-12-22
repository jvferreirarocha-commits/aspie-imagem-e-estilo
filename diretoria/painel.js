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
addEventListener('pageshow',()=>{
 if(lang!==localStorage.getItem('aspie-lang'))location.reload()
 preferences();render()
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
$('.growth').lastChild.textContent=t('14 novos no mês','14 new this month','14 nuevos este mes')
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
const state={done:[],reminders:{},drafts:[],...read(key)}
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
const names=['Nara Pinto','Bia Lima','Leo Matos','Luiza Reis','Clara Rocha','Rita Dias','Iara Alves','Paula Leal','Dora Martins','Alice Souza','Raquel Castro','Lara Dias','Julia Luz','Maria Porto']
const queues=[
 [t('Solicitações para analisar','Applications to review','Solicitudes por revisar'),names.slice(7,13),t('Solicitação de associação','Membership application','Solicitud de membresía')],
 [t('Documentos corrigidos','Corrected documents','Documentos corregidos'),names.slice(3,5),t('Novo comprovante para revisão','New document for review','Nuevo documento para revisión')],
 [t('Pedido LGPD · prazo ','LGPD request · due ','Solicitud LGPD · plazo ')+day(shift(15)),[names[6]],t('Solicitação de acesso aos dados pessoais','Personal data access request','Solicitud de acceso a datos personales')],
 [t('Mensagens sem resposta','Unanswered messages','Mensajes sin respuesta'),names.slice(4,9),t('Dúvida sobre aulas e benefícios','Question about classes and benefits','Consulta sobre clases y beneficios')]
]
const pending=i=>i<2?directory.pending(i):i===2?aspieAdmin.open():aspieChat.pending()
function queue(i){
 modal.close()
 if(i===3)location.hash='mensagens'
 else if(i===2)location.hash='lgpd'
 else directory.requests(i)
}
function drawQueue(target){
 target.replaceChildren()
 queues.forEach(([label],i)=>{
  const count=pending(i).length
  if(i===2&&count)label='Pedidos LGPD · meta '+aspieAdmin.deadline(pending(i).at(-1))
  if(!count)return
  const b=button(target,'',()=>queue(i),'')
  add(b,'b',count);add(b,'span',label)
 })
 if(!target.children.length)add(target,'p',t('Tudo em dia.','All caught up.','Todo al día.'))
}
$('#bell').onclick=()=>{show(t('Pendências do dia','Today’s tasks','Pendientes de hoy'));drawQueue(add(content,'div',null,'pending'))}
const statuses=[t('Em dia','Current','Al día'),t('Em carência','Grace period','En período de gracia'),t('Vencido','Overdue','Vencido'),t('Suspenso','Suspended','Suspendido')]
const directory=setupDirectory({$,t,add,button,show,content,modal,row,read,statuses,render,now,shift,brl:amount=>(amount/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})})
const members=directory.members
$('#all').onclick=directory.list
const missing=[t('comprovante de matrícula','proof of enrollment','certificado de matrícula'),t('foto','photo','foto'),t('endereço','address','dirección'),t('certificado de formação','training certificate','certificado de formación')]
let tab=0
function registrations(){
 $('#tabs').replaceChildren();$('#stalled').replaceChildren()
 ;[t('Pagou, cadastro incompleto · 4','Paid, incomplete · 4','Pagó, registro incompleto · 4'),t('Aprovado, não pagou · 3','Approved, unpaid · 3','Aprobado, sin pago · 3')].forEach((v,i)=>{
  button($('#tabs'),v,()=>{tab=i;registrations()},'').setAttribute('aria-pressed',i===tab)
 })
 names.slice(tab?4:0,tab?7:4).forEach((name,i)=>{
  const date=day(shift(-10-i*2))
  const info=tab?t('Aprovação em ','Approved on ','Aprobación el ')+date+t(' · Pagamento pendente',' · Awaiting payment',' · Pago pendiente'):t('Pagou em ','Paid on ','Pagó el ')+date+t(' · Falta ',' · Missing ',' · Falta ')+missing[i]
  const line=row($('#stalled'),name,info,name.split(' ').map(n=>n[0]).join(''))
  line.firstChild.classList.add('avatar')
  if(state.reminders[name])add(line.children[1],'small',t('Último lembrete em ','Last reminder on ','Último recordatorio el ')+state.reminders[name])
  button(line,t('Lembrar','Remind','Recordar'),()=>{
   show(t('Lembrete de cadastro','Registration reminder','Recordatorio de registro'))
   add(content,'p',name+' · '+info)
   add(content,'p',t('Olá, ','Hello, ','Hola, ')+name.split(' ')[0]+'! '+(tab?t('Seu cadastro foi aprovado. Para ativar a associação, conclua o pagamento.','Your application was approved. Complete payment to activate your membership.','Tu registro fue aprobado. Completa el pago para activar tu membresía.'):t('Para concluir seu cadastro na ASPIE, precisamos do seguinte item — ','To complete your ASPIE registration, please provide your ','Para completar tu registro en ASPIE, necesitamos el siguiente documento — ')+missing[i]+'.'))
   add(content,'small',t('O registro fica neste navegador e não envia e-mail.','Saved in this browser. No email will be sent.','Se guarda en este navegador. No se enviará ningún correo.'))
   button(content,t('Registrar lembrete','Record reminder','Registrar recordatorio'),()=>{state.reminders[name]=new Date().toLocaleString(locale,{dateStyle:'short',timeStyle:'short'});save();modal.close()},'primary')
  })
 })
}
function schedule(){
 const presence=read('aspie:000:aulas:1')
 const lessons=catalogoAulas.map(c=>({id:c.id,title:c.title,date:new Date(c.start),desc:t('Aula · ','Class · ','Clase · ')+lessonTime(c)+' · '+(({1:38,2:12,3:7}[c.id]||0)+Number(!!presence[c.id]?.yes))+t(' presenças',' confirmed',' asistencias'),detail:c.name+' · '+c.desc}))
 const A=aspieAgenda
 const meetings=A.visible(A.board).map(e=>({event:e.id,title:A.title(e),date:A.stamp(e),desc:[e.city||e.format,e.time].join(' · '),detail:e.about||e.place||e.format}))
 return [...lessons,...meetings].filter(c=>c.date>=new Date()).sort((a,b)=>a.date-b.date)
}
function events(target,all=false){
 target.replaceChildren()
 const list=schedule()
 if(!list.length)add(target,'p',t('Nenhum compromisso agendado.','No upcoming events.','No hay eventos programados.'))
 list.slice(0,all?list.length:3).forEach(c=>{
  const line=row(target,c.title,c.desc,day(c.date))
  const edit=button(line,c.id?t('Editar aula','Edit class','Editar clase'):t('Editar evento','Edit event','Editar evento'),()=>{
   if(c.id)location.hash='aulas/'+c.id
   else calendar(c.event)
  })
  edit.setAttribute('aria-label',edit.textContent+' · '+c.title)
 })

}
function calendar(id){modal.close();location.hash='calendario'+(id?'/'+id:'')}
$('#calendar').onclick=()=>calendar()
addEventListener('storage',()=>events($('#events')))
const brl=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const ledger=setupFinance({$,members,brl,shift,now,t})
function finance(){
 const box=$('#money');box.replaceChildren()
 const {sums,upcoming}=ledger.summary()
 ;[...sums.map(brl),upcoming].forEach((v,i)=>{
  const cell=add(box,'div');add(cell,'div',v,'amount')
  add(cell,'small',[t('Recebido em ','Received in ','Recibido en ')+month,t('Em aberto no mês','Open this month','Pendiente del mes'),t('Em atraso no mês','Overdue this month','En mora del mes'),t('Vencem em 30 dias','Due within 30 days','Vencen en 30 días')][i])
 })
 button(box,t('Ver pagamentos','View payments','Ver pagos'),()=>location.hash='pagamentos','pill')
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
 // Rascunhos de novidades vêm da API (só para quem vê o módulo).
 if(aspieSessao.podeVer(pessoa,'novidades'))aspieConteudo.todas(aspieApi.get,'/api/diretoria/novidades').then(lista=>{
  const rows=lista.map(aspieConteudo.registro)
  if(!modal.open||!rows.some(r=>r.draft)||!content.querySelector('[data-news-drafts]'))return
  const target=content.querySelector('[data-news-drafts]')
  if(!state.drafts.length)content.querySelector('p')?.remove()
  for(const r of rows.filter(r=>r.draft))row(target,r.draft.pt.title||'Sem título','Novidade',null,()=>{modal.close();location.hash='novidades/'+r.id})
 }).catch(err=>{
  // Sem a lista da API, "Nenhum rascunho salvo" seria falso: avisa a falha no lugar.
  const target=modal.open&&content.querySelector('[data-news-drafts]')
  if(!target)return
  if(!state.drafts.length)content.querySelector('p')?.remove()
  add(target,'p',t('Não foi possível carregar os rascunhos de novidades. ','Could not load news drafts. ','No se pudieron cargar los borradores de novedades. ')+err.message).setAttribute('role','alert')
 })
 add(content,'div').dataset.newsDrafts='1'
}
$('#drafts').onclick=drafts
// Atalhos de criação só para quem edita o módulo: novidade, aula, evento, cobrança, associado.
;['novidades','aulas','calendario','financeiro','associados'].flatMap((m,i)=>aspieSessao.podeEditar(pessoa,m)?[i]:[]).forEach(i=>button($('#actions'),actions[i][0],()=>i===3?location.hash="cobrancas":i===4?directory.create():i===1?location.hash="aulas/nova":i===2?location.hash="calendario/novo":location.hash="novidades/nova",''))
function render(){directory.stats();drawQueue($('#queue'));$('#bell').classList.toggle('alert',localStorage.getItem('aspie-board-notifications')!=='0'&&queues.some((q,i)=>pending(i).length));registrations();events($('#events'));finance()}
setupLessons({$,add,button,modal,show,content,render,read,t,members})
ledger.start()
setupAdmin({$,render,show,modal,content,brl})
setupSiteEditor({$,show,modal,content})
setupClub({$})
setupPhotos({$})
setupPress({$})
setupBoardCalendar({$,members,render})
setupNewsBoard({$,state,save})
aspieChat.start(render)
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
