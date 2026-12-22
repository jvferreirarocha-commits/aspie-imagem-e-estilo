// Lógica pura do site público (home, diretório e carteirinha), testada em testes/publico.test.mjs.
// No navegador vira o objeto global aspiePublico; no node, module.exports.
const aspiePublico=(()=>{
 const LOCALES={'pt-BR':'pt-BR',es:'es',en:'en'}
 const locale=lang=>LOCALES[lang]||'pt-BR'
 // Índice do idioma nos campos [pt, es, en] da API.
 const indiceIdioma=lang=>lang==='es'?1:lang==='en'?2:0

 // "2027-03-20" -> "20/03/2027"; vazio ou fora do formato -> ''.
 const dataBR=iso=>/^\d{4}-\d{2}-\d{2}$/.test(String(iso||''))?String(iso).split('-').reverse().join('/'):''

 // Data do evento por extenso, no fuso de Brasília: "sáb., 20 de mar. de 2027 · 15:00".
 function dataEvento(date,time,lang='pt-BR'){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||'')))return ''
  const [a,m,d]=date.split('-').map(Number)
  const dia=new Date(Date.UTC(a,m-1,d,12)).toLocaleDateString(locale(lang),{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  return /^\d{2}:\d{2}$/.test(String(time||''))?dia+' · '+time:dia
 }

 // Data ISO com fuso ("2026-12-22T10:00:00-03:00") -> "22 de dez. de 2026".
 function dataPublicacao(iso,lang='pt-BR'){
  const t=Date.parse(iso)
  return Number.isNaN(t)?'':new Date(t).toLocaleDateString(locale(lang),{day:'numeric',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'})
 }

 // Título e texto da novidade no idioma pedido; o que faltar usa o português.
 function textoNovidade(post,lang){
  const l=lang==='es'?'es':lang==='en'?'en':'pt'
  return {title:post?.[l]?.title||post?.pt?.title||'',body:post?.[l]?.body||post?.pt?.body||''}
 }
 const nomeEvento=(ev,lang)=>ev?.names?.[indiceIdioma(lang)]||ev?.names?.[0]||''
 const textoParceiro=(p,lang)=>p?.texts?.[indiceIdioma(lang)]||p?.texts?.[0]||''

 // Link externo só se for https e sem usuário e senha embutidos.
 function linkSeguro(url){
  try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
 }

 // Arquivo servido pela própria API (URL assinada): só do mesmo site.
 function urlLocal(url,origem){
  if(typeof url!=='string'||!url)return null
  try{const u=new URL(url,origem);return u.origin===origem?u.href:null}catch{return null}
 }

 // Marcação simples das novidades (a mesma do painel): "## título", "- item", **negrito**, _itálico_, [texto](https://...).
 // Devolve blocos {tipo: 'p'|'h3'|'ul', partes} (ul: itens, cada um com partes), sem HTML: a tela monta com textContent.
 function partesTexto(linha){
  const partes=[],re=/\*\*([^*]+)\*\*|_([^_]+)_|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g
  let inicio=0
  for(const m of linha.matchAll(re)){
   if(m.index>inicio)partes.push({tipo:'texto',valor:linha.slice(inicio,m.index)})
   if(m[1]||m[2])partes.push({tipo:m[1]?'strong':'em',valor:m[1]||m[2]})
   else{const url=linkSeguro(m[4]);partes.push(url?{tipo:'link',valor:m[3],url}:{tipo:'texto',valor:m[0]})}
   inicio=m.index+m[0].length
  }
  if(inicio<linha.length)partes.push({tipo:'texto',valor:linha.slice(inicio)})
  return partes
 }
 function blocosTexto(corpo){
  const blocos=[]
  for(const linha of String(corpo||'').split('\n')){
   if(!linha.trim())continue
   if(linha.startsWith('- ')){
    const ultimo=blocos.at(-1)
    const lista=ultimo?.tipo==='ul'?ultimo:(blocos.push({tipo:'ul',itens:[]}),blocos.at(-1))
    lista.itens.push(partesTexto(linha.slice(2)))
   }else if(linha.startsWith('## '))blocos.push({tipo:'h3',partes:partesTexto(linha.slice(3))})
   else blocos.push({tipo:'p',partes:partesTexto(linha)})
  }
  return blocos
 }

 // Link de confirmação da newsletter (?link=...): só o endereço assinado da própria API, no mesmo site.
 // Devolve o caminho com a assinatura, para o POST; qualquer outro endereço devolve null.
 function linkConfirmacao(link,origem){
  try{
   const u=new URL(String(link||''))
   if(u.origin!==origem||!/^\/api\/publico\/newsletter\/\d+\/confirmar$/.test(u.pathname)||!u.searchParams.get('signature'))return null
   return u.pathname+u.search
  }catch{return null}
 }

 // Aviso da volta dos links do e-mail (?newsletter=...).
 const AVISOS={
  confirmar:['Confirme sua inscrição','Clique no botão para confirmar que quer receber a newsletter da ASPIE.'],
  confirmada:['Inscrição confirmada','Pronto! Você vai receber a newsletter da ASPIE no seu e-mail.'],
  'link-invalido':['Link inválido','Este link de confirmação não vale mais. Inscreva-se de novo no rodapé do site.'],
  descadastrada:['Inscrição cancelada','Você não vai mais receber a newsletter da ASPIE.']
 }
 const avisoNewsletter=valor=>Object.hasOwn(AVISOS,valor)?{tipo:valor,titulo:AVISOS[valor][0],texto:AVISOS[valor][1]}:null

 // O token do antispam só vale 3 segundos depois de emitido: quanto falta esperar (com folga).
 const TOKEN_MINIMO=3300
 const esperaToken=(emitidoEm,agora)=>Math.max(0,TOKEN_MINIMO-(agora-emitidoEm))

 // Filtros do diretório -> query string (sem vazios; UF em maiúsculas).
 function consultaDiretorio({cidade,uf,especialidade,page}={}){
  const q=new URLSearchParams()
  const limpo=v=>String(v??'').trim().replace(/\s+/g,' ')
  if(limpo(cidade))q.set('cidade',limpo(cidade))
  if(/^[a-z]{2}$/i.test(limpo(uf)))q.set('uf',limpo(uf).toUpperCase())
  if(limpo(especialidade))q.set('especialidade',limpo(especialidade))
  if(Number.isInteger(page)&&page>1)q.set('page',String(page))
  q.set('per_page','20')
  return q.toString()
 }

 // Código da carteirinha no QR (?codigo=...): 24 caracteres hexadecimais.
 function codigoCarteirinha(busca){
  const c=new URLSearchParams(String(busca||'')).get('codigo')?.trim().toLowerCase()||''
  return /^[a-f0-9]{24}$/.test(c)?c:null
 }

 // Contatos das configurações públicas -> endereços dos links.
 function linksContato(contato){
  const fone=String(contato?.whatsapp||'').replace(/\D/g,'')
  const insta=String(contato?.instagram||'').trim().replace(/^@/,'')
  return {
   whatsapp:fone.length>=10&&fone.length<=13?'https://wa.me/'+(fone.length<=11?'55':'')+fone:null,
   instagram:/^[\w.]{1,30}$/.test(insta)?{url:'https://www.instagram.com/'+insta+'/',nome:'@'+insta}:null
  }
 }

 // Troca os links de WhatsApp e Instagram da página pelos das configurações públicas (o HTML traz os atuais como reserva).
 // O número mostrado no rodapé vem de whatsappFormatado ("+55 41 3798-7798").
 function aplicarContatos(contato){
  const {whatsapp,instagram}=linksContato(contato)
  const fone=typeof contato?.whatsappFormatado==='string'?contato.whatsappFormatado.trim():''
  if(whatsapp)for(const a of document.querySelectorAll('a[href^="https://wa.me/"]')){
   a.href=a.href.replace(/^https:\/\/wa\.me\/\d+/,whatsapp)
   const rotulo=a.querySelector('small')?.parentElement
   if(rotulo&&fone)rotulo.lastChild.textContent=fone
  }
  if(instagram)for(const a of document.querySelectorAll('a[href^="https://www.instagram.com/"]')){
   a.href=instagram.url
   const rotulo=a.querySelector('small')?.parentElement
   if(rotulo)rotulo.lastChild.textContent=instagram.nome
  }
 }

 // Encarregado (LGPD) das configurações públicas: {nome, email} só com os dois válidos; senão null (o rodapé esconde).
 function encarregado(valor){
  const nome=typeof valor?.nome==='string'?valor.nome.trim().replace(/\s+/g,' '):''
  const email=typeof valor?.email==='string'?valor.email.trim():''
  return nome&&nome.length<=120&&/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)?{nome,email}:null
 }
 // Preenche os [data-encarregado] da página ("Encarregado: nome (e-mail)") ou os esconde.
 function aplicarEncarregado(valor){
  const e=encarregado(valor)
  for(const bloco of document.querySelectorAll('[data-encarregado]')){
   bloco.hidden=!e
   if(!e)continue
   const nome=bloco.querySelector('[data-encarregado-nome]'),a=bloco.querySelector('[data-encarregado-email]')
   if(!nome||!a){bloco.hidden=true;continue}
   nome.textContent=e.nome
   a.href='mailto:'+e.email
   a.textContent=e.email
  }
 }
 // Páginas sem outra chamada às configurações: busca só para o rodapé. Falhou: o encarregado fica escondido.
 const carregarEncarregado=api=>api.get('/api/publico/configuracoes',{redirecionar:false}).then(r=>aplicarEncarregado(r?.data?.encarregado),()=>{})

 return {indiceIdioma,dataBR,urlLocal,dataEvento,dataPublicacao,textoNovidade,nomeEvento,textoParceiro,linkSeguro,partesTexto,blocosTexto,
  linkConfirmacao,avisoNewsletter,esperaToken,consultaDiretorio,codigoCarteirinha,linksContato,aplicarContatos,encarregado,aplicarEncarregado,carregarEncarregado}
})()
if(typeof module==='object')module.exports=aspiePublico
