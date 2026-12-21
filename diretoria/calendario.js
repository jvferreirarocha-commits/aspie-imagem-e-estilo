function setupBoardCalendar({$,members,render}){
 const A=aspieAgenda,root=$('#boardCalendar'),nav=$('#agendaLink')
 const q=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
 const fmt=(d,options)=>d.toLocaleDateString('pt-BR',options)
 const dayDate=s=>new Date(s+'T12:00:00')
 const button=(name,text,cls='')=>`<button type="button" class="agBtn ${cls}" data-ag="${name}">${text}</button>`
 const on=(id,fn)=>{const el=q('[data-ag="'+id+'"]');if(el)el.onclick=fn}
 const field=(name,label,value,type='text',extra='')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" maxlength="${type==='url'?1400:180}" ${extra}></label>`
 const labels={members:'Associados',all:'Todos',board:'Diretoria',custom:'Selecionar pessoas'}
 const base=date=>({id:crypto.randomUUID(),date,time:'15:00',names:['','',''],format:'Presencial',audience:'members',people:[],notify:true})
 let day=A.iso(new Date()),personal=false,rows,raw,x,current,dirty=false,persons,language=0
 function people(){
  const team=siteContent.read(siteContent.mainKey).time?.items||siteContent.originals.time
  const directors=team.map(p=>({id:'d:'+p.name,name:p.name,detail:p.role,group:'board'}))
  if(!directors.some(p=>p.id===A.board))directors.unshift({id:A.board,name:aspieSessao.pessoa()?.nome||'',detail:'Conta atual',group:'board'})
  const list=JSON.parse(localStorage.getItem('aspie:002:members:v1')||'null')?.members||members
  return [...directors,...list.map(m=>({id:'m:'+m.id,name:m.name,detail:'ASPIE · '+String(m.id).padStart(6,'0')+' · '+m.city,group:'members',email:m.email}))]
 }
 function entries(){
  const items=catalogoAulas.map(c=>({lesson:c,title:c.title,date:c.start.slice(0,10),time:c.start.slice(11,16),kind:'lesson'}))
  for(const r of rows){
   const e=personal?r.live:r.draft||r.live
   if(!e||personal&&!A.allowed(e,A.board))continue
   items.push({record:r,title:e.names[0]||'Sem título',date:e.date,time:e.time,kind:!personal&&r.draft?'draft':'event'})
  }
  return items.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 }
 function clean(){return !dirty||confirm('Descartar as alterações que ainda não foram salvas?')}
 function open(date,record,blank=false,msg=''){
  if(!clean())return
  day=date;dirty=false;language=0
  const previous=q('#agDialog')
  if(previous?.open)previous.close()
  root.innerHTML=`<div class="agLine agHead"><div><span class="label">Agenda da associação</span><h2>Calendário</h2></div>
   <div class="agLine"><div class="agTabs">${button('manage','Gestão')}${button('mine','Minha agenda')}</div>${button('new','＋ Novo evento','navy')}</div></div>
   <div class="agLayout"><section id="agMonth"></section><section id="agDay" aria-label="Compromissos"></section></div>
   <dialog id="agDialog" aria-labelledby="agTitle"><div id="agEditor"></div></dialog>
   <dialog id="agPicker" aria-label="Selecionar pessoas"></dialog>`
  for(const [id,mode] of [['manage',false],['mine',true]]){
   q('[data-ag="'+id+'"]').setAttribute('aria-pressed',personal===mode)
   on(id,()=>{if(mode!==personal&&clean()){dirty=false;personal=mode;open(day)}})
  }
  on('new',()=>showEvent(null,day))
  const d=dayDate(day),year=d.getFullYear(),month=d.getMonth(),start=new Date(year,month,1).getDay()
  const size=Math.ceil((start+new Date(year,month+1,0).getDate())/7)*7
  const list=entries(),today=A.iso(new Date())
  q('#agMonth').innerHTML=`<div class="agLine"><h2>${fmt(d,{month:'long'})} <span>${year}</span></h2><div class="agLine">${button('today','Hoje')}${button('prev','‹','arrow')}${button('next','›','arrow')}</div></div>
   <div class="agLegend"><span>Aula</span><span>Evento</span>${personal?'':'<span>Rascunho</span>'}</div>
   <div class="agGrid">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(s=>'<small>'+s+'</small>').join('')}</div>`
  for(let n=0;n<size;n++){
   const dt=new Date(year,month,n+1-start),iso=A.iso(dt),items=list.filter(t=>t.date===iso)
   const b=document.createElement('button')
   b.className=dt.getMonth()===month?'':'muted'
   b.setAttribute('aria-pressed',iso===day);if(iso===today)b.setAttribute('aria-current','date')
   b.title=[fmt(dt,{dateStyle:'full'}),...items.map(i=>i.time+' '+i.title)].join(' · ')
   b.setAttribute('aria-label',b.title)
   b.innerHTML=`<b>${dt.getDate()}</b>${items.slice(0,2).map(i=>`<span class="${i.kind}"><time>${esc(i.time)}</time> ${esc(i.title)}</span>`).join('')}${items.length>2?'<small>+'+(items.length-2)+'</small>':''}`
   b.onclick=e=>{
    const index=[...b.querySelectorAll('span')].indexOf(e.target.closest('span'))
    open(iso)
    if(index>=0)q('[data-meet="'+index+'"]')?.click()
   }
   q('.agGrid').append(b)
  }
  for(const [id,v] of [['prev',-1],['next',1]]){
   q('[data-ag="'+id+'"]').setAttribute('aria-label',v===1?'Próximo mês':'Mês anterior')
   on(id,()=>open(A.iso(new Date(year,month+v,1))))
  }
  on('today',()=>open(today))
  const daily=list.filter(i=>i.date===day)
  const upcoming=list.filter(i=>i.date>day&&A.stamp(i)>=new Date())
  const itemRow=(i,n,showDate)=>{
   const date=dayDate(i.date)
   const kind=i.lesson?'Aula':i.kind==='draft'?(i.record.live?'Em edição':'Rascunho'):'Evento'
   const detail=i.lesson?i.lesson.name:(i.record.draft&&!personal?i.record.draft:i.record.live).format
   const badge=showDate?`<b>${date.getDate()}</b>${fmt(date,{month:'short'}).replace('.','')}`:esc(i.time)
   return `<button class="agItem ${i.kind}" data-meet="${n}" aria-haspopup="dialog">
    <time datetime="${esc(i.date+'T'+i.time)}">${badge}</time><span><strong>${esc(i.title)}</strong>
    <small>${[showDate&&i.time,kind,detail].filter(Boolean).map(esc).join(' · ')}</small></span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`
  }
  const when=fmt(d,{weekday:'long',day:'numeric',month:'long'})
  q('#agDay').innerHTML=`<div class="agSelected"><span class="label">${day===today?'Hoje':'Dia selecionado'}</span>
   <h3>${when}</h3>${msg?`<p role="status">${esc(msg)}</p>`:''}
   ${daily.map((i,n)=>itemRow(i,n,false)).join('')||'<p>Nenhum compromisso neste dia.</p>'}</div>
   <h2>Próximos compromissos</h2><div id="agNext"></div>${upcoming.length>4?button('more','Ver mais'):''}`
  let limit=4
  function showNext(){
   q('#agNext').innerHTML=upcoming.slice(0,limit).map((i,n)=>itemRow(i,n+daily.length,true)).join('')||'<p>Nenhum compromisso agendado após essa data.</p>'
   const more=q('[data-ag=more]')
   if(more)more.hidden=limit>=upcoming.length
  }
  showNext()
  on('more',()=>{limit+=4;showNext()})
  q('#agDay').onclick=e=>{
   const btn=e.target.closest('[data-meet]')
   if(!btn)return
   const i=[...daily,...upcoming][Number(btn.dataset.meet)]
   if(i.lesson)showLesson(i)
   else showEvent(i.record,i.date,true)
  }
  if(record||blank)showEvent(record,day)
 }
 function displayDialog(){
  const dlg=q('#agDialog'),panel=q('#agEditor')
  panel.querySelector('h2').id='agTitle'
  const close=document.createElement('button')
  close.className='agClose';close.type='button';close.setAttribute('aria-label','Fechar');close.textContent='×'
  dlg.prepend(close)
  const dismiss=()=>{
   if(!clean())return
   dirty=false;dlg.close()
  }
  close.onclick=dismiss
  dlg.oncancel=e=>{e.preventDefault();dismiss()}
  dlg.onclick=e=>{
   if(e.target!==dlg)return
   const r=dlg.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
  }
  dlg.onclose=()=>{close.remove();panel.replaceChildren();if(dlg.isConnected&&!root.hidden&&localStorage.getItem(A.key)!==raw)route()}
  dlg.showModal()
  panel.scrollTop=0
  panel.querySelector('[name=title]')?.focus({preventScroll:true})
 }
 function showLesson(i){
  const c=i.lesson
  q('#agEditor').innerHTML=`<span class="label">Aula${c.cat?' · '+esc(c.cat):''}</span>
   <h2>${esc(c.title)}</h2>
   <div class="agLessonDate">${fmt(dayDate(i.date),{dateStyle:'full'})}<br>${esc(i.time)} · Horário de Brasília · ${esc(c.duration||((Number(c.minutes)||60)+' min'))}</div>
   ${c.name?'<strong>'+esc(c.name)+'</strong>':''}
   <p>${esc(c.desc)}</p>${button('return','Voltar ao calendário','navy')}`
  on('return',()=>q('#agDialog').close())
  displayDialog()
 }
 function showEvent(record,date,details=false){
  current=record||null;language=0;dirty=false
  x=current?structuredClone((!personal&&current.draft)||current.live):base(date)
  editor('',details)
  displayDialog()
 }
 function picker(){
  const dlg=q('#agPicker'),picks=new Set(x.people)
  let group='all'
  dlg.innerHTML=`<div class="agLine"><h2>Selecionar pessoas</h2>${button('cancel','Cancelar')}</div>
   <input type="search" placeholder="Buscar nome, cargo, e-mail ou número" aria-label="Buscar pessoas">
   <div class="agLine agGroups">${['all','board','members','selected'].map(k=>button(k,labels[k]||'Seleção')).join('')}</div>
   <div id="agResults"></div><div class="agLine agFoot"><strong></strong>${button('done','Confirmar seleção','navy')}</div>`
  const search=dlg.querySelector('input')
  function total(){dlg.querySelector('strong').textContent=picks.size+(picks.size===1?' pessoa selecionada':' pessoas selecionadas')}
  function show(){
   const term=norm(search.value)
   const found=persons.filter(p=>(group==='all'||group===p.group||group==='selected'&&picks.has(p.id))&&norm([p.name,p.email,p.detail,labels[p.group]].join(' ')).includes(term))
   all('.agGroups button').forEach(b=>b.setAttribute('aria-pressed',group===b.dataset.ag))
   q('#agResults').innerHTML=found.map(p=>`<label><input type="checkbox" value="${esc(p.id)}" ${picks.has(p.id)?'checked':''}><span>${esc(p.name)}<small>${esc(p.detail)}</small></span><em>${labels[p.group]}</em></label>`).join('')||'<p>Nenhuma pessoa encontrada.</p>'
   total()
  }
  q('#agResults').onchange=e=>{const b=e.target;if(b.checked)picks.add(b.value);else picks.delete(b.value);if(group==='selected')show();else total()}
  all('.agGroups button').forEach(b=>b.onclick=()=>{group=b.dataset.ag;search.value='';show()})
  search.oninput=show
  on('cancel',()=>dlg.close())
  on('done',()=>{x.people=[...picks];changed();audience();dlg.close()})
  show();dlg.showModal();search.focus()
 }
 function changed(){dirty=true;q('#agMsg').textContent='Alterações não salvas'}
 function audience(){
  const panel=q('#agPeople')
  panel.hidden=x.audience!=='custom'
  panel.innerHTML=`<div class="agChips">${x.people.map((id,n)=>`<button type="button" data-drop="${n}">${esc(persons.find(p=>p.id===id)?.name||'Cadastro indisponível')} ×</button>`).join('')}</div>${button('pick',x.people.length?'Editar seleção ('+x.people.length+')':'＋ Escolher pessoas')}`
  all('[data-drop]').forEach(b=>b.onclick=()=>{x.people.splice(+b.dataset.drop,1);changed();audience()})
  on('pick',picker)
  q('#agHint').textContent=({members:'Apenas associados.',board:'Apenas integrantes da diretoria.',all:'Diretoria e associados da plataforma.',custom:'Somente as pessoas selecionadas verão o evento na agenda pessoal.'})[x.audience]
  q('#agNotify').hidden=x.audience==='board'
 }
 function persist(record,action){
  if(localStorage.getItem(A.key)!==raw)return alert('A agenda foi alterada em outra aba. Recarregue para revisar os eventos.')
  const next=rows.filter(r=>r.id!==x.id)
  if(record)next.push(record)
  try{const str=JSON.stringify(next);localStorage.setItem(A.key,str);raw=str}
  catch{return alert('Não foi possível salvar neste navegador.')}
  rows=next;dirty=false;render()
  aspieAdmin.log('Calendário',action,x.names[0]||'Evento')
  if(!record){open(day,null,false,current.live?'Evento excluído.':'Rascunho excluído.');return}
  personal=false
  open(x.date,null,false,action==='Publicou evento'?'Evento publicado.':action==='Salvou rascunho'?'Rascunho salvo.':'Agenda atualizada.')
 }
 function removeEvent(){
  const saved=current.live||current.draft
  const name=saved.names[0]||'Sem título'
  const dlg=document.createElement('dialog')
  dlg.id='agRemove'
  dlg.setAttribute('aria-labelledby','agRemoveTitle')
  dlg.setAttribute('aria-describedby','agRemoveText')
  dlg.innerHTML=`<h2 id="agRemoveTitle">${current.live?'Excluir evento?':'Excluir rascunho?'}</h2>
   <p><strong>${esc(name)}</strong><br>${fmt(dayDate(saved.date),{dateStyle:'long'})} às ${esc(saved.time)}</p>
   <p id="agRemoveText">${current.live?'O evento será removido de todas as agendas. ':''}${current.live&&current.draft?'O rascunho vinculado também será excluído. ':''}Esta ação não pode ser desfeita.</p>
   <div class="agLine">${button('keep','Cancelar')}${button('confirmRemove','Confirmar exclusão','agDestructive')}</div>`
  root.append(dlg)
  dlg.onclose=()=>dlg.remove()
  on('keep',()=>dlg.close())
  on('confirmRemove',()=>{
   dlg.close()
   persist(null,current.live?'Excluiu evento':'Excluiu rascunho')
  })
  dlg.showModal()
 }
 function editor(msg,viewOnly){
  const panel=q('#agEditor')
  if(viewOnly){
   const status=!current.live?'Rascunho':current.draft?'Evento com rascunho':'Evento publicado'
   panel.innerHTML=`<span class="label">${status}</span><h2>${esc(A.title(x)||'Sem título')}</h2>
    <div class="agLessonDate">${fmt(dayDate(x.date),{dateStyle:'full'})}<br>${esc(x.time)} · Horário de Brasília</div>
    <strong>${esc([x.format,x.city].filter(Boolean).join(' · '))}</strong>
    ${x.place?'<p>'+esc(x.place)+'</p>':''}${x.about?'<p>'+esc(x.about)+'</p>':''}
    ${[x.online,x.signup].map((s,i)=>A.safeLink(s)?`<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${i?'Inscrição':'Entrar no evento'} ↗</a>`:'').join('')}
    <div class="agLine agEventActions">${button('manageEvent','Editar evento','navy')}${button('delete',current.live?'Excluir evento':'Excluir rascunho','danger')}</div>`
   on('manageEvent',()=>{
    x=structuredClone(current.draft||current.live)
    editor('',false)
    panel.querySelector('h2').id='agTitle'
    panel.scrollTop=0
    panel.querySelector('[name=title]').focus({preventScroll:true})
   })
   on('delete',removeEvent)
   return
  }
  persons=people()
  panel.innerHTML=`<div class="agLine"><h2>${current?'Editar evento':'Novo evento'}</h2><span class="agStatus">${current?.live?current.draft?'Em edição':'Publicado':'Rascunho'}</span></div>
   <form><div class="agLine agLang">${['Português','Español','English'].map((name,i)=>button('lang'+i,name)).join('')}</div>
   ${field('title','Nome do evento',x.names[0])}
   <div class="agPair">${field('date','Data',x.date,'date','required')}${field('time','Hora de Brasília',x.time,'time','required')}</div>
   <div class="agPair"><label>Formato<select name="format">${['Presencial','Online','Híbrido'].map(s=>`<option ${s===x.format?'selected':''}>${s}</option>`).join('')}</select></label>${field('city','Cidade',x.city)}</div>
   ${field('place','Endereço',x.place)}${field('online','Link de acesso',x.online,'url','placeholder="https://…"')}
   ${field('signup','Link de inscrição (opcional)',x.signup,'url','placeholder="https://…"')}
   <label>Descrição<textarea name="about" rows="2" maxlength="1200">${esc(x.about)}</textarea></label>
   <fieldset><legend>Quem vê o evento?</legend><div class="agOptions">${Object.entries(labels).map(([id,name])=>`<label><input type="radio" name="audience" value="${id}" ${x.audience===id?'checked':''}>${name}</label>`).join('')}</div>
   <small id="agHint"></small><div id="agPeople"></div></fieldset>
   <label id="agNotify">Avisar no sino dos associados<input type="checkbox" role="switch" name="notify" ${x.notify?'checked':''}></label>
   <small role="status" id="agMsg">${esc(msg)}</small>
   <div class="agLine agSave">${button('draft','Salvar rascunho')}${button('publish',current?.live?'Atualizar evento':'Publicar','navy')}</div>
   ${current?`<div class="agLine agEventActions">${current.live?button('unpublish','Despublicar'):''}${button('delete',current.live?'Excluir evento':'Excluir rascunho','danger')}</div>`:''}
   ${current?.live&&['members','all'].includes(current.live.audience)?button('album','Criar álbum na Galeria ↗'):''}</form>`
  const form=q('form'),f=form.elements
  form.onsubmit=e=>e.preventDefault()
  form.oninput=changed
  function lang(n){
   x.names[language]=f.title.value.trim();language=n;f.title.value=x.names[n]||''
   f.title.placeholder=n?'Opcional · usa o título em português':'Nome do evento'
   all('.agLang button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
  }
  lang(0);all('.agLang button').forEach((b,i)=>b.onclick=()=>lang(i))
  function format(){
   f.place.parentElement.hidden=f.city.parentElement.hidden=f.format.value==='Online'
   f.online.parentElement.hidden=f.format.value==='Presencial'
   f.online.disabled=f.online.parentElement.hidden
  }
  format();f.format.onchange=format
  all('[name=audience]').forEach(b=>b.onchange=()=>{x.audience=b.value;changed();audience();if(b.value==='custom'&&!x.people.length)picker()})
  audience()
  function sync(){
   lang(language)
   for(const k of ['date','time','format','city','place','online','signup','about'])x[k]=f[k].value.trim()
   x.notify=f.notify.checked
   if(!x.date||!x.time||!f.time.validity.valid||!f.date.validity.valid){alert('Informe a data e a hora.');return false}
   return true
  }
  on('draft',()=>{if(sync())persist({id:x.id,live:current?.live,draft:x},'Salvou rascunho')})
  on('publish',()=>{
   if(!sync())return
   if(!x.names[0]){lang(0);f.title.focus();return alert('Informe o nome em português.')}
   if(x.audience==='custom'&&(!x.people.length||x.people.some(id=>!persons.some(p=>p.id===id))))return alert('Revise a seleção e inclua pelo menos uma pessoa cadastrada.')
   if(x.format!=='Presencial'&&!A.safeLink(x.online)||x.signup&&!A.safeLink(x.signup))return alert('Use links HTTPS válidos para acesso e inscrição.')
   const live={...x,people:x.audience==='custom'?x.people:[]}
   if(x.format==='Online')live.place=live.city=''
   if(x.format==='Presencial')live.online=''
   const who=x.audience==='custom'?x.people.map(id=>{const p=persons.find(p=>p.id===id);return p.name+' · '+(p.group==='board'?p.detail:'ASPIE '+p.id.slice(2))}).join('\n'):q('#agHint').textContent
   if(confirm('Publicar “'+x.names[0]+'” em '+x.date.split('-').reverse().join('/')+' às '+x.time+'?\n\n'+who))persist({id:x.id,live},'Publicou evento')
  })
  on('unpublish',()=>{if(sync()&&confirm('Remover o evento das agendas e mantê-lo como rascunho?'))persist({id:x.id,draft:x},'Despublicou evento')})
  on('delete',removeEvent)
  on('album',()=>{if(clean()){dirty=false;location.hash='galeria/evento/'+x.id}})
 }
 function route(){
  const [path,id]=location.hash.split('/')
  root.hidden=path!=='#calendario'
  if(root.hidden){q('#agRemove')?.close();q('#agPicker')?.close();q('#agDialog')?.close();dirty=false;nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Calendário | ASPIE'
  if(dirty&&(!id||!clean())){history.replaceState(null,'','#calendario');return}
  dirty=false
  raw=localStorage.getItem(A.key);rows=A.rows()
  const record=rows.find(r=>r.id===id)
  if(id){personal=false;history.replaceState(null,'','#calendario')}
  open(record?(record.draft||record.live).date:day,record,id==='novo')
 }
 addEventListener('hashchange',route)
 addEventListener('storage',e=>{if(e.key===A.key&&!dirty&&!q('#agDialog')?.open)route()})
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
 route()
}
