function setupDirectory({$,t,add,button,show,content,modal,row,read,statuses,render,now,shift,brl}){
 const root=$('#directory'),key='aspie:002:members:v1'
 const title=t('Associados','Members','Miembros'),requestsTitle=t('Solicitações','Applications','Solicitudes')
 const types=['Efetivo','Estudante','Afiliado','Honorário'],plans=['Recorrente','Anual','Sem cobrança']
 const labels=t(['Em análise','Correção pedida','Aguardando pagamento','Recusadas','Aprovadas'],['In review','Changes requested','Awaiting payment','Declined','Approved'],['En revisión','Corrección solicitada','Pago pendiente','Rechazadas','Aprobadas'])
 const skills=['Coloração pessoal','Consultoria de imagem','Visagismo','Estilo pessoal','Moda']
 const cities=['Curitiba/PR','Londrina/PR','Recife/PE','Curitiba/PR','São Paulo/SP','Porto Alegre/RS','Florianópolis/SC','Salvador/BA','Rio de Janeiro/RJ']
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const date=s=>s?s.split('-').reverse().join('/'):'Sem data'
 const stamp=()=>new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
 const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const code=id=>String(id).padStart(6,'0').replace(/^(\d{3})/,'$1 ')
 const initials=n=>n.split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase()
 const sample=['Marina Costa','Ana Souza','Rui Prado','Carla Dias','Teresa Nunes','Júlia Reis']
 const first='Alice André Bárbara Beatriz Camila Caio Clara Daniel Débora Diana Elisa Fábio Gabriela Helena Isabela João Lara Lívia Luana Marcelo Natália Patrícia Rafaela Samuel Sofia Vitória'.split(' ')
 const last='Alves Barros Castro Duarte Ferreira Gomes Leal Martins Oliveira Pereira Ramos Silva'.split(' ')
 const ids=[42,57,18,31,4,63]
 const order=ids.concat(Array.from({length:254},(_,i)=>i+1).filter(i=>!ids.includes(i)))
 function seed(id,i){
  const name=sample[i]||first[i%first.length]+' '+last[Math.floor(i/first.length)]
  const status=[0,0,1,2,0,3][i]??(i<215?0:i<223?1:i<253?2:3)
  const type=[0,1,2,0,3,0][i]??(status===0&&i%19===0?3:i%3)
  const plan=type===3?2:i%2
  return {id,name,status,type,plan,city:cities[i%9],skill:skills[i%5],cpf:String(id===42?0:10000000000+id).padStart(11,'0'),email:id===42?'marina@example.com':'contato'+id+'@example.com',tel:'(41) 90000-'+String(id===42?0:id).padStart(4,'0'),since:i>=6&&i<20?iso(now):'2026-08-20',due:plan===2?'':(['2027-08-20','2027-12-08','2026-12-10','2026-11-01','','2027-09-14'][i]||iso(shift(status?-(i%28+1):i%340+1))),address:{street:'Rua Exemplo',number:String(id===42?123:id),cep:'80000-000'},paid:plan===2?0:plan===1?1:status?3:4,doc:'Aprovado'}
 }
 const db=read(key)
 const members=db.members||order.map(seed)
 const requests=db.requests||['Bruna Maia','Cris Melo','Davi Rocha','Elisa Nobre','Fábio Sá','Lia Santos','Nina Luz','Joana Melo','Clara Rocha','Rita Dias','Iara Alves'].map((name,i)=>({
  name,id:i+1,type:[0,1,2,3,0,1,0,1,0,1,2][i],stage:i<6?0:i<8?1:2,corrected:i===1||i===4,city:cities[i%9],email:norm(name).replace(' ','.')+'@example.com',tel:'(41) 90000-010'+i,cpf:String(20000000000+i),since:iso(shift(-Math.floor((11-i)/2)))
 }))
 const log=db.log||[]
 function record(text,m,reason=''){
  const entry={text,reason,time:stamp()}
  log.unshift(entry)
  aspieAdmin.log('Associados',text.split(' · ')[0],m?.name||'Cadastro da associação')
  if(m)(m.history??=[]).unshift(entry)
 }
 function save(){
  localStorage.setItem(key,JSON.stringify({members,requests,log}))
  localStorage.setItem('aspie-demo-member-type',String(members.find(m=>m.id===42).type))
  render()
 }
 const pending=i=>requests.filter(r=>r.stage===0&&(!i||r.corrected))
 function stats(){
  $('.card .number').textContent=members.filter(m=>!m.status).length
  document.querySelectorAll('.stats b').forEach((b,i)=>b.textContent=members.filter(m=>m.status===i+1).length)
  $('.growth').lastChild.textContent=members.filter(m=>m.since?.slice(0,7)===iso(now).slice(0,7)).length+t(' novos no mês',' new this month',' nuevos este mes')
  $('#peopleSub b').textContent=pending(0).length
 }
 function syncProfile(){
  const m=members.find(x=>x.id===42)
  for(const k of ['nickname','email','tel'])m[k]=read('aspie-demo-'+k).value??m[k]
  const a=read('aspie-demo-address')
  if(a.street)m.address=a
 }
 syncProfile()
 const box=(p,c)=>add(p,'div',null,c)
 const group=(p,c='bar')=>box(p,c)
 const btn=(p,s,f,c='pill')=>button(p,s,f,c)
 const unique=a=>[...new Set(a.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
 function input(p,label,type='text',value='',required=true){
  const wrap=add(p,'label',label),el=add(wrap,type==='textarea'?'textarea':'input')
  if(type!=='textarea')el.type=type
  el.value=value||'';el.required=required;el.maxLength=type==='textarea'?800:120
  if(required&&type==='text')el.pattern='.*\\S.*'
  return el
 }
 function select(p,label,options,value,onchange){
  const el=add(p,'select');el.setAttribute('aria-label',label)
  for(const v of options)add(el,'option',v)
  el.value=value;el.onchange=()=>onchange?.(el.selectedIndex,el.value);return el
 }
 function submit(form,text,fn){
  const error=add(form,'small','','error');error.role='alert'
  add(form,'button',text,'primary').type='submit'
  form.onsubmit=e=>{e.preventDefault();error.textContent=fn()||''}
 }
 function search(p,hint,value,oninput){
  const field=add(p,'input',null,'search');field.type='search';field.placeholder=hint;field.setAttribute('aria-label',hint);field.value=value
  field.oninput=()=>oninput(field.value);return field
 }
 function match(m,q){
  const term=norm(q).replace(/^aspie[ •·-]*/,''),digits=term.replace(/\D/g,'')
  return !term||norm([m.name,m.email,m.nickname].join(' ')).includes(term)||!!(digits&&/^[\d. -]+$/.test(term)&&(m.cpf.includes(digits)||code(m.id).replace(' ','').includes(digits)))
 }
 function tabs(p,items,current,fn){
  const bar=group(p,'tabs')
  items.forEach((v,i)=>btn(bar,v,()=>fn(i)).setAttribute('aria-pressed',i===current))
  return bar
 }
 function heading(kicker,text){
  const head=group(root,'headbar'),left=box(head,'')
  add(left,'div',kicker,'label');add(left,'h2',text,'headline');return group(head)
 }
 function fold(open){$('#peopleFold').setAttribute('aria-expanded',open);$('#peopleSub').hidden=!open}
 $('#peopleLink span').textContent=title;$('#peopleSub span').textContent=requestsTitle
 $('#peopleFold').onclick=()=>fold($('#peopleSub').hidden)
 $('#peopleLink').onclick=()=>fold(true)
 function goto(hash){if(modal.open)modal.close();if(location.hash==='#'+hash)route();else location.hash=hash}
 let filters={},page=0,sort='',dir=1,section=0,selected,stage=0,corrected=false,query=''
 function route(){
  const hash=location.hash.slice(1),isReq=hash==='solicitacoes',isList=hash==='associados'||hash.startsWith('associados/')
  root.hidden=!(isList||isReq);$('#inicio').hidden=!root.hidden||/^aulas(\/|$)/.test(hash)
  for(const [id,on] of [['home',!$('#inicio').hidden],['peopleLink',isList],['peopleSub',isReq]]){
   const a=$('#'+id);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
  }
  if(!root.hidden)fold(true)
  document.title=(isReq?requestsTitle:isList?title:$('h1').textContent)+' | ASPIE'
  $('main').scrollTop=0
  if(matchMedia('(max-width:700px)').matches){document.body.classList.add('closed');$('#sidebar').inert=true;$('#menu').setAttribute('aria-expanded','false')}
  if(modal.open)modal.close()
  root.replaceChildren()
  if(isReq)review()
  if(isList){
   const m=members.find(x=>x.id===Number(hash.split('/')[1]))
   section=0
   if(m)profile(m);else list()
  }
 }
 addEventListener('hashchange',route)
 $('#peopleSub').onclick=()=>{corrected=false;stage=0;query='';selected=null;goto('solicitacoes')}
 function badge(p,label,i){return add(p,'span',label,'flagStatus s'+i)}
 const cols=['Associado','Modalidade','Situação','Cobrança','Vence em','Cidade']
 function list(){
  root.replaceChildren()
  const tools=heading(t('Cadastro da associação','Membership directory','Registro de la asociación'),title)
  btn(tools,t('Importar','Import','Importar'),importCSV)
  btn(tools,t('Exportar','Export','Exportar'),()=>exportCSV(results))
  btn(tools,t('＋ Novo associado','＋ New member','＋ Nuevo miembro'),create,'solid')
  const labels=[t('Todos','All','Todos'),...t(['Em dia','Em carência','Vencidos','Suspensos'],['Current','Grace period','Overdue','Suspended'],['Al día','En período de gracia','Vencidos','Suspendidos'])]
  tabs(root,labels.map((s,i)=>s+' · '+members.filter(m=>!i||m.status===i-1).length),filters.status||0,i=>{filters.status=i;page=0;list()})
  const fields=group(root,'filters')
  search(fields,t('Nome, e-mail, CPF ou número','Name, email, CPF or number','Nombre, correo, CPF o número'),filters.q||'',v=>{filters.q=v;page=0;paint()})
  const specs=[['type','Modalidade',types],['city','Cidade/UF',unique(members.map(x=>x.city))],['skill','Especialidade',unique(members.map(x=>x.skill))],['due','Vencimento',['Em 30 dias','Já venceu','Sem data']],['plan','Cobrança',plans]]
  for(const [k,label,opts] of specs)select(fields,label,[label,...opts],filters[k]||label,(i,v)=>{filters[k]=i?v:'';page=0;paint()})
  btn(fields,t('Limpar','Clear','Limpiar'),()=>{page=0;filters={};sort='';list()},'link')
  const frame=add(root,'section',null,'roster')
  let results=[]
  const values=m=>[m.name,types[m.type],statuses[m.status],plans[m.plan],m.due,m.city]
  function paint(){
   frame.replaceChildren()
   results=members.filter(m=>(!filters.status||m.status===filters.status-1)&&match(m,filters.q||'')&&
   (!filters.type||types[m.type]===filters.type)&&(!filters.city||m.city===filters.city)&&(!filters.skill||m.skill===filters.skill)&&(!filters.plan||plans[m.plan]===filters.plan)&&
   (!filters.due||(filters.due==='Sem data'?!m.due:filters.due==='Já venceu'?m.due&&m.due<iso(now):m.due>=iso(now)&&m.due<=iso(shift(30)))))
   if(sort!=='')results.sort((a,b)=>dir*values(a)[sort].localeCompare(values(b)[sort],'pt-BR'))
   const table=add(box(frame,'gridScroll'),'table'),header=add(add(table,'thead'),'tr'),body=add(table,'tbody')
   const headers=t(cols,['Member','Membership','Status','Billing','Due date','City'],['Miembro','Modalidad','Estado','Cobro','Vencimiento','Ciudad'])
   headers.forEach((c,i)=>{
    const th=add(header,'th')
    th.setAttribute('aria-sort',sort===i?dir===1?'ascending':'descending':'none')
    btn(th,c+(sort===i?dir===1?' ↑':' ↓':''),()=>{dir=sort===i?-dir:1;sort=i;page=0;paint()},'sort')
   })
   const count=results.length,pages=Math.max(1,Math.ceil(count/20));page=Math.min(page,pages-1)
   for(const m of results.slice(page*20,page*20+20)){
    const tr=add(body,'tr')
    const cell=i=>{const td=add(tr,'td');td.dataset.label=headers[i];return td}
    const open=()=>goto('associados/'+m.id)
    const b=btn(cell(0),'',open,'person')
    add(b,'span',initials(m.name),'badge avatar')
    const text=add(b,'span',m.name);add(text,'small','ASPIE · '+code(m.id))
    cell(1).textContent=types[m.type];badge(cell(2),statuses[m.status],m.status)
    const charge=cell(3);charge.textContent=plans[m.plan]
    if(m.plan!==2)add(charge,'small',m.status===3?'Acesso suspenso':m.status===2?'Não renovou':m.status===1?'Parcela em atraso':m.plan===0?m.paid+' de 12 pagas':m.paid?'Paga':'Em aberto')
    cell(4).textContent=date(m.due);cell(5).textContent=m.city
    tr.onclick=e=>{if(!e.target.closest('button'))open()}
   }
   if(!count)add(frame,'p','Nenhum associado encontrado. Ajuste os filtros para continuar.','empty')
   const foot=group(frame,'footbar')
   add(foot,'small',count?(page*20+1)+' – '+Math.min(count,page*20+20)+' de '+count:'0 resultados')
   const controls=group(foot)
   function move(by){page+=by;paint();frame.scrollIntoView({block:'start'})}
   const prev=btn(controls,'‹',()=>move(-1));prev.disabled=!page;prev.ariaLabel='Página anterior'
   add(controls,'span',(page+1)+' / '+pages)
   const next=btn(controls,'›',()=>move(1));next.disabled=page+1===pages;next.ariaLabel='Próxima página'
   tools.children[1].disabled=!count
  }
  paint()
 }
 function mask(m){return '***.***.***-'+m.cpf.slice(-2)}
 function detail(m){
  return [mask(m),m.nickname||'—',m.email,m.tel,[m.address?.street,m.address?.number,m.address?.complement,m.address?.cep,m.city].filter(Boolean).join(', '),m.skill]
 }
 function profile(m){
  root.replaceChildren()
  btn(root,'← '+title,()=>goto('associados'),'link')
  const top=group(root,'memberTop'),info=box(top,'identity')
  add(info,'div','Membro '+types[m.type]+' · Desde '+date(m.since),'label')
  add(info,'h2',m.name,'headline')
  const chips=group(info);badge(chips,statuses[m.status],m.status);badge(chips,plans[m.plan],4)
  if(m.type<2)badge(chips,'Documento · '+m.doc,4)
  const controls=group(info)
  if(m.plan!==2)btn(controls,'Estender vencimento',()=>change(m,'date'))
  btn(controls,'Trocar modalidade',()=>change(m,'type'))
  btn(controls,'Preparar convite',()=>invite(m))
  btn(controls,m.status===3?'Reativar acesso':'Suspender acesso',()=>change(m,'access'),'pill danger')
  const card=box(top,'card mini')
  card.append($('.card .wave').cloneNode(true))
  card.querySelector('path').id='profileSweep'
  card.querySelectorAll('use').forEach(el=>el.setAttribute('href','#profileSweep'))
  const line=group(card,'row'),logo=add(line,'img');logo.src='../assets/aspie.webp';logo.alt='ASPIE'
  badge(line,statuses[m.status],m.status)
  const center=box(card,'');add(center,'div','Membro '+types[m.type],'label');add(center,'h2',m.name)
  add(card,'span','ASPIE  •  '+code(m.id))
  tabs(root,t(['Dados','Documentos','Financeiro','Presenças','Histórico','Observações'],['Details','Documents','Payments','Attendance','History','Notes'],['Datos','Documentos','Pagos','Asistencia','Historial','Notas']),section,i=>{section=i;profile(m)})
  const layout=box(root,section===0?'duo':'')
  const area=add(layout,'section')
  if(section===0){
   const head=group(area,'row');add(head,'h2','Dados');btn(head,'Editar dados',()=>edit(m),'link')
   const data=detail(m)
   ;['CPF · protegido','Apelido na plataforma','E-mail','Telefone','Endereço','Especialidade'].forEach((k,i)=>row(area,k,data[i]))
   finance(add(layout,'section'),m)
  }else if(section===1){
   add(area,'h2','Documentos')
   if(m.type>1)add(area,'p','Esta modalidade não exige anexo.')
   else{
    const doc=row(area,m.type?'Declaração de matrícula':'Certificado de formação',m.doc)
    if(!m.manual)btn(doc,'Visualizar',()=>documentView(m))
    if(!m.manual&&m.doc!=='Em análise')btn(area,'Reenviar para análise',()=>change(m,'doc'))
   }
  }else if(section===2)finance(area,m)
  else if(section===3){
   add(area,'h2','Presenças confirmadas')
   const courses=m.id===42?catalogoAulas.filter(c=>read('aspie:000:aulas:1')[c.id]?.yes):[]
   if(!courses.length)add(area,'p','Nenhuma confirmação registrada.')
   courses.forEach(c=>row(area,c.title,date(c.start.slice(0,10))))
  }else if(section===4){
   add(area,'h2','Histórico')
   for(const h of m.history||[])row(area,h.text,[h.time,h.reason].filter(Boolean).join(' · '))
   row(area,'Cadastro criado',date(m.since))
  }else{
   add(area,'h2','Observações da diretoria')
   const form=add(area,'form'),note=input(form,'Nova observação','textarea')
   submit(form,'Adicionar observação',()=>{
    if(!note.value.trim())return 'Escreva uma observação.'
    ;(m.notes??=[]).unshift({time:stamp(),value:note.value.trim()})
    record('Observação adicionada',m);save();profile(m)
   })
   for(const n of m.notes||[])row(area,n.time,n.value)
  }
 }
 function finance(area,m){
  const head=group(area,'row');add(head,'h2','Financeiro')
  if(section===0)btn(head,'Ver tudo',()=>{section=2;profile(m)},'link')
  if(m.plan===2){add(area,'p','Modalidade sem cobrança.');return}
  if(m.manual){row(area,plans[m.plan],'Vencimento · '+date(m.due));add(area,'p','Sem cobranças vinculadas.');return}
  const n=m.plan===0?12:1,unit=m.plan===0?(m.type?3990:4990):(m.type?39990:49990)
  badge(area,m.status===2?'Renovação pendente':m.status===3?'Acesso suspenso':m.paid===n?'Quitado':(m.status===1?'Em atraso':'Em aberto')+' · '+brl(unit),m.status||+(m.paid<n))
  if(n===12){
   add(area,'p',m.paid+' de 12 parcelas pagas')
   const track=box(area,'track')
   for(let i=0;i<12;i++)add(track,'span','',i<m.paid?'paid':'')
  }
  for(const [label,value] of [['Total do plano',unit*n],['Valor pago',m.paid*unit],['Saldo restante',(n-m.paid)*unit]]){
   const line=group(area,'row item');add(line,'span',label);add(line,'b',brl(value))
  }
  if(section===2) add(area,'small','Valores de exemplo. Nenhum link de pagamento vinculado.')
 }
 function edit(m){
  show('Editar dados')
  const form=add(content,'form')
  add(form,'small',m.name+' · '+mask(m))
  const nickname=input(form,'Apelido','text',m.nickname,false);nickname.maxLength=40
  const email=input(form,'E-mail','email',m.email),tel=input(form,'Telefone','tel',m.tel)
  const address=addressFields(box(form,''));address.load(m.address)
  const city=input(form,'Cidade/UF','text',m.city),skill=input(form,'Especialidade','text',m.skill,false)
  const reason=input(form,'Motivo da alteração')
  submit(form,'Salvar alterações',()=>{
   if(members.some(x=>x!==m&&norm(x.email)===norm(email.value)))return 'E-mail já cadastrado.'
   if(!/^[0-9 ()+-]{10,24}$/.test(tel.value))return 'Confira o telefone.'
   Object.assign(m,{nickname:nickname.value.trim(),email:email.value.trim(),tel:tel.value.trim(),city:city.value.trim(),skill:skill.value.trim(),address:address.value()})
   if(m.id===42)for(const k of ['nickname','email','tel','address'])localStorage.setItem('aspie-demo-'+k,JSON.stringify(k==='address'?m.address:{value:m[k]}))
   record('Dados atualizados',m,reason.value);save();modal.close();profile(m)
  })
 }
 function change(m,op){
  const action={date:'Estender vencimento',type:'Trocar modalidade',access:m.status===3?'Reativar acesso':'Suspender acesso',doc:'Reenviar para análise'}[op]
  show(action);add(content,'p',m.name)
  const form=add(content,'form')
  if(op==='access')add(form,'small','A alteração fica neste painel e não afeta credenciais reais.')
  let due,kind
  if(op==='date'){
   due=input(form,'Novo vencimento','date',m.due)
   add(form,'small','Vencimento atual · '+date(m.due))
  }
  if(op==='type'){
   kind=select(form,'Modalidade',types,types[m.type])
   if(m.type===3)due=input(form,'Vencimento','date',iso(shift(365)))
  }
  const reason=input(form,'Motivo','textarea')
  submit(form,'Confirmar',()=>{
   if(!reason.value.trim())return 'Informe o motivo.'
   if(due&&(due.value<=m.due||due.value<iso(now)))return 'Escolha uma data futura posterior ao vencimento atual.'
   if(kind&&kind.selectedIndex===m.type)return 'Escolha outra modalidade.'
   let text=action
   if(due){m.due=due.value;text+=' · '+date(m.due);if(m.status!==3)m.status=0}
   if(kind){
    m.type=kind.selectedIndex;text+=' · '+types[m.type]
    if(m.type===3){m.due='';m.plan=2;if(m.status!==3)m.status=0}
    else if(m.plan===2)m.plan=1
    m.doc='Pendente';m.manual=true
   }
   if(op==='access'){
    if(m.status===3)m.status=m.previousStatus===1&&m.due<iso(now)?1:m.due&&m.due<iso(now)?2:0
    else{m.previousStatus=m.status;m.status=3}
   }
   if(op==='doc'){
    m.doc='Em análise'
    requests.unshift({...m,id:Math.max(...requests.map(r=>r.id))+1,memberId:m.id,stage:0,corrected:true,since:iso(now),notes:[],history:[]})
   }
   record(text,m,reason.value);save();modal.close();profile(m)
  })
 }
 function invite(m){
  show('Convite de associação')
  const message='Olá, '+m.name+'! Acesse o portal da ASPIE para concluir seu cadastro. '+new URL('../cadastro/',location.href).href
  add(content,'p',message)
  const link=add(content,'a','Abrir no e-mail','primary')
  link.href='mailto:'+encodeURIComponent(m.email)+'?subject=ASPIE&body='+encodeURIComponent(message)
  link.onclick=()=>{record('Convite preparado',m);save()}
 }
 function create(){
  show('Novo associado')
  modal.classList.add('newMember')
  add(content,'small','Use dados fictícios. Os registros ficam apenas neste navegador.')
  const form=add(content,'form'),first=input(form,'Nome'),last=input(form,'Sobrenome')
  const cpf=input(form,'CPF'),tel=input(form,'Telefone','tel'),email=input(form,'E-mail','email')
  const address=addressFields(box(form,'')),city=input(form,'Cidade/UF'),skill=input(form,'Especialidade','text','',false)
  const kind=select(add(form,'label','Modalidade'),'Modalidade',types,types[0])
  const plan=select(add(form,'label','Cobrança'),'Cobrança',plans.slice(0,2),plans[0])
  const due=input(form,'Vencimento','date',iso(shift(365)))
  kind.onchange=()=>{plan.disabled=due.disabled=kind.selectedIndex===3}
  submit(form,'Salvar e preparar convite',()=>{
   const m={name:first.value.trim()+' '+last.value.trim(),cpf:cpf.value.replace(/\D/g,''),email:email.value.trim(),tel:tel.value,city:city.value.trim(),skill:skill.value.trim(),address:address.value(),type:kind.selectedIndex,plan:plan.disabled?2:plan.selectedIndex,due:due.disabled?'':due.value}
   const error=validate(m,members)
   if(error)return error
   insert(m);save();modal.close();location.hash='associados/'+m.id
   window.addEventListener('hashchange',()=>invite(m),{once:true})
  })
 }
 function validate(m,existing){
  if(!m.name.trim()||!m.city||m.type<0||m.plan<0)return 'Confira nome, cidade, modalidade e cobrança.'
  if(!/^\d{11}$/.test(m.cpf)||!/^\S+@[^\s@]+\.\S+$/.test(m.email)||!/^\d{10,13}$/.test(m.tel.replace(/\D/g,'')))return 'Confira CPF, telefone e e-mail.'
  if(existing.some(x=>x.cpf===m.cpf||norm(x.email)===norm(m.email)))return 'CPF ou e-mail já cadastrado.'
  if(m.type!==3&&(!/^\d{4}-\d\d-\d\d$/.test(m.due)||iso(new Date(m.due+'T12:00'))!==m.due||m.plan===2))return 'Vencimento ou cobrança inválidos.'
 }
 function insert(m){
  Object.assign(m,{id:Math.max(...members.map(x=>x.id))+1,manual:true,paid:0,doc:'Pendente',since:iso(now),status:m.due&&m.due<iso(now)?2:0})
  members.unshift(m);record('Cadastro incluído pela diretoria',m)
 }

 const headings=['Nome','E-mail','CPF','Telefone','Modalidade','Cidade/UF','Especialidade','Cobrança','Vencimento']
 function download(rows,name){
  const escape=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
  const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(escape).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})
  const a=document.createElement('a');a.download=name+'.csv';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function exportCSV(results){
  download([[...headings,'Situação','Número'],...results.map(m=>[m.name,m.email,mask(m),m.tel,types[m.type],m.city,m.skill,plans[m.plan],m.due,statuses[m.status],code(m.id)])],'ASPIE-associados')
  record('Exportação de '+results.length+' associados');save()
 }
 function parseCSV(text){
  const sep=text.split(/\r?\n/)[0].includes(';')?';':','
  let quoted=false,field='',line=[],rows=[]
  for(let i=0;i<=text.length;i++){
   const c=text[i]??'\n'
   if(c==='"'){
    if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted
   }else if(!quoted&&(c===sep||c==='\n')){
    line.push(field.trim());field=''
    if(c==='\n'){if(line.some(Boolean))rows.push(line);line=[]}
   }else field+=c
  }
  if(quoted)throw Error('Aspas abertas no arquivo.')
  return rows
 }
 function importCSV(){
  show('Importar associados')
  add(content,'p','Escolha um CSV com até 1.000 registros fictícios. Use o modelo e informe o vencimento no formato DD/MM/AAAA.')
  btn(content,'Baixar modelo CSV',()=>download([headings,['Nome Exemplo','nome@example.com','00000000999','41900000000','Efetivo','Curitiba/PR','Estilo pessoal','Anual','20/08/2027']],'ASPIE-modelo'))
  const file=input(content,'Arquivo CSV','file');file.accept='.csv'
  const preview=box(content,'')
  file.onchange=async()=>{
   preview.replaceChildren()
   const f=file.files[0];if(!f)return
   try{
    if(f.size>2000000)throw Error('O arquivo excede 2 MB.')
    const rows=parseCSV(await f.text())
    const header=rows.shift()?.map(norm)
    if(!header||headings.some(h=>!header.includes(norm(h))))throw Error('Confira os títulos das colunas no modelo.')
    if(!rows.length||rows.length>1000)throw Error('Inclua entre 1 e 1.000 registros.')
    const ready=[]
    rows.forEach((r,i)=>{
     const [name,email,cpf,tel,kind,city,skill,billing,end]=headings.map(h=>r[header.indexOf(norm(h))]||'')
     const type=types.map(norm).indexOf(norm(kind))
     const m={name,email,cpf:cpf.replace(/\D/g,''),tel,type,city,skill,plan:type===3?2:plans.map(norm).indexOf(norm(billing)),due:type===3?'':end.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,'$3-$2-$1')}
     const err=validate(m,members.concat(ready))
     if(!err)ready.push(m)
     row(preview,'Linha '+(i+2)+' · '+name,err||kind+' · '+date(m.due))
    })
    const summary=add(preview,'p',ready.length+' válidos · '+(rows.length-ready.length)+' com erro')
    preview.prepend(summary)
    if(ready.length===rows.length)btn(preview,'Confirmar importação',()=>{
     ready.reverse().forEach(insert);record('Importação de '+ready.length+' associados');save();modal.close();filters={};sort='';page=0;list()
    },'primary')
   }catch(err){add(preview,'p',err.message,'error')}
  }
 }
 function documentView(m){
  show(m.type?'Declaração de matrícula':'Certificado de formação')
  const viewer=box(content,'viewer'),paper=box(viewer,'paper')
  add(paper,'small','DOCUMENTO FICTÍCIO');add(paper,'h2',m.name)
  add(paper,'p',m.type?'Matrícula em Consultoria de Imagem':'Formação em Consultoria de Imagem')
  add(paper,'strong','160 horas')
  let angle=0,zoom=1
  function update(){paper.style.transform='rotate('+angle+'deg) scale('+zoom+')'}
  const controls=group(content)
  btn(controls,'Girar',()=>{angle+=90;update()})
  btn(controls,'Ampliar',()=>{zoom=Math.min(2,zoom+.25);update()})
  btn(controls,'Reduzir',()=>{zoom=Math.max(.75,zoom-.25);update()})
  record('Documento visualizado',m);save()
 }
 function review(){
  root.replaceChildren()
  const tools=heading(t('Entrada de associados','Member onboarding','Ingreso de miembros'),requestsTitle)
  search(tools,'Nome ou CPF',query,v=>{query=v;selected=null;draw()})
  const count=i=>requests.filter(r=>r.stage===i).length
  const tabbar=tabs(root,labels.map((s,i)=>s+' · '+count(i)),stage,i=>{stage=i;selected=null;corrected=false;review()})
  if(corrected)btn(tabbar,'Somente corrigidos ×',()=>{corrected=false;review()},'pill')
  const body=box(root,'review')
  function draw(){
   body.replaceChildren()
   const rows=requests.filter(r=>r.stage===stage&&(!corrected||r.corrected)&&match(r,query)).sort((a,b)=>a.since.localeCompare(b.since))
   if(!rows.length){add(body,'section','Nenhuma solicitação nesta seleção.','empty');return}
   const active=rows.find(x=>x.id===selected)||rows[0];selected=active.id
   const rail=box(body,'rail')
   for(const r of rows){
    const el=btn(rail,'',()=>{selected=r.id;draw()},'request')
    el.setAttribute('aria-pressed',r===active)
    add(el,'span',initials(r.name),'badge avatar')
    const text=box(el,'');add(text,'b',r.name);add(text,'small',types[r.type]+(r.corrected?' · Corrigido':''))
    add(el,'small',date(r.since).slice(0,5))
   }
   const r=active,area=add(body,'section'),head=group(area,'row')
   const left=box(head,'');add(left,'div','Membro '+types[r.type],'label');add(left,'h2',r.name)
   badge(head,labels[r.stage],[1,2,4,3,0][stage])
   const steps=group(area,'steps')
   const progress=[1,1,2,1,3][stage]
   ;['Cadastro enviado',stage===3?'Recusada':stage===1?'Correção':'Análise','Pagamento','Acesso'].forEach((s,i)=>add(steps,'span',s,i<progress?'done':i===progress?(stage===3?'rejected':stage===4?'done':'current'):''))
   const split=box(area,'evidence'),proof=box(split,'proof')
   if(r.type<2&&!r.manual){
    add(proof,'div','ASPIE','wordmark')
    add(proof,'strong',r.type?'Declaração de matrícula':'Certificado de formação')
    add(proof,'small',r.name+' · 160 horas')
    btn(proof,'Ver documento',()=>documentView(r))
   }else add(proof,'p',r.type>1?'Esta modalidade dispensa anexo.':'Nenhum anexo disponível.')
   const right=box(split,'contact')
   for(const v of ['CPF '+mask(r),r.tel,r.email,r.city])add(right,'div',v)
   if(r.reason)add(right,'p',r.reason)
   const checks=[['Formação em Consultoria de Imagem','140 horas ou mais','Nome igual ao cadastro'],['Comprovante de matrícula','Curso de Consultoria de Imagem, Estilo ou Moda','Nome igual ao cadastro'],['Atuação em área correlata','Vínculo com imagem ou estilo'],['60 anos ou mais','15 anos ou mais de atuação','Avaliação da diretoria']][r.type]
   const controls=group(area,'bar decisions')
   const next=()=>{selected=rows[(rows.indexOf(r)+1)%rows.length].id;draw()}
   if(stage===0){
    add(right,'h3','Conferir')
    const boxes=checks.map(label=>{
     const wrap=add(right,'label',null,'check'),el=add(wrap,'input');el.type='checkbox';add(wrap,'span',label);return el
    })
    const msg=input(right,'Motivo da correção ou recusa','textarea','',false)
    const error=add(right,'small','','error');error.role='alert'
    function decide(target){
     if(target!==2&&!msg.value.trim()){error.textContent='Informe o motivo antes de continuar.';msg.focus();return}
     const approval=target===2
     const dest=approval&&(r.memberId||r.type===3)?4:target
     show((approval?'Aprovar':target===1?'Pedir correção':'Recusar')+' · '+r.name)
     add(content,'p',approval?'Próxima etapa · '+labels[dest]:msg.value.trim())
     add(content,'small','A decisão fica neste navegador. Não há envio de e-mail, cobrança ou liberação de acesso real.')
     btn(content,'Confirmar decisão',()=>{
      r.stage=dest;r.reason=approval?'':msg.value.trim();r.corrected=false
      const m=members.find(m=>m.id===r.memberId)
      if(m)m.doc=approval?'Aprovado':labels[dest]
      record('Solicitação · '+labels[dest],m||r,r.reason);save();modal.close();selected=null;review()
     },'primary')
    }
    const approve=btn(controls,r.type===3||r.memberId?'Aprovar':'Aprovar para pagamento',()=>decide(2),'solid')
    const update=()=>approve.disabled=boxes.some(x=>!x.checked)||(r.manual&&r.type<2)
    boxes.forEach(x=>x.onchange=update);update()
    btn(controls,'Pedir correção',()=>decide(1))
    btn(controls,'Recusar',()=>decide(3),'pill danger')
   }
   if(rows.length>1)btn(controls,'Próxima →',next,'link')
  }
  draw()
 }
 route()
 return {members,pending,stats,create,list:()=>{filters={};page=0;sort='';goto('associados')},requests:i=>{stage=0;corrected=!!i;selected=null;query='';goto('solicitacoes')}}
}
