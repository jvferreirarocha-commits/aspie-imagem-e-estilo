(()=>{
if(isOverdue)return
const events=aspieAlbums.events
const A=aspieAgenda
let meetings=A.visible(A.member)
const meetingLabel=e=>e.time+' · '+A.title(e)
const q=s=>document.querySelector(s)
const t=(pt,en,es)=>document.documentElement.lang==='en'?en:document.documentElement.lang==='es'?es:pt
const fmt=(d,opts)=>d.toLocaleDateString(document.documentElement.lang,opts)
const key=d=>[d.getDate(),d.getMonth()+1,d.getFullYear()].map(x=>String(x).padStart(2,'0')).join('.')
const title=e=>e[t(3,5,4)]
const fromRecord=e=>{const [day,month,year]=e[1].split('.');return new Date(+year,month-1,+day)}
// Lembretes pessoais, eventos e aulas vêm da API (um lembrete por dia, como a tela sempre mostrou).
// falhas: null enquanto carrega; depois, as fontes que não vieram (cada uma avisa, e sem lembretes não se cria lembrete).
let notas=new Map(),agenda={eventos:[],aulas:[]},falhas=null
const note=d=>notas.get(aspieConta.iso(d))?.texto||''
async function carregarAgenda(){
 const hoje=aspieConta.iso(new Date())
 const [ev,au,le]=await Promise.allSettled([aspieConta.todas('/api/eventos?de='+hoje),aspieConta.todas('/api/aulas'),aspieConta.todas('/api/lembretes')])
 const valor=r=>r.status==='fulfilled'?r.value:[]
 agenda={eventos:valor(ev),aulas:valor(au)}
 if(le.status==='fulfilled')notas=aspieConta.lembretesPorDia(le.value)
 falhas=['eventos','aulas','lembretes'].filter((_,i)=>[ev,au,le][i].status==='rejected')
 calendar()
}
const nomeFonte=f=>({eventos:t('eventos','events','eventos'),aulas:t('aulas','classes','clases'),lembretes:t('lembretes','reminders','recordatorios')})[f]
const full=d=>fmt(d,{dateStyle:'full'})
let selected=new Date(),featured=0
const modal=q('#viewer'),body=q('#bodyView')
function label(id,text){
 q(id).setAttribute('aria-label',text)
 q(id).title=text
}
for(let n=0;n<22;n++){
 const line=document.createElementNS('http://www.w3.org/2000/svg','use')
 line.setAttribute('href','#sweep')
 line.setAttribute('transform','translate('+n*3+' '+(-n*5)+') rotate('+n*.55+' 440 180)')
 q('.wave').append(line)
}
let weekly=false
function goCalendar(d){
 selected=d
 calendar()
 if(location.hash!=='#calendario')location.hash='calendario'
 else q('main').scrollTop=0
}
const gallery=setupGallery({q,t,title,fmt,fromRecord})
const school=setupSchool({q,t,key,calendar})
const benefitsRoute=setupBenefits({q,t})
const magazineRoute=setupMagazine({q,t})
function routeHome(){
 const reading=magazineRoute()
 const benefits=benefitsRoute()
 const studying=school.route()
 const browsing=gallery.route()
 const fullView=location.hash==='#calendario'
 q('.dashboard').hidden=fullView||browsing||studying||benefits||reading
 scheduleMoment()
 q('#planner').hidden=!fullView
 q('#home').setAttribute('aria-current',fullView||browsing||studying||benefits||reading?'false':'page')
 q('#calendarLink').setAttribute('aria-current',fullView?'page':'false')
 const name=reading?q('#magLink span').textContent:benefits?q('#benefitsLink span').textContent:studying?q('#classLink span').textContent:browsing?q('#galleryLink span').textContent:fullView?q('#calendarLink span').textContent:'Home'
 q('main').setAttribute('aria-label',name)
 document.title=name+' | ASPIE'
 q('main').scrollTop=0
}
function brief(){
 const now=new Date()
 q('#briefLabel').textContent=t('Minha agenda','My calendar','Mi agenda')
 q('.now b').textContent=fmt(now,{weekday:'long'})
 q('.now strong').textContent=now.getDate()
 q('.now span').textContent=fmt(now,{month:'long',year:'numeric'})
 q('.upcoming b').textContent=t('Próximos compromissos','Upcoming events','Próximos eventos')
 const next=q('#upcoming')
 next.setAttribute('aria-live','polite')
 next.replaceChildren()
 const hoje=aspieConta.iso(now)
 // Eventos da trajetória (álbuns) continuam vindo do front; o resto vem da API.
 const historia=events.map(ev=>({date:aspieConta.iso(fromRecord(ev)),names:[title(ev)]}))
 const lista=aspieConta.proximos({eventos:[...historia,...agenda.eventos],aulas:agenda.aulas,lembretes:[...notas.values()]},hoje,document.documentElement.lang)
 for(const {dia,texto} of lista){
  const day=aspieConta.dia(dia),button=document.createElement('button')
  button.innerHTML='<time></time><span></span>'
  button.querySelector('time').textContent=fmt(day,{day:'2-digit',month:'2-digit'})
  button.querySelector('time').dateTime=dia
  button.querySelector('span').textContent=texto
  button.title=texto
  button.onclick=()=>goCalendar(day)
  next.append(button)
 }
 if(!lista.length)next.textContent=!falhas?t('Carregando compromissos…','Loading events…','Cargando eventos…'):falhas.length===3?t('Não foi possível carregar seus compromissos.','Unable to load your events.','No se pudieron cargar tus eventos.'):t('Nenhum compromisso agendado.','No upcoming events.','No hay eventos programados.')
 if(falhas?.length&&falhas.length<3){
  const aviso=document.createElement('small')
  aviso.style.display='block'
  aviso.textContent=t('Não foi possível carregar: ','Unable to load: ','No se pudo cargar: ')+falhas.map(nomeFonte).join(', ')+'.'
  next.append(aviso)
 }
 q('#quick span').textContent=note(now)?t('Editar lembrete de hoje','Edit today’s reminder','Editar recordatorio de hoy'):t('Lembrete para hoje','Reminder for today','Recordatorio para hoy')
}
q('#fold').onclick=()=>{
 const open=q('#fold').getAttribute('aria-expanded')!=='true'
 q('#fold').setAttribute('aria-expanded',String(open))
 q('#home-links').inert=!open
}
q('#wallet').onclick=()=>{if(mobile.matches)sidebar(false);q('#expand').click()}
q('#calendarLink').onclick=()=>{if(mobile.matches)sidebar(false)}
q('#quick').onclick=()=>{selected=new Date();calendar();q('#add').click()}
q('#monthly').onclick=()=>{weekly=false;calendar()}
q('#weekly').onclick=()=>{weekly=true;calendar()}
window.addEventListener('hashchange',routeHome)
window.addEventListener('pageshow',brief)

function calendar(){
 brief()
 q('#planner').classList.toggle('weekly',weekly)
 q('#monthly').setAttribute('aria-pressed',String(!weekly))
 q('#weekly').setAttribute('aria-pressed',String(weekly))
 label('#prev',weekly?t('Semana anterior','Previous week','Semana anterior'):t('Mês anterior','Previous month','Mes anterior'))
 label('#next',weekly?t('Próxima semana','Next week','Semana siguiente'):t('Próximo mês','Next month','Mes siguiente'))
 const y=selected.getFullYear(),m=selected.getMonth(),start=new Date(y,m,1).getDay()
 q('#month').innerHTML=fmt(selected,{month:'long'})+' <span>'+y+'</span>'
 q('#week').replaceChildren()
 q('#days').replaceChildren()
 const first=weekly?selected.getDate()-selected.getDay():1-start
 const count=weekly?7:Math.ceil((start+new Date(y,m+1,0).getDate())/7)*7
 for(let i=0;i<count;i++){
  const day=new Date(y,m,i+first)
  if(i<7){
   const item=document.createElement('span')
   item.textContent=fmt(day,{weekday:'short'}).replace('.','').slice(0,3)
   q('#week').append(item)
  }
  const b=document.createElement('button'),id=key(day)
  const event=events.find(e=>e[1]===id)
  function part(css,text){
   const el=document.createElement('span')
   el.className=css;el.textContent=text;b.append(el)
  }
  if(weekly)part('weekday',fmt(day,{weekday:'short'}))
  part('daynum',day.getDate())
  const lesson=school.day(day)
  if(lesson)part('chip',school.label(lesson))
  if(event)part('chip',title(event))
  const entries=meetings.filter(e=>e.date===A.iso(day))
  for(const e of entries)part('chip meeting',meetingLabel(e))
  if(note(day))part('chip personal',note(day))
  b.setAttribute('aria-pressed',id===key(selected))
  if(id===key(new Date()))b.setAttribute('aria-current','date')
  if(day.getMonth()!==m)b.classList.add('adjacent')
  if(event||lesson||entries.length||note(day))b.classList.add('marked')
  b.title=full(day)+entries.map(e=>' · '+meetingLabel(e)).join('')+(lesson?' · '+school.label(lesson):'')+(event?' · '+title(event):'')+(note(day)?' · '+note(day):'')
  b.setAttribute('aria-label',b.title)
  b.onclick=()=>{
   selected=day
   calendar()
   q('#days [aria-pressed=true]').focus({preventScroll:true})
  }
  q('#days').append(b)
 }
 const ev=events.find(e=>e[1]===key(selected)),text=note(selected)
 q('.datebox span').textContent=fmt(selected,{month:'short'}).replace('.','')
 q('.datebox strong').textContent=selected.getDate()
 q('#summary').innerHTML='<b></b><span></span>'
 q('#summary b').textContent=fmt(selected,{weekday:'long'})
 q('#summary span').textContent=ev?ev[2]:text?t('Lembrete pessoal','Personal reminder','Recordatorio personal'):t('Nenhum compromisso','No scheduled events','Sin compromisos')
 label('#add',text?t('Editar lembrete','Edit reminder','Editar recordatorio'):t('Adicionar lembrete','Add reminder','Añadir recordatorio'))
 q('#add path').setAttribute('d',text?'m3 21 1-5L17 3l4 4L8 20zM14 6l4 4':'M5 12h14M12 5v14')
 q('#notes').replaceChildren()
 const lesson=school.day(selected)
 if(lesson){
  q('#summary span').textContent=school.label(lesson)
  for(const course of school.days(selected))school.calendarRow(course,q('#notes'))
 }
 for(const e of meetings.filter(e=>e.date===A.iso(selected))){
  if(!ev&&!lesson)q('#summary span').textContent=A.title(e)
  const entry=document.createElement('div')
  entry.className='meetingEntry'
  const head=document.createElement('strong')
  head.textContent=meetingLabel(e)
  entry.append(head)
  const details=document.createElement('small')
  details.textContent=[e.format,e.city,e.format!=='Online'&&e.place,e.about].filter(Boolean).join(' · ')
  entry.append(details)
  for(const [dest,caption] of [[e.online,t('Entrar no evento','Join event','Entrar al evento')],[e.signup,t('Inscrição','Register','Inscripción')]]){
   if(!A.safeLink(dest))continue
   const a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';a.href=dest;a.textContent=caption+' ↗';entry.append(a)
  }
  q('#notes').append(entry)
 }
 if(ev){
  const row=document.createElement('div')
  row.className='note'
  const link=document.createElement('button')
  link.textContent=title(ev)+' ↗'
  link.onclick=()=>openEvent(ev)
  row.append(link)
  q('#notes').append(row)
 }
 if(text){
  const row=document.createElement('div')
  row.className='note'
  const span=document.createElement('span')
  span.textContent=text
  const remove=document.createElement('button')
  remove.textContent=t('Excluir','Delete','Eliminar')
  remove.onclick=async()=>{
   if(!confirm(t('Excluir este lembrete?','Delete this reminder?','¿Eliminar este recordatorio?')))return
   const dia=aspieConta.iso(selected),atual=notas.get(dia)
   remove.disabled=true
   try{
    await aspieApi.delete('/api/lembretes/'+encodeURIComponent(atual.id))
    notas.delete(dia)
    calendar()
    q('#add').focus()
   }catch(erro){remove.disabled=false;alert(erro.message)}
  }
  row.append(span,remove)
  q('#notes').append(row)
 }
}
function move(delta){
 if(weekly){selected=new Date(selected.getFullYear(),selected.getMonth(),selected.getDate()+delta*7);calendar();return}
 const y=selected.getFullYear(),m=selected.getMonth()+delta
 selected=new Date(y,m,Math.min(selected.getDate(),new Date(y,m+1,0).getDate()))
 calendar()
}
q('#prev').onclick=()=>move(-1)
q('#next').onclick=()=>move(1)
q('#today').onclick=()=>{selected=new Date();calendar()}
const momentPhotos=q('.moment-photos')
let momentLabels=[],slides=[],rows=[],revision=-1
async function syncAlbums(){
 const data=await aspieAlbums.load()
 if(data.revision<=revision)return
 revision=data.revision
 aspieAlbums.release(rows)
 rows=data.rows
 gallery.update(rows)
 slides=rows.filter(a=>a.rotate).sort((a,b)=>Number(b.featured)-Number(a.featured))
 featured=0
 momentPhotos.replaceChildren()
 q('.moment-captions').replaceChildren()
 q('.memories').hidden=!slides.length
 momentLabels=slides.map(()=>{
 const label=document.createElement('span')
 label.innerHTML='<strong></strong><small></small>'
 q('.moment-captions').append(label)
 return label
})
 refreshMoments()
 scheduleMoment()
}
const eventImage=ev=>rows.find(a=>a.id===ev[0])?.photos[0].src||'../assets/trajetoria/'+ev[0]+'.webp'
const eventDate=ev=>ev[2]+' · '+fmt(fromRecord(ev),{dateStyle:'medium'})
let momentTimer,rotation=0
function refreshMoments(){
 q('#event').setAttribute('aria-label',t('Momentos ASPIE · Abrir galeria','ASPIE moments · Open gallery','Momentos ASPIE · Abrir galería'))
 slides.forEach(({ev},i)=>{
  momentLabels[i].querySelector('strong').textContent=title(ev)
  momentLabels[i].querySelector('small').textContent=ev[1]?eventDate(ev):ev[2]
 })
}
function scheduleMoment(){
 clearTimeout(momentTimer)
 const token=++rotation
 if(slides.length===0||document.hidden||q('.dashboard').hidden)return
 // Decode before fading in, keeping the last loaded image underneath.
 async function advance(index,remaining){
  if(token!==rotation||!remaining)return
  const next=new Image()
  next.alt=''
  next.style.objectPosition=slides[index].id==='portugal'?'50% 42%':'50% 50%'
  next.src=slides[index].photos[0].src
  try{await next.decode()}catch{
   return advance((index+1)%slides.length,remaining-1)
  }
  if(token!==rotation)return
  if(momentPhotos.children.length>1)momentPhotos.firstElementChild.remove()
  momentPhotos.append(next)
  momentLabels[featured].classList.remove('current')
  featured=index
  momentLabels[featured].classList.add('current')
  if(slides.length>1)momentTimer=setTimeout(()=>advance((featured+1)%slides.length,slides.length),5000)
 }
 if(momentPhotos.childElementCount)momentTimer=setTimeout(()=>advance((featured+1)%slides.length,slides.length),5000)
 else advance(featured,slides.length)
}
document.addEventListener('visibilitychange',scheduleMoment)
function openView(name){
 modal.setAttribute('aria-label',name)
 modal.showModal()
}
q('#closeView').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>{
 modal.classList.remove('enlarged')
 body.replaceChildren()
}
q('#expand').onclick=()=>{
 const card=q('.member').cloneNode(true)
 card.querySelector('button').remove()
 card.querySelector('#sweep').id='bigSweep'
 card.querySelectorAll('.wave use').forEach(el=>el.setAttribute('href','#bigSweep'))
 card.querySelectorAll('[id]:not(#bigSweep)').forEach(el=>el.removeAttribute('id'))
 body.replaceChildren(card)
 if(carteirinha?.qrSvg){
  // O SVG vem da API; como imagem, nada dele roda na página.
  const fig=document.createElement('figure'),img=new Image(),legenda=document.createElement('figcaption')
  fig.className='qr'
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(carteirinha.qrSvg)
  img.alt=t('QR code para conferir a carteirinha','QR code to verify the member card','Código QR para verificar la credencial')
  legenda.textContent=t('Mostre este código para conferirem que sua associação está válida.','Show this code so others can check that your membership is valid.','Muestra este código para verificar que tu membresía está vigente.')
  fig.append(img,legenda)
  body.append(fig)
 }
 modal.classList.add('enlarged')
 openView(q('#expand').title)
}
function openEvent(ev){
 body.innerHTML='<img alt=""><div class="details"><h2></h2><p></p><button class="primary"></button></div>'
 body.querySelector('img').src=eventImage(ev)
 body.querySelector('h2').textContent=title(ev)
 body.querySelector('p').textContent=eventDate(ev)
 const link=body.querySelector('button')
 link.textContent=t('Ver no calendário','Show in calendar','Ver en el calendario')
 link.onclick=()=>{modal.close();goCalendar(fromRecord(ev));routeHome();q('#days [aria-pressed=true]').focus()}
 const album=document.createElement('a')
 album.href='#galeria/'+ev[0]
 album.className='seeAlbum'
 album.textContent=t('Ver álbum','View album','Ver álbum')+' →'
 album.onclick=()=>modal.close()
 if(rows.some(a=>a.id===ev[0]))link.after(album)
 openView(title(ev))
}
q('#add').onclick=()=>{
 // Sem a lista de lembretes, um lembrete novo poderia duplicar o do dia: só deixa tentar carregar de novo.
 if(!falhas||falhas.includes('lembretes')){
  body.innerHTML='<div class="details"><h2></h2><p id="memoErro" role="alert"></p><button class="primary" type="button"></button></div>'
  body.querySelector('h2').textContent=q('#add').title
  q('#memoErro').textContent=falhas?t('Não foi possível carregar seus lembretes.','Unable to load your reminders.','No se pudieron cargar tus recordatorios.'):t('Seus lembretes ainda estão carregando.','Your reminders are still loading.','Tus recordatorios aún se están cargando.')
  const tentar=body.querySelector('button')
  tentar.textContent=t('Tentar de novo','Try again','Intentar de nuevo')
  tentar.onclick=async()=>{
   tentar.disabled=true
   await carregarAgenda()
   // Reabre depois do evento close, que limpa o conteúdo do diálogo.
   modal.addEventListener('close',()=>q('#add').click(),{once:true})
   modal.close()
  }
  openView(q('#add').title)
  tentar.focus()
  return
 }
 body.innerHTML='<form class="details"><h2></h2><p></p><label for="memo"></label><input id="memo" maxlength="120" required autocomplete="off" aria-describedby="memoErro"><p id="memoErro" role="alert"></p><button class="primary"></button></form>'
 body.querySelector('h2').textContent=q('#add').title
 body.querySelector('p').textContent=full(selected)
 body.querySelector('label').textContent=t('Lembrete','Reminder','Recordatorio')
 const input=q('#memo')
 input.value=note(selected)
 body.querySelector('button').textContent=t('Salvar','Save','Guardar')
 body.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  if(!input.value.trim()){input.value='';input.reportValidity();return}
  const dia=aspieConta.iso(selected),atual=notas.get(dia),texto=input.value.trim(),salvar=body.querySelector('form button')
  salvar.disabled=true
  try{
   const r=atual?await aspieApi.patch('/api/lembretes/'+encodeURIComponent(atual.id),{texto}):await aspieApi.post('/api/lembretes',{dia,texto})
   notas.set(dia,r.data)
   modal.close()
   calendar()
  }catch(erro){
   q('#memoErro').textContent=erro.message
   input.setAttribute('aria-invalid','true')
   input.focus()
   salvar.disabled=false
  }
 }
 openView(q('#add').title)
 input.focus()
}
function render(){
 q('#wallet').textContent=t('Carteirinha digital','Digital member card','Credencial digital')
 q('#calendarLink span').textContent=t('Calendário','Calendar','Calendario')
 q('#monthly').textContent=t('Mês','Month','Mes')
 q('#weekly').textContent=t('Semana','Week','Semana')
 label('#openCalendar',t('Abrir calendário','Open calendar','Abrir calendario'))
 q('.bulletin h2').textContent=t('Novidades da ASPIE','ASPIE news','Novedades de ASPIE')
 q('.empty-news b').textContent=t('Ainda não há publicações.','No posts yet.','Aún no hay publicaciones.')
 q('.empty-news p').textContent=t('Os comunicados da diretoria vão aparecer aqui.','News from the board will appear here.','Aquí aparecerán los comunicados de la dirección.')
 routeHome()
 q('#agendaLabel').textContent=t('Minha agenda','My calendar','Mi agenda')
 q('#today').textContent=t('Hoje','Today','Hoy')
 label('#prev',t('Mês anterior','Previous month','Mes anterior'))
 label('#next',t('Próximo mês','Next month','Mes siguiente'))
 label('#expand',t('Ampliar carteirinha','Expand member card','Ampliar credencial'))
 label('#closeView',t('Fechar','Close','Cerrar'))
 q('#kind').textContent=t(['Membro efetivo','Membro estudante','Membro afiliado','Membro honorário'],['Full member','Student member','Affiliate member','Honorary member'],['Miembro efectivo','Miembro estudiante','Miembro afiliado','Miembro honorario'])[aspieSessao.indiceModalidade(aspieSessao.pessoa())]??aspieSessao.pessoa()?.associada?.modalidade??''
 q('.demo').textContent=!carteirinha?'':carteirinha.validade?t('Válida até ','Valid until ','Válida hasta ')+aspieConta.dataCurta(carteirinha.validade,document.documentElement.lang):t('Sem vencimento','No expiry','Sin vencimiento')
 q('.demo').hidden=!carteirinha
 q('#number').textContent='ASPIE  •  '+aspieSessao.numeroFormatado(aspieSessao.pessoa()?.associada?.numero)
 q('.member h2').textContent=aspieSessao.pessoa()?.nome||''
 q('#moments').textContent=t('Momentos ASPIE','ASPIE moments','Momentos ASPIE')
 calendar()
 refreshMoments()
}
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
function reloadAgenda(){meetings=A.visible(A.member);calendar()}
window.addEventListener('storage',e=>{if(e.key===A.key||e.key===null)reloadAgenda()})
addEventListener('pageshow',reloadAgenda)
q('#bell').addEventListener('click',()=>queueMicrotask(()=>{
 if(!alertsControl.enabled()||localStorage.getItem('aspie-demo-alert-20')==='0')return
 const list=q('#notifications>p')
 list.querySelectorAll('[data-meeting]').forEach(a=>a.remove())
 for(const e of meetings.filter(e=>e.notify&&A.stamp(e)>=new Date()).slice(0,3).reverse()){
  if(!list.querySelector('a'))list.replaceChildren()
  const a=document.createElement('a');a.dataset.meeting=e.id;a.href='#calendario'
  a.textContent=e.date.slice(5).split('-').reverse().join('/')+' · '+meetingLabel(e)
  a.onclick=()=>{closePanel();goCalendar(new Date(e.date+'T12:00:00'))}
  list.prepend(a)
 }
}))
let carteirinha=null
render()
carregarAgenda()
aspieApi.get('/api/associada/carteirinha').then(r=>{carteirinha=r.data;render()},()=>{})
addEventListener('pageshow',e=>{if(e.persisted)carregarAgenda()})
syncAlbums()
aspieAlbums.listen(syncAlbums)
addEventListener('pageshow',e=>{if(e.persisted)syncAlbums()})
})()
