// Conversas entre associada e diretoria pela API (docs/api/comunicacao.md):
// associada em /api/mensagens; painel da diretoria (board) em /api/diretoria/mensagens.
window.aspieChat=(()=>{
 const link=document.querySelector('#msgLink'),board=!!document.querySelector('#inicio')
 const member='novo',side=board?'board':'member',base=board?'/api/diretoria/mensagens':'/api/mensagens'
 const root=document.createElement(board?'div':'dialog')
 root.id='inbox';root.hidden=board
 root.setAttribute('aria-label','Mensagens')
 const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 4 18 8-18 8 3-8zM6 12h15"/></svg>'
 root.innerHTML=`<div class="imTitle"><h2>Mensagens</h2>${board?'':'<small>Conversas com a diretoria da ASPIE</small><button type="button" aria-label="Fechar">×</button>'}</div>
 <small class="imLoadError" role="status"></small>
 <div class="imShell"><div class="imLeft"><div class="imTools"><input type="search" aria-label="Buscar conversas" placeholder="Buscar conversas">
 ${board?'<div><button aria-pressed="true">Todas</button><button aria-pressed="false">Sem resposta</button></div>':'<button id="imNew">＋ Falar com a diretoria</button>'}</div>
 <div class="imList"></div></div>
 <div class="imRight"><div class="imHead"><button aria-label="Voltar às conversas">‹</button><div></div></div>
 <div class="imLog" role="log" aria-label="Histórico"></div>
 <form><textarea required maxlength="2000" rows="1" placeholder="Escreva uma mensagem…" aria-label="Mensagem"></textarea><button aria-label="Enviar mensagem">${icon}</button></form>
 <small class="imRO" hidden>Seu cargo pode ler as mensagens, mas não responder.</small>
 <small role="alert"></small></div></div>`
 document.querySelector(board?'main':'body').append(root)
 const q=s=>root.querySelector(s),list=q('.imList'),log=q('.imLog'),field=q('textarea'),search=q('input')
 let conversas=[]
 // Conversa pedida pelo link do aviso (#mensagens/ID): abre quando a lista chegar, se a associada não escolheu outra antes.
 let pendente=''
 const read=()=>conversas.slice().sort((a,b)=>b.last-a.last)
 // Diretoria: ler exige ver o módulo contatos; responder exige editar.
 const pessoa=()=>aspieSessao.pessoa()
 const podeLer=()=>!board||aspieSessao.podeVer(pessoa(),'contatos')
 const podeResponder=()=>!board||aspieSessao.podeEditar(pessoa(),'contatos')
 const lerAulas=()=>board&&podeLer()&&aspieSessao.podeVer(pessoa(),'aulas')
 const editar=r=>podeResponder()&&(!board||!!r&&(!r.duvidaId||!r.respondida&&aspieSessao.podeEditar(pessoa(),'aulas')))
 const pending=()=>read().filter(r=>r.items.at(-1)?.by==='member')
 const active=()=>board?!root.hidden:root.open
 let current='',only=false,refresh=()=>{},carregou=false,enviando=false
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
 // O que a tela mostra da lista: se não mudou, a atualização não redesenha (foco, rolagem e leitor de tela ficam onde estão).
 const assinatura=()=>JSON.stringify(read().map(r=>[r.id,r.last,r.unread,r.completa,r.respondida,r.title,r.items.at(-1)?.text]))
 let versao=0
 const cache=new Map()
 async function aulas(historico){
  if(!lerAulas())return []
  const lista=await aspieConteudo.lista('/api/diretoria/aulas?per_page=100')
  const buscar=lista.filter(a=>historico||a.duvidasPendentes>0||(cache.has(a.id)&&cache.get(a.id)!==a.duvidasPendentes))
  const {rows,falhou}=await aspieConteudo.listarDuvidas(url=>aspieApi.get(url),buscar)
  if(!falhou)for(const a of buscar)cache.set(a.id,a.duvidasPendentes)
  const ids=new Set(lista.map(a=>a.id)),novas=new Set(buscar.map(a=>a.id))
  const antigas=conversas.filter(r=>r.duvidaId&&ids.has(r.aulaId)&&!novas.has(r.aulaId))
  if(falhou)q('.imLoadError').textContent='Algumas dúvidas não puderam ser carregadas.'
  return antigas.concat(rows)
 }
 async function carregar(historico=false){
  if(!podeLer())return
  const antes=carregou?assinatura():'',turno=++versao
  q('.imLoadError').textContent=''
  const [gerais,perguntas]=await Promise.allSettled([aspieConteudo.lista(base),aulas(historico)])
  if(turno!==versao)return
  const lista=gerais.status==='fulfilled'?gerais.value.map(c=>aspieConteudo.conversa(c,board)):[]
  if(gerais.status==='rejected'||perguntas.status==='rejected')q('.imLoadError').textContent='Falha ao atualizar '+(gerais.status==='rejected'?'as conversas':'as dúvidas das aulas')+'.'
  const fresca=r=>!r.items.some(i=>i.anexo)||Date.now()-r.lidaEm<9*60000
  const antigas=new Map(conversas.map(r=>[r.id,r]))
  conversas=lista.map(c=>{
   const velha=antigas.get(c.id)
   return velha&&velha.last>c.last?velha:velha?.completa&&velha.last===c.last&&fresca(velha)?{...velha,unread:c.unread}:c
  }).concat(perguntas.value||[])
  carregou=true
  badge()
  abrirPendente()
  if(assinatura()!==antes){
   if(board)refresh()
   if(active())draw()
  }
 }
 async function abrirConversa(id){
  try{trocar({...aspieConteudo.conversa((await aspieApi.get(base+'/'+id)).data,board),lidaEm:Date.now()})}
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
 // Associada abre ou continua a conversa do tópico; a diretoria responde na conversa aberta.
 async function send(topic,title,text){
  if(!text.trim())return
  if(board){
   const alvo=conversas.find(r=>r.id===current)
   if(!editar(alvo))throw Error('Esta conversa não permite resposta.')
   if(alvo.duvidaId){
    const resposta=text.trim()
    await aspieApi.post('/api/diretoria/aulas/'+alvo.aulaId+'/duvidas/'+alvo.duvidaId+'/resposta',{resposta})
    const time=Date.now()
    versao++
    trocar({...alvo,respondida:true,last:time,items:[...alvo.items,{by:'board',text:resposta,time}]})
    badge();refresh()
    dispatchEvent(new CustomEvent('duvida-respondida',{detail:alvo.aulaId}))
    if(active())draw()
    return alvo.id
   }
  }
  const r=board
   ?await aspieApi.post(base+'/'+current,{texto:text.trim()})
   :await aspieApi.post(base,{topico:aspieConteudo.topico(topic),titulo:title,texto:text.trim()})
  versao++
  const c={...aspieConteudo.conversa(r.data,board),lidaEm:Date.now()}
  trocar(c);badge()
  if(board)refresh()
  return c.id
 }
 function abrirPendente(){
  const alvo=pendente&&read().find(r=>String(r.id)===pendente)
  pendente=''
  if(!alvo||!root.open||current)return
  choose(alvo.id)
  // No celular a lista some com a conversa aberta: o foco não pode ficar na busca escondida.
  ;(q('form').hidden?q('.imHead button'):field).focus()
 }
 function choose(id){
  if(id)pendente=''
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
  if(board&&current&&!selected){drafts.set(current,field.value);current='';field.value='';root.classList.remove('imOpen')}
  for(const r of rows){
   const last=r.items.at(-1)||{by:'',text:''}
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
  if(!list.children.length)add(list,'p',q('.imLoadError').textContent?'Lista incompleta.':!podeLer()?'Seu cargo não tem acesso às mensagens.':!carregou?'Carregando conversas…':term?'Nenhuma conversa encontrada.':only?'Tudo respondido.':'Nenhuma conversa por enquanto.').setAttribute('role','status')
  const head=q('.imHead div')
  head.replaceChildren();log.replaceChildren()
  q('form').hidden=!current||!editar(selected)
  q('.imRO').hidden=!current||editar(selected)
  q('.imRO').textContent=selected?.respondida?'Dúvida respondida.':'Seu cargo pode ler as mensagens, mas não responder.'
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
  if(selected&&!selected.completa){
   add(log,'p','Carregando a conversa…','imDate').setAttribute('role','status')
   abrirConversa(current)
   return
  }
  // Na diretoria a não lida é de todos: só quem pode responder a dá por lida.
  if(selected?.unread===side&&active()&&!document.hidden&&podeResponder()){
   selected.unread=''
   aspieApi.post(base+'/'+current+'/lida').catch(()=>{selected.unread=side;badge()})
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
   add(msg,'small',(item.autor|| (item.by===side?'Você':board?'Associada':'Diretoria ASPIE'))+' · '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))
  }
  if(!selected)add(log,'p','Como podemos ajudar?','imDate')
  log.scrollTop=log.scrollHeight
 }
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();q('form').requestSubmit()}}
 q('form').onsubmit=async e=>{
  e.preventDefault()
  // Um envio por vez: o Enter não passa pelo botão desativado, e cada envio grava e avisa a associada.
  if(enviando||!current||!field.value.trim())return
  const alvo=current,r=read().find(r=>r.id===alvo),botao=q('form button')
  enviando=botao.disabled=true
  try{
   const id=await send(r?.topic||String(alvo).slice(member.length+1),r?.title||topics.get(alvo)||'Assuntos gerais',field.value)
   // Se trocou de conversa durante o envio, o rascunho da outra fica como está.
   if(current!==alvo){drafts.delete(alvo);return}
   if(!board&&id!==alvo){drafts.delete(alvo);current=id}
  }catch(erro){
   if(current===alvo)q('[role=alert]').textContent=erro.message
   return
  }finally{enviando=botao.disabled=false}
  field.value='';choose(current);if(!q('form').hidden)field.focus()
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
  // Link do aviso (sino ou e-mail): /plataforma/#mensagens abre a caixa por cima da tela em que a associada está,
  // e /plataforma/#mensagens/ID abre direto essa conversa (se ela não estiver na lista, fica a caixa).
  // A barra volta ao endereço anterior (o próximo clique abre de novo) e as outras rotas não veem o #mensagens:
  // senão a tela de trás voltava para a home e a aula aberta recarregava.
  const pelaUrl=e=>{
   const rota=aspieConteudo.rotaMensagens(location.hash)
   if(!rota)return
   e?.stopImmediatePropagation()
   history.replaceState(history.state,'',e?.oldURL||location.pathname+location.search)
   pendente=rota.conversa
   open('')
   search.focus()
  }
  addEventListener('hashchange',pelaUrl,true)
  if(aspieConteudo.rotaMensagens(location.hash))pelaUrl();else carregar()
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
   filters[0].click();carregar(true)
  }
  addEventListener('hashchange',route);route();badge()
  if(!active())carregar()
  setInterval(()=>{if(!document.hidden)carregar()},60000)
 }
 if(board)addEventListener('resposta-na-aula',()=>carregar(true))
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active())carregar()})
 return {pending,start,open,send}
})()
