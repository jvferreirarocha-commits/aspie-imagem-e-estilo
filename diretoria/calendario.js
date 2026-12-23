// Lógica pura do calendário da diretoria (testada em testes/diretoria.test.mjs). Contrato: docs/api/conteudo.md, "Agenda e eventos".
const aspieCalendarioDiretoria=(()=>{
 const campos=['names','date','time','format','city','place','online','signup','about','audience','people','notify','cover']
 // Registro da API -> forma da tela: live publicado; draft só quando há algo fora do ar (rascunho ou em edição).
 // As pessoas vêm como [{id, nome}]: a tela guarda só os ids e os nomes à parte.
 function registro(r,nomes){
  const pessoas=e=>e&&{...e,people:(e.people||[]).map(p=>{if(typeof p==='object'){nomes?.set(p.id,p.nome);return p.id}return p})}
  return {id:r.id,status:r.status,firstPublished:r.firstPublished??null,live:pessoas(r.live),draft:r.status==='publicado'?null:pessoas(r.draft)}
 }
 // Evento da tela -> corpo do POST/PUT (rascunho inteiro).
 function paraApi(x){
  const e={}
  for(const k of campos)e[k]=x[k]??null
  e.names=[0,1,2].map(i=>String(x.names?.[i]||'').trim())
  for(const k of ['city','place','online','signup','about'])e[k]=String(e[k]||'').trim()
  e.people=e.audience==='custom'?(x.people||[]).map(Number).filter(Number.isInteger):[]
  e.notify=!!x.notify
  return e
 }
 // Quem aparece em "Minha agenda": o que a diretoria vê (all, board, custom com o id dela; members se também for associada).
 const minha=(e,pessoa)=>!!e&&(e.audience==='all'||e.audience==='board'&&!!pessoa?.cargo||e.audience==='members'&&!!pessoa?.associada||e.audience==='custom'&&(e.people||[]).includes(pessoa?.id))
 return {registro,paraApi,minha}
})()
if(typeof module==='object')module.exports=aspieCalendarioDiretoria

function setupBoardCalendar({$,render}){
 const A=aspieAgenda,C=aspieCalendarioDiretoria,api=aspieApi,BASE='/api/diretoria/eventos'
 const root=$('#boardCalendar'),nav=$('#agendaLink')
 const me=aspieSessao.pessoa(),canEdit=aspieSessao.podeEditar(me,'calendario'),canCharge=aspieSessao.podeEditar(me,'financeiro')
 const q=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
 const fmt=(d,options)=>d.toLocaleDateString('pt-BR',options)
 const dayDate=s=>new Date(s+'T12:00:00')
 const button=(name,text,cls='')=>`<button type="button" class="agBtn ${cls}" data-ag="${name}">${text}</button>`
 const on=(id,fn)=>{const el=q('[data-ag="'+id+'"]');if(el)el.onclick=fn}
 const field=(name,label,value,type='text',extra='')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" maxlength="${type==='url'?1400:180}" ${extra}></label>`
 const labels={members:'Associados',all:'Todos',board:'Diretoria',custom:'Selecionar pessoas'}
 const base=date=>({date,time:'15:00',names:['','',''],format:'Presencial',audience:'members',people:[],notify:true,city:'',place:'',online:'',signup:'',about:'',cover:null})
 const nomes=new Map(),pessoas=new Map()
 const nome=id=>pessoas.get(id)?.name||nomes.get(id)||'Cadastro indisponível'
 let day=A.iso(new Date()),personal=false,rows=null,x,current,dirty=false,language=0,busy=false,edits=0
 // Todos os eventos (rascunhos e publicados); a associação tem poucos, então a tela filtra por mês.
 async function load(){
  const list=[]
  for(let page=1;page<=20;page++){
   const r=await api.get(BASE+'?per_page=100&page='+page)
   list.push(...r.data)
   if(!r.meta||page>=r.meta.last_page)break
  }
  rows=list.map(r=>C.registro(r,nomes))
 }
 function entries(){
  const items=catalogoAulas.filter(c=>c.start).map(c=>({lesson:c,title:c.title,date:c.start.slice(0,10),time:c.start.slice(11,16),kind:'lesson'}))
  for(const r of rows){
   const e=personal?r.live:r.draft||r.live
   if(!e?.date||personal&&!C.minha(e,me))continue
   items.push({record:r,title:e.names[0]||'Sem título',date:e.date,time:e.time||'',kind:!personal&&r.draft?'draft':'event'})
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
   <div class="agLine"><div class="agTabs">${button('manage','Gestão')}${button('mine','Minha agenda')}</div>${canEdit?button('new','＋ Novo evento','navy'):''}</div></div>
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
   <h3>${when}</h3><p role="status">${esc(msg)}</p>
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
  if(record||blank&&canEdit)showEvent(record,day,!canEdit)
 }
 function displayDialog(){
  const dlg=q('#agDialog'),panel=q('#agEditor')
  panel.querySelector('h2').id='agTitle'
  const close=document.createElement('button')
  close.className='agClose';close.type='button';close.setAttribute('aria-label','Fechar');close.textContent='×'
  dlg.prepend(close)
  const dismiss=()=>{
   if(busy||!clean())return
   dirty=false;dlg.close()
  }
  close.onclick=dismiss
  dlg.oncancel=e=>{e.preventDefault();dismiss()}
  dlg.onclick=e=>{
   if(e.target!==dlg)return
   const r=dlg.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
  }
  dlg.onclose=()=>{close.remove();panel.replaceChildren()}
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
   <p>${esc(c.desc)}</p>${button('return','Voltar ao calendário','navy')}${aspieSessao.podeVer(me,'aulas')?button('lesson','Abrir a aula'):''}`
  on('return',()=>q('#agDialog').close())
  on('lesson',()=>{q('#agDialog').close();location.hash='aulas/'+c.id})
  displayDialog()
 }
 function showEvent(record,date,details=false){
  current=record||null;language=0;dirty=false
  x=current?structuredClone((!personal&&current.draft)||current.live):base(date)
  editor('',details||!canEdit)
  displayDialog()
 }
 // "Selecionar pessoas": busca no servidor (até 50 por vez), pelo nome.
 function picker(){
  const dlg=q('#agPicker'),picks=new Set(x.people)
  let group='all',found=[],timer,token=0
  dlg.innerHTML=`<div class="agLine"><h2>Selecionar pessoas</h2>${button('cancel','Cancelar')}</div>
   <input type="search" placeholder="Buscar pelo nome" aria-label="Buscar pessoas">
   <div class="agLine agGroups">${['all','board','members','selected'].map(k=>button(k,labels[k]||'Seleção')).join('')}</div>
   <div id="agResults" aria-live="polite"></div><div class="agLine agFoot"><strong role="status"></strong>${button('done','Confirmar seleção','navy')}</div>`
  const search=dlg.querySelector('input')
  function total(){dlg.querySelector('strong').textContent=picks.size+(picks.size===1?' pessoa selecionada':' pessoas selecionadas')}
  async function fetchPeople(){
   const t=++token
   q('#agResults').innerHTML='<p>Buscando…</p>'
   try{
    const r=await api.get(BASE+'/pessoas?busca='+encodeURIComponent(search.value.trim()))
    if(t!==token)return
    found=r.data.map(p=>({id:p.id,name:p.nome,detail:p.detalhe,group:p.grupo}))
    for(const p of found)pessoas.set(p.id,p)
    show()
   }catch(e){if(t===token)q('#agResults').innerHTML='<p role="alert">'+esc(e.message)+'</p>'}
  }
  function show(){
   const term=norm(search.value)
   const pool=group==='selected'?[...picks].map(id=>pessoas.get(id)||{id,name:nome(id),detail:'',group:''}):found
   const list=pool.filter(p=>(group==='all'||group==='selected'||group===p.group)&&norm([p.name,p.detail].join(' ')).includes(group==='selected'?term:''))
   all('.agGroups button').forEach(b=>b.setAttribute('aria-pressed',group===b.dataset.ag))
   q('#agResults').innerHTML=list.map(p=>`<label><input type="checkbox" value="${Number(p.id)}" ${picks.has(p.id)?'checked':''}><span>${esc(p.name)}<small>${esc(p.detail)}</small></span><em>${labels[p.group]||''}</em></label>`).join('')||'<p>Nenhuma pessoa encontrada.</p>'
   total()
  }
  q('#agResults').onchange=e=>{const b=e.target,id=Number(b.value);if(b.checked)picks.add(id);else picks.delete(id);if(group==='selected')show();else total()}
  all('.agGroups button').forEach(b=>b.onclick=()=>{group=b.dataset.ag;show()})
  search.oninput=()=>{if(group==='selected')return show();clearTimeout(timer);timer=setTimeout(fetchPeople,300)}
  on('cancel',()=>dlg.close())
  on('done',()=>{x.people=[...picks];changed();audience();dlg.close()})
  total();dlg.showModal();search.focus();fetchPeople()
 }
 function changed(){dirty=true;edits++;q('#agMsg').textContent='Alterações não salvas'}
 function audience(){
  const panel=q('#agPeople')
  panel.hidden=x.audience!=='custom'
  panel.innerHTML=`<div class="agChips">${x.people.map((id,n)=>`<button type="button" data-drop="${n}" aria-label="Remover ${esc(nome(id))}">${esc(nome(id))} ×</button>`).join('')}</div>${button('pick',x.people.length?'Editar seleção ('+x.people.length+')':'＋ Escolher pessoas')}`
  all('[data-drop]').forEach(b=>b.onclick=()=>{x.people.splice(+b.dataset.drop,1);changed();audience()})
  on('pick',picker)
  q('#agHint').textContent=({members:'Apenas associados.',board:'Apenas integrantes da diretoria.',all:'Diretoria, associados e o site público.',custom:'Somente as pessoas selecionadas verão o evento na agenda pessoal.'})[x.audience]
  for(const el of all('#agNotify,#agNotifyHint'))el.hidden=x.audience==='board'
 }
 // Grava na API: salva o rascunho (POST ou PUT) e, se pedido, publica ou despublica.
 async function persist(action,report){
  if(busy)return
  // Sem inert (ele esconde o diálogo do leitor de tela e derruba o foco); busy barra outro envio.
  const dlg=q('#agDialog'),seen=edits
  busy=true;dlg?.setAttribute('aria-busy','true');report('Salvando…')
  let id=current?.id
  try{
   if(action==='delete')await api.delete(BASE+'/'+id)
   else{
    const r=(await(id?api.put(BASE+'/'+id,C.paraApi(x)):api.post(BASE,C.paraApi(x)))).data
    id=r.id;current=C.registro(r,nomes)
    if(action==='publish')await api.post(BASE+'/'+id+'/publicar')
    if(action==='unpublish')await api.post(BASE+'/'+id+'/despublicar')
   }
   await load()
   // Edição feita durante o envio segue pendente: open() pergunta antes de descartar.
   dirty=edits!==seen;busy=false;dlg?.removeAttribute('aria-busy');render()
   if(action!=='delete')personal=false
   open(action==='delete'?day:x.date,null,false,{delete:current?.live?'Evento excluído.':'Rascunho excluído.',publish:'Evento publicado.',draft:'Rascunho salvo.',unpublish:'Evento despublicado.'}[action])
  }catch(e){busy=false;dlg?.removeAttribute('aria-busy');report(e.message,true)}
 }
 function removeEvent(){
  const saved=current.live||current.draft
  const name=saved.names[0]||'Sem título'
  const dlg=document.createElement('dialog')
  dlg.id='agRemove'
  dlg.setAttribute('aria-labelledby','agRemoveTitle')
  dlg.setAttribute('aria-describedby','agRemoveText')
  dlg.innerHTML=`<h2 id="agRemoveTitle">${current.live?'Excluir evento?':'Excluir rascunho?'}</h2>
   <p><strong>${esc(name)}</strong><br>${saved.date?fmt(dayDate(saved.date),{dateStyle:'long'})+' às '+esc(saved.time):'Sem data'}</p>
   <p id="agRemoveText">${current.live?'O evento será removido de todas as agendas. ':''}${current.live&&current.draft?'O rascunho vinculado também será excluído. ':''}Esta ação não pode ser desfeita.</p>
   <p role="alert"></p>
   <div class="agLine">${button('keep','Cancelar')}${button('confirmRemove','Confirmar exclusão','agDestructive')}</div>`
  root.append(dlg)
  dlg.onclose=()=>dlg.remove()
  on('keep',()=>dlg.close())
  on('confirmRemove',()=>persist('delete',(text,error)=>{dlg.querySelector('[role=alert]').textContent=error?text:''}))
  dlg.showModal()
 }
 // Leva o nome do evento para a tela de cobrança avulsa (link de inscrição pago).
 function charge(){
  sessionStorage.setItem('aspie-cobranca-evento',x.names[0]||'')
  q('#agDialog').close();location.hash='cobrancas'
 }
 function editor(msg,viewOnly){
  const panel=q('#agEditor')
  if(viewOnly){
   const status=!current.live?'Rascunho':current.draft?'Evento com rascunho':'Evento publicado'
   panel.innerHTML=`<span class="label">${status}</span><h2>${esc(A.title(x)||'Sem título')}</h2>
    <div class="agLessonDate">${x.date?fmt(dayDate(x.date),{dateStyle:'full'}):'Sem data'}<br>${esc(x.time)} · Horário de Brasília</div>
    <strong>${esc([x.format,x.city].filter(Boolean).join(' · '))}</strong>
    ${x.place?'<p>'+esc(x.place)+'</p>':''}${x.about?'<p>'+esc(x.about)+'</p>':''}
    ${[x.online,x.signup].map((s,i)=>A.safeLink(s)?`<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${i?'Inscrição':'Entrar no evento'} ↗</a>`:'').join('')}
    <div class="agLine agEventActions">${canEdit?button('manageEvent','Editar evento','navy')+button('delete',current.live?'Excluir evento':'Excluir rascunho','danger'):''}${canCharge&&current.live?button('charge','Cobrar inscrição'):''}</div>`
   on('manageEvent',()=>{
    x=structuredClone(current.draft||current.live)
    editor('',false)
    panel.querySelector('h2').id='agTitle'
    panel.scrollTop=0
    panel.querySelector('[name=title]').focus({preventScroll:true})
   })
   on('delete',removeEvent)
   on('charge',charge)
   return
  }
  panel.innerHTML=`<div class="agLine"><h2>${current?'Editar evento':'Novo evento'}</h2><span class="agStatus">${current?.live?current.draft?'Em edição':'Publicado':'Rascunho'}</span></div>
   <form><div class="agLine agLang">${['Português','Español','English'].map((name,i)=>button('lang'+i,name)).join('')}</div>
   ${field('title','Nome do evento',x.names[0])}
   <div class="agPair">${field('date','Data',x.date,'date','required')}${field('time','Hora de Brasília',x.time,'time','required')}</div>
   <div class="agPair"><label>Formato<select name="format">${['Presencial','Online','Híbrido'].map(s=>`<option ${s===x.format?'selected':''}>${s}</option>`).join('')}</select></label>${field('city','Cidade',x.city)}</div>
   ${field('place','Endereço',x.place)}${field('online','Link de acesso',x.online,'url','placeholder="https://…"')}
   ${field('signup','Link de inscrição no Sympla (opcional)',x.signup,'url','placeholder="https://www.sympla.com.br/…"')}
   <label>Descrição<textarea name="about" rows="2" maxlength="1200">${esc(x.about)}</textarea></label>
   <fieldset><legend>Quem vê o evento?</legend><div class="agOptions">${Object.entries(labels).map(([id,name])=>`<label><input type="radio" name="audience" value="${id}" ${x.audience===id?'checked':''}>${name}</label>`).join('')}</div>
   <small id="agHint"></small><div id="agPeople"></div></fieldset>
   <label id="agNotify">Avisar no sino dos associados<input type="checkbox" role="switch" name="notify" ${x.notify?'checked':''}${aspieConteudoPainel.jaPublicado(current)?' aria-describedby="agNotifyHint"':''}></label>
   ${aspieConteudoPainel.jaPublicado(current)?'<small id="agNotifyHint">Já publicado antes. Marque para avisar de novo, por exemplo se a data mudou.</small>':''}
   <small role="status" id="agMsg">${esc(msg)}</small>
   <div class="agLine agSave">${button('draft','Salvar rascunho')}${button('publish',current?.live?'Atualizar evento':'Publicar','navy')}</div>
   ${current?`<div class="agLine agEventActions">${current.live?button('unpublish','Despublicar'):''}${button('delete',current.live?'Excluir evento':'Excluir rascunho','danger')}</div>`:''}
   ${current?.live&&canCharge?button('charge','Cobrar inscrição'):''}
   ${current?.live&&['members','all'].includes(current.live.audience)?button('album','Criar álbum na Galeria ↗'):''}</form>`
  const form=q('form'),f=form.elements
  const report=(text,error)=>{const m=q('#agMsg');m.textContent=text;m.style.color=error?'#9c3522':''}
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
   if(!x.date||!x.time||!f.time.validity.valid||!f.date.validity.valid){report('Informe a data e a hora.',true);f.date.focus();return false}
   if(x.signup&&!A.safeLink(x.signup)||x.online&&!A.safeLink(x.online)){report('Use links HTTPS válidos para acesso e inscrição.',true);return false}
   return true
  }
  on('draft',()=>{if(sync())persist('draft',report)})
  on('publish',()=>{
   if(!sync())return
   if(!x.names[0]){lang(0);f.title.focus();return report('Informe o nome em português.',true)}
   if(x.audience==='custom'&&!x.people.length)return report('Inclua pelo menos uma pessoa na seleção.',true)
   if(x.format!=='Presencial'&&!A.safeLink(x.online))return report('Informe o link HTTPS de acesso.',true)
   const who=x.audience==='custom'?x.people.map(nome).join('\n'):q('#agHint').textContent
   if(confirm('Publicar “'+x.names[0]+'” em '+x.date.split('-').reverse().join('/')+' às '+x.time+'?\n\n'+who))persist('publish',report)
  })
  on('unpublish',()=>{if(sync()&&confirm('Remover o evento das agendas e mantê-lo como rascunho?'))persist('unpublish',report)})
  on('delete',removeEvent)
  on('charge',()=>{if(clean()){dirty=false;charge()}})
  on('album',()=>{if(clean()){dirty=false;location.hash='galeria/evento/'+current.id}})
 }
 function route(){
  const [path,id]=location.hash.split('/')
  root.hidden=path!=='#calendario'
  // Saiu do calendário com evento não salvo: pergunta; se ficar, volta o endereço e avisa as outras telas.
  if(root.hidden&&dirty&&!clean()){history.replaceState(null,'','#calendario');dispatchEvent(new HashChangeEvent('hashchange'));return}
  if(root.hidden){q('#agRemove')?.close();q('#agPicker')?.close();q('#agDialog')?.close();dirty=false;nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Calendário | ASPIE'
  if(dirty&&(!id||!clean())){history.replaceState(null,'','#calendario');return}
  dirty=false
  if(!rows){
   root.innerHTML='<p class="agLoading" role="status">Carregando agenda…</p>'
   load().then(route,e=>{root.innerHTML='<p role="alert">'+esc(e.message)+'</p>'+button('retry','Tentar de novo');on('retry',route)})
   return
  }
  const record=rows.find(r=>String(r.id)===id)
  if(id){personal=false;history.replaceState(null,'','#calendario')}
  open(record?(record.draft||record.live).date||day:day,record,id==='novo')
 }
 addEventListener('hashchange',route)
 // Aulas chegam da API depois: redesenha se o calendário estiver aberto e sem edição.
 addEventListener('aulaschange',()=>{if(!root.hidden&&rows&&!dirty&&!q('#agDialog')?.open)open(day)})
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
 route()
}
