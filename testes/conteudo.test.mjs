// conteudo.js no navegador (vm): conteúdo da API mal formado não pode travar a home.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

function rodar(resposta,elementos={}){
 const erros=[]
 const ctx={
  document:{currentScript:{src:'http://localhost/conteudo.js'},querySelector:s=>elementos[s]??null,querySelectorAll:()=>[]},
  location:{search:'',origin:'http://localhost'},sessionStorage:{getItem:()=>null},
  fetch:async()=>typeof resposta==='function'?resposta():{ok:true,json:async()=>resposta},
  AbortSignal:{timeout:()=>undefined},URL,Image:class{},console:{error:(...a)=>erros.push(a)}
 }
 ctx.window=ctx;ctx.parent=ctx
 vm.createContext(ctx)
 vm.runInContext(readFileSync(new URL('../conteudo.js',import.meta.url),'utf8')+';this.siteContent=siteContent',ctx)
 return {c:ctx.siteContent,erros}
}

test('lista que não é array volta ao conteúdo original; item que não é objeto sai', async()=>{
 const {c}=rodar({data:{time:{items:{a:1}},faq:{items:[null,7,{question:'P',answer:'R',ref:1}]}}})
 await c.carregar()
 assert.equal(c.items('time'),c.originals.time)
 assert.deepEqual(c.items('faq').map(x=>x.question),['P'])
})

test('carregar() resolve mesmo se as listas da home quebrarem no DOM', async()=>{
 // #sobre existe, mas a galeria não: replaceChildren em null lançaria.
 const {c,erros}=rodar({data:{sobre:{items:[{photo:5}]},eventos:{items:[null]}}},{'#sobre':{}})
 await c.carregar()
 assert.equal(erros.length,1)
})

test('API fora do ar ou resposta sem objeto: fica o original', async()=>{
 for(const resposta of [()=>Promise.reject(new Error('rede')),{data:[]},null]){
  const {c}=rodar(resposta)
  await c.carregar()
  assert.equal(c.items('trajetoria'),c.originals.trajetoria)
 }
})

test('foto que não é texto é ignorada', ()=>{
 const {c}=rodar({})
 const img={tagName:'IMG',dataset:{},getAttribute:()=>null}
 for(const id of [5,null,{},['/assets/x.webp']])assert.doesNotThrow(()=>c.image(img,id))
 assert.equal(img.dataset.asset,undefined)
})
