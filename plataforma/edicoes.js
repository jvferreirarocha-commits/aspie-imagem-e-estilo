// Leitor das edições da revista (área da associada e prévia do painel). As edições vêm da API.
function magazineReader(reader,remember=()=>{},favorite=()=>{}){
 const stories=i=>i.articles||[]
 const url=value=>{
  if(typeof value!=='string'||!value.trim())return ''
  try{
   const dest=new URL(value,document.baseURI)
   if(dest.protocol==='https:'||dest.origin===location.origin&&dest.protocol==='http:')return dest.href
  }catch{}
  return ''
 }
 function add(parent,tag,cls,text){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  parent.append(el)
  return el
 }
 function image(parent,src,alt=''){
  const img=add(parent,'img')
  img.alt=alt;img.src=/^data:image\/(webp|png|jpeg);base64,/.test(src)?src:url(src)
 }
 function btn(el,cls,label,fn){
  const b=add(el,'button',cls,label);b.onclick=fn;return b
 }
 function cover(el,i){
  const book=add(el,'div','mag-cover')
  image(book,i.cover)
  if(!i.demo||i.custom)return
  book.style.setProperty('--tone',i.tone)
  const mast=add(book,'div','mag-mast','ASPIE')
  add(mast,'span',null,'Magazine')
  const foot=add(book,'div','mag-foot')
  add(foot,'small',null,'Nº '+String(i.number).padStart(2,'0')+'   /   '+i.month.slice(0,4))
  add(foot,'strong',null,i.title)
 }
 function read(i,n){
  const a=stories(i)[n-1]
  reader.replaceChildren()
  reader.setAttribute('aria-label',i.title)
  reader.onkeydown=null
  if(i.embed||i.url||a?.url){
   if(a)remember(i,n)
   return readEmbed(i,a)
  }
  const bar=add(reader,'div','mag-bar')
  const select=add(bar,'select')
  select.setAttribute('aria-label','Sumário')
  ;['Capa e sumário',...stories(i).map(s=>s.title)].forEach((s,k)=>add(select,'option',null,s).value=k)
  select.value=n;select.onchange=()=>read(i,+select.value)
  btn(bar,'mag-close','Fechar ×',()=>reader.close())
  const leaf=add(reader,'div','mag-leaf')
  if(a)image(leaf,a.image||i.cover)
  else cover(leaf,i)
  const text=add(leaf,'div','mag-text')
  add(text,'small','eyebrow',(a?.category||i.label)+' · Demonstração')
  add(text,'h2',null,a?.title||'Sumário')
  if(a){
   remember(i,n)
   a.paragraphs.forEach(s=>add(text,'p',null,s))
  }else stories(i).forEach((s,k)=>btn(text,'mag-chapter',String(k+1).padStart(2,'0')+'   '+s.title,()=>read(i,k+1)))
  const bottom=add(reader,'div','mag-bar')
  const turn=d=>{if(n+d>=0&&n+d<=stories(i).length)read(i,n+d)}
  btn(bottom,'','←',()=>turn(-1)).disabled=!n
  add(bottom,'span',null,(n+1)+' / '+i.pages)
  favorite(bottom,n?i.id+':'+(a.id||n):i.id)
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
 function readEmbed(i,a){
  const full=add(reader,'div','mag-full')
  let target=null
  try{target=new URL(a?.url||i.embed||i.url,document.baseURI)}catch{}
  // O iframe tem allow-same-origin: só abre link https de outro domínio (um do próprio site escaparia do sandbox).
  if(!target||target.protocol!=='https:'||target.origin===location.origin||target.username||target.password){
   add(full,'p','mag-empty','Não foi possível abrir esta edição. Avise a diretoria.').setAttribute('role','alert')
   btn(full,'mag-exit','×',()=>reader.close()).setAttribute('aria-label','Fechar revista')
   if(!reader.open)reader.showModal()
   return
  }
  if(a?.page&&!a.url&&!target.hash)target.hash='page='+a.page
  const frame=add(full,'iframe')
  frame.title=i.title
  frame.allowFullscreen=true
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation')
  frame.setAttribute('allow','autoplay; fullscreen')
  frame.referrerPolicy='no-referrer'
  // foco na janela da revista, para as setas virarem as páginas; frame.focus() não basta, pois o dialog já focou o iframe vazio
  frame.onload=()=>frame.contentWindow.focus()
  frame.src=target.href
  const external=add(full,'a','mag-external','Abrir em outra aba ↗')
  external.href=target.href;external.target='_blank';external.rel='noopener noreferrer'
  btn(full,'mag-exit','×',()=>reader.close()).setAttribute('aria-label','Fechar revista')
  if(!reader.open)reader.showModal()
  full.requestFullscreen?.().then(()=>{
   full.onfullscreenchange=()=>{if(document.fullscreenElement!==full&&reader.open)reader.close()}
  },()=>{})
 }
 return {add,btn,image,cover,read}
}
