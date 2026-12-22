// Conteúdo da área da associada vindo da API (aulas, agenda, lembretes, mensagens, galeria, revista, benefícios).
// Funções puras aqui, testadas em testes/conteudo.test.mjs. Depende de api.js no navegador.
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

 // Tópico do front ("aula:3") para o da API ("aula-3").
 const topico=t=>String(t||'geral').replace(':','-')

 // Conversa da API no formato da lista de mensagens do front (by: 'member' | 'board').
 function conversa(c){
  const msg=m=>({by:m.por==='associada'?'member':'board',text:m.texto||'',time:Date.parse(m.em),anexo:m.anexo||null})
  const itens=Array.isArray(c.mensagens)?c.mensagens.map(msg):c.ultima?[msg({...c.ultima,em:c.ultimaEm})]:[]
  return {id:c.id,topic:c.topico,title:c.titulo,last:Date.parse(c.ultimaEm)||0,unread:c.naoLida?'member':'',items:itens,completa:Array.isArray(c.mensagens)}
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

 const publico={todas,duracao,aula,posicaoPermitida,topico,conversa,dia,lembretesPorDia,album,beneficio,estadoPadrao}
 if(typeof window!=='object')return publico
 const get=url=>aspieApi.get(url)
 return {...publico,lista:url=>todas(get,url)}
})()
if(typeof module==='object')module.exports=aspieConteudo
