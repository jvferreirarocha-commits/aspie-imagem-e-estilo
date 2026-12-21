const $=selector=>document.querySelector(selector);

const messages={
 'pt-BR':{flag:'br',label:'Idioma: Português',login:'Entrar',join:'Associe-se',more:'Veja mais da ASPIE',first:'A imagem nos une.',last:'O futuro nos inspira.',body:$('section p').textContent,play:'Reproduzir vídeo',pause:'Pausar vídeo',title:document.title},
 es:{flag:'es',label:'Idioma: Español',login:'Entrar',join:'Asóciate',more:'Más sobre ASPIE',first:'La imagen nos une.',last:'El futuro nos inspira.',body:'Conectamos a profesionales de la imagen, la moda y la belleza para fortalecer y transformar el mercado brasileño.',play:'Reproducir vídeo',pause:'Pausar vídeo',title:'ASPIE | Asociación de Profesionales de Imagen y Estilo'},
 en:{flag:'us',label:'Language: English',login:'Sign in',join:'Join ASPIE',more:'More about ASPIE',first:'Image unites us.',last:'The future inspires us.',body:'We bring image, fashion and beauty professionals together to strengthen and transform the industry in Brazil.',play:'Play video',pause:'Pause video',title:'ASPIE | Association of Image and Style Professionals'}
};
let copy=messages['pt-BR'];
const about={
 'pt-BR':['Sobre a ASPIE','Diferentes estilos.','Um mesmo propósito.',$('.intro').textContent,$('.detail').textContent,'Junte-se a nós','Fale conosco','Olá! Quero me associar à ASPIE. Como faço a inscrição?','Próximas fotos','Fotos anteriores'],
 es:['Sobre ASPIE','Distintos estilos.','Un mismo propósito.','Desde 2024, la Asociación de Profesionales de Imagen y Estilo reúne a profesionales de la imagen, la moda y la belleza de todo Brasil.','En los congresos, en la Experiência ASPIE y en los encuentros en línea, nuestros socios comparten experiencias, aprenden nuevas técnicas y crean alianzas.','Únete a ASPIE','Contáctanos','¡Hola! Quiero asociarme a ASPIE. ¿Cómo me inscribo?','Siguientes fotos','Fotos anteriores'],
 en:['About ASPIE','Different styles.','One shared purpose.','Since 2024, the Association of Image and Style Professionals has brought together image, fashion and beauty professionals from across Brazil.','At conferences, Experiência ASPIE events and online sessions, our members share experiences, learn new techniques and build partnerships.','Join ASPIE','Contact us','Hello! I would like to join ASPIE. How can I register?','Next photos','Previous photos']
};
const gallery=$('.gallery');
let stopped=matchMedia('(prefers-reduced-motion: reduce)').matches, visible=false, timer, slide=0;
function localizeGallery(){
 const values=about[document.documentElement.lang];
 ['.eyebrow','#about-title span','#about-title em','.intro','.detail','#join','#talk'].forEach((selector,i)=>$(selector).textContent=values[i]);

 $('#advance').setAttribute('aria-label',values[8]);
 $('#previous').setAttribute('aria-label',values[9]);
}
function advance(step=1){
 const total=gallery.querySelector(".grande").children.length;slide=(slide+step+total)%total;
 for(const frame of gallery.querySelectorAll('.frame')){
  frame.querySelector('.current').classList.remove('current');
  frame.children[slide].classList.add('current');
 }
}
function schedule(){
 clearInterval(timer);
 if(entranceDone&&visible&&!stopped&&!document.hidden)timer=setInterval(advance,2000);
}
$('#advance').onclick=()=>{advance();schedule()};
$('#previous').onclick=()=>{advance(-1);schedule()};
document.addEventListener('visibilitychange',schedule);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting&&entry.intersectionRatio>=0.25;schedule()},{threshold:0.25}).observe(gallery);
function translate(lang){
 if(!Object.hasOwn(messages,lang))lang='pt-BR';
 copy=messages[lang];

 localizeGallery();
 document.title=copy.title;
 $('#whatsapp-fixo').setAttribute('aria-label',{'pt-BR':'Falar com a ASPIE pelo WhatsApp',en:'Contact ASPIE on WhatsApp',es:'Contactar a ASPIE por WhatsApp'}[lang]);
 const foot={
  'pt-BR':['Faça parte da','Associar-se','Participantes reunidos em um encontro da ASPIE','Todos os direitos reservados','Desenvolvido por Elevare'],
  en:['Join','Join ASPIE','Participants at an ASPIE event','All rights reserved','Developed by Elevare'],
  es:['Forma parte de','Asociarse','Participantes en un encuentro de ASPIE','Todos los derechos reservados','Desarrollado por Elevare']
 }[lang];
 $('.foot-invite h2 span').textContent=foot[0];
 $('.foot-photo .join-link').textContent=foot[1];
 $('.foot-photo img').alt=foot[2];
 $('.foot-end span').textContent='© ASPIE. '+foot[3]+'.';
 $('.foot-end span:last-child').textContent=foot[4];
 $('#switcher').setAttribute('aria-label',copy.label);
 $('#switcher use').setAttribute('href','#'+copy.flag);
 $('h1').firstChild.nodeValue=copy.first;
 $('h1 em').textContent=copy.last;
 for(const [selector,key] of [['section p','body'],['.actions .join-link','join'],['.actions a:last-child','more'],['.login span','login']])$(selector).textContent=copy[key];

 $('.pause').setAttribute('aria-label',$('video').paused?copy.play:copy.pause);
}
setupLanguage(translate);
const video=document.querySelector('video');
const control=document.querySelector('.pause');
function update(){
  control.hidden=false;
  control.setAttribute('aria-label',video.paused?copy.play:copy.pause);
  control.querySelector('path').setAttribute('d',video.paused?'M6 4L19 12L6 20Z':'M8 5v14M16 5v14');
}
function play(){video.play().catch(update)}
video.addEventListener('playing',update);
video.addEventListener('pause',update);
video.addEventListener('error',()=>control.hidden=true);
const heroMotion=matchMedia('(prefers-reduced-motion: reduce)');
let heroVisible=false,heroEnabled=!heroMotion.matches;
function syncHero(){
 if(!heroEnabled||!heroVisible||document.hidden)video.pause();
 else if(video.paused)play();
}
control.onclick=()=>{
 heroEnabled=video.paused;
 syncHero();
};
heroMotion.addEventListener('change',e=>{if(e.matches){heroEnabled=false;syncHero()}});
document.addEventListener('visibilitychange',syncHero);
new IntersectionObserver(([entry])=>{
 heroVisible=entry.isIntersecting;
 syncHero();
}).observe(video);
if(!heroEnabled)update();

const bar=$('header'), logo=$('header img'), aboutSection=$('#sobre');
const darkLogo=new Image();
darkLogo.src='assets/aspie-black.webp';
const aboutBand=aboutSection.parentElement;
function syncBar(){
 const rect=aboutBand.getBoundingClientRect(), y=bar.offsetHeight/2;
 const eventsRect=$('.events-team').getBoundingClientRect();
 const eventsVisible=eventsRect.top<=y && eventsRect.bottom>y;
 const onWhite=($("#feedbacks").getBoundingClientRect().top<=y && $("#rodape").getBoundingClientRect().top>y) || eventsVisible || (rect.top<=y && rect.bottom>y);
 bar.classList.toggle("on-blue",rect.bottom<=y && !onWhite);
 if(onWhite===bar.classList.contains('on-white'))return;
 bar.classList.toggle('on-white',onWhite);
 logo.src=onWhite?darkLogo.src:'assets/aspie.webp';
}
window.addEventListener('scroll',syncBar,{passive:true});
window.addEventListener('resize',syncBar);
window.addEventListener('pageshow',syncBar);
syncBar();

// Reveal both columns together, then start the carousel after the controls settle.
let entranceDone=stopped;
if(!entranceDone){
 const firstGroup=aboutSection.querySelectorAll('.about-copy > :not(.contact), .frame');
 const controls=aboutSection.querySelectorAll('.contact, .gallery-tools');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const animations=[];
 aboutSection.classList.add('awaiting-entry');
 function finishEntry(){
  if(entranceDone)return;
  entranceDone=true;
  observer.disconnect();
  aboutSection.classList.remove('awaiting-entry');
  for(const animation of animations)animation.cancel();
  schedule();
 }
 function reveal(){
  observer.disconnect();
  aboutSection.classList.remove('awaiting-entry');
  if(motion.matches||!Element.prototype.animate)return finishEntry();
  for(const group of [firstGroup,controls]){
   const last=group===controls;
   for(const node of group){
    animations.push(node.animate([
     {opacity:0,transform:last?'translateY(13px)':'translateY(26px)'},
     {opacity:1,transform:'translateY(0)'}
    ],{duration:last?440:720,delay:last?720:0,easing:'cubic-bezier(.22,.75,.22,1)',fill:'backwards'}));
   }
  }
  Promise.allSettled(animations.map(a=>a.finished)).then(finishEntry);
 }
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting))reveal();
 },{rootMargin:'0px 0px -80px 0px'});
 observer.observe(aboutSection);
 aboutSection.addEventListener('focusin',finishEntry,{once:true});
 motion.addEventListener('change',()=>{stopped=motion.matches;finishEntry();schedule()});
}
