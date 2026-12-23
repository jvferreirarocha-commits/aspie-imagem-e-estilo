function setupNewsBoard({$,state,save}){
 const root=$('#newsBoard'),nav=$('#newsLink'),N=aspieNews,reader=N.reader(),A=aspieApi,K=aspieConteudoPainel,base='/api/diretoria/novidades'
 const q=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const kinds=['Comunicados','Artigos','Materiais e atas','Rascunhos']
 const blank=()=>({title:'',body:''})
 const fresh=()=>({pt:blank(),es:blank(),en:blank(),kind:tab===3?0:tab,files:[],photo:null,video:'',notify:true,pin:false,paid:false})
 // Prévia e leitura usam o endereço da imagem; o rascunho guarda o arquivo ({id, name, size, url}).
 const view=p=>({...p,photo:p.photo?.url||''})
 const btn=(id,label,style='')=>`<button class="nbBtn ${style}" type="button" data-nb="${id}">${label}</button>`
 const on=(id,fn)=>{const b=q('[data-nb="'+id+'"]');if(b)b.onclick=fn}
 const status=r=>r?.live?r.draft?'Em edição':'Publicado':'Rascunho'
 let data,x,tab=0,term='',lang='pt',dirty=false,busy=false,token=0,legacy
 function leave(){return !busy&&(!dirty||confirm('Descartar as alterações ainda não salvas?'))}
 function mark(){dirty=true;q('#nbStatus').textContent='Alterações não salvas';preview()}
 function preview(){
  const panel=q('#nbSample')
  panel.replaceChildren()
  N.card(panel,view(x),lang,()=>reader.show(view(x),lang))
  panel.querySelector(".nwArrow")?.remove()
 }
 function filtered(){
  return data.rows.filter(r=>tab===3?r.draft:(r.draft||r.live).kind===tab)
   .filter(r=>{const p=r.draft||r.live;return N.normalize(['pt','es','en'].flatMap(l=>[p[l].title,p[l].body]).join(' ')).includes(N.normalize(term))})
   .sort((a,b)=>b.updated-a.updated)
 }
 function list(){
  const box=q('#nbList')
  box.replaceChildren()
  for(const r of filtered()){
   const p=r.draft||r.live
   const b=N.el(box,'button')
   b.type='button';b.setAttribute('aria-pressed',r.id===x.id)
   N.el(b,'strong','',p.pt.title||'Sem título')
   N.el(b,'small','',N.labels.pt[p.kind]+' · '+N.date({published:r.updated},'pt'))
   N.el(b,'span',r.live?'nbPublished':'',status(r)+(r.live?.pin?' · Fixado':''))
   b.onclick=()=>{select(r);K.focar(q('#nbList [aria-pressed=true]'))}
  }
  if(!box.children.length)N.el(box,'p','',term?'Nenhum resultado.':tab===3?'Nenhum rascunho.':'Ainda não há publicações nesta categoria.')
 }
 function say(text){const el=q('#nbStatus');if(el)el.textContent=text}
 async function persist(kind){
  if(busy)return
  busy=true;root.inert=true;say('Salvando…')
  let saved=false,error
  try{
   if(kind!=='delete'&&(kind==='draft'||dirty||!x.id)){await saveDraft();saved=true}
   if(kind==='publish')await A.post(base+'/'+x.id+'/publicar')
   if(kind==='hide')await A.post(base+'/'+x.id+'/despublicar')
   if(kind==='delete'&&x.id)await A.delete(base+'/'+x.id)
  }catch(err){error=err}
  finally{busy=false;root.inert=false}
  if(error&&!saved){say(error.message);if(error.errors?.['pt.title']||error.errors?.['pt.body'])q('[data-nb=pt]')?.click();K.focar(q('#nbStatus'));return}
  dirty=false;term=''
  const id=kind==='delete'&&!error?null:x.id
  await reload(id,error?(kind==='publish'&&saved?'Rascunho salvo, mas não publicado. ':'')+error.message:{draft:'Rascunho salvo.',publish:'Publicado na Home.',hide:'Retirado da Home.',delete:'Rascunho excluído.'}[kind])
 }
 async function saveDraft(){
  const body=K.novidade(x)
  const r=x.id?await A.put(base+'/'+x.id,body):await A.post(base,body)
  x.id=r.data.id
  if(legacy){state.drafts=state.drafts.filter(d=>d!==legacy);save();legacy=null}
 }
 // Recarrega a lista e abre o registro pedido (ou o primeiro da aba).
 async function reload(id,msg){
  try{data={rows:(await K.todas(A.get,base)).map(K.registro)}}
  catch(err){K.estado(root,'Não foi possível carregar as novidades. '+err.message,route,'nbBtn');return}
  const r=data.rows.find(v=>v.id===id)
  if(r)tab=r.draft?3:r.live.kind
  select(r||filtered()[0],msg)
 }
 function files(){
  const box=q('#nbFiles');box.replaceChildren()
  if(x.photo){
   const line=N.el(box,'div','nbLine')
   N.el(line,'img').src=x.photo.url
   const b=N.el(line,'button','nbBtn danger','Remover imagem')
   b.type='button';b.onclick=()=>{x.photo=null;files();mark()}
  }
  x.files.forEach((file,i)=>{
   const line=N.el(box,'div','nbLine')
   N.el(line,'span','',file.name+' · '+N.size(file))
   const b=N.el(line,'button','nbBtn danger','Remover')
   b.type='button';b.onclick=()=>{x.files.splice(i,1);files();mark()}
  })
 }
 function select(r,msg='',old){
  if(!leave())return
  dirty=false;lang='pt';legacy=old
  x=structuredClone(r?.draft||r?.live||fresh())
  x.id=r?.id
  const republicar=K.jaPublicado(r)
  if(old){x.pt={title:old.first,body:old.second};dirty=true}
  root.scrollTop=0
  root.innerHTML=`<div class="nbSticky"><div class="nbLine nbHead"><div><span class="label">Comunicados da diretoria</span><h2>Novidades</h2></div>${btn('new','＋ Novidade','navy')}</div>
   <div class="nbLine nbFilters"><div class="nbTools">${kinds.map((k,i)=>btn('tab'+i,k+(i===3?' · '+data.rows.filter(v=>v.draft).length:''))).join('')}</div>
   <input type="search" aria-label="Buscar novidades" placeholder="Buscar novidades"></div></div>
   <div class="nbLayout"><div class="nbLeft">
   <section class="nbPreview"><span class="label">Prévia da Home</span><h2>Novidades da ASPIE</h2><div id="nbSample"></div>${btn('preview','Pré-visualizar leitura ↗')}</section><div id="nbList"></div></div>
   <div class="nbRight"><section><div class="nbLine"><div class="nbTools nbLang">${btn('pt','Português')}${btn('es','Español')}${btn('en','English')}</div><span class="nbStatus">${status(r)}</span></div>
   <form id="nbForm"><label>Categoria<select name="kind">${N.labels.pt.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
   <label>Título<input name="headline" maxlength="150" placeholder="Título da novidade"></label>
   <div class="nbEdit"><div class="nbTools nbToolbar">${btn('bold','<b>B</b>')}${btn('italic','<i>I</i>')}${btn('head','Subtítulo')}${btn('list','• Lista')}${btn('link','Link ↗')}</div>
   <textarea name="body" aria-label="Conteúdo" rows="8" maxlength="30000" placeholder="Escreva a mensagem aos associados…"></textarea></div>
   <div class="nbTools"><label class="nbBtn nbUpload">＋ Imagem de destaque<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
   <label class="nbBtn nbUpload">＋ Anexar arquivos<input type="file" multiple name="docs" accept=".pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png,.webp"></label>${btn('video','Vídeo ↗')}</div>
   <div id="nbFiles"></div><label id="nbVideo">Link do vídeo<input name="video" type="url" placeholder="https://…"></label></form></section>
   <section><h2>Publicação</h2>
   <div class="nbSettings"><label>Quem vê na Home<select id="nbAudience"><option>Todos os associados</option><option>Associados em dia</option></select></label>
   <div><label>Fixar no topo<input id="nbPin" type="checkbox" role="switch"></label>
   <label>Avisar no sino<input id="nbNotify" type="checkbox" role="switch"${republicar?' aria-describedby="nbNotifyHint"':''}></label>
   ${republicar?'<small id="nbNotifyHint">Já publicada antes. Marque para avisar de novo, por exemplo se a data mudou.</small>':''}</div></div>
   <small id="nbStatus" role="status"></small>
   <div class="nbLine nbActions"><div>${r?.live?btn('hide','Despublicar','danger'):btn('delete','Excluir rascunho','danger')}</div><div class="nbTools">${btn('draft','Salvar rascunho')}${btn('publish',r?.live?'Publicar alterações':'Publicar','navy')}</div></div></section></div></div>`
  const form=q('#nbForm'),f=form.elements,search=q('[type=search]'),body=f.body
  form.onsubmit=e=>e.preventDefault()
  search.value=term;search.oninput=()=>{term=search.value;list()}
  q('#nbStatus').textContent=msg
  all('.nbFilters button').forEach((b,i)=>{
   b.setAttribute('aria-pressed',i===tab)
   b.onclick=()=>{if(!leave())return;dirty=false;tab=i;term='';select(filtered()[0]);K.focar(q('.nbFilters [aria-pressed=true]'))}
  })
  on('new',()=>{select();if(!dirty)q('[name=headline]').focus()})
  function translate(l){
   lang=l;f.headline.value=x[l].title;body.value=x[l].body
   f.headline.placeholder=l==='pt'?'Título da novidade':'Opcional · usa o título em português'
   body.placeholder=l==='pt'?'Escreva a mensagem aos associados…':'Se ficar em branco, será usado o texto em português.'
   all('.nbLang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.nb===l))
   preview()
  }
  for(const l of ['pt','es','en'])on(l,()=>translate(l))
  f.kind.value=x.kind;f.video.value=x.video;q('#nbVideo').hidden=!x.video
  q('#nbAudience').selectedIndex=+x.paid;q('#nbPin').checked=x.pin;q('#nbNotify').checked=x.notify
  f.headline.oninput=()=>{x[lang].title=f.headline.value.trim();mark()}
  body.oninput=()=>{x[lang].body=body.value;mark()}
  f.kind.onchange=()=>{x.kind=+f.kind.value;mark()}
  f.video.oninput=()=>{x.video=f.video.value.trim();mark()}
  q('#nbAudience').onchange=e=>{x.paid=!!e.target.selectedIndex;mark()}
  q('#nbPin').onchange=e=>{x.pin=e.target.checked;mark()}
  q('#nbNotify').onchange=e=>{x.notify=e.target.checked;mark()}
  on('video',()=>{q('#nbVideo').hidden=false;f.video.focus()})
  on('preview',()=>reader.show(view(x),lang))
  for(const [key,title,prefix,suffix] of [['bold','Negrito','**','**'],['italic','Itálico','_','_'],['head','Subtítulo','## ',''],['list','Lista','- ',''],['link','Link','[',']']]){
   q('[data-nb='+key+']').setAttribute('aria-label',title)
   on(key,()=>{
    const start=body.selectionStart,end=body.selectionEnd
    let text=body.value.slice(start,end)||title,after=suffix,before=prefix
    if(key==='link'){
     const u=prompt('Endereço do link','https://')
     if(!u)return
     if(!N.safe(u))return alert('Informe um endereço HTTPS válido.')
     after+='('+new URL(u).href.replaceAll(')','%29')+')'
    }
    if(!suffix&&start&&body.value[start-1]!=='\n')before='\n'+before
    if(key==='list')text=text.replaceAll('\n','\n- ')
    body.setRangeText(before+text+after,start,end,'end');body.focus()
    body.setSelectionRange(start+before.length,start+before.length+text.length);body.oninput()
   })
  }
  // O arquivo vai para a API na hora; a novidade precisa existir antes (cria o rascunho, se for nova).
  async function attach(list,kind){
   if(busy)return
   busy=true;root.inert=true
   const added=[]
   try{
    if(!x.id){say('Criando o rascunho para receber o arquivo…');await saveDraft()}
    for(const [i,file] of list.entries()){
     say('Enviando '+(i+1)+' de '+list.length+'…')
     const ready=kind==='imagem'?await K.reduzir(file,1600):file
     added.push((await K.enviar(A,base+'/'+x.id+'/arquivos','arquivo',ready,{tipo:kind})).data)
    }
   }catch(err){say((added.length?added.length+' de '+list.length+' enviados. ':'')+(err instanceof A.ApiErro?err.message:'Selecione uma imagem válida em JPG, PNG ou WebP.'))}
   finally{busy=false;root.inert=false;K.focar(q('#nbStatus'))}
   if(!added.length)return
   if(kind==='imagem')x.photo=added[0];else x.files.push(...added)
   files();mark()
   if(added.length===list.length)say('Arquivo enviado. Salve o rascunho ou publique para guardar a novidade.')
  }
  f.photo.onchange=()=>{const file=f.photo.files[0];f.photo.value='';if(file)attach([file],'imagem')}
  f.docs.onchange=()=>{
   const batch=[...f.docs.files];f.docs.value=''
   if(batch.some(v=>!v.size||v.size>10485760||!/[.](pdf|docx|pptx|xlsx|png|webp|jpe?g)$/i.test(v.name)))return alert('Use arquivos PDF, DOCX, PPTX, XLSX, JPG, PNG ou WebP de até 10 MB.')
   if(x.files.length+batch.length>20)return alert('Cada novidade aceita até 20 anexos.')
   attach(batch,'anexo')
  }
  on('draft',()=>persist('draft'))
  on('publish',()=>{
   if(!x.pt.title||!x.pt.body.trim()){translate('pt');return alert('Preencha o título e o conteúdo em português.')}
   if(x.video&&!N.safe(x.video))return alert('Informe um link HTTPS válido para o vídeo.')
   const replacing=x.pin&&data.rows.some(other=>other.id!==x.id&&other.live?.pin)
   if(!confirm('Publicar “'+x.pt.title+'” na Home para '+(x.paid?'associados em dia':'todos os associados')+'?'+(replacing?' O destaque anterior será desafixado.':'')))return
   persist('publish')
  })
  on('hide',()=>{if(confirm('Retirar da Home e guardar como rascunho?'))persist('hide')})
  on('delete',()=>{if(confirm('Excluir o rascunho “'+(x.pt.title||'Sem título')+'”?'))persist('delete')})
  list();translate('pt');files()
  if(msg)K.focar(q('#nbStatus'))
 }
 async function route(){
  const [path,id]=location.hash.split('/'),serial=++token
  root.hidden=path!=='#novidades'
  if(root.hidden){nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Novidades | ASPIE'
  if(id)history.replaceState(null,'','#novidades')
  if(dirty&&(!id||!leave())||busy)return
  if(!data)K.estado(root,'Carregando novidades…')
  try{
   const rows=(await K.todas(A.get,base)).map(K.registro)
   if(serial!==token||busy)return
   data={rows}
  }catch(err){if(serial===token)K.estado(root,'Não foi possível carregar as novidades. '+err.message,route,'nbBtn');return}
  dirty=false
  const target=data.rows.find(r=>String(r.id)===id)
  const old=id?.startsWith('antiga-')&&state.drafts[Number(id.slice(7))]
  if(id){term='';tab=target?.draft?3:target?.live?.kind||0}
  select(id?target:filtered()[0],'',old?.i===0?old:null)
 }
 addEventListener('hashchange',route)
 addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=true}})
 route()
}
