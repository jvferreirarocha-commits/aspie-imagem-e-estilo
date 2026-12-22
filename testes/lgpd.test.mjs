// Telas da adequação à LGPD (aviso de cookies, aceite de termos, titular sem conta). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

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
