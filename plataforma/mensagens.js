window.aspieChat=(()=>{
 const link=document.querySelector('#msgLink'),board=!!document.querySelector('#inicio')
 const key='aspie:mensagens:1',member='000',side=board?'board':'member',other=board?'member':'board'
 const root=document.createElement(board?'div':'dialog')
 root.id='inbox';root.hidden=board
 root.setAttribute('aria-label','Mensagens')
 const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 4 18 8-18 8 3-8zM6 12h15"/></svg>'
 root.innerHTML=`<div class="imTitle"><h2>Mensagens</h2><small>Conversas salvas apenas neste navegador</small>${board?'':'<button type="button" aria-label="Fechar">×</button>'}</div>
 <div class="imShell"><div class="imLeft"><div class="imTools"><input type="search" aria-label="Buscar conversas" placeholder="Buscar conversas">
 ${board?'<div><button aria-pressed="true">Todas</button><button aria-pressed="false">Sem resposta</button></div>':'<button id="imNew">＋ Falar com a diretoria</button>'}</div>
 <div class="imList"></div></div>
 <div class="imRight"><div class="imHead"><button aria-label="Voltar às conversas">‹</button><div></div></div>
 <div class="imLog" role="log" aria-label="Histórico"></div>
 <form><textarea required maxlength="2000" rows="1" placeholder="Escreva uma mensagem…" aria-label="Mensagem"></textarea><button aria-label="Enviar mensagem">${icon}</button></form>
 <small role="alert"></small></div></div>`
 document.querySelector(board?'main':'body').append(root)
 const q=s=>root.querySelector(s),list=q('.imList'),log=q('.imLog'),field=q('textarea'),search=q('input')
 const read=()=>JSON.parse(localStorage.getItem(key)||'[]').filter(r=>board||r.member===member).sort((a,b)=>b.last-a.last)
 const pending=()=>read().filter(r=>r.items.at(-1).by==='member')
 const active=()=>board?!root.hidden:root.open
 let current='',only=false,refresh=()=>{}
 const drafts=new Map(),topics=new Map()
 function add(p,tag,text,cls=''){
  const el=document.createElement(tag);el.textContent=text;el.className=cls;p.append(el);return el
 }
 function badge(){
  const b=link.querySelector('b'),n=board?pending().length:read().filter(r=>r.unread==='member').length
  b.hidden=!n;b.textContent=n
 }
 function send(topic,title,text){
  if(!text.trim())return
  const rows=JSON.parse(localStorage.getItem(key)||'[]')
  const id=board?current:member+':'+topic
  let r=rows.find(r=>r.id===id)
  if(!r){
   if(board)throw Error()
   r={id,member,name:document.querySelector('#account strong').textContent.trim()||aspieSessao.pessoa()?.nome||'',topic,title,items:[]}
   rows.push(r)
  }
  r.last=Date.now();r.unread=other
  r.items.push({by:side,text:text.trim(),time:r.last})
  localStorage.setItem(key,JSON.stringify(rows))
  badge();refresh()
  return id
 }
 function choose(id){
  drafts.set(current,field.value)
  current=id;field.value=drafts.get(id)||''
  root.classList.toggle('imOpen',!!id)
  q('[role=alert]').textContent=''
  draw()
 }
 function draw(){
  const rows=read(),term=search.value.trim().toLowerCase()
  list.replaceChildren()
  const selected=rows.find(r=>r.id===current)
  for(const r of rows){
   const last=r.items.at(-1)
   if(only&&last.by!=='member'||![r.name,r.title,...r.items.map(i=>i.text)].some(s=>s.toLowerCase().includes(term)))continue
   const b=add(list,'button',''),name=board?r.name:r.title
   b.setAttribute('aria-pressed',current===r.id)
   add(b,'span',board?name.split(' ').slice(0,2).map(n=>n[0]).join(''):'A','imAvatar')
   const info=add(b,'div','')
   add(info,'strong',name)
   if(board)add(info,'small',r.title)
   add(info,'span',(last.by===side?'Você · ':'')+last.text)
   const meta=add(b,'div','')
   add(meta,'small',new Date(r.last).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}))
   if(current!==r.id&&r.unread===side)add(meta,'i','').setAttribute('aria-label','Não lida')
   b.onclick=()=>choose(r.id)
  }
  if(!list.children.length)add(list,'p',term?'Nenhuma conversa encontrada.':only?'Tudo respondido.':'Nenhuma conversa por enquanto.')
  const head=q('.imHead div')
  head.replaceChildren();log.replaceChildren()
  q('form').hidden=!current
  q('.imHead').hidden=!current
  if(!current){
   const empty=add(log,'div','','imEmpty')
   empty.append(link.querySelector('svg').cloneNode(true))
   add(empty,'strong',rows.length?'Escolha uma conversa':'Mensagens da associação')
   add(empty,'p',board?'As dúvidas sobre aulas e a plataforma aparecem aqui.':'Envie uma mensagem à diretoria.')
   return
  }
  add(head,'strong',board?selected?.name:'Diretoria ASPIE')
  add(head,'small',selected?.title||topics.get(current)||'Assuntos gerais')
  if(selected?.unread===side&&active()&&!document.hidden){
   const all=JSON.parse(localStorage.getItem(key))
   all.find(r=>r.id===current).unread=''
   localStorage.setItem(key,JSON.stringify(all));badge()
  }
  let date=''
  for(const item of selected?.items||[]){
   const d=new Date(item.time),day=d.toLocaleDateString('pt-BR')
   if(date!==day){add(log,'small',day,'imDate');date=day}
   const msg=add(log,'div',item.text,item.by===side?'imBubble mine':'imBubble')
   add(msg,'small',d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))
  }
  if(!selected)add(log,'p','Como podemos ajudar?','imDate')
  log.scrollTop=log.scrollHeight
 }
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();q('form').requestSubmit()}}
 q('form').onsubmit=e=>{
  e.preventDefault()
  if(!current||!field.value.trim())return
  const r=read().find(r=>r.id===current)
  try{send(r?.topic||current.slice(member.length+1),r?.title||topics.get(current)||'Assuntos gerais',field.value)}
  catch{q('[role=alert]').textContent='Não foi possível salvar. Tente novamente.';return}
  field.value='';choose(current);field.focus()
 }
 search.oninput=draw
 q('.imHead button').onclick=()=>choose('')
 function open(id,title){
  if(title)topics.set(id,title)
  if(!root.open)root.showModal()
  search.value='';choose(id||'')
 }
 if(!board){
  link.onclick=e=>{e.preventDefault();open(read().length?'':member+':geral')}
  q('.imTitle button').onclick=()=>root.close()
  q('#imNew').onclick=()=>open(member+':geral')
  badge()
 }
 function start(fn){
  refresh=fn
  const filters=q('.imTools div').children
  Array.from(filters).forEach((b,i)=>b.onclick=()=>{
   only=!!i;Array.from(filters).forEach(el=>el.setAttribute('aria-pressed',el===b));choose('')
  })
  function route(){
   root.hidden=location.hash!=='#mensagens'
   link.removeAttribute('aria-current')
   if(root.hidden)return
   link.setAttribute('aria-current','page')
   document.querySelector('#inicio').hidden=true
   document.querySelector('#home').removeAttribute('aria-current')
   document.title='Mensagens | ASPIE'
   search.value=''
   filters[0].click()
   if(matchMedia('(min-width:1000px)').matches)choose((pending()[0]||read()[0])?.id||'')
  }
  addEventListener('hashchange',route);route();badge()
 }
 addEventListener('storage',e=>{if(e.key===key){badge();refresh();if(active())draw()}})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active())draw()})
 return {pending,start,open,send}
})()
