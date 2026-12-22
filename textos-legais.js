// Páginas /privacidade/ e /termos/: texto vigente (GET /api/publico/termos), versão antiga (?versao=)
// e histórico (GET /api/publico/termos/{tipo}/historico). O tipo vem de <body data-tipo>.
// Depende de api.js, publico.js e markdown.js (carregar antes). Lógica pura testada em testes/textos-legais.test.mjs.
const aspieTextosLegais=(()=>{
 const NAO_PUBLICADO={termos:'Os termos de uso ainda não foram publicados.',privacidade:'A política de privacidade ainda não foi publicada.'}
 // Versão vinda da barra de endereço: só letras, números, ponto, hífen e sublinhado.
 const versaoValida=v=>/^[\w.-]{1,20}$/.test(String(v??''))?String(v):null
 // Versão vigente de um tipo na lista de GET /api/publico/termos, ou null (ainda não publicada).
 const vigente=(lista,tipo)=>(Array.isArray(lista)?lista:[]).find(x=>x?.tipo===tipo&&typeof x.texto==='string')||null
 // Versões anteriores do histórico, sem a que está na tela.
 const anteriores=(historico,atual)=>(Array.isArray(historico)?historico:[]).filter(x=>versaoValida(x?.versao)&&x.versao!==atual)
 // Título da aba; com versão (versão antiga pedida por ?versao=), ela entra no título.
 const NOMES={termos:'Termos de uso',privacidade:'Política de privacidade'}
 const tituloPagina=(tipo,versao)=>NOMES[tipo]+(versaoValida(versao)?' (versão '+versao+')':'')+' | ASPIE'
 const publico={versaoValida,vigente,anteriores,tituloPagina}
 if(typeof document!=='object')return publico

 const api=aspieApi,P=aspiePublico,$=s=>document.querySelector(s)
 const tipo=document.body.dataset.tipo
 const pedida=versaoValida(new URLSearchParams(location.search).get('versao'))
 const estado=$('#estado'),artigo=$('#texto'),info=$('#versao'),historico=$('#historico')
 const data=iso=>P.dataPublicacao(iso)

 function erro(mensagem){
  estado.textContent=mensagem+' '
  const b=document.createElement('button')
  b.type='button';b.className='botao';b.textContent='Tentar de novo'
  b.onclick=()=>{estado.textContent='Carregando…';carregar()}
  estado.append(b)
 }
 // Âncora (#cookies): o texto chega depois do carregamento, então o pulo acontece aqui.
 function irParaAncora(){
  let h=''
  try{h=decodeURIComponent(location.hash.slice(1))}catch{return} // hash malformado: fica no topo
  // #cookies acha o título t-cookies do texto (prefixo do markdown.js).
  const alvo=h?document.getElementById('t-'+h)||document.getElementById(h):null
  if(!alvo||!artigo.contains(alvo))return
  alvo.tabIndex=-1
  alvo.focus()
 }
 function mostrar(doc){
  const antiga=!!pedida
  info.replaceChildren()
  const linha=document.createElement('p')
  linha.textContent=(antiga?'Versão anterior ':'Versão ')+doc.versao+(data(doc.publicadoEm)?', publicada em '+data(doc.publicadoEm)+'.':'.')
  info.append(linha)
  if(antiga){
   document.title=tituloPagina(tipo,doc.versao)
   const p=document.createElement('p'),a=document.createElement('a')
   p.className='aviso'
   a.href='./';a.textContent='Ver a versão vigente'
   p.append('Este texto não vale mais. ',a,'.')
   info.append(p)
  }
  // markdown.js devolve HTML já escapado: só as marcações permitidas viram tag.
  artigo.innerHTML=aspieMarkdown.html(doc.texto)
  artigo.hidden=false
  estado.textContent=''
  irParaAncora()
 }
 async function carregarHistorico(atual){
  try{
   const r=await api.get('/api/publico/termos/'+tipo+'/historico',{redirecionar:false})
   const lista=anteriores(r?.data,atual)
   if(!lista.length)return
   const ul=document.createElement('ul')
   for(const v of lista){
    const li=document.createElement('li'),a=document.createElement('a')
    a.href='?versao='+encodeURIComponent(v.versao)
    a.textContent='Versão '+v.versao+(data(v.publicadoEm)?' · '+data(v.publicadoEm):'')
    li.append(a);ul.append(li)
   }
   historico.querySelector('ul')?.remove()
   historico.append(ul)
   historico.hidden=false
  }catch{/* sem histórico, a página continua com o texto */}
 }
 async function carregar(){
  try{
   let doc
   if(pedida){
    try{doc=(await api.get('/api/publico/termos/'+tipo+'/'+encodeURIComponent(pedida),{redirecionar:false}))?.data}
    catch(e){if(e.status!==404)throw e}
    if(!doc?.texto){estado.textContent='Não encontramos a versão '+pedida+'. ';const a=document.createElement('a');a.href='./';a.textContent='Ver a versão vigente';estado.append(a,'.');return}
   }else{
    doc=vigente((await api.get('/api/publico/termos',{redirecionar:false}))?.data,tipo)
    if(!doc){estado.textContent=NAO_PUBLICADO[tipo]+' Em caso de dúvida, fale com a ASPIE.';return}
   }
   mostrar(doc)
   carregarHistorico(doc.versao)
  }catch(e){erro(e.message)}
 }
 carregar()
 P.carregarEncarregado(api)
 addEventListener('hashchange',irParaAncora)
 return publico
})()
if(typeof module==='object')module.exports=aspieTextosLegais
