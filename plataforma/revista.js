function setupMagazine({q,t}){
 const root=q('#magazine'),link=q('#magLink')
 link.onclick=()=>{if(mobile.matches)sidebar(false)}
 const url=value=>{
  if(typeof value!=='string'||!value.trim())return ''
  try{
   const dest=new URL(value,document.baseURI)
   if(dest.protocol==='https:'||dest.origin===location.origin&&dest.protocol==='http:')return dest.href
  }catch{}
  return ''
 }
 const issues=magazineIssues.length?magazineIssues.filter(i=>i?.id&&i.title&&url(i.url)&&url(i.cover)):magazineSamples
 function add(parent,tag,cls,text){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  parent.append(el)
  return el
 }
 function image(parent,src,alt=''){
  const img=add(parent,'img')
  img.alt=alt;img.src=url(src)
 }
 const fold=q('#magFold'),menu=q('#magMenu')
 const paths=['#revista','#revista/edicoes','#revista/artigos','#revista/favoritos']
 const items=paths.map(path=>{
  const a=add(menu.firstElementChild,'a')
  a.href=path;a.onclick=link.onclick
  return a
 })
 fold.onclick=()=>{menu.inert=!menu.inert;fold.setAttribute('aria-expanded',String(!menu.inert))}
 const key='aspie:000:revista:'+(magazineIssues.length?'real':'demo')
 const prefs=JSON.parse(localStorage.getItem(key)||'null')||{saved:[],last:{}}
 const save=()=>localStorage.setItem(key,JSON.stringify(prefs))
 const reader=add(root,'dialog','mag-reader')
 const page=add(root,'div','mag-content')
 const byId=id=>issues.find(i=>i.id===id)
 const href=i=>'#revista/'+encodeURIComponent(i.id)
 const stories=i=>i.articles||[]
 const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z"/></svg>'
 function btn(el,cls,label,fn){
  const b=add(el,'button',cls,label);b.onclick=fn;return b
 }
 function favorite(el,id){
  const b=btn(el,'mag-heart','',()=>{
   prefs.saved=prefs.saved.includes(id)?prefs.saved.filter(x=>x!==id):[...prefs.saved,id]
   save();sync()
   if(location.hash===paths[3]&&!reader.open)render()
  })
  b.innerHTML=heart
  function sync(){
   const on=prefs.saved.includes(id)
   b.setAttribute('aria-pressed',on)
   b.title=on?'Remover dos favoritos':'Adicionar aos favoritos'
   b.setAttribute('aria-label',b.title)
  }
  sync()
 }
 function cover(el,i){
  const book=add(el,'div','mag-cover')
  image(book,i.cover)
  if(!i.demo)return
  book.style.setProperty('--tone',i.tone)
  const mast=add(book,'div','mag-mast','ASPIE')
  add(mast,'span',null,'Magazine')
  const foot=add(book,'div','mag-foot')
  add(foot,'small',null,'Nº '+i.id+'   /   2026')
  add(foot,'strong',null,i.title)
 }
 function openControl(el,i,n,cls,label){
  const dest=n?stories(i)[n-1]?.url:i.url
  if(i.demo)return btn(el,cls,label,()=>read(i,n))
  const a=add(el,'a',cls,label);a.href=url(dest)||url(i.url);return a
 }
 function read(i,n){
  const a=stories(i)[n-1]
  reader.replaceChildren()
  reader.setAttribute('aria-label',i.title)
  if(url(i.embed))return readEmbed(i)
  const bar=add(reader,'div','mag-bar')
  const select=add(bar,'select')
  select.setAttribute('aria-label','Sumário')
  ;['Capa e sumário',...stories(i).map(s=>s.title)].forEach((s,k)=>add(select,'option',null,s).value=k)
  select.value=n;select.onchange=()=>read(i,+select.value)
  btn(bar,'mag-close','Fechar ×',()=>reader.close())
  const leaf=add(reader,'div','mag-leaf')
  if(a)image(leaf,a.image)
  else cover(leaf,i)
  const text=add(leaf,'div','mag-text')
  add(text,'small','eyebrow',(a?.category||i.label)+' · Demonstração')
  add(text,'h2',null,a?.title||'Sumário')
  if(a){
   prefs.last[i.id]=n;save()
   a.paragraphs.forEach(s=>add(text,'p',null,s))
  }else stories(i).forEach((s,k)=>btn(text,'mag-chapter',String(k+1).padStart(2,'0')+'   '+s.title,()=>read(i,k+1)))
  const bottom=add(reader,'div','mag-bar')
  const turn=d=>{if(n+d>=0&&n+d<=stories(i).length)read(i,n+d)}
  btn(bottom,'','←',()=>turn(-1)).disabled=!n
  add(bottom,'span',null,(n+1)+' / '+i.pages)
  favorite(bottom,n?i.id+':'+n:i.id)
  btn(bottom,'','→',()=>turn(1)).disabled=n===stories(i).length
  reader.onkeydown=e=>{
   if(e.target===select)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
  }
  let start
  leaf.ontouchstart=e=>start=e.touches[0]
  leaf.ontouchend=e=>{
   const end=e.changedTouches[0],dx=end.clientX-start.clientX
   if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*2)turn(dx<0?1:-1)
  }
  if(!reader.open)reader.showModal()
  reader.scrollTop=0
 }
 function readEmbed(i){
  const full=add(reader,'div','mag-full')
  const frame=add(full,'iframe')
  frame.title=i.title
  frame.setAttribute('allow','autoplay; clipboard-write; fullscreen')
  frame.allowFullscreen=true
  // src por último: o navegador fixa as permissões quando o iframe começa a carregar
  frame.src=url(i.embed)
  // foco na janela da revista, para as setas virarem as páginas; frame.focus() não basta, pois o dialog já focou o iframe vazio
  frame.onload=()=>frame.contentWindow.focus()
  btn(full,'mag-exit','×',()=>reader.close()).setAttribute('aria-label','Fechar revista')
  if(!reader.open)reader.showModal()
  // sem tela cheia (iPhone ou recusa do navegador), a revista continua ocupando a janela
  full.requestFullscreen?.().then(()=>{
   // o botão de tela cheia da revista põe o iframe por cima; aqui ele também fecha
   full.onfullscreenchange=()=>{if(document.fullscreenElement!==full)reader.close()}
  },()=>{})
 }
 reader.onclose=()=>{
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
  const resume=i.demo&&stories(i)[prefs.last[i.id]-1]?prefs.last[i.id]:0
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
   add(item,'small',null,[a.category,a.time].filter(Boolean).join(' · '))
   add(item,'strong',null,a.title)
   add(item,'span',null,a.author)
   favorite(cell,i.id+':'+n)
  }
 }
 function render(){
  page.replaceChildren()
  const selected=issues.find(i=>href(i)===location.hash)||issues[0]
  const view=Math.max(0,paths.indexOf(location.hash))
  const labels=t(['Última edição','Todas as edições','Artigos','Meus favoritos'],['Latest issue','All issues','Articles','My favorites'],['Última edición','Todas las ediciones','Artículos','Mis favoritos'])
  items.forEach((a,k)=>{a.textContent=labels[k];a.setAttribute('aria-current',view===k?'page':'false')})
  const nav=add(page,'div','mag-top')
  if(!magazineIssues.length)add(nav,'small',null,'ASPIE Magazine  ·  Demonstração')
  for(const [k,label] of labels.entries()){
   const a=add(nav,'a',null,label)
   a.href=paths[k];a.setAttribute('aria-current',view===k?'page':'false')
  }
  if(!selected)return
  const all=issues.flatMap(i=>stories(i).map((a,j)=>({i,a,n:j+1})))
  if(!view){
   feature(selected)
   articles(all.filter(s=>s.i===selected),'Nesta edição',true)
   archive(issues.filter(i=>i!==selected),selected===issues[0]?'Edições anteriores':'Outras edições')
  }else if(view===1)archive(issues,labels[1])
  else if(view===2)articles(all,labels[2])
  else{
   const saved=issues.filter(i=>prefs.saved.includes(i.id))
   const marked=all.filter(({i,n})=>prefs.saved.includes(i.id+':'+n))
   archive(saved,'Revistas favoritas')
   articles(marked,'Artigos favoritos')
   if(!saved.length&&!marked.length)add(page,'p','mag-empty','Use o coração para guardar revistas e artigos aqui.')
  }
 }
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
