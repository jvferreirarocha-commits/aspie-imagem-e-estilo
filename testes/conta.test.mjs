// Lógica pura da área da associada (plataforma/conta.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const conta=require('../plataforma/conta.js')

test('datas sem hora não mudam de dia pelo fuso', ()=>{
 assert.equal(conta.iso(new Date(2027,0,5)),'2027-01-05')
 assert.equal(conta.dia('2027-01-10').getDate(),10)
 assert.equal(conta.dia('2027-01-10T19:30:00-03:00').getMonth(),0)
 assert.equal(conta.dia(null),null)
 assert.equal(conta.dataCurta('2027-01-10'),'10/01/2027')
 assert.equal(conta.dataCurta(''),'')
})

test('dinheiro em centavos', ()=>{
 assert.equal(conta.dinheiro(4990).replace(/\s/g,' '),'R$ 49,90')
 assert.equal(conta.dinheiro(null),'')
})

test('telefone: mostra com máscara e grava só dígitos', ()=>{
 assert.equal(conta.telefone('41999990000'),'(41) 99999-0000')
 assert.equal(conta.telefone('4133334444'),'(41) 3333-4444')
 assert.equal(conta.telefone(null),'')
 assert.equal(conta.telefoneDigitos('(41) 99999-0000'),'41999990000')
 assert.equal(conta.telefoneDigitos('+55 41 99999-0000'),'5541999990000')
 assert.equal(conta.telefoneDigitos('  '),'')
 assert.equal(conta.telefoneDigitos('41 9999'),null)
 assert.equal(conta.telefoneDigitos('ana@x.com'),null)
})

test('especialidades separadas por vírgula, sem repetir', ()=>{
 assert.deepEqual(conta.especialidades(' Visagismo,  Coloração  pessoal ;Visagismo,,'),['Visagismo','Coloração pessoal'])
 assert.deepEqual(conta.especialidades(''),[])
})

test('link de pagamento só https', ()=>{
 assert.equal(conta.linkPagamento('https://www.asaas.com/i/123'),'https://www.asaas.com/i/123')
 for(const ruim of ['http://asaas.com/i/1','javascript:alert(1)','https://a:b@asaas.com/','',null])assert.equal(conta.linkPagamento(ruim),null,String(ruim))
})

test('motivo da falta de acesso considera suspensa_por', ()=>{
 assert.equal(conta.motivo('vencida',null),'vencida')
 assert.equal(conta.motivo('suspensa','atraso'),'atraso')
 assert.equal(conta.motivo('suspensa','diretoria'),'suspensa')
 assert.equal(conta.motivo('suspensa','contestacao'),'suspensa')
 assert.equal(conta.motivo('pendente',null),'pendente')
 assert.equal(conta.motivo('cancelada',null),'cancelada')
 assert.equal(conta.podePagar('atraso'),true)
 assert.equal(conta.podePagar('vencida'),true)
 assert.equal(conta.podePagar('suspensa'),false)
 assert.equal(conta.nomeSituacao('carencia'),'Em carência')
})

test('parcelas da assinatura limitadas ao ciclo', ()=>{
 assert.deepEqual(conta.parcelas({valor:4990,parcelasPagas:4,totalParcelas:12}),{total:12,pagas:4,restantes:8,valor:4990})
 assert.equal(conta.parcelas({valor:1,parcelasPagas:15,totalParcelas:12}).pagas,12)
 assert.equal(conta.parcelas(null),null)
})

test('próximos compromissos juntam eventos, aulas e lembretes por dia', ()=>{
 const eventos=[{names:['Encontro','Encuentro','Meeting'],date:'2027-01-21',time:'15:00'},{names:['Antigo'],date:'2026-12-01',time:'10:00'}]
 const aulas=[{title:'Coloração',start:'2027-01-21T19:30:00-03:00',recording:null},{title:'Gravada',start:'2027-01-05T10:00:00-03:00',recording:'https://zoom.us/r'}]
 const lembretes=[{dia:'2027-01-02',texto:'Levar a paleta'}]
 assert.deepEqual(conta.proximos({eventos,aulas,lembretes},'2027-01-01'),[
  {dia:'2027-01-02',texto:'Levar a paleta'},
  {dia:'2027-01-21',texto:'15:00 · Encontro · 19:30 · Coloração'}])
 assert.equal(conta.proximos({eventos},'2027-01-01','en')[0].texto,'15:00 · Meeting')
 assert.deepEqual(conta.proximos({},'2027-01-01'),[])
})

test('um lembrete por dia e pedido LGPD mais recente', ()=>{
 const m=conta.lembretesPorDia([{id:1,dia:'2027-01-02',texto:'a'},{id:2,dia:'2027-01-02',texto:'b'}])
 assert.equal(m.get('2027-01-02').id,1)
 const pedidos=[{tipo:'copia',situacao:'aberto'},{tipo:'copia',situacao:'concluido'},{tipo:'exclusao',situacao:'recusado'}]
 assert.equal(conta.ultimoPedido(pedidos,'copia').situacao,'aberto')
 assert.equal(conta.pedidoAberto(pedidos,'copia'),true)
 assert.equal(conta.pedidoAberto(pedidos,'exclusao'),false)
 assert.equal(conta.ultimoPedido([],'copia'),null)
})

test('link da notificação só dentro do site', ()=>{
 assert.equal(conta.linkAviso('/plataforma/aulas/'),'/plataforma/aulas/')
 assert.equal(conta.linkAviso('https://mal.com'),null)
 assert.equal(conta.linkAviso(null),null)
})
