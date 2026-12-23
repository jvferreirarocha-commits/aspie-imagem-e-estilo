(()=>{
 const media=$('.event-media'),movie=$('.movie video'),playButton=$('#movie-play'),sound=$('#movie-audio');
 const photos=$('.event-set').cloneNode(true);
 photos.setAttribute('aria-hidden','true');
 $('.event-strip').append(photos);
 new ResizeObserver(([entry])=>{
  media.style.setProperty('--height',entry.contentRect.height+'px');
 }).observe(media);
 const strings={
  'pt-BR':[$('.events-copy .eyebrow').textContent,$('#events-heading span').textContent,$('#events-heading em').textContent,$('.events-copy p').textContent,'Conheça nossos eventos','Ativar som','Silenciar','Jornada ASPIE em São Paulo'],
  es:['Eventos y experiencias','Donde se encuentran los profesionales.','Y comienzan nuevas historias.','En los congresos y en la Experiência ASPIE, la conversación que empieza en una charla continúa durante el café. De ese intercambio entre colegas nacen ideas para las consultas, colaboraciones y amistades.','Conoce nuestros eventos','Activar sonido','Silenciar','Jornada ASPIE en São Paulo'],
  en:['Events and experiences','Where professionals meet.','And new stories begin.','At ASPIE conferences and Experiência ASPIE events, conversations that begin during a talk continue over coffee. Those exchanges spark ideas for client consultations, collaborations and friendships.','Explore our events','Unmute','Mute','ASPIE gathering in São Paulo']
 };
 function controls(){
  const words=strings[document.documentElement.lang];
  playButton.setAttribute('aria-label',movie.paused?copy.play:copy.pause);
  playButton.querySelector('path').setAttribute('d',movie.paused?'M6 4L19 12L6 20Z':'M8 5v14M16 5v14');
  sound.setAttribute('aria-label',words[movie.muted?5:6]);
  sound.querySelector('path:last-child').setAttribute('d',movie.muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q6 7 0 14');
 }
 function localize(){
  const words=strings[document.documentElement.lang];
  ['.events-copy .eyebrow','#events-heading span','#events-heading em','.events-copy p','.event-links .events-link'].forEach((s,i)=>$(s).textContent=words[i]);
  $('.event-links .join-link').textContent=copy.join;
  movie.setAttribute('aria-label',words[7]);
  controls();
 }
 localize();
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false,paused=reduced.matches;
 function refresh(){
  if(visible&&!paused&&!document.hidden)movie.play().catch(controls);
  else movie.pause();
 }
 playButton.onclick=()=>{paused=!movie.paused;refresh()};
 sound.onclick=()=>{movie.muted=!movie.muted;controls()};
 for(const type of ['play','pause','volumechange'])movie.addEventListener(type,controls);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(movie);
 document.addEventListener('visibilitychange',refresh);
 reduced.addEventListener('change',()=>{paused=reduced.matches;refresh()});
})();
