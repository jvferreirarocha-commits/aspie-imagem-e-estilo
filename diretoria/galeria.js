function setupPhotos({$}){
 const root=$('#photosBoard'),nav=$('#photosLink'),E=aspieAlbums.escape,A=aspieApi,K=aspieConteudoPainel,base='/api/diretoria/galeria/albuns'
 const LOTE=30 // fotos por envio (limite da API)
 const q=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const count=n=>n+' foto'+(n===1?'':'s')
 const date=s=>s.split('.').join('/')
 const btn=(id,text,css='')=>`<button type="button" class="phBtn ${css}" id="ph${id}">${text}</button>`
 const on=(id,fn)=>q('#ph'+id).onclick=fn
 let rows,year='',term='',current,dirty=false,busy=false,added=[],undo=[],selected=new Set(),drag
 function library(message=''){
  const years=[...new Set(rows.map(a=>a.ev[1].slice(-4)).filter(Boolean))].sort().reverse()
  if(!years.includes(year))year=''
  root.innerHTML=`<div class="phBar"><div><span class="label">Eventos e experiências</span><h2>Galeria</h2></div>
   <div class="phFlex"><input type="search" aria-label="Buscar evento ou cidade" placeholder="Buscar evento ou cidade" value="${E(term)}">${btn('New','＋ Novo álbum','dark')}</div></div>
   <div class="phBar phFilters"><div class="phFlex">${['',...years].map(y=>`<button class="phBtn" data-year="${y}" aria-pressed="${year===y}">${y||'Todos'}</button>`).join('')}</div><small id="phCount"></small></div>
   <div role="status">${E(message)}</div><div class="phShelf"></div>`
  function list(){
   const hits=rows.filter(a=>a.ev[1].endsWith(year)&&norm(a.ev.slice(1,4).join(' ')).includes(norm(term.trim()))).sort((a,b)=>Number(b.featured)-Number(a.featured))
   q('#phCount').textContent=hits.length+(hits.length===1?' álbum':' álbuns')+'  ·  '+count(hits.reduce((n,a)=>n+a.photos.length,0))
   q('.phShelf').innerHTML=hits.map(a=>`<button class="phAlbum ${a.featured?'wide':''}" data-id="${a.id}">${a.photos[0]?`<img src="${E(a.photos[0].src)}" alt="" loading="lazy">`:''}
    <span class="phBar"><small>${count(a.photos.length)}</small>${a.featured?'<small>Em destaque</small>':''}</span>
    <span class="phCaption"><small>${E(a.ev[2])}${a.ev[1]?' · '+date(a.ev[1]):''}</small><strong>${E(a.ev[3])}</strong></span><span class="phArrow">↗</span></button>`).join('')||'<p>Nenhum álbum encontrado.</p>'
   all('[data-id]').forEach(b=>b.onclick=()=>edit(rows.find(a=>String(a.id)===b.dataset.id)))
  }
  q('input').oninput=e=>{term=e.target.value;list()}
  all('[data-year]').forEach(b=>b.onclick=()=>{year=b.dataset.year;library()})
  on('New',()=>edit())
  list()
  if(message)K.focar(q('[role=status]'))
 }
 function back(message=''){
  if(busy||dirty&&!confirm('Descartar as alterações deste álbum?'))return
  for(const p of added)if(!rows.some(a=>a.photos.includes(p)))URL.revokeObjectURL(p.src)
  added=[];current=null;dirty=false;undo=[];selected.clear();library(message);$('main').scrollTop=0
  if(!message)K.focar(q('h2'))
 }
 // Recarrega os álbuns da API.
 async function load(){rows=(await A.get(base)).data}
 // Salvar álbum: dados (POST ou PATCH), fotos novas em lotes e, por fim, a ordem e as fotos excluídas.
 // Cada passo que deu certo fica marcado no álbum em edição: tentar de novo não reenvia nada.
 async function commit(a,fields,say){
  if(busy)return
  busy=true;root.inert=true
  try{
   say('Salvando os dados do álbum…')
   let album=(a.id?await A.patch(base+'/'+a.id,fields):await A.post(base,fields)).data
   a.id=album.id
   const fresh=a.photos.filter(p=>p.blob)
   for(let i=0;i<fresh.length;i+=LOTE){
    const lote=fresh.slice(i,i+LOTE),form=new FormData()
    say('Enviando fotos '+(i+1)+' a '+(i+lote.length)+' de '+fresh.length+'…')
    lote.forEach((p,k)=>form.append('fotos[]',p.blob,'foto-'+(i+k+1)+'.webp'))
    const before=album.photos.map(p=>p.id)
    album=(await A.upload(base+'/'+a.id+'/fotos',form)).data
    K.fotosNovas(before,album.photos).forEach((id,k)=>{lote[k].id=id;delete lote[k].blob})
   }
   const order=K.ordemDasFotos(a.photos,album.photos.map(p=>p.id))
   if(order.removidas.length||order.ids.join()!==album.photos.map(p=>p.id).join()){say('Salvando a ordem das fotos…');await A.put(base+'/'+a.id+'/fotos',order)}
   await load()
  }catch(err){say(err.message);root.inert=false;K.focar(q('#phState'));return}
  finally{busy=false;root.inert=false}
  dirty=false;year='';term=''
  back('Álbum salvo na galeria.')
 }
 function edit(original,meeting){
  current=original?{...original,photos:original.photos.map(p=>({...p}))}:{ev:['','','','','',''],photos:[],rotate:true}
  const a=current,e=a.ev
  if(meeting){
   e.splice(0,e.length,'',meeting.date.split('-').reverse().join('.'),meeting.city||meeting.format,meeting.names[0],meeting.names[1]||meeting.names[0],meeting.names[2]||meeting.names[0])
  }
  $('main').scrollTop=0
  const field=(key,label,value='',type='text',extra='')=>`<label>${label}<input name="${key}" type="${type}" value="${E(value||'')}" maxlength="${type==="url"?1000:100}" ${extra}></label>`
  const toggle=(key,label)=>`<label class="phToggle">${label}<input name="${key}" type="checkbox" ${a[key]?'checked':''}></label>`
  root.innerHTML=`<div class="phBar">${btn('Back','← Todos os álbuns')}<div class="phFlex"><small id="phState" role="status"></small>${btn('Save','Salvar álbum','dark')}</div></div>
  <h2 id="phTitle">${E(e[3]||'Novo álbum')}</h2>
  <div class="phLayout"><section><div class="phBar"><h2>Fotos do álbum</h2><small id="phTotal"></small></div>
  <label class="phDrop"><input type="file" multiple accept="image/jpeg,image/png,image/webp"><svg viewBox="0 0 24 24"><path d="M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5"/></svg><b>Adicionar fotos</b><small>Selecione ou arraste várias imagens · JPG, PNG e WebP</small></label>
  <div id="phProgress" role="status"></div>
  <div class="phFlex phTools">${btn('All','Selecionar todas')}${btn('Remove','Excluir','red')}${btn('Undo','Desfazer')}</div>
  <div class="phGrid"></div><small>Abra uma foto para ampliar, mudar a ordem ou escolher a capa. Também é possível arrastar as miniaturas.</small></section>
  <section><h2>Dados do álbum</h2><form>
  ${field('title','Nome do álbum',e[3],'text','required')}${field('place','Cidade ou local',e[2],'text','required')}
  ${field('date','Data do evento',e[1].split('.').reverse().join('-'),'date',original&&!e[1]?'':'required')}
  ${field('credit','Crédito da fotografia',a.credit)}
  ${field('url','Álbum completo no Google Fotos',a.url,'url','placeholder="https://photos.app.goo.gl/…"')}
  ${toggle('featured','Destacar na galeria')}${toggle('rotate','Exibir em Momentos ASPIE')}
  <small>Apenas um álbum fica em destaque. A primeira foto é a capa.</small>
  ${original?btn('Delete','Excluir álbum','red'):''}</form></section></div>
  <dialog aria-label="Visualizar foto"><div class="phBar"><span role="status"></span>${btn('Close','Fechar ×')}</div><img alt="Foto ampliada"><div class="phFlex">${btn('Prev','← Anterior')}${btn('Next','Próxima →')}${btn('Earlier','Mover para antes')}${btn('Later','Mover para depois')}${btn('Cover','Usar como capa','dark')}${btn('Trash','Excluir foto','red')}</div></dialog>`
  const form=q('form'),f=form.elements,box=q('dialog')
  const change=()=>{dirty=true;q('#phState').textContent='Alterações não salvas'}
  form.oninput=()=>{change();q('#phTitle').textContent=f.title.value.trim()||'Novo álbum';f.url.setCustomValidity('')}
  form.onsubmit=ev=>{
   ev.preventDefault()
   if(busy)return
   const name=f.title.value.trim(),place=f.place.value.trim(),url=f.url.value.trim()
   if(!name||!place)return alert('Informe o nome e o local do evento.')
   if(url&&!/^https:\/\/(photos\.app\.goo\.gl|photos\.google\.com)\/.+/i.test(url)){f.url.setCustomValidity('Use um link de compartilhamento do Google Fotos.');f.url.reportValidity();return}
   if(!a.photos.length)return alert('Adicione pelo menos uma foto para salvar o álbum.')
   commit(a,{title:name,place,date:f.date.value||null,credit:f.credit.value.trim()||null,url:url||null,rotate:f.rotate.checked,featured:f.featured.checked},m=>q('#phState').textContent=m)
  }
  on('Save',()=>form.requestSubmit());on('Back',()=>back())
  if(original)on('Delete',async()=>{
   if(busy||!confirm('Excluir “'+e[3]+'” e suas '+count(original.photos.length)+' da galeria? O álbum externo permanece intacto.'))return
   busy=true;root.inert=true;q('#phState').textContent='Excluindo…'
   try{await A.delete(base+'/'+a.id);await load()}catch(err){q('#phState').textContent=err.message;root.inert=false;K.focar(q('#phState'));return}
   finally{busy=false;root.inert=false}
   dirty=false;back('Álbum excluído.')
  })
  function update(){
   q('#phTotal').textContent=count(a.photos.length)
   q('#phAll').textContent=selected.size===a.photos.length?'Limpar seleção':'Selecionar todas'
   q('#phAll').hidden=!a.photos.length
   q('#phRemove').hidden=!selected.size
   q('#phRemove').textContent='Excluir ('+selected.size+')'
   q('#phUndo').hidden=!undo.length
  }
  function replace(photos){
   undo.push(a.photos);a.photos=photos;selected.clear();change();grid()
  }
  function remove(set){
   if(busy||!set.size||!confirm('Remover '+count(set.size)+' deste álbum? Você pode desfazer antes de salvar.'))return
   if(box.open)box.close()
   replace(a.photos.filter(p=>!set.has(p)))
  }
  function move(from,to){
   if(busy||from===to||!a.photos[from])return
   const copy=a.photos.slice()
   copy.splice(to,0,...copy.splice(from,1));replace(copy)
  }
  let index
  function view(i){
   index=(i+a.photos.length)%a.photos.length
   q('dialog span').textContent='Foto '+(index+1)+' de '+a.photos.length
   q('dialog img').src=a.photos[index].src
   q('#phCover').disabled=!index
   q('#phCover').textContent=index?'Usar como capa':'Capa atual'
   q('#phNext').hidden=q('#phPrev').hidden=a.photos.length<2
   q('#phEarlier').disabled=!index;q('#phLater').disabled=index===a.photos.length-1
   if(!box.open)box.showModal()
  }
  on('Next',()=>view(index+1));on('Prev',()=>view(index-1));on('Close',()=>box.close())
  box.onkeydown=ev=>{if(ev.key==='ArrowRight')view(index+1);if(ev.key==='ArrowLeft')view(index-1)}
  on('Cover',()=>{box.close();move(index,0)})
  // Alternativa ao arrasto (WCAG 2.5.7): move a foto aberta e continua nela.
  for(const [id,step] of [['Earlier',-1],['Later',1]])on(id,()=>{
   const to=index+step;if(busy||!a.photos[to])return
   move(index,to);view(to)
   K.focar(q('#ph'+(q('#ph'+id).disabled?(step<0?'Later':'Earlier'):id)))
  })
  on('Trash',()=>remove(new Set([a.photos[index]])))
  on('All',()=>{selected=new Set(selected.size===a.photos.length?[]:a.photos);grid()})
  on('Remove',()=>remove(selected))
  on('Undo',()=>{if(!busy){a.photos=undo.pop();selected.clear();grid();change()}})
  function grid(){
   q('#phProgress').textContent=''
   q('.phGrid').innerHTML=a.photos.map((p,i)=>`<div draggable="true" class="phTile"><button aria-label="Ampliar foto ${i+1}"><img loading="lazy" draggable="false" src="${E(p.src)}" alt="">${i?'':'<small>Capa</small>'}</button><input type="checkbox" aria-label="Selecionar foto ${i+1}" ${selected.has(p)?'checked':''}></div>`).join('')
   all('.phTile').forEach((tile,i)=>{
    tile.querySelector('button').onclick=()=>view(i)
    tile.querySelector('input').onchange=ev=>{const p=a.photos[i];if(ev.target.checked)selected.add(p);else selected.delete(p);update()}
    tile.ondragstart=ev=>{drag=i;ev.dataTransfer.setData('text/plain',String(i))}
    tile.ondragend=()=>drag=null
    tile.ondragover=ev=>ev.preventDefault()
    tile.ondrop=ev=>{ev.preventDefault();if(Number.isInteger(drag))move(drag,i);drag=null}
   })
   update()
  }
  grid()
  const drop=q('.phDrop'),input=q('[type=file]'),progress=q('#phProgress')
  async function upload(files){
   if(busy||!files.length)return
   busy=true;input.disabled=true;q('#phSave').disabled=true
   const batch=[]
   for(const [i,file] of files.entries()){
    progress.textContent='Preparando '+(i+1)+' de '+files.length+'…'
    let bitmap
    try{
     if(!['image/jpeg','image/png','image/webp'].includes(file.type))continue
     bitmap=await createImageBitmap(file)
     const canvas=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height))
     canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
     canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
     if(blob)batch.push({blob,src:URL.createObjectURL(blob)})
    }catch{}finally{bitmap?.close()}
   }
   if(batch.length){added.push(...batch);replace([...a.photos,...batch])}
   progress.textContent=batch.length+' de '+files.length+' adicionadas.'+(batch.length<files.length?' Verifique o formato das demais imagens.':'')
   busy=false;input.disabled=false;q('#phSave').disabled=false;input.value=''
  }
  input.onchange=()=>upload([...input.files])
  drop.ondragover=ev=>{ev.preventDefault();drop.classList.add('over')}
  drop.ondragleave=()=>drop.classList.remove('over')
  drop.ondrop=ev=>{ev.preventDefault();drop.classList.remove('over');upload([...ev.dataTransfer.files])}
  K.focar(q('#phTitle'))
 }
 async function route(){
  const eventId=location.hash.split('#galeria/evento/')[1]
  root.hidden=location.hash!=='#galeria'&&!eventId
  if(root.hidden){nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Galeria | ASPIE'
  if(eventId){
   history.replaceState(null,'','#galeria')
   if(current&&(busy||dirty&&!confirm('Descartar o álbum em edição?')))return
   if(current){dirty=false;back()}
  }
  if(current)return
  if(!rows)K.estado(root,'Carregando a galeria…')
  try{await load()}catch(err){if(!current)K.estado(root,'Não foi possível carregar a galeria. '+err.message,route,'phBtn');return}
  if(current)return
  // Álbum novo a partir de um evento da agenda (#galeria/evento/<id>).
  let meeting=null,aviso=''
  if(eventId)try{meeting=(await A.get('/api/diretoria/eventos/'+encodeURIComponent(eventId))).data.live}catch(err){aviso='Não foi possível abrir o evento da agenda. '+err.message}
  if(current)return
  if(meeting&&['members','all'].includes(meeting.audience))return edit(null,meeting)
  if(eventId&&!aviso)aviso=meeting?'Este evento não é aberto às associadas. Crie o álbum pelo botão Novo álbum, se precisar.':'O evento da agenda não foi encontrado.'
  library(aviso)
 }
 addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=true}})
 addEventListener('hashchange',route);route()
}
