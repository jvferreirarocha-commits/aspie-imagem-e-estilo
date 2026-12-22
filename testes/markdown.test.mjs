// Markdown simples dos termos e da política (markdown.js) e lógica das páginas (textos-legais.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const md=require('../markdown.js')
const legais=require('../textos-legais.js')

test('títulos ## e ### viram h2 e h3 com id para âncora', ()=>{
 const html=md.html('## Cookies\n\ntexto\n\n### Quem é o encarregado?')
 assert.match(html,/<h2 id="t-cookies">Cookies<\/h2>/)
 assert.match(html,/<h3 id="t-quem-e-o-encarregado">Quem é o encarregado\?<\/h3>/)
 assert.equal(md.idTitulo('Seus **direitos** e [prazos](#x)'),'seus-direitos-e-prazos')
 assert.equal(md.idTitulo('!!!'),'secao')
})

test('títulos repetidos ganham sufixo no id', ()=>{
 const html=md.html('## Dados\n## Dados\n## Dados')
 assert.match(html,/id="t-dados"/)
 assert.match(html,/id="t-dados-2"/)
 assert.match(html,/id="t-dados-3"/)
})

test('parágrafos juntam linhas seguidas e se separam pela linha em branco', ()=>{
 assert.equal(md.html('um\ndois\n\ntrês'),'<p>um dois</p>\n<p>três</p>')
 assert.equal(md.html('a\r\n\r\nb'),'<p>a</p>\n<p>b</p>')
 assert.equal(md.html(''),'')
 assert.equal(md.html(null),'')
})

test('lista com "- " e negrito', ()=>{
 assert.equal(md.html('Itens:\n- **um**\n- dois\n\nfim'),'<p>Itens:</p>\n<ul><li><strong>um</strong></li><li>dois</li></ul>\n<p>fim</p>')
})

test('tabela com cabeçalho e sem cabeçalho', ()=>{
 const html=md.html('| Dado | Prazo |\n|---|---|\n| IP | 6 meses |\n| Contato | **1 ano** |')
 assert.equal(html,'<div class="tabela" tabindex="0" role="region" aria-label="Tabela"><table><thead><tr><th scope="col">Dado</th><th scope="col">Prazo</th></tr></thead><tbody><tr><td>IP</td><td>6 meses</td></tr><tr><td>Contato</td><td><strong>1 ano</strong></td></tr></tbody></table></div>')
 assert.equal(md.html('| a | b |'),'<div class="tabela" tabindex="0" role="region" aria-label="Tabela"><table><tbody><tr><td>a</td><td>b</td></tr></tbody></table></div>')
})

test('links só com https, mailto ou caminho relativo', ()=>{
 assert.equal(md.html('[site](https://aspie.com.br/x?a=1&b=2)'),'<p><a href="https://aspie.com.br/x?a=1&amp;b=2">site</a></p>')
 assert.equal(md.html('[escreva](mailto:dpo@exemplo.org)'),'<p><a href="mailto:dpo@exemplo.org">escreva</a></p>')
 for(const ok of ['/termos/','../termos/','#cookies','privacidade/','?versao=1.0'])assert.equal(md.urlSegura(ok),ok,ok)
 for(const ruim of ['javascript:alert(1)','JavaScript:alert(1)','data:text/html,x','http://a.com','//mal.com','/\\mal.com','vbscript:x','https:/x','a"b','',null])
  assert.equal(md.urlSegura(ruim),null,String(ruim))
 assert.equal(md.html('[x](javascript:alert(1))'),'<p>[x](javascript:alert(1))</p>')
})

test('todo o resto sai escapado', ()=>{
 const html=md.html('<script>alert(1)</script>\n## <img src=x onerror=alert(1)>\n- <b>"oi"</b>\n| <i>x</i> |\n**<u>&</u>**\n[<b>t</b>](https://a.com/"onmouseover="x)')
 assert.doesNotMatch(html,/<(script|img|b|i|u)[\s>]/)
 assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
 assert.match(html,/<strong>&lt;u&gt;&amp;&lt;\/u&gt;<\/strong>/)
 assert.match(html,/&quot;oi&quot;/)
 assert.doesNotMatch(html,/onmouseover="/)
 // # sozinho (h1) e #### não são títulos aceitos: viram texto.
 assert.equal(md.html('# Título\n#### Sub'),'<p># Título #### Sub</p>')
})

test('página dos textos: versão da URL, vigente por tipo e histórico', ()=>{
 assert.equal(legais.versaoValida('1.0'),'1.0')
 assert.equal(legais.versaoValida('2026-12'),'2026-12')
 for(const ruim of ['../x','1 0','<b>','',null,'x'.repeat(21)])assert.equal(legais.versaoValida(ruim),null,String(ruim))
 const lista=[{tipo:'termos',versao:'2',texto:'t'},{tipo:'privacidade',versao:'3',texto:'p'}]
 assert.equal(legais.vigente(lista,'privacidade').versao,'3')
 assert.equal(legais.vigente([{tipo:'termos',versao:'2',texto:'t'}],'privacidade'),null)
 assert.equal(legais.vigente(null,'termos'),null)
 assert.deepEqual(legais.anteriores([{versao:'3'},{versao:'2'},{versao:'../1'}],'3').map(x=>x.versao),['2'])
 assert.deepEqual(legais.anteriores(undefined,'3'),[])
})

test('título da aba: versão antiga entra no título, conforme o tipo', ()=>{
 assert.equal(legais.tituloPagina('privacidade','2'),'Política de privacidade (versão 2) | ASPIE')
 assert.equal(legais.tituloPagina('termos','1.0'),'Termos de uso (versão 1.0) | ASPIE')
 assert.equal(legais.tituloPagina('termos',null),'Termos de uso | ASPIE')
 assert.equal(legais.tituloPagina('termos','<b>'),'Termos de uso | ASPIE')
})
