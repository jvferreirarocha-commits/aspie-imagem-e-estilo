// Álbuns (/api/galeria/albuns, carregados em home.js) e fotos favoritas (/api/galeria/favoritas) da associada.
function setupGallery({q,t,title:getTitle,fmt,fromRecord}){
 const root=q('#gallery'),box=q('#lightbox'),link=q('#galleryLink')
 link.onclick=()=>{if(mobile.matches)sidebar(false)}
 const esc=aspieAlbums.escape
 const title=ev=>esc(getTitle(ev))
 let albums=[],carregando=true,falha='',favoritas=new Set()
 function update(rows,erro=''){
  carregando=false;falha=erro
  albums=rows.map(a=>({...a,photos:a.photos.map(p=>({...p,ev:a.ev}))}))
  if(!albums.some(a=>a.ev[1].endsWith(filter)))filter=''
  route()
 }
 // Até a lista chegar, o coração fica desabilitado: um PUT sobre estado desconhecido enganaria a associada.
 let favoritasOk=false,favoritasErro='',tentou=false
 function carregarFavoritas(){
  favoritasErro=''
  aspieApi.get('/api/galeria/favoritas').then(r=>{favoritas=new Set(r.data||[]);favoritasOk=true},erro=>{
   favoritasErro=t('Não foi possível carregar suas favoritas. ','Could not load your favorites. ','No se pudieron cargar tus favoritas. ')+erro.message
  }).then(()=>{
   const like=box.open&&box.querySelector('[data-like]')
   if(like){like.disabled=!favoritasOk;like.setAttribute('aria-pressed',saved(collection[index]))}
   else if(location.hash==='#galeria/favoritas'||root.querySelector('[data-refav]')){
    route()
    if(tentou)(root.querySelector('[data-refav]')||root.querySelector('.g-back'))?.focus()
    tentou=false
   }else marcarCurtidas()
  })
 }
 carregarFavoritas()
 const marcarCurtidas=()=>root.querySelectorAll('[data-photo]').forEach(b=>b.classList.toggle('liked',!!collection[+b.dataset.photo]&&saved(collection[+b.dataset.photo])))
 const heart='<svg viewBox="0 0 24 24"><path d="M12 21 3.6 12.4C-2 6 6 0 12 6.5 18 0 26 6 20.4 12.4Z"/></svg>'
 const saved=p=>favoritas.has(p.id)
 const favorites=()=>t('Favoritas','Favorites','Favoritas')
 const date=ev=>fmt(fromRecord(ev),{day:'2-digit',month:'short',year:'numeric'})
 const meta=ev=>!ev[1]?t('Vários eventos','Various events','Varios eventos'):esc(ev[2])+' · '+date(ev)
 let filter='',term='',collection=[],index=0
 function view(i){
  index=(i+collection.length)%collection.length
  const p=collection[index],many=collection.length>1
  box.innerHTML=`<div class="light-tools"><span aria-live="polite">${index+1} / ${collection.length}</span>
  <button data-like aria-label="${favorites()}" aria-pressed="${saved(p)}" ${favoritasOk?'':'disabled'}>${heart}</button>
  <a download="ASPIE-${esc(p.ev[0])}-${p.id}" aria-label="${t('Baixar foto','Download photo','Descargar foto')}" href="${p.src}"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg></a>
  <button data-x aria-label="${t('Fechar','Close','Cerrar')}">×</button></div>
  <div class="light-stage"><img src="${p.src}" alt="${title(p.ev)}">
  ${many?`<button data-prev aria-label="${t('Anterior','Previous','Anterior')}">‹</button><button data-next aria-label="${t('Próxima','Next','Siguiente')}">›</button>`:''}</div>
  <div class="light-caption">${title(p.ev)}<small>${meta(p.ev)}</small></div>`
  box.setAttribute('aria-label',getTitle(p.ev))
  q('[data-x]').onclick=()=>box.close()
  q('[data-like]').onclick=async e=>{
   const botao=e.currentTarget,marcar=!saved(p)
   botao.disabled=true
   try{
    await (marcar?aspieApi.put:aspieApi.delete)('/api/galeria/fotos/'+p.id+'/favorita')
    if(marcar)favoritas.add(p.id);else favoritas.delete(p.id)
    botao.setAttribute('aria-pressed',saved(p))
   }catch(erro){box.querySelector('.light-tools span').textContent=erro.message}
   finally{botao.disabled=false}
  }
  if(many){
   q('[data-prev]').onclick=()=>view(index-1)
   q('[data-next]').onclick=()=>view(index+1)
  }
  if(!box.open)box.showModal()
  q('[data-x]').focus({preventScroll:true})
 }
 box.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();view(index+(e.key==='ArrowRight'?1:-1))}
 }
 let touch
 box.ontouchstart=e=>touch=e.touches[0].clientX
 box.ontouchend=e=>{const dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>60)view(index+(dx<0?1:-1))}
 box.onclick=e=>{if(e.target===box)box.close()}
 box.onclose=()=>{if(location.hash==='#galeria/favoritas')route();else marcarCurtidas()}
 function albumPage(a){
  collection=a?a.photos:albums.flatMap(a=>a.photos).filter(saved)
  const urls=a?.url
  root.innerHTML=`<a class="g-back" href="#galeria">← &nbsp; ${t('Todos os álbuns','All albums','Todos los álbumes')}</a>
  <div class="g-head"><div><span class="eyebrow">${a?meta(a.ev):'ASPIE'}</span>
  <h1>${a?title(a.ev):favorites()}</h1></div>
  ${urls?`<div class="g-links"><a href="${esc(urls)}" target="_blank" rel="noopener noreferrer">Google Fotos ↗</a></div>`:''}</div>
  ${favoritasErro?'<p role="alert">'+esc(favoritasErro)+' <button type="button" data-refav>'+t('Tentar de novo','Try again','Intentar de nuevo')+'</button></p>':''}
  ${a?.credit?'<p class="g-credit">'+t('Fotografia','Photography','Fotografía')+' · '+esc(a.credit)+'</p>':''}
  <div class="g-grid">${collection.map((p,i)=>`<button data-photo="${i}" class="g-tile ${saved(p)?'liked':''}" aria-label="${title(p.ev)} · ${i+1}"><img loading="lazy" alt="" src="${p.src}">${heart}</button>`).join('')}</div>
  ${collection.length?'':'<p>'+t('Abra uma foto e toque no coração para salvá-la nas favoritas.','Open a photo and tap the heart to save it to your favorites.','Abre una foto y toca el corazón para guardarla en favoritas.')+'</p>'}`
  root.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>view(+b.dataset.photo))
  const refav=root.querySelector('[data-refav]')
  if(refav)refav.onclick=()=>{tentou=true;carregarFavoritas()}
 }
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 function list(){
  const items=albums.filter(({ev})=>ev[1].endsWith(filter)&&norm([getTitle(ev),ev[2],ev[1],meta(ev)].join(' ')).includes(norm(term.trim())))
  const featured=!filter&&!term&&items.some(a=>a.featured)
  if(featured)items.unshift(items.splice(items.findIndex(a=>a.featured),1)[0])
  q('#g-list').innerHTML=items.map(({id,ev,photos},i)=>{
   const big=featured&&!i
   return `<a class="g-tile ${big?'g-feature':''}" href="#galeria/${id}">
    <img src="${photos[0].src}" alt="" loading="${i<4?'eager':'lazy'}">
    ${big?'<span class="eyebrow">'+t('Em destaque','Featured','Destacado')+'</span>':''}
    <div><small>${meta(ev)}</small><strong>${title(ev)}</strong></div>
    <span class="g-open" aria-hidden="true">↗</span></a>`
  }).join('')||'<p>'+(albums.length?t('Nenhum álbum encontrado.','No albums found.','No se encontraron álbumes.'):t('Nenhum álbum publicado ainda.','No albums published yet.','Aún no hay álbumes publicados.'))+'</p>'
 }
 function route(){
  const active=/^#galeria(\/|$)/.test(location.hash)
  const name=t('Galeria','Gallery','Galería')
  link.querySelector('span').textContent=name
  link.setAttribute('aria-current',active?'page':'false')
  root.hidden=!active
  if(box.open)box.close()
  if(!active)return false
  if(carregando||falha){
   root.innerHTML='<p '+(falha?'role="alert">'+esc(falha):'role="status">'+t('Carregando a galeria…','Loading gallery…','Cargando la galería…'))+'</p>'
   return true
  }
  const slug=location.hash.split('/')[1],album=albums.find(a=>a.id===slug)
  if(album||slug==='favoritas'){albumPage(album);return true}
  const hint=t('Buscar evento ou cidade','Search event or city','Buscar evento o ciudad')
  root.innerHTML=`<div class="g-head"><div><span class="eyebrow">${t('Eventos e experiências','Events and experiences','Eventos y experiencias')}</span>
  <h1>${name} ASPIE</h1></div><a href="#galeria/favoritas">${heart}${favorites()}</a></div>
  <div class="g-controls">${['',...new Set(albums.map(a=>a.ev[1].slice(-4)).filter(Boolean).sort().reverse())].map(y=>`<button data-year="${y}" aria-pressed="${filter===y}">${y||t('Todos','All','Todos')}</button>`).join('')}
  <label><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" placeholder="${hint}" aria-label="${hint}"></label></div>
  <div class="g-grid" id="g-list"></div>`
  const input=root.querySelector('input')
  input.value=term
  input.oninput=()=>{term=input.value;list()}
  const buttons=root.querySelectorAll('[data-year]')
  buttons.forEach(b=>b.onclick=()=>{filter=b.dataset.year;buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));list()})
  list()
  return true
 }
 return {route,update}
}
