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
 const material=c=>Number(!!c.material)+Number(!!c.pdf)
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
   const used=new Set(next.flatMap(c=>[c.video?.id,c.pdf?.id]))
   for(const old of lessonsDB)for(const f of [old.video,old.pdf])if(f&&!used.has(f.id))lessonAsset(f.id,null).catch(()=>{})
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
   draft=current?structuredClone(current):{...lessonDefaults,id:newId(),steps:[],alerts:[true,false,false],title:'',published:false}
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
    if(c.published)badge(['Sem material','1 material','2 materiais'][material(c)],material(c)?4:1)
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
     if(action==='Duplicar')next.push({...next[i],id:Math.max(Date.now(),newId()),title:c.title+' (cópia)',published:false,start:'',url:''})
     else if(action==='Excluir')next.splice(i,1)
     else next[i].published=false
     if(!persist(next))return
     aspieAdmin.log('Aulas',action+' aula',c.title)
     modal.close();filter=action==='Excluir'?0:4;query='';criteria={};list()
    },'primary')
   },action==='Excluir'?'pill danger':'pill')
  }
 }
 function editor(){
  const c=draft
  root.replaceChildren()
  btn(root,'← '+title,()=>location.hash=path(),'link')
  const heading=box(root,'headbar editHead')
  const name=add(heading,'h2',c.title||'Nova aula','headline')
  btn(heading,'Pré-visualizar',()=>{show('Pré-visualização');preview(content);add(content,'p',c.desc);if(c.video)player(content,c.video)})
  tabs(['Aula','Sobre a aula','Materiais','Presenças · '+count(c)],tab,i=>{tab=i;editor()})
  const layout=box(root,'workbench'),left=box(layout,'lessonStack'),right=box(layout,'lessonStack side')
  const scene=box(right,'')
  function preview(p){
   const card=box(p,'coursePreview')
   add(card,'div',recorded(c)?'Aula gravada':'Próxima aula ao vivo','label')
   add(card,'h2',c.title||'Título da aula')
   add(card,'div',c.name?'Com '+c.name:'Palestrante a definir')
   add(card,'strong',date(c))
   add(card,'span',recorded(c)?'Assistir à aula':type(c)===2?'Gravação em breve':'Confirmar presença','sampleCTA')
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
   const area=block('Roteiro de prática')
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
   btn(area,'＋ Adicionar passo',()=>{c.steps.push('');dirty=true;draw();steps.lastChild.querySelector('textarea').focus()})
   toggle(area,'Mostrar roteiro nos materiais',!!c.material,v=>c.material=v)
   toggle(area,'Permitir download do roteiro',c.download!==false,v=>c.download=v)
   attachment(area,'pdf','Anexar PDF')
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
   field(general,'Link da transmissão ao vivo','url','url','https://zoom.us/j/…')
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
   materials()
  }else if(tab===1){
   const about=block('Sobre a aula')
   field(about,'Descrição','desc','textarea','O que o associado vai aprender?')
   field(about,'Sobre o palestrante','bio','textarea')
   add(about,'h3','Capa da aula')
   const covers=box(about,'covers')
   for(const src of unique([c.img,...lessonsDB.map(x=>x.img),'../assets/benefit1.webp','../assets/benefit4.webp'])){
    const item=btn(covers,'',()=>{c.img=src;dirty=true;editor()},'coverChoice')
    const img=add(item,'img');img.src=src;img.alt='Capa '+covers.children.length;item.setAttribute('aria-pressed',c.img===src)
   }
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
  add(publish,'h3','Quem vê')
  ;['Associados','Associados em dia'].forEach((label,i)=>{
   const wrap=add(publish,'label',null,'check'),el=add(wrap,'input');el.type='radio';el.name='audience';el.checked=c.audience===i+1
   el.onchange=()=>{c.audience=i+1;dirty=true};add(wrap,'span',label)
  })
  add(publish,'h3','Avisar sobre a aula')
  ;['Plataforma','E-mail','WhatsApp'].forEach((label,i)=>toggle(publish,label,c.alerts[i],v=>c.alerts[i]=v))
  add(publish,'small','O aviso na plataforma é local. E-mail e WhatsApp ainda não estão conectados.')
  const error=add(publish,'small','','error');error.role='alert'
  const actions=box(publish,'bar saveRow')
  function fail(text){error.textContent=text;error.scrollIntoView({block:'nearest'})}
  async function save(published){
   if(busy)return
   const item=structuredClone(c)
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
   if(item.video&&!item.minutes)return fail('Informe a duração do vídeo.')
   if(recorded(item)&&!item.duration)item.duration=item.minutes+' min'
   if(!published&&c.published&&!confirm('Retirar esta aula da área dos associados e salvar como rascunho?'))return
   busy=true
   const created=[]
   try{
    for(const k of ['pdf','video'])if(item[k] instanceof Blob){
     error.textContent='Salvando arquivo neste navegador…'
     const id=crypto.randomUUID()
     await lessonAsset(id,item[k]);created.push(id)
     item[k]={id,name:item[k].name}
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
   }finally{busy=false}
  }
  btn(actions,'Salvar rascunho',()=>save(false))
  btn(actions,c.published?'Salvar':'Publicar',()=>save(true),'solid')
 }
 route()
}
