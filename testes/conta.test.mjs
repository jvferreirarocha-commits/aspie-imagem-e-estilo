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
 // Estrangeira ou endereço fora do Brasil: código do país, sem máscara de DDD (mesmo com 10 ou 11 dígitos).
 assert.equal(conta.telefone('4420794609',true),'+4420794609')
 assert.equal(conta.telefone('35191234567',true),'+35191234567')
 assert.equal(conta.telefone('',true),'')
 assert.equal(conta.telefoneDigitos('(41) 99999-0000'),'41999990000')
 assert.equal(conta.telefoneDigitos('+55 41 99999-0000'),'5541999990000')
 assert.equal(conta.telefoneDigitos('  '),'')
 assert.equal(conta.telefoneDigitos('41 9999'),null)
 assert.equal(conta.telefoneDigitos('ana@x.com'),null)
 // Estrangeira ou endereço fora do Brasil (D21): telefone internacional de 8 a 15 dígitos.
 assert.equal(conta.telefoneDigitos('+44 20 7946 0958',true),'442079460958')
 assert.equal(conta.telefoneDigitos('+1 202 555 0123 45678',true),null)
 assert.equal(conta.telefoneDigitos('1234567',true),null)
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

test('pedido LGPD mais recente', ()=>{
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

test('link absoluto do próprio site (o do e-mail) vira caminho no sino', ()=>{
 const site='https://homolog.aspie.com.br'
 assert.equal(conta.linkAviso(site+'/plataforma/#mensagens',site),'/plataforma/#mensagens')
 assert.equal(conta.linkAviso(site+'/plataforma/financeiro/',site),'/plataforma/financeiro/')
 // Outro site, mesmo com o nosso endereço no meio ou com barra dupla, continua recusado.
 assert.equal(conta.linkAviso('https://mal.com/'+site,site),null)
 assert.equal(conta.linkAviso(site+'.mal.com/x',site),null)
 assert.equal(conta.linkAviso(site+'//mal.com',site),null)
 assert.equal(conta.linkAviso(site+'/\\mal.com',site),null)
 assert.equal(conta.linkAviso(site+'@mal.com/x',site),null)
 assert.equal(conta.linkAviso(site+'/\tx',site),null)
 assert.equal(conta.linkAviso(site,site),null)
})

test('link que passa pelo login: com sessão vai direto ao retorno, só dentro do site', ()=>{
 assert.equal(conta.semLogin('/login/?retorno=/plataforma/perfil/'),'/plataforma/perfil/')
 assert.equal(conta.semLogin('/login/?retorno=%2Fcadastro%2F'),'/cadastro/')
 assert.equal(conta.semLogin('/plataforma/#aulas'),'/plataforma/#aulas')
 assert.equal(conta.semLogin(null),null)
 for(const fora of ['/login/?retorno=https://mal.com','/login/?retorno=//mal.com','/login/?retorno=%2F%5Cmal.com','/login/?x=1'])assert.equal(conta.semLogin(fora),fora)
})

test('cupom da renovação: código em maiúsculas e valor pelo plano', ()=>{
 const t=pt=>pt
 assert.equal(conta.codigoCupom('  volta10 '),'VOLTA10')
 assert.equal(conta.codigoCupom(null),'')
 const d={anual:44991,mensal:4491,descontoAnual:4999,descontoMensal:499}
 assert.equal(conta.textoCupomRenovacao(d,'anual',t),'Renovação com o cupom: R$\u00a0449,91 (desconto de R$\u00a049,99).')
 assert.equal(conta.textoCupomRenovacao(d,'recorrente',t),'Primeira parcela com o cupom (as outras sem desconto): R$\u00a044,91 (desconto de R$\u00a04,99).')
 assert.equal(conta.textoCupomRenovacao({...d,descontoCiclo:true},'recorrente',t),'Cada uma das 12 parcelas do ano com o cupom: R$\u00a044,91 (desconto de R$\u00a04,99).')
 assert.equal(conta.textoCupomRenovacao({anual:1000},'anual',t),'Renovação com o cupom: R$\u00a010,00.')
 assert.equal(conta.textoCupomRenovacao(null,'anual',t),'')
 assert.equal(conta.textoCupomRenovacao({...d,descontoAnual:0},'anual',t),'Renovação com o cupom: R$\u00a0449,91.')
 assert.equal(conta.textoCupomRenovacao({descontoMensal:499},'recorrente',t),'')
})

test('cupom da renovação: não reenvia o código já recusado; recusa por cobrança já gerada explica o caminho', ()=>{
 const t=pt=>pt
 assert.equal(conta.codigoParaEnviar('',''),'')
 assert.equal(conta.codigoParaEnviar(' volta10 ',''),'VOLTA10')
 assert.equal(conta.codigoParaEnviar('volta10','VOLTA10'),null)
 assert.equal(conta.codigoParaEnviar('outro','VOLTA10'),'OUTRO')
 assert.equal(conta.mensagemCupomRecusado('Cupom esgotado.',t),'Cupom esgotado.')
 assert.match(conta.mensagemCupomRecusado('Sua cobrança de renovação já foi gerada sem este cupom. Pague a cobrança em aberto ou fale com a ASPIE.',t),/apague o cupom e renove de novo\.$/)
})
