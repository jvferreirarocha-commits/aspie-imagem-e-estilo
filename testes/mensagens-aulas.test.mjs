import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const script=path=>readFileSync(new URL('../plataforma/'+path+'.js',import.meta.url),'utf8')
const aula={id:4,title:'Cores',duvidasPendentes:1}
const pergunta={id:7,texto:'Quais cores?',associada:{nome:'Ana'},criadaEm:'2026-12-20T14:00:00Z'}
const geral={id:7,topico:'geral',titulo:'Cadastro',associada:{nome:'Bia'},ultimaEm:'2026-12-19T14:00:00Z',ultima:{por:'associada',texto:'Olá'}}
class El{
 children=[];value='';hidden=false;classList={toggle(){},remove(){}}
 setAttribute(k,v){this[k]=v}
 removeAttribute(k){delete this[k]}
 replaceChildren(){this.children=[]}
 append(e){this.children.push(e)}
 click(){this.onclick()}
 focus(){}
 cloneNode(){return new El()}
 querySelector(s){return this[s]??=new El()}
}
async function abrir(aulas='editar',contatos='editar'){
 const root=new El(),post=[],get=[]
 root.querySelector('.imTools div').children=[new El(),new El()]
 const page=new El(),handlers={}
 const ctx={window:{},location:{hash:'#mensagens'},document:{
   createElement:()=>new El(),querySelector:s=>page.querySelector(s),addEventListener(){}},
  setInterval(){},addEventListener(k,fn){handlers[k]=fn},dispatchEvent(){},CustomEvent:class{},
  aspieSessao:{pessoa:()=>({aulas,contatos}),podeVer:(p,m)=>!!p[m],podeEditar:(p,m)=>p[m]==='editar'},
  aspieApi:{async get(url){
   get.push(url)
   const data=url.includes('/duvidas')?[pergunta]:url.includes('/aulas')?[aula]:[geral]
   return {data}
  },async post(url,data){post.push([url,data])}}
 }
 ctx.document.createElement=tag=>tag==='div'&&!root.id?root:new El()
 runInNewContext(script('conteudo-api')+';\n'+script('mensagens'),ctx)
 const chat=ctx.window.aspieChat
 chat.start(()=>{})
 await new Promise(setImmediate)
 return {chat,root,get,post,lista:root.querySelector('.imList')}
}
test('Dúvida e conversa geral com mesmo número ficam separadas e só a pergunta recebe resposta',async()=>{
 const {chat,root,lista,post}=await abrir()
 assert.equal(chat.pending().length,2)
 assert.equal(lista.children[0].children[1].children[1].textContent,'Aula · Cores')
 assert.ok(!root.innerHTML.includes('Dúvidas das aulas'))
 root.querySelector('.imTools div').children[1].click()
 lista.children[0].click()
 const form=root.querySelector('form')
 root.querySelector('textarea').value='Azul'
 await form.onsubmit({preventDefault(){}})
 assert.equal(post.length,1)
 assert.equal(post[0][0],'/api/diretoria/aulas/4/duvidas/7/resposta')
 assert.equal(post[0][1].resposta,'Azul')
 assert.equal(chat.pending().length,1)
 assert.equal(lista.children.length,1)
 assert.equal(form.hidden,true)
 await assert.rejects(chat.send('','','Duplicada'))
})
test('Sem acesso a aulas, o painel consulta apenas mensagens gerais',async()=>{
 const {chat,get}=await abrir(null)
 assert.ok(get.every(x=>x.startsWith('/api/diretoria/mensagens?')))
 assert.equal(chat.pending().length,1)
})
test('Apenas leitura em um dos módulos impede responder à dúvida',async()=>{
 for(const roles of [['ver','editar'],['editar','ver']]){
  const {chat,root,lista,post}=await abrir(...roles)
  lista.children[0].click()
  assert.equal(root.querySelector('form').hidden,true)
  await assert.rejects(chat.send('','','Teste'))
  assert.equal(post.length,0)
 }
})
