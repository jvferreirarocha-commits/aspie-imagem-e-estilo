// Lógica pura do conteúdo da associada ligado à API (plataforma/conteudo-api.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const c=require('../plataforma/conteudo-api.js')

test('junta todas as páginas de uma lista paginada', async()=>{
 const pedidos=[]
 const get=async url=>{pedidos.push(url);const p=+url.match(/[?&]page=(\d+)/)[1];return {data:[p*10,p*10+1],meta:{last_page:3}}}
 assert.deepEqual(await c.todas(get,'/api/aulas?per_page=2'),[10,11,20,21,30,31])
 assert.deepEqual(pedidos,['/api/aulas?per_page=2&page=1','/api/aulas?per_page=2&page=2','/api/aulas?per_page=2&page=3'])
 assert.deepEqual(await c.todas(async()=>({data:[1]}),'/api/x'),[1])
})

test('não pede páginas sem fim se o servidor disser que há muitas', async()=>{
 let n=0
 await c.todas(async()=>{n++;return {data:[],meta:{last_page:9999}}},'/api/x')
 assert.equal(n,20)
})

test('formata a duração do vídeo', ()=>{
 assert.equal(c.duracao(4684),'1:18:04')
 assert.equal(c.duracao(125),'2:05')
 assert.equal(c.duracao(0),'0:00')
 assert.equal(c.duracao(null),'0:00')
})

test('bloqueio de avanço: até o maior ponto assistido mais a tolerância', ()=>{
 const estado={maiorPos:300,toleranciaSalto:30,done:false}
 assert.equal(c.posicaoPermitida(320,estado),320)
 assert.equal(c.posicaoPermitida(330,estado),330)
 assert.equal(c.posicaoPermitida(331,estado),300)
 assert.equal(c.posicaoPermitida(10,estado),10)
 assert.equal(c.posicaoPermitida(4000,{...estado,done:true}),4000)
 assert.equal(c.posicaoPermitida(31,{}),0)
})

test('posição a gravar: no fim vai a duração inteira, para a aula curta concluir', ()=>{
 // Vídeo de 16,57 s: o servidor guarda 17 e conclui com 95% (17). O segundo cheio (16) nunca chegaria lá.
 assert.equal(c.posicaoParaGravar(16.57,16.57,true),17)
 assert.equal(c.posicaoParaGravar(16.2,16.57,false),17)
 assert.equal(c.posicaoParaGravar(15.4,16.57,false),15)
 assert.equal(c.posicaoParaGravar(1799.4,3600,false),1799)
 assert.equal(c.posicaoParaGravar(12.7,NaN,false),12)
 assert.equal(c.posicaoParaGravar(12.7,Infinity,true),12)
})

test('aula da API no formato da tela', ()=>{
 const base={id:7,start:'2026-12-22T19:30:00-03:00',minutes:60,img:null,steps:null,files:null,temGravacao:false,video:false,recording:null,duration:null,duracaoVideo:null,liberada:true,announced:null,meuEstado:{yes:true}}
 const futura=c.aula(base)
 assert.equal(futura.recording,null)
 assert.equal(futura.img,'../assets/benefit2.webp')
 assert.deepEqual(futura.steps,[])
 assert.deepEqual(futura.files,[])
 assert.equal(futura.announced,0)
 assert.deepEqual(futura.meuEstado,{love:false,yes:true,pos:0,maiorPos:0,done:false})
 assert.equal(futura.date.getTime(),Date.parse(base.start))
 assert.equal(c.aula({...base,temGravacao:true,recording:'https://zoom.us/rec/x'}).recording,'https://zoom.us/rec/x')
 const mux=c.aula({...base,temGravacao:true,video:true,duracaoVideo:4684})
 assert.equal(mux.recording,'video')
 assert.equal(mux.duration,'1:18:04')
 // Quem não está em dia: a gravação existe, mas o link vem nulo.
 assert.equal(c.aula({...base,temGravacao:true,liberada:false}).recording,'bloqueada')
 assert.equal(c.aula({...base,announced:'2026-12-20T10:00:00-03:00'}).announced,Date.parse('2026-12-20T10:00:00-03:00'))
})

test('tópico do front vira o tópico da API', ()=>{
 assert.equal(c.topico('aula:3'),'aula-3')
 assert.equal(c.topico('geral'),'geral')
 assert.equal(c.topico(''),'geral')
})

test('conversa da API no formato da lista de mensagens', ()=>{
 const lista=c.conversa({id:7,topico:'geral',titulo:'Assuntos gerais',naoLida:true,ultimaEm:'2026-12-22T10:00:00-03:00',ultima:{por:'diretoria',texto:'Olá!'}})
 assert.equal(lista.unread,'member')
 assert.equal(lista.completa,false)
 assert.deepEqual(lista.items.map(i=>[i.by,i.text]),[['board','Olá!']])
 const detalhe=c.conversa({id:7,topico:'geral',titulo:'x',naoLida:false,ultimaEm:'2026-12-22T10:00:00-03:00',mensagens:[{id:1,por:'associada',texto:'Oi',em:'2026-12-22T09:58:00-03:00',anexo:null},{id:2,por:'diretoria',texto:'Olá!',em:'2026-12-22T10:00:00-03:00',anexo:null}]})
 assert.equal(detalhe.completa,true)
 assert.equal(detalhe.unread,'')
 assert.deepEqual(detalhe.items.map(i=>i.by),['member','board'])
 assert.equal(detalhe.last,Date.parse('2026-12-22T10:00:00-03:00'))
})

test('conversa do painel: não lida é da diretoria e traz o nome da associada', ()=>{
 const api={id:9,topico:'geral',titulo:'Assuntos gerais',associada:{id:2,nome:'Ana Exemplo'},naoLida:true,ultimaEm:'2026-12-23T11:06:00-03:00',ultima:{por:'associada',texto:'teste'}}
 const painel=c.conversa(api,true)
 assert.equal(painel.unread,'board')
 assert.equal(painel.name,'Ana Exemplo')
 assert.deepEqual(painel.items.map(i=>i.by),['member'])
 assert.equal(c.conversa(api).unread,'member')
 assert.equal(c.conversa({...api,naoLida:false},true).unread,'')
})

test('um lembrete por dia: vale o primeiro', ()=>{
 const mapa=c.lembretesPorDia([{id:1,dia:'2027-01-10',texto:'Paleta'},{id:2,dia:'2027-01-10',texto:'Outro'},{id:3,dia:'2027-01-11',texto:'Aula'}])
 assert.deepEqual(mapa.get('2027-01-10'),{id:1,texto:'Paleta'})
 assert.equal(mapa.size,2)
 assert.equal(c.lembretesPorDia(null).size,0)
})

test('dia local em AAAA-MM-DD', ()=>{
 assert.equal(c.dia(new Date(2027,0,5)),'2027-01-05')
})

test('álbum e benefício da API no formato das telas', ()=>{
 const a=c.album({id:7,ev:['7','16.05.2026','São Paulo','I Congresso'],photos:[{id:31,src:'/api/galeria/fotos/31',extra:1}]})
 assert.equal(a.id,'7')
 assert.equal(a.ev[0],'7')
 assert.deepEqual(a.photos,[{id:31,src:'/api/galeria/fotos/31'}])
 assert.equal(c.beneficio({id:1,logo:{id:3,url:'/api/arquivos/3?x'},texts:['a']}).logo,'/api/arquivos/3?x')
 assert.equal(c.beneficio({id:1,logo:null}).logo,'')
 assert.deepEqual(c.beneficio({id:1,texts:['pt','es','en']}).texts,['pt','en','es'])
 assert.deepEqual(c.beneficio({id:1}).texts,['','',''])
})

test('salvar em fila: um por vez, com o estado da hora em que sai, e só o último vale', async()=>{
 const enviados=[],soltar=[]
 const enviar=dados=>new Promise((ok,falha)=>{enviados.push(dados);soltar.push({ok,falha})})
 const salvar=c.salvarEmFila(enviar)
 const espera=()=>new Promise(r=>setImmediate(r))
 let estado=1
 const a=salvar(()=>estado)
 await espera()
 estado=2
 const b=salvar(()=>estado)
 estado=3
 await espera()
 assert.deepEqual(enviados,[1],'o segundo espera o primeiro')
 soltar[0].ok('r1')
 assert.deepEqual(await a,{ok:true,valor:'r1',ultimo:false})
 await espera()
 assert.deepEqual(enviados,[1,3],'o segundo sai com o estado mais novo')
 const erro=new Error('x')
 soltar[1].falha(erro)
 assert.deepEqual(await b,{ok:false,erro,ultimo:true})
})

test('anexo de mensagem vira link seguro com nome e tamanho', ()=>{
 const origem='http://localhost:8095/plataforma/'
 assert.deepEqual(c.anexoLink({nome:'comprovante.pdf',tamanho:20480,url:'/api/arquivos/9?expires=1&signature=x'},origem),{href:'http://localhost:8095/api/arquivos/9?expires=1&signature=x',texto:'comprovante.pdf · 20 KB'})
 assert.equal(c.anexoLink({nome:'a',url:'https://cdn.exemplo.com/a.pdf'},origem).texto,'a')
 assert.equal(c.anexoLink({nome:'a',url:'javascript:alert(1)'},origem),null)
 assert.equal(c.anexoLink({nome:'a',url:'http://outro.com/a'},origem),null)
 assert.equal(c.anexoLink({nome:'a',url:'https://u:p@outro.com/a'},origem),null)
 assert.equal(c.anexoLink(null,origem),null)
 assert.equal(c.tamanho(1572864),'1.5 MB')
})

test('rota da aula: o link do aviso de dúvida abre a aba Minhas dúvidas', ()=>{
 assert.deepEqual(c.rotaAula('#aulas/7/duvidas'),{id:'7',aba:3})
 assert.deepEqual(c.rotaAula('#aulas/7'),{id:'7',aba:0})
 assert.deepEqual(c.rotaAula('#aulas/7/outra'),{id:'7',aba:0})
 assert.deepEqual(c.rotaAula('#aulas'),{id:undefined,aba:0})
})

test('rota das mensagens: o aviso da resposta abre a conversa pelo id', ()=>{
 assert.deepEqual(c.rotaMensagens('#mensagens'),{conversa:''})
 assert.deepEqual(c.rotaMensagens('#mensagens/42'),{conversa:'42'})
 assert.equal(c.rotaMensagens('#mensagens/abc'),null)
 assert.equal(c.rotaMensagens('#mensagens/42/x'),null)
 assert.equal(c.rotaMensagens('#aulas/1'),null)
 assert.equal(c.rotaMensagens(''),null)
})
