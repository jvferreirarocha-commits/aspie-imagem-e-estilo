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
  if(!directors.some(p=>p.id===A.board))directors.unshift({id:A.board,name:'Pablo Inisio',detail:'Conta atual',group:'board'})
  const list=JSON.parse(localStorage.getItem('aspie:002:members:v1')||'null')?.members||members
  return [...directors,...list.map(m=>({id:'m:'+m.id,name:m.name,detail:'ASPIE · '+String(m.id).padStart(6,'0')+' · '+m.city,group:'members',email:m.email}))]
 }
 function entries(){
  const items=catalogoAulas.map(c=>({lesson:c.id,title:c.title,date:c.start.slice(0,10),time:c.start.slice(11,16),kind:'lesson'}))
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
  current=record||(!blank&&entries().find(i=>i.date===day&&i.record)?.record)||null
  x=current?structuredClone((!personal&&current.draft)||current.live):base(day)
  root.innerHTML=`<div class="agLine agHead"><div><span class="label">Agenda da associação</span><h2>Calendário</h2></div>
   <div class="agLine"><div class="agTabs">${button('manage','Gestão')}${button('mine','Minha agenda')}</div>${button('new','＋ Novo evento','navy')}</div></div>
   <div class="agLayout"><div><section id="agMonth"></section><section id="agDay"></section></div>
   <section id="agEditor"></section></div><dialog id="agPicker" aria-label="Selecionar pessoas"></dialog>`
  for(const [id,mode] of [['manage',false],['mine',true]]){
   q('[data-ag="'+id+'"]').setAttribute('aria-pressed',personal===mode)
   on(id,()=>{if(mode!==personal&&clean()){dirty=false;personal=mode;open(day)}})
  }
  const create=()=>{if(!clean())return;dirty=false;personal=false;open(day,null,true);q('[name=title]').focus()}
  on('new',create)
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
   b.onclick=()=>open(iso);q('.agGrid').append(b)
  }
  for(const [id,v] of [['prev',-1],['next',1]]){
   q('[data-ag="'+id+'"]').setAttribute('aria-label',v===1?'Próximo mês':'Mês anterior')
   on(id,()=>open(A.iso(new Date(year,month+v,1))))
  }
  on('today',()=>open(today))
  const daily=list.filter(i=>i.date===day)
  q('#agDay').innerHTML=`<div class="agLine"><h3>${fmt(d,{weekday:'long',day:'numeric',month:'long'})}</h3>${button('plus','＋','navy arrow')}</div>
   ${daily.map((i,n)=>`<button class="agItem ${i.kind}" data-meet="${n}"><time>${esc(i.time)}</time><span>${esc(i.title)}<small>${i.lesson?'Aula · Abrir em Aulas':i.kind==='draft'?(i.record.live?'Alterações em rascunho':'Rascunho'):i.record.live.format}</small></span>↗</button>`).join('')||'<p>Nenhum compromisso neste dia.</p>'}`
  q('[data-ag=plus]').setAttribute('aria-label','Adicionar evento neste dia');on('plus',create)
  all('[data-meet]').forEach(b=>b.onclick=()=>{
   const item=daily[+b.dataset.meet]
   if(item.lesson){if(clean()){dirty=false;location.hash='aulas/'+item.lesson}}
   else{open(day,item.record);if(matchMedia('(max-width:1050px)').matches)q('#agEditor').scrollIntoView({block:'start'})}
  })
  editor(msg)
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
  open(x.date,record,!record,action==='Publicou evento'?'Evento publicado.':action==='Salvou rascunho'?'Rascunho salvo.':'Agenda atualizada.')
 }
 function editor(msg){
  const panel=q('#agEditor')
  if(personal){
   panel.innerHTML=current?`<span class="label">Seu compromisso</span><h2>${esc(A.title(x))}</h2><p>${esc([x.time,x.format,x.city,x.place].filter(Boolean).join(' · '))}</p><p>${esc(x.about)}</p>${[x.online,x.signup].map((s,i)=>A.safeLink(s)?`<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${i?'Inscrição':'Entrar no evento'} ↗</a>`:'').join('')}${button('manageEvent','Abrir na gestão')}`:'<h2>Minha agenda</h2><p>Aqui aparecem as aulas e os eventos que incluem a sua conta. Selecione um compromisso no calendário.</p>'
   on('manageEvent',()=>{personal=false;open((current.draft||current.live).date,current)})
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
   ${current?.live?button('unpublish','Despublicar','danger'):current?button('delete','Excluir rascunho','danger'):''}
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
  on('delete',()=>{if(confirm('Excluir este rascunho?'))persist(null,'Excluiu rascunho')})
  on('album',()=>{if(clean()){dirty=false;location.hash='galeria/evento/'+x.id}})
 }
 function route(){
  const [path,id]=location.hash.split('/')
  root.hidden=path!=='#calendario'
  if(root.hidden){nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Calendário | ASPIE'
  if(dirty&&(!id||!clean())){history.replaceState(null,'','#calendario');return}
  dirty=false
  raw=localStorage.getItem(A.key);rows=A.rows()
  const record=rows.find(r=>r.id===id)
  if(id){personal=false;history.replaceState(null,'','#calendario')}
  open(record?(record.draft||record.live).date:id==='novo'?A.iso(new Date()):day,record,id==='novo')
 }
 addEventListener('hashchange',route)
 addEventListener('storage',e=>{if(e.key===A.key&&!dirty)route()})
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
 route()
}
