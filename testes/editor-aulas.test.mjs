import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {File} from 'node:buffer'

// Exercita os controles do editor sem criar aulas no servidor.
const script=readFileSync(new URL('../diretoria/aulas.js',import.meta.url),'utf8')
class Elemento{
 children=[]
 style={}
 append(el){this.children.push(el)}
 replaceChildren(){this.children=[]}
 querySelector(){return new Elemento()}
 setAttribute(k,v){this[k]=v}
 removeAttribute(){}
 scrollIntoView(){}
 click(){return this.onclick?.()}
}
function add(p,tag,text,cls){
 const el=Object.assign(new Elemento(),{tag,text,cls})
 p.append(el)
 return el
}
async function editor(falha,existing){
 const root=new Elemento(),location={hash:existing?'#aulas/44':'#aulas/nova'},calls=[]
 let aula=existing?{id:44,title:'Aula',name:'Teste',published:true,cat:'Cor',steps:[],alerts:[],publico:'em_dia',modalidades:[],img:'https://example.org/capa',minutes:60}:null
 const api={
  get:async url=>({data:existing&&!url.endsWith('categorias')?[aula]:[]}),
  async delete(url){
   assert.ok(url.endsWith('/44/capa'))
   calls.push('remover')
   return {data:{...aula,img:null}}
  },
  async post(url,item){
   assert.equal(item.publicar,undefined)
   assert.equal(item.publico,'todos')
   assert.ok(!JSON.stringify(item).includes('blob:'))
   calls.push('rascunho')
   aula={...item,id:44}
   return {data:aula}
  },
  async put(url,item){
   assert.ok(url.endsWith('/44'))
   if(existing)assert.equal(item.publico,'em_dia')
   calls.push(item.publicar?'publicar':'salvar')
   return {data:{...aula,published:!!item.publicar}}
  },
  async upload(url,data){
   const tipo=url.split('/').at(-1)
   assert.ok(url.endsWith('/44/'+tipo))
   calls.push(tipo)
   if(falha===tipo){falha=null;throw Error('Sem conexão')}
   if(tipo==='capa'){
    assert.equal(data.get('arquivo').name,'foto.jpg')
    aula={...aula,img:'https://example.org/capa'}
   }else{
    assert.deepEqual(data.getAll('arquivos[]').map(f=>f.name),['slides.pdf','texto.docx'])
    aula={...aula,files:[{name:'slides.pdf'},{name:'texto.docx'}]}
   }
   return {data:aula}
  }
 }
 const handlers={}
 const context={
  location,history:{replaceState(a,b,v){location.hash=v}},aspieApi:api,
  aspieSessao:{pessoa:()=>({id:7}),podeEditar:()=>true,podeVer:()=>true},
  addEventListener(k,fn){handlers[k]=fn},dispatchEvent(){},Event,catalogoAulas:[],document:{},
  clearTimeout,URL,FormData,lessonTime:()=>'',structuredClone
 }
 runInNewContext(script,context)
 context.setupLessons({$:s=>s==='#lessons'?root:new Elemento(),add,
  button(p,t,fn,cls){const e=add(p,'button',t,cls);e.onclick=fn;return e},render(){},t:x=>x})
 await new Promise(setImmediate)
 const all=(p=root)=>[p,...p.children.flatMap(all)]
 const click=t=>all().find(e=>e.text===t).click()
 const choose=(multi,...files)=>{
  const input=all().find(e=>e.type==='file'&&!!e.multiple===multi)
  input.files=files
  input.onchange()
 }
 for(const [key,val] of [['Nome da aula','Aula'],['Palestrante','Teste'],['date','2030-04-15']]){
  let e=all().find(e=>e.placeholder===key||e.type===key||e.text===key)
  if(e.tag==='label')e=e.children[0]
  e.value=val;e.oninput()
 }
 return {all,click,choose,calls,handlers}
}
for(const falha of [null,'capa','materiais'])for(const publicar of [true,false]){
 test('Nova aula com capa e dois materiais · '+(publicar?'publicação':'rascunho')+' · '+(falha?'falha em '+falha:'envio normal'),async()=>{
  const {all,click,choose,calls}=await editor(falha)
  const foto=new File(['abc'],'foto.jpg',{type:'image/jpeg'})
  click('Trocar capa');choose(false,foto)
  click('Sobre a aula')
  assert.ok(all().some(e=>e.src?.startsWith('blob:')))
  assert.ok(all().some(e=>e.text==='＋ Adicionar imagens'))
  click('Cancelar seleção')
  assert.ok(!all().some(e=>e.src?.startsWith('blob:')))
  choose(false,foto)
  click('Materiais')
  choose(true,new File(['a'],'slides.pdf'),new File(['b'],'texto.docx'))
  assert.equal(calls.length,0)
  const save=()=>click(publicar?'Publicar aula':'Salvar rascunho')
  await save()
  if(falha){
   assert.equal(calls.at(-1),falha)
   await save()
  }
  const expected=['rascunho','capa','materiais']
  if(falha)expected.splice(expected.indexOf(falha),0,falha)
  if(publicar||falha)expected.push(publicar?'publicar':'salvar')
  assert.deepEqual(calls,expected)
 })
}
test('Testar uma capa padrão e cancelar preserva a capa enviada e o público original',async()=>{
 const {all,click,calls}=await editor(null,true)
 click('Sobre a aula')
 const escolher=()=>all().find(e=>e.cls==='coverChoice'&&e.children[0].src.endsWith('benefit1.webp')).click()
 escolher()
 click('Cancelar seleção')
 assert.deepEqual(calls,[])
 escolher()
 assert.deepEqual(calls,[])
 await click('Salvar alterações')
 assert.deepEqual(calls,['salvar','remover','publicar'])
})
test('Substituir a imagem de uma aula existente só envia ao salvar',async()=>{
 const {click,choose,calls}=await editor(null,true)
 choose(false,new File(['abc'],'foto.jpg',{type:'image/jpeg'}))
 assert.deepEqual(calls,[])
 await click('Salvar alterações')
 assert.deepEqual(calls,['capa','publicar'])
})
