// Notificações. Associada: a chave "Receber notificações" e as escolhas por tipo vêm da API (/api/notificacoes/preferencias),
// e o sino mostra as notificações da conta (/api/notificacoes), com lidas e não lidas.
// Diretoria: a chave continua local, porque só liga o indicador de pendências do painel.
const alertsControl=(()=>{
 const board=sessionStorage.getItem('aspie-demo')==='board'
 const key='aspie-board-notifications'
 let prefs=null,carregando=null,naoLidas=0
 const enabled=()=>board?localStorage.getItem(key)!=='0':prefs?.ativas!==false
 // Aviso local de um tipo (aulas, revistas) com a chave geral e a escolha da plataforma para o tipo, como a API guarda.
 const tipoAtivo=tipo=>enabled()&&prefs?.tipos?.find?.(x=>x.tipo===tipo)?.plataforma!==false
 const lang=()=>document.documentElement.lang
 const t=(pt,en,es)=>lang()==='en'?en:lang()==='es'?es:pt
 const words={
  'pt-BR':['Receber notificações','Ativadas','Desativadas','Ative as notificações para personalizar os avisos. Suas escolhas foram mantidas.'],
  en:['Receive notifications','On','Off','Turn on notifications to customize alerts. Your choices have been saved.'],
  es:['Recibir notificaciones','Activadas','Desactivadas','Activa las notificaciones para personalizar los avisos. Se conservaron tus preferencias.']
 }

 // Preferências da API, pedidas uma vez por página.
 function preferencias(){
  if(board)return Promise.resolve(null)
  carregando??=aspieApi.get('/api/notificacoes/preferencias').then(r=>{prefs=r.data;sync();return prefs},erro=>{carregando=null;throw erro})
  return carregando
 }
 async function salvar(dados){
  const r=await aspieApi.patch('/api/notificacoes/preferencias',dados)
  prefs=r.data
  sync()
  return prefs
 }

 function sync(){
  bellLabel()
  const box=document.querySelector('#alerts-control')
  if(!box)return
  const on=enabled()
  const [title,yes,no,hint]=words[lang()]||words['pt-BR']
  const input=box.querySelector('input')
  input.checked=on
  box.querySelector('.alert-title').textContent=title
  box.querySelector('small').textContent=on?yes:no
  const table=document.querySelector('#detail table')
  if(table){
   table.classList.toggle('muted',!on)
   table.querySelectorAll('input[data-canal]').forEach(option=>option.disabled=!on||option.dataset.canal==='whatsapp'&&!prefs?.whatsappDisponivel)
   const message=box.querySelector('p')
   message.textContent=hint
   message.hidden=on
  }
  const bell=document.querySelector('#bell')
  if(bell){
   bell.classList.toggle('muted',!on)
   document.querySelector('#notifications>p').hidden=!on
  }
 }
 function mount(parent){
  const box=document.createElement('div')
  box.id='alerts-control'
  box.innerHTML='<label><span><span class="alert-title" id="alert-title"></span><small></small></span><input type="checkbox" role="switch" aria-labelledby="alert-title"></label><p hidden></p><div class="alerts-erro" role="alert"></div>'
  const input=box.querySelector('input'),erro=box.querySelector('.alerts-erro')
  input.onchange=async e=>{
   const on=e.target.checked
   erro.textContent=''
   if(board){localStorage.setItem(key,on?'1':'0');sync();return}
   const tinhaFoco=document.activeElement===input
   input.disabled=true
   try{await salvar({ativas:on})}
   catch(falha){erro.textContent=falha.message}
   finally{input.disabled=false;sync();if(tinhaFoco)input.focus()}
  }
  parent.after(box)
  sync()
  preferencias().catch(falha=>{erro.textContent=falha.message})
 }

 // Sino da plataforma: lista própria (#avisos), separada do <p> onde as outras telas ainda põem avisos locais.
 const bell=document.querySelector('#bell'),painel=document.querySelector('#notifications')
 let lista,estado,todas
 function bellLabel(){
  if(!bell||board)return
  const base=t('Notificações','Notifications','Notificaciones')
  bell.setAttribute('aria-label',naoLidas?base+', '+naoLidas+' '+t(naoLidas>1?'não lidas':'não lida',naoLidas>1?'unread':'unread',naoLidas>1?'sin leer':'sin leer'):base)
  let marca=bell.querySelector('.avisos-qtd')
  if(!marca){marca=document.createElement('span');marca.className='avisos-qtd';marca.setAttribute('aria-hidden','true');bell.append(marca)}
  marca.textContent=naoLidas>99?'99+':String(naoLidas)
  marca.hidden=!naoLidas
  if(todas){todas.hidden=!naoLidas;todas.textContent=t('Marcar todas como lidas','Mark all as read','Marcar todas como leídas')}
 }
 const dataHora=v=>{const d=new Date(v);return isNaN(d)?'':d.toLocaleString(lang(),{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}
 function item(n){
  const li=document.createElement('li')
  li.className=n.lida?'lida':'nao-lida'
  const destino=aspieConta.linkAviso(n.link),direto=aspieConta.semLogin(destino)
  const alvo=document.createElement(destino?'a':'button')
  if(destino)alvo.href=destino
  else alvo.type='button'
  const titulo=document.createElement('strong'),texto=document.createElement('span'),quando=document.createElement('time')
  titulo.textContent=n.titulo
  texto.textContent=n.texto||''
  quando.dateTime=n.criadaEm||''
  quando.textContent=dataHora(n.criadaEm)
  if(!n.lida){
   const marca=document.createElement('span')
   marca.className='avisos-sr'
   marca.textContent=t(' (não lida)',' (unread)',' (sin leer)')
   titulo.append(marca)
  }
  alvo.append(titulo,texto,quando)
  // O painel fecha ao seguir o link: o aviso que abre algo na mesma página (aula, caixa, novidade) não fica coberto.
  // Endereço igual ao atual não dispara hashchange (ex.: já em #aulas/1/duvidas, mas na aba Materiais): a rota roda de novo à mão.
  const seguir=para=>{
   globalThis.closePanel?.();bell.focus({preventScroll:true})
   const url=new URL(para,location.href).href
   if(url!==location.href||!new URL(url).hash)return location.assign(url)
   dispatchEvent(new HashChangeEvent('hashchange',{oldURL:url,newURL:url}))
  }
  alvo.onclick=async e=>{
   const novaAba=e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0
   if(n.lida){
    if(!destino||novaAba)return
    e.preventDefault()
    // Direto só com a sessão valendo: sem ela, /cadastro/ abriria um cadastro novo em vez de pedir o login.
    if(direto!==destino)try{await aspieApi.get('/api/auth/eu',{redirecionar:false})}catch{return seguir(destino)}
    return seguir(direto)
   }
   e.preventDefault()
   try{
    await aspieApi.post('/api/notificacoes/'+encodeURIComponent(n.id)+'/lida',undefined,{redirecionar:direto===destino})
    n.lida=true
    naoLidas=Math.max(0,naoLidas-1)
    li.className='lida'
    alvo.querySelector('.avisos-sr')?.remove()
    bellLabel()
   }catch(falha){
    if(!destino){estado.textContent=falha.message;return}
    if(falha.status===401&&direto===destino)return // o api.js já mandou para o login
    // Com link, segue mesmo se não marcou: a notificação continua não lida no servidor e na tela.
    return seguir(destino)
   }
   if(destino)seguir(direto)
  }
  li.append(alvo)
  return li
 }
 async function carregarSino(){
  estado.textContent=t('Carregando notificações…','Loading notifications…','Cargando notificaciones…')
  lista.setAttribute('aria-busy','true')
  try{
   // shortcut: mostra as 10 mais recentes; uma página "ver todas" entra se a ASPIE pedir.
   const r=await aspieApi.get('/api/notificacoes?per_page=10')
   naoLidas=r.meta?.naoLidas|0
   lista.replaceChildren(...(r.data||[]).map(item))
   estado.textContent=r.data?.length?'':t('Nenhuma notificação no momento.','No notifications yet.','No hay notificaciones.')
  }catch(falha){
   estado.textContent=t('Não foi possível carregar as notificações. ','Unable to load notifications. ','No se pudieron cargar las notificaciones. ')+falha.message
  }finally{lista.removeAttribute('aria-busy');bellLabel();semLocais()}
 }
 // O <p> só mostra avisos locais (aulas, revistas): sem eles, o "Nenhuma notificação" dele repetiria o da lista da API.
 function semLocais(){
  const p=painel.querySelector(':scope>p')
  if(p)p.style.display=p.querySelector('a')?'':'none'
 }
 if(bell&&painel&&!board){
  lista=document.createElement('ul')
  lista.id='avisos'
  estado=document.createElement('div')
  estado.className='avisos-estado'
  estado.setAttribute('role','status')
  todas=document.createElement('button')
  todas.type='button'
  todas.id='avisos-todas'
  todas.hidden=true
  todas.onclick=async()=>{
   todas.disabled=true
   try{
    await aspieApi.post('/api/notificacoes/lidas')
    naoLidas=0
    for(const li of lista.children){li.className='lida';li.querySelector('.avisos-sr')?.remove()}
    bellLabel()
    bell.focus()
   }catch(falha){estado.textContent=falha.message}
   finally{todas.disabled=false}
  }
  painel.querySelector('strong').after(estado,lista,todas)
  // O portal abre o painel e as outras telas põem os avisos locais depois deste clique: confere na volta do evento.
  bell.addEventListener('click',()=>setTimeout(()=>{if(bell.getAttribute('aria-expanded')==='true')carregarSino();semLocais()}))
  carregarSino()
  // As escolhas por tipo decidem os avisos locais de aulas e revistas (tipoAtivo); sem elas, ficam ligados.
  preferencias().catch(()=>{})
 }

 window.addEventListener('storage',e=>{if(board&&(e.key===key||e.key===null))sync()})
 window.addEventListener('pageshow',sync)
 return {mount,sync,enabled,tipoAtivo,preferencias,salvar}
})()
