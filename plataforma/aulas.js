function setupSchool({q,t,key,calendar}){
 const root=q('#school'),link=q('#classLink')
 link.onclick=()=>{if(mobile.matches)sidebar(false)}
 const prefix='aspie:000:aulas:1'
 const read=()=>JSON.parse(localStorage.getItem(prefix)||'null')||{6:{pos:9},4:{pos:18},5:{pos:6},8:{pos:30,done:true}}
 let data=read(),filter=0,query='',criteria={},timer,active,tab=0
 const state=c=>data[c.id]||={}
 function save(){localStorage.setItem(prefix,JSON.stringify(data))}
 const courses=aulasDemo.map((c,i)=>({...c,date:new Date(['2026-12-22','2027-01-12','2027-02-09',...Array.from({length:7},(_,j)=>`2026-${String(11-j).padStart(2,'0')}-10`)][i]+'T19:30:00-03:00'),video:i>2?`aulas/${c.id}.mp4`:null}))
 const next=()=>courses.filter(c=>!c.video&&+c.date+36e5>Date.now()).sort((a,b)=>a.date-b.date)
 const day=d=>courses.find(c=>key(c.date)===key(d))
 const label=c=>(state(c).yes?'✓ ':'')+'19h30 · '+c.title
 const date=c=>c.date.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'})
 const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
 const heart=icon('M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z'),check=icon('M4 12l5 5L20 6')
 const fav=c=>`<button class="ls-heart" data-love="${c.id}" aria-label="Favoritar ${c.title}" aria-pressed="${!!state(c).love}">${heart}</button>`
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
  row.innerHTML=`<a href="#aulas/${c.id}">${c.title} ↗</a>${next().includes(c)?rsvp(c):''}`
  row.querySelector('button')?.addEventListener('click',()=>confirmClass(c))
  parent.append(row)
 }
 const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const tabs=['Todas','Próximas aulas','Gravadas','Favoritas','Materiais']
 const pills=(items,n)=>`<div class="ls-tabs">${items.map((s,i)=>`<button data-tab="${i}" aria-pressed="${i===n}">${s}</button>`).join('')}</div>`
 function card(c){
  const s=state(c),future=next().includes(c)
  return `<article class="ls-card"><a href="#aulas/${c.id}"><div class="ls-photo"><img src="${c.img}" alt="" loading="lazy"><span>${future?'19h30':c.video?s.done?'✓ Concluída':s.pos?`${Math.ceil(30-s.pos)} s restantes`:'00:30':'Em breve'}</span>${s.pos?`<i style="width:${Math.min(100,s.pos/30*100)}%"></i>`:''}<b>${icon('M7 4v16l13-8z')}</b></div><small>${c.cat} &nbsp; · &nbsp; ${date(c)}</small><h3>${c.title}</h3><div>${c.name}</div></a>${fav(c)}${future?rsvp(c):''}</article>`
 }
 function section(title,arr,rail=false,extra=''){
  if(!arr.length&&!extra)return ''
  const arrows=rail&&arr.length>1?`<div class="ls-arrows"><button data-step="-1" aria-label="Anterior">←</button><button data-step="1" aria-label="Próxima">→</button></div>`:''
  return `<section class="ls-section"><div class="ls-row"><h2>${title}</h2>${arrows}${extra}</div><div class="ls-grid ${rail?'ls-rail':''}">${arr.map(card).join('')}</div>${!arr.length?'<p>Nenhuma aula encontrada. Experimente outro filtro.</p>':''}</section>`
 }
 function hero(c){
  const live=Date.now()>=c.date
  return `<div class="ls-hero"><img src="${c.img}" alt=""><div class="ls-copy"><div class="eyebrow"><i></i>${live?'Ao vivo':'Próxima aula ao vivo'}</div><h2><a href="#aulas/${c.id}">${c.title}</a></h2><p>Com ${c.name}</p><p>${c.desc}</p><div class="ls-date">${icon('M3 5h18v16H3zM7 3v4m10-4v4M3 10h18')}${date(c)} &nbsp; · &nbsp; 19h30 (Brasília)</div><div class="ls-actions">${live?c.url?`<a href="${c.url}">Entrar na aula</a>`:'Transmissão indisponível na demonstração':rsvp(c)}${active?'':`<a href="#aulas/${c.id}">Ver aula →</a>`}</div></div>${live?'':'<div class="ls-clock"></div>'}</div>`
 }
 function tick(){
  const c=active||next()[0],el=root.querySelector('.ls-clock')
  if(!el||!c)return
  const m=Math.ceil((c.date-Date.now())/60000)
  if(m<=0){route();return}
  el.innerHTML=[Math.floor(m/1440),Math.floor(m/60)%24,m%60].map((v,i)=>`<span>${String(v).padStart(2,'0')}<small>${['dias','horas','min'][i]}</small></span>`).join('')
 }
 const hasFile=c=>c.material===true
 function resources(c){
  if(!hasFile(c))return '<span class="ls-pending">Sem material publicado</span>'
  const file=[c.title,c.desc,...c.steps.map((s,i)=>`${i+1}. ${s}`),'Minhas anotações'].join('\n\n')
  return `<details class="ls-file"><summary>${icon('M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h5')}Ver roteiro ${icon('M6 9l6 6 6-6')}</summary>
   <div><b>Roteiro de prática · TXT</b><ol>${c.steps.map(s=>`<li>${s}</li>`).join('')}</ol></div></details>
   <a class="ls-download" download="ASPIE-${c.id}.txt" aria-label="Baixar roteiro de ${c.title}" title="Baixar roteiro (TXT)" href="data:text/plain;charset=utf-8,${encodeURIComponent(file)}">${icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5')}</a>`
 }
 function materials(arr,upcoming,controls){
  const period=c=>upcoming.includes(c)?'Próximas':'Realizadas'
  const available=c=>hasFile(c)?'Com material':'Sem material'
  const items=arr.filter(c=>(!criteria.period||criteria.period===period(c))&&(!criteria.files||criteria.files===available(c)))
  const rows=items.map(c=>`<article class="ls-material">
   <a class="ls-info" href="#aulas/${c.id}"><img loading="lazy" alt="" src="${c.img}">
   <div><span class="ls-meta">${upcoming.includes(c)?'Próxima aula':'Aula realizada'} · ${date(c)}</span>
   <h3>${c.title}</h3><span>${c.name} · ${c.cat}</span></div></a>
   ${resources(c)}</article>`).join('')
  q('#ls-list').innerHTML=`<div class="ls-filters">${controls}</div><div class="ls-count"><h2>Materiais das aulas</h2><span role="status">${items.length} ${items.length===1?'aula':'aulas'}</span></div>
   <div class="ls-materials">${rows||'<p>Nenhuma aula encontrada. Tente outro termo ou limpe os filtros.</p>'}</div>`
 }
 function list(){
  const upcoming=next(),past=courses.filter(c=>!upcoming.includes(c)).sort((a,b)=>b.date-a.date)
  const compact=filter||query.trim()
  let arr=compact?[courses,upcoming,past.filter(c=>c.video),courses.filter(c=>state(c).love),courses][filter]:past
  const select=(k,name,values)=>`<select aria-label="${name}" data-filter="${k}"><option value="">${name}</option>${[...new Set(values)].map(v=>`<option ${criteria[k]===v?'selected':''}>${v}</option>`).join('')}</select>`
  const extra=filter===4?select('period','Todas as datas',['Próximas','Realizadas'])+select('files','Disponibilidade',['Com material','Sem material']):''
  const controls='<div class="ls-select">'+extra+select('cat','Categoria',courses.map(c=>c.cat))+select('name','Palestrante',courses.map(c=>c.name))+select('year','Ano',courses.map(c=>String(c.date.getFullYear())))+(filter===1?'':select('order','Mais recentes',['Mais antigas']))+(filter===4?'<button data-clear>Limpar filtros</button>':'')+'</div>'
  arr=arr.filter(c=>normalize(c.title+' '+c.name+' '+c.cat).includes(normalize(query.trim()))&&['cat','name','year'].every(k=>!criteria[k]||criteria[k]===(k==='year'?String(c.date.getFullYear()):c[k]))).sort((a,b)=>((criteria.order||filter===1)?1:-1)*(a.date-b.date))
  if(filter===4)return materials(arr,upcoming,controls)
  q('#ls-list').innerHTML=(compact?'':(upcoming.length?hero(upcoming[0]):'')+section('Continue assistindo',past.filter(c=>state(c).pos&&!state(c).done),true)+section('Próximas aulas',upcoming,true))+section(compact?query?'Resultados':tabs[filter]:'Biblioteca de aulas',arr,false,controls)
  tick()
 }
 function overview(){
  root.innerHTML=`<div class="ls-row"><div><span class="eyebrow">Área do associado · Demonstração</span><h1>Aulas</h1></div><label class="ls-search">${icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6')}<input type="search" aria-label="Pesquisar aulas ou palestrantes" placeholder="Pesquisar aulas ou palestrantes"></label></div>${pills(tabs,filter)}<div id="ls-list"></div>`
  const input=root.querySelector('input')
  input.value=query;input.oninput=()=>{query=input.value;list()}
  list()
 }
 function details(c){
  root.innerHTML=`<a class="ls-back" href="#aulas">← Voltar para aulas</a><div class="ls-row"><h1>${c.title}</h1>${fav(c)}</div><p>${c.name} &nbsp; · &nbsp; ${date(c)} &nbsp; · &nbsp; ${c.video?'30 s':'19h30'} · Demonstração</p>${pills(['Aula','Sobre a aula','Materiais'+(hasFile(c)?' (1)':''),'Minhas dúvidas'],tab)}
  <div id="ls-watch">${c.video?`<video controls playsinline preload="metadata" poster="${c.img}" src="${c.video}"></video><div class="ls-actions"><button data-skip="-10">−10 s</button><button data-skip="10">+10 s</button><select aria-label="Velocidade" id="ls-speed">${[0.5,1,1.25,1.5,2].map(n=>`<option value="${n}" ${n===1?'selected':''}>${n}×</option>`).join('')}</select>Exercício visual sem áudio</div>`:next().includes(c)?hero(c):'<p>A gravação estará disponível em breve.</p>'}</div>
  <div id="ls-panel"></div>${section('Você também pode gostar',courses.filter(x=>x.cat===c.cat&&x!==c).slice(0,4))}`
  const video=root.querySelector('video')
  if(video){
   const s=state(c)
   video.onloadedmetadata=()=>{if(s.pos&&s.pos<video.duration)video.currentTime=s.pos}
   video.ontimeupdate=()=>{
    if(!video.duration)return
    s.pos=video.currentTime
    if(s.pos>=video.duration*.95)s.done=true
    save()
   }
   q('#ls-speed').onchange=e=>video.playbackRate=Number(e.target.value)
  }
  panel(c);tick()
 }
 function panel(c){
  const box=q('#ls-panel')
  q('#ls-watch').hidden=tab!==0
  box.hidden=!tab
  if(!tab)return
  const steps=`<ol>${c.steps.map(s=>`<li>${s}</li>`).join('')}</ol>`
  if(tab===1)box.innerHTML=`<span class="eyebrow">${c.cat}</span><h2>${c.name}</h2><p>${c.desc}</p>${steps}<small>Perfil fictício · Imagens ilustrativas do acervo ASPIE.</small>`
  if(tab===2)box.innerHTML='<h2>Materiais da aula</h2><div class="ls-material ls-single">'+resources(c)+'</div>'
  if(tab===3){
   box.innerHTML=`<h2>Minhas dúvidas</h2><p>Mensagem para a diretoria · Demonstração</p><p>Abra a conversa com o suporte da ASPIE e confirme o envio no WhatsApp. Rascunhos ficam apenas neste navegador, visíveis para quem usa esta conta.</p><div id="ls-history"></div><form><textarea maxlength="2000" required placeholder="Escreva sua dúvida sobre esta aula…" aria-label="Sua dúvida"></textarea><div class="ls-actions"><button type="button" id="ls-wa" class="ls-rsvp">Abrir no WhatsApp ↗</button><button>Salvar rascunho</button></div></form>`
   const field=box.querySelector('textarea')
   function contact(){
    if(!field.value.trim()){field.focus();return}
    const dest=new URL(q('#support').href)
    dest.searchParams.set('text','Olá, equipe ASPIE! Tenho uma dúvida para a diretoria sobre a aula “'+c.title+'”. '+field.value.trim())
    window.open(dest.href,'_blank','noopener,noreferrer')
   }
   q('#ls-wa').onclick=contact
   const drafts=state(c).drafts||=[]
   drafts.forEach((d,i)=>{
    const row=document.createElement('p'),del=document.createElement('button')
    row.className='ls-bubble';row.textContent=d.text
    del.textContent=d.date+' · Excluir';del.onclick=()=>{drafts.splice(i,1);save();panel(c)}
    const edit=document.createElement('button')
    edit.textContent='Usar rascunho';edit.onclick=()=>{field.value=d.text;field.focus()}
    row.append(edit,del);q('#ls-history').append(row)
   })
   box.querySelector('form').onsubmit=e=>{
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
  if(b.hasAttribute('data-clear')){criteria={};query='';root.querySelector('input').value='';list();return}
  const {love,presence,step,skip,tab:n}=b.dataset
  if(love){
   const s=state(courses[love-1]);s.love=!s.love;save()
   if(!active&&filter===3)list()
   else root.querySelectorAll(`[data-love="${love}"]`).forEach(x=>x.setAttribute('aria-pressed',s.love))
  }
  if(presence)confirmClass(courses[presence-1])
  if(step){
   const rail=b.closest('section').querySelector('.ls-grid')
   rail.scrollBy({left:step*(rail.firstElementChild.offsetWidth+22),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  if(skip)root.querySelector('video').currentTime+=Number(skip)
  if(n!==undefined){
   root.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b))
   if(active){tab=+n;panel(active)}
   else{filter=+n;criteria={};list()}
  }
 }
 function route(){
  clearInterval(timer)
  const show=/^#aulas(\/|$)/.test(location.hash)
  link.querySelector('span').textContent=t('Aulas','Classes','Clases')
  link.setAttribute('aria-current',show?'page':'false')
  root.hidden=!show
  root.querySelector('video')?.pause()
  root.replaceChildren()
  if(!show)return false
  active=courses.find(c=>String(c.id)===location.hash.split('/')[1]);tab=0
  if(active)details(active);else overview()
  root.insertAdjacentHTML('beforeend','<div role="status" id="ls-msg"></div>')
  timer=setInterval(tick,15000)
  return true
 }
 return {route,next,day,label,calendarRow}
}
