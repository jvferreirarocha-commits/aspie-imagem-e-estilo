(()=>{
const $=s=>document.querySelector(s)
const access=()=>sessionStorage.getItem('aspie-demo')==='board'
if(!access()){location.replace('../login/');return}
document.body.hidden=false
addEventListener('pagehide',()=>document.body.hidden=true)
addEventListener('pageshow',()=>{if(access())document.body.hidden=false;else location.replace('../login/')})
const mobile=matchMedia('(max-width:700px)')
function sidebar(open){
 document.body.classList.toggle('closed',!open)
 $('#sidebar').inert=!open
 $('#menu').setAttribute('aria-expanded',open)
}
sidebar(!mobile.matches)
mobile.onchange=()=>sidebar(!mobile.matches)
$('#menu').onclick=()=>sidebar(document.body.classList.contains('closed'))
$('main').onclick=()=>{if(mobile.matches)sidebar(false)}
$('#home').onclick=()=>{if(mobile.matches)sidebar(false);$('main').scrollTop=0}
function account(open){$('#account').hidden=!open;$('#profile').setAttribute('aria-expanded',open)}
$('#profile').onclick=()=>account($('#account').hidden)
document.addEventListener('click',e=>{if(!e.target.closest('#profile'))account(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){account(false);if(mobile.matches)sidebar(false)}})
$('#exit').onclick=()=>{sessionStorage.removeItem('aspie-demo');location.replace('../login/')}
for(let n=0;n<22;n++){
 const line=document.createElementNS('http://www.w3.org/2000/svg','use')
 line.setAttribute('href','#sweep')
 line.setAttribute('transform','translate('+n*3+' '+(-n*5)+') rotate('+n*.55+' 440 180)')
 $('.wave').append(line)
}
const key='aspie:002:board:1'
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
const state={done:[],reminders:{},drafts:[],...read(key)}
function save(){localStorage.setItem(key,JSON.stringify(state));render()}
function add(parent,tag,value,cls){
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(value!=null)el.textContent=value
 parent.append(el)
 return el
}
function button(parent,text,action,cls='pill'){
 const el=add(parent,'button',text,cls);el.type='button';el.onclick=action;return el
}
const modal=$('dialog'),content=$('#content')
function show(title){
 $('#title').textContent=title;content.replaceChildren()
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;$('#close').focus()
}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){
 const r=modal.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
}}
function row(parent,title,detail,badge,action){
 const line=action?button(parent,'',action,'item click'):add(parent,'div',null,'item')
 if(badge)add(line,'span',badge,'badge')
 const info=add(line,'div');add(info,'b',title);add(info,'small',detail);return line
}
const now=new Date(),fmt=(date,opt)=>new Date(date).toLocaleDateString('pt-BR',opt)
const day=d=>fmt(d,{day:'2-digit',month:'2-digit'})
const clock=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
const shift=n=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+n,15)
const month=fmt(now,{month:'long'})
const cap=s=>s[0].toUpperCase()+s.slice(1)
add($('#date'),'span',cap(fmt(now,{weekday:'long'})))
add($('#date'),'strong',now.getDate(),'number')
add($('#date'),'span',cap(month)+' de '+now.getFullYear())
const names=['Nara Pinto','Bia Lima','Leo Matos','Luiza Reis','Clara Rocha','Rita Dias','Iara Alves','Paula Leal','Dora Martins','Alice Souza','Raquel Castro','Lara Dias','Julia Luz','Maria Porto']
const queues=[
 ['Solicitações para analisar',names.slice(7,13),'Solicitação de associação'],
 ['Documentos corrigidos',names.slice(3,5),'Novo comprovante para revisão'],
 ['Pedido LGPD · prazo '+day(shift(15)),[names[6]],'Solicitação de acesso aos dados pessoais'],
 ['Mensagens sem resposta',names.slice(4,9),'Dúvida sobre aulas e benefícios']
]
const pending=i=>queues[i][1].filter(n=>!state.done.includes(i+n))
function queue(i){
 show(queues[i][0])
 add(content,'small','A conclusão altera somente a fila de demonstração.')
 for(const n of pending(i)){
  const line=row(content,n,queues[i][2])
  button(line,'Concluir',()=>{state.done.push(i+n);save();queue(i)})
 }
 if(!pending(i).length)add(content,'p','Tudo em dia.')
}
function drawQueue(target){
 target.replaceChildren()
 queues.forEach(([label],i)=>{
  const count=pending(i).length
  if(!count)return
  const b=button(target,'',()=>queue(i),'')
  add(b,'b',count);add(b,'span',label)
 })
 if(!target.children.length)add(target,'p','Tudo em dia.')
}
$('#bell').onclick=()=>{show('Pendências do dia');drawQueue(add(content,'div',null,'pending'))}
const statuses=['Em dia','Em carência','Vencido','Suspenso']
const members=Array.from({length:254},(_,i)=>({name:'Associado '+String(i+1).padStart(3,'0'),status:i<212?0:i<221?1:i<252?2:3}))
$('#all').onclick=()=>{
 show('Associados')
 const filter=add(content,'select');filter.setAttribute('aria-label','Situação da associação')
 ;['Todos os associados',...statuses,'Novos no mês'].forEach(v=>add(filter,'option',v))
 const list=add(content,'div')
 filter.onchange=()=>{
  list.replaceChildren()
  const i=filter.selectedIndex
  const group=members.filter((m,k)=>!i||(i===5?k<14:m.status===i-1))
  add(list,'small',group.length+' associados · Demonstração')
  group.forEach(m=>row(list,m.name,statuses[m.status]))
 };filter.onchange()
}
const missing=['comprovante de matrícula','foto','endereço','certificado de formação']
let tab=0
function registrations(){
 $('#tabs').replaceChildren();$('#stalled').replaceChildren()
 ;['Pagou, cadastro incompleto · 4','Aprovado, não pagou · 3'].forEach((v,i)=>{
  button($('#tabs'),v,()=>{tab=i;registrations()},'').setAttribute('aria-pressed',i===tab)
 })
 names.slice(tab?4:0,tab?7:4).forEach((name,i)=>{
  const date=day(shift(-10-i*2))
  const info=tab?'Aprovação em '+date+' · Pagamento pendente':'Pagou em '+date+' · Falta '+missing[i]
  const line=row($('#stalled'),name,info,name.split(' ').map(n=>n[0]).join(''))
  line.firstChild.classList.add('avatar')
  if(state.reminders[name])add(line.children[1],'small','Último lembrete simulado em '+state.reminders[name])
  button(line,'Lembrar',()=>{
   show('Lembrete de cadastro')
   add(content,'p',name+' · '+info)
   add(content,'p','Olá, '+name.split(' ')[0]+'! '+(tab?'Seu cadastro foi aprovado. Para ativar a associação, conclua o pagamento.':'Para concluir seu cadastro na ASPIE, precisamos do seguinte item — '+missing[i]+'.'))
   add(content,'small','Simulação local. Nenhum e-mail será enviado.')
   button(content,'Simular envio',()=>{state.reminders[name]=new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});save();modal.close()},'primary')
  })
 })
}
function schedule(){
 const presence=read('aspie:000:aulas:1')
 const lessons=catalogoAulas.map(c=>({title:c.title,date:new Date(c.start),desc:'Aula · '+clock(c.start)+' · '+(({1:38,2:12,3:7}[c.id]||0)+Number(!!presence[c.id]?.yes))+' presenças',detail:c.name+' · '+c.desc}))
 return [...lessons,{title:'Encontro regional',date:new Date('2026-12-19T15:00:00-03:00'),desc:'Curitiba · 15h',detail:'Encontro presencial de associados · Demonstração'}].filter(c=>c.date>=now).sort((a,b)=>a.date-b.date)
}
function events(target,all=false){
 target.replaceChildren()
 const list=schedule()
 if(!list.length)add(target,'p','Nenhum compromisso agendado.')
 list.slice(0,all?list.length:3).forEach(c=>row(target,c.title,c.desc,day(c.date),()=>{
  show(c.title);add(content,'p',fmt(c.date,{dateStyle:'full'})+' · '+c.desc);add(content,'p',c.detail)
  button(content,'Abrir calendário',calendar)
 }))
}
function calendar(){show('Calendário da diretoria');events(content,true)}
$('#calendar').onclick=calendar
addEventListener('storage',()=>events($('#events')))
const brl=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const bills=Array.from({length:61},(_,i)=>({name:members[i].name,amount:4990,date:i<35?new Date(now.getFullYear(),now.getMonth(),1+i%now.getDate()):shift(i<53?i-34:i-61),status:i<35?'Recebido':i<53?'Em aberto':'Em atraso'}))
function finance(){
 const box=$('#money');box.replaceChildren()
 const sums=['Recebido','Em aberto','Em atraso'].map(s=>brl(bills.filter(x=>x.status===s).reduce((a,b)=>a+b.amount,0)))
 const upcoming=bills.filter(b=>b.date>=now&&b.date<=shift(30)&&b.status==='Em aberto')
 ;[...sums,upcoming.length].forEach((v,i)=>{
  const cell=add(box,'div');add(cell,'div',v,'amount')
  add(cell,'small',['Recebido em '+month,'Em aberto','Em atraso','Vencem em 30 dias'][i])
 })
 button(box,'Ver pagamentos',()=>{
  show('Pagamentos');add(content,'p','Valores simulados · Sem conexão com o Asaas.')
  const filter=add(content,'select');filter.setAttribute('aria-label','Filtrar pagamentos')
  ;['Todos','Recebido','Em aberto','Em atraso','Vencem em 30 dias'].forEach(v=>add(filter,'option',v))
  const list=add(content,'div')
  filter.onchange=()=>{
   list.replaceChildren()
   const group=filter.selectedIndex===4?upcoming:bills.filter(b=>!filter.selectedIndex||b.status===filter.value)
   group.forEach(b=>row(list,b.name,b.status+' · '+day(b.date),brl(b.amount)))
  };filter.onchange()
 })
}
const actions=[
 ['Nova novidade','Título','Texto da novidade'],
 ['Nova aula','Título da aula','Data e hora','datetime-local'],
 ['Novo evento','Nome do evento','Data e hora','datetime-local'],
 ['Nova cobrança','Associado','Valor em reais','number'],
 ['Cadastrar associado','Nome','E-mail','email']
]
function draft(i,old){
 const [title,label,extra,type]=actions[i]
 show(title)
 add(content,'small','Use dados fictícios. O rascunho fica salvo apenas neste navegador.')
 const form=add(content,'form')
 const field=(text,kind,value)=>{
  const input=add(add(form,'label',text),kind?'input':'textarea')
  if(kind)input.type=kind
  if(kind==='number'){input.min='.01';input.step='.01'}
  input.required=true;input.maxLength=kind?100:1200;input.value=value||''
  return input
 }
 const first=field(label,'text',old?.first),second=field(extra,type,old?.second)
 const submit=add(form,'button','Salvar rascunho','primary');submit.type='submit'
 form.onsubmit=e=>{
  e.preventDefault()
  if(!first.value.trim()||!second.value.trim())return
  const record={i,first:first.value.trim(),second:second.value.trim()}
  if(old)Object.assign(old,record);else state.drafts.unshift(record)
  save();drafts()
 }
}
function drafts(){
 show('Meus rascunhos')
 if(!state.drafts.length)add(content,'p','Nenhum rascunho salvo.')
 state.drafts.forEach(d=>row(content,d.first,actions[d.i][0],null,()=>draft(d.i,d)))
}
$('#drafts').onclick=drafts
const permissions={board:[0,1,2,3,4]}
permissions[sessionStorage.getItem('aspie-demo')].forEach(i=>button($('#actions'),actions[i][0],()=>draft(i),''))
function render(){drawQueue($('#queue'));$('#bell').classList.toggle('alert',queues.some((q,i)=>pending(i).length));registrations();events($('#events'));finance()}
render()
})()
