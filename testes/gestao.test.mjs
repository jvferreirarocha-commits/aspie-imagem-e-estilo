// Lógica pura do painel da diretoria (diretoria/gestao.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const g=require('../diretoria/gestao.js')

test('monta a consulta sem os filtros vazios', ()=>{
 assert.equal(g.consulta({situacao:'em_dia',busca:'',uf:null,page:2,corrigidos:true,x:false}),'?situacao=em_dia&page=2&corrigidos=1')
 assert.equal(g.consulta({}),'')
 assert.equal(g.consulta({busca:'Ana & Bia'}),'?busca=Ana+%26+Bia')
})

test('lê valores em reais e devolve centavos', ()=>{
 assert.equal(g.centavos('49,90'),4990)
 assert.equal(g.centavos('49.9'),4990)
 assert.equal(g.centavos('R$ 1.234,56'),123456)
 assert.equal(g.centavos('0'),0)
 for(const ruim of ['','abc','1,234','12,345','-5','1e3',null])assert.equal(g.centavos(ruim),null,String(ruim))
 assert.equal(g.valorCampo(4990),'49,90')
})

test('lista de dias de aviso: limpa, ordena e recusa valor fora da regra', ()=>{
 assert.deepEqual(g.listaDias('7, 30,1 7'),[30,7,1])
 assert.equal(g.listaDias(''),null)
 assert.equal(g.listaDias('0, 7'),null)
 assert.equal(g.listaDias('400'),null)
 assert.equal(g.listaDias('1,2,3,4,5,6,7,8,9,10,11'),null)
})

test('listas de texto sem vazios nem repetidos', ()=>{
 assert.deepEqual(g.listaTexto(' Visagismo ,Moda,, Visagismo'),['Visagismo','Moda'])
 assert.deepEqual(g.linhas('Item  um\n\n item dois \r\nItem um'),['Item um','item dois'])
})

test('configurações: manda só o que mudou, no formato aninhado', ()=>{
 const antes={contato:{whatsapp:'4137987798',instagram:'aspie.br'},financeiro:{avisos_dias:[30,7,1],carencia_dias:15},lgpd:{meta_dias:15}}
 const depois={contato:{whatsapp:'4137987798',instagram:'aspie'},financeiro:{avisos_dias:[30,7,1],carencia_dias:20},lgpd:{meta_dias:15}}
 assert.deepEqual(g.mudancas(antes,depois),{contato:{instagram:'aspie'},financeiro:{carencia_dias:20}})
 assert.deepEqual(g.mudancas(antes,{financeiro:{avisos_dias:[30,1]}}),{financeiro:{avisos_dias:[30,1]}})
 assert.deepEqual(g.mudancas(antes,antes),{})
})

test('descreve o antes e o depois do registro de ações', ()=>{
 assert.equal(g.descrever({'contato.whatsapp':'******7798',ativo:true}),'contato.whatsapp: ******7798 · ativo: sim')
 assert.equal(g.descrever(null),'—')
 assert.equal(g.descrever({}),'—')
 assert.equal(g.descrever([30,7]),'30, 7')
})

test('início do período do filtro do registro', ()=>{
 const hoje=new Date(2027,0,5,15)
 assert.equal(g.inicioPeriodo(7,hoje),'2026-12-29')
 assert.equal(g.inicioPeriodo(0,hoje),'')
})

test('link de documento só do próprio site', ()=>{
 const origem='http://localhost:8096'
 assert.equal(g.linkSeguro('http://localhost:8096/api/arquivos/1?expires=1&signature=a',origem),'http://localhost:8096/api/arquivos/1?expires=1&signature=a')
 assert.equal(g.linkSeguro('/api/arquivos/1',origem),'http://localhost:8096/api/arquivos/1')
 for(const ruim of ['https://mal.com/x','javascript:alert(1)','//mal.com/a',null])assert.equal(g.linkSeguro(ruim,origem),null,String(ruim))
})

test('datas, faixa da paginação e relatório da importação', ()=>{
 assert.equal(g.dataBr('2027-08-20'),'20/08/2027')
 assert.equal(g.dataBr(null),'Sem data')
 assert.equal(g.faixa({total:45,from:21,to:40}),'21 – 40 de 45')
 assert.equal(g.faixa({total:0}),'0 resultados')
 assert.deepEqual(g.errosImportacao({erros:[{linha:3,mensagens:['CPF inválido.','E-mail inválido.']}]}),['Linha 3: CPF inválido. E-mail inválido.'])
 assert.deepEqual(g.errosImportacao(null),[])
})

test('rótulo de aprovar e prazo LGPD mais próximo', ()=>{
 assert.equal(g.rotuloAprovar({pago:false},true),'Aprovar para pagamento')
 assert.equal(g.rotuloAprovar({pago:true},true),'Aprovar')
 assert.equal(g.rotuloAprovar({pago:false},false),'Aprovar')
 assert.equal(g.proximoPrazo([{prazoEm:'2027-01-20T00:00:00-03:00'},{prazoEm:'2027-01-05T00:00:00-03:00'},{}]),'2027-01-05T00:00:00-03:00')
 assert.equal(g.proximoPrazo([]),null)
})

test('titular sem conta: e-mail e/ou CPF/CNPJ, só dígitos no documento', ()=>{
 assert.deepEqual(g.titularExterno(' Ana@Exemplo.com ',''),{dados:{email:'ana@exemplo.com'}})
 assert.deepEqual(g.titularExterno('','529.982.247-25'),{dados:{documento:'52998224725'}})
 assert.deepEqual(g.titularExterno('a@b.co','11.222.333/0001-81'),{dados:{email:'a@b.co',documento:'11222333000181'}})
 assert.equal(g.titularExterno('','').campo,'email')
 assert.equal(g.titularExterno('ana','').campo,'email')
 assert.equal(g.titularExterno('','1234').campo,'documento')
 assert.equal(g.titularExterno('','abc').campo,'documento')
})

test('titular sem conta: contagens em linhas, sem dado pessoal', ()=>{
 const r=g.contagensTitular({contatos:2,newsletter:1,cobrancas:2,email:'nao@deve.aparecer'})
 assert.equal(r.total,3)
 assert.deepEqual(r.linhas.map(([,n])=>n),[1,2]) // contatos do site saíram (D22): a chave antiga é ignorada
 assert.equal(g.contagensTitular(null).total,0)
 assert.equal(g.contagensTitular({newsletter:1,temConta:true}).temConta,true)
 assert.equal(g.contagensTitular({newsletter:1}).temConta,false)
 assert.equal(g.contagensTitular({cobrancas:-1,newsletter:'3'}).total,0)
})

test('suspender ou reativar com o Asaas fora do ar ou sem chave diz que a situação não mudou', ()=>{
 assert.match(g.falhaAcesso({status:502},false),/^O Asaas não respondeu\. A associada não foi suspensa\./)
 assert.match(g.falhaAcesso({status:503},false),/^O pagamento on-line não está configurado\. A associada não foi suspensa\./)
 assert.equal(g.falhaAcesso({status:502},true,true),'O Asaas não respondeu. A associada continua suspensa, com a cobrança pausada. Tente de novo mais tarde.')
 assert.equal(g.falhaAcesso({status:503},true,false),'O pagamento on-line não está configurado. A associada continua suspensa. Tente de novo mais tarde.')
 assert.equal(g.falhaAcesso({status:422},false),null)
 assert.equal(g.falhaAcesso(null,false),null)
 assert.equal(g.falhaAcesso({status:500},false),'Não foi possível concluir; nada mudou. Tente de novo.')
 assert.equal(g.falhaAcesso({status:500},true,true),'Não foi possível concluir; nada mudou. Tente de novo.')
})

test('corpo do suspender leva a escolha da cobrança; o do reativar, só o motivo', ()=>{
 assert.deepEqual(g.corpoSuspender(false,'Conduta',true),{motivo:'Conduta',pausarCobranca:true})
 assert.deepEqual(g.corpoSuspender(false,'Conduta',undefined),{motivo:'Conduta',pausarCobranca:false})
 assert.deepEqual(g.corpoSuspender(true,'Resolvido',true),{motivo:'Resolvido'})
})

test('suspender e reativar: pendências do Asaas aparecem junto do "feito"', ()=>{
 assert.equal(g.mensagemAcesso('Suspender acesso',[]),'Suspender acesso: feito.')
 assert.equal(g.mensagemAcesso('Suspender acesso',undefined),'Suspender acesso: feito.')
 assert.equal(g.mensagemAcesso('Suspender acesso',['Parcela de março paga no meio da pausa.','Confira no Asaas']),
  'Suspender acesso: feito, mas confira: Parcela de março paga no meio da pausa; Confira no Asaas.')
})
