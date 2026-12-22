// Associada: conversas com a diretoria pela API (/api/mensagens, docs/api/comunicacao.md).
// Painel da diretoria (board): ainda no localStorage deste navegador.
window.aspieChat=(()=>{
 const link=document.querySelector('#msgLink'),board=!!document.querySelector('#inicio')
 const key='aspie:mensagens:1',member='novo',side=board?'board':'member',other=board?'member':'board'
 const root=document.createElement(board?'div':'dialog')
 root.id='inbox';root.hidden=board
 root.setAttribute('aria-label','Mensagens')
 const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 4 18 8-18 8 3-8zM6 12h15"/></svg>'
 root.innerHTML=`<div class="imTitle"><h2>Mensagens</h2><small>${board?'Conversas salvas apenas neste navegador':'Conversas com a diretoria da ASPIE'}</small>${board?'':'<button type="button" aria-label="Fechar">×</button>'}</div>
 <div class="imShell"><div class="imLeft"><div class="imTools"><input type="search" aria-label="Buscar conversas" placeholder="Buscar conversas">
 ${board?'<div><button aria-pressed="true">Todas</button><button aria-pressed="false">Sem resposta</button></div>':'<button id="imNew">＋ Falar com a diretoria</button>'}</div>
 <div class="imList"></div></div>
 <div class="imRight"><div class="imHead"><button aria-label="Voltar às conversas">‹</button><div></div></div>
 <div class="imLog" role="log" aria-label="Histórico"></div>
 <form><textarea required maxlength="2000" rows="1" placeholder="Escreva uma mensagem…" aria-label="Mensagem"></textarea><button aria-label="Enviar mensagem">${icon}</button></form>
 <small role="alert"></small></div></div>`
 document.querySelector(board?'main':'body').append(root)
 const q=s=>root.querySelector(s),list=q('.imList'),log=q('.imLog'),field=q('textarea'),search=q('input')
 let conversas=[]
 const read=()=>(board?JSON.parse(localStorage.getItem(key)||'[]'):conversas).slice().sort((a,b)=>b.last-a.last)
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
  link.setAttribute('aria-label',n?'Mensagens, '+n+(n===1?' conversa não lida':' conversas não lidas'):'Mensagens')
 }
 const trocar=c=>{conversas=[...conversas.filter(r=>r.id!==c.id),c]}
 async function carregar(){
  try{
   const lista=(await aspieConteudo.lista('/api/mensagens')).map(aspieConteudo.conversa)
   // Mantém as mensagens já abertas se a conversa não mudou. Com anexo, relê depois de 9 min: o link vale 10.
   const fresca=r=>!r.items.some(i=>i.anexo)||Date.now()-r.lidaEm<9*60000
   conversas=lista.map(c=>{const velha=conversas.find(r=>r.id===c.id);return velha?.completa&&velha.last===c.last&&fresca(velha)?{...velha,unread:c.unread}:c})
   q('[role=alert]').textContent=''
  }catch(erro){q('[role=alert]').textContent=erro.message}
  badge()
  if(active())draw()
 }
 async function abrirConversa(id){
  try{trocar({...aspieConteudo.conversa((await aspieApi.get('/api/mensagens/'+id)).data),lidaEm:Date.now()})}
  catch(erro){
   if(current!==id)return
   log.replaceChildren()
   add(log,'p',erro.message,'imDate').setAttribute('role','alert')
   const deNovo=add(log,'button','Tentar de novo')
   deNovo.type='button'
   deNovo.onclick=()=>{log.replaceChildren();add(log,'p','Carregando a conversa…','imDate').setAttribute('role','status');abrirConversa(id).then(()=>(log.querySelector('button')||field).focus())}
   return
  }
  if(current===id)draw()
 }
 async function enviar(topic,title,text){
  const r=await aspieApi.post('/api/mensagens',{topico:aspieConteudo.topico(topic),titulo:title,texto:text.trim()})
  const c=aspieConteudo.conversa(r.data)
  trocar(c);badge()
  return c.id
 }
 function send(topic,title,text){
  if(!text.trim())return
  if(!board)return enviar(topic,title,text)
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
   if(only&&last.by!=='member'||![r.name,r.title,...r.items.map(i=>i.text)].some(s=>String(s||'').toLowerCase().includes(term)))continue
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
  if(!board&&selected&&!selected.completa){
   add(log,'p','Carregando a conversa…','imDate').setAttribute('role','status')
   abrirConversa(current)
   return
  }
  if(selected?.unread===side&&active()&&!document.hidden){
   if(board){
    const all=JSON.parse(localStorage.getItem(key))
    all.find(r=>r.id===current).unread=''
    localStorage.setItem(key,JSON.stringify(all))
   }else{
    selected.unread=''
    aspieApi.post('/api/mensagens/'+current+'/lida').catch(()=>{selected.unread=side;badge()})
   }
   badge()
  }
  let date=''
  for(const item of selected?.items||[]){
   const d=new Date(item.time),day=d.toLocaleDateString('pt-BR')
   if(date!==day){add(log,'small',day,'imDate');date=day}
   const msg=add(log,'div',item.text,item.by===side?'imBubble mine':'imBubble')
   const arquivo=item.anexo&&aspieConteudo.anexoLink(item.anexo,location.href)
   if(arquivo){
    const a=add(msg,'a','↓ '+arquivo.texto)
    a.href=arquivo.href;a.target='_blank';a.rel='noopener noreferrer';a.style.display='block'
   }
   // Quem escreveu vai em texto, não só no lado e na cor da bolha.
   add(msg,'small',(item.by===side?'Você':board?'Associada':'Diretoria ASPIE')+' · '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))
  }
  if(!selected)add(log,'p','Como podemos ajudar?','imDate')
  log.scrollTop=log.scrollHeight
 }
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();q('form').requestSubmit()}}
 q('form').onsubmit=async e=>{
  e.preventDefault()
  if(!current||!field.value.trim())return
  const r=read().find(r=>r.id===current),botao=q('form button')
  botao.disabled=true
  try{
   const id=await send(r?.topic||current.slice(member.length+1),r?.title||topics.get(current)||'Assuntos gerais',field.value)
   if(!board&&id!==current){drafts.delete(current);current=id}
  }catch(erro){
   q('[role=alert]').textContent=board?'Não foi possível salvar. Tente novamente.':erro.message
   return
  }finally{botao.disabled=false}
  field.value='';choose(current);field.focus()
 }
 search.oninput=draw
 q('.imHead button').onclick=()=>choose('')
 function open(id,title){
  if(title)topics.set(id,title)
  if(!root.open)root.showModal()
  search.value='';choose(id||'')
  if(!board)carregar()
 }
 if(!board){
  // A conversa geral que já existe continua; senão, começa uma nova.
  const geral=()=>read().find(r=>r.topic==='geral')?.id||member+':geral'
  link.onclick=e=>{e.preventDefault();open(read().length?'':geral())}
  q('.imTitle button').onclick=()=>root.close()
  q('#imNew').onclick=()=>open(geral())
  carregar()
  setInterval(()=>{if(!document.hidden)carregar()},60000)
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
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active())board?draw():carregar()})
 return {pending,start,open,send}
})()
