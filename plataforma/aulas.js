// Catálogo, progresso, favoritas, presença, dúvidas e materiais vêm da API (/api/aulas, docs/api/aulas.md).
function setupSchool({q,t,key,calendar}){
 const root=q('#school'),link=q('#classLink')
 const lessonTime=c=>c.start.slice(11,16).replace(':','h')
 const lessonEnd=c=>Date.parse(c.start)+(Number(c.minutes)||60)*60000
 let filter=0,query='',criteria={},timer,active,tab=0
 let courses=[],carregando=true,falha=''
 const state=c=>c.meuEstado
 const idioma=()=>document.documentElement.lang||'pt-BR'
 const escape=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const safeUrl=s=>{try{const u=new URL(s,location.href);return (u.protocol==='https:'||u.origin===location.origin)&&!u.username&&!u.password?u.href:''}catch{return ''}}
 // Fora da tela de aulas (ex.: "Confirmar presença" no calendário) o #ls-msg não existe: usa um aviso fixo na página.
 const avisoGeral=document.createElement('div')
 avisoGeral.setAttribute('role','status')
 document.body.append(avisoGeral)
 function avisar(texto){
  const msg=q('#ls-msg')||avisoGeral
  if(msg===avisoGeral)avisoGeral.style.cssText=texto?'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:50;max-width:min(90vw,480px);padding:12px 18px;border-radius:12px;background:#071e41;color:#fff':''
  msg.textContent=texto
  clearTimeout(avisar.timer);avisar.timer=setTimeout(()=>{msg.textContent='';if(msg===avisoGeral)avisoGeral.style.cssText=''},4000)
 }
 // As capas são links assinados de 60 min: a lista é renovada em segundo plano antes disso.
 let carregadaEm=0
 async function carregar(renovar=false){
  if(!renovar){carregando=true;falha=''}
  try{
   const novas=(await aspieConteudo.lista('/api/aulas?per_page=100')).map(aspieConteudo.aula)
   // A aula aberta continua o mesmo objeto, para não perder o estado da tela nem o player.
   courses=novas.map(n=>active&&String(n.id)===String(active.id)?active:n)
   carregadaEm=Date.now();falha=''
  }catch(erro){
   if(renovar)return // a lista antiga continua na tela; tenta de novo no próximo ciclo
   falha=erro.message||t('Não foi possível carregar as aulas.','Could not load the classes.','No fue posible cargar las clases.')
  }
  carregando=false
  calendar()
  if(!/^#aulas(\/|$)/.test(location.hash))return
  if(!renovar)route()
  else if(!active&&q('#ls-list'))list()
 }
 const renovarSeVelha=()=>{if(!document.hidden&&!carregando&&Date.now()-carregadaEm>45*60000)carregar(true)}
 setInterval(renovarSeVelha,60000)
 document.addEventListener('visibilitychange',renovarSeVelha)
 // Troca a aula da lista pela versão nova da API (estado e links temporários).
 function atualizar(c,dados){
  const nova=aspieConteudo.aula(dados)
  courses=courses.map(x=>x.id===c.id?nova:x)
  if(active?.id===c.id)active=nova
  return nova
 }
 const days=d=>courses.filter(c=>key(c.date)===key(d)).sort((a,b)=>a.date-b.date)
 const byId=id=>courses.find(c=>String(c.id)===String(id))
 const next=()=>courses.filter(c=>!c.recording&&lessonEnd(c)>Date.now()).sort((a,b)=>a.date-b.date)
 const day=d=>days(d)[0]
 const label=c=>(state(c).yes?'✓ ':'')+lessonTime(c)+' · '+c.title
 const date=c=>c.date.toLocaleDateString(idioma(),{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'})
 const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
 const heart=icon('M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z'),check=icon('M4 12l5 5L20 6')
 const fav=c=>`<button class="ls-heart" data-love="${c.id}" aria-label="${t('Favoritar','Favorite','Marcar como favorita')} ${escape(c.title)}" aria-pressed="${!!state(c).love}">${heart}</button>`
 const presenca=c=>state(c).yes?check+t('Presença confirmada','Attendance confirmed','Asistencia confirmada'):t('Confirmar presença','Confirm attendance','Confirmar asistencia')
 const rsvp=c=>`<button class="ls-rsvp" data-presence="${c.id}" aria-pressed="${!!state(c).yes}">${presenca(c)}</button>`
 async function confirmClass(c){
  const ativo=!state(c).yes
  if(!ativo&&!confirm(t('Cancelar sua confirmação de presença?','Cancel your attendance confirmation?','¿Cancelar tu confirmación de asistencia?')))return
  try{
   const r=await aspieApi.put('/api/aulas/'+c.id+'/presenca',{ativo})
   c.meuEstado={...c.meuEstado,...r.data}
  }catch(erro){avisar(erro.message);return}
  // Atualiza os botões no lugar, sem trocar o elemento focado; o calendário é redesenhado e o foco volta ao botão dele.
  const foco=document.activeElement?.closest?.('[data-presence]'),noCalendario=foco&&!root.contains(foco)
  calendar()
  root.querySelectorAll(`[data-presence="${c.id}"]`).forEach(b=>{b.setAttribute('aria-pressed',!!state(c).yes);b.innerHTML=presenca(c)})
  if(noCalendario)[...document.querySelectorAll(`[data-presence="${c.id}"]`)].find(b=>!root.contains(b))?.focus()
  avisar(state(c).yes?t('Presença confirmada.','Attendance confirmed.','Asistencia confirmada.'):t('Confirmação cancelada.','Confirmation cancelled.','Confirmación cancelada.'))
 }
 async function favoritar(c){
  const ativo=!state(c).love
  try{
   const r=await aspieApi.put('/api/aulas/'+c.id+'/favorita',{ativo})
   c.meuEstado={...c.meuEstado,...r.data}
  }catch(erro){avisar(erro.message);return}
  if(!active&&filter===3){
   list()
   // Na aba Favoritas o cartão some: o foco vai para o coração que ficou ou para a própria aba.
   ;(root.querySelector(`[data-love="${c.id}"]`)||root.querySelector('[data-tab="3"]'))?.focus()
  }else root.querySelectorAll(`[data-love="${c.id}"]`).forEach(x=>x.setAttribute('aria-pressed',state(c).love))
  avisar(state(c).love?t('Aula adicionada às favoritas.','Class added to favorites.','Clase añadida a favoritas.'):t('Aula removida das favoritas.','Class removed from favorites.','Clase quitada de favoritas.'))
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
 const tabNames=()=>t(tabs,['All','Upcoming classes','Recordings','Favorites','Materials'],['Todas','Próximas clases','Grabadas','Favoritas','Materiales'])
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
  const labels=tabNames()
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
 const bloqueio=c=>`<div class="ls-recording"><div><span class="eyebrow">${t('Conteúdo exclusivo','Exclusive content','Contenido exclusivo')}</span><h2>${escape(c.title)}</h2><p>${t('Esta aula está disponível para associadas com a anuidade em dia. Regularize seu pagamento para assistir e baixar os materiais.','This class is available to members with up-to-date dues. Settle your payment to watch it and download the materials.','Esta clase está disponible para asociadas con la cuota al día. Regulariza tu pago para verla y descargar los materiales.')}</p></div><img alt="" src="${escape(c.img)}"></div>`
 function recording(c){
  if(!c.liberada||c.recording==='bloqueada')return bloqueio(c)
  if(c.video)return '<div class="ls-player" role="region" aria-label="'+t('Vídeo da aula ','Class video: ','Video de la clase ')+escape(c.title)+'"><mux-player stream-type="on-demand" disable-tracking disable-cookies></mux-player><p role="status" aria-live="polite">'+t('Carregando o vídeo…','Loading the video…','Cargando el video…')+'</p></div>'
  return `<div class="ls-recording"><div><span class="eyebrow">${t('Aula gravada','Recorded class','Clase grabada')} · ${escape(c.duration)}</span><h2>${escape(c.title)}</h2><p>${escape(c.desc)}</p>
  <a href="${escape(safeUrl(c.recording))}" target="_blank" rel="noopener noreferrer">${icon('M7 4v16l13-8z')} ${t('Assistir no Zoom','Watch on Zoom','Ver en Zoom')} ↗</a>
  <small>${t('Se o Zoom solicitar um código, use o enviado pela ASPIE.','If Zoom asks for a passcode, use the one ASPIE sent you.','Si Zoom pide un código, usa el que envió ASPIE.')}</small></div><img alt="ASPIE" src="${escape(c.img)}"></div>`
 }
 function card(c){
  if(c.recording)return `<article class="ls-card ls-real"><a href="#aulas/${c.id}"><div class="ls-photo"><img alt="" src="${escape(c.img)}"><span>${escape(c.duration)}</span><b>${icon('M7 4v16l13-8z')}</b></div><div><small>${escape(c.cat)} · ${date(c)}</small><h3>${escape(c.title)}</h3><div>${escape(c.name)}</div><strong>${t('Ver aula','View class','Ver clase')} →</strong></div></a>${fav(c)}</article>`
  const future=next().includes(c)
  return `<article class="ls-card"><a href="#aulas/${c.id}"><div class="ls-photo"><img src="${escape(c.img)}" alt="" loading="lazy"><span>${future?lessonTime(c):t('Em breve','Coming soon','Próximamente')}</span><b>${icon('M7 4v16l13-8z')}</b></div><small>${escape(c.cat)} &nbsp; · &nbsp; ${date(c)}</small><h3>${escape(c.title)}</h3><div>${escape(c.name)}</div></a>${fav(c)}${future?rsvp(c):''}</article>`
 }
 function section(title,arr,rail=false,extra=''){
  if(!arr.length&&!extra)return ''
  const arrows=rail&&arr.length>1?`<div class="ls-arrows"><button data-step="-1" aria-label="${t('Anterior','Previous','Anterior')}">←</button><button data-step="1" aria-label="${t('Próxima','Next','Siguiente')}">→</button></div>`:''
  return `<section class="ls-section"><div class="ls-row"><h2>${title}</h2>${arrows}${extra}</div><div class="ls-grid ${rail?'ls-rail':''}">${arr.map(card).join('')}</div>${!arr.length?'<p>'+t('Nenhuma aula encontrada. Experimente outro filtro.','No classes found. Try another filter.','No se encontraron clases. Prueba otro filtro.')+'</p>':''}</section>`
 }
 function hero(c){
  const live=Date.now()>=c.date
  return `<div class="ls-hero"><img src="${escape(c.img)}" alt=""><div class="ls-copy"><div class="eyebrow"><i></i>${live?t('Ao vivo','Live','En vivo'):t('Próxima aula ao vivo','Next live class','Próxima clase en vivo')}</div><h2><a href="#aulas/${c.id}">${escape(c.title)}</a></h2><p>${t('Com','With','Con')} ${escape(c.name)}</p><p>${escape(c.desc)}</p><div class="ls-date">${icon('M3 5h18v16H3zM7 3v4m10-4v4M3 10h18')}${date(c)} &nbsp; · &nbsp; ${lessonTime(c)} (${t('Brasília','Brasília time','hora de Brasilia')})</div><div class="ls-actions">${live?safeUrl(c.url)?`<a target="_blank" rel="noopener noreferrer" href="${escape(safeUrl(c.url))}">${t('Entrar na aula','Join the class','Entrar a la clase')}</a>`:c.liberada?t('Link de transmissão indisponível','Stream link unavailable','Enlace de transmisión no disponible'):t('Aula exclusiva para associadas em dia','Class exclusive to members with up-to-date dues','Clase exclusiva para asociadas al día'):rsvp(c)}${active?'':`<a href="#aulas/${c.id}">${t('Ver aula','View class','Ver clase')} →</a>`}</div></div>${live?'':'<div class="ls-clock"></div>'}</div>`
 }
 function tick(){
  const c=active||next()[0],el=root.querySelector('.ls-clock')
  if(!active&&root.querySelector('.ls-hero')&&root.querySelector('.ls-hero h2 a').hash!=='#aulas/'+c?.id){route();return}
  if(active&&!active.recording&&lessonEnd(active)<=Date.now()&&q('#ls-watch .ls-hero')){route();return}
  if(!el||!c)return
  const m=Math.ceil((c.date-Date.now())/60000)
  if(m<=0){route();return}
  el.innerHTML=[Math.floor(m/1440),Math.floor(m/60)%24,m%60].map((v,i)=>`<span>${String(v).padStart(2,'0')}<small>${t(['dias','horas','min'],['days','hours','min'],['días','horas','min'])[i]}</small></span>`).join('')
 }
 const attachments=c=>c.files||[]
 const fileCount=c=>Number(!!c.material)+attachments(c).length
 const hasFile=c=>fileCount(c)>0
 function resources(c){
  if(!hasFile(c))return '<span class="ls-pending">'+t('Sem material publicado','No material published','Sin material publicado')+'</span>'
  if(!c.liberada)return '<span class="ls-pending">'+t('Materiais exclusivos para associadas em dia','Materials exclusive to members with up-to-date dues','Materiales exclusivos para asociadas al día')+'</span>'
  const pdf=attachments(c).map(file=>`<button class="ls-asset" data-lesson="${c.id}" data-file="${file.id}">↓ ${t('Baixar','Download','Descargar')} ${escape(file.name)}</button>`).join('')
  if(!c.material)return pdf
  const file=[c.title,c.desc,...c.steps.map((s,i)=>`${i+1}. ${s}`),t('Minhas anotações','My notes','Mis notas')].join('\n\n')
  return pdf+`<details class="ls-file"><summary>${icon('M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h5')}${t('Ver notas','View notes','Ver notas')} ${icon('M6 9l6 6 6-6')}</summary>
   <div><b>${t('Notas de apoio','Support notes','Notas de apoyo')} · TXT</b><ol>${c.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol></div></details>
   ${c.download===false?'':`<a class="ls-download"  download="ASPIE-${c.id}.txt" aria-label="${t('Baixar notas de','Download notes for','Descargar notas de')} ${escape(c.title)}" title="${t('Baixar notas (TXT)','Download notes (TXT)','Descargar notas (TXT)')}" href="data:text/plain;charset=utf-8,${encodeURIComponent(file)}">${icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5')}</a>`}`
 }
 function materials(arr,upcoming,controls){
  const period=c=>upcoming.includes(c)?'Próximas':'Realizadas'
  const available=c=>hasFile(c)?'Com material':'Sem material'
  const items=arr.filter(c=>(!criteria.period||criteria.period===period(c))&&(!criteria.files||criteria.files===available(c)))
  const rows=items.map(c=>`<article class="ls-material">
   <a class="ls-info${c.recording?' ls-brand':''}" href="#aulas/${c.id}"><img loading="lazy" alt="" src="${escape(c.img)}">
   <div><span class="ls-meta">${upcoming.includes(c)?t('Próxima aula','Upcoming class','Próxima clase'):t('Aula realizada','Past class','Clase realizada')} · ${date(c)}</span>
   <h3>${escape(c.title)}</h3><span>${escape(c.name)} · ${escape(c.cat)}</span></div></a>
   ${resources(c)}</article>`).join('')
  q('#ls-list').innerHTML=`<div class="ls-filters">${controls}</div><div class="ls-count"><h2>${t('Materiais das aulas','Class materials','Materiales de las clases')}</h2><span role="status">${items.length} ${items.length===1?t('aula','class','clase'):t('aulas','classes','clases')}</span></div>
   <div class="ls-materials">${rows||'<p>'+t('Nenhuma aula encontrada. Tente outro termo ou limpe os filtros.','No classes found. Try another term or clear the filters.','No se encontraron clases. Prueba otro término o limpia los filtros.')+'</p>'}</div>`
 }
 function list(){
  const upcoming=next(),past=courses.filter(c=>c.recording||lessonEnd(c)<=Date.now()).sort((a,b)=>b.date-a.date)
  const compact=filter||query.trim()
  let arr=compact?[courses,upcoming,past.filter(c=>c.recording),courses.filter(c=>state(c).love),courses][filter]:past
  // Opção: texto (valor e rótulo iguais) ou [valor, rótulo traduzido]; o filtro compara sempre o valor.
  const select=(k,name,values,rotulo=name)=>`<select aria-label="${rotulo}" data-filter="${k}"><option value="">${name}</option>${[...new Map(values.map(v=>Array.isArray(v)?v:[v,v]))].map(([v,rotulo])=>`<option value="${escape(v)}" ${criteria[k]===v?'selected':''}>${escape(rotulo)}</option>`).join('')}</select>`
  const extra=filter===4?select('period',t('Todas as datas','All dates','Todas las fechas'),[['Próximas',t('Próximas','Upcoming','Próximas')],['Realizadas',t('Realizadas','Past','Realizadas')]])+select('files',t('Disponibilidade','Availability','Disponibilidad'),[['Com material',t('Com material','With material','Con material')],['Sem material',t('Sem material','Without material','Sin material')]]):''
  const controls='<div class="ls-select">'+extra+select('cat',t('Categoria','Category','Categoría'),arr.map(c=>c.cat))+select('name',t('Palestrante','Speaker','Ponente'),arr.map(c=>c.name))+select('year',t('Ano','Year','Año'),arr.map(c=>String(c.date.getFullYear())))+(filter===1?'':select('order',t('Mais recentes','Newest first','Más recientes'),[['Mais antigas',t('Mais antigas','Oldest first','Más antiguas')]],t('Ordenar','Sort','Ordenar')))+(filter===4?'<button data-clear>'+t('Limpar filtros','Clear filters','Limpiar filtros')+'</button>':'')+'</div>'
  arr=arr.filter(c=>normalize(c.title+' '+c.name+' '+c.cat).includes(normalize(query.trim()))&&['cat','name','year'].every(k=>!criteria[k]||criteria[k]===(k==='year'?String(c.date.getFullYear()):c[k]))).sort((a,b)=>((criteria.order||filter===1)?1:-1)*(a.date-b.date))
  if(filter===4)return materials(arr,upcoming,controls)
  q('#ls-list').innerHTML=(compact?'':(upcoming.length?hero(upcoming[0]):'')+section(t('Continue assistindo','Continue watching','Sigue viendo'),past.filter(c=>state(c).pos&&!state(c).done),true)+section(t('Próximas aulas','Upcoming classes','Próximas clases'),upcoming,true))+section(compact?query?t('Resultados','Results','Resultados'):tabNames()[filter]:t('Biblioteca de aulas','Class library','Biblioteca de clases'),arr,false,controls)
  tick()
 }
 // O link do material vale 10 minutos: pede a aula de novo na hora de baixar.
 async function baixar(c,arquivo){
  try{
   const r=await aspieApi.get('/api/aulas/'+c.id)
   const f=atualizar(c,r.data).files.find(f=>String(f.id)===arquivo)
   if(!f?.url)throw new Error(t('Este material não está mais disponível.','This material is no longer available.','Este material ya no está disponible.'))
   const a=document.createElement('a');a.href=f.url;a.download=f.name;a.click()
  }catch(erro){avisar(erro.message)}
 }
 // Vídeo do Mux no <mux-player> (HLS nativo no Safari, hls.js nos outros), com o token assinado da API.
 // Grava o progresso e impede pular o que não foi assistido. Sem Mux Data (disable-tracking) e sem Chromecast.
 let sairDoPlayer=null,muxPlayer=null
 addEventListener('pagehide',()=>sairDoPlayer?.())
 // O player (1,1 MB, assets/vendor) só desce quando a associada abre uma aula com vídeo.
 function carregarMuxPlayer(){
  muxPlayer??=new Promise((ok,falha)=>{
   // Sem Chromecast: o player baixaria o SDK do Google (script de terceiro na área logada) se não achasse esta tag.
   // Com type text/plain o navegador não baixa nem executa. shortcut: depende do mux-player 3.14; ao atualizar, conferir que www.gstatic.com não aparece na rede.
   const cast='https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'
   if(!document.querySelector('script[src="'+cast+'"]'))document.head.append(Object.assign(document.createElement('script'),{type:'text/plain',src:cast}))
   const s=document.createElement('script')
   s.src='../assets/vendor/mux-player-3.14.1.js'
   const erro=()=>{muxPlayer=null;s.remove();falha(new Error(t('Não foi possível carregar o player de vídeo. Verifique a conexão e recarregue a página.','Could not load the video player. Check your connection and reload the page.','No fue posible cargar el reproductor. Revisa la conexión y recarga la página.')))}
   // Arquivo que carrega mas não define o player (erro dentro dele) não pode deixar a tela em "Carregando" para sempre.
   const espera=setTimeout(erro,20000)
   s.onload=()=>customElements.whenDefined('mux-player').then(()=>{clearTimeout(espera);ok()})
   s.onerror=()=>{clearTimeout(espera);erro()}
   document.head.append(s)
  })
  return muxPlayer
 }
 async function player(c){
  const box=q('#ls-watch .ls-player')
  if(!box)return
  const video=box.querySelector('mux-player'),status=box.querySelector('[role=status]')
  let dados
  try{[dados]=await Promise.all([aspieApi.get('/api/aulas/'+c.id+'/player').then(r=>r.data),carregarMuxPlayer()])}
  catch(erro){video.hidden=true;status.textContent=erro.message;return}
  if(!video.isConnected)return
  let estado={...dados},ultimo=Date.now(),enviando=false,pendente=false,tentativas=0,renovando=false,retomar=estado.pos||0
  // Tokens antes do playback-id; tirar o id antes força o player a carregar de novo com o token novo.
  function fonte(d){
   video.removeAttribute('playback-id')
   video.setAttribute('playback-token',d.tokens.video)
   video.setAttribute('thumbnail-token',d.tokens.thumbnail)
   video.setAttribute('storyboard-token',d.tokens.storyboard??'')
   video.setAttribute('playback-id',d.playbackId)
  }
  fonte(dados)
  status.textContent=''
  // Token vencido ou rede caída: pede um token novo e volta ao mesmo ponto (até 2 vezes seguidas; um pedido por vez).
  video.addEventListener('error',async()=>{
   if(renovando)return
   if(tentativas++>=2){status.textContent=t('Não foi possível reproduzir o vídeo. Recarregue a página para tentar de novo.','Could not play the video. Reload the page to try again.','No fue posible reproducir el video. Recarga la página para intentarlo de nuevo.');return}
   renovando=true
   status.textContent=t('O vídeo parou. Carregando de novo…','The video stopped. Loading it again…','El video se detuvo. Cargando de nuevo…')
   retomar=video.currentTime||estado.pos||0
   try{
    const d=(await aspieApi.get('/api/aulas/'+c.id+'/player')).data
    if(video.isConnected)fonte(d)
   }catch(erro){status.textContent=erro.message}
   finally{renovando=false}
  })
  video.addEventListener('playing',()=>{tentativas=0})
  // Ao abrir, volta à posição salva; depois de um erro, ao ponto onde parou.
  video.addEventListener('loadedmetadata',()=>{
   if(retomar&&retomar<video.duration-5)video.currentTime=retomar
   status.textContent=''
   retomar=0
  })
  // No fim o pause e o ended chegam juntos: o segundo espera o primeiro, em vez de se perder.
  async function enviar(){
   if(!video.currentTime)return
   if(enviando){pendente=true;return}
   enviando=true;ultimo=Date.now()
   try{
    const r=await aspieApi.post('/api/aulas/'+c.id+'/progresso',{posicao:aspieConteudo.posicaoParaGravar(video.currentTime,video.duration,video.ended)})
    estado={...estado,...r.data};c.meuEstado={...c.meuEstado,...r.data}
   }catch(erro){
    if(erro.status===422&&Number.isFinite(erro.corpo?.maiorPos)){
     estado.maiorPos=erro.corpo.maiorPos;video.currentTime=erro.corpo.maiorPos
    }
    status.textContent=erro.message
   }finally{
    enviando=false
    // Player trocado durante o envio (outra aula, outra tela): não grava posição dele.
    if(pendente&&video.isConnected)enviar()
    pendente=false
   }
  }
  // Ao fechar ou trocar de aba no meio da aula, o pause não chega a rodar: manda a posição com keepalive.
  sairDoPlayer=()=>{
   if(!video.currentTime||video.paused)return
   const posicao=aspieConteudo.posicaoParaGravar(video.currentTime,video.duration,video.ended)
   c.meuEstado={...c.meuEstado,pos:posicao}
   fetch('/api/aulas/'+c.id+'/progresso',{method:'POST',keepalive:true,credentials:'same-origin',
    headers:{Accept:'application/json','Content-Type':'application/json','X-Requested-With':'XMLHttpRequest','X-XSRF-TOKEN':aspieApi.lerCookie(document.cookie,'XSRF-TOKEN')||''},
    body:JSON.stringify({posicao})}).catch(()=>{}) // a página está saindo: não há onde mostrar o erro
  }
  video.addEventListener('timeupdate',()=>{if(!video.paused&&Date.now()-ultimo>=10000)enviar()})
  video.addEventListener('pause',enviar)
  video.addEventListener('ended',enviar)
  video.addEventListener('seeking',()=>{
   const ok=aspieConteudo.posicaoPermitida(video.currentTime,estado)
   if(ok===video.currentTime)return
   video.currentTime=ok
   status.textContent=t('Você pode avançar só até o trecho já assistido.','You can only skip ahead to the part you have already watched.','Solo puedes avanzar hasta la parte que ya viste.')
  })
 }
 function overview(){
  root.innerHTML=`<div class="ls-row"><div><span class="eyebrow">${t('Área do associado','Member area','Área de la asociada')}</span><h1>${t('Aulas','Classes','Clases')}</h1></div><label class="ls-search">${icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6')}<input type="search" aria-label="${t('Pesquisar aulas ou palestrantes','Search classes or speakers','Buscar clases o ponentes')}" placeholder="${t('Pesquisar aulas ou palestrantes','Search classes or speakers','Buscar clases o ponentes')}"></label></div>${pills(tabNames(),filter)}<div id="ls-list"></div>`
  const input=root.querySelector('input')
  input.value=query;input.oninput=()=>{query=input.value;list()}
  list()
 }
 function details(c){
  root.querySelector('mux-player')?.pause?.()
  root.innerHTML=`<a class="ls-back" href="${paths[filter]}">← ${t('Voltar para aulas','Back to classes','Volver a las clases')}</a><div class="ls-row"><h1>${escape(c.title)}</h1>${fav(c)}</div><p>${escape(c.name)} &nbsp; · &nbsp; ${date(c)} &nbsp; · &nbsp; ${c.recording?escape(c.duration)+(c.video?'':' · Zoom'):lessonTime(c)+' · '+t('Brasília','Brasília time','hora de Brasilia')}</p>${pills([t('Aula','Class','Clase'),t('Sobre a aula','About the class','Sobre la clase'),t('Materiais','Materials','Materiales')+(hasFile(c)?' ('+fileCount(c)+')':''),t('Minhas dúvidas','My questions','Mis dudas')],tab)}
  <div id="ls-watch">${c.recording?recording(c):next().includes(c)?hero(c):'<p>'+t('A gravação estará disponível em breve.','The recording will be available soon.','La grabación estará disponible pronto.')+'</p>'}</div>
  <div id="ls-panel"></div>${section(t('Você também pode gostar','You may also like','También te puede gustar'),courses.filter(x=>x.cat===c.cat&&x!==c).slice(0,4))}`
  if(c.video&&c.liberada)player(c)
  panel(c);tick()
 }
 function panel(c){
  const box=q('#ls-panel')
  q('#ls-watch').hidden=tab!==0
  box.hidden=!tab
  if(!tab)return
  const steps=`<ol>${c.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>`
  if(tab!==0)q('#ls-watch mux-player')?.pause?.()
  if(tab===1)box.innerHTML=`<span class="eyebrow">${escape(c.cat)}</span><h2>${escape(c.name)}</h2><p>${escape(c.desc)}</p>${c.material?steps:""}<p>${escape(c.bio)}</p>`
  if(tab===2)box.innerHTML='<h2>'+t('Materiais da aula','Class materials','Materiales de la clase')+'</h2><div class="ls-material ls-single">'+resources(c)+'</div>'
  if(tab===3){
   box.innerHTML=`<h2>${t('Minhas dúvidas','My questions','Mis dudas')}</h2><p>${t('Envie sua dúvida sobre esta aula. A resposta da diretoria aparece aqui.','Send your question about this class. The board reply shows up here.','Envía tu duda sobre esta clase. La respuesta de la dirección aparece aquí.')}</p><div id="ls-history" aria-live="polite"><p>${t('Carregando suas dúvidas…','Loading your questions…','Cargando tus dudas…')}</p></div><form><textarea maxlength="2000" required placeholder="${t('Escreva sua dúvida sobre esta aula…','Write your question about this class…','Escribe tu duda sobre esta clase…')}" aria-label="${t('Sua dúvida','Your question','Tu duda')}"></textarea><div class="ls-actions"><button class="ls-rsvp">${t('Enviar dúvida','Send question','Enviar duda')}</button></div><p role="status"></p></form>`
   const field=box.querySelector('textarea'),status=box.querySelector('[role=status]'),history=q('#ls-history')
   const quando=d=>new Date(d).toLocaleString(idioma(),{dateStyle:'short',timeStyle:'short'})
   function mostrar(lista){
    history.replaceChildren()
    if(!lista.length){history.innerHTML='<p>'+t('Você ainda não enviou dúvidas sobre esta aula.','You have not sent any questions about this class yet.','Aún no enviaste dudas sobre esta clase.')+'</p>';return}
    for(const d of lista){
     const pergunta=document.createElement('p'),resposta=document.createElement('p')
     pergunta.className='ls-bubble';pergunta.textContent=d.texto
     const data=document.createElement('small');data.textContent=' · '+quando(d.criadaEm);pergunta.append(data)
     resposta.textContent=d.resposta?t('Diretoria: ','Board: ','Dirección: ')+d.resposta:t('Aguardando resposta da diretoria.','Waiting for the board reply.','Esperando la respuesta de la dirección.')
     history.append(pergunta,resposta)
    }
   }
   aspieApi.get('/api/aulas/'+c.id+'/duvidas').then(r=>{if(box.contains(history))mostrar(r.data||[])},erro=>{history.textContent=erro.message})
   box.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    if(!field.value.trim())return
    const botao=box.querySelector('form button');botao.disabled=true
    try{
     await aspieApi.post('/api/aulas/'+c.id+'/duvidas',{texto:field.value.trim()})
     field.value='';status.textContent=t('Dúvida enviada.','Question sent.','Duda enviada.')
     mostrar((await aspieApi.get('/api/aulas/'+c.id+'/duvidas')).data||[])
    }catch(erro){status.textContent=erro.message;if(erro.errors?.texto)field.setAttribute('aria-invalid','true');field.focus()}
    finally{botao.disabled=false}
   }
  }
 }
 // A lista é redesenhada com os filtros: o foco volta ao mesmo filtro.
 root.onchange=e=>{const k=e.target.dataset.filter;if(k){criteria[k]=e.target.value;list();root.querySelector(`[data-filter="${k}"]`)?.focus()}}
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.file){baixar(byId(b.dataset.lesson),b.dataset.file);return}
  if(b.hasAttribute('data-recarregar')){carregar();route();return}
  if(b.hasAttribute('data-clear')){criteria={};query='';root.querySelector('input').value='';list();root.querySelector('input').focus();return}
  const {love,presence,step,tab:n}=b.dataset
  if(love)favoritar(byId(love))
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
  sairDoPlayer=null
  const show=/^#aulas(\/|$)/.test(location.hash)
  link.querySelector('span').textContent=t('Aulas','Classes','Clases')
  syncMenu()
  root.hidden=!show
  root.querySelector('mux-player')?.pause?.()
  root.replaceChildren()
  if(!show)return false
  if(carregando||falha){
   root.innerHTML=carregando?'<p role="status">'+t('Carregando aulas…','Loading classes…','Cargando clases…')+'</p>':'<div role="alert"><p>'+escape(falha)+'</p><button type="button" data-recarregar>'+t('Tentar de novo','Try again','Intentar de nuevo')+'</button></div>'
   return true
  }
  const rota=aspieConteudo.rotaAula(location.hash)
  active=courses.find(c=>String(c.id)===rota.id);tab=rota.aba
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
 carregar()
 return {route,next,day,days,label,calendarRow}
}
