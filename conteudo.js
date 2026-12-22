const siteOriginal=(()=>{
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
    "Ouve o que os associados querem aprender e reúne especialistas e instituições de ensino para oferecer cursos, encontros online e mentorias.",
    "Escucha lo que los miembros quieren aprender y reúne a especialistas e instituciones educativas para ofrecer cursos, encuentros en línea y mentorías.",
    "She listens to what members want to learn and brings in experts and schools to offer courses, online sessions and mentoring."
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

 const translations={
  'pt-BR':[
   ['Benefícios de ser associado','Mais conexões.','Mais possibilidades.','Benefício anterior','Próximo benefício'],
   ['Networking','profissional','Conheça colegas de todo o Brasil e troque indicações para novos projetos.'],
   ['Eventos e','congressos','Encontre especialistas e debata tendências de imagem, moda e beleza.'],
   ['Capacitação','contínua','Aprenda novas técnicas nos encontros online e aplique-as nos seus atendimentos.'],
   ['Visibilidade','profissional','Apresente seu trabalho a outros profissionais nos encontros da ASPIE.'],
   ['Parcerias','exclusivas','Conheça marcas parceiras e descubra oportunidades para associados.'],
   ['Fortalecimento','da categoria','Some sua voz à de quem trabalha pelo reconhecimento da profissão.']
  ],
  es:[
   ['Beneficios de ser socio','Más conexiones.','Más posibilidades.','Beneficio anterior','Siguiente beneficio'],
   ['Networking','profesional','Conoce a colegas de todo Brasil e intercambia contactos para nuevos proyectos.'],
   ['Eventos y','congresos','Conoce a especialistas y debate tendencias de imagen, moda y belleza.'],
   ['Formación','continua','Aprende técnicas en los encuentros en línea y aplícalas en tus consultas.'],
   ['Visibilidad','profesional','Presenta tu trabajo a otros profesionales en los encuentros de ASPIE.'],
   ['Alianzas','exclusivas','Conoce a marcas colaboradoras y descubre oportunidades para socios.'],
   ['Fortalecer','el sector','Suma tu voz a quienes trabajan por el reconocimiento de la profesión.']
  ],
  en:[
   ['Membership benefits','More connections.','More possibilities.','Previous benefit','Next benefit'],
   ['Professional','networking','Meet peers across Brazil and exchange referrals for new projects.'],
   ['Events and','conferences','Meet experts and discuss trends in image, fashion and beauty.'],
   ['Continuing','education','Learn new techniques in online sessions and use them in client consultations.'],
   ['Professional','visibility','Showcase your work to fellow professionals at ASPIE events.'],
   ['Exclusive','partnerships','Meet partner brands and discover opportunities for members.'],
   ['A stronger','profession','Join fellow members in advocating for recognition of your profession.']
  ]
 };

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

 const copy={
 'pt-BR':[
 ['Dúvidas comuns','Perguntas','frequentes','Associar-se','Entre em contato','Três participantes conversam em um evento da ASPIE'],
 ['Quais são os benefícios de se associar à ASPIE?','Você participa de encontros online mensais e de grupos de networking no WhatsApp, além de acompanhar a programação da sua unidade. No Clube de Benefícios, você tem 10% de desconto na Studio Immagine e acesso às ofertas de outras marcas parceiras.'],
 ['Como faço para me associar?','Separe os documentos exigidos para a sua modalidade. Clique em “Entrar” no canto superior direito do site e selecione “Cadastre-se”. Preencha seus dados, escolha a modalidade e envie os documentos. Você só receberá o link de pagamento após a aprovação da ASPIE.'],
 ['Como funciona o desconto na Studio Immagine?','Associados recebem um cupom de 10% de desconto na Studio Immagine, que produz materiais para consultoria de imagem e coloração pessoal. O desconto não vence e pode ser usado quantas vezes você quiser. Consulte a seção Benefícios na área do associado.'],
 ['Como são os encontros online?','Uma vez por mês, os associados participam de um encontro online de uma hora. Convidados e palestrantes do setor compartilham técnicas e experiências da prática profissional.'],
 ['A ASPIE realiza eventos presenciais?','Sim. O Congresso ASPIE e a Experiência ASPIE fazem parte da programação presencial. Consulte as condições de inscrição e os valores de cada evento.'],
 ['Onde consulto o calendário de eventos?','Para saber as datas dos próximos encontros online e presenciais, clique em “Entre em contato” e peça a programação à equipe pelo WhatsApp.'],
 ['Como funciona o networking entre associados?','No grupo de WhatsApp da ASPIE, você pode trocar experiências com outros profissionais, discutir desafios dos atendimentos e encontrar colegas para desenvolver parcerias.'],
 ['Como funcionam as unidades da ASPIE?','As unidades reúnem profissionais de uma mesma região. Cada uma tem seu próprio grupo de WhatsApp e organiza encontros locais. Entre em contato para saber qual unidade atende sua região.']],
 en:[
 ['Common questions','Frequently asked','questions','Join ASPIE','Contact us','Three participants talking at an ASPIE event'],
 ['What are the benefits of joining ASPIE?','Members have access to monthly online sessions, WhatsApp networking groups, and local activities. The Benefits Club offers 10% off at Studio Immagine and special offers from other partners.'],
 ['How do I join?','Gather the required documents. Click “Sign in” at the top right, then select “Cadastre-se” to register. Enter your details, choose your membership category and upload your documents. You will receive a payment link only after ASPIE approves your application.'],
 ['How does the Studio Immagine discount work?','Members receive a 10% discount code for Studio Immagine, a supplier of image consulting and personal color analysis materials. The discount never expires and can be used repeatedly. See Benefits in the member area.'],
 ['What are the online sessions like?','Every month, members meet online for an hour with guest speakers who share techniques and experiences from their work.'],
 ['Does ASPIE hold in-person events?','Yes. In-person events include the ASPIE Congress and Experiência ASPIE. Check the registration terms and fees for each event.'],
 ['Where can I find the event calendar?','Select “Contact us” to request dates for upcoming online and in-person events via WhatsApp.'],
 ['How do members network?','Our WhatsApp group is a place to share experiences, discuss challenges in client work and find colleagues for joint projects.'],
 ['How do local units work?','Each unit connects professionals in the same area through its own WhatsApp group and local events. Contact us to find your nearest unit.']],
 es:[
 ['Dudas comunes','Preguntas','frecuentes','Asociarse','Contáctanos','Tres participantes conversan en un evento de ASPIE'],
 ['¿Qué beneficios tiene asociarse a ASPIE?','Tendrás acceso a encuentros mensuales en línea, grupos de networking en WhatsApp, y actividades de tu unidad. El Club de Beneficios ofrece un 10 % de descuento en Studio Immagine y promociones de otras marcas asociadas.'],
 ['¿Cómo puedo asociarme?','Prepara los documentos requeridos. Haz clic en “Entrar” en la esquina superior derecha y selecciona “Cadastre-se” para registrarte. Completa tus datos, elige la modalidad y envía los documentos. Solo recibirás el enlace de pago después de que ASPIE apruebe tu solicitud.'],
 ['¿Cómo funciona el descuento en Studio Immagine?','Los socios reciben un cupón del 10 % de descuento en Studio Immagine, que fabrica materiales de asesoría de imagen y colorimetría personal. El descuento no caduca y se puede usar tantas veces como quieras. Consulta Beneficios en el área de socios.'],
 ['¿Cómo son los encuentros en línea?','Cada mes, los socios participan en una sesión de una hora con invitados del sector que comparten técnicas y experiencias profesionales.'],
 ['¿ASPIE organiza eventos presenciales?','Sí. Organizamos el Congreso ASPIE y la Experiência ASPIE. Consulta las condiciones de inscripción y los precios de cada evento.'],
 ['¿Dónde puedo consultar el calendario de eventos?','Pulsa “Contáctanos” para pedir por WhatsApp las fechas de los próximos encuentros en línea y presenciales.'],
 ['¿Cómo puedo conectar con otros socios?','En el grupo de WhatsApp de ASPIE puedes intercambiar experiencias, compartir dudas sobre las consultas y encontrar colegas para colaborar.'],
 ['¿Cómo funcionan las unidades de ASPIE?','Cada unidad reúne a profesionales de la misma zona, tiene su propio grupo de WhatsApp y organiza encuentros locales. Contáctanos para conocer la unidad más cercana.']]
 }

 return {profiles,bios,translations,records,copy}
})()
const siteContent=(()=>{
 const siteBase=new URL('.',document.currentScript.src)
 const mainKey='aspie:site:published:1',draftKey='aspie:site:draft:1'
 const board=!!document.querySelector('#siteEditor')
 const preview=window.parent!==window&&location.search==='?previa'&&sessionStorage.getItem('aspie-demo')==='board'
 // read e as chaves ficam para o painel (pagina.js, calendario.js) até ele passar a ler da API.
 function read(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
 // Conteúdo publicado vem da API (na prévia do painel, o rascunho). Sem resposta em 2 s, fica o texto original do HTML.
 let data={},carregando
 function carregar(){
  carregando??=board?Promise.resolve():fetch(preview?'/api/diretoria/site/previa':'/api/publico/site',
   {credentials:'same-origin',headers:{Accept:'application/json'},signal:AbortSignal.timeout?.(2000)})
   .then(r=>r.ok?r.json():null)
   .then(r=>{
    // Sem nada publicado o PHP manda [] em vez de {}.
    if(r?.data&&typeof r.data==='object'&&!Array.isArray(r.data))data=r.data
   },()=>{})
   // Conteúdo mal formado não pode travar a home: carregar() sempre resolve.
   .then(listas)
   .catch(erro=>console.error('Conteúdo do site ignorado:',erro))
  return carregando
 }
 const schema={
  capa:['Capa','main',['h1','h1 em','main section p','.actions .join-link','.actions a:last-child'],['Título','Destaque','Apresentação','Botão principal','Botão do Instagram'],'main video'],
  sobre:['Sobre a ASPIE','#sobre',['.about-copy .eyebrow','#about-title span','#about-title em','.intro','.detail','#join','#talk'],['Seção','Título','Destaque','Introdução','Descrição','Botão de associação','Botão de contato']],
  beneficios:['Benefícios','#beneficios',['#benefit-label','#benefit-heading span','#benefit-heading em'],['Seção','Título','Destaque']],
  eventos:['Eventos','#eventos',['.events-copy .eyebrow','#events-heading span','#events-heading em','.events-copy p','.event-links button'],['Seção','Título','Destaque','Descrição','Botão'],'.movie video'],
  time:['Equipe da ASPIE','#time',['#team-title span','#team-title em'],['Título','Destaque']],
  trajetoria:['Nossa trajetória','#trajetoria',['.history-label','#history-title span','#history-title em','#trajetoria>p'],['Seção','Título','Destaque','Descrição']],
  feedbacks:['Depoimentos','#feedbacks',[],[]],
  faq:['Perguntas frequentes','#faq',['#faq .eyebrow','#faq-title span','#faq-title em','.faq-cta .join-link','.faq-cta a:last-child'],['Seção','Título','Destaque','Botão de associação','Botão de contato'],'.faq-photo img'],
  rodape:['Rodapé','#rodape',['.foot-invite h2 span','.foot-invite h2 em','.foot-photo a'],['Título','Destaque','Botão'],'.foot-photo img'],
  planos:['Capa de Planos','.plans-hero',['.plans-hero h1 span','.plans-hero em','.plans-hero p'],['Título','Destaque','Descrição'],'.plans-cover'],
  modalidades:['Modalidades','#modalidades',['.members-copy .eyebrow','#members-title span','#members-title em','.members-copy p',...[2,1,3,4].map(i=>'.member-type:nth-child('+i+') dd')],['Seção','Título','Destaque','Introdução','Estudante','Efetivo','Afiliado','Honorário']],
  etapas:['Como se associar','#como-se-associar',['#steps-title span','#steps-title em',...[1,2,3,4].flatMap(i=>['h3','p'].map(el=>'#como-se-associar li:nth-child('+i+') '+el))],['Título','Destaque',...[1,2,3,4].flatMap(i=>['Passo '+i,'Descrição '+i])]],
  certificacoes:['Certificações','#certificacoes',['#cert-title span','#cert-title em','.cert-copy p'],['Título','Destaque','Descrição'],'#certificacoes img'],
  convite:['Convite','#junte-se',['#join-title span','#join-title em','.invite-copy p'],['Título','Destaque','Descrição'],'#junte-se img']
 }
 const isPlan=id=>Object.keys(schema).indexOf(id)>=9
 const originals={
  time:siteOriginal.profiles.map(([name,role,es,en])=>{
   const [bio,bioES,bioEN]=siteOriginal.bios[name]
   return {name,role,es,en,bio,bioES,bioEN,photo:'/assets/time/'+name.split(' ')[0]+'.webp'}
  }),
  beneficios:siteOriginal.translations['pt-BR'].slice(1).map(([title,extra,text],i)=>({title,extra,text,ref:i+1,photo:'/assets/benefit'+(i+1)+'.webp'})),
  trajetoria:siteOriginal.records.map(([file,date,place,title,es,en])=>({date:date.split('.').reverse().join('-'),place,title,es,en,photo:'/assets/trajetoria/'+file+'.webp?v=38'})),
  faq:siteOriginal.copy['pt-BR'].slice(1).map(([question,answer],i)=>({question,answer,ref:i+1}))
 }
 // Lista da API só se for array; item que não é objeto fica de fora.
 const items=id=>{const lista=data[id]?.items;return Array.isArray(lista)?lista.filter(x=>x&&typeof x==='object'):originals[id]}
 let database
 const urls=new Map()
 function file(id,blob){
  database??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('aspie-pagina',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('photos')
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
  })
  return database.then(db=>new Promise((resolve,reject)=>{
   const tx=db.transaction('photos',blob?'readwrite':'readonly'),s=tx.objectStore('photos')
   const req=blob?s.put(blob,id):s.get(id)
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
  }))
 }
 function image(el,id){
  if(!el||typeof id!=='string'||!id)return
  el.dataset.asset=id
  const prop=el.tagName==='VIDEO'?'poster':'src'
  const set=url=>{if(el.dataset.asset===id&&el.getAttribute(prop)!==url)el[prop]=url}
  if(id.startsWith('/assets/'))return set(new URL(id.slice(1),siteBase).href)
  if(id.startsWith('/api/publico/site/fotos/'))return set(new URL(id,location.origin).href)
  if(!id.startsWith('photo:'))return
  if(!urls.has(id))urls.set(id,file(id).then(blob=>URL.createObjectURL(blob)))
  urls.get(id).then(set).catch(()=>{el.alt='Imagem indisponível'})
 }
 const get=sel=>document.querySelector(sel)
 // Listas de fotos da home: precisam estar no lugar antes de script.js e feedbacks.js duplicarem as faixas.
 function listas(){
  if(board||!get('#sobre'))return
  const lista=id=>Array.isArray(data[id]?.items)
  if(lista('sobre'))for(const [sel,key] of [['.grande','photo'],['.pequena','second']]){
   get('.gallery '+sel).replaceChildren(...items('sobre').map((x,i)=>{
    const img=new Image();image(img,x[key]);img.alt='';if(!i)img.className='current';return img
   }))
  }
  if(lista('eventos')){
   const set=get('.event-set'),original=set.firstElementChild
   set.replaceChildren(...items('eventos').map(x=>{const card=original.cloneNode(true);image(card.firstElementChild,x.photo);return card}))
  }
  if(lista('feedbacks')){
   const group=get('.ao-group'),original=group.firstElementChild
   group.replaceChildren(...items('feedbacks').map(x=>{
    const fig=original.cloneNode(true),caption=fig.querySelector('figcaption')
    fig.querySelector('blockquote span').textContent=x.text
    caption.lastChild.textContent=x.name
    image(fig.querySelector('img'),x.photo);return fig
   }))
  }
 }
 function finish(){return carregar().then(aplicar)}
 function aplicar(){
  const plans=!!get('.plans-cover')
  const apply=()=>{
   if(document.documentElement.lang!=='pt-BR')return
   for(const [id,[,,selectors]] of Object.entries(schema)){
    if(plans!==isPlan(id))continue
    selectors.forEach((s,i)=>{
     const el=get(s),v=data[id]?.fields?.[i]
     if(el&&v){if(s==='h1')el.firstChild.nodeValue=v;else el.textContent=v}
    })
   }
  }
  for(const [id,[,,,,sel]] of Object.entries(schema))if(sel&&plans===isPlan(id)&&data[id]?.photo)image(get(sel),data[id].photo)
  document.querySelectorAll('[data-asset]').forEach(el=>image(el,el.dataset.asset))
  apply();new MutationObserver(()=>queueMicrotask(apply)).observe(document.documentElement,{attributeFilter:['lang']})
  if(preview){
   document.documentElement.lang='pt-BR'
   document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true)
   const id=location.hash.slice(1)
   if(Object.hasOwn(schema,id)){
    const focus=()=>requestAnimationFrame(()=>get(schema[id][1])?.scrollIntoView({block:'center',behavior:'instant'}))
    focus();window.addEventListener('resize',focus);document.fonts.ready.then(focus)
   }
  }
 }
 return {mainKey,draftKey,read,get data(){return data},carregar,schema,originals,isPlan,items,file,image,finish}
})()
