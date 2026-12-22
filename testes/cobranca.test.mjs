// Lógica pura da página pública da cobrança avulsa (cobranca/cobranca.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const c=require('../cobranca/cobranca.js')
const CODIGO='k3j9a8b7c6d5e4f3g2h1i0j9'

test('lê código e token do link e recusa código fora do formato', ()=>{
 assert.deepEqual(c.lerLink('?codigo='+CODIGO+'&token=abc%2B%3D'),{codigo:CODIGO,token:'abc+='})
 assert.deepEqual(c.lerLink('?codigo='+CODIGO),{codigo:CODIGO,token:null})
 assert.equal(c.lerLink('?codigo=../../api').codigo,null)
 assert.equal(c.lerLink('?codigo='+CODIGO.toUpperCase()).codigo,null)
 assert.deepEqual(c.lerLink(''),{codigo:null,token:null})
 assert.equal(c.lerLink('?codigo='+CODIGO+'&token=%20').token,null)
})

test('endereço sem o token mantém o código e o hash', ()=>{
 assert.equal(c.enderecoSemToken('/cobranca/',CODIGO,'#x'),'/cobranca/?codigo='+CODIGO+'#x')
 assert.equal(c.enderecoSemToken('/cobranca/',null),'/cobranca/')
})

test('dinheiro e data', ()=>{
 assert.equal(c.dinheiro(12000).replace(/\s/g,' '),'R$ 120,00')
 assert.equal(c.dinheiro(null),'')
 assert.equal(c.data('2027-03-30'),'30/03/2027')
 assert.equal(c.data(null),'')
})

test('máscara de CPF e CNPJ e tamanho do documento', ()=>{
 assert.equal(c.formatarDocumento('52998224725'),'529.982.247-25')
 assert.equal(c.formatarDocumento('5299'),'529.9')
 assert.equal(c.formatarDocumento('11222333000181'),'11.222.333/0001-81')
 assert.equal(c.formatarDocumento('11.222.333/0001-81999'),'11.222.333/0001-81')
 assert.equal(c.documentoCompleto('529.982.247-25'),true)
 assert.equal(c.documentoCompleto('11.222.333/0001-81'),true)
 assert.equal(c.documentoCompleto('5299822472'),false)
 assert.equal(c.documentoCompleto(''),false)
})

test('problema do formulário aponta o primeiro campo', ()=>{
 const ok={name:'Ana Lima',email:'ana@x.com.br',document:'529.982.247-25'}
 assert.equal(c.problema(ok),null)
 assert.equal(c.problema({...ok,name:'  '})[0],'name')
 assert.equal(c.problema({...ok,email:'ana@x'})[0],'email')
 assert.equal(c.problema({...ok,document:'123'})[0],'document')
})

test('link de pagamento só https e sem usuário', ()=>{
 assert.equal(c.linkPagamento('https://www.asaas.com/i/123'),'https://www.asaas.com/i/123')
 for(const ruim of ['http://asaas.com/i/1','javascript:alert(1)','https://a:b@asaas.com/','',null])assert.equal(c.linkPagamento(ruim),null,String(ruim))
})

test('tela conforme a cobrança', ()=>{
 assert.equal(c.tela({status:'inscricoes',open:true}),'inscricao')
 assert.equal(c.tela({status:'inscricoes',open:false}),'encerrada')
 assert.equal(c.tela({status:'em_aberto',url:'https://www.asaas.com/i/1',pix:null}),'pagar')
 assert.equal(c.tela({status:'em_aberto',url:null,pix:{payload:'000201'}}),'pagar')
 assert.equal(c.tela({status:'em_aberto',url:'javascript:x',pix:null}),'indisponivel')
 assert.equal(c.tela({status:'pago',url:null,pix:null}),'paga')
 assert.equal(c.tela({status:'cancelado'}),'indisponivel')
 assert.equal(c.tela(null),'indisponivel')
})

test('resumo pula campos vazios', ()=>{
 const linhas=c.resumo({event:null,description:'Inscrição',amount:12000,due:'2027-03-30',method:'qualquer'})
 assert.deepEqual(linhas.map(([k])=>k),['Descrição','Valor','Vencimento','Forma de pagamento'])
 assert.equal(linhas[3][1],'Pix, cartão ou boleto')
})

test('sem chave do Asaas (503) mostra a mensagem clara, e só falha temporária repete', ()=>{
 assert.equal(c.mensagem({status:503,message:'Service Unavailable'}),c.INDISPONIVEL)
 assert.match(c.INDISPONIVEL,/fale com a ASPIE/)
 assert.match(c.mensagem({status:502}),/não respondeu/)
 assert.equal(c.mensagem({status:422,message:'Link inválido ou expirado. Faça a inscrição de novo.'}),'Link inválido ou expirado. Faça a inscrição de novo.')
 assert.equal(c.repetivel({status:503}),true)
 assert.equal(c.repetivel({status:0}),true)
 assert.equal(c.repetivel({status:429}),true)
 assert.equal(c.repetivel({status:422}),false)
 assert.equal(c.repetivel({status:404}),false)
})
