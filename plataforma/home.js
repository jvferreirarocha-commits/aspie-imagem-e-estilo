(()=>{
const events=[
  ['inaugural','28.03.2025','São Paulo','Evento inaugural ASPIE','Evento inaugural ASPIE','ASPIE inaugural event'],
  ['curitiba','24.05.2025','Curitiba','Experiência ASPIE','Experiencia ASPIE','ASPIE Experience'],
  ['sp','07.06.2025','São Paulo','Jornada ASPIE','Jornada ASPIE','ASPIE Day'],
  ['recife','12.08.2025','Recife','Jornada ASPIE','Jornada ASPIE','ASPIE Day'],
  ['online','24.02.2026','Online','Jornada ASPIE · Gestão financeira','Jornada ASPIE · Gestión financiera','ASPIE Day · Financial management'],
  ['cinema','30.04.2026','Curitiba','Pré-estreia de O Diabo Veste Prada 2','Preestreno de El diablo viste de Prada 2','The Devil Wears Prada 2 preview'],
  ['aluf','15.05.2026','São Paulo','Pré-congresso ASPIE na ALUF','Precongreso ASPIE en ALUF','ASPIE pre-congress at ALUF'],
  ['congresso','16.05.2026','São Paulo','I Congresso ASPIE','I Congreso ASPIE','First ASPIE Congress'],
  ['sephora','02.06.2026','Curitiba','Experiência ASPIE com Lancôme e Sephora','Experiencia ASPIE con Lancôme y Sephora','ASPIE Experience with Lancôme and Sephora'],
  ['portugal','18.09.2026','Portugal','Encontro ASPIE','Encuentro ASPIE','ASPIE gathering']
 ];
const q=s=>document.querySelector(s)
const t=(pt,en,es)=>document.documentElement.lang==='en'?en:document.documentElement.lang==='es'?es:pt
const fmt=(d,opts)=>d.toLocaleDateString(document.documentElement.lang,opts)
const key=d=>[d.getDate(),d.getMonth()+1,d.getFullYear()].map(x=>String(x).padStart(2,'0')).join('.')
const title=e=>e[t(3,5,4)]
const fromRecord=e=>{const [day,month,year]=e[1].split('.');return new Date(+year,month-1,+day)}
const noteKey=d=>'aspie-demo-note-'+key(d)
const note=d=>localStorage.getItem(noteKey(d))||''
const full=d=>fmt(d,{dateStyle:'full'})
let selected=new Date(),featured=7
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
function calendar(){
 const y=selected.getFullYear(),m=selected.getMonth(),start=new Date(y,m,1).getDay()
 q('#month').innerHTML=fmt(selected,{month:'long'})+' <span>'+y+'</span>'
 q('#week').replaceChildren()
 q('#days').replaceChildren()
 for(let i=0;i<42;i++){
  const day=new Date(y,m,i+1-start)
  if(i<7){
   const item=document.createElement('span')
   item.textContent=fmt(day,{weekday:'short'}).replace('.','').slice(0,3)
   q('#week').append(item)
  }
  const b=document.createElement('button'),id=key(day)
  const event=events.find(e=>e[1]===id)
  b.textContent=day.getDate()
  b.setAttribute('aria-pressed',id===key(selected))
  if(id===key(new Date()))b.setAttribute('aria-current','date')
  if(day.getMonth()!==m)b.classList.add('adjacent')
  if(event||note(day))b.classList.add('marked')
  b.title=full(day)+(event?' · '+title(event):'')+(note(day)?' · '+note(day):'')
  b.setAttribute('aria-label',b.title)
  b.onclick=()=>{
   selected=day
   if(event){featured=events.indexOf(event);photo()}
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
 if(ev){
  const row=document.createElement('div')
  row.className='note'
  const link=document.createElement('button')
  link.textContent=title(ev)+' ↗'
  link.onclick=()=>{featured=events.indexOf(ev);photo();openEvent()}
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
  remove.onclick=()=>{if(confirm(t('Excluir este lembrete?','Delete this reminder?','¿Eliminar este recordatorio?'))){localStorage.removeItem(noteKey(selected));calendar()}}
  row.append(span,remove)
  q('#notes').append(row)
 }
}
function move(delta){
 const y=selected.getFullYear(),m=selected.getMonth()+delta
 selected=new Date(y,m,Math.min(selected.getDate(),new Date(y,m+1,0).getDate()))
 calendar()
}
q('#prev').onclick=()=>move(-1)
q('#next').onclick=()=>move(1)
q('#today').onclick=()=>{selected=new Date();calendar()}
function photo(){
 const ev=events[featured]
 q('#shot').src='../assets/trajetoria/'+ev[0]+'.webp'
 q('#shot').style.objectPosition=ev[0]==='portugal'?'50% 42%':'50% 50%'
 q('#event strong').textContent=title(ev)
 q('#event small').textContent=ev[2]+' · '+fmt(fromRecord(ev),{dateStyle:'medium'})
}
q('#earlier').onclick=()=>{featured=(featured+events.length-1)%events.length;photo()}
q('#later').onclick=()=>{featured=(featured+1)%events.length;photo()}
function openView(name){
 modal.setAttribute('aria-label',name)
 modal.showModal()
}
q('#closeView').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>body.replaceChildren()
q('#expand').onclick=()=>{
 const card=q('.member').cloneNode(true)
 card.querySelector('button').remove()
 card.querySelector('.wave').remove()
 card.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
 body.replaceChildren(card)
 openView(q('#expand').title)
}
function openEvent(){
 const ev=events[featured]
 body.innerHTML='<img alt=""><div class="details"><h2></h2><p></p><button class="primary"></button></div>'
 body.querySelector('img').src=q('#shot').src
 body.querySelector('h2').textContent=title(ev)
 body.querySelector('p').textContent=q('#event small').textContent
 const link=body.querySelector('button')
 link.textContent=t('Ver no calendário','Show in calendar','Ver en el calendario')
 link.onclick=()=>{selected=fromRecord(ev);calendar();modal.close();q('#days [aria-pressed=true]').focus()}
 openView(title(ev))
}
q('#event').onclick=openEvent
q('#add').onclick=()=>{
 body.innerHTML='<form class="details"><h2></h2><p></p><label for="memo"></label><input id="memo" maxlength="120" required autocomplete="off"><button class="primary"></button></form>'
 body.querySelector('h2').textContent=q('#add').title
 body.querySelector('p').textContent=full(selected)
 body.querySelector('label').textContent=t('Lembrete neste navegador','Reminder in this browser','Recordatorio en este navegador')
 const input=q('#memo')
 input.value=note(selected)
 body.querySelector('button').textContent=t('Salvar','Save','Guardar')
 body.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  if(!input.value.trim()){input.value='';input.reportValidity();return}
  localStorage.setItem(noteKey(selected),input.value.trim())
  modal.close()
  calendar()
 }
 openView(q('#add').title)
 input.focus()
}
function render(){
 q('#agendaLabel').textContent=t('Minha agenda','My calendar','Mi agenda')
 q('#today').textContent=t('Hoje','Today','Hoy')
 label('#prev',t('Mês anterior','Previous month','Mes anterior'))
 label('#next',t('Próximo mês','Next month','Mes siguiente'))
 label('#expand',t('Ampliar carteirinha','Expand member card','Ampliar credencial'))
 label('#earlier',t('Evento anterior','Previous event','Evento anterior'))
 label('#later',t('Próximo registro','Next photo','Siguiente foto'))
 label('#closeView',t('Fechar','Close','Cerrar'))
 q('#kind').textContent=t('Membro efetivo','Full member','Miembro efectivo')
 q('.demo').textContent=t('Demonstração','Demo','Demostración')
 q('#number').textContent='ASPIE  •  000 042'
 q('#moments').textContent=t('Momentos ASPIE','ASPIE moments','Momentos ASPIE')
 calendar()
 photo()
}
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
window.addEventListener('storage',e=>{if(e.key?.startsWith('aspie-demo-note-'))calendar()})
render()
})()
