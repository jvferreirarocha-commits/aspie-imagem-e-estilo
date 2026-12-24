// Conteúdo da área da associada vindo da API (aulas, agenda, lembretes, mensagens, galeria, revista, benefícios).
// Funções puras aqui, testadas em testes/conteudo-associada.test.mjs. Depende de api.js no navegador.
const aspieConteudo=(()=>{
 const MAX_PAGINAS=20

 // Junta todas as páginas de uma lista paginada do Laravel ({data, meta: {last_page}}).
 async function todas(get,url){
  const sep=url.includes('?')?'&':'?'
  let pagina=1,ultima=1
  const itens=[]
  do{
   const r=await get(url+sep+'page='+pagina)
   itens.push(...(r?.data||[]))
   ultima=Math.min(Number(r?.meta?.last_page)||1,MAX_PAGINAS)
   pagina++
  }while(pagina<=ultima)
  return itens
 }

 // 4684 -> "1:18:04"; 125 -> "2:05".
 function duracao(segundos){
  const s=Math.max(0,Math.round(Number(segundos)||0))
  const h=Math.floor(s/3600),m=Math.floor(s/60)%60,r=String(s%60).padStart(2,'0')
  return h?h+':'+String(m).padStart(2,'0')+':'+r:m+':'+r
 }

 const estadoPadrao={love:false,yes:false,pos:0,maiorPos:0,done:false}

 // Aula da API no formato que plataforma/aulas.js já usa.
 // recording: link do Zoom; 'video' para o vídeo do Mux; 'bloqueada' quando há gravação, mas só para quem está em dia.
 function aula(a){
  const gravada=!!a.temGravacao
  return {...a,
   date:new Date(a.start),
   img:a.img||'../assets/benefit2.webp',
   steps:Array.isArray(a.steps)?a.steps:[],
   files:Array.isArray(a.files)?a.files:[],
   recording:gravada?(a.video?'video':a.recording||'bloqueada'):null,
   duration:a.duration||(a.duracaoVideo?duracao(a.duracaoVideo):''),
   announced:a.announced?Date.parse(a.announced):0,
   meuEstado:{...estadoPadrao,...a.meuEstado}}
 }

 // Bloqueio de avanço (D3): só pode ir até o maior ponto assistido mais a tolerância. Voltar é livre; concluída, tudo livre.
 function posicaoPermitida(destino,{maiorPos=0,toleranciaSalto=30,done=false}={}){
  if(done||destino<=maiorPos+toleranciaSalto)return destino
  return maiorPos
 }

 // Posição a gravar, em segundos. No fim (ou a menos de 1 s dele) vai a duração arredondada para cima, como o
 // servidor guarda: com o segundo cheio, vídeo curto (16,57 s → 17) nunca chegaria aos 95% e não concluiria.
 function posicaoParaGravar(atual,duracao,terminou){
  if(!Number.isFinite(duracao)||duracao<=0)return Math.floor(atual)
  return terminou||duracao-atual<1?Math.ceil(duracao):Math.floor(atual)
 }

 // Tópico do front ("aula:3") para o da API ("aula-3").
 const topico=t=>String(t||'geral').replace(':','-')

 // Conversa da API no formato da lista de mensagens do front (by: 'member' | 'board').
 // board: veio do painel (/api/diretoria/mensagens), onde naoLida é da diretoria e vem o nome da associada.
 function conversa(c,board=false){
  const msg=m=>({by:m.por==='associada'?'member':'board',text:m.texto||'',time:Date.parse(m.em),anexo:m.anexo||null})
  const itens=Array.isArray(c.mensagens)?c.mensagens.map(msg):c.ultima?[msg({...c.ultima,em:c.ultimaEm})]:[]
  return {id:c.id,topic:c.topico,title:c.titulo,name:c.associada?.nome||'',last:Date.parse(c.ultimaEm)||0,unread:c.naoLida?(board?'board':'member'):'',items:itens,completa:Array.isArray(c.mensagens)}
 }

 // Data local em AAAA-MM-DD (dia do calendário, sem fuso).
 const dia=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')

 // Um lembrete por dia, como a tela sempre mostrou: o primeiro do dia vale.
 function lembretesPorDia(lista){
  const mapa=new Map()
  for(const l of lista||[])if(l?.dia&&!mapa.has(l.dia))mapa.set(l.dia,{id:l.id,texto:l.texto})
  return mapa
 }

 // Álbum da API para a galeria: id em texto (como no endereço #galeria/7) e foto com a chave id.
 function album(a){
  return {...a,id:String(a.id),ev:[String(a.id),...(a.ev||[]).slice(1)],photos:(a.photos||[]).map(p=>({id:p.id,src:p.src}))}
 }

 // Benefício da API para o cupom do front: logo vira o endereço; textos da API vêm [pt, es, en] e o cupom lê [pt, en, es].
 function beneficio(b){
  const [pt='',es='',en='']=Array.isArray(b.texts)?b.texts:[]
  return {...b,logo:b.logo?.url||'',texts:[pt,en,es]}
 }

 // Salva em fila: um pedido por vez, cada um com o estado da hora em que sai (o PUT troca o objeto inteiro).
 // ultimo=true só na resposta do último pedido da fila: as anteriores não devem sobrescrever mudanças mais novas.
 function salvarEmFila(enviar){
  let fila=Promise.resolve(),pendentes=0
  return estadoAtual=>{
   pendentes++
   const vez=fila.then(()=>enviar(estadoAtual())).then(valor=>({ok:true,valor}),erro=>({ok:false,erro}))
    .then(r=>{pendentes--;return {...r,ultimo:pendentes===0}})
   fila=vez
   return vez
  }
 }

 // 20480 -> "20 KB"; 1572864 -> "1.5 MB".
 const tamanho=b=>{const n=Number(b)||0;return n<1048576?Math.max(1,Math.ceil(n/1024))+' KB':(n/1048576).toFixed(1)+' MB'}

 // Anexo de mensagem da API ({nome, tamanho, url}) para o link da tela; só https ou o próprio site.
 function anexoLink(anexo,origem){
  if(!anexo?.url)return null
  try{
   const u=new URL(anexo.url,origem)
   if(u.username||u.password||!(u.protocol==='https:'||u.origin===new URL(origem).origin))return null
   return {href:u.href,texto:(anexo.nome||'Anexo')+(anexo.tamanho?' · '+tamanho(anexo.tamanho):'')}
  }catch{return null}
 }

 // Cada dúvida tem uma única resposta e um id próprio, independente dos ids do chat.
 function conversaAula(aula,d){
  const inicio=Date.parse(d.criadaEm)||0
  const items=[{by:'member',text:d.texto,time:inicio}]
  if(d.resposta)items.push({by:'board',text:d.resposta,time:Date.parse(d.respondidaEm)||inicio,autor:d.respondidaPor})
  return {id:'duvida:'+aula.id+':'+d.id,aulaId:aula.id,duvidaId:d.id,
   name:d.associada?.nome||'Associada',title:'Aula · '+aula.title,
   last:items.at(-1).time,items,completa:true,respondida:!!d.resposta}
 }
 async function listarDuvidas(get,aulas){
  const rows=[],fila=aulas.slice()
  // Limita a concorrência e mantém disponíveis as outras aulas se uma consulta falhar.
  let falhou=false
  async function worker(){
   while(fila.length){
    const aula=fila.shift()
    try{
     const ds=await todas(get,'/api/diretoria/aulas/'+aula.id+'/duvidas?per_page=100')
     rows.push(...ds.map(d=>conversaAula(aula,d)))
    }catch{falhou=true}
   }
  }
  await Promise.all([worker(),worker(),worker()])
  return {rows,falhou}
 }
 // #aulas/ID abre a aula; #aulas/ID/duvidas abre direto a aba Minhas dúvidas (link do aviso de resposta).
 function rotaAula(hash){
  const [,id,aba]=String(hash||'').split('/')
  return {id,aba:aba==='duvidas'?3:0}
 }
 // Link do aviso de mensagem: #mensagens abre a caixa; #mensagens/ID abre a conversa. null se o hash é de outra tela.
 function rotaMensagens(hash){
  const achou=String(hash||'').match(/^#mensagens(?:\/(\d+))?$/)
  return achou?{conversa:achou[1]||''}:null
 }
 const publico={rotaAula,rotaMensagens,conversaAula,listarDuvidas,todas,duracao,aula,posicaoPermitida,posicaoParaGravar,topico,conversa,dia,lembretesPorDia,album,beneficio,estadoPadrao,salvarEmFila,tamanho,anexoLink}
 if(typeof window!=='object')return publico
 const get=url=>aspieApi.get(url)
 return {...publico,lista:url=>todas(get,url)}
})()
if(typeof module==='object')module.exports=aspieConteudo
