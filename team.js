(()=>{
 const team=$('#time'), portrait=$('.team-portrait'),thumbs=$('.team-thumbs');
 const profiles=[
  ['Pablo Inisio','Presidente','Presidente','President'],
  ['Luciana Ulrich','Vice-Presidente','Vicepresidenta','Vice President'],
  ['Kelly Katiúscia','Diretora de Eventos','Directora de Eventos','Events Director'],
  ['Mariana Belot','Diretora de Marketing e RP','Directora de Marketing y RR. PP.','Marketing and PR Director'],
  ['Dani Lachter','Diretora de Educação','Directora de Educación','Education Director'],
  ['Duda Cezar','Diretora de Unidades','Directora de Unidades','Chapter Director'],
  ['Stephanie Katherine','Diretora de Associados','Directora de Asociados','Membership Director'],
  ['Lia Germani','Secretária','Secretaria','Secretary'],
  ['Raphaela Lourenço','Diretora de Benefícios e Relações Públicas','Directora de Beneficios y Relaciones Públicas','Director of Benefits and Public Relations']
 ];
 const bios={
  "Pablo Inisio": [
    "Representa a ASPIE, conduz as reuniões da diretoria, acompanha os projetos e zela pelo cumprimento do estatuto da associação.",
    "Representa a la ASPIE, preside las reuniones de la junta y supervisa los proyectos. También prepara a la vicepresidencia para el próximo mandato.",
    "He represents ASPIE, chairs board meetings and oversees its projects. He also prepares the vice president for the next term."
  ],
  "Luciana Ulrich": [
    "Coordena as ações sociais da ASPIE, ajuda a definir as pautas das reuniões e assume a presidência quando necessário.",
    "Coordina las iniciativas solidarias de la ASPIE, ayuda a definir la agenda de las reuniones y asume la presidencia cuando es necesario.",
    "She leads ASPIE’s charitable initiatives, helps set meeting agendas and steps in for the president when needed."
  ],
  "Kelly Katiúscia": [
    "Planeja os eventos da ASPIE, busca patrocínios e coordena equipes e fornecedores para que cada encontro saia do papel.",
    "Planifica los eventos de la ASPIE, busca patrocinadores y coordina a los equipos y proveedores que hacen posible cada encuentro.",
    "She plans ASPIE events, secures sponsorships and coordinates the teams and suppliers behind each gathering."
  ],
  "Mariana Belot": [
    "Cuida de como a ASPIE se apresenta ao público. Planeja campanhas, acompanha os resultados e divulga os eventos no site e nas redes sociais.",
    "Cuida la imagen pública de la ASPIE. Planifica campañas, analiza sus resultados y difunde los eventos en la web y las redes sociales.",
    "She shapes how ASPIE presents itself, plans campaigns, tracks results and promotes events on the website and social media."
  ],
  "Dani Lachter": [
    "Ouve o que os associados querem aprender e reúne especialistas e instituições de ensino para oferecer cursos, oficinas e mentorias.",
    "Escucha lo que los miembros quieren aprender y reúne a especialistas e instituciones educativas para ofrecer cursos, talleres y mentorías.",
    "She listens to what members want to learn and brings in experts and schools to offer courses, workshops and mentoring."
  ],
  "Duda Cezar": [
    "Leva à diretoria as demandas dos associados de diferentes estados, busca parceiros locais e apoia os encontros regionais da ASPIE.",
    "Traslada a la junta las necesidades de los miembros de distintos estados, busca socios locales y apoya los encuentros regionales.",
    "She brings members’ concerns from across Brazil to the board, builds local partnerships and supports regional events."
  ],
  "Stephanie Katherine": [
    "Acolhe novos associados, responde às dúvidas dos membros e reúne sugestões para melhorar a experiência de quem participa da ASPIE.",
    "Da la bienvenida a nuevos miembros, responde a sus dudas y recoge sugerencias para mejorar su experiencia en la ASPIE.",
    "She welcomes new members, answers their questions and gathers feedback to improve their experience at ASPIE."
  ],
  "Lia Germani": [
    "Registra em ata as decisões da diretoria e das assembleias, organiza os documentos da ASPIE e apoia a vice-presidência nas ações sociais.",
    "Redacta las actas de la junta y de las asambleas, organiza los documentos de la ASPIE y apoya a la vicepresidencia en las acciones solidarias.",
    "She records board and assembly decisions, organizes ASPIE’s documents and helps the vice president coordinate charitable initiatives."
  ],
  "Raphaela Lourenço": [
    "Negocia parcerias para o Clube de Benefícios, acompanha quais vantagens os associados usam e cuida da relação da ASPIE com a imprensa.",
    "Negocia alianzas para el Club de Beneficios, analiza qué ventajas utilizan los miembros y gestiona la relación de la ASPIE con la prensa.",
    "She negotiates partnerships for the Benefits Club, tracks which benefits members use and manages ASPIE’s press relations."
  ]
};
 const words={
  'pt-BR':[1,'Conheça','nosso time','Integrante anterior','Próximo integrante'],
  es:[2,'Conoce','a nuestro equipo','Integrante anterior','Siguiente integrante'],
  en:[3,'Meet','our team','Previous member','Next member']
 };
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const photos=profiles.map(([name])=>{
  const img=new Image();
  img.alt=name;
  img.src='assets/time/'+name.split(' ')[0]+'.webp';
  return img;
 });
 const count=profiles.length;
 $('.team-count output').textContent=String(count).padStart(2,'0');
 let current=0,visible=false,timer;
 function schedule(){
  clearTimeout(timer);
  if(visible&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>show(current+1,false),3000);
 }
 const buttons=Array.from({length:6},(_,i)=>{
  const button=document.createElement('button');
  const img=new Image();img.alt='';
  button.append(img);thumbs.append(button);
  button.onclick=()=>show(current+i);
  return button;
 });
 function show(next,manual=true,animate=true){
  current=(next+count)%count;
  const [lang,first,last,prevLabel,nextLabel]=words[document.documentElement.lang];
  const person=profiles[current],photo=photos[current],name=$('.team-person h3'),role=$('.team-person div');
  $('#team-title span').textContent=first;
  $('#team-title em').textContent=last;
  const bio=$('.team-person p');
  bio.textContent=bios[person[0]][lang-1];
  $('.team-prev').setAttribute('aria-label',prevLabel);
  $('.team-next').setAttribute('aria-label',nextLabel);
  $('.team-person').setAttribute('aria-live',manual?'polite':'off');
  name.textContent=person[0];role.textContent=person[lang];
  const old=portrait.lastElementChild;
  portrait.replaceChildren(photo);
  if(animate&&!reduced.matches&&old&&old!==photo){
   portrait.prepend(old);
   const timing={duration:760,easing:'cubic-bezier(.22,.75,.22,1)',fill:'backwards'};
   photo.animate([{clipPath:'inset(0 0 100% 0)',transform:'translateY(-9%) scale(1.1)'},{clipPath:'inset(0)',transform:'none'}],timing)
    .finished.then(()=>{if(portrait.lastElementChild===photo)old.remove()});
   [name,role,bio].forEach((el,i)=>{
    el.getAnimations().forEach(a=>a.cancel());
    el.animate([{opacity:0,transform:'translateY(-24px)'},{opacity:1,transform:'translateY(0)'}],{...timing,delay:i*95,duration:760-i*95});
   });
  }
  buttons.forEach((button,offset)=>{
   const i=(current+offset)%count;
   button.firstChild.src=photos[i].src;
   button.setAttribute('aria-label',profiles[i][0]+', '+profiles[i][lang]);
   button.setAttribute('aria-current',String(offset===0));
  });
  $('.team-count span').textContent=String(current+1).padStart(2,'0');
  $('.team-line div').style.transform='scaleX('+((current+1)/count)+')';
  schedule();
 }
 $('.team-prev').onclick=()=>show(current-1);
 $('.team-next').onclick=()=>show(current+1);
 team.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(current+(e.key==='ArrowLeft'?-1:1))}
 });
 let start;
 portrait.onpointerdown=e=>{start=e.clientX;portrait.setPointerCapture(e.pointerId)};
 portrait.ondragstart=()=>false;
 portrait.onpointerup=e=>{if(Math.abs(start-e.clientX)>45)show(current+(start>e.clientX?1:-1))};
 show(0,false,false);
 new MutationObserver(()=>show(current,false,false)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 new IntersectionObserver(([e])=>{visible=e.intersectionRatio>=.4;schedule()},{threshold:.4}).observe(portrait);
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',schedule);
})();
