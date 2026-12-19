function setupPress({$}){
 const root=$('#press'),nav=$('#pressLink'),C=aspiePress
 const q=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const E=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const btn=(key,label,style='')=>`<button type="button" class="prBtn ${style}" data-pr="${key}">${label}</button>`
 const action=(key,fn)=>{const b=q('[data-pr="'+key+'"]');if(b)b.onclick=fn}
 const input=(name,label,value,type='text',attrs='')=>`<label>${label}<input name="${name}" type="${type}" value="${E(value)}" maxlength="${type==='url'?1400:130}" ${attrs}></label>`
 const photo=(label)=>`<label class="prBtn prUpload">${label}<input type="file" accept="image/png,image/jpeg,image/webp"></label>`
 const uid=()=>crypto.randomUUID()
 const latest=r=>r.draft||r.live
 const pad=n=>String(n).padStart(2,'0')
 const label=x=>{
  const month=x.month?new Date(x.month+'-01T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}):''
  return 'Edição '+pad(x.number||'—')+(month?' · '+month.charAt(0).toUpperCase()+month.slice(1).replace(' de ',' '):'')
 }
 const valid=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&u.origin!==location.origin}catch{return false}}
 let data,row,x,dirty=false,pending=false,viewer,serial=0
 const leave=()=>!pending&&(!dirty||confirm('Descartar as alterações ainda não salvas?'))
 function change(){dirty=true;q('#prStatus').textContent='Alterações não salvas'}
 function fresh(){
  const num=Math.max(0,...data.rows.flatMap(r=>[+r.live?.number||0,+r.draft?.number||0]))+1
  const d=new Date()
  return {id:uid(),title:'',month:d.getFullYear()+'-'+pad(d.getMonth()+1),number:num,cover:'',articles:[],notify:true}
 }
 function cover(parent,i){
  parent.replaceChildren()
  if(i.cover)viewer.cover(parent,i)
  else parent.innerHTML='<div class="prBlank">ASPIE<small>MAGAZINE</small></div>'
 }
 async function upload(file,max,done){
  if(pending||!file)return
  pending=true
  let image
  try{
   if(!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error()
   image=await createImageBitmap(file)
   const c=document.createElement('canvas'),scale=Math.min(1,max/Math.max(image.width,image.height))
   c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale))
   c.getContext('2d').drawImage(image,0,0,c.width,c.height)
   done(c.toDataURL('image/webp',.9))
  }catch{alert('Escolha uma imagem JPG, PNG ou WebP válida.')}
  finally{image?.close();pending=false}
 }
 async function commit(record,event){
  if(pending)return
  pending=true
  root.querySelector('.prLayout').inert=true
  const next={...data}
  if(x.demo){
   next.samples=C.visible(data).filter(i=>i.id!==x.id)
   if(record)next.samples.push(record.live)
  }else{
   next.rows=data.rows.filter(r=>r.id!==x.id)
   if(record)next.rows.push(record)
   if(record?.live){next.started=true;delete next.samples}
  }
  try{await C.save(next)}
  catch(err){alert(err?.message?.startsWith('A revista')?err.message:'Não foi possível salvar. Verifique o espaço disponível no navegador.');return}
  finally{pending=false;root.querySelector('.prLayout').inert=false}
  data=next;dirty=false
  aspieAdmin.log('Revista',event,x.title||label(x))
  select(record,event==='Publicou edição'?'Edição publicada.':event==='Salvou rascunho'?'Rascunho salvo.':'Acervo atualizado.')
 }
 function select(item,message=''){
  if(!leave())return
  dirty=false
  const list=[...data.rows].sort((a,b)=>C.sort(latest(a),latest(b)))
  if(!data.started)list.push(...C.visible(data).map(live=>({id:live.id,live})))
  row=item||list[0]||{id:uid()}
  if(item?.draft&&!list.some(r=>r.id===item.id))list.unshift(item)
  if(!latest(row)){
   row={draft:fresh()};row.id=row.draft.id
   list.unshift(row)
  }
  x=structuredClone(latest(row))
  const sample=x.demo,stored=data.rows.some(r=>r.id===row.id)
  const newest=C.visible(data)[0]?.id
  const state=r=>latest(r).demo?'Exemplo':!r.live?'Rascunho':r.draft?'Em edição':'Publicado'
  root.innerHTML=`<div class="prLine prHead"><div><span class="label">ASPIE Magazine</span><h2>Revista</h2></div>${btn('new','＋ Nova edição','navy')}</div>
  <div class="prLayout"><div class="prList"></div><div class="prBody">
  <section><div class="prLine"><h2>Dados da edição</h2><div class="prLine"><span class="prChip">${state(row)}</span>${sample||stored?btn('delete','Excluir revista','danger'):''}</div></div>
  <form id="prFields"><fieldset>
  <div class="prInfo"><div class="prCover"></div><div class="prMeta">
  ${input('title','Título',x.title,'text','placeholder="Título da edição"')}
  <div class="prPair">${input('num','Número',x.number,'number','min="1" max="9999"')}${input('month','Mês e ano',x.month,'month')}</div>
  <div class="prLine">${photo(x.cover?'Trocar capa':'Enviar capa')}${sample?btn('copy','Usar como modelo'):''}</div></div></div>
  <label>Resumo<textarea name="summary" rows="3" maxlength="800" placeholder="Apresente os destaques desta edição">${E(x.description)}</textarea></label></fieldset>
  <div class="prUrl">${sample?'<small>Edição de exemplo · Prévia do sumário</small>':input('url','Link da revista animada',x.url,'url','placeholder="https://…/embed/…"')}${btn('test','Testar leitura ↗')}</div>
  </form></section>
  <section><div class="prLine"><h2>Artigos desta edição</h2>${btn('add','＋ Adicionar artigo')}</div><div id="prStories"></div><small class="prTip">${sample?'Salve as alterações para atualizar a edição de exemplo.':'As alterações afetam o índice da plataforma. Para mudar as páginas da revista animada, atualize também o arquivo externo.'}</small></section>
  <section><div class="prLine"><h2>Publicação</h2><small id="prStatus" role="status">${E(message)}</small></div>
  ${sample?`<p>As edições de exemplo saem do acervo quando você publica a primeira revista real.</p>${btn('saveExample','Salvar alterações','navy')}`:`
  <p>${row.live?'A versão publicada continua visível até você publicar as mudanças ou retirar a edição.':'A edição mais recente aparece em primeiro lugar na área dos associados.'}</p>
  <label class="prNotify">Avisar no sino da plataforma<input type="checkbox" role="switch" ${x.notify?'checked':''}></label>
  <div class="prLine prActions"><div>${row.live?btn('hide','Despublicar','danger'):''}</div>
  <div class="prLine">${btn('draft','Salvar rascunho')}${btn('publish',row.live?'Publicar alterações':'Publicar edição','navy')}</div></div>`}
  </section></div></div><dialog class="mag-reader"></dialog><dialog id="prArticle"></dialog>`
  $('main').scrollTop=0
  const dialog=q('.mag-reader')
  viewer=magazineReader(dialog)
  dialog.onclose=()=>dialog.replaceChildren()
  const shelf=q('.prList')
  for(const r of list){
   const issue=latest(r),b=document.createElement('button')
   b.type='button';b.setAttribute('aria-pressed',r.id===row.id)
   b.innerHTML=`<div></div><div><small>${E(issue.label||label(issue))}</small><strong>${E(issue.title||'Nova edição')}</strong><span>${r.id===newest&&!r.draft?'Última edição':state(r)}</span></div>`
   cover(b.firstChild,issue);shelf.append(b);b.onclick=()=>select(r)
   if(r.id===row.id){shelf.scrollLeft=b.offsetLeft;shelf.scrollTop=b.offsetTop}
  }
  cover(q('.prCover'),x)
  const form=q('#prFields'),f=form.elements
  form.onsubmit=e=>e.preventDefault()
  function sync(){
   x.title=f.title.value.trim();x.description=f.summary.value.trim()
   x.month=f.month.value;x.number=Number(f.num.value);if(!sample)x.url=f.url.value.trim()
   x.label=label(x);if(sample)x.pages=x.articles.length+1;else x.notify=q('.prNotify input').checked
  }
  function test(n=0){
   sync();if(!sample&&!valid(x.url))return alert('Informe o link HTTPS externo da revista animada.')
   viewer.read(x,n)
  }
  action('test',()=>test())
  action('new',()=>select({}))
  action('copy',()=>{
   sync()
   const draft={...fresh(),title:x.title,description:x.description,articles:x.articles.map(({title,category,page})=>({id:uid(),title,category,page,author:''}))}
   select({id:draft.id,draft})
  })
  const move=(i,j)=>{
   if(j<0||j>=x.articles.length)return
   x.articles.splice(j,0,...x.articles.splice(i,1));change();stories()
  }
  function stories(){
   const box=q('#prStories')
   box.innerHTML=x.articles.length?'':'<p>Inclua os artigos para que os associados possam encontrá-los e salvá-los nos favoritos.</p>'
   let dragging
   x.articles.forEach((a,i)=>{
    const line=document.createElement('div');line.className='prStory'
    line.innerHTML=`<button type="button" class="prStoryOpen"><span>${a.image||x.cover?`<img alt="" src="${E(a.image||x.cover)}">`:pad(i+1)}</span><span><small>${E(a.category)} · Pág. ${a.page}</small><b>${E(a.title)}</b></span></button>
    <div class="prTools"><button aria-label="Subir artigo ${i+1}" ${!i?'disabled':''}>↑</button><button aria-label="Descer artigo ${i+1}" ${i===x.articles.length-1?'disabled':''}>↓</button>
    <button aria-label="Editar artigo ${i+1}">Editar</button><button aria-label="Substituir artigo ${i+1}">Substituir</button><button aria-label="Excluir artigo ${i+1}" class="danger">Excluir</button></div>`
    const [open,up,down,edit,replace,remove]=line.querySelectorAll('button')
    open.onclick=()=>sample?test(i+1):article(i)
    edit.onclick=()=>article(i);replace.onclick=()=>article(i,true)
    remove.onclick=()=>{
     if(confirm('Excluir “'+a.title+'” do índice desta edição?')){x.articles.splice(i,1);change();stories()}
    }
    up.onclick=()=>move(i,i-1);down.onclick=()=>move(i,i+1)
    line.draggable=true;line.ondragstart=e=>{dragging=i;e.dataTransfer.setData('text/plain',String(i))}
    line.ondragover=e=>e.preventDefault()
    line.ondragend=()=>dragging=null
    line.ondrop=e=>{e.preventDefault();if(Number.isInteger(dragging))move(dragging,i)}
    box.append(line)
   })
  }
  stories()
  action('delete',()=>{
   const title=row.live?.title||row.draft?.title||'Sem título'
   if(confirm('Excluir a revista “'+title+'” e todos os seus artigos da plataforma? A exclusão é imediata e inclui o rascunho desta edição.'))commit(null,'Excluiu revista')
  })
  action('saveExample',()=>{
   sync()
   if(!x.title||!x.month||!x.number||!f.num.validity.valid)return alert('Confira o título, o número e o mês.')
   if(C.visible(data).some(i=>i.id!==x.id&&i.number===x.number))return alert('Esse número já aparece em outra edição.')
   commit({id:x.id,live:x},'Atualizou edição de exemplo')
  })
  form.oninput=e=>{if(e.target.type!=='file')change()}
  if(!sample)q('.prNotify input').onchange=change
  q('.prUpload input').onchange=e=>upload(e.target.files[0],1500,img=>{x.cover=img;x.custom=true;cover(q('.prCover'),x);stories();change()})
  action('add',()=>article(-1))
  function article(i,replacing=false){
   const a=replacing?{id:uid(),page:x.articles[i].page}:i<0?{id:uid(),page:(x.articles.at(-1)?.page||1)+1}:{...x.articles[i]}
   const d=q('#prArticle')
   d.innerHTML=`<h2>${replacing?'Substituir artigo':i<0?'Novo artigo':'Editar artigo'}</h2>${replacing?'<p>O novo artigo ocupará o lugar de “'+E(x.articles[i].title)+'” no índice.</p>':''}<form>
   ${input('title','Título do artigo',a.title,'text','required')}
   <div class="prPair">${input('page','Página',a.page,'number','required min="1" max="9999"')}${input('category','Categoria',a.category,'text','required')}</div>
   ${input('author','Autoria',a.author)}
   ${input('url','Link direto do artigo (opcional)',a.url,'url','placeholder="https://…"')}
   ${sample?`<label>Texto do artigo<textarea name="body" rows="4" maxlength="12000">${E(a.paragraphs?.join('\n\n'))}</textarea></label><small>Preencha o texto ou informe um link direto para a leitura.</small>`:'<small>Sem link direto, o leitor tenta abrir a página indicada se o serviço aceitar #page.</small>'}
   <div class="prLine"><img alt="Miniatura do artigo">${photo(a.image?'Trocar imagem':'Escolher imagem')}</div>
   <div class="prLine">${btn('cancel','Cancelar')}<button class="prBtn navy">${replacing?'Substituir artigo':'Salvar artigo'}</button></div></form>`
   const pic=d.querySelector('img'),fields=d.querySelector('form').elements
   pic.hidden=!(a.image||x.cover);if(!pic.hidden)pic.src=a.image||x.cover
   d.querySelector('[type=file]').onchange=e=>upload(e.target.files[0],900,img=>{a.image=img;pic.hidden=false;pic.src=img})
   action('cancel',()=>d.close())
   d.querySelector('form').onsubmit=ev=>{
    ev.preventDefault();if(pending)return
    for(const k of ['title','category','author','url'])a[k]=fields[k].value.trim()
    if(!a.title||!a.category)return alert('Preencha o título e a categoria.')
    if(a.url&&!valid(a.url))return alert('Use um link HTTPS externo válido.')
    if(sample){
     a.paragraphs=fields.body.value.trim().split(/\n+/).map(s=>s.trim()).filter(Boolean)
     if(!a.paragraphs.length&&!a.url)return alert('Informe o texto ou o link do artigo.')
    }
    a.page=+fields.page.value
    x.articles[i<0?x.articles.length:i]=a;d.close();change();stories()
   }
   d.showModal()
  }
  action('draft',()=>{sync();commit({id:x.id,draft:x,live:row.live},'Salvou rascunho')})
  action('publish',()=>{
   sync()
   if(!x.title||!x.month||!/^\d{4}-(0[1-9]|1[012])$/.test(x.month)||!x.number||!f.num.validity.valid||!x.cover||!valid(x.url))return alert('Confira o título, o número, o mês, a capa e o link HTTPS da revista.')
   if(data.rows.some(r=>r.id!==x.id&&r.live?.number===x.number))return alert('Já existe uma edição publicada com esse número.')
   if(!confirm('Publicar “'+x.title+'” para os associados neste navegador?'+(!data.started?' As edições de exemplo sairão do acervo.':'')))return
   x.announced=x.notify?(row.live?.announced||Date.now()):null
   commit({id:x.id,live:x},'Publicou edição')
  })
  action('hide',()=>{if(confirm('Retirar a edição do acervo e manter o conteúdo como rascunho?')){sync();commit({id:x.id,draft:x},'Despublicou edição')}})

 }
 async function route(){
  const token=++serial
  root.hidden=location.hash!=='#revista'
  if(root.hidden){nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Revista | ASPIE'
  if(dirty||pending||root.querySelector('dialog[open]'))return
  const db=await C.load()
  if(token!==serial||dirty||pending)return
  if(db.failed){root.textContent='Ative o armazenamento do navegador para editar as revistas.';return}
  data=db;select(db.rows.find(r=>r.id===row?.id))
 }
 addEventListener('beforeunload',e=>{if(dirty||pending){e.preventDefault();e.returnValue=true}})
 C.listen(route);addEventListener('hashchange',route);route()
}
