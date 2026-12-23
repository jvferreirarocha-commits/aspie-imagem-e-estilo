// Markdown simples dos termos e da política (GET /api/publico/termos) -> HTML já escapado.
// Aceita: títulos ## e ### (com id para âncora), parágrafos, listas "- ", tabelas "|", **negrito** e
// [texto](url) com https:, mailto: ou caminho relativo. Todo o resto sai como texto escapado.
// No navegador vira o objeto global aspieMarkdown; no node, module.exports (testes/markdown.test.mjs).
const aspieMarkdown=(()=>{
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

 // Endereço aceito no link, ou null. Relativo: sem esquema ("x:"), sem "//" no começo, sem barra invertida.
 function urlSegura(url){
  const u=String(url||'').trim()
  if(!u||/[\s\\\u0000-\u001f"'<>]/.test(u))return null
  if(/^https:\/\/[^/]/i.test(u)||/^mailto:[^/]/i.test(u))return u
  if(/^[a-z][a-z\d+.-]*:/i.test(u)||u.startsWith('//'))return null
  return u
 }

 // Texto de uma linha: **negrito** e [texto](url); o que não casar fica como texto.
 function inline(linha){
  let saida='',inicio=0
  for(const m of linha.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)){
   saida+=esc(linha.slice(inicio,m.index))
   if(m[1]!==undefined)saida+='<strong>'+esc(m[1])+'</strong>'
   else{
    const url=urlSegura(m[3])
    saida+=url?'<a href="'+esc(url)+'">'+esc(m[2])+'</a>':esc(m[0])
   }
   inicio=m.index+m[0].length
  }
  return saida+esc(linha.slice(inicio))
 }

 // "Cookies e tecnologias" -> "cookies-e-tecnologias" (sem acento; só letras, números e hífen).
 const idTitulo=texto=>String(texto||'').replace(/\*\*/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z\d]+/g,'-').replace(/^-+|-+$/g,'')||'secao'

 const celulas=linha=>linha.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim())
 const separador=linha=>/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(linha.trim())

 // Tabela larga rola na horizontal: o container recebe foco (tabindex) para a rolagem funcionar pelo teclado.
 function tabela(linhas){
  const temCabecalho=linhas.length>1&&separador(linhas[1])
  const corpo=(temCabecalho?linhas.slice(2):linhas).filter(l=>!separador(l))
  const linhaHtml=(cs,tag)=>'<tr>'+cs.map(c=>'<'+tag+(tag==='th'?' scope="col"':'')+'>'+inline(c)+'</'+tag+'>').join('')+'</tr>'
  return '<div class="tabela" tabindex="0" role="region" aria-label="Tabela"><table>'+(temCabecalho?'<thead>'+linhaHtml(celulas(linhas[0]),'th')+'</thead>':'')+
   '<tbody>'+corpo.map(l=>linhaHtml(celulas(l),'td')).join('')+'</tbody></table></div>'
 }

 function html(texto){
  const linhas=String(texto||'').replace(/\r\n?/g,'\n').split('\n')
  const ids=new Map(),saida=[]
  let paragrafo=[],lista=[],grade=[]
  const fechar=()=>{
   if(paragrafo.length)saida.push('<p>'+paragrafo.map(inline).join(' ')+'</p>')
   if(lista.length)saida.push('<ul>'+lista.map(i=>'<li>'+inline(i)+'</li>').join('')+'</ul>')
   if(grade.length)saida.push(tabela(grade))
   paragrafo=[];lista=[];grade=[]
  }
  for(const bruta of linhas){
   const linha=bruta.trim()
   const titulo=/^(#{2,3})\s+(.+)$/.exec(linha)
   if(!linha){fechar();continue}
   if(titulo){
    fechar()
    // Títulos repetidos ganham sufixo (-2, -3...); o prefixo t- evita colidir com ids da página (ex.: ## Email x #email).
    const base=idTitulo(titulo[2]),n=(ids.get(base)||0)+1
    ids.set(base,n)
    const tag=titulo[1].length===2?'h2':'h3'
    saida.push('<'+tag+' id="t-'+(n>1?base+'-'+n:base)+'">'+inline(titulo[2])+'</'+tag+'>')
    continue
   }
   const tipo=linha.startsWith('- ')?'lista':linha.startsWith('|')?'grade':'paragrafo'
   if((tipo!=='lista'&&lista.length)||(tipo!=='grade'&&grade.length)||(tipo!=='paragrafo'&&paragrafo.length))fechar()
   if(tipo==='lista')lista.push(linha.slice(2))
   else if(tipo==='grade')grade.push(linha)
   else paragrafo.push(linha)
  }
  fechar()
  return saida.join('\n')
 }

 return {html,idTitulo,urlSegura,esc}
})()
if(typeof module==='object')module.exports=aspieMarkdown
