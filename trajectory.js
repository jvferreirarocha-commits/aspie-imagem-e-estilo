(()=>{
 const records=[
  ['inaugural','28.03.2025','São Paulo','Evento inaugural ASPIE','Evento inaugural ASPIE','ASPIE inaugural event'],
  ['curitiba','24.05.2025','Curitiba','Experiência ASPIE','Experiencia ASPIE','ASPIE Experience'],
  ['sp','07.06.2025','São Paulo','Jornada ASPIE','Jornada ASPIE','ASPIE Day'],
  ['recife','12.08.2025','Recife','Jornada ASPIE','Jornada ASPIE','ASPIE Day'],
  ['online','24.02.2026','Online','Jornada ASPIE · Gestão financeira','Jornada ASPIE · Gestión financiera','ASPIE Day · Financial management'],
  ['cinema','30.04.2026','Curitiba','Pré-estreia de O Diabo Veste Prada 2','Preestreno de El diablo viste de Prada 2','The Devil Wears Prada 2 preview'],
  ['aluf','15.05.2026','São Paulo','Pré-congresso ASPIE na ALUF','Precongreso ASPIE en ALUF','ASPIE pre-congress at ALUF'],
  ['congresso','16.05.2026','São Paulo','I Congresso ASPIE','I Congreso ASPIE','First ASPIE Congress'],
  ['sephora','02.06.2026','Curitiba','Experiência ASPIE com Lancôme e Sephora','Experiencia ASPIE con Lancôme y Sephora','ASPIE Experience with Lancôme and Sephora'],
  ['portugal','18.09.2026','Portugal','Encontro ASPIE','Encuentro ASPIE','ASPIE gathering']
 ];
 const section=$('#trajetoria'),stack=$('.history-stack'),caption=$('.history-caption');
 const prev=$('.history-nav button'),next=$('.history-nav button:last-child');
 const fields=['.history-label','#history-title span','#history-title em','#trajetoria>p','.history-caption .join-link'].map($);
 const labels={
  'pt-BR':[3,...fields.map(x=>x.textContent),'Evento anterior','Próximo evento'],
  es:[4,'Nuestra trayectoria','Una historia que se escribe','en cada encuentro.','Desde la primera reunión en São Paulo hasta los eventos en Brasil y Portugal, recordamos los encuentros entre profesionales de imagen y estilo.','Asociarse','Evento anterior','Próximo evento'],
  en:[5,'Our journey','A story shaped','by every gathering.','From our first meeting in São Paulo to events in Brazil and Portugal, look back at the moments that brought image and style professionals together.','Join us','Previous event','Next event']
 };
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let current=0,lang,timer,visible=false,start,swiped=false;
 const cards=records.map(([file],i)=>{
  const frame=document.createElement('div'),img=new Image();
  frame.className='frame';img.src='assets/trajetoria/'+file+'.webp?v=38';img.alt='';img.draggable=false;
  frame.append(img);stack.prepend(frame);
  frame.onclick=()=>{if(!swiped&&current!==i)show(i,true)};
  return frame;
 });
 function schedule(){
  clearTimeout(timer);
  if(visible&&!document.hidden&&!reduced.matches&&!section.querySelector(':focus-visible'))timer=setTimeout(()=>show(current+1),4500);
 }
 const alpha=[1,.56,.38,.24,.13];
 const timing={duration:720,easing:'cubic-bezier(.42,0,.22,1)'};
 let moving=false,pending=null;
 const mod=i=>(i%cards.length+cards.length)%cards.length;
 const offset=(a,b)=>mod(a-b+4)-4;
 function position(slot){
  const scale=1-Math.abs(slot)*.085;
  return 'translateX(calc('+slot/4+' * var(--spread) + '+Math.sign(slot)*(1-scale)*50+'%)) scale('+scale+')';
 }
 function show(index,manual=false){
  if(moving){
   pending={index:mod(index),manual};
   if(index===current)updateCaption(manual);
   return;
  }
  const delta=offset(index,current);
  const animate=delta!==0&&!reduced.matches;
  if(animate&&Math.abs(delta)>1)pending={index:mod(index),manual};
  current=animate?mod(current+Math.sign(delta)):mod(index);
  cards.forEach((card,i)=>{
   const slot=offset(current,i),d=Math.abs(slot),old=Number(card.dataset.slot);
   const wrap=Math.abs(old-slot)>4||Math.abs(old)>4;
   if(d>4){
    // Fade the outgoing edge in place, then keep the spare card hidden.
    if(animate&&Math.abs(old)<=4){
     const outgoing=card.cloneNode(true);
     outgoing.style.pointerEvents='none';
     stack.prepend(outgoing);
     outgoing.animate([{opacity:1},{opacity:0}],timing).finished.then(()=>outgoing.remove());
    }
    card.dataset.slot=slot;
    card.hidden=true;
    return;
   }
   card.hidden=false;
   // Keep the incoming photo behind its neighbour as its front layer fades in.
   if(animate&&slot===0){
    const back=card.cloneNode(true);
    back.style.pointerEvents='none';
    stack.prepend(back);
    const frames=[{transform:position(old)},{transform:position(slot)}];
    back.animate(frames,timing).finished.then(()=>back.remove());
   }
   card.dataset.slot=slot;
   card.style.transform=position(slot);
   card.style.setProperty('--alpha',alpha[d]);
   card.style.zIndex=String(9-d*2);
   if(!animate)return;
   // The outermost card reappears at the opposite edge without crossing the stack.
   if(!wrap)card.animate([{transform:position(old)},{transform:position(slot)}],timing);
   if(wrap)card.animate([{opacity:0},{opacity:1}],timing);
   if(slot===0){
    const hide=old<0?'inset(-12px 101% -12px -12px)':'inset(-12px -12px -12px 101%)';
    card.animate([{clipPath:hide},{clipPath:'inset(-12px)'}],timing);
   }
   card.firstChild.animate([{opacity:alpha[Math.abs(old)]??alpha[d]},{opacity:alpha[d]}],timing);
  });
  updateCaption(manual);
  if(animate){
   moving=true;
   caption.animate([{opacity:0},{opacity:0,offset:.48},{opacity:1}],timing).finished.then(()=>{
    moving=false;
    const target=pending;
    pending=null;
    if(target&&target.index!==current)show(target.index,target.manual);
   });
  }
  schedule();
 }
 function updateCaption(manual){
  const item=records[current];
  caption.firstElementChild.setAttribute('aria-live',manual?'polite':'off');
  $('.history-caption small').textContent=item.slice(1,3).filter(Boolean).join(' · ');
  $('.history-caption h3').textContent=item[lang];
  $('.history-nav span').textContent=String(current+1).padStart(2,'0')+' / '+records.length;

 }
 function translate(){
  const copy=labels[document.documentElement.lang]||labels['pt-BR'];
  lang=copy[0];fields.forEach((el,i)=>el.textContent=copy[i+1]);
  prev.setAttribute('aria-label',copy[6]);next.setAttribute('aria-label',copy[7]);
  show(current);
 }
 prev.onclick=()=>show(current-1,true);
 next.onclick=()=>show(current+1,true);
 section.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1),true)}
 };
 stack.onpointerdown=e=>{swiped=false;start=e.clientX;e.target.setPointerCapture(e.pointerId)};
 stack.onpointercancel=()=>start=null;
 stack.onpointerup=e=>{
  if(start==null)return;
  const delta=e.clientX-start;start=null;
  if(Math.abs(delta)>32){swiped=true;show(current+Math.sign(delta),true)}
 };
 section.onfocusin=schedule;section.onfocusout=()=>setTimeout(schedule,0);
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',schedule);
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.45;schedule()},{threshold:.45}).observe(stack);
 translate();
})();
