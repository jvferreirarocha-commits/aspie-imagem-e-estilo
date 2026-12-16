(()=>{
 const section=$('#beneficios'),track=$('.panels'),description=$('.benefit-bottom p');
 const translations={
  'pt-BR':[
   ['Benefícios de ser associado','Mais conexões.','Mais possibilidades.','Benefício anterior','Próximo benefício'],
   ['Networking','profissional','Conheça colegas de todo o Brasil e troque indicações para novos projetos.'],
   ['Eventos e','congressos','Encontre especialistas e debata tendências de imagem, moda e beleza.'],
   ['Capacitação','contínua','Aprenda novas técnicas em oficinas e leve a prática para seus atendimentos.'],
   ['Visibilidade','profissional','Apresente seu trabalho a outros profissionais nos encontros da ASPIE.'],
   ['Parcerias','exclusivas','Conheça marcas parceiras e descubra oportunidades para associados.'],
   ['Fortalecimento','da categoria','Some sua voz à de quem trabalha pelo reconhecimento da profissão.']
  ],
  es:[
   ['Beneficios de ser socio','Más conexiones.','Más posibilidades.','Beneficio anterior','Siguiente beneficio'],
   ['Networking','profesional','Conoce a colegas de todo Brasil e intercambia contactos para nuevos proyectos.'],
   ['Eventos y','congresos','Conoce a especialistas y debate tendencias de imagen, moda y belleza.'],
   ['Formación','continua','Aprende técnicas en talleres y aplícalas en tus consultas.'],
   ['Visibilidad','profesional','Presenta tu trabajo a otros profesionales en los encuentros de ASPIE.'],
   ['Alianzas','exclusivas','Conoce a marcas colaboradoras y descubre oportunidades para socios.'],
   ['Fortalecer','el sector','Suma tu voz a quienes trabajan por el reconocimiento de la profesión.']
  ],
  en:[
   ['Membership benefits','More connections.','More possibilities.','Previous benefit','Next benefit'],
   ['Professional','networking','Meet peers across Brazil and exchange referrals for new projects.'],
   ['Events and','conferences','Meet experts and discuss trends in image, fashion and beauty.'],
   ['Continuing','education','Learn new techniques in workshops and use them in client consultations.'],
   ['Professional','visibility','Showcase your work to fellow professionals at ASPIE events.'],
   ['Exclusive','partnerships','Meet partner brands and discover opportunities for members.'],
   ['A stronger','profession','Join fellow members in advocating for recognition of your profession.']
  ]
 };
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let active=false,index=0,delay,busy=false,pending=0,items,labels;
 const cards=Array.from({length:6},(_,i)=>{
  const card=document.createElement('div');
  card.className='panel';
  card.innerHTML='<img alt="" draggable="false" src="assets/benefit'+(i+1)+'.webp"><h3><span></span><span></span></h3>';
  track.append(card);
  return {card,title:card.lastElementChild};
 });
 function fit(){
  const width=track.clientWidth;
  for(const {card,title} of cards){
   title.style.fontSize='';
   const widest=Math.max(...Array.from(title.children,s=>s.offsetWidth));
   const limit=Math.min(width*(width<=900 ? .86 : .60),card.offsetWidth*1.72);
   if(widest>limit)title.style.fontSize=parseFloat(getComputedStyle(title).fontSize)*limit/widest+'px';
  }
 }
 function autoslide(){
  clearTimeout(delay);
  if(active&&!reduced.matches&&!document.hidden)delay=setTimeout(()=>move(1,false),4000);
 }
 function localize(){
  [labels,...items]=translations[document.documentElement.lang]||translations['pt-BR'];
  ['#benefit-label','#benefit-heading span','#benefit-heading em'].forEach((s,i)=>$(s).textContent=labels[i]);
  $('.back').setAttribute('aria-label',labels[3]);
  $('.forward').setAttribute('aria-label',labels[4]);
  $('.benefit-bottom .join-link').textContent=copy.join;
  cards.forEach(({title},i)=>Array.from(title.children,(el,j)=>el.textContent=items[i][j]));
  description.textContent=items[index][2];
  $('.announcement').textContent=items[index].slice(0,2).join(' ');
  fit();autoslide();
 }
 const position=i=>(i-index+9)%6-3;
 const transform=d=>'translate3d(calc(var(--offset) * '+d+'),0,0) scale('+(d ? .68 : 1)+')';
 function settle(){
  cards.forEach(({card,title},i)=>{
   const d=position(i);
   card.style.transform=transform(d);
   card.style.visibility=Math.abs(d)>1?'hidden':'visible';
   title.style.opacity=d?0:1;
  });
 }
 async function move(step,manual=true){
  if(busy){pending=step;return}
  clearTimeout(delay);
  busy=true;
  autoslide();
  const animations=[];
  const animate=(el,frames,duration,easing='linear')=>{
   if(!reduced.matches)animations.push(el.animate(frames,{duration,easing,fill:'both'}));
  };
  // Keep the outgoing and incoming captions attached to their own photographs.
  cards.forEach(({card,title},i)=>{
   const from=position(i),to=from-step;
   if(Math.abs(from)>1&&Math.abs(to)>1)return;
   card.style.visibility='visible';
   animate(card,[{transform:transform(from)},{transform:transform(to)}],1350,'cubic-bezier(.57,0,.24,1)');
   if(!from)animate(title,[{opacity:1},{opacity:.95,offset:.27},{opacity:0}],540);
   if(!to)animate(title,[
    {opacity:0,transform:'translateX('+step*13+'%)'},
    {opacity:0,offset:.16},{opacity:1,offset:.46,transform:'translateX('+step*4+'%)'},
    {opacity:1,transform:'translateX(0)'}],1250);
  });
  index=(index+step+6)%6;
  const prev=description.cloneNode(true);
  prev.style.cssText='position:absolute;left:0;width:'+description.offsetWidth+'px';
  prev.setAttribute('aria-hidden','true');
  description.after(prev);
  description.textContent=items[index][2];
  animate(prev,[{opacity:1},{opacity:0,transform:'translateX('+-step*42+'px)'}],330);
  animate(description,[{opacity:0,transform:'translateX('+step*60+'px)'},{opacity:0,offset:.36},{opacity:1,transform:'none'}],1100,'ease-in-out');
  $('.announcement').setAttribute('aria-live',manual?'polite':'off');
  $('.announcement').textContent=items[index].slice(0,2).join(' ');
  await Promise.allSettled(animations.map(a=>a.finished));
  settle();prev.remove();animations.forEach(a=>a.cancel());
  busy=false;
  if(pending){const next=pending;pending=0;move(next)}
 }
 $('.back').onclick=()=>move(-1);
 $('.forward').onclick=()=>move(1);
 section.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
 });
 let start;
 track.onpointerdown=e=>{start=e.clientX;track.setPointerCapture(e.pointerId)};
 track.onpointerup=e=>{if(Math.abs(e.clientX-start)>40)move(e.clientX<start?1:-1);start=null};
 track.onpointercancel=()=>start=null;
 localize();settle();
 document.fonts.ready.then(fit);
 new ResizeObserver(fit).observe(track);
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 new IntersectionObserver(([entry])=>{
  active=entry.intersectionRatio>=.5;
  autoslide();
 },{threshold:.5}).observe(track);
 document.addEventListener('visibilitychange',autoslide);
 reduced.addEventListener('change',autoslide);
})();
