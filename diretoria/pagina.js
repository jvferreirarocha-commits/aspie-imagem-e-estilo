function setupSiteEditor({$,show,modal,content}){
 const C=siteContent,root=$('#siteEditor'),nav=$('#siteNav'),A=aspieApi,K=aspieConteudoPainel,base='/api/diretoria/site'
 const groups={
  sobre:['Pares de fotos','par de fotos',{photo:'Foto maior',second:'Foto menor'},2],
  eventos:['Fotos do carrossel','foto',{photo:'Foto'},2],
  time:['Integrantes','integrante',{photo:'Retrato',name:'Nome',role:'Cargo',bio:'Biografia'},1],
  beneficios:['Benefícios','benefício',{photo:'Imagem',title:'Título',extra:'Destaque',text:'Descrição'},5],
  trajetoria:['Encontros','encontro',{photo:'Imagem',title:'Título',date:'Data',place:'Cidade ou local'},2],
  feedbacks:['Depoimentos','depoimento',{photo:'Retrato',name:'Nome',text:'Depoimento'},2],
  faq:['Perguntas','pergunta',{question:'Pergunta',answer:'Resposta'},1]
 }
 const icons={eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',up:'M6 14l6-6 6 6',down:'M6 10l6 6 6-6',edit:'M4 16 16 4l4 4L8 20H4ZM14 6l4 4',remove:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',plus:'M12 5v14M5 12h14'}
 const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
 const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
 const btn=(label,cls='',icon='')=>`<button type="button" class="pgbtn ${cls}">${icon?svg(icon):''}${label}</button>`
 const src=img=>'/'+img.getAttribute(img.tagName==='VIDEO'?'poster':'src').replace(/^(?:\.\.?\/|\/)+/,'')
 const keys=Object.keys(C.schema)
 let originals,live,draft,selected='capa',tab=0
 async function load(){
  const [home,plans]=await Promise.all(['../','../planos/'].map(async path=>{
   const response=await fetch(path)
   if(!response.ok)throw Error()
   const template=document.createElement('template');template.innerHTML=await response.text()
   return template.content
  }))
  const defaults={}
  for(const [id,[,,selectors,,photo]] of Object.entries(C.schema)){
   const doc=C.isPlan(id)?plans:home
   const fields=selectors.map((s,i)=>{
    if(id==='faq')return siteOriginal.copy['pt-BR'][0][i]
    if(id==='planos'&&i===2)return 'Conheça as modalidades, os valores e as certificações da ASPIE. Confira os requisitos e as etapas para se associar.'
    const el=doc.querySelector(s)
    return (s==='h1'?el.firstChild:el).textContent.trim()
   })
   defaults[id]={fields}
   if(photo)defaults[id].photo=src(doc.querySelector(photo))
   if(C.originals[id])defaults[id].items=C.originals[id]
  }
  const images=s=>Array.from(home.querySelectorAll(s),src)
  const small=images('.gallery .pequena img')
  defaults.sobre.items=images('.gallery .grande img').map((photo,i)=>({photo,second:small[i]}))
  defaults.eventos.items=images('.event-set img').map(photo=>({photo}))
  defaults.feedbacks.items=Array.from(home.querySelectorAll('.ao-item'),el=>({photo:src(el.querySelector('img')),name:el.querySelector('figcaption').textContent.trim(),text:el.querySelector('blockquote').textContent.trim()}))
  return defaults
 }
 const get=id=>draft[id]||originals[id]
 const changed=()=>keys.filter(id=>JSON.stringify(live[id]||originals[id])!==JSON.stringify(get(id)))
 // Guarda a seção que a API devolveu (rascunho nulo = texto original do HTML).
 function keep(s){
  const next={...draft};if(s.rascunho)next[s.secao]=s.rascunho;else delete next[s.secao];draft=next
  if(s.publicado!==undefined){const l={...live};if(s.publicado)l[s.secao]=s.publicado;else delete l[s.secao];live=l}
 }
 function say(text){const el=root.querySelector('.pgstatus');if(el)el.textContent=text}
 // Depois de redesenhar, o foco vai para o status da seção (com diálogo aberto, só depois que ele fechar).
 function focusStatus(){if(!modal.open)K.focar(root.querySelector('.pgstatus'))}
 // Salva o rascunho da seção na API. Devolve true ou a mensagem de erro.
 async function save(id,next){
  say('Salvando…')
  try{
   const r=await A.put(base+'/secoes/'+id,{conteudo:JSON.stringify(next)===JSON.stringify(originals[id])?null:next})
   keep(r.data);draw();focusStatus();return true
  }catch(err){say(err.message);return err.message}
 }
 function leaveForm(){
  return !root.querySelector('form[data-dirty]')||confirm('Descartar a edição ainda não salva?')
 }
 function select(id){if(!leaveForm())return;selected=id;tab=groups[id]?1:0;draw();$('main').scrollTop=0;K.focar(root.querySelector('[data-section][aria-pressed=true]'))}
 function route(){
  const active=location.hash==='#pagina'
  root.hidden=!active
  if(!active){nav.removeAttribute('aria-current');root.replaceChildren();return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Página do site | ASPIE'
  if(!originals)K.estado(root,'Carregando conteúdo do site…')
  Promise.all([originals||load(),A.get(base+'/secoes')]).then(([value,r])=>{
   originals=value;({live,draft}=K.secoes(r.data))
   if(!root.hidden)draw()
  }).catch(err=>K.estado(root,'Não foi possível carregar as seções. '+(err instanceof A.ApiErro?err.message:'Recarregue a página.'),route,'pgbtn'))
 }
 function draw(){
  const id=selected,[name,,,labels,photo]=C.schema[id],pending=changed(),x=get(id),group=groups[id]
  const menu=plan=>keys.filter(k=>C.isPlan(k)===plan).map(k=>`<button type="button" data-section="${k}" aria-pressed="${k===id}"${pending.includes(k)?` aria-label="${C.schema[k][0]}, alterada"`:''}>${C.schema[k][0]}${pending.includes(k)?'<i aria-hidden="true"></i>':''}<span aria-hidden="true">›</span></button>`).join('')
  root.innerHTML=`<div class="pghead"><div><div class="label">Conteúdo institucional</div><h2>Página do site</h2></div>
   <div class="pgtools">${btn('Pré-visualizar','preview','eye')}${btn('Publicar alterações'+(pending.length?' · '+pending.length:''),'publish blue')}</div></div>
   <div class="pggrid"><div class="pgnav"><div class="label">Página inicial</div>${menu(false)}<div class="label">Planos</div>${menu(true)}</div>
   <div class="pgwork"><section><div class="pghead"><h2>${name}</h2><small class="pgstatus" role="status">${pending.includes(id)?'Rascunho salvo':'No site'}</small></div>
   <div class="pgtabs">${labels.length?btn(photo?'Textos e imagem':'Textos','fields'):''}${group?btn(group[0]+' · '+x.items.length,'collection'):''}</div><div id="pgbody"></div>
   </section><div class="pgfoot"><small>${svg('lock')} Layout protegido · Edição em português</small>${pending.includes(id)?btn('Descartar alterações desta seção','discard'):''}</div></div></div>`
  root.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>select(b.dataset.section))
  const selectedButton=root.querySelector('[data-section][aria-pressed=true]')
  if(selectedButton.parentElement.scrollWidth>selectedButton.parentElement.clientWidth)selectedButton.parentElement.scrollLeft=selectedButton.offsetLeft-16
  root.querySelector('.publish').disabled=!pending.length
  root.querySelector('.publish').onclick=()=>publish(pending)
  root.querySelector('.preview').onclick=async()=>{
   const f=root.querySelector('form')
   // "Salvar e visualizar": a prévia só abre depois que o rascunho foi salvo.
   if(f?.dataset.dirty){f.saving=null;f.requestSubmit();if(!f.saving||await f.saving!==true)return}
   preview()
  }
  if(root.querySelector('.discard'))root.querySelector('.discard').onclick=async()=>{
   if(!confirm('Descartar o rascunho de '+name+'?'))return
   // Seção nunca salva na API (só difere do HTML no painel) não tem rascunho para descartar.
   if(!draft[id])return save(id,live[id]||originals[id])
   say('Descartando…')
   try{keep((await A.delete(base+'/secoes/'+id+'/rascunho')).data);draw()}catch(err){say(err.message)}
   focusStatus()
  }
  root.querySelectorAll('.pgtabs button').forEach(b=>{
   const i=Number(b.classList.contains('collection'));b.setAttribute('aria-pressed',tab===i);b.onclick=()=>{if(leaveForm()){tab=i;draw();K.focar(root.querySelector('.pgtabs [aria-pressed=true]'))}}
  })
  if(tab&&group)list(id,x,group)
  else{
   const fields={}
   if(photo)fields.photo=photo.endsWith('video')?'Capa do vídeo':'Imagem da seção'
   labels.forEach((l,i)=>fields['f'+i]=l)
   form($('#pgbody'),fields,{photo:x.photo,...Object.fromEntries(x.fields.map((v,i)=>['f'+i,v]))},v=>save(id,{...x,...(photo?{photo:v.photo}:{}),fields:labels.map((_,i)=>v['f'+i])}),false)
  }
 }
 function publish(ids){
  show('Publicar alterações?')
  content.innerHTML='<p>'+ids.map(k=>C.schema[k][0]).join(' · ')+'</p><p>As alterações valem para todos os visitantes do site assim que forem publicadas.</p><p role="status"></p>'+btn('Publicar no site','blue')
  const go=content.querySelector('button'),msg=content.querySelector('[role=status]')
  go.onclick=async()=>{
   go.disabled=true;msg.textContent='Publicando…'
   try{(await A.post(base+'/publicar',{secoes:ids})).data.forEach(keep);modal.close();draw();say('Publicado no site.');focusStatus()}
   catch(err){msg.textContent=err.message;go.disabled=false}
  }
 }
 async function preview(){
  // A prévia (iframe) não mostra erro: confere antes, pelo cliente da API (401 leva ao login), para não exibir o publicado como se fosse o rascunho.
  // shortcut: a prévia é buscada duas vezes (aqui e no iframe); tirar quando conteudo.js avisar o erro dentro da prévia.
  try{await A.get(base+'/previa')}catch(err){say('Não foi possível abrir a prévia. '+err.message);focusStatus();return}
  const dlg=document.createElement('dialog');dlg.className='pgpreview'
  dlg.innerHTML='<div class="pghead"><b>Prévia · '+C.schema[selected][0]+'</b><div class="pgtools">'+btn('Computador','wide')+btn('Celular','phone')+btn('Fechar ×','blue')+'</div></div><iframe title="Prévia do site"></iframe>'
  document.body.append(dlg)
  const frame=dlg.querySelector('iframe')
  frame.src=(C.isPlan(selected)?'../planos/':'../')+'?previa#'+selected
  dlg.querySelector('.wide').onclick=()=>frame.style.width='100%'
  dlg.querySelector('.phone').onclick=()=>frame.style.width='390px'
  dlg.querySelector('.blue').onclick=()=>dlg.close()
  dlg.onclose=()=>dlg.remove();dlg.showModal()
 }
 function list(id,x,[title,noun,fields,min]){
  const box=$('#pgbody'),items=x.items
  const action=(key,label,disabled)=>`<button type="button" data-do="${key}" title="${label}" aria-label="${label}" ${disabled?'disabled':''}>${svg(key)}</button>`
  box.innerHTML='<div class="pghead"><small>Ordem de exibição</small>'+btn('Adicionar '+noun,'add blue','plus')+'</div>'+items.map((item,i)=>{
   const label=item.name||item.title||item.question||((id==='sobre'?'Par de fotos ':'Foto ')+String(i+1).padStart(2,'0'))
   return `<div class="pgitem"><button class="pgopen">${item.photo?'<img alt="">':''}${item.second?'<img alt="">':''}<span><b>${esc(label)}</b><small>${esc(item.role||item.place||item.extra||item.text||item.answer||'')}</small></span></button>
   <div class="pgtools">${action('up','Mover para cima',!i)}${action('down','Mover para baixo',i===items.length-1)}${action('edit','Editar '+noun,false)}${action('remove',items.length<=min?'Mínimo de '+min+' itens':'Remover '+noun,items.length<=min)}</div></div>`
  }).join('')
  function edit(i){
   const newItem=i===items.length
   show((newItem?'Adicionar ':'Editar ')+noun)
   form(content,fields,items[i]||{},v=>{
    const next=items.slice();next[i]={...items[i],...v}
    return save(id,{...x,items:next})
   },true)
  }
  box.querySelector('.add').onclick=()=>edit(items.length)
  box.querySelectorAll('.pgitem').forEach((el,i)=>{
   el.querySelectorAll('img').forEach((img,j)=>C.image(img,j?items[i].second:items[i].photo))
   el.querySelector('.pgopen').onclick=()=>edit(i)
   el.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.do,next=items.slice()
    if(k==='edit')return edit(i)
    if(k==='remove'){
     if(items.length<=min||!confirm('Remover “'+el.querySelector('b').textContent+'” do rascunho?'))return
     next.splice(i,1)
    }else{
     const j=k==='up'?i-1:i+1
     ;[next[i],next[j]]=[next[j],next[i]]
    }
    save(id,{...x,items:next})
   })
  })
 }
 async function upload(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error()
  const bitmap=await createImageBitmap(file)
  const canvas=document.createElement('canvas'),scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
  if(!blob)throw Error()
  return (await K.enviar(A,base+'/fotos','foto',new File([blob],'foto.webp',{type:'image/webp'}))).data.url
 }
 function library(pick){
  const dlg=document.createElement('dialog');dlg.className='pgphotos'
  const all=new Map()
  for(const key of keys)for(const x of [get(key),originals[key]]){
   for(const item of [x,...(x.items||[])])for(const id of [item.photo,item.second])if(id&&!all.has(id))all.set(id,C.schema[key][0])
  }
  dlg.innerHTML='<div class="pghead"><h2>Fotos do site</h2>'+btn('Fechar ×')+'</div><select aria-label="Filtrar por seção"><option value="">Todas as seções</option>'+[...new Set(all.values())].map(name=>'<option>'+name+'</option>').join('')+'</select><div class="pgphotoset"></div>'
  const grid=dlg.querySelector('.pgphotoset'),select=dlg.querySelector('select')
  function fill(){
   grid.replaceChildren()
   for(const [id,name] of all){
    if(select.value&&select.value!==name)continue
    const b=document.createElement('button'),img=new Image()
    img.alt=name+' · '+(grid.children.length+1);img.loading='lazy';C.image(img,id)
    b.append(img);grid.append(b);b.onclick=()=>{pick(id);dlg.close()}
   }
  }
  select.onchange=fill
  dlg.querySelector('button').onclick=()=>dlg.close()
  dlg.onclose=()=>dlg.remove();document.body.append(dlg);fill();dlg.showModal()
 }
 function form(parent,fields,values,commit,dialog){
  const images=['photo','second'],v={...values}
  const markup=Object.entries(fields).map(([k,label])=>{
   if(images.includes(k))return `<div class="pgupload"><img alt="" ${v[k]?'':'hidden'}><div><b>${label}</b><small>JPG, PNG ou WebP · até 15 MB</small><label class="pgbtn">${v[k]?'Trocar imagem':'Escolher imagem'}<input data-photo="${k}" type="file" accept="image/jpeg,image/png,image/webp"></label>${btn('Fotos do site','library')}</div></div>`
   const max=Math.max((v[k]||'').length,({bio:460,name:55,role:85,answer:600,question:140,place:50,title:65,extra:28,text:330})[k]||(/Descrição|Introdução|Apresentação|Estudante|Efetivo|Afiliado|Honorário/.test(label)?450:label.startsWith('Botão')?30:65))
   const attr='required name="'+k+'" maxlength="'+max+'"'
   return '<label>'+label+(max>=120?'<textarea rows="4" '+attr+'>'+esc(v[k])+'</textarea>':'<input '+attr+' type="'+(k==='date'?'date':'text')+'" value="'+esc(v[k])+'">')+'</label>'
  }).join('')
  parent.innerHTML='<form class="pgform">'+markup+'<small role="status"></small><div class="pgtools">'+btn('Cancelar','cancel')+'<button class="pgbtn blue" type="submit">Salvar rascunho</button></div></form>'
  const f=parent.querySelector('form'),submit=f.querySelector('[type=submit]'),msg=f.querySelector('[role=status]')
  function dirty(){
   if(dialog)return
   f.dataset.dirty='1'
   root.querySelector('.pgstatus').textContent='Alterações não salvas'
   root.querySelector('.publish').disabled=true
   root.querySelector('.preview').lastChild.nodeValue='Salvar e visualizar'
  }
  f.oninput=dirty
  f.querySelector('.cancel').onclick=()=>dialog?modal.close():draw()
  f.querySelectorAll('[data-photo]').forEach(input=>{
   const k=input.dataset.photo,img=input.closest('.pgupload').querySelector('img')
   C.image(img,v[k])
   input.closest('.pgupload').querySelector('.library').onclick=()=>library(id=>{
    v[k]=id;C.image(img,id);img.hidden=false;dirty();msg.textContent='Imagem selecionada. Salve o rascunho.'
   })
   input.onchange=async()=>{
    if(!input.files.length)return
    f.querySelectorAll('input[type=file]').forEach(x=>x.disabled=true);submit.disabled=true;msg.textContent='Preparando imagem…'
    try{v[k]=await upload(input.files[0]);dirty();C.image(img,v[k]);img.hidden=false;msg.textContent='Imagem pronta. Salve o rascunho.'}
    catch(err){msg.textContent=err instanceof A.ApiErro?err.message:'Não foi possível carregar a imagem. Confira o formato e o tamanho.'}
    finally{input.value='';f.querySelectorAll('input[type=file]').forEach(x=>x.disabled=false);submit.disabled=false}
   }
  })
  f.onsubmit=e=>{
   e.preventDefault()
   if(submit.disabled)return
   for(const k of Object.keys(fields)){
    if(!images.includes(k))v[k]=f.elements[k].value.trim()
    if(!v[k]){msg.textContent='Preencha o campo '+fields[k]+'.';return}
   }
   submit.disabled=true
   f.saving=commit(v).then(ok=>{submit.disabled=false;if(ok!==true)msg.textContent=ok;else if(dialog){modal.close();focusStatus()}return ok})
  }
 }
 addEventListener('hashchange',route);route()
}
