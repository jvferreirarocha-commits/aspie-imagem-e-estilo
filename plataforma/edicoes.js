// Para publicar edições externas, preencha esta lista em ordem da mais nova à mais antiga.
// { id:'vol-1', title:'Título', label:'Edição 01', description:'Resumo', cover:'capa.webp',
//   url:'https://...', pages:40, articles:[{title:'Artigo', image:'foto.webp', url:'https://...', author:'Nome'}] }
// Um catálogo real substitui integralmente a demonstração.
const magazineIssues = []
const magazineSamples = [
 ['05','Dezembro','A força da presença','Raphaela','#172637','Como uma escolha de cor, um gesto ou o corte de uma peça mudam a forma como nos apresentamos.',[
 ['Estilo','O que faz um look ter assinatura?','time/Mariana','Abra o álbum do celular e procure três fotos em que você se reconhece de imediato. Deixe a ocasião de lado por um instante. Pode ser que uma camisa branca apareça nas três. Ou que, mesmo com roupas diferentes, você sempre dobre a manga até a mesma altura.','São pequenas repetições que dão continuidade à nossa imagem. Faça um teste amanhã. Escolha uma dessas marcas pessoais e leve-a para uma combinação que você nunca usou. O detalhe familiar pode ser o ponto de partida para experimentar.'],
 ['Cores','Um ponto de cor muda tudo','galeria/sephora/macarons','Imagine uma camisa azul-marinho com uma bolsa vermelha. Agora troque a bolsa por um lenço da mesma cor junto ao rosto. A paleta é idêntica, mas o olhar percorre dois caminhos diferentes.','Para perceber o efeito, fotografe as duas versões na mesma luz e veja as imagens em miniatura. Onde seu olhar pousa primeiro? Essa é uma maneira simples de decidir onde colocar o contraste.'],
 ['Comportamento','Antes da primeira palavra','eventos/3','Ao chegar para uma reunião, onde ficam suas mãos? E o que acontece com seus ombros enquanto você abre uma apresentação? O corpo também participa da conversa.','Grave um minuto de uma fala cotidiana e assista sem áudio. Repare nos momentos em que os gestos acompanham uma ideia. Depois ouça a gravação sem olhar para a tela. Escolha um trecho em que uma pausa deixaria a mensagem mais clara.'],
 ['Consultoria','Vestir para a vida real','trajetoria/aluf','Uma cliente pediu ajuda para se vestir melhor no escritório. Ao descrever a manhã, contou que caminhava até o metrô e buscava a filha a pé depois do trabalho. A primeira decisão foi escolher o calçado.','Ao planejar um conjunto, percorra mentalmente o dia inteiro. Inclua deslocamentos, mudanças de temperatura e até os objetos que precisam caber na bolsa. O resultado será mais fácil de repetir.']]],
 ['04','Outubro','Cores em diálogo','Mariana','#662537','Um olhar sobre a luz, o contraste e as combinações que dão novos usos às cores do dia a dia.',[
 ['Cores','Dois tons, muitas leituras','pequena2','Aproxime um tecido bege de um branco frio. Depois, coloque o mesmo bege ao lado de um caramelo. As cores ao redor podem fazer o tecido parecer mais quente ou mais claro.','Antes de decidir se uma cor funciona, mude a vizinhança dela. Vale experimentar uma gola, um colar ou uma terceira peça em outro tom.'],
 ['Estilo','Além do preto e branco','time/Lia','Azul profundo com marfim e café com areia são dois caminhos para criar contraste sem recorrer ao preto e branco. Comece pela dupla que já existe no seu armário.','Experimente inverter a proporção das cores. Uma base clara com acessórios escuros tem outro ritmo quando o tom escuro passa a ocupar a maior área.'],
 ['Beleza','A luz do provador','galeria/sephora/palestra','Uma peça pode parecer diferente assim que você sai da loja. A temperatura da luz e as superfícies ao redor interferem no que vemos.','Se possível, compare a peça perto de uma janela e no interior da loja. Leve em conta a luz do ambiente em que pretende usá-la.']]],
 ['03','Agosto','Estilo em movimento','Duda','#765637','Um guarda-roupa que acompanha a rotina, das primeiras escolhas da manhã às malas de viagem.',[
 ['Estilo','A camisa que atravessa o dia','time/Duda','Uma camisa usada fechada por dentro da calça desenha uma linha de cintura. Aberta sobre uma regata, a mesma peça cria duas linhas verticais.','Teste as duas versões com a mesma base. Depois, experimente trocar apenas o sapato e veja como a leitura do conjunto muda.'],
 ['Viagem','A mala começa na agenda','trajetoria/portugal','Liste primeiro os compromissos que exigem roupas específicas. Um jantar formal ou uma longa caminhada pode determinar o que precisa entrar na mala.','Monte os conjuntos sobre a cama. Se uma peça volumosa só aparece em uma combinação, veja se outra que já está na mala pode cumprir o mesmo papel.'],
 ['Consultoria','A prova do movimento','galeria/congresso/185513','A roupa parece impecável de frente para o espelho. Mas o que acontece quando você se senta, alcança uma prateleira ou coloca uma bolsa no ombro?','Na próxima prova, faça três movimentos da sua rotina. Observe se a peça pede ajustes constantes e se os bolsos continuam acessíveis.']]],
 ['02','Junho','O valor da escuta','Pablo','#283b35','Perguntas, encontros e decisões que aproximam a consultoria da história de cada cliente.',[
 ['Consultoria','Uma pergunta para começar','eventos/4','Perguntar “em que momento da semana você mais demora para se vestir?” convida a pessoa a contar uma cena. É mais fácil falar de uma terça-feira do que definir o próprio estilo.','Anote as palavras que ela escolhe para descrever a situação. Retome uma delas e peça um exemplo antes de sugerir qualquer peça.'],
 ['Carreira','Um portfólio que explica escolhas','grande1','Duas fotos mostram uma mudança. Uma legenda bem escrita revela o trabalho por trás dela. Comece pelo pedido da cliente e explique uma decisão concreta.','Com autorização para publicar, mostre como uma peça que ela já tinha passou a funcionar em outra ocasião. Esse exemplo ajuda futuros clientes a entender o serviço.'],
 ['Comportamento','Como encerrar uma sessão','galeria/congresso/185649','Reserve os últimos minutos para que a cliente escolha o que deseja testar primeiro. A resposta revela quais ideias fizeram sentido para ela.','Registre uma combinação simples e combine um momento para conversar sobre o uso. A experiência da semana seguinte pode orientar a próxima sessão.']]],
 ['01','Abril','Imagem e identidade','Dani','#704435','Uma edição de estreia sobre as referências, memórias e pequenas escolhas que contam quem somos.',[
 ['Identidade','As histórias que guardamos','time/Dani','Algumas peças ficam no armário mesmo quando já não servem. Um casaco herdado pode guardar uma viagem, uma pessoa ou um momento importante.','Na hora de organizar, separe as peças de memória das roupas de uso cotidiano. Escolha como preservar cada lembrança sem exigir que ela volte a fazer parte da rotina.'],
 ['Estilo','Referências fora da moda','eventos/11','Uma fachada, uma mesa posta ou a capa de um livro podem oferecer ideias para se vestir. Procure uma imagem que chame sua atenção e observe as proporções.','Traduza apenas um detalhe para o seu próximo conjunto. Pode ser a cor de uma porta, o brilho discreto de um metal ou a combinação de duas texturas.'],
 ['Cores','A primeira paleta pessoal','galeria/sephora/sacolas','Escolha cinco peças que você realmente usou no último mês. Coloque-as lado a lado e observe quais cores ocupam mais espaço.','Essa paleta é um registro do uso atual. Se quiser experimentar uma cor nova, procure duas formas de combiná-la com as peças que já aparecem nesse registro.']]]
].map(([id,month,title,portrait,tone,description,articles])=>({
 id,number:+id,month:'2026-'+String(+id*2+2).padStart(2,'0'), title, tone, description, demo:true,label:'Edição '+id+' · '+month+' 2026',
 cover:'../assets/time/'+portrait+'.webp',pages:articles.length+1,
 articles:articles.map(([category,title,img,...paragraphs],k)=>({id:String(k+1),page:k+2,category,title,paragraphs,image:'../assets/'+img+'.webp',author:'Redação fictícia',time:'1 min'}))
}))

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

const aspiePress=(()=>{
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('aspie-press'):null
 const fallback=()=>({revision:0,started:!!magazineIssues.length,rows:magazineIssues.map(live=>({id:live.id,live}))})
 const sort=(a,b)=>(b.month||'').localeCompare(a.month||'')||Number(b.number)-Number(a.number)
 const visible=db=>db.started?db.rows.map(r=>r.live).filter(Boolean).sort(sort):[...(db.samples??magazineSamples)].sort(sort)
 function connect(){
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open('aspie-magazine',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('press')
   r.onsuccess=()=>resolve(r.result)
   r.onerror=()=>reject(r.error)
  })
 }
 async function load(){
  try{
   const db=await connect()
   return await new Promise((resolve,reject)=>{
    const r=db.transaction('press').objectStore('press').get('catalog')
    r.onsuccess=()=>resolve(r.result||fallback())
    r.onerror=()=>reject(r.error)
    db.close()
   })
  }catch{return {...fallback(),failed:true}}
 }
 async function save(data){
  const db=await connect()
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('press','readwrite'),store=tx.objectStore('press')
   const read=store.get('revision')
   read.onsuccess=()=>{
    if((read.result||0)!==data.revision){reject(new Error('A revista mudou em outra aba. Recarregue antes de salvar.'));tx.abort();return}
    store.put({...data,revision:data.revision+1},'catalog')
    store.put(data.revision+1,'revision')
   }
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);db.close()
  })
  data.revision++
  channel?.postMessage(data.revision)
 }
 return {load,save,visible,sort,listen:fn=>channel?.addEventListener('message',fn)}
})()
