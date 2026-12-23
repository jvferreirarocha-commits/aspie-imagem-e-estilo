// Lógica pura do painel da diretoria: financeiro, aulas e calendário. Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const fin=require('../diretoria/financeiro.js')
const aulas=require('../diretoria/aulas.js')
const cal=require('../diretoria/calendario.js')

test('converte o valor digitado em centavos', ()=>{
 assert.equal(fin.centavos('80'),8000)
 assert.equal(fin.centavos('80,5'),8050)
 assert.equal(fin.centavos('80.00'),8000)
 assert.equal(fin.centavos('1.234,56'),123456)
 assert.equal(fin.centavos('R$ 12,90'),1290)
 for(const ruim of ['','-5','abc','1,234','12,345',null])assert.equal(fin.centavos(ruim),0,String(ruim))
})

test('monta a query da lista de cobranças a partir dos filtros da tela', ()=>{
 assert.equal(fin.filtros(),'per_page=50')
 const q=new URLSearchParams(fin.filtros({aba:2,vencimento:3,tipo:'avulsa',forma:'pix',busca:' Ana ',page:2}))
 assert.equal(q.get('status'),'em_atraso')
 assert.equal(q.get('vencimento'),'30dias')
 assert.equal(q.get('tipo'),'avulsa')
 assert.equal(q.get('forma'),'pix')
 assert.equal(q.get('busca'),'Ana')
 assert.equal(q.get('page'),'2')
 assert.equal(new URLSearchParams(fin.filtros({tipo:'qualquercoisa',forma:undefined})).has('tipo'),false)
})

test('só aceita link de pagamento HTTPS do Asaas', ()=>{
 assert.equal(fin.linkPagamento('https://www.asaas.com/i/123'),true)
 assert.equal(fin.linkPagamento('https://sandbox.asaas.com/i/123'),true)
 for(const ruim of ['http://www.asaas.com/i/1','https://asaas.com.golpe.com/i/1','https://user:x@www.asaas.com/i/1','https://www.asaas.com/','javascript:alert(1)',null])
  assert.equal(fin.linkPagamento(ruim),false,String(ruim))
})

test('cupom vai para a API com percentual inteiro ou centavos', ()=>{
 assert.deepEqual(fin.cupomParaApi({code:' bemvinda ',percent:true,discount:'10',expires:'',limit:'',mode:'todas',active:true}),
  {code:'BEMVINDA',percent:true,value:10,expires:null,limit:null,mode:'todas',active:true,valeCadastro:false,valeRenovacao:false,descontoCiclo:false})
 assert.deepEqual(fin.cupomParaApi({code:'X',percent:false,discount:'50,00',expires:'2027-01-31',limit:'3',mode:'estudante',active:false,valeCadastro:true,valeRenovacao:true,descontoCiclo:true}),
  {code:'X',percent:false,value:5000,expires:'2027-01-31',limit:3,mode:'estudante',active:false,valeCadastro:true,valeRenovacao:true,descontoCiclo:true})
 assert.equal(fin.cupomParaApi({code:'X',percent:true,discount:'12,5'}).value,0)
})

test('lista de cupons diz onde cada um vale; cupom antigo vale no cadastro', ()=>{
 assert.equal(fin.ondeVale({valeCadastro:true,valeRenovacao:true}),'Cadastro e renovação')
 assert.equal(fin.ondeVale({valeCadastro:false,valeRenovacao:true}),'Renovação')
 assert.equal(fin.ondeVale({valeCadastro:true,valeRenovacao:false}),'Cadastro')
 assert.equal(fin.ondeVale({}),'Cadastro')
})

test('estorno parcial: reais viram centavos, de 1 centavo até o que ainda pode voltar', ()=>{
 assert.deepEqual(fin.valorEstorno('50,00',8000),{valor:5000})
 assert.deepEqual(fin.valorEstorno('R$ 80',8000),{valor:8000})
 assert.deepEqual(fin.valorEstorno('0,01',8000),{valor:1})
 assert.match(fin.valorEstorno('80,01',8000).erro,/passa do que ainda pode ser devolvido \(R\$\s80,00\)/)
 assert.deepEqual(fin.valorEstorno('1.234,56',200000),{valor:123456})
 for(const ruim of ['','0','0,00','abc','-5','1,234'])assert.ok(fin.valorEstorno(ruim,8000).erro,ruim)
 for(const restante of [0,-100])assert.match(fin.valorEstorno('1,00',restante).erro,/Não há mais nada a devolver/)
})

test('corpo do estorno: valor só no parcial, período só na cobrança da associação, assinatura só no total', ()=>{
 assert.deepEqual(fin.corpoEstorno({motivo:'Pedido da associada',parcial:false,restante:8000,manter:fin.manterPorPadrao(false),cancelarAssinatura:true}),
  {corpo:{motivo:'Pedido da associada',cancelarAssinatura:true,manterPeriodo:false},devolve:8000})
 assert.deepEqual(fin.corpoEstorno({motivo:'Ajuste',parcial:true,valor:2500,restante:8000,manter:fin.manterPorPadrao(true),cancelarAssinatura:true}),
  {corpo:{motivo:'Ajuste',cancelarAssinatura:false,manterPeriodo:true,valor:2500},devolve:2500})
 assert.deepEqual(fin.corpoEstorno({motivo:'Avulsa',parcial:false,restante:3000,manter:null}),
  {corpo:{motivo:'Avulsa',cancelarAssinatura:false},devolve:3000})
})

test('estorno pergunta pelo período só em cobrança da associação', ()=>{
 for(const tipo of ['anuidade','parcela','renovacao'])assert.equal(fin.daAssociacao(tipo),true,tipo)
 for(const tipo of ['avulsa',undefined])assert.equal(fin.daAssociacao(tipo),false,String(tipo))
})

test('lê o nome do arquivo exportado no cabeçalho', ()=>{
 assert.equal(fin.nomeArquivo('attachment; filename=pagamentos-2027-03-01.csv','x.csv'),'pagamentos-2027-03-01.csv')
 assert.equal(fin.nomeArquivo('attachment; filename="a/../b.csv"','x.csv'),'a..b.csv')
 assert.equal(fin.nomeArquivo(null,'x.csv'),'x.csv')
})

test('etiqueta da situação usa as cores do financeiro', ()=>{
 assert.equal(fin.cor('em_aberto'),1)
 assert.equal(fin.cor('em_atraso'),2)
 assert.equal(fin.cor('pago'),3)
 assert.equal(fin.cor('cancelado'),0)
})

const agora=Date.parse('2027-01-10T12:00:00-03:00')
const aula={title:' Cor ',name:'Laura',start:'2027-01-12T19:30:00-03:00',minutes:60,steps:[' a ',''],material:true,img:'../assets/benefit2.webp',publico:'todos',modalidades:['efetivo'],alerts:[true],files:[{id:1}],video:{status:'pronto'},id:9}

test('aula vai para a API sem mídia e com o rascunho limpo', ()=>{
 const item=aulas.paraApi(aula,true)
 assert.equal(item.title,'Cor')
 assert.deepEqual(item.steps,['a'])
 assert.equal(item.material,true)
 assert.deepEqual(item.modalidades,[])
 assert.deepEqual(item.alerts,[true,false,false])
 assert.equal(item.publicar,true)
 for(const k of ['files','video','id'])assert.equal(k in item,false,k)
 assert.equal('publicar' in aulas.paraApi(aula),false)
 assert.equal(aulas.paraApi({...aula,img:'/api/arquivos/3?signature=x'}).img,null)
 assert.equal(aulas.paraApi({...aula,steps:[]}).material,false)
 assert.equal(aulas.paraApi({...aula,mode:'file',recording:'https://zoom.us/rec/1'}).recording,null)
 assert.deepEqual(aulas.paraApi({...aula,publico:'modalidades',modalidades:['efetivo','efetivo']}).modalidades,['efetivo'])
})

test('confere a aula antes de publicar', ()=>{
 const ok=aulas.paraApi(aula,true)
 assert.equal(aulas.conferir(ok,true,agora),'')
 assert.match(aulas.conferir({...ok,title:''},false,agora),/título/)
 assert.match(aulas.conferir({...ok,name:''},true,agora),/palestrante/)
 assert.equal(aulas.conferir({...ok,name:''},false,agora),'')
 assert.match(aulas.conferir({...ok,url:'http://zoom.us/j/1'},false,agora),/HTTPS para a transmissão/)
 assert.match(aulas.conferir({...ok,recording:'https://youtube.com/x'},false,agora),/Zoom/)
 assert.match(aulas.conferir({...ok,recording:'https://us06web.zoom.us/rec/1'},true,agora),/aula futura/)
 assert.match(aulas.conferir({...ok,publico:'modalidades',modalidades:[]},false,agora),/modalidade/)
})

test('separa as aulas nas abas da lista', ()=>{
 assert.equal(aulas.tipo({...aula,published:false},agora),4)
 assert.equal(aulas.tipo({...aula,published:true,video:{emUso:false}},agora),1)
 assert.equal(aulas.tipo({...aula,published:true,start:'2027-01-01T19:00:00-03:00',video:{}},agora),2)
 assert.equal(aulas.tipo({...aula,published:true,video:{emUso:true}},agora),3)
 assert.equal(aulas.tipo({...aula,published:true,recording:'https://zoom.us/rec/1',video:{}},agora),3)
})

test('CSV de presenças protege contra fórmula', ()=>{
 assert.equal(aulas.csv([['Nome','E-mail'],['=SOMA(1)','a"b@x.com']]),'"Nome";"E-mail"\r\n"\'=SOMA(1)";"a""b@x.com"')
})

test('registro de evento da API vira a forma da tela', ()=>{
 const nomes=new Map()
 const draft={names:['A','',''],date:'2027-03-20',time:'15:00',audience:'custom',people:[{id:4,nome:'Ana'}]}
 const r=cal.registro({id:1,status:'em_edicao',draft,live:{...draft,people:[]}},nomes)
 assert.deepEqual(r.draft.people,[4])
 assert.equal(nomes.get(4),'Ana')
 assert.ok(r.live)
 assert.equal(cal.registro({id:2,status:'publicado',draft,live:draft}).draft,null)
 assert.equal(cal.registro({id:3,status:'rascunho',draft,live:null}).live,null)
 assert.equal(cal.registro({id:4,status:'rascunho',draft,live:null,firstPublished:'2027-01-02T10:00:00-03:00'}).firstPublished,'2027-01-02T10:00:00-03:00')
 assert.equal(cal.registro({id:5,status:'rascunho',draft,live:null}).firstPublished,null)
})

test('evento vai para a API com pessoas só no público escolhido', ()=>{
 const x={names:[' Encontro ',undefined,''],date:'2027-03-20',time:'15:00',format:'Presencial',city:' Curitiba ',audience:'members',people:[4],notify:1,extra:'x'}
 const e=cal.paraApi(x)
 assert.deepEqual(e.names,['Encontro','',''])
 assert.equal(e.city,'Curitiba')
 assert.deepEqual(e.people,[])
 assert.equal(e.notify,true)
 assert.equal('extra' in e,false)
 assert.deepEqual(cal.paraApi({...x,audience:'custom',people:[4,'5','x']}).people,[4,5])
})

test('minha agenda mostra só o que a pessoa da diretoria vê', ()=>{
 const diretor={id:4,cargo:{slug:'eventos'},associada:null}
 assert.equal(cal.minha({audience:'all'},diretor),true)
 assert.equal(cal.minha({audience:'board'},diretor),true)
 assert.equal(cal.minha({audience:'members'},diretor),false)
 assert.equal(cal.minha({audience:'members'},{...diretor,associada:{}}),true)
 assert.equal(cal.minha({audience:'custom',people:[4]},diretor),true)
 assert.equal(cal.minha({audience:'custom',people:[5]},diretor),false)
 assert.equal(cal.minha(null,diretor),false)
})

test('exportação vai sem página nem per_page', ()=>{
 assert.equal(fin.filtros({per_page:0}),'')
 const q=new URLSearchParams(fin.filtros({aba:1,busca:'Ana',per_page:0}))
 assert.equal(q.get('status'),'em_aberto')
 assert.equal(q.has('per_page'),false)
 assert.equal(q.has('page'),false)
})

test('avisos do resumo: falha ao carregar, estornos e webhooks com falha', ()=>{
 assert.deepEqual(fin.avisos({status:'erro',erro:'Sem conexão.'}),['Não foi possível carregar os totais. Sem conexão.'])
 assert.deepEqual(fin.avisos({status:'carregando'}),[])
 assert.deepEqual(fin.avisos({status:'ok',raw:{estornosComFalha:0,webhooksComFalha:0}}),[])
 assert.deepEqual(fin.avisos({status:'ok',raw:{estornosComFalha:1,webhooksComFalha:2}}),
  ['1 estorno falhou. Abra a cobrança e repita o estorno.','2 avisos do Asaas com falha. Fale com o suporte técnico.'])
 assert.match(fin.avisos({status:'ok',raw:{estornosComFalha:3}})[0],/^3 estornos falharam/)
 assert.deepEqual(fin.avisos({status:'ok',raw:{estornosExternos:1}}),['1 estorno foi feito direto no Asaas. Confira o vencimento nas fichas das associadas.'])
 assert.match(fin.avisos({status:'ok',raw:{estornosExternos:2}})[0],/^2 estornos foram feitos direto no Asaas/)
})

test('cobrança avulsa para associada: estrangeira só no cartão, sem CPF não cobra', ()=>{
 assert.equal(fin.pagadorAssociada(null,'pix'),'')
 assert.equal(fin.pagadorAssociada({temCpf:true,estrangeira:false},'pix'),'')
 assert.match(fin.pagadorAssociada({temCpf:false,estrangeira:false},'cartao'),/sem CPF/i)
 assert.equal(fin.pagadorAssociada({temCpf:false,estrangeira:true},'cartao'),'')
 for(const forma of ['pix','boleto','qualquer'])assert.match(fin.pagadorAssociada({temCpf:false,estrangeira:true},forma),/só com cartão/)
})
