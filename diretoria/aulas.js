function setupLessons({$,add,button,modal,show,content,render,read,t,members}){
 const root=$('#lessons'),nav=$('#lessonsLink'),title=t('Aulas','Classes','Clases')
 nav.querySelector('span').textContent=title
 const box=(p,c)=>add(p,'div',null,c)
 const btn=(p,text,fn,c='pill')=>button(p,text,fn,c)
 const unique=list=>[...new Set(list.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const recorded=c=>!!(c.recording||c.video)
 const type=c=>!c.published?4:recorded(c)?3:lessonEnd(c)<=Date.now()?2:1
 const date=c=>c.start?c.start.slice(0,10).split('-').reverse().join('/')+' · '+lessonTime(c):'Sem data'
 const material=c=>Number(!!c.material)+Number(!!c.pdf)+(c.files?.length||0)
 const count=c=>({1:38,2:12,3:7}[c.id]||0)+Number(!!read('aspie:000:aulas:1')[c.id]?.yes)
 const categories=()=>aspieAdmin.config().topics
 const newId=()=>Math.max(Date.now(),...lessonsDB.map(c=>c.id))+1
 const path=id=>'aulas'+(id?'/'+id:'')
 let filter=0,criteria={},query='',draft,tab=0,dirty=false,busy=false,previous=location.hash
 let revision=localStorage.getItem(lessonKey)
 function persist(next){
  if(localStorage.getItem(lessonKey)!==revision){alert('As aulas mudaram em outra aba. Recarregue antes de salvar.');return false}
  try{
   const raw=JSON.stringify(next)
   localStorage.setItem(lessonKey,raw)
   revision=raw
   const used=new Set(next.flatMap(c=>[c.video?.id,c.pdf?.id,...(c.files||[]).map(f=>f.id)]))
   for(const old of lessonsDB)for(const f of [old.video,old.pdf,...(old.files||[])])if(f&&!used.has(f.id))lessonAsset(f.id,null).catch(()=>{})
   lessonsDB=next;syncLessons();render();return true
  }catch{alert('Não foi possível salvar neste navegador. Verifique o espaço disponível.');return false}
 }
 function route(){
  if(dirty&&previous!==location.hash&&!confirm('Sair sem salvar as alterações da aula?')){
   history.replaceState(null,'',previous)
   $('#directory').hidden=$('#inicio').hidden=true
   $('#peopleLink').removeAttribute('aria-current');$('#peopleSub').removeAttribute('aria-current');$('#home').removeAttribute('aria-current')
   document.title=title+' | ASPIE';return
  }
  previous=location.hash;dirty=false
  const active=/^#aulas(\/|$)/.test(location.hash)
  root.hidden=!active;root.replaceChildren()
  nav.removeAttribute('aria-current')
  if(!active)return
  nav.setAttribute('aria-current','page');document.title=title+' | ASPIE'
  const id=location.hash.split('/')[1],current=lessonsDB.find(c=>String(c.id)===id)
  if(current||id==='nova'){
   draft=current?structuredClone(current):{...lessonDefaults,cat:categories().includes(lessonDefaults.cat)?lessonDefaults.cat:categories()[0],id:newId(),steps:[],alerts:[true,false,false],title:'',published:false}
   if(draft.pdf){draft.files=[draft.pdf,...(draft.files||[])];delete draft.pdf}
   draft.files??=[]
   tab=0;editor()
  }else list()
 }
 addEventListener('hashchange',route)
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
 function tabs(items,active,select){
  const bar=box(root,'tabs')
  items.forEach((s,i)=>btn(bar,s,()=>select(i)).setAttribute('aria-pressed',active===i))
 }
 function search(p,hint,value,fn){
  const field=add(p,'input',null,'search')
  field.type='search';field.placeholder=hint;field.ariaLabel=hint;field.value=value;field.oninput=()=>fn(field.value)
 }
 function select(p,label,items,value,fn){
  const el=add(p,'select');el.ariaLabel=label
  items.forEach(v=>add(el,'option',v));el.value=value
  el.onchange=()=>fn(el.value);return el
 }
 function list(){
  root.replaceChildren()
  const top=box(root,'headbar'),intro=box(top,''),tools=box(top,'bar')
  add(intro,'div',t('Conteúdo do associado','Member content','Contenido del miembro'),'label')
  add(intro,'h2',title,'headline')
  search(tools,t('Pesquisar aulas ou palestrantes','Search classes or speakers','Buscar clases o ponentes'),query,v=>{query=v;paint()})
  btn(tools,t('＋ Nova aula','＋ New class','＋ Nueva clase'),()=>location.hash=path('nova'),'solid')
  const names=t(['Todas','Próximas','Falta a gravação','Gravadas','Rascunhos'],['All','Upcoming','Missing recording','Recorded','Drafts'],['Todas','Próximas','Sin grabación','Grabadas','Borradores'])
  tabs(names.map((n,i)=>n+' · '+lessonsDB.filter(c=>!i||type(c)===i).length),filter,i=>{filter=i;list()})
  const controls=box(root,'courseFilters')
  const fields=[['cat','Categoria',c=>c.cat],['name','Palestrante',c=>c.name],['year','Ano',c=>c.start?.slice(0,4)],['file','Materiais',c=>material(c)?'Com material':'Sem material']]
  for(const [k,label,fn] of fields){
   select(controls,label,[label,...unique(lessonsDB.map(fn))],criteria[k]||label,v=>{criteria[k]=v===label?'':v;paint()})
  }
  btn(controls,'Limpar',()=>{query='';criteria={};filter=0;list()},'link')
  const total=add(controls,'small');total.role='status'
  const rows=box(root,'lessonRows')
  function paint(){
   rows.replaceChildren()
   const results=lessonsDB.filter(c=>(!filter||type(c)===filter)&&norm(c.title+' '+c.name).includes(norm(query.trim()))&&fields.every(([k,,fn])=>!criteria[k]||criteria[k]===fn(c)))
   results.sort((a,b)=>type(a)-type(b)||(type(a)===1?1:-1)*(Date.parse(a.start)-Date.parse(b.start)))
   total.textContent=results.length+(results.length===1?' aula':' aulas')
   if(!results.length)add(rows,'section','Nenhuma aula encontrada. Experimente outro filtro.','empty')
   for(const c of results){
    const row=add(rows,'article',null,'lessonRow')
    const open=()=>location.hash=path(c.id)
    const link=btn(row,'',open,'lessonMain'),img=add(link,'img',null,c.img.endsWith('/aspie.webp')?'logoCover':'')
    img.src=c.img;img.alt=''
    const copy=box(link,'')
    add(copy,'small',(type(c)===1?(Date.parse(c.start)<=Date.now()?'Ao vivo':'Próxima aula'):type(c)===3?'Aula gravada':type(c)===2?'Aula realizada':'Rascunho')+' · '+date(c))
    add(copy,'h3',c.title);add(copy,'small',(c.name||'Palestrante a definir')+' · '+c.cat)
    const tags=box(row,'courseTags')
    const badge=(text,n)=>add(tags,'span',text,'flagStatus s'+n)
    badge(c.published?'Publicada':'Rascunho',c.published?0:4)
    if(type(c)===1)badge(count(c)+' presenças',4)
    if(type(c)===2)badge('Falta a gravação',2)
    if(type(c)===3)badge(c.video?'Vídeo':'Gravação no Zoom',4)
    if(c.published)badge(material(c)>1?material(c)+' materiais':material(c)?'1 material':'Sem material',material(c)?4:1)
    const actions=box(row,'bar')
    btn(actions,'Editar',open)
    const more=btn(actions,'•••',()=>options(c),'more');more.ariaLabel='Mais opções de '+c.title
   }
  }
  paint()
 }
 function options(c){
  show(c.title)
  const choices=box(content,'lessonChoices')
  for(const action of ['Duplicar',...(c.published?['Despublicar']:[]),'Excluir']){
   btn(choices,action,()=>{
    show(action+' aula?')
    add(content,'p',c.title)
    add(content,'small',action==='Duplicar'?'A cópia será um rascunho sem presenças ou data.':action==='Excluir'?'A aula sairá do catálogo e do calendário. Esta ação não pode ser desfeita.':'A aula ficará nos rascunhos, oculta para os associados.')
    btn(content,'Confirmar',()=>{
     const next=structuredClone(lessonsDB)
     const i=next.findIndex(x=>x.id===c.id)
     if(action==='Duplicar')next.push({...next[i],id:Math.max(Date.now(),newId()),cat:categories().includes(c.cat)?c.cat:categories()[0],title:c.title+' (cópia)',published:false,start:'',day:'',hour:'19:30',url:'',video:undefined,recording:'',duration:''})
     else if(action==='Excluir')next.splice(i,1)
     else next[i].published=false
     if(!persist(next))return
     aspieAdmin.log('Aulas',action+' aula',c.title)
     modal.close();filter=action==='Excluir'?0:4;query='';criteria={};list()
    },'primary')
   },action==='Excluir'?'pill danger':'pill')
  }
 }
 // A biblioteca é independente dos rascunhos e das aulas publicadas.
 function coverLibrary(images=[]){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open('aspie-lesson-covers',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('covers',{autoIncrement:true})
   request.onerror=()=>reject(request.error)
   request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('covers',images.length?'readwrite':'readonly')
    const store=tx.objectStore('covers'),read=store.getAll()
    read.onsuccess=()=>{
     const known=new Set(read.result)
     for(const src of images)if(!known.has(src)){store.add(src);known.add(src)}
     tx.oncomplete=()=>resolve([...known].reverse())
    }
    tx.onabort=()=>reject(tx.error)
    db.close()
   }
  })
 }
 async function coverImage(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
  const img=await createImageBitmap(file),canvas=document.createElement('canvas')
  try{
   const scale=Math.min(1,1600/img.width,1200/img.height)
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   return canvas.toDataURL('image/webp',.82)
  }finally{img.close()}
 }
 function editor(){
  const c=draft
  root.replaceChildren()
  btn(root,'← '+title,()=>location.hash=path(),'link')
  const heading=box(root,'headbar editHead')
  const name=add(heading,'h2',c.title||'Nova aula','headline')
  btn(heading,'Pré-visualizar',()=>{show('Pré-visualização');preview(content);add(content,'p',c.desc);if(c.video)player(content,c.video)})
  function switchTab(i){
   tab=i;editor();root.scrollIntoView({block:'start'})
  }
  tabs(['Aula','Sobre a aula','Materiais','Gravação','Presenças · '+count(c)],tab,switchTab)
  const layout=box(root,'workbench'),left=box(layout,'lessonStack'),right=box(layout,'lessonStack side')
  const scene=box(right,'')
  let drawCovers,notice
  function coverPicker(parent,multiple){
   const picker=add(parent,'input')
   picker.type='file';picker.hidden=true;picker.multiple=multiple;picker.accept='image/jpeg,image/png,image/webp'
   picker.onchange=async()=>{
    const files=Array.from(picker.files);picker.value=''
    if(!files.length||busy)return
    busy=true;root.inert=true
    const images=[]
    try{
     for(const file of files){
      if(notice)notice.textContent='Preparando imagens…'
      try{images.push(await coverImage(file))}catch{}
     }
     if(!images.length)return alert('Selecione imagens válidas em JPG, PNG ou WebP.')
     const saved=await coverLibrary(images)
     if(!scene.isConnected)return
     if(!multiple){c.img=images[0];refresh()}
     drawCovers?.(saved)
     if(notice)notice.textContent=multiple?'Imagens salvas. Selecione uma para testar a capa.':'Capa selecionada. Salve a aula para aplicar.'
     if(images.length<files.length)alert('Alguns arquivos não puderam ser abertos. Use JPG, PNG ou WebP.')
    }catch{alert('Não foi possível salvar as imagens. Verifique o espaço disponível no navegador.')}
    finally{busy=false;root.inert=false}
   }
   return picker
  }
  function preview(p){
   const card=box(p,'coursePreview')
   const photo=add(card,'img');photo.src=c.img;photo.alt=''
   const top=box(card,'coverTop')
   add(top,'div',recorded(c)?'Aula gravada':lessonEnd(c)<=Date.now()?'Aula realizada':Date.parse(c.start)<=Date.now()?'Ao vivo':'Próxima aula ao vivo','label')
   if(p===scene)add(top,'span','Ideal 16:9','coverRatio').title='1600 × 900 px'
   add(card,'h2',c.title||'Título da aula')
   add(card,'div',c.name?'Com '+c.name:'Palestrante a definir')
   if(c.desc)add(card,'p',c.desc)
   add(card,'strong',date(c))
   if(p!==scene)return
   const controls=box(card,'bar')
   const picker=coverPicker(card,false)
   btn(controls,'Trocar capa',()=>picker.click())
   btn(controls,'Editar textos',()=>{switchTab(0);root.querySelector('.lessonStack input').focus()},'editCopy')
  }
  function refresh(){dirty=true;name.textContent=c.title||'Nova aula';scene.replaceChildren();preview(scene)}
  function field(p,label,k,type='text',hint=''){
   const wrap=add(p,'label',label),el=add(wrap,type==='textarea'?'textarea':'input')
   if(type!=='textarea')el.type=type
   el.value=c[k]??'';el.placeholder=hint;el.maxLength=type==='textarea'?3000:type==='url'?2048:180
   el.oninput=()=>{c[k]=el.value;refresh()};return el
  }
  function toggle(p,label,value,onchange){
   const wrap=add(p,'label',null,'switchRow');add(wrap,'span',label)
   const input=add(wrap,'input');input.type='checkbox';input.role='switch';input.checked=value
   input.onchange=()=>{onchange(input.checked);refresh()}
  }
  function block(text){
   const el=add(left,'section');if(text)add(el,'h2',text);return el
  }
  function player(p,asset){
   const video=add(p,'video');video.controls=true;video.playsInline=true
   if(asset instanceof Blob){video.src=URL.createObjectURL(asset);video.onloadedmetadata=()=>URL.revokeObjectURL(video.src)}
   else openLessonFile(asset,video)
  }
  function attachment(p,k,label){
   const area=box(p,'attachment'),asset=c[k]
   if(asset){
    add(area,'strong',asset.name)
    if(k==='video')player(area,asset)
    btn(area,'Remover',()=>{delete c[k];dirty=true;editor()},'link')
   }else{
    const el=add(add(area,'label',label),'input');el.type='file';el.accept=k==='pdf'?'application/pdf':'video/mp4,video/webm'
    el.onchange=()=>{
     const f=el.files[0];if(!f)return
     if(!el.accept.split(',').includes(f.type)||!f.size){alert('Escolha um arquivo válido.');el.value='';return}
     c[k]=f;dirty=true;editor()
    }
   }
   add(area,'small','Arquivo local, disponível apenas neste navegador.')
  }
  function materials(){
   const area=block('Materiais')
   add(area,'small','Adicione slides, documentos e imagens antes ou depois da aula.')
   const input=add(area,'input');input.type='file';input.multiple=true;input.hidden=true
   input.accept='.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.webp'
   btn(area,'＋ Adicionar arquivos',()=>input.click(),'solid')
   input.onchange=()=>{
    const files=Array.from(input.files)
    if(files.some(f=>!f.size||!input.accept.split(',').includes('.'+f.name.split('.').pop().toLowerCase())))return alert('Selecione PDFs, apresentações, documentos, planilhas ou imagens válidas.')
    c.files.push(...files);dirty=true;editor()
   }
   c.files.forEach((file,i)=>{
    const row=box(area,'attachment row')
    add(row,'strong',file.name)
    btn(row,'Remover',()=>{c.files.splice(i,1);dirty=true;editor()},'link')
   })
   add(area,'h3','Notas de apoio')
   const steps=box(area,'stepsEdit')
   function move(i,j){
    if(j<0||j>=c.steps.length)return
    c.steps.splice(j,0,c.steps.splice(i,1)[0]);dirty=true;draw()
   }
   function draw(){
    steps.replaceChildren()
    c.steps.forEach((s,i)=>{
     const line=box(steps,'stepRow'),handle=add(line,'span','⠿')
     handle.draggable=true;handle.title='Arrastar para ordenar'
     handle.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i))
     line.ondragover=e=>e.preventDefault()
     line.ondrop=e=>{e.preventDefault();const j=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(j)&&j>=0&&j<c.steps.length)move(j,i)}
     const text=add(line,'textarea');text.rows=2;text.maxLength=600;text.value=s;text.ariaLabel='Passo '+(i+1)
     text.oninput=()=>{c.steps[i]=text.value;dirty=true}
     btn(line,'↑',()=>move(i,i-1),'stepBtn').disabled=!i
     btn(line,'↓',()=>move(i,i+1),'stepBtn').disabled=i===c.steps.length-1
     btn(line,'×',()=>{c.steps.splice(i,1);dirty=true;draw()},'stepBtn').ariaLabel='Excluir passo '+(i+1)
    })
   }
   draw()
   btn(area,'＋ Adicionar nota',()=>{c.steps.push('');dirty=true;draw();steps.lastChild.querySelector('textarea').focus()})
   toggle(area,'Exibir notas nos materiais',!!c.material,v=>c.material=v)
   toggle(area,'Permitir download das notas',c.download!==false,v=>c.download=v)

  }
  if(tab===0){
   const general=block()
   field(general,'Título','title','text','Nome da aula')
   const people=box(general,'twoFields')
   field(people,'Palestrante','name')
   select(add(people,'label','Categoria'),'Categoria',unique([...categories(),c.cat]),c.cat,v=>{c.cat=v;refresh()})
   const dates=box(general,'timeFields')
   const d=add(add(dates,'label','Data'),'input'),h=add(add(dates,'label','Início (Brasília)'),'input')
   d.type='date';h.type='time'
   d.value=c.day??c.start?.slice(0,10)??'';h.value=c.hour??c.start?.slice(11,16)??'19:30'
   d.oninput=h.oninput=()=>{c.day=d.value;c.hour=h.value;c.start=c.day&&c.hour?c.day+'T'+c.hour+':00-03:00':'';refresh()}
   const minutes=field(dates,'Duração (min)','minutes','number');minutes.min=1;minutes.max=1440
   field(general,'Link da aula ao vivo','url','url','https://zoom.us/j/… ou outro link de reunião')
   add(general,'small','Ao publicar, a aula entra no calendário. O acesso à sala é liberado no horário de início.')
   field(general,'Descrição','desc','textarea','O que o associado vai aprender?')
  }else if(tab===3){
   const rec=block('Gravação')
   const choices=box(rec,'bar')
   for(const [id,text] of [['file','Enviar vídeo'],['link','Link do Zoom']]){
    const control=btn(choices,text,()=>{c.mode=id;dirty=true;editor()})
    control.setAttribute('aria-pressed',(c.mode||(c.video?'file':'link'))===id)
   }
   if(c.mode==='file'||(!c.mode&&c.video))attachment(rec,'video','Selecionar vídeo MP4 ou WebM')
   else{
    field(rec,'Link da gravação','recording','url','https://zoom.us/rec/share/…')
    field(rec,'Duração da gravação','duration','text','1:18:04')
    add(rec,'small','Para gravações protegidas, compartilhe o código separadamente com os associados.')
   }

  }else if(tab===1){
   const about=block('Sobre a aula')

   field(about,'Sobre o palestrante','bio','textarea')
   const header=box(about,'coverHeading')
   add(header,'h3','Capa da aula')
   const upload=coverPicker(header,true)
   btn(header,'＋ Adicionar imagens',()=>upload.click())
   add(about,'small','Ideal 16:9 · 1600 × 900 px · JPG, PNG ou WebP. As imagens ficam salvas neste navegador para outras aulas.')
   notice=add(about,'small','Selecione uma imagem para testar. Salve a aula para aplicar.','coverNotice')
   notice.role='status'
   const covers=box(about,'covers')
   const initial=[c.img,...lessonsDB.map(x=>x.img),'../assets/benefit1.webp','../assets/benefit4.webp']
   drawCovers=saved=>{
    covers.replaceChildren()
    for(const src of new Set([...saved,...initial])){
     const item=btn(covers,'',()=>{
      if(c.img===src)return
      c.img=src;refresh()
      for(const other of covers.children)other.setAttribute('aria-pressed',other===item)
      notice.textContent='Capa selecionada. Salve a aula para aplicar.'
     },'coverChoice')
     const img=add(item,'img');img.loading='lazy';img.src=src;img.alt='Capa '+covers.children.length
     item.setAttribute('aria-pressed',c.img===src)
    }
   }
   drawCovers([])
   coverLibrary().then(saved=>{if(covers.isConnected&&!busy)drawCovers(saved)})
    .catch(()=>notice.textContent='Não foi possível carregar as imagens salvas neste navegador.')
  }else if(tab===2)materials()
  else{
   const area=block('Presenças confirmadas')
   const participants=members.filter(m=>m.id!==42&&m.status===0&&m.id<=254).slice(0,({1:38,2:12,3:7}[c.id]||0))
   if(read('aspie:000:aulas:1')[c.id]?.yes)participants.unshift(members.find(m=>m.id===42))
   if(!participants.length)add(area,'p','Nenhuma presença confirmada.')
   else{
    btn(area,'Exportar CSV',()=>{
     const rows=[['Nome','E-mail','Número'],...participants.map(m=>[m.name,m.email,m.id])]
     const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/^[=+@\-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')
     const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));a.download='presencas-'+c.id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    })
    add(area,'small','Lista de exemplo com as confirmações locais do associado.')
    for(const m of participants){
     const row=box(area,'item');add(row,'b',m.name);add(row,'small',m.email)
    }
   }
  }
  preview(scene)
  const publish=add(right,'section'),bar=box(publish,'row')
  add(bar,'h2','Publicação');add(bar,'span',c.published?'Publicada':'Rascunho','flagStatus '+(c.published?'s0':'s4'))
  add(publish,'h3','Enviar notificações por')
  ;['Plataforma','E-mail','WhatsApp'].forEach((label,i)=>toggle(publish,label,c.alerts[i],v=>c.alerts[i]=v))
  add(publish,'small','O aviso na plataforma é local. E-mail e WhatsApp ainda não estão conectados.')
  const dock=box(root,'lessonDock')
  const error=add(dock,'small','','error');error.role='alert'
  const actions=box(dock,'bar saveRow')
  function fail(text){error.textContent=text;error.scrollIntoView({block:'nearest'})}
  async function save(published){
   if(busy)return
   const item=structuredClone(c);item.audience=2
   item.title=item.title.trim();item.name=item.name.trim();item.steps=item.steps.map(s=>s.trim()).filter(Boolean)
   if(!item.title)return fail('Informe o título na aba Aula.')
   if(published&&(!item.name||!item.start||!(item.minutes>0&&item.minutes<=1440)))return fail('Preencha palestrante, data, horário e duração na aba Aula.')
   if(item.mode==='file')delete item.recording
   if(item.mode==='link')delete item.video
   for(const k of ['url','recording'])if(item[k]){
    try{
     const url=new URL(item[k])
     if(url.protocol!=='https:'||url.username||url.password||k==='recording'&&!/(^|\.)zoom\.(us|com)$/i.test(url.hostname))throw Error()
     item[k]=url.href
    }catch{return fail(k==='url'?'Informe um link HTTPS para a transmissão.':'Confira o link HTTPS da gravação no Zoom.')}
   }
   if(!item.steps.length)item.material=false
   if(recorded(item)&&lessonEnd(item)>Date.now())return fail('Para uma aula futura, remova a gravação e use o link da aula ao vivo.')
   if(item.video&&!item.minutes)return fail('Informe a duração do vídeo.')
   if(recorded(item)&&!item.duration)item.duration=item.minutes+' min'
   if(!published&&c.published&&!confirm('Retirar esta aula da área dos associados e salvar como rascunho?'))return
   busy=true
   const created=[]
   try{
    root.inert=true
    for(const [target,k] of [[item,'video'],...item.files.map((_,i)=>[item.files,i])])if(target[k] instanceof Blob){
     error.textContent='Salvando arquivo neste navegador…'
     const id=crypto.randomUUID()
     await lessonAsset(id,target[k]);created.push(id)
     target[k]={id,name:target[k].name}
    }
    item.published=published
    if(published&&!c.published)item.announced=Date.now()
    const next=lessonsDB.filter(x=>x.id!==item.id).concat(item)
    if(!persist(next))throw Error()
    aspieAdmin.log('Aulas',published?'Salvou aula publicada':'Salvou rascunho',item.title)
    dirty=false;filter=published?0:4;criteria={};query='';location.hash=path()
   }catch{
    created.forEach(id=>lessonAsset(id,null).catch(()=>{}))
    fail('Não foi possível salvar. Verifique o espaço ou se há alterações em outra aba.')
   }finally{busy=false;root.inert=false}
  }
  btn(actions,c.published?'Despublicar':'Salvar rascunho',()=>save(false))
  btn(actions,c.published?'Salvar alterações':'Publicar aula',()=>save(true),'solid')
 }
 route()
}
