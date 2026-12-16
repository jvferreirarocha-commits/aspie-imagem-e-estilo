document.querySelectorAll('.aspie-opinioes:not([data-ready])').forEach(root=>{
 root.dataset.ready='true'
 const view=root.querySelector('.ao-window'), track=view.firstElementChild, group=track.firstElementChild
 const copy=group.cloneNode(true)
 copy.setAttribute('aria-hidden','true')
 track.append(copy)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let x=0,width=group.offsetWidth,last=0,drag=null,pause=reduced.matches,moved=false,until=0,visible=true
 const draw=()=>{
  if(!width)return
  x=(x%width+width)%width
  track.style.transform='translate3d('+(-x)+'px,0,0)'
 }
 new ResizeObserver(()=>{width=group.getBoundingClientRect().width;draw()}).observe(group)
 new IntersectionObserver(([item])=>visible=item.isIntersecting).observe(root)
 function tick(now){
  if(visible&&!pause&&!(drag&&moved)&&now>until){
   x+=Math.min(now-last,60)*.045
   draw()
  }
  last=now
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
 reduced.addEventListener('change',e=>{pause=e.matches})
 track.querySelectorAll('.ao-person img').forEach(img=>{
  const fallback=()=>{
   const letter=document.createElement('span')
   letter.className='ao-initial'
   letter.setAttribute('aria-hidden','true')
   letter.textContent=img.parentElement.textContent.trim().replace(/^@/,'').charAt(0).toUpperCase()
   img.replaceWith(letter)
  }
  if(img.complete && !img.naturalWidth)fallback()
  else img.addEventListener('error',fallback,{once:true})
 })
 view.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  moved=false;drag={start:e.clientX,x,id:e.pointerId}
  e.target.setPointerCapture(e.pointerId)
 }
 view.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  let delta=drag.start-e.clientX
  if(!moved&&Math.abs(delta)<5)return
  if(!moved)drag.x=x
  moved=true;x=drag.x+delta;draw()
 }
 view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return
  drag=null
  until=performance.now()+(moved?900:0)
 }
 view.onkeydown=e=>{
  if(e.key===' '){pause=!pause;e.preventDefault()}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   x+=(e.key==='ArrowLeft'?-1:1)*width/group.children.length
   until=performance.now()+4500;draw()
  }
 }
})
