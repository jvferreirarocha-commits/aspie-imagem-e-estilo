function setupSchool({q,t,key,calendar}){
 const root=q('#school'),link=q('#classLink')

 const prefix='aspie:000:aulas:1'
 const read=()=>JSON.parse(localStorage.getItem(prefix)||'null')||{}
 let data=read(),filter=0,query='',criteria={},timer,active,tab=0
 const state=c=>data[c.id]||={}
 function save(){localStorage.setItem(prefix,JSON.stringify(data))}
 const escape=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const courses=catalogoAulas.map(c=>({...c,date:new Date(c.start),recording:c.video?'local':c.recording}))
 const days=d=>courses.filter(c=>key(c.date)===key(d)).sort((a,b)=>a.date-b.date)
 const notices=q('#notifications>p')
 const emptyNotice=notices.textContent
 function lessonNotices(){
  const alerts=courses.filter(c=>c.announced&&c.alerts?.[0]).sort((a,b)=>b.announced-a.announced)
  if(!alerts.length||localStorage.getItem('aspie-demo-alert-00')==='0'){notices.textContent=emptyNotice;return}
  notices.replaceChildren()
  for(const c of alerts.slice(0,4)){
   const a=document.createElement('a')
   a.href='#aulas/'+c.id
   a.textContent=t('Nova aula · ','New class · ','Nueva clase · ')+c.title
   a.style.cssText='padding:10px 0;color:#104faf;overflow-wrap:anywhere'
   a.onclick=closePanel
   notices.append(a)
  }
 }
 q('#bell').addEventListener('click',lessonNotices)
 const byId=id=>courses.find(c=>String(c.id)===String(id))
 const next=()=>courses.filter(c=>!c.recording&&lessonEnd(c)>Date.now()).sort((a,b)=>a.date-b.date)
 const day=d=>days(d)[0]
 const label=c=>(state(c).yes?'✓ ':'')+lessonTime(c)+' · '+c.title
 const date=c=>c.date.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'})
 const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
 const heart=icon('M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z'),check=icon('M4 12l5 5L20 6')
 const fav=c=>`<button class="ls-heart" data-love="${c.id}" aria-label="Favoritar ${escape(c.title)}" aria-pressed="${!!state(c).love}">${heart}</button>`
 const rsvp=c=>`<button class="ls-rsvp" data-presence="${c.id}" aria-pressed="${!!state(c).yes}">${state(c).yes?check+'Presença confirmada':'Confirmar presença'}</button>`
 function confirmClass(c){
  if(state(c).yes&&!confirm('Cancelar sua confirmação de presença?'))return
  state(c).yes=!state(c).yes;save();calendar()
  root.querySelectorAll(`[data-presence="${c.id}"]`).forEach(b=>{b.outerHTML=rsvp(c)})
  const msg=q('#ls-msg')
  if(msg){msg.textContent=state(c).yes?'Presença confirmada na demonstração.':'Confirmação cancelada.';setTimeout(()=>msg.textContent='',3000)}
 }
 function calendarRow(c,parent){
  const row=document.createElement('div')
  row.className='note ls-event'
  row.innerHTML=`<a href="#aulas/${c.id}">${escape(c.title)} ↗</a>${next().includes(c)?rsvp(c):''}`
  row.querySelector('button')?.addEventListener('click',()=>confirmClass(c))
  parent.append(row)
 }
 const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const tabs=['Todas','Próximas aulas','Gravadas','Favoritas','Materiais']
 const paths=['#aulas','#aulas/proximas','#aulas/gravadas','#aulas/favoritas','#aulas/materiais']
 const fold=q('#classFold'),menu=q('#class-links')
 const shortcuts=paths.slice(1).map(path=>{
  const item=document.createElement('a')
  item.href=path
  menu.firstElementChild.append(item)
  return item
 })
 fold.onclick=()=>{
  menu.inert=!menu.inert
  fold.setAttribute('aria-expanded',String(!menu.inert))
 }
 function syncMenu(){
  const labels=t(tabs,['All','Upcoming classes','Recordings','Favorites','Materials'],['Todas','Próximas clases','Grabadas','Favoritas','Materiales'])
  fold.setAttribute('aria-label',t('Submenu de aulas','Class submenu','Submenú de clases'))
  shortcuts.forEach((item,i)=>{
   item.textContent=labels[i+1]
   if(location.hash===paths[i+1])item.setAttribute('aria-current','page')
   else item.removeAttribute('aria-current')
  })
  if(location.hash==='#aulas')link.setAttribute('aria-current','page')
  else if(location.hash.startsWith('#aulas/'))link.setAttribute('aria-current','true')
  else link.removeAttribute('aria-current')
 }
 for(const item of [link,...shortcuts])item.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  query='';criteria={}
  if(mobile.matches)sidebar(false)
  if(item.hash===location.hash){e.preventDefault();route();q('main').scrollTop=0}
 }
 const pills=(items,n)=>`<div class="ls-tabs">${items.map((s,i)=>`<button data-tab="${i}" aria-pressed="${i===n}">${s}</button>`).join('')}</div>`
 function recording(c){
  if(c.video)return '<video controls playsinline controlslist="nodownload" style="width:100%;max-height:65vh;background:#071e41;border-radius:20px"></video>'
  return `<div class="ls-recording"><div><span class="eyebrow">Aula gravada · ${escape(c.duration)}</span><h2>${escape(c.title)}</h2><p>${escape(c.desc)}</p>
  <a href="${escape(c.recording)}" target="_blank" rel="noopener noreferrer">${icon('M7 4v16l13-8z')} Assistir no Zoom ↗</a>
  <small>Se o Zoom solicitar um código, use o enviado pela ASPIE.</small></div><img alt="ASPIE" src="${escape(c.img)}"></div>`
 }
 function card(c){
  if(c.recording)return `<article class="ls-card ls-real"><a href="#aulas/${c.id}"><div class="ls-photo"><img alt="" src="${escape(c.img)}"><span>${escape(c.duration)}</span><b>${icon('M7 4v16l13-8z')}</b></div><div><small>${escape(c.cat)} · ${date(c)}</small><h3>${escape(c.title)}</h3><div>${escape(c.name)}</div><strong>Ver aula →</strong></div></a>${fav(c)}</article>`
  const future=next().includes(c)
  return `<article class="ls-card"><a href="#aulas/${c.id}"><div class="ls-photo"><img src="${escape(c.img)}" alt="" loading="lazy"><span>${future?lessonTime(c):'Em breve'}</span><b>${icon('M7 4v16l13-8z')}</b></div><small>${escape(c.cat)} &nbsp; · &nbsp; ${date(c)}</small><h3>${escape(c.title)}</h3><div>${escape(c.name)}</div></a>${fav(c)}${future?rsvp(c):''}</article>`
 }
 function section(title,arr,rail=false,extra=''){
  if(!arr.length&&!extra)return ''
  const arrows=rail&&arr.length>1?`<div class="ls-arrows"><button data-step="-1" aria-label="Anterior">←</button><button data-step="1" aria-label="Próxima">→</button></div>`:''
  return `<section class="ls-section"><div class="ls-row"><h2>${title}</h2>${arrows}${extra}</div><div class="ls-grid ${rail?'ls-rail':''}">${arr.map(card).join('')}</div>${!arr.length?'<p>Nenhuma aula encontrada. Experimente outro filtro.</p>':''}</section>`
 }
 function hero(c){
  const live=Date.now()>=c.date
  return `<div class="ls-hero"><img src="${escape(c.img)}" alt=""><div class="ls-copy"><div class="eyebrow"><i></i>${live?'Ao vivo':'Próxima aula ao vivo'}</div><h2><a href="#aulas/${c.id}">${escape(c.title)}</a></h2><p>Com ${escape(c.name)}</p><p>${escape(c.desc)}</p><div class="ls-date">${icon('M3 5h18v16H3zM7 3v4m10-4v4M3 10h18')}${date(c)} &nbsp; · &nbsp; ${lessonTime(c)} (Brasília)</div><div class="ls-actions">${live?c.url?`<a target="_blank" rel="noopener noreferrer" href="${escape(c.url)}">Entrar na aula</a>`:'Link de transmissão indisponível':rsvp(c)}${active?'':`<a href="#aulas/${c.id}">Ver aula →</a>`}</div></div>${live?'':'<div class="ls-clock"></div>'}</div>`
 }
 function tick(){
  const c=active||next()[0],el=root.querySelector('.ls-clock')
  if(!active&&root.querySelector('.ls-hero')&&root.querySelector('.ls-hero h2 a').hash!=='#aulas/'+c?.id){route();return}
  if(active&&!active.recording&&lessonEnd(active)<=Date.now()&&q('#ls-watch .ls-hero')){route();return}
  if(!el||!c)return
  const m=Math.ceil((c.date-Date.now())/60000)
  if(m<=0){route();return}
  el.innerHTML=[Math.floor(m/1440),Math.floor(m/60)%24,m%60].map((v,i)=>`<span>${String(v).padStart(2,'0')}<small>${['dias','horas','min'][i]}</small></span>`).join('')
 }
 const attachments=c=>[...(c.pdf?[c.pdf]:[]),...(c.files||[])]
 const fileCount=c=>Number(!!c.material)+attachments(c).length
 const hasFile=c=>fileCount(c)>0
 function resources(c){
  if(!hasFile(c))return '<span class="ls-pending">Sem material publicado</span>'
  const pdf=attachments(c).map((file,i)=>`<button class="ls-asset" data-pdf="${c.id}" data-index="${i}">↓ Baixar ${escape(file.name)}</button>`).join('')
  if(!c.material)return pdf
  const file=[c.title,c.desc,...c.steps.map((s,i)=>`${i+1}. ${s}`),'Minhas anotações'].join('\n\n')
  return pdf+`<details class="ls-file"><summary>${icon('M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h5')}Ver notas ${icon('M6 9l6 6 6-6')}</summary>
   <div><b>Notas de apoio · TXT</b><ol>${c.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol></div></details>
   ${c.download===false?'':`<a class="ls-download"  download="ASPIE-${c.id}.txt" aria-label="Baixar notas de ${escape(c.title)}" title="Baixar notas (TXT)" href="data:text/plain;charset=utf-8,${encodeURIComponent(file)}">${icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5')}</a>`}`
 }
 function materials(arr,upcoming,controls){
  const period=c=>upcoming.includes(c)?'Próximas':'Realizadas'
  const available=c=>hasFile(c)?'Com material':'Sem material'
  const items=arr.filter(c=>(!criteria.period||criteria.period===period(c))&&(!criteria.files||criteria.files===available(c)))
  const rows=items.map(c=>`<article class="ls-material">
   <a class="ls-info${c.recording?' ls-brand':''}" href="#aulas/${c.id}"><img loading="lazy" alt="" src="${escape(c.img)}">
   <div><span class="ls-meta">${upcoming.includes(c)?'Próxima aula':'Aula realizada'} · ${date(c)}</span>
   <h3>${escape(c.title)}</h3><span>${escape(c.name)} · ${escape(c.cat)}</span></div></a>
   ${resources(c)}</article>`).join('')
  q('#ls-list').innerHTML=`<div class="ls-filters">${controls}</div><div class="ls-count"><h2>Materiais das aulas</h2><span role="status">${items.length} ${items.length===1?'aula':'aulas'}</span></div>
   <div class="ls-materials">${rows||'<p>Nenhuma aula encontrada. Tente outro termo ou limpe os filtros.</p>'}</div>`
 }
 function list(){
  const upcoming=next(),past=courses.filter(c=>c.recording||lessonEnd(c)<=Date.now()).sort((a,b)=>b.date-a.date)
  const compact=filter||query.trim()
  let arr=compact?[courses,upcoming,past.filter(c=>c.recording),courses.filter(c=>state(c).love),courses][filter]:past
  const select=(k,name,values)=>`<select aria-label="${name}" data-filter="${k}"><option value="">${name}</option>${[...new Set(values)].map(v=>`<option ${criteria[k]===v?'selected':''}>${escape(v)}</option>`).join('')}</select>`
  const extra=filter===4?select('period','Todas as datas',['Próximas','Realizadas'])+select('files','Disponibilidade',['Com material','Sem material']):''
  const controls='<div class="ls-select">'+extra+select('cat','Categoria',arr.map(c=>c.cat))+select('name','Palestrante',arr.map(c=>c.name))+select('year','Ano',arr.map(c=>String(c.date.getFullYear())))+(filter===1?'':select('order','Mais recentes',['Mais antigas']))+(filter===4?'<button data-clear>Limpar filtros</button>':'')+'</div>'
  arr=arr.filter(c=>normalize(c.title+' '+c.name+' '+c.cat).includes(normalize(query.trim()))&&['cat','name','year'].every(k=>!criteria[k]||criteria[k]===(k==='year'?String(c.date.getFullYear()):c[k]))).sort((a,b)=>((criteria.order||filter===1)?1:-1)*(a.date-b.date))
  if(filter===4)return materials(arr,upcoming,controls)
  q('#ls-list').innerHTML=(compact?'':(upcoming.length?hero(upcoming[0]):'')+section('Continue assistindo',past.filter(c=>state(c).pos&&!state(c).done),true)+section('Próximas aulas',upcoming,true))+section(compact?query?'Resultados':tabs[filter]:'Biblioteca de aulas',arr,false,controls)
  tick()
 }
 function overview(){
  root.innerHTML=`<div class="ls-row"><div><span class="eyebrow">Área do associado</span><h1>Aulas</h1></div><label class="ls-search">${icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6')}<input type="search" aria-label="Pesquisar aulas ou palestrantes" placeholder="Pesquisar aulas ou palestrantes"></label></div>${pills(tabs,filter)}<div id="ls-list"></div>`
  const input=root.querySelector('input')
  input.value=query;input.oninput=()=>{query=input.value;list()}
  list()
 }
 function details(c){
  root.innerHTML=`<a class="ls-back" href="${paths[filter]}">← Voltar para aulas</a><div class="ls-row"><h1>${escape(c.title)}</h1>${fav(c)}</div><p>${escape(c.name)} &nbsp; · &nbsp; ${date(c)} &nbsp; · &nbsp; ${c.recording?escape(c.duration)+(c.video?'':' · Zoom'):lessonTime(c)+' · Brasília'}</p>${pills(['Aula','Sobre a aula','Materiais'+(hasFile(c)?' ('+fileCount(c)+')':''),'Minhas dúvidas'],tab)}
  <div id="ls-watch">${c.recording?recording(c):next().includes(c)?hero(c):'<p>A gravação estará disponível em breve.</p>'}</div>
  <div id="ls-panel"></div>${section('Você também pode gostar',courses.filter(x=>x.cat===c.cat&&x!==c).slice(0,4))}`
  if(c.video)openLessonFile(c.video,q('#ls-watch video'))
  panel(c);tick()
 }
 function panel(c){
  const box=q('#ls-panel')
  q('#ls-watch').hidden=tab!==0
  box.hidden=!tab
  if(!tab)return
  const steps=`<ol>${c.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>`
  if(tab!==0)q('#ls-watch video')?.pause()
  if(tab===1)box.innerHTML=`<span class="eyebrow">${escape(c.cat)}</span><h2>${escape(c.name)}</h2><p>${escape(c.desc)}</p>${c.material?steps:""}<p>${escape(c.bio)}</p>`
  if(tab===2)box.innerHTML='<h2>Materiais da aula</h2><div class="ls-material ls-single">'+resources(c)+'</div>'
  if(tab===3){
   box.innerHTML=`<h2>Minhas dúvidas</h2><p>Converse com a diretoria sobre esta aula.</p><div id="ls-history"></div><form><textarea maxlength="2000" required placeholder="Escreva sua dúvida sobre esta aula…" aria-label="Sua dúvida"></textarea><div class="ls-actions"><button class="ls-rsvp">Enviar mensagem</button><button type="button" id="ls-chat">Ver conversa</button><button type="button" id="ls-draft">Salvar rascunho</button></div><p role="status"></p></form>`
   const field=box.querySelector('textarea'),topic='aula:'+c.id
   q('#ls-chat').onclick=()=>aspieChat.open('000:'+topic,c.title)
   box.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    if(!field.value.trim())return
    try{
     const id=aspieChat.send(topic,c.title,field.value)
     field.value='';aspieChat.open(id)
    }catch{box.querySelector('[role=status]').textContent='Não foi possível enviar. Tente novamente.'}
   }
   const drafts=state(c).drafts||=[]
   drafts.forEach((d,i)=>{
    const row=document.createElement('p'),del=document.createElement('button')
    row.className='ls-bubble';row.textContent=d.text
    del.textContent=d.date+' · Excluir';del.onclick=()=>{drafts.splice(i,1);save();panel(c)}
    const edit=document.createElement('button')
    edit.textContent='Usar rascunho';edit.onclick=()=>{field.value=d.text;field.focus()}
    row.append(edit,del);q('#ls-history').append(row)
   })
   q('#ls-draft').onclick=e=>{
    e.preventDefault()
    const text=box.querySelector('textarea').value.trim()
    if(text){drafts.push({text,date:new Date().toLocaleString('pt-BR')});save();panel(c)}
   }
  }
 }
 root.onchange=e=>{if(e.target.dataset.filter){criteria[e.target.dataset.filter]=e.target.value;list()}}
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.pdf){openLessonFile(attachments(byId(b.dataset.pdf))[b.dataset.index]);return}
  if(b.hasAttribute('data-clear')){criteria={};query='';root.querySelector('input').value='';list();return}
  const {love,presence,step,tab:n}=b.dataset
  if(love){
   const s=state(byId(love));s.love=!s.love;save()
   if(!active&&filter===3)list()
   else root.querySelectorAll(`[data-love="${love}"]`).forEach(x=>x.setAttribute('aria-pressed',s.love))
  }
  if(presence)confirmClass(byId(presence))
  if(step){
   const rail=b.closest('section').querySelector('.ls-grid')
   rail.scrollBy({left:step*(rail.firstElementChild.offsetWidth+22),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }

  if(n!==undefined){
   root.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b))
   if(active){tab=+n;panel(active)}
   else{
    filter=+n;criteria={}
    history.replaceState(history.state,'',paths[filter])
    syncMenu();list()
   }
  }
 }
 function route(){
  clearInterval(timer)
  const show=/^#aulas(\/|$)/.test(location.hash)
  link.querySelector('span').textContent=t('Aulas','Classes','Clases')
  syncMenu()
  root.hidden=!show
  root.querySelector('video')?.pause()
  root.replaceChildren()
  if(!show)return false
  active=courses.find(c=>String(c.id)===location.hash.split('/')[1]);tab=0
  if(active)details(active)
  else{
   const target=Math.max(0,paths.indexOf(location.hash))
   if(target!==filter){filter=target;criteria={};query=''}
   overview()
  }
  root.insertAdjacentHTML('beforeend','<div role="status" id="ls-msg"></div>')
  timer=setInterval(tick,15000)
  return true
 }
 return {route,next,day,days,label,calendarRow}
}
