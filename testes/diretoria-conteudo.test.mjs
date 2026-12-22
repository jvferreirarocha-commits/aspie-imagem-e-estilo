// Conversões do painel de conteúdo da diretoria (diretoria/conteudo-api.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const C=require('../diretoria/conteudo-api.js')

test('busca todas as páginas da lista', async()=>{
 const pedidos=[]
 const get=async url=>{pedidos.push(url);const p=Number(new URL(url,'http://x').searchParams.get('page'));return {data:[p],meta:{last_page:3}}}
 assert.deepEqual(await C.todas(get,'/api/diretoria/novidades'),[1,2,3])
 assert.equal(pedidos[0],'/api/diretoria/novidades?per_page=100&page=1')
 assert.deepEqual(await C.todas(async()=>({data:['a']}),'/x?y=1'),['a'])
})

test('registro publicado sem mudança não tem rascunho; em edição e rascunho têm', ()=>{
 const base={id:7,draft:{pin:true},live:{pin:true},published:'2026-12-22T10:00:00-03:00',updated:'2026-12-22T10:05:00-03:00'}
 const publicado=C.registro({...base,status:'publicado'})
 assert.equal(publicado.draft,null)
 assert.equal(publicado.live.published,Date.parse('2026-12-22T10:00:00-03:00'))
 assert.equal(publicado.updated,Date.parse('2026-12-22T10:05:00-03:00'))
 assert.deepEqual(C.registro({...base,status:'em_edicao'}).draft,{pin:true})
 const rascunho=C.registro({...base,status:'rascunho',live:null,published:null})
 assert.equal(rascunho.live,null)
 assert.equal(rascunho.published,0)
})

test('novidade vai para a API com ids de arquivo e paid sempre presente', ()=>{
 const x={kind:1,pt:{title:'Oi',body:'Texto'},es:{title:'',body:''},files:[{id:12,name:'ata.pdf'},{id:13}],photo:{id:11,url:'/api/arquivos/11'},video:'https://v',notify:true,pin:false}
 assert.deepEqual(C.novidade(x),{kind:1,pt:{title:'Oi',body:'Texto'},es:{title:'',body:''},en:{title:'',body:''},files:[12,13],photo:11,video:'https://v',notify:true,pin:false,paid:false})
 assert.equal(C.novidade({...x,photo:null}).photo,null)
})

test('benefício vai para a API com logo em id e desconto em número', ()=>{
 const x={name:' Studio ',texts:['pt','es'],logo:{id:31,url:'/a'},discount:'15',usage:'once',expires:'',code:'ASPIE',notify:false,email:'a@b.com'}
 const saida=C.beneficio(x)
 assert.equal(saida.name,'Studio')
 assert.deepEqual(saida.texts,['pt','es',''])
 assert.equal(saida.logo,31)
 assert.equal(saida.discount,15)
 assert.equal(saida.whatsapp,'')
 assert.equal(C.beneficio({...x,logo:null,discount:'abc'}).discount,null)
})

test('benefício com desconto vazio vai como null, não 0', ()=>{
 for(const discount of ['','  ',undefined,null])assert.equal(C.beneficio({discount}).discount,null)
 assert.equal(C.beneficio({discount:0}).discount,0)
 assert.equal(C.beneficio({discount:' 20 '}).discount,20)
})

test('edição da revista: rascunho só quando não publicada ou alterada', ()=>{
 const r={id:3,rascunho:{title:'A'},publicado:{title:'A'},alterada:false,publicadoEm:'2026-12-01T00:00:00Z'}
 assert.equal(C.edicao(r).draft,null)
 assert.deepEqual(C.edicao({...r,alterada:true}).draft,{title:'A'})
 assert.deepEqual(C.edicao({...r,publicado:null}).draft,{title:'A'})
})

test('conteúdo da edição descarta campos que a API não guarda', ()=>{
 const x={title:'T',month:'2026-12',number:'5',cover:'/api/revista/imagens/1',description:'',url:'https://heyzine.com/x',notify:1,label:'Edição 05',announced:1,
  articles:[{id:'a1',title:'Art',category:'Cores',page:'2',author:'',image:'',extra:1}]}
 assert.deepEqual(C.conteudoEdicao(x),{title:'T',month:'2026-12',number:5,cover:'/api/revista/imagens/1',description:null,url:'https://heyzine.com/x',notify:true,
  articles:[{id:'a1',title:'Art',category:'Cores',page:2,author:null,url:null,image:null}]})
})

test('seções do site: nulo é o texto original e não entra no objeto', ()=>{
 const lista=[{secao:'capa',rascunho:{fields:['a']},publicado:null},{secao:'time',rascunho:{fields:['b']},publicado:{fields:['c']}},{secao:'faq',rascunho:null,publicado:null}]
 assert.deepEqual(C.secoes(lista),{live:{time:{fields:['c']}},draft:{capa:{fields:['a']},time:{fields:['b']}}})
})

test('fotos do álbum: ordem final e removidas', ()=>{
 assert.deepEqual(C.ordemDasFotos([{id:5},{id:2},{id:9}],[2,3,5,9]),{ids:[5,2,9],removidas:[3]})
 assert.deepEqual(C.fotosNovas([1,2],[{id:1},{id:2},{id:7},{id:8}]),[7,8])
})

test('voucher do painel na língua escolhida (o voucher usa pt, en, es)', ()=>{
 const [x,lingua]=C.voucher({texts:['pt','es','en'],logo:{url:'/api/arquivos/1'}},1)
 assert.equal(x.texts[lingua],'es')
 assert.equal(x.logo,'/api/arquivos/1')
 assert.equal(C.voucher({texts:['pt','es','en'],logo:null},2)[0].logo,'')
})

test('conteúdo publicado antes (firstPublished, mesmo despublicado) mostra a ajuda de avisar de novo', ()=>{
 assert.equal(C.jaPublicado(undefined),false)
 assert.equal(C.jaPublicado({status:'rascunho',draft:{},live:null,firstPublished:null}),false)
 assert.equal(C.jaPublicado({status:'rascunho',draft:{},live:null,firstPublished:'2027-01-02T10:00:00-03:00'}),true)
})
