function setupAdmin({$,render,show,modal,content,brl}){
 const A=aspieAdmin,root=$('#admin'),sub=$('#adminSub')
 const pages={administracao:'Configurações',cargos:'Cargos e permissões',registro:'Registro de ações',lgpd:'Pedidos LGPD'}
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const fmt=n=>new Date(n).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
 const button=(title,cls='',type='button')=>`<button type="${type}" class="adbtn ${cls}">${title}</button>`
 const hint=text=>'<p class="adhint">'+text+'</p>'
 const input=(label,id,v='',attrs='')=>`<label>${label}<input name="${id}" value="${esc(v)}" ${attrs}></label>`
 const toggle=(text,id,v)=>`<label class="adrow">${text}<input type="checkbox" name="${id}" role="switch" ${v?'checked':''}></label>`
 const footer=()=>'<div class="adfoot">'+button('Descartar','reset')+button('Salvar alterações','dark','submit')+'</div>'
 const notice=msg=>{$('#adnotice').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('#adnotice').textContent='',3500)}
 let timer
 function expand(v){sub.hidden=!v;$('#adminFold').setAttribute('aria-expanded',v)}
 $('#adminFold').onclick=()=>expand(sub.hidden)
 $('#adminNav a').onclick=()=>expand(true)
 function count(){const n=A.open().length;$('#adminSub b').textContent=n||'';$('#adminSub b').hidden=!n}
 function route(){
  const key=location.hash.slice(1)
  root.hidden=!Object.hasOwn(pages,key)
  count()
  for(const a of sub.children)a.hash===location.hash?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')
  $('#adminNav').classList.toggle('here',!root.hidden)
  if(root.hidden){root.replaceChildren();return}
  expand(true);$('#inicio').hidden=true;$('#home').removeAttribute('aria-current')
  document.title=pages[key]+' | ASPIE'
  root.innerHTML=`<div class="adtop"><div><div class="label">Administração</div><h2>${pages[key]}</h2></div><div id="adextra"></div></div><div id="adnotice" role="status"></div><div id="adbody"></div>`
  ;({administracao:settings,cargos:roles,registro:historyView,lgpd:privacy})[key]()
 }
 function split(titles,index,select,icons=[]){
  $('#adbody').innerHTML='<div class="adsplit"><div class="admenu">'+titles.map((s,i)=>`<button aria-pressed="${index===i}">${icons[i]?'<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>':''}${esc(s)}</button>`).join('')+'</div><div id="adpanel"></div></div>'
  root.querySelectorAll('.admenu button').forEach((b,i)=>b.onclick=()=>select(i))
  return $('#adpanel')
 }
 function invalid(el,msg){el.setCustomValidity(msg);el.reportValidity()}
 function formEvents(form,handler){
  form.oninput=e=>e.target.setCustomValidity('')
  form.onsubmit=e=>{e.preventDefault();handler(form.elements)}
 }
 function promptForm(title,fields,submit,handler){
  show(title)
  content.innerHTML='<form class="adform">'+fields+button(submit,'dark','submit')+'</form>'
  const form=content.querySelector('form')
  formEvents(form,f=>{if(handler(f))modal.close()})
  form.querySelector('input,textarea')?.focus()
 }
 const tabs=['Modalidades e valores','Carência e suspensão','E-mails automáticos','Listas e categorias','Dados da associação']
 const icons=['M3 5h18v14H3zM3 10h18M7 15h4','M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2','M3 5h18v14H3zM3 6l9 7 9-7','M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11','M3 20h18M5 20V9h14v11M3 9l9-6 9 6M9 13v4m6-4v4']
 const mails=['Recebimento do cadastro','Aprovação da associação','Lembrete de vencimento','Confirmação de pagamento']
 function settings(i=0){
  const panel=split(tabs,i,settings,icons),c=A.config()
  const plans=['Efetivo','Estudante','Afiliado','Honorário'],docs=['Certificado de 140 h','Comprovante de matrícula','Sem anexo','Avaliação da diretoria']
  const prices='<div class="adprices"><div class="adprice adhead"><span>Modalidade</span><span>Anual</span><span>Recorrente</span><span>Documento</span><span></span></div>'+plans.map((name,j)=>{
   const p=c.prices[j===0?1:0]
   return `<div class="adprice"><b>${name}</b><span>${j===3?'Sem cobrança':brl(p.annual)}</span><span>${j===3?'—':'12 × '+brl(p.monthly)}</span><span>${docs[j]}</span>${j===3?'':button('Editar','edit')}</div>`
  }).join('')+'</div>'+hint('Estudante e Afiliado compartilham os mesmos valores em Planos. Alterações preservam as cobranças já cadastradas.')
  const forms=[prices,
   '<div class="adpair">'+input('Carência após vencer (dias)','days',c.days,'type="number" required min="0" max="365"')+input('Avisos antes de vencer (dias)','reminders',c.reminders,'required')+'</div>'+toggle('Suspender ao fim da carência','suspend',c.suspend)+toggle('Suspender em caso de contestação','dispute',c.dispute)+hint('As regras ficam salvas para a integração financeira. Nenhum acesso será suspenso automaticamente nesta versão.'),
   mails.map((m,k)=>toggle(m,'mail'+k,c.mail[k])).join('')+hint('Preferências de envio. O disparo depende da conexão com o serviço de e-mail.'),
   `<div class="topicEditor">
    <div class="adrow"><strong>Categorias das aulas</strong><small id="topicCount"></small></div>
    <div class="topicEntry"><input name="newTopic" maxlength="50" aria-label="Nova categoria" placeholder="Digite uma categoria">${button('＋ Adicionar','addTopic')}</div>
    <div id="topicList"></div>
    <small>As categorias inativas ficam fora das novas aulas. As aulas já cadastradas mantêm sua categoria.</small>
   </div>`,
   '<div class="adpair">'+input('WhatsApp de suporte com DDD','phone',c.phone,'required maxlength="18"')+input('Instagram','instagram','@'+c.instagram,'required maxlength="31"')+'</div>'+input('Meta interna para pedidos LGPD (dias)','target',c.target,'required type="number" min="1" max="365"')+hint('O contato aparece no site e na área do associado. A meta é usada para organizar a fila de pedidos.')]
  panel.innerHTML='<section><h2>'+tabs[i]+'</h2><form class="adform">'+forms[i]+(i?footer():'')+'</form></section>'
  function commit(next,detail,before='',after=''){
   if(!A.write('config',{...A.config(),...next}))return false
   A.log('Configurações','Alterou configurações',detail,before,after);settings(i);render();notice('Alterações salvas neste navegador.');return true
  }
  panel.querySelectorAll('.edit').forEach((b,j)=>b.onclick=()=>{
   const k=j===0?1:0,p=c.prices[k],name=k?'Efetivo':'Estudante e Afiliado'
   const amount=(v)=> (v/100).toFixed(2).replace('.',',')
   const money=v=>brl(v.annual)+' · 12 × '+brl(v.monthly)
   promptForm(name,input('Anuidade (R$)','annual',amount(p.annual),'required inputmode="decimal"')+input('Parcela mensal (R$)','monthly',amount(p.monthly),'required inputmode="decimal"'),'Salvar valores',f=>{
    const prices=structuredClone(c.prices)
    for(const key of ['annual','monthly']){
     const v=f[key].value.trim()
     if(!/^\d{1,7}([.,]\d{1,2})?$/.test(v)||!Number(v.replace(',','.')))return invalid(f[key],'Informe um valor positivo, como 49,90.')
     prices[k][key]=Math.round(Number(v.replace(',','.'))*100)
    }
    return commit({prices},name,money(p),money(prices[k]))
   })
  })
  if(!i)return
  panel.querySelector('.reset').onclick=()=>settings(i)
  const topics=[...c.topics,...(c.inactiveTopics||[])].map(name=>({name,active:c.topics.includes(name)}))
  let addTopic
  if(i===3){
   const field=panel.querySelector('[name=newTopic]'),list=$('#topicList')
   const key=s=>s.trim().replace(/\s+/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
   function update(){
    const total=topics.filter(t=>t.active).length
    $('#topicCount').textContent=total+(total===1?' ativa':' ativas')+' de '+topics.length
    list.querySelectorAll('input').forEach((el,index)=>{
     el.checked=topics[index].active
     el.parentElement.querySelector('small').textContent=el.checked?'Ativa':'Inativa'
    })
   }
   function draw(){
    list.innerHTML=topics.map((t,index)=>toggle('<span>'+esc(t.name)+'</span><small aria-hidden="true"></small>','topic'+index,t.active)).join('')
    list.querySelectorAll('input').forEach((el,index)=>el.onchange=()=>{
     if(!el.checked&&topics.filter(t=>t.active).length===1){
      el.checked=true;notice('Mantenha pelo menos uma categoria ativa para novas aulas.');return
     }
     topics[index].active=el.checked;field.setCustomValidity('');update()
    })
    update()
   }
   addTopic=()=>{
    const name=field.value.trim().replace(/\s+/g,' ')
    if(!name)return invalid(field,'Digite o nome da categoria.')
    const existing=topics.find(t=>key(t.name)===key(name))
    if(existing)return invalid(field,existing.active?'Esta categoria já existe.':'Esta categoria está inativa. Reative-a na lista.')
    topics.unshift({name,active:true});field.value='';field.setCustomValidity('');draw();field.focus()
    return true
   }
   panel.querySelector('.addTopic').onclick=addTopic
   field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();addTopic()}}
   draw()
  }
  formEvents(panel.querySelector('form'),f=>{
   let next
   if(i===1){
    const days=f.reminders.value.split(',').map(x=>x.trim())
    if(days.some(d=>!/^\d{1,3}$/.test(d)||+d<1||+d>365))return invalid(f.reminders,'Separe os dias de 1 a 365 por vírgula.')
    next={days:+f.days.value,reminders:[...new Set(days.map(Number))].sort((a,b)=>b-a).join(', '),suspend:f.suspend.checked,dispute:f.dispute.checked}
   }
   if(i===2)next={mail:mails.map((_,j)=>f['mail'+j].checked)}
   if(i===3){
    if(f.newTopic.value.trim()&&!addTopic())return
    next={topics:topics.filter(t=>t.active).map(t=>t.name),inactiveTopics:topics.filter(t=>!t.active).map(t=>t.name)}
   }
   if(i===4){
    const phone=f.phone.value.replace(/\D/g,''),instagram=f.instagram.value.trim().replace(/^@/,'')
    if(!/^\d{10,11}$/.test(phone))return invalid(f.phone,'Informe o DDD e o telefone.')
    if(!/^[\w.]{1,30}$/.test(instagram)||instagram.includes('..')||instagram.endsWith('.'))return invalid(f.instagram,'Confira o usuário do Instagram.')
    next={phone,instagram,target:+f.target.value}
   }
   const describe=v=>[
    '',
    'Carência de '+v.days+' dias · Avisos em '+v.reminders+' dias · Suspensão por atraso '+(v.suspend?'ativa':'inativa')+' · Por contestação '+(v.dispute?'ativa':'inativa'),
    mails.filter((_,j)=>v.mail[j]).join(', ')||'Todos desativados',
    v.topics.join(', ')+(v.inactiveTopics?.length?' · Inativas — '+v.inactiveTopics.join(', '):''),
    'WhatsApp •••• '+v.phone.slice(-4)+' · @'+v.instagram+' · Meta de '+v.target+' dias'
   ][i]
   commit(next,tabs[i],describe(c),describe({...c,...next}))
  })
 }
 const modules=['Associados','Solicitações','Dados sensíveis','Novidades','Calendário','Aulas','Benefícios','Galeria','Revista','Páginas','Financeiro','Contatos','Administração']
 const levels=['Sem acesso','Ver','Editar']
 const preset=['Presidente','Vice-Presidente','Diretora de Eventos','Diretora de Marketing e RP','Diretora de Educação','Diretora de Unidades','Diretora de Associados','Secretária','Diretora de Benefícios e RP'].map((name,i)=>{
  const edits=[[],[],[4,7],[3,8,9],[5],[0],[0,1],[1,11],[6]][i]
  return {name,permissions:modules.map((_,j)=>!i||edits.includes(j)?2:i===1&&![2,12].includes(j)||[0,4,5].includes(j)?1:0),invites:[]}
 })
 function roles(i=0){
  const list=A.read('roles',preset),role=list[i],panel=split(list.map(x=>x.name),i,roles)
  const save=(next,index,action,detail,before='',after='')=>{
   if(!A.write('roles',next))return false
   A.log('Cargos',action,detail,before,after);roles(index);notice('Cargo atualizado.');return true
  }
  function rename(create){
   promptForm(create?'Novo cargo':'Renomear cargo',input('Nome do cargo','job',create?'':role.name,'required maxlength="54"'),create?'Criar cargo':'Salvar',f=>{
    const name=f.job.value.trim()
    if(!name||list.some((x,j)=>(create||i!==j)&&x.name.toLowerCase()===name.toLowerCase()))return invalid(f.job,'Informe um nome único.')
    const next=structuredClone(list)
    if(create)next.push({name,permissions:modules.map(()=>0),invites:[]});else next[i].name=name
    return save(next,create?next.length-1:i,create?'Criou cargo':'Renomeou cargo',name,create?'':role.name,name)
   })
  }
  $('#adextra').innerHTML=button('＋ Novo cargo','dark')
  $('#adextra button').onclick=()=>rename(true)
  panel.innerHTML=`<section><div class="adtop"><h2>${esc(role.name)}</h2>${i?button('Renomear','edit'):'<span class="adtag">Acesso integral</span>'}</div>
  <form class="adform"><div class="admatrix"><div class="adperm adhead"><span>Módulo</span>${levels.map(s=>'<span>'+s+'</span>').join('')}</div>
  ${modules.map((m,j)=>'<div class="adperm"><span>'+m+'</span>'+levels.map((s,k)=>`<label><input type="radio" name="m${j}" value="${k}" aria-label="${m} · ${s}" ${role.permissions[j]===k?'checked':''} ${i?'':'disabled'}></label>`).join('')+'</div>').join('')}</div>
  ${hint(i?'O perfil fica salvo para a futura integração com as contas da diretoria.':'O acesso da Presidência é protegido para evitar bloqueios do painel.')}${i?footer():''}</form></section>
  <section><div class="adtop"><h2>Quem tem este cargo</h2>${button('＋ Preparar convite','invite')}</div>
  ${i?'':'<div class="adrow">'+esc(aspieSessao.pessoa()?.nome)+' <span class="adtag">Conta atual</span></div>'}
  ${role.invites.map(email=>'<div class="adrow"><span>'+esc(email)+' · Pendente</span>'+button('Remover','remove')+'</div>').join('')}
  ${i&&!role.invites.length?'<p>Nenhuma pessoa vinculada.</p>':''}</section>`
  if(i){
   panel.querySelector('.edit').onclick=()=>rename(false)
   panel.querySelector('.reset').onclick=()=>roles(i)
   formEvents(panel.querySelector('form'),f=>{
    const permissions=modules.map((_,j)=>+f['m'+j].value)
    const changed=modules.map((_,j)=>j).filter(j=>permissions[j]!==role.permissions[j])
    if(!changed.length)return notice('Nenhuma alteração para salvar.')
    const next=structuredClone(list);next[i].permissions=permissions
    const describe=p=>changed.map(j=>modules[j]+': '+levels[p[j]]).join(' · ')
    save(next,i,'Alterou permissões',role.name,describe(role.permissions),describe(permissions))
   })
  }
  panel.querySelector('.invite').onclick=()=>promptForm('Preparar convite',input('E-mail','address','','required type="email" maxlength="120"')+hint('O convite ficará pendente neste navegador. Nenhum e-mail será enviado ou acesso concedido.'),'Salvar convite',f=>{
   const address=f.address.value.trim().toLowerCase()
   if(list.some(x=>x.invites.includes(address)))return invalid(f.address,'Já existe um convite pendente.')
   const next=structuredClone(list);next[i].invites.push(address)
   return save(next,i,'Preparou convite',role.name)
  })
  panel.querySelectorAll('.remove').forEach((b,j)=>b.onclick=()=>{
   if(!confirm('Remover este convite pendente?'))return
   const next=structuredClone(list);next[i].invites.splice(j,1);save(next,i,'Removeu convite',role.name)
  })
 }
 function historyView(){
  const events=A.read('events',[])
  const select=(label,values)=>'<select aria-label="'+label+'"><option value="">'+label+'</option>'+[...new Set(values)].map(x=>'<option>'+esc(x)+'</option>').join('')+'</select>'
  $('#adextra').innerHTML=button('↓ Exportar CSV')
  $('#adbody').innerHTML=`<div class="adfilters"><input type="search" placeholder="Buscar pessoa ou detalhe" aria-label="Buscar pessoa ou detalhe">
   ${select('Módulo',events.map(x=>x.module))}${select('Ação',events.map(x=>x.action))}${select('Origem',['Diretoria','Associados','Sistema'])}${select('Todo o período',['Últimos 7 dias','Últimos 30 dias','Últimos 90 dias'])}${button('Limpar','edit')}</div>
   <section id="adlines"></section><div id="adcompare"></div>`
  const [q,m,a,s,d]=root.querySelectorAll('.adfilters input,.adfilters select')
  const heads=['Quando','Quem','Módulo','Ação','Detalhe']
  const row=x=>[fmt(x.time),x.who,x.module,x.action,x.detail]
  const cells=arr=>arr.map(v=>'<span>'+esc(v)+'</span>').join('')
  function draw(){
   const rows=events.filter(x=>(!m.value||m.value===x.module)&&(!a.value||a.value===x.action)&&(!s.value||s.value===x.source)&&(!d.value||Date.now()-x.time<86400000*[0,7,30,90][d.selectedIndex])&&row(x).join(' ').toLowerCase().includes(q.value.trim().toLowerCase()))
   $('#adlines').innerHTML=rows.length?'<div class="adline adhead">'+cells(heads)+'</div>'+rows.map(x=>'<button class="adline">'+cells(row(x))+'</button>').join(''):'<h2>'+ (events.length?'Nenhum resultado':'Nenhuma ação registrada')+'</h2><p>O histórico local mostra as ações registradas a partir desta versão.</p>'
   $('#adcompare').innerHTML=''
   root.querySelectorAll('button.adline').forEach((b,j)=>b.onclick=()=>{
    const x=rows[j]
    root.querySelectorAll('button.adline').forEach(v=>v.setAttribute('aria-pressed',b===v))
    $('#adcompare').innerHTML='<section><div class="label">'+esc(x.module)+' · '+fmt(x.time)+'</div><h2>'+esc(x.action)+'</h2><p>'+esc(x.who)+' · '+esc(x.detail)+'</p>'+(x.before||x.after?'<div class="adpair">'+hint('Antes · '+esc(x.before||'—'))+hint('Depois · '+esc(x.after||'—'))+'</div>':'')+'</section>'
    $('#adcompare').scrollIntoView({block:'nearest'})
   })
   const exportBtn=$('#adextra button');exportBtn.disabled=!rows.length
   exportBtn.onclick=()=>{
    const csv=[[...heads,'Antes','Depois'],...rows.map(x=>[...row(x),x.before,x.after])].map(line=>line.map(v=>'"'+(/^\s*[=+@-]/.test(v)?"'":'')+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')
    const link=document.createElement('a');link.download='registro-aspie.csv';link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500)
   }
  }
  for(const el of [q,m,a,s,d])el.oninput=draw
  $('.adfilters button').onclick=()=>{for(const el of [q,m,a,s,d])el.value='';draw()}
  draw()
 }
 function privacy(index=0){
  const all=A.requests(),rows=all.filter(x=>[!x.result,!!x.result,x.type==='Cópia de dados',false][index])
  $('#adbody').innerHTML='<div class="adfilters">'+['Abertos · '+A.open().length,'Concluídos','Cópias de dados','Consentimentos'].map((s,i)=>button(s,i===index?'dark':'')).join('')+'</div><div id="adrequests"></div>'
  root.querySelectorAll('.adfilters button').forEach((b,i)=>b.onclick=()=>privacy(i))
  $('#adrequests').innerHTML=rows.map(x=>`<section><div class="adtop"><div><div class="label">${esc(x.type)}</div><h2>${esc(x.name)}</h2></div><span class="adtag">${x.result?esc(x.result):'Meta interna · '+A.deadline(x)}</span></div><p>Solicitado em ${fmt(x.time)}</p>
  ${x.result?hint(esc(x.reason||'Decisão registrada localmente em '+fmt(x.closed))):hint(x.type==='Exclusão de conta'?'Revise o cadastro, os documentos e as obrigações de retenção antes de decidir. Esta análise não apaga dados.':'Confirme a identidade do solicitante. Esta análise não gera nem envia arquivos.')+'<div class="adfoot">'+button('Recusar com justificativa','deny')+button('Aprovar pedido','dark approve')+'</div>'}</section>`).join('')||'<section><h2>'+(index===3?'Consentimentos':'Nenhum pedido nesta aba')+'</h2><p>'+(index===3?'Ainda não há aceites de termos registrados com versão e data.':'Os pedidos do associado aparecem aqui quando registrados neste navegador.')+'</p></section>'
  root.querySelectorAll('#adrequests section').forEach((section,j)=>{
   const x=rows[j];if(!x||x.result)return
   function decide(yes){
    promptForm(yes?'Aprovar pedido':'Recusar pedido',yes?input('Digite o nome completo de '+x.name,'confirmName','','required autocomplete="off"')+hint('Apenas a decisão ficará registrada. Nenhuma conta será removida.'):'<label>Justificativa<textarea name="reason" required maxlength="500"></textarea></label>',yes?'Confirmar aprovação':'Confirmar recusa',f=>{
     if(yes&&f.confirmName.value.trim()!==x.name)return invalid(f.confirmName,'O nome precisa coincidir com o cadastro.')
     if(!yes&&!f.reason.value.trim())return invalid(f.reason,'Escreva a justificativa.')
     const next=A.requests(),r=next.find(v=>v.id===x.id)
     if(!r||r.result){privacy();return true}
     r.result=yes?'Aprovado':'Recusado';r.closed=Date.now();r.reason=yes?'':f.reason.value.trim()
     if(!A.write('requests',next))return false
     A.log('LGPD',yes?'Aprovou pedido':'Recusou pedido',r.type,'Em análise',r.result);count();render();privacy(index);notice('Decisão salva no histórico.');return true
    })
   }
   section.querySelector('.deny').onclick=()=>decide(false)
   section.querySelector('.approve').onclick=()=>decide(true)
  })
 }
 addEventListener('hashchange',route)
 addEventListener('storage',e=>{if(e.key==='aspie:admin:requests'){count();render();if(location.hash==='#lgpd')privacy()}})
 route()
}
