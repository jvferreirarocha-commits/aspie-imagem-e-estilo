// Lógica pura das aulas da diretoria (testada em testes/diretoria.test.mjs). Contrato: docs/api/aulas.md.
const aspieAulasDiretoria=(()=>{
 const publicos={todos:'Todas as associadas',em_dia:'Só associadas em dia',modalidades:'Modalidades escolhidas'}
 const modalidades={efetivo:'Efetivo',estudante:'Estudante',afiliado:'Afiliado',honorario:'Honorário'}
 const situacaoVideo={sem_video:'Sem vídeo',aguardando_upload:'Aguardando o envio',processando:'Processando no Mux',pronto:'Pronto para assistir',erro:'Falhou'}
 const fim=c=>Date.parse(c.start)+(Number(c.minutes)||60)*60000
 const gravada=c=>!!(c.recording||c.video?.emUso)
 // Aba da lista: 1 próxima, 2 falta a gravação, 3 gravada, 4 rascunho.
 const tipo=(c,agora=Date.now())=>!c.published?4:gravada(c)?3:c.start&&fim(c)<=agora?2:1
 const campos=['title','name','cat','start','minutes','url','desc','bio','steps','material','download','recording','duration','mode','img','publico','modalidades','alerts']

 // Rascunho da tela -> corpo do POST/PUT. publicar: true publica, false despublica, undefined só salva.
 function paraApi(c,publicar){
  const item={}
  for(const k of campos)item[k]=c[k]??null
  item.title=String(item.title||'').trim();item.name=String(item.name||'').trim()
  item.steps=(c.steps||[]).map(s=>String(s).trim()).filter(Boolean)
  item.material=!!c.material&&item.steps.length>0;item.download=c.download!==false
  item.minutes=c.minutes===''||c.minutes==null?null:Number(c.minutes)
  // Capa enviada vem como link assinado; o rascunho só aceita imagem do próprio front.
  if(!/^\.\.\/assets\//.test(item.img||''))item.img=null
  for(const k of ['url','recording','duration','start'])if(!item[k])item[k]=null
  if(item.mode==='file')item.recording=null
  item.modalidades=item.publico==='modalidades'?[...new Set(c.modalidades||[])]:[]
  item.alerts=[0,1,2].map(i=>!!c.alerts?.[i])
  if(publicar!==undefined)item.publicar=publicar
  return item
 }

 // Mesmas regras do servidor, para avisar antes de enviar. Devolve a mensagem ou ''.
 function conferir(item,publicar,agora=Date.now()){
  if(!item.title)return 'Informe o título na aba Aula.'
  if(publicar&&(!item.name||!item.start||!(item.minutes>0&&item.minutes<=1440)))return 'Preencha palestrante, data, horário e duração na aba Aula.'
  for(const k of ['url','recording'])if(item[k]){
   let ok=false
   try{const u=new URL(item[k]);ok=u.protocol==='https:'&&!u.username&&!u.password&&(k==='url'||/(^|\.)zoom\.(us|com)$/i.test(u.hostname))}catch{}
   if(!ok)return k==='url'?'Informe um link HTTPS para a transmissão.':'Confira o link HTTPS da gravação no Zoom.'
  }
  if(item.publico==='modalidades'&&!item.modalidades.length)return 'Escolha ao menos uma modalidade.'
  if(publicar&&item.recording&&item.start&&fim(item)>agora)return 'Para uma aula futura, remova a gravação e use o link da aula ao vivo.'
  return ''
 }

 // CSV com ; e proteção contra fórmula (=, +, -, @ no início).
 const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^\s*[=+@\-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')

 return {publicos,modalidades,situacaoVideo,fim,gravada,tipo,paraApi,conferir,csv}
})()
if(typeof module==='object')module.exports=aspieAulasDiretoria

function setupLessons({$,add,button,modal,show,content,render,t}){
 const A=aspieAulasDiretoria,api=aspieApi,BASE='/api/diretoria/aulas'
 // 502/503 do Mux trazem mensagem útil (ex.: chave não configurada); o api.js troca 5xx pela genérica.
 const why=e=>[502,503].includes(e.status)&&e.corpo?.message||e.message
 const root=$('#lessons'),nav=$('#lessonsLink'),title=t('Aulas','Classes','Clases')
 const canEdit=aspieSessao.podeEditar(aspieSessao.pessoa(),'aulas'),canSee=aspieSessao.podeVer(aspieSessao.pessoa(),'aulas')
 nav.querySelector('span').textContent=title
 const box=(p,c)=>add(p,'div',null,c)
 const btn=(p,text,fn,c='pill')=>button(p,text,fn,c)
 const unique=list=>[...new Set(list.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const type=c=>A.tipo(c)
 const date=c=>c.start?c.start.slice(0,10).split('-').reverse().join('/')+' · '+lessonTime(c):'Sem data'
 const material=c=>Number(!!c.material)+(c.files?.length||0)
 const count=c=>c.presencas||0
 const cover=c=>c.img||'../assets/aspie.webp'
 const covers=['../assets/benefit1.webp','../assets/benefit2.webp','../assets/benefit3.webp','../assets/benefit4.webp','../assets/aspie.webp']
 const path=id=>'aulas'+(id?'/'+id:'')
 let lessons=[],categories=[],loaded=null,ready=false
 addEventListener('duvida-respondida',e=>{
  const aula=lessons.find(a=>a.id===e.detail)
  if(aula)aula.duvidasPendentes=Math.max(0,(aula.duvidasPendentes||0)-1)
 })
 addEventListener('categorias-aulas',e=>{categories=e.detail})
 let filter=0,criteria={},query='',draft,tab=0,dirty=false,busy=false,previous=location.hash,poll
 // Lista completa (paginada de 100 em 100) e categorias ativas.
 async function load(){
  const all=[]
  for(let page=1;page<=20;page++){
   const r=await api.get(BASE+'?per_page=100&page='+page)
   all.push(...r.data)
   if(!r.meta||page>=r.meta.last_page)break
  }
  const cats=await api.get(BASE+'/categorias').catch(()=>({data:[]}))
  lessons=all;categories=cats.data.filter(c=>c.ativa).map(c=>c.nome);ready=true
  sync()
 }
 // Calendário e home leem catalogoAulas (catalogo.js): só as publicadas com data.
 function sync(){
  catalogoAulas.splice(0,catalogoAulas.length,...lessons.filter(c=>c.published&&c.start))
  dispatchEvent(new Event('aulaschange'));render()
 }
 function keep(r){
  lessons=lessons.some(c=>c.id===r.id)?lessons.map(c=>c.id===r.id?r:c):[r,...lessons]
  sync();return r
 }
 // Biblioteca de capas no servidor (/capas): vale para toda a diretoria com o módulo Aulas, em qualquer computador.
 // Escolher uma imagem baixa o arquivo e o envia como capa da aula ao salvar (cópia: excluir daqui não tira capa de aula).
 const biblioteca={
  listar:async()=>(await api.get(BASE+'/capas')).data,
  enviar:async files=>{const data=new FormData();files.forEach(f=>data.append('arquivos[]',f));return (await api.upload(BASE+'/capas',data)).data},
  excluir:id=>api.delete(BASE+'/capas/'+id),
  async arquivo(img){
   const r=await fetch(img.url,{credentials:'same-origin'})
   if(!r.ok)throw Error('Não foi possível abrir a imagem. Tente de novo.')
   const blob=await r.blob()
   return new File([blob],img.name,{type:blob.type})
  }
 }
 function clearCover(c){
  if(c?.pendingCover){if(c.pendingCover.file)URL.revokeObjectURL(c.pendingCover.url);delete c.pendingCover}
 }
 function route(){
  if(dirty&&previous!==location.hash&&!confirm('Sair sem salvar as alterações da aula?')){
   history.replaceState(null,'',previous)
   $('#directory').hidden=$('#inicio').hidden=true
   $('#peopleLink').removeAttribute('aria-current');$('#peopleSub').removeAttribute('aria-current');$('#home').removeAttribute('aria-current')
   document.title=title+' | ASPIE';return
  }
  clearCover(draft);draft=null
  previous=location.hash;dirty=false;clearTimeout(poll)
  const active=/^#aulas(\/|$)/.test(location.hash)
  root.hidden=!active;root.replaceChildren()
  nav.removeAttribute('aria-current')
  if(!active||!canSee)return
  nav.setAttribute('aria-current','page');document.title=title+' | ASPIE'
  if(!ready){
   const wait=add(root,'p','Carregando aulas…','empty');wait.role='status'
   ensure().then(()=>{if(location.hash===previous)route()},e=>{wait.role='alert';wait.textContent=e.message;btn(root,'Tentar de novo',route)})
   return
  }
  {
   const id=location.hash.split('/')[1],current=lessons.find(c=>String(c.id)===id)
   if(current||(id==='nova'&&canEdit)){
    draft=current?structuredClone(current):{id:null,title:'',name:'',cat:categories[0]||'',start:'',minutes:60,url:'',desc:'',bio:'',steps:[],material:false,download:true,recording:'',duration:'',mode:null,img:'../assets/benefit2.webp',publico:'todos',modalidades:[],alerts:[true,false,false],published:false,files:[],video:{status:'sem_video',emUso:false},presencas:0,duvidasPendentes:0}
    tab=current&&location.hash.split('/')[2]==='duvidas'?5:0;editor()
   }else list()
  }
 }
 function ensure(){return loaded??=load().catch(e=>{loaded=null;throw e})}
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
  items.forEach(v=>Array.isArray(v)?add(el,'option',v[1]).value=v[0]:add(el,'option',v));el.value=value
  el.onchange=()=>fn(el.value);return el
 }
 function list(){
  root.replaceChildren()
  const top=box(root,'headbar'),intro=box(top,''),tools=box(top,'bar')
  add(intro,'div',t('Conteúdo do associado','Member content','Contenido del miembro'),'label')
  add(intro,'h2',title,'headline')
  search(tools,t('Pesquisar aulas ou palestrantes','Search classes or speakers','Buscar clases o ponentes'),query,v=>{query=v;paint()})
  if(canEdit)btn(tools,t('＋ Nova aula','＋ New class','＋ Nueva clase'),()=>location.hash=path('nova'),'solid')
  const names=t(['Todas','Próximas','Falta a gravação','Gravadas','Rascunhos'],['All','Upcoming','Missing recording','Recorded','Drafts'],['Todas','Próximas','Sin grabación','Grabadas','Borradores'])
  tabs(names.map((n,i)=>n+' · '+lessons.filter(c=>!i||type(c)===i).length),filter,i=>{filter=i;list()})
  const controls=box(root,'courseFilters')
  const fields=[['cat','Categoria',c=>c.cat],['name','Palestrante',c=>c.name],['year','Ano',c=>c.start?.slice(0,4)],['file','Materiais',c=>material(c)?'Com material':'Sem material']]
  for(const [k,label,fn] of fields){
   select(controls,label,[label,...unique(lessons.map(fn))],criteria[k]||label,v=>{criteria[k]=v===label?'':v;paint()})
  }
  btn(controls,'Limpar',()=>{query='';criteria={};filter=0;list()},'link')
  const total=add(controls,'small');total.role='status'
  const rows=box(root,'lessonRows')
  function paint(){
   rows.replaceChildren()
   const results=lessons.filter(c=>(!filter||type(c)===filter)&&norm(c.title+' '+c.name).includes(norm(query.trim()))&&fields.every(([k,,fn])=>!criteria[k]||criteria[k]===fn(c)))
   results.sort((a,b)=>type(a)-type(b)||(type(a)===1?1:-1)*((Date.parse(a.start)||0)-(Date.parse(b.start)||0)))
   total.textContent=results.length+(results.length===1?' aula':' aulas')
   if(!results.length)add(rows,'section',lessons.length?'Nenhuma aula encontrada. Experimente outro filtro.':'Nenhuma aula cadastrada.','empty')
   for(const c of results){
    const row=add(rows,'article',null,'lessonRow')
    const open=()=>location.hash=path(c.id)
    const link=btn(row,'',open,'lessonMain'),img=add(link,'img',null,cover(c).endsWith('/aspie.webp')?'logoCover':'')
    img.src=cover(c);img.alt=''
    const copy=box(link,'')
    add(copy,'small',(type(c)===1?(Date.parse(c.start)<=Date.now()?'Ao vivo':'Próxima aula'):type(c)===3?'Aula gravada':type(c)===2?'Aula realizada':'Rascunho')+' · '+date(c))
    add(copy,'h3',c.title);add(copy,'small',(c.name||'Palestrante a definir')+' · '+c.cat)
    const tags=box(row,'courseTags')
    const badge=(text,n)=>add(tags,'span',text,'flagStatus s'+n)
    badge(c.published?(c.alteracoesNaoPublicadas?'Publicada · com alterações':'Publicada'):'Rascunho',c.published?0:4)
    if(type(c)===1)badge(count(c)+' presenças',4)
    if(type(c)===2)badge('Falta a gravação',2)
    if(type(c)===3)badge(c.video?.emUso?'Vídeo':'Gravação no Zoom',4)
    if(c.duvidasPendentes)badge(c.duvidasPendentes+(c.duvidasPendentes===1?' dúvida':' dúvidas'),2)
    if(c.published)badge(material(c)>1?material(c)+' materiais':material(c)?'1 material':'Sem material',material(c)?4:1)
    const actions=box(row,'bar')
    btn(actions,canEdit?'Editar':'Ver',open)
    if(canEdit){const more=btn(actions,'•••',()=>options(c),'more');more.ariaLabel='Mais opções de '+c.title}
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
    add(content,'small',action==='Duplicar'?'A cópia será um rascunho sem presenças, data, links, vídeo, capa enviada e materiais.':action==='Excluir'?'A aula sairá do catálogo e do calendário, com capa, materiais, presenças, dúvidas e vídeo. Esta ação não pode ser desfeita.':'A aula ficará nos rascunhos, oculta para os associados.')
    const msg=add(content,'p','','error');msg.role='alert'
    const ok=btn(content,'Confirmar',async()=>{
     ok.disabled=true;msg.textContent=''
     try{
      if(action==='Excluir'){await api.delete(BASE+'/'+c.id);lessons=lessons.filter(x=>x.id!==c.id);sync()}
      else keep((await api.post(BASE+'/'+c.id+'/'+(action==='Duplicar'?'duplicar':'despublicar'))).data)
      modal.close();filter=action==='Excluir'?0:4;query='';criteria={};list()
     }catch(e){msg.textContent=why(e);ok.disabled=false}
    },'primary')
   },action==='Excluir'?'pill danger':'pill')
  }
 }
 // Envio multipart para capa e materiais; devolve a aula atualizada.
 async function send(what,data){return keep((await api.upload(BASE+'/'+draft.id+'/'+what,data)).data)}
 function editor(){
  const c=draft
  clearTimeout(poll)
  root.replaceChildren()
  btn(root,'← '+title,()=>location.hash=path(),'link')
  const heading=box(root,'headbar editHead')
  const name=add(heading,'h2',c.title||'Nova aula','headline')
  btn(heading,'Pré-visualizar',()=>{show('Pré-visualização');preview(content);add(content,'p',c.desc)})
  function switchTab(i){
   if(busy)return
   tab=i;editor();root.scrollIntoView({block:'start'})
  }
  tabs(['Aula','Sobre a aula','Materiais','Gravação','Presenças · '+count(c),'Dúvidas · '+(c.duvidasPendentes||0)],tab,switchTab)
  const layout=box(root,'workbench'),left=box(layout,'lessonStack'),right=box(layout,'lessonStack side')
  const scene=box(right,'')
  const notice=add(root,'p','','sr-status');notice.role='status';notice.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)'
  // O envio de vídeo precisa de um ID no servidor.
  function needsSave(p){
   if(c.id)return false
   add(p,'small','Salve o rascunho para enviar o vídeo.');return true
  }
  async function busyRun(label,fn){
   if(busy)return
   // aria-busy em vez de inert: inert esconde o aviso do leitor de tela e derruba o foco.
   busy=true;root.setAttribute('aria-busy','true');notice.textContent=label
   try{await fn()}catch(e){alert(why(e))}
   finally{busy=false;root.removeAttribute('aria-busy')}
  }
  // Mídia salva no servidor: atualiza só capa, materiais e vídeo do rascunho aberto.
  function media(r){c.img=r.img;c.files=r.files;c.video=r.video}
  function stageCover(file){
   clearCover(c)
   c.pendingCover={file,url:URL.createObjectURL(file)}
   dirty=true;editor()
  }
  function coverPicker(parent){
   const picker=add(parent,'input')
   picker.type='file';picker.hidden=true;picker.accept='image/jpeg,image/png,image/webp'
   picker.onchange=()=>{
    const file=picker.files[0];picker.value=''
    if(!file)return
    if(!file.size||!picker.accept.split(',').includes(file.type)||file.size>5*1024*1024)return alert('Use uma imagem JPG, PNG ou WebP de até 5 MB.')
    if(!busy)stageCover(file)
   }
   return picker
  }
  function preview(p){
   const card=box(p,'coursePreview')
   const photo=add(card,'img');photo.src=c.pendingCover?.url||cover(c);photo.alt=''
   const top=box(card,'coverTop')
   add(top,'div',A.gravada(c)?'Aula gravada':c.start&&A.fim(c)<=Date.now()?'Aula realizada':Date.parse(c.start)<=Date.now()?'Ao vivo':'Próxima aula ao vivo','label')
   if(p===scene)add(top,'span','Ideal 16:9','coverRatio').title='1600 × 900 px'
   add(card,'h2',c.title||'Título da aula')
   add(card,'div',c.name?'Com '+c.name:'Palestrante a definir')
   if(c.desc)add(card,'p',c.desc)
   add(card,'strong',date(c))
   if(p!==scene||!canEdit)return
   const controls=box(card,'bar')
   const picker=coverPicker(card)
   btn(controls,'Trocar capa',()=>picker.click())
   if(c.pendingCover)add(card,'small','Salve ou publique para aplicar a capa.')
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
   return input
  }
  function block(text){
   const el=add(left,'section');if(text)add(el,'h2',text);return el
  }
  function state(p,text,alert){const el=add(p,'p',text,alert?'error':'');el.role=alert?'alert':'status';return el}
  function materials(){
   const area=block('Materiais')
   add(area,'small','Adicione slides, documentos e imagens antes ou depois da aula. Até 20 MB cada.')
   if(canEdit){
    add(area,'small',c.id&&!c.pendingFiles?.length?'Os arquivos são enviados ao selecionar.':'Os arquivos serão enviados ao salvar ou publicar.')
    const input=add(area,'input');input.type='file';input.multiple=true;input.hidden=true
    input.accept='.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.webp'
    btn(area,'＋ Adicionar arquivos',()=>input.click(),'solid')
    input.onchange=()=>{
     const files=Array.from(input.files);input.value=''
     if(!files.length)return
     if(files.length+(c.pendingFiles?.length||0)>20||files.some(f=>!f.size||f.size>20*1024*1024||!input.accept.split(',').includes('.'+f.name.split('.').pop().toLowerCase())))return alert('Selecione até 20 PDFs, apresentações, documentos, planilhas ou imagens de até 20 MB.')
     if(!c.id||c.pendingFiles?.length){
      c.pendingFiles=[...(c.pendingFiles||[]),...files]
      dirty=true;editor();return
     }
     const data=new FormData();files.forEach(f=>data.append('arquivos[]',f))
     busyRun('Enviando arquivos…',async()=>{media(await send('materiais',data));editor();notice.textContent='Arquivos enviados.'})
    }
   }
   for(const [i,file] of (c.pendingFiles||[]).entries()){
    const row=box(area,'attachment row')
    add(row,'span',file.name+' · A enviar')
    btn(row,'Remover',()=>{c.pendingFiles.splice(i,1);editor()},'link').ariaLabel='Remover '+file.name
   }
   for(const file of c.files||[]){
    const row=box(area,'attachment row')
    const open=add(row,'a',file.name);open.href=file.url||'#';open.target='_blank';open.rel='noopener noreferrer'
    if(canEdit)btn(row,'Remover',()=>{
     if(confirm('Remover '+file.name+'?'))busyRun('Removendo…',async()=>{media(keep((await api.delete(BASE+'/'+c.id+'/materiais/'+file.id)).data));editor()})
    },'link').ariaLabel='Remover '+file.name
   }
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
  // Vídeo: a API devolve a URL de envio do Mux; o navegador manda o arquivo direto, com progresso.
  function video(rec){
   const v=c.video||{status:'sem_video'},area=box(rec,'attachment')
   add(area,'strong','Situação: '+(A.situacaoVideo[v.status]||v.status)+(v.duracao?' · '+aspieConteudo.duracao(v.duracao):''))
   if(v.erro)state(area,v.erro,true)
   if(v.emUso&&v.status!=='pronto')add(area,'small','O vídeo anterior continua no ar até o novo ficar pronto.')
   if(needsSave(area)||!canEdit)return
   const bar=add(area,'progress');bar.max=100;bar.value=0;bar.hidden=true;bar.ariaLabel='Envio do vídeo'
   const input=add(add(area,'label',v.emUso||v.status!=='sem_video'?'Enviar outro vídeo':'Selecionar vídeo'),'input');input.type='file';input.accept='video/*'
   input.onchange=()=>{
    const file=input.files[0];input.value=''
    if(!file)return
    if(!file.type.startsWith('video/')||!file.size)return alert('Escolha um arquivo de vídeo válido.')
    busyRun('Preparando envio…',async()=>{
     const up=(await api.post(BASE+'/'+c.id+'/video')).data
     if(!/^https:\/\//.test(up.url||''))throw Error('O endereço de envio do vídeo é inválido.')
     bar.hidden=false
     await new Promise((resolve,reject)=>{
      const x=new XMLHttpRequest()
      x.open('PUT',up.url)
      x.upload.onprogress=e=>{if(e.lengthComputable){bar.value=Math.round(e.loaded/e.total*100);notice.textContent='Enviando vídeo: '+bar.value+'%'}}
      x.onload=()=>x.status<300?resolve():reject(Error('O Mux recusou o envio do vídeo. Tente de novo.'))
      x.onerror=()=>reject(Error('O envio do vídeo foi interrompido. Verifique a internet e tente de novo.'))
      x.send(file)
     })
     c.video={...v,...up,status:'processando'};c.mode='file';dirty=true
     editor();notice.textContent='Vídeo enviado. O Mux está processando.'
    })
   }
   if(v.emUso||!['sem_video','erro'].includes(v.status))btn(area,'Remover vídeo',()=>{
    if(confirm('Apagar o vídeo desta aula? O progresso das associadas volta a zero.'))busyRun('Removendo vídeo…',async()=>{await api.delete(BASE+'/'+c.id+'/video');c.video={status:'sem_video',emUso:false};editor()})
   },'link')
   // Enquanto o Mux processa, consulta a cada 7 s (o webhook pode ainda não ter chegado).
   const check=()=>poll=setTimeout(async()=>{
    try{
     const r=(await api.get(BASE+'/'+c.id+'/video')).data
     if(draft!==c||tab!==3||root.hidden)return
     if(r.status===c.video.status)return check()
     c.video={...c.video,...r};editor();notice.textContent='Vídeo: '+(A.situacaoVideo[r.status]||r.status)
    }catch{check()}
   },7000)
   if(['aguardando_upload','processando'].includes(v.status))check()
  }
  async function people(area){
   const wait=state(area,'Carregando presenças…')
   try{
    const all=[]
    for(let page=1;page<=50;page++){
     const r=await api.get(BASE+'/'+c.id+'/presencas?per_page=100&page='+page)
     all.push(...r.data);if(!r.meta||page>=r.meta.last_page)break
    }
    wait.textContent=all.length?all.length+(all.length===1?' presença confirmada.':' presenças confirmadas.'):'Nenhuma presença confirmada.'
    if(!all.length)return
    btn(area,'Exportar CSV',()=>{
     const text=A.csv([['Nome','E-mail','Número','Confirmada em'],...all.map(m=>[m.nome,m.email,m.numero,m.confirmadaEm?new Date(m.confirmadaEm).toLocaleString('pt-BR'):''])])
     const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv'}));a.download='presencas-'+c.id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    })
    for(const m of all){
     const row=box(area,'item');add(row,'b',m.nome);add(row,'small',m.email)
    }
   }catch(e){wait.role='alert';wait.className='error';wait.textContent=e.message}
  }
  async function questions(area){
   const wait=state(area,'Carregando dúvidas…')
   try{
    const r=await api.get(BASE+'/'+c.id+'/duvidas?per_page=100')
    wait.textContent=r.data.length?'':'Nenhuma dúvida enviada.'
    for(const q of r.data){
     const item=add(area,'article',null,'item')
     add(item,'b',(q.associada?.nome||'Associada')+(q.associada?.numero?' · '+aspieSessao.numeroFormatado(q.associada.numero):''))
     add(item,'small',new Date(q.criadaEm).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}))
     add(item,'p',q.texto)
     if(q.resposta){add(item,'small','Resposta'+(q.respondidaPor?' de '+q.respondidaPor:'')+':');add(item,'p',q.resposta);continue}
     if(!canEdit)continue
     const form=add(item,'form'),label=add(form,'label','Responder'),text=add(label,'textarea')
     text.maxLength=2000;text.rows=3;text.required=true;text.name='resposta'
     const send=add(form,'button','Enviar resposta','pill');send.type='submit'
     const msg=state(form,'',true)
     form.onsubmit=async e=>{
      e.preventDefault()
      if(!text.value.trim())return text.focus()
      send.disabled=true
      try{
       await api.post(BASE+'/'+c.id+'/duvidas/'+q.id+'/resposta',{resposta:text.value.trim()})
       c.duvidasPendentes=Math.max(0,(c.duvidasPendentes||0)-1)
       const i=lessons.findIndex(x=>x.id===c.id);if(i>=0)lessons[i]={...lessons[i],duvidasPendentes:c.duvidasPendentes}
       dispatchEvent(new Event('resposta-na-aula'))
       editor();notice.textContent='Resposta enviada.'
      }catch(err){msg.textContent=err.message;send.disabled=false}
     }
    }
   }catch(e){wait.role='alert';wait.className='error';wait.textContent=e.message}
  }
  if(tab===0){
   const general=block()
   field(general,'Título','title','text','Nome da aula')
   const people=box(general,'twoFields')
   field(people,'Palestrante','name')
   select(add(people,'label','Categoria'),'Categoria',unique([...categories,c.cat]),c.cat,v=>{c.cat=v;refresh()})
   const dates=box(general,'timeFields')
   const d=add(add(dates,'label','Data'),'input'),h=add(add(dates,'label','Início (Brasília)'),'input')
   d.type='date';h.type='time'
   d.value=c.start?.slice(0,10)||'';h.value=c.start?.slice(11,16)||'19:30'
   d.oninput=h.oninput=()=>{c.start=d.value&&h.value?d.value+'T'+h.value+':00-03:00':'';refresh()}
   const minutes=field(dates,'Duração (min)','minutes','number');minutes.min=1;minutes.max=1440
   field(general,'Link da aula ao vivo','url','url','https://zoom.us/j/… ou outro link de reunião')
   add(general,'small','Ao publicar, a aula entra no calendário. O link da sala só aparece para associadas em dia.')
   field(general,'Descrição','desc','textarea','O que o associado vai aprender?')
   // Novas aulas usam o público padrão. Não ampliar o público de uma aula já restrita.
   if(c.publico&&c.publico!=='todos')add(general,'small','Público preservado nesta aula · '+A.publicos[c.publico])
  }else if(tab===3){
   const rec=block('Gravação')
   const choices=box(rec,'bar')
   const mode=c.mode||(c.video?.emUso?'file':'link')
   for(const [id,text] of [['file','Enviar vídeo'],['link','Link do Zoom']]){
    const control=btn(choices,text,()=>{c.mode=id;dirty=true;editor()})
    control.setAttribute('aria-pressed',mode===id)
   }
   if(mode==='file')video(rec)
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
   const uploaded=!/^\.\.\/assets\//.test(c.img||'')&&!!c.img
   if(canEdit){
    const upload=coverPicker(header)
    btn(header,'＋ Enviar imagem',()=>upload.click())
    if(uploaded&&!c.pendingCover)btn(header,'Remover capa enviada',()=>{
     c.pendingCover={url:'../assets/aspie.webp'}
     dirty=true;editor()
    },'link')
    if(c.pendingCover)btn(header,'Cancelar seleção',()=>{clearCover(c);editor()},'link')
   }
   add(about,'small','Ideal 16:9 · 1600 × 900 px · JPG, PNG ou WebP até 5 MB. A capa selecionada será enviada ao salvar ou publicar.')
   const list=box(about,'covers')
   for(const src of new Set([...(c.pendingCover?[c.pendingCover.url]:[]),...(uploaded?[c.img]:[]),...covers,...lessons.map(x=>x.img).filter(s=>/^\.\.\/assets\//.test(s||''))])){
    const item=btn(list,'',()=>{
     if((c.pendingCover?.url||c.img)===src||!canEdit)return
     if(c.pendingCover&&src===c.img){clearCover(c);editor();return}
     clearCover(c)
     if(uploaded)c.pendingCover={url:src}
     else c.img=src
     dirty=true;editor()
    },'coverChoice')
    const img=add(item,'img');img.loading='lazy';img.src=src;img.alt='Capa '+list.children.length
    item.setAttribute('aria-pressed',(c.pendingCover?.url||c.img)===src)
   }
   if(canEdit){
    const line=box(about,'coverHeading')
    add(line,'h3','Biblioteca de capas')
    const input=add(line,'input')
    input.type='file';input.hidden=true;input.multiple=true;input.accept='image/jpeg,image/png,image/webp'
    btn(line,'＋ Adicionar imagens',()=>input.click())
    const status=add(about,'small','As imagens ficam no servidor e aparecem para toda a diretoria com acesso às aulas.','coverNotice')
    status.role='status'
    const grid=box(about,'covers')
    // acao: envio ou exclusão; falhe ou não, a lista é lida de novo (o link assinado de cada imagem vence em 60 min).
    async function draw(acao){
     if(acao)try{await acao()}catch(e){status.textContent=why(e)}
     try{
      const images=await biblioteca.listar()
      if(!grid.isConnected)return
      grid.replaceChildren()
      if(!images.length)add(grid,'p','Nenhuma imagem na biblioteca.','empty')
      for(const image of images){
       const cell=box(grid,'')
       const pick=btn(cell,'',async()=>{
        if(busy)return
        status.textContent='Abrindo a imagem…'
        let file
        try{file=await biblioteca.arquivo(image)}catch(e){await draw();status.textContent=why(e);return}
        // Durante o download a diretora pode ter saído da aula ou começado a salvar.
        if(busy||!grid.isConnected)return
        stageCover(file)
        // O editor foi redesenhado: o foco vai para a capa escolhida, que anuncia o estado.
        root.querySelector('.coverChoice[aria-pressed=true]')?.focus()
       },'coverChoice')
       pick.ariaLabel='Usar como capa: '+image.name
       const img=add(pick,'img');img.alt='';img.loading='lazy';img.src=image.url
       btn(cell,'Excluir',()=>{
        if(!confirm('Excluir esta imagem da biblioteca para toda a diretoria? A capa das aulas que já a usam continua.'))return
        const vizinha=cell.nextElementSibling?.querySelector('.coverChoice')?.ariaLabel
        draw(async()=>{
         await biblioteca.excluir(image.id)
         status.textContent='Imagem excluída.'
        }).then(()=>(Array.from(grid.querySelectorAll('.coverChoice')).find(b=>b.ariaLabel===vizinha)||grid.querySelector('.coverChoice')||line.querySelector('button'))?.focus())
       },'link').ariaLabel='Excluir '+image.name
      }
     }catch(e){status.textContent='Biblioteca indisponível: '+why(e)}
    }
    input.onchange=()=>{
     const files=Array.from(input.files);input.value=''
     if(!files.length)return
     if(files.length>10)return alert('Envie até 10 imagens por vez.')
     if(files.some(f=>!f.size||f.size>5*1024*1024||!input.accept.split(',').includes(f.type)))return alert('Selecione imagens JPG, PNG ou WebP de até 5 MB cada.')
     status.textContent='Enviando imagens…'
     draw(async()=>{await biblioteca.enviar(files);status.textContent='Imagens adicionadas. Selecione uma para usar como capa.'})
    }
    draw()
   }
  }else if(tab===2)materials()
  else if(!c.id)add(block(tab===4?'Presenças confirmadas':'Dúvidas'),'p','Salve a aula para acompanhar.')
  else if(tab===4)people(block('Presenças confirmadas'))
  else questions(block('Dúvidas das associadas'))
  if(!canEdit&&tab<4)left.inert=true
  preview(scene)
  const publish=add(right,'section'),bar=box(publish,'row')
  add(bar,'h2','Publicação');add(bar,'span',c.published?(c.alteracoesNaoPublicadas?'Publicada · alterações não publicadas':'Publicada'):'Rascunho','flagStatus '+(c.published?'s0':'s4'))
  add(publish,'h3','Enviar notificações por')
  const alerts=['Plataforma','E-mail','WhatsApp'].map((label,i)=>toggle(publish,label,!!c.alerts?.[i],v=>{c.alerts=[...(c.alerts||[false,false,false])];c.alerts[i]=v}))
  if(!canEdit)alerts.forEach(a=>a.disabled=true)
  add(publish,'small','O aviso sai uma vez, na primeira publicação com algum canal marcado, e só pelos canais que a associada deixou ligados.')
  const dock=box(root,'lessonDock')
  const error=add(dock,'small','','error');error.role='alert'
  const actions=box(dock,'bar saveRow')
  function fail(text){error.textContent=text;error.scrollIntoView({block:'nearest'})}
  async function save(publicar){
   if(busy)return fail('Aguarde o envio em andamento terminar.')
   const item=A.paraApi(c,publicar)
   const problem=A.conferir(item,publicar===true)
   if(problem)return fail(problem)
   if(publicar===false&&!confirm('Retirar esta aula da área dos associados e salvar como rascunho?'))return
   // Só os campos ficam inertes: o foco continua no botão do rodapé e o aviso segue audível.
   const locked=[left,right].filter(z=>!z.inert)
   busy=true;locked.forEach(z=>z.inert=true);root.setAttribute('aria-busy','true');error.textContent='';notice.textContent='Salvando…'
   try{
    const isNew=!c.id
    // Cria um único rascunho e só publica depois de receber a capa.
    let r
    if(c.pendingCover||c.pendingFiles?.length){
     if(isNew){
      r=keep((await api.post(BASE,A.paraApi(c))).data)
      if(c!==draft||location.hash!==previous)return
      c.id=r.id
      previous='#'+path(c.id);history.replaceState(null,'',previous)
     }
     // Uma nova tentativa reaproveita o ID e só envia os arquivos pendentes.
     for(const kind of ['capa','materiais']){
      const cover=kind==='capa'
      if(cover ? !c.pendingCover : !c.pendingFiles?.length)continue
      if(cover&&!c.pendingCover.file){
       const src=c.pendingCover.url
       // Salva a escolha local antes de retirar o arquivo que tem prioridade no servidor.
       await api.put(BASE+'/'+c.id,A.paraApi({...c,img:src}))
       if(c!==draft||location.hash!==previous)return
       r=keep((await api.delete(BASE+'/'+c.id+'/capa')).data)
       if(c!==draft||location.hash!==previous)return
       c.img=src;clearCover(c)
       continue
      }
      const data=new FormData()
      if(cover)data.append('arquivo',c.pendingCover.file)
      else c.pendingFiles.forEach(file=>data.append('arquivos[]',file))
      notice.textContent='Enviando '+kind+'…'
      try{r=await send(kind,data)}
      catch(e){
       if(c!==draft||location.hash!==previous)return
       editor()
       root.querySelector('.lessonDock .error').textContent='Falha ao enviar '+kind+'. Tente salvar novamente. '+why(e)
       return
      }
      if(c!==draft||location.hash!==previous)return
      if(cover){media(r);clearCover(c)}
      else{c.files=r.files;delete c.pendingFiles}
     }
     if(!isNew||publicar){
      try{r=keep((await api.put(BASE+'/'+c.id,A.paraApi(c,publicar))).data)}
      catch(e){
       if(c!==draft||location.hash!==previous)return
       editor();root.querySelector('.lessonDock .error').textContent='Arquivos enviados. Tente salvar os dados da aula novamente. '+why(e);return
      }
     }
    }else r=keep((await(isNew?api.post(BASE,item):api.put(BASE+'/'+c.id,item))).data)
    if(c!==draft||location.hash!==previous)return
    dirty=false
    if(isNew&&!publicar){
     previous='#'+path(r.id)
     if(location.hash===previous)editor()
     else location.hash=path(r.id)
     return
    }
    filter=r.published?0:4;criteria={};query='';location.hash=path()
   }catch(e){fail(e.message)}
   finally{busy=false;locked.forEach(z=>z.inert=false);root.removeAttribute('aria-busy')}
  }
  if(!canEdit){add(actions,'small','Seu cargo pode consultar as aulas, mas não alterar.');return}
  btn(actions,c.published?'Despublicar':'Salvar rascunho',()=>save(c.published?false:undefined))
  btn(actions,c.published?'Salvar alterações':'Publicar aula',()=>save(true),'solid')
 }
 // Home e calendário usam as aulas publicadas: carrega já na abertura do painel.
 if(canSee)ensure().catch(()=>{})
 else catalogoAulas.splice(0)
 route()
}
