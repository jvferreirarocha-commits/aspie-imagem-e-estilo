// Painel da diretoria, conteúdo (novidades, benefícios, página do site, galeria, revista): conversão entre
// o formato da API (docs/api/conteudo.md e site.md) e o formato que as telas já usavam. Lógica pura, testada em testes/.
const aspieConteudoPainel=(()=>{
 const data=iso=>iso?Date.parse(iso):0

 // Lista paginada do Laravel inteira ({data, meta: {last_page}}), página por página.
 async function todas(get,url){
  const saida=[]
  for(let pagina=1,ultima=1;pagina<=ultima;pagina++){
   const r=await get(url+(url.includes('?')?'&':'?')+'per_page=100&page='+pagina)
   saida.push(...(r?.data||[]))
   ultima=r?.meta?.last_page||1
  }
  return saida
 }

 // Novidade ou benefício do painel ({status, draft, live}) no formato das telas: draft só quando há
 // mudança não publicada; datas em milissegundos; o publicado leva a data da primeira publicação.
 function registro(r){
  const published=data(r.published)
  return {...r,draft:r.status==='publicado'?null:r.draft,live:r.live?{...r.live,published}:null,published,updated:data(r.updated)}
 }

 // Já foi publicado alguma vez (no ar ou despublicado depois)? Mostra a ajuda de avisar de novo (R9).
 // O "avisar" é o notify do rascunho: a API o zera ao publicar e o remarca se o aviso falhar.
 const jaPublicado=r=>!!r?.firstPublished

 // Rascunho da novidade para o PUT/POST: arquivos viram ids.
 function novidade(x){
  const texto=l=>({title:x[l]?.title||'',body:x[l]?.body||''})
  return {kind:x.kind,pt:texto('pt'),es:texto('es'),en:texto('en'),files:(x.files||[]).map(f=>f.id),
   photo:x.photo?.id??null,video:x.video||'',notify:!!x.notify,pin:!!x.pin,paid:!!x.paid}
 }

 // Rascunho do benefício para o PUT/POST: logo vira id, desconto vira número.
 function beneficio(x){
  const campos=['name','address','site','instagram','whatsapp','email','usage','expires','code']
  const saida=Object.fromEntries(campos.map(k=>[k,String(x[k]??'').trim()]))
  // Campo vazio vira null (Number('') daria 0, que a API recusa).
  const texto=String(x.discount??'').trim(),desconto=texto===''?NaN:Number(texto)
  return {...saida,texts:[0,1,2].map(i=>String(x.texts?.[i]??'').trim()),logo:x.logo?.id??null,
   discount:Number.isFinite(desconto)?desconto:null,notify:!!x.notify}
 }

 // Edição da revista do painel ({rascunho, publicado, alterada}) no formato da tela.
 function edicao(r){
  return {id:r.id,draft:!r.publicado||r.alterada?r.rascunho:null,live:r.publicado,published:data(r.publicadoEm),updated:data(r.atualizadoEm)}
 }

 // Conteúdo da edição para o PUT/POST: só os campos que a API guarda (label, announced etc. saem).
 function conteudoEdicao(x){
  const artigo=a=>({id:String(a.id),title:a.title,category:a.category,page:Number(a.page),author:a.author||null,url:a.url||null,image:a.image||null})
  return {title:x.title||null,month:x.month||null,number:Number(x.number)||null,cover:x.cover||null,
   description:x.description||null,url:x.url||null,notify:!!x.notify,articles:(x.articles||[]).map(artigo)}
 }

 // Seções do site ({secao, rascunho, publicado}) no formato do painel: {live: {secao: ...}, draft: {secao: ...}}.
 // Nulo = texto original do HTML, como a ausência da chave no localStorage de antes.
 function secoes(lista){
  const live={},draft={}
  for(const s of lista){
   if(s.publicado)live[s.secao]=s.publicado
   if(s.rascunho)draft[s.secao]=s.rascunho
  }
  return {live,draft}
 }

 // Fotos do álbum depois de enviar as novas: ordem final (ids) e as que saíram (removidas).
 // fotos: lista da tela, já com o id do servidor; doServidor: ids que o álbum tem no servidor agora.
 function ordemDasFotos(fotos,doServidor){
  const ids=fotos.map(f=>f.id)
  return {ids,removidas:doServidor.filter(id=>!ids.includes(id))}
 }

 // Ids das fotos que o envio acrescentou (as que não estavam antes), na ordem do álbum.
 const fotosNovas=(antes,depois)=>depois.map(f=>f.id).filter(id=>!antes.includes(id))

 // O voucher (plataforma/beneficios.js) usa a ordem pt, en, es; o painel e a API usam pt, es, en.
 const ordemDoVoucher=[0,2,1]
 function voucher(x,lingua){
  // A API já manda o logo como caminho do próprio site (/api/arquivos/...), que é o que o voucher aceita.
  return [{...x,texts:ordemDoVoucher.map(i=>x.texts?.[i]||''),logo:x.logo?.url||''},ordemDoVoucher[lingua]]
 }

 // Imagem reduzida para WebP antes do envio (a API aceita até 10 ou 15 MB; isto poupa a conexão).
 async function reduzir(arquivo,maximo){
  if(!['image/jpeg','image/png','image/webp'].includes(arquivo?.type))throw Error('tipo')
  const bitmap=await createImageBitmap(arquivo)
  try{
   const c=document.createElement('canvas'),escala=Math.min(1,maximo/Math.max(bitmap.width,bitmap.height))
   c.width=Math.max(1,Math.round(bitmap.width*escala));c.height=Math.max(1,Math.round(bitmap.height*escala))
   c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height)
   const blob=await new Promise(r=>c.toBlob(r,'image/webp',.9))
   if(!blob)throw Error('imagem')
   return new File([blob],(arquivo.name||'imagem').replace(/\.[^.]*$/,'')+'.webp',{type:'image/webp'})
  }finally{bitmap.close()}
 }

 // Envio multipart de um arquivo: aspieApi.upload(url, FormData) com o campo pedido.
 function enviar(api,url,campo,arquivo,extra={}){
  const f=new FormData()
  f.append(campo,arquivo)
  for(const [k,v] of Object.entries(extra))f.append(k,v)
  return api.upload(url,f)
 }

 // Carregando (status) ou erro (alert, com botão para tentar de novo) no lugar da tela.
 function estado(raiz,texto,tentar,classe=''){
  const p=document.createElement('p')
  p.setAttribute('role',tentar?'alert':'status');p.textContent=texto
  raiz.replaceChildren(p)
  if(!tentar)return
  const b=document.createElement('button')
  b.type='button';b.className=classe;b.textContent='Tentar de novo';b.onclick=tentar
  raiz.append(b)
 }

 // Depois de redesenhar a tela, o foco volta a um ponto conhecido (o status é lido pelo leitor de tela).
 function focar(el){
  if(!el)return
  if(!el.matches('button,input,select,textarea,a[href]'))el.tabIndex=-1
  el.focus()
 }

 return {todas,registro,jaPublicado,novidade,beneficio,edicao,conteudoEdicao,secoes,ordemDasFotos,fotosNovas,voucher,reduzir,enviar,estado,focar}
})()
if(typeof module==='object')module.exports=aspieConteudoPainel
