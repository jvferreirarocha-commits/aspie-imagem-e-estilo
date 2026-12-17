function setupGallery({q,t,events,title,fmt,fromRecord}){
 const root=q('#gallery'),box=q('#lightbox'),link=q('#galleryLink')
 link.onclick=()=>{if(mobile.matches)sidebar(false)}
 const sources={
  sephora:['jMCRF1mF4TZkfSAU8'],congresso:['hJJ99PddcFLC7VPX8'],aluf:['9bwbeuGkN8LEjiQf9'],
  cinema:['rKP92X3V17Zn24s98'],online:['qDNv1dzaPUng6i28A'],recife:['Q6i5FnrxKFtQRX3t9'],
  sp:['P6w3VKzrqPpbsc1o8'],curitiba:['2Xreq6n4BB4eDTuU9'],inaugural:['eoCj5Ra1vonwV6XK8']
 }
 // Match the red studio and parquet backdrop to the supplied Congress group shot.
 // Keep photos without a reliable date in a separate collection.
 const extra={
  portugal:[11,'galeria/portugal/mesa'],sephora:[
   'galeria/sephora/palestra',4,'benefit5','galeria/sephora/demonstracao',
   'galeria/sephora/grupo','galeria/sephora/macarons','galeria/sephora/sacolas',
   'galeria/sephora/participantes'
  ],
  congresso:[
   1,2,'benefit2','pequena3','benefit3','pequena4',8,
   'galeria/congresso/185631','galeria/congresso/185649','galeria/congresso/185638',9,
   'grande2','grande3','grande4','faq','pequena1','pequena2',
   ...['184852','184910','184921','185028','185041','185055','185108','185117','185126',
       '185147','185259','185311','185338','185441','185458','185513','185704']
     .map(id=>'galeria/congresso/'+id)
  ],
  aluf:['galeria/aluf/grupo'],inaugural:['planos'],
  momentos:['grande1',3,6,'capa']
 }
 const moments=['momentos','','ASPIE','Palestras e bastidores','Charlas y encuentros','Talks and behind the scenes']
 const credit={recife:'Samara Cristine',sp:'Michel Santana',congresso:'Michel Santana'}
 const albums=events.slice().reverse().concat([moments]).map(ev=>{
  const id=ev[0]
  const list=(ev===moments?[]:['trajetoria/'+id]).concat((extra[id]||[]).map(x=>typeof x==='number'?'eventos/'+x:x))
  return {id,ev,photos:list.map(path=>({ev,path,src:'../assets/'+path+'.webp'}))}
 })
 const heart='<svg viewBox="0 0 24 24"><path d="M12 21 3.6 12.4C-2 6 6 0 12 6.5 18 0 26 6 20.4 12.4Z"/></svg>'
 const saved=p=>localStorage.getItem('aspie-fav:'+p.path)==='1'
 const favorites=()=>t('Favoritas','Favorites','Favoritas')
 const date=ev=>fmt(fromRecord(ev),{day:'2-digit',month:'short',year:'numeric'})
 const meta=ev=>ev===moments?t('Vários eventos','Various events','Varios eventos'):ev[2]+' · '+date(ev)
 let filter='',term='',collection=[],index=0
 function view(i){
  index=(i+collection.length)%collection.length
  const p=collection[index],many=collection.length>1
  box.innerHTML=`<div class="light-tools"><span aria-live="polite">${index+1} / ${collection.length}</span>
  <button data-like aria-label="${favorites()}" aria-pressed="${saved(p)}">${heart}</button>
  <a download="ASPIE-${p.ev[0]}-${p.path.split('/').pop()}.webp" aria-label="${t('Baixar foto','Download photo','Descargar foto')}" href="${p.src}"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg></a>
  <button data-x aria-label="${t('Fechar','Close','Cerrar')}">×</button></div>
  <div class="light-stage"><img src="${p.src}" alt="${title(p.ev)}">
  ${many?`<button data-prev aria-label="${t('Anterior','Previous','Anterior')}">‹</button><button data-next aria-label="${t('Próxima','Next','Siguiente')}">›</button>`:''}</div>
  <div class="light-caption">${title(p.ev)}<small>${meta(p.ev)}</small></div>`
  box.setAttribute('aria-label',title(p.ev))
  q('[data-x]').onclick=()=>box.close()
  q('[data-like]').onclick=e=>{
   const k='aspie-fav:'+p.path
   if(saved(p))localStorage.removeItem(k);else localStorage.setItem(k,'1')
   e.currentTarget.setAttribute('aria-pressed',saved(p))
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
 box.onclose=()=>{if(location.hash==='#galeria/favoritas')route();else root.querySelectorAll('[data-photo]').forEach(b=>b.classList.toggle('liked',collection[+b.dataset.photo]&&saved(collection[+b.dataset.photo])))}
 function albumPage(a){
  collection=a?a.photos:albums.flatMap(a=>a.photos).filter(saved)
  const urls=a&&sources[a.id]
  root.innerHTML=`<a class="g-back" href="#galeria">← &nbsp; ${t('Todos os álbuns','All albums','Todos los álbumes')}</a>
  <div class="g-head"><div><span class="eyebrow">${a?meta(a.ev):'ASPIE'}</span>
  <h1>${a?title(a.ev):favorites()}</h1></div>
  ${urls?`<div class="g-links"><a href="https://photos.app.goo.gl/${urls[0]}" target="_blank" rel="noopener noreferrer">Google Fotos ↗</a></div>`:''}</div>
  ${urls&&credit[a.id]?'<p class="g-credit">'+t('Fotos do álbum externo','External album photos','Fotos del álbum externo')+' · '+credit[a.id]+'</p>':''}
  <div class="g-grid">${collection.map((p,i)=>`<button ${p.path.startsWith('galeria/congresso/') && !['185631','185638','185649'].includes(p.path.split('/').pop()) ? 'style="aspect-ratio:2/3;align-self:start"' : ''} data-photo="${i}" class="g-tile ${saved(p)?'liked':''}" aria-label="${title(p.ev)} · ${i+1}"><img loading="lazy" alt="" src="${p.src}">${heart}</button>`).join('')}</div>
  ${collection.length?'':'<p>'+t('Abra uma foto e toque no coração para salvá-la neste navegador.','Open a photo and tap the heart to save it in this browser.','Abre una foto y toca el corazón para guardarla en este navegador.')+'</p>'}`
  root.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>view(+b.dataset.photo))
 }
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 function list(){
  const items=albums.filter(({ev})=>ev[1].endsWith(filter)&&norm([title(ev),ev[2],ev[1],meta(ev)].join(' ')).includes(norm(term.trim())))
  const featured=!filter&&!term
  if(featured)items.unshift(items.splice(items.findIndex(a=>a.id==='congresso'),1)[0])
  q('#g-list').innerHTML=items.map(({id,ev,photos},i)=>{
   const big=featured&&!i
   return `<a class="g-tile ${big?'g-feature':''}" href="#galeria/${id}">
    <img src="${photos[0].src}" alt="" loading="${i<4?'eager':'lazy'}">
    ${big?'<span class="eyebrow">'+t('Em destaque','Featured','Destacado')+'</span>':''}
    <div><small>${meta(ev)}</small><strong>${title(ev)}</strong></div>
    <span class="g-open" aria-hidden="true">↗</span></a>`
  }).join('')||'<p>'+t('Nenhum álbum encontrado.','No albums found.','No se encontraron álbumes.')+'</p>'
 }
 function route(){
  const active=/^#galeria(\/|$)/.test(location.hash)
  const name=t('Galeria','Gallery','Galería')
  link.querySelector('span').textContent=name
  link.setAttribute('aria-current',active?'page':'false')
  root.hidden=!active
  if(box.open)box.close()
  if(!active)return false
  const slug=location.hash.split('/')[1],album=albums.find(a=>a.id===slug)
  if(album||slug==='favoritas'){albumPage(album);return true}
  const hint=t('Buscar evento ou cidade','Search event or city','Buscar evento o ciudad')
  root.innerHTML=`<div class="g-head"><div><span class="eyebrow">${t('Eventos e experiências','Events and experiences','Eventos y experiencias')}</span>
  <h1>${name} ASPIE</h1></div><a href="#galeria/favoritas">${heart}${favorites()}</a></div>
  <div class="g-controls">${['',...new Set(events.slice().reverse().map(a=>a[1].slice(-4)))].map(y=>`<button data-year="${y}" aria-pressed="${filter===y}">${y||t('Todos','All','Todos')}</button>`).join('')}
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
 return {route}
}
