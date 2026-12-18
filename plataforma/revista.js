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
 const issues=magazineIssues.filter(i=>i?.id&&i.title&&url(i.url)&&url(i.cover))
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
 function preview(book){
  const face=add(book,'div','mag-preview')
  face.setAttribute('aria-hidden','true')
  image(face,'../assets/aspie.webp')
  add(face,'span',null,'Magazine')
  const lines=Array.from({length:64},(_,n)=>
   `<path d="M-60 ${200+n*5} C 175 ${-50+n*8} 206 ${790-n*7} 490 ${200+n*3}"/>`).join('')
  face.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 400 560" preserveAspectRatio="none"><g>${lines}</g></svg>`)
 }
 function feature(parent,issue){
  const hero=add(parent,'div','mag-hero')
  const copy=add(hero,'div','mag-copy')
  add(copy,'div','eyebrow',issue?.label||t('Revista digital','Digital magazine','Revista digital'))
  const title=add(copy,'h1',null,issue?.title||'ASPIE')
  if(!issue)add(title,'em',null,'Magazine')
  add(copy,'p',null,issue?.description||t('Uma revista para quem trabalha com imagem e estilo. Artigos em linguagem simples, com ideias para levar à prática.','A magazine for image and style professionals. Clear, accessible articles with ideas to put into practice.','Una revista para profesionales de la imagen y el estilo. Artículos en lenguaje sencillo con ideas para llevar a la práctica.'))
  if(issue){
   const meta=[]
   if(issue.pages>0)meta.push(issue.pages+' '+t('páginas','pages','páginas'))
   if(issue.articles?.length)meta.push(issue.articles.length+' '+(issue.articles.length===1?t('artigo','article','artículo'):t('artigos','articles','artículos')))
   if(meta.length)add(copy,'small',null,meta.join(' · '))
   add(copy,'a','mag-open',t('Ler revista','Read issue','Leer revista')+' →').href=url(issue.url)
  }else{
   add(copy,'div','mag-soon',t('Primeira edição em breve','First issue coming soon','Primera edición próximamente'))
  }
  const stage=add(hero,'div','mag-stage')
  const book=add(stage,issue?'a':'div','mag-book')
  if(issue){
   book.href=url(issue.url)
   image(book,issue.cover,issue.title)
  }else preview(book)
  if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
   stage.onpointermove=e=>{
    const r=stage.getBoundingClientRect()
    book.style.setProperty('--tilt',((e.clientX-r.left)/r.width-.5)*12+'deg')
    book.style.setProperty('--rise',(.5-(e.clientY-r.top)/r.height)*8+'deg')
   }
   stage.onpointerleave=()=>book.removeAttribute('style')
  }
 }
 function collection(title,items,cls){
  if(!items.length)return
  const section=add(root,'div','mag-section')
  add(section,'h2',null,title)
  const row=add(section,'div','mag-grid '+cls)
  for(const item of items){
   const a=add(row,'a')
   a.href=url(item.url)
   if(url(item.image||item.cover))image(a,item.image||item.cover)
   add(a,'strong',null,item.title)
   if(item.author||item.label)add(a,'small',null,item.author||item.label)
  }
 }
 return function route(){
  const show=location.hash==='#revista'||location.hash.startsWith('#revista/')
  link.querySelector('span').textContent=t('Revista','Magazine','Revista')
  link.setAttribute('aria-current',show?'page':'false')
  root.hidden=!show
  if(!show)return false
  root.replaceChildren()
  const selected=issues.find(i=>'#revista/'+encodeURIComponent(i.id)===location.hash)||issues[0]
  if(selected&&selected!==issues[0])add(root,'a','mag-back',t('← Última edição','← Latest issue','← Última edición')).href='#revista'
  feature(root,selected)
  const articles=(selected?.articles||[]).filter(a=>a?.title&&url(a.url))
  collection(t('Artigos desta edição','Inside this issue','Artículos de esta edición'),articles,'mag-articles')
  collection(t('Outras edições','Other issues','Otras ediciones'),issues.filter(i=>i!==selected).map(i=>({...i,url:'#revista/'+encodeURIComponent(i.id)})),'mag-archive')
  return true
 }
}
