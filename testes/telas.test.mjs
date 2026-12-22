// Scripts das telas rodando como no navegador: scripts clássicos no mesmo escopo global (vm), com DOM mínimo.
// Pega o que o require não pega: const de um script visto por outro, 403 da sessão, token na URL.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const ler=arquivo=>readFileSync(new URL('../'+arquivo,import.meta.url),'utf8')

function armazenamento(inicial={}){
 const m=new Map(Object.entries(inicial))
 const s={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),mapa:m}
 // Object.keys(localStorage) lista as chaves, como no navegador.
 return new Proxy(s,{ownKeys:()=>[...m.keys()],getOwnPropertyDescriptor:(_,k)=>m.has(k)?{enumerable:true,configurable:true,value:m.get(k)}:undefined})
}

function navegador({busca='',area,local={},sessao={},api={},elementos={},conta}={}){
 const idas=[],estados=[]
 const ctx={
  localStorage:armazenamento(local),sessionStorage:armazenamento(sessao),
  location:{pathname:'/pagina/',search:busca,hash:'',replace:u=>idas.push(u),reload:()=>idas.push('reload')},
  history:{replaceState:(_,__,u)=>estados.push(u)},
  document:{
   currentScript:{dataset:{area},src:'http://localhost/sessao.js'},
   querySelector:s=>elementos[s]??null,querySelectorAll:()=>[],
   body:{dataset:{conta}}
  },
  addEventListener(){},alert:m=>idas.push('alert:'+m),confirm:()=>true,
  crypto:{randomUUID:()=>'uuid'},URL,URLSearchParams,JSON,Promise,
  aspieApi:{raiz:new URL('http://localhost/'),get:async()=>({data:{}}),post:async()=>({}),...api}
 }
 ctx.window=ctx
 vm.createContext(ctx)
 return {ctx,idas,estados,rodar:arquivo=>vm.runInContext(ler(arquivo),ctx,{filename:arquivo})}
}
const esperar=()=>new Promise(r=>setTimeout(r,0))
const erro=status=>Object.assign(new Error('Acesso bloqueado. Fale com a diretoria da ASPIE.'),{status})
const ana={id:7,nome:'Ana Lima',email:'ana@exemplo.com',cargo:null,permissoes:{},associada:{numero:42,situacao:'em_dia',emDia:true}}

test('agenda não guarda eventos no navegador: só formata os da API', ()=>{
 const n=navegador({sessao:{'aspie-sessao':JSON.stringify(ana)}})
 n.ctx.document.documentElement={lang:'en'}
 n.rodar('plataforma/agenda.js')
 const e={names:['Encontro','Encuentro','Meeting'],date:'2027-01-20',time:'15:00'}
 n.ctx.e=e
 assert.equal(vm.runInContext('aspieAgenda.title(e)',n.ctx),'Meeting')
 assert.equal(vm.runInContext('aspieAgenda.stamp(e).toISOString()',n.ctx),'2027-01-20T18:00:00.000Z')
 assert.equal(vm.runInContext('typeof aspieAgenda.visible',n.ctx),'undefined')
 assert.equal(n.ctx.localStorage.mapa.size,0)
})

test('conta bloqueada (403) na conferência da sessão: limpa tudo e vai para o login', async()=>{
 const n=navegador({area:'plataforma',sessao:{'aspie-sessao':JSON.stringify(ana)},local:{'aspie-demo-photo':'x','aspie-lang':'en'},api:{get:async()=>{throw erro(403)}}})
 n.rodar('sessao.js')
 await esperar()
 assert.deepEqual(n.idas,['http://localhost/login/?bloqueado=1'])
 assert.equal(n.ctx.sessionStorage.getItem('aspie-sessao'),null)
 assert.equal(n.ctx.localStorage.getItem('aspie-demo-photo'),null)
 assert.equal(n.ctx.localStorage.getItem('aspie-lang'),'en')
})

test('erro do servidor ou limite na conferência da sessão: sem alerta, mantém a sessão', async()=>{
 for(const status of [0,429,500]){
  const n=navegador({area:'plataforma',sessao:{'aspie-sessao':JSON.stringify(ana)},api:{get:async()=>{throw erro(status)}}})
  n.rodar('sessao.js')
  await esperar()
  assert.deepEqual(n.idas,[],String(status))
  assert.ok(n.ctx.sessionStorage.getItem('aspie-sessao'))
 }
})

test('sair com conta bloqueada (403) sai mesmo; outro erro avisa e fica', async()=>{
 const bloq=navegador({sessao:{'aspie-sessao':JSON.stringify(ana)},api:{post:async()=>{throw erro(403)}}})
 bloq.rodar('sessao.js')
 assert.equal(await vm.runInContext('aspieSessao.sair()',bloq.ctx),true)
 assert.deepEqual(bloq.idas,['http://localhost/login/?bloqueado=1'])
 assert.equal(bloq.ctx.sessionStorage.getItem('aspie-sessao'),null)
 const fora=navegador({sessao:{'aspie-sessao':JSON.stringify(ana)},api:{post:async()=>{throw erro(500)}}})
 fora.rodar('sessao.js')
 assert.equal(await vm.runInContext('aspieSessao.sair()',fora.ctx),false)
 assert.match(fora.idas[0],/^alert:/)
 assert.ok(fora.ctx.sessionStorage.getItem('aspie-sessao'))
})

test('dados pessoais do localStorage somem no logout e quando outra pessoa entra', async()=>{
 const local={'aspie-demo-nickname':'{"value":"Aninha"}','aspie-demo-tel':'x','aspie-demo-note-01.12.2026':'nota','aspie:mensagens:1':'[]','aspie:002:members:v1':'{}','aspie-demo-text':'18','aspie-lang':'es'}
 const n=navegador({local})
 n.rodar('sessao.js')
 vm.runInContext('aspieSessao.guardar('+JSON.stringify(ana)+')',n.ctx)
 assert.deepEqual([...n.ctx.localStorage.mapa.keys()].sort(),['aspie-demo-text','aspie-dono','aspie-lang'])
 // Mesma pessoa de novo (ex.: /api/auth/eu atualizou o cache): não apaga o que ela salvou.
 n.ctx.localStorage.setItem('aspie-demo-photo','foto')
 vm.runInContext('aspieSessao.guardar('+JSON.stringify({...ana,nome:'Ana L.'})+')',n.ctx)
 assert.equal(n.ctx.localStorage.getItem('aspie-demo-photo'),'foto')
 await vm.runInContext('aspieSessao.sair()',n.ctx)
 assert.equal(n.ctx.localStorage.getItem('aspie-demo-photo'),null)
 assert.equal(n.ctx.localStorage.getItem('aspie-dono'),null)
 assert.equal(n.ctx.localStorage.getItem('aspie-demo-text'),'18')
})

function formulario(){
 const botao={disabled:false}
 const form={querySelector:s=>s==='.submit'?botao:null,querySelectorAll:()=>[]}
 return {botao,form}
}

test('alterar senha: se a conferência da sessão falha, o botão volta e o erro aparece', async()=>{
 const {botao,form}=formulario()
 const aviso={textContent:'',classList:{toggle(){}}}
 const n=navegador({conta:'trocar',elementos:{'form':form,'#error':aviso},api:{get:async()=>{throw erro(500)}}})
 n.rodar('login/conta.js')
 await esperar()
 assert.equal(botao.disabled,false)
 assert.equal(aviso.textContent,'Acesso bloqueado. Fale com a diretoria da ASPIE.')
})

test('link de nova senha e de convite: tira token e e-mail da barra de endereço', ()=>{
 for(const conta of ['recuperar','convite','definir']){
  const {form}=formulario()
  const el={hidden:false,textContent:'',before(){},querySelector:()=>({before(){}}),classList:{toggle(){}}}
  const n=navegador({conta,busca:'?token=abc&email=ana%40exemplo.com',elementos:{'form':form,'#pedir':form,'#nova':{...form,...el},'#error':el,'h1':el,'.lead':el}})
  n.ctx.location.search='?token=abc&email=ana%40exemplo.com'
  n.rodar('login/conta.js')
  assert.deepEqual(n.estados,['/pagina/'],conta)
 }
})

test('criar senha da associada: envia o token do link para definir-senha e vai para o login', async()=>{
 const {form}=formulario()
 const pedidos=[],aviso={textContent:'',classList:{toggle(){}}}
 const n=navegador({conta:'definir',elementos:{'form':form,'#error':aviso},api:{post:async(url,dados)=>{pedidos.push([url,dados]);return {}}}})
 n.ctx.location.search='?token=abc'
 n.ctx.location.pathname='/login/definir-senha/'
 n.rodar('login/conta.js')
 assert.deepEqual(n.estados,['/login/definir-senha/'])
 form.querySelector=s=>s==='[name=senha]'?{value:'senha1234'}:s==='[name=senhaConfirmacao]'?{value:'senha1234'}:s==='.submit'?{disabled:false}:null
 form.querySelectorAll=s=>s==='input[name]'?[{name:'senha',value:'senha1234'},{name:'senhaConfirmacao',value:'senha1234'}]:[]
 await form.onsubmit({preventDefault(){}})
 assert.equal(JSON.stringify(pedidos),JSON.stringify([['/api/publico/associadas/definir-senha',{token:'abc',senha:'senha1234',senhaConfirmacao:'senha1234'}]]))
 assert.deepEqual(n.idas,['http://localhost/login/?senha=1'])
})
