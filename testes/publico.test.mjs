// Lógica pura do site público (publico.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const p=require('../publico.js')

test('datas no formato do site', ()=>{
 assert.equal(p.dataBR('2027-08-20'),'20/08/2027')
 assert.equal(p.dataBR(''),'')
 assert.equal(p.dataBR(null),'')
 assert.match(p.dataEvento('2027-03-20','15:00'),/20.*mar.*2027 · 15:00$/)
 assert.doesNotMatch(p.dataEvento('2027-03-20',''),/·/)
 assert.equal(p.dataEvento('20/03/2027','15:00'),'')
 // 01:00 em Brasília ainda é o dia 22, mesmo em UTC já sendo dia 22 04:00.
 assert.match(p.dataPublicacao('2026-12-22T01:00:00-03:00'),/^22 de dez/)
 assert.equal(p.dataPublicacao('ontem'),'')
})

test('textos no idioma pedido, com o português como reserva', ()=>{
 const post={pt:{title:'Oi',body:'Corpo'},en:{title:'Hi',body:''},es:{title:'',body:''}}
 assert.deepEqual(p.textoNovidade(post,'en'),{title:'Hi',body:'Corpo'})
 assert.deepEqual(p.textoNovidade(post,'es'),{title:'Oi',body:'Corpo'})
 assert.equal(p.nomeEvento({names:['Encontro','','Meeting']},'en'),'Meeting')
 assert.equal(p.nomeEvento({names:['Encontro','','Meeting']},'es'),'Encontro')
 assert.equal(p.textoParceiro({texts:['pt','es']},'es'),'es')
 assert.equal(p.textoParceiro({texts:['pt']},'en'),'pt')
})

test('link externo só https, sem usuário e senha', ()=>{
 assert.equal(p.linkSeguro('https://sympla.com.br/x'),'https://sympla.com.br/x')
 for(const ruim of ['http://x.com','javascript:alert(1)','https://aspie.com.br@golpe.com','',null])assert.equal(p.linkSeguro(ruim),null,String(ruim))
})

test('arquivo da API só do mesmo site', ()=>{
 const o='https://aspie.com.br'
 assert.equal(p.urlLocal('/api/publico/conteudo/arquivos/3?signature=x',o),o+'/api/publico/conteudo/arquivos/3?signature=x')
 assert.equal(p.urlLocal(o+'/api/x',o),o+'/api/x')
 for(const ruim of [undefined,null,'','https://golpe.com/x','javascript:alert(1)'])assert.equal(p.urlLocal(ruim,o),null,String(ruim))
})

test('marcação simples das novidades vira blocos sem HTML', ()=>{
 const blocos=p.blocosTexto('## Título\nTexto **forte** e _leve_ com [link](https://aspie.com.br).\n- um\n- [ruim](https://a@b.com)\n\n<img src=x onerror=alert(1)>')
 assert.deepEqual(blocos[0],{tipo:'h3',partes:[{tipo:'texto',valor:'Título'}]})
 assert.deepEqual(blocos[1].partes.map(x=>x.tipo),['texto','strong','texto','em','texto','link','texto'])
 assert.equal(blocos[1].partes[5].url,'https://aspie.com.br/')
 assert.equal(blocos[2].tipo,'ul')
 assert.equal(blocos[2].itens.length,2)
 assert.deepEqual(blocos[2].itens[1],[{tipo:'texto',valor:'[ruim](https://a@b.com)'}])
 assert.deepEqual(blocos[3],{tipo:'p',partes:[{tipo:'texto',valor:'<img src=x onerror=alert(1)>'}]})
 assert.deepEqual(p.blocosTexto(null),[])
})

test('confirmação da newsletter só aceita o link assinado da própria API', ()=>{
 const origem='https://aspie.com.br'
 assert.equal(p.linkConfirmacao(origem+'/api/publico/newsletter/7/confirmar?pedido=1&expires=2&signature=abc',origem),
  '/api/publico/newsletter/7/confirmar?pedido=1&expires=2&signature=abc')
 for(const ruim of [
  'https://golpe.com/api/publico/newsletter/7/confirmar?signature=abc',
  origem+'/api/auth/logout?signature=abc',
  origem+'/api/publico/newsletter/7/confirmar',
  origem+'/api/publico/newsletter/7/descadastrar?signature=abc',
  '/api/publico/newsletter/7/confirmar?signature=abc','javascript:alert(1)',null
 ])assert.equal(p.linkConfirmacao(ruim,origem),null,String(ruim))
})

test('aviso da newsletter só para os valores conhecidos', ()=>{
 assert.equal(p.avisoNewsletter('confirmada').titulo,'Inscrição confirmada')
 assert.equal(p.avisoNewsletter('descadastrada').tipo,'descadastrada')
 assert.equal(p.avisoNewsletter('toString'),null)
 assert.equal(p.avisoNewsletter(null),null)
})

test('espera do token do antispam', ()=>{
 assert.equal(p.esperaToken(1000,1000),3300)
 assert.equal(p.esperaToken(1000,3000),1300)
 assert.equal(p.esperaToken(1000,9000),0)
})

test('filtros do diretório viram a consulta da API', ()=>{
 assert.equal(p.consultaDiretorio({cidade:'  São   Paulo ',uf:'sp',especialidade:'',page:1}),'cidade=S%C3%A3o+Paulo&uf=SP&per_page=20')
 assert.equal(p.consultaDiretorio({uf:'São',especialidade:'Visagismo',page:3}),'especialidade=Visagismo&page=3&per_page=20')
 assert.equal(p.consultaDiretorio(),'per_page=20')
})

test('código da carteirinha vem do QR e tem 24 hexadecimais', ()=>{
 assert.equal(p.codigoCarteirinha('?codigo=9F2C0000000000000000ABCD'),'9f2c0000000000000000abcd')
 for(const ruim of ['','?codigo=123','?codigo=../../api','?x=9f2c0000000000000000abcd','?codigo=9f2c0000000000000000abcdz'])
  assert.equal(p.codigoCarteirinha(ruim),null,ruim)
})

test('contatos das configurações viram links seguros', ()=>{
 assert.deepEqual(p.linksContato({whatsapp:'(41) 3798-7798',instagram:'@aspie.br'}),
  {whatsapp:'https://wa.me/554137987798',instagram:{url:'https://www.instagram.com/aspie.br/',nome:'@aspie.br'}})
 assert.equal(p.linksContato({whatsapp:'+55 41 99999-8888'}).whatsapp,'https://wa.me/5541999998888')
 assert.deepEqual(p.linksContato({whatsapp:'123',instagram:'a/../b'}),{whatsapp:null,instagram:null})
 assert.deepEqual(p.linksContato(null),{whatsapp:null,instagram:null})
})

test('encarregado do rodapé só com nome e e-mail válidos', ()=>{
 assert.deepEqual(p.encarregado({nome:'  Fulana   de Tal ',email:'dpo@exemplo.org'}),{nome:'Fulana de Tal',email:'dpo@exemplo.org'})
 assert.equal(p.encarregado(null),null)
 assert.equal(p.encarregado({nome:'',email:'dpo@exemplo.org'}),null)
 assert.equal(p.encarregado({nome:'Fulana',email:''}),null)
 for(const ruim of ['dpo','dpo@exemplo','a@b.c?subject=x','"x"@a.com','a b@c.com','javascript:alert(1)@a.com'])
  assert.equal(p.encarregado({nome:'Fulana',email:ruim}),null,ruim)
 assert.equal(p.encarregado({nome:'x'.repeat(121),email:'dpo@exemplo.org'}),null)
})
