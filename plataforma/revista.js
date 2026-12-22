// Edições publicadas (/api/revista/edicoes) e favoritos e leitura da associada (/api/revista/preferencias).
function setupMagazine({q,t}){
 const root=q('#magazine'),link=q('#magLink')
 link.onclick=()=>{if(mobile.matches)sidebar(false)}
 let issues=[],carregando=true,falha=''
 const reader=document.createElement('dialog')
 reader.className='mag-reader'
 root.append(reader)
 // Onde parou: junta as viradas de página num só salvamento.
 let leitura
 const lembrar=(i,n)=>{prefs={...prefs,last:{...prefs.last,[i.id]:i.articles[n-1].id||n}};clearTimeout(leitura);leitura=setTimeout(save,2000)}
 const {add,btn,image,cover,read}=magazineReader(reader,lembrar,favorite)
 const fold=q('#magFold'),menu=q('#magMenu')
 const paths=['#revista','#revista/edicoes','#revista/artigos','#revista/favoritos']
 const items=paths.map(path=>{
  const a=add(menu.firstElementChild,'a')
  a.href=path;a.onclick=link.onclick
  return a
 })
 fold.onclick=()=>{menu.inert=!menu.inert;fold.setAttribute('aria-expanded',String(!menu.inert))}
 let prefs={saved:[],last:{}},salvo=prefs
 const aviso=add(root,'p','mag-empty')
 aviso.setAttribute('role','alert')
 const page=add(root,'div','mag-content')
 const salvar=aspieConteudo.salvarEmFila(dados=>aspieApi.put('/api/revista/preferencias',dados).then(r=>r.data))
 // Um PUT por vez com o estado mais novo; se falhar, volta ao último estado salvo e redesenha os corações.
 async function save(){
  clearTimeout(leitura);leitura=0
  const r=await salvar(()=>prefs)
  if(r.ok){
   salvo=r.valor
   if(r.ultimo){prefs=r.valor;aviso.textContent=''}
   return
  }
  prefs=salvo;hearts()
  const msg=t('Não foi possível salvar: ','Could not save: ','No se pudo guardar: ')+r.erro.message
  aviso.textContent=msg
  if(reader.open){const p=add(reader,'p','mag-empty',msg);p.setAttribute('role','alert')}
 }
 function hearts(){
  root.querySelectorAll('.mag-heart[data-fav]').forEach(b=>{
   const on=prefs.saved.includes(b.dataset.fav)
   b.setAttribute('aria-pressed',on)
   b.title=on?'Remover dos favoritos':'Adicionar aos favoritos'
   b.setAttribute('aria-label',b.title)
  })
 }
 const storyKey=(i,n)=>i.id+':'+(i.articles[n-1].id||n)
 const href=i=>'#revista/'+encodeURIComponent(i.id)
 const stories=i=>i.articles||[]
 const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z"/></svg>'
 // A API guarda os ids em texto ("12"); a edição vem com id numérico.
 function favorite(el,valor){
  const id=String(valor)
  const b=btn(el,'mag-heart','',()=>{
   prefs={...prefs,saved:prefs.saved.includes(id)?prefs.saved.filter(x=>x!==id):[...prefs.saved,id]}
   save();hearts()
   if(location.hash===paths[3]&&!reader.open)render()
  })
  b.innerHTML=heart
  b.dataset.fav=id
  hearts()
 }
 function openControl(el,i,n,cls,label){
  return btn(el,cls,label,()=>read(i,n))
 }
 reader.onclose=()=>{
  if(leitura){clearTimeout(leitura);leitura=0;save()}
  reader.replaceChildren()
  if(!root.hidden)render()
 }
 function feature(i){
  const hero=add(page,'div','mag-hero')
  const copy=add(hero,'div','mag-copy')
  add(copy,'div','eyebrow',i.label)
  const title=add(copy,'h1',null,i.title)
  if(i.demo){
   const words=i.title.split(' ')
   title.textContent=words.slice(0,-1).join(' ')
   add(title,'em',null,words.at(-1))
  }
  add(copy,'p',null,i.description)
  add(copy,'small',null,[stories(i).length&&stories(i).length+' artigos',i.pages&&i.pages+' páginas'].filter(Boolean).join('  ·  '))
  const actions=add(copy,'div','mag-actions')
  const resume=stories(i).findIndex((a,j)=>String(a.id||j+1)===String(prefs.last[i.id]))+1
  openControl(actions,i,resume,'mag-open',resume?'Continuar leitura →':t('Ler revista →','Read issue →','Leer revista →'))
  favorite(actions,i.id)
  if(resume)openControl(copy,i,0,'mag-reset','Ler desde o início')
  const stage=add(hero,'div','mag-stage')
  const book=openControl(stage,i,0,'mag-book','')
  book.setAttribute('aria-label','Abrir '+i.title)
  cover(book,i)
  if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
   stage.onpointermove=e=>{
    const r=stage.getBoundingClientRect()
    book.style.setProperty('--tilt',((e.clientX-r.left)/r.width-.5)*12+'deg')
    book.style.setProperty('--rise',(.5-(e.clientY-r.top)/r.height)*8+'deg')
   }
   stage.onpointerleave=()=>book.removeAttribute('style')
  }
 }
 function grid(title,cls,rail){
  const section=add(page,'div','mag-section')
  const head=add(section,'div','mag-head')
  add(head,'h2',null,title)
  const row=add(section,'div','mag-grid '+cls+(rail?' mag-rail':''))
  if(rail){
   for(const d of [-1,1]){
    const b=btn(head,'',d<0?'←':'→',()=>row.scrollBy({left:d*(row.firstElementChild.offsetWidth+22),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'}))
    b.setAttribute('aria-label',d<0?'Artigos anteriores':'Próximos artigos')
   }
   const sync=()=>{head.children[1].disabled=row.scrollLeft<2;head.children[2].disabled=row.scrollLeft+row.clientWidth>=row.scrollWidth-2}
   row.onscroll=sync;requestAnimationFrame(sync)
  }
  return row
 }
 function archive(arr,title){
  if(!arr.length)return
  const row=grid(title,'mag-archive')
  for(const i of arr){
   const cell=add(row,'div','mag-cell')
   const a=add(cell,'a')
   a.href=href(i)
   cover(a,i)
   add(a,'small',null,i.label)
   favorite(cell,i.id)
  }
 }
 function articles(arr,title,rail=false){
  if(!arr.length)return
  const row=grid(title,'mag-articles',rail&&arr.length>1)
  for(const {i,a,n} of arr){
   const cell=add(row,'div','mag-cell')
   const item=openControl(cell,i,n,'mag-story','')
   image(item,a.image||i.cover)
   add(item,'small',null,[a.category,a.page?'Pág. '+a.page:a.time].filter(Boolean).join(' · '))
   add(item,'strong',null,a.title)
   add(item,'span',null,a.author)
   favorite(cell,storyKey(i,n))
  }
 }
 function render(){
  page.replaceChildren()
  const selected=issues.find(i=>href(i)===location.hash)||issues[0]
  const view=Math.max(0,paths.indexOf(location.hash))
  const labels=t(['Última edição','Todas as edições','Artigos','Meus favoritos'],['Latest issue','All issues','Articles','My favorites'],['Última edición','Todas las ediciones','Artículos','Mis favoritos'])
  items.forEach((a,k)=>{a.textContent=labels[k];a.setAttribute('aria-current',view===k?'page':'false')})
  const nav=add(page,'div','mag-top')
  if(selected?.demo)add(nav,'small',null,'ASPIE Magazine  ·  Demonstração')
  for(const [k,label] of labels.entries()){
   const a=add(nav,'a',null,label)
   a.href=paths[k];a.setAttribute('aria-current',view===k?'page':'false')
  }
  if(carregando||falha){
   const p=add(page,'p','mag-empty',carregando?'Carregando as edições…':falha)
   p.setAttribute('role',carregando?'status':'alert')
   if(falha)btn(page,'mag-open','Tentar de novo',()=>{sync();render()})
   return
  }
  if(!selected){add(page,'p','mag-empty','A próxima edição estará disponível em breve.');return}
  const all=issues.flatMap(i=>stories(i).map((a,j)=>({i,a,n:j+1})))
  if(!view){
   feature(selected)
   articles(all.filter(s=>s.i===selected),'Nesta edição',true)
   archive(issues.filter(i=>i!==selected),selected===issues[0]?'Edições anteriores':'Outras edições')
  }else if(view===1)archive(issues,labels[1])
  else if(view===2)articles(all,labels[2])
  else{
   const saved=issues.filter(i=>prefs.saved.includes(String(i.id)))
   const marked=all.filter(({i,n})=>prefs.saved.includes(storyKey(i,n)))
   archive(saved,'Revistas favoritas')
   articles(marked,'Artigos favoritos')
   if(!saved.length&&!marked.length)add(page,'p','mag-empty','Use o coração para guardar revistas e artigos aqui.')
  }
 }
 async function sync(){
  carregando=true;falha=''
  try{
   const [edicoes,preferencias]=await Promise.all([aspieApi.get('/api/revista/edicoes'),aspieApi.get('/api/revista/preferencias')])
   issues=edicoes.data||[];prefs=salvo=preferencias.data||prefs
  }catch(erro){falha=erro.message}
  carregando=false
  if(!root.hidden&&!reader.open)render()
 }
 sync()
 addEventListener('pageshow',e=>{if(e.persisted)sync()})
 q('#bell').addEventListener('click',()=>queueMicrotask(()=>{
  const notices=q('#notifications>p')
  notices.querySelectorAll('[data-issue]').forEach(a=>a.remove())
  if(localStorage.getItem('aspie-demo-alert-10')!=='0'){
   for(const i of issues.filter(i=>i.announced).slice(0,3).reverse()){
    if(!notices.querySelector('a'))notices.replaceChildren()
    const a=document.createElement('a');a.href=href(i);a.dataset.issue=i.id
    a.textContent=t('Nova revista · ','New magazine · ','Nueva revista · ')+i.title
    a.onclick=closePanel;notices.prepend(a)
   }
  }
  if(!notices.textContent)notices.textContent=t('Nenhuma notificação no momento.','No notifications yet.','No hay notificaciones.')
 }))
 return function route(){
  if(reader.open)reader.close()
  const show=location.hash==='#revista'||location.hash.startsWith('#revista/')
  link.querySelector('span').textContent=t('Revista','Magazine','Revista')
  link.setAttribute('aria-current',show?'page':'false')
  root.hidden=!show
  if(show)render()
  return show
 }
}
