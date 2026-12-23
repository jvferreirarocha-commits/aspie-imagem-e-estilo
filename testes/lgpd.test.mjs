// Telas da adequação à LGPD (aviso de cookies, aceite de termos, titular sem conta). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const aceites=require('../aceites.js')

const ler=arquivo=>readFileSync(new URL('../'+arquivo,import.meta.url),'utf8')

// DOM mínimo: elementos com filhos, id, atributos e textContent; o bastante para os scripts sem framework.
function elemento(tag){
 const el={tagName:tag.toUpperCase(),children:[],attrs:{},style:{},
  append(...n){for(const x of n)this.children.push(typeof x==='string'?{texto:x}:x)},
  setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]??null},
  remove(){this.removido=true},
  get texto(){return (this.textContent||'')+this.children.map(c=>c.texto??'').join('')}}
 return el
}
function pagina(src){
 const body=elemento('body'),head=elemento('head')
 const todos=()=>[...body.children,...head.children]
 const document={body,head,currentScript:{src},
  createElement:elemento,
  getElementById:id=>todos().find(e=>e.id===id&&!e.removido)||null}
 const ctx={document,localStorage:{getItem:()=>null,setItem(){}},location:{href:'http://localhost/diretoria/'},URL}
 vm.createContext(ctx)
 return {ctx,body,rodar:()=>vm.runInContext(ler('cookies.js'),ctx)}
}

test('aviso de cookies: link "Saiba mais" para a política e sem duplicar', ()=>{
 const p=pagina('http://localhost/cookies.js?v=2')
 p.rodar()
 p.rodar()
 const avisos=p.body.children.filter(e=>e.id==='aspie-cookies')
 assert.equal(avisos.length,1)
 const link=avisos[0].children[0].children.find(c=>c.tagName==='A')
 assert.equal(link.href,'http://localhost/privacidade/#cookies')
 assert.equal(link.textContent,'Saiba mais')
})

test('aviso de cookies: reserva espaço no fim da página enquanto existe; no "Entendi", libera e foca o main', ()=>{
 const p=pagina('http://localhost/cookies.js?v=3')
 const html=elemento('html'),main=elemento('main')
 main.hasAttribute=k=>k in main.attrs
 main.focus=op=>{main.focado=op}
 Object.assign(p.ctx.document,{documentElement:html,querySelector:s=>s==='main'?main:null})
 p.ctx.ResizeObserver=class{constructor(f){this.f=f}observe(el){el.offsetHeight=80;this.f()}disconnect(){this.desligado=true}}
 p.rodar()
 assert.equal(p.body.style.paddingBottom,'112px')
 assert.equal(html.style.scrollPaddingBottom,'112px')
 const aviso=p.body.children.find(e=>e.id==='aspie-cookies')
 assert.equal(aviso.lang,'pt-BR')
 aviso.children.find(c=>c.tagName==='BUTTON').onclick()
 assert.equal(p.body.style.paddingBottom,'')
 assert.equal(html.style.scrollPaddingBottom,'')
 assert.equal(main.tabIndex,-1)
 assert.equal(main.focado?.preventScroll,true)
})

test('aceite: só tipos conhecidos, um por tipo, e o corpo do POST só com tipo e versão', ()=>{
 const pendentes=[{tipo:'termos',versao:'2.0',publicadoEm:'2027-01-05T10:00:00-03:00'},{tipo:'privacidade',versao:'3'},{tipo:'termos',versao:'1.0'},{tipo:'outro',versao:'1'},{tipo:'privacidade',versao:''},null]
 assert.deepEqual(aceites.corpo(pendentes),{versoes:[{tipo:'termos',versao:'2.0'},{tipo:'privacidade',versao:'3'}]})
 assert.deepEqual(aceites.corpo(undefined),{versoes:[]})
 assert.deepEqual(aceites.validos([{tipo:'termos',versao:2}]),[])
})

test('aceite: termos pedem "Li e aceito"; só a política pede "Li a nova política"', ()=>{
 const t=aceites.textos([{tipo:'termos',versao:'2.0',publicadoEm:'2027-01-05T10:00:00-03:00'},{tipo:'privacidade',versao:'3'}])
 assert.equal(t.titulo,'Atualizamos os termos e a política')
 assert.equal(t.botao,'Li e aceito')
 assert.equal(t.nota,'Ao continuar, você aceita os termos de uso e confirma que leu a nova política de privacidade.')
 assert.deepEqual(t.itens.map(i=>[i.nome,i.caminho,i.detalhe]),[['Termos de uso','termos/','versão 2.0, publicada em 05/01/2027'],['Política de privacidade','privacidade/','versão 3']])
 const p=aceites.textos([{tipo:'privacidade',versao:'3'}])
 assert.equal(p.titulo,'Atualizamos a política de privacidade')
 assert.equal(p.botao,'Li a nova política')
 assert.equal(p.nota,'Confirma que leu a nova política de privacidade.')
 assert.equal(aceites.textos([{tipo:'termos',versao:'2'}],'en').botao,'I have read and accept')
 assert.equal(aceites.textos([{tipo:'termos',versao:'2'}],'xx').botao,'Li e aceito')
 // Quem não concorda tem saída: o botão de sair existe em todos os idiomas.
 assert.deepEqual(['pt-BR','en','es'].map(l=>aceites.textos([{tipo:'termos',versao:'2'}],l).sair),['Sair da conta','Sign out','Cerrar sesión'])
})

test('aceite: o foco dá a volta dentro do modal', ()=>{
 assert.equal(aceites.proximoFoco(3,0,false),1)
 assert.equal(aceites.proximoFoco(3,2,false),0)
 assert.equal(aceites.proximoFoco(3,0,true),2)
 assert.equal(aceites.proximoFoco(3,-1,false),0)
 assert.equal(aceites.proximoFoco(3,-1,true),2)
 assert.equal(aceites.proximoFoco(0,-1,false),-1)
})

test('sessão: com aceitesPendentes abre o modal e, depois do aceite, guarda a sessão sem pendências', async()=>{
 const pendentes=[{tipo:'termos',versao:'2.0',publicadoEm:'2027-01-05T10:00:00-03:00'}]
 const pessoa={id:7,nome:'Ana',cargo:null,associada:{emDia:true},aceitesPendentes:pendentes}
 const m=new Map([['aspie-sessao',JSON.stringify(pessoa)]]),abertos=[]
 const store={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}
 const ctx={localStorage:{getItem:()=>null,setItem(){},removeItem(){}},sessionStorage:store,
  location:{pathname:'/plataforma/',search:'',hash:'',replace(){},reload:()=>abertos.push('reload')},
  document:{currentScript:{dataset:{area:'plataforma'}}},addEventListener(){},JSON,Promise,URL,
  aspieApi:{raiz:new URL('http://localhost/'),caminhoSeguro:x=>x,get:async()=>({data:pessoa})},
  aspieAceites:{abrir:async p=>{abertos.push(p)}}}
 ctx.window=ctx
 vm.createContext(ctx)
 vm.runInContext(ler('sessao.js'),ctx)
 await new Promise(r=>setTimeout(r,0))
 assert.deepEqual(abertos,[pendentes])
 assert.deepEqual(JSON.parse(m.get('aspie-sessao')).aceitesPendentes,[])
})
