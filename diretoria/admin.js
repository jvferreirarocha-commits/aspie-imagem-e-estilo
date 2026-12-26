// Administração do painel ligada à API: configurações, modalidades, cargos e convites,
// registro de ações e pedidos LGPD (docs/api/nucleo.md, cadastro.md e associadas.md).
// Quem só vê o módulo administracao enxerga tudo desabilitado; a API recusa a escrita (403) de qualquer jeito.
function setupAdmin({$,show,modal,content,atualizarPainel=()=>{}}){
 const G=aspieGestao,api=aspieApi,pessoa=aspieSessao.pessoa(),root=$('#admin'),sub=$('#adminSub')
 const edita=aspieSessao.podeEditar(pessoa,'administracao')
 const pages={administracao:'Configurações',cargos:'Cargos e permissões',registro:'Registro de ações',lgpd:'Pedidos LGPD'}
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const fmt=G.dataHora
 const button=(title,cls='',type='button')=>`<button type="${type}" class="cfgbtn ${cls}">${title}</button>`
 const hint=(text,id)=>'<p class="cfghint"'+(id?' id="'+id+'"':'')+'>'+text+'</p>'
 const input=(label,id,v='',attrs='')=>`<label>${label}<input name="${id}" value="${esc(v)}" ${attrs}></label>`
 const toggle=(text,id,v)=>`<label class="cfgrow">${text}<input type="checkbox" name="${id}" role="switch" ${v?'checked':''}></label>`
 const footer=()=>edita?'<div class="cfgfoot">'+button('Descartar','reset')+button('Salvar alterações','dark','submit')+'</div>':''
 const soLeitura=hint('Seu cargo pode ver esta área, mas não alterar.')
 const notice=msg=>{$('#cfgnotice').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('#cfgnotice').textContent='',3500)}
 let timer
 function expand(v){sub.hidden=!v;$('#adminFold').setAttribute('aria-expanded',v)}
 $('#adminFold').onclick=()=>expand(sub.hidden)
 $('#adminNav a').onclick=()=>expand(true)
 // Número de pedidos LGPD abertos no submenu.
 async function count(){
  if(!aspieSessao.podeVer(pessoa,'administracao'))return
  try{
   const r=await api.get('/api/diretoria/lgpd?per_page=1')
   const n=r.meta?.total||0
   $('#adminSub b').textContent=n||'';$('#adminSub b').hidden=!n
  }catch{}
 }
 let rota=0
 function route(){
  const key=location.hash.slice(1)
  root.hidden=!Object.hasOwn(pages,key)
  for(const a of sub.children)a.hash===location.hash?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')
  $('#adminNav').classList.toggle('here',!root.hidden)
  if(root.hidden){root.replaceChildren();return}
  rota++
  expand(true);$('#inicio').hidden=true;$('#home').removeAttribute('aria-current')
  document.title=pages[key]+' | ASPIE'
  root.innerHTML=`<div class="cfgtop"><div><div class="label">Administração</div><h2>${pages[key]}</h2></div><div id="cfgextra"></div></div><div id="cfgnotice" role="status"></div><div id="cfgbody"></div>`
  ;({administracao:settings,cargos:roles,registro:historyView,lgpd:privacy})[key]()
 }
 // Carregando e erro, com aviso para leitor de tela. Devolve null se falhou (o erro já está na tela).
 async function carregar(alvo,pedido,repetir){
  // Só a carga mais recente desenha: trocar de aba no meio de uma carga descarta a anterior.
  const minha=++rota
  alvo.setAttribute('aria-busy','true')
  alvo.innerHTML='<p role="status">Carregando…</p>'
  try{
   const r=await pedido()
   if(minha!==rota||!alvo.isConnected)return null
   alvo.removeAttribute('aria-busy')
   return r
  }catch(erro){
   if(minha!==rota||!alvo.isConnected)return null
   alvo.removeAttribute('aria-busy')
   alvo.innerHTML='<section><p role="alert">'+esc(erro.message)+'</p>'+button('Tentar de novo','edit')+'</section>'
   alvo.querySelector('button').onclick=repetir
   return null
  }
 }
 function split(titles,index,select,icons=[]){
  $('#cfgbody').innerHTML='<div class="cfgsplit"><div class="cfgmenu">'+titles.map((s,i)=>`<button aria-pressed="${index===i}">${icons[i]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>':''}${esc(s)}</button>`).join('')+'</div><div id="cfgpanel"></div></div>'
  root.querySelectorAll('.cfgmenu button').forEach((b,i)=>b.onclick=()=>select(i))
  return $('#cfgpanel')
 }
 function invalid(el,msg){el.setCustomValidity(msg);el.reportValidity();return false}
 // Envio assíncrono: trava o botão, mostra o erro da API no formulário e marca os campos do 422.
 function formEvents(form,handler){
  const alerta=document.createElement('p');alerta.setAttribute('role','alert');alerta.className='error'
  form.append(alerta)
  form.oninput=e=>e.target.setCustomValidity?.('')
  form.onsubmit=async e=>{
   e.preventDefault()
   const enviar=form.querySelector('[type=submit]')
   if(enviar?.disabled)return
   alerta.textContent=''
   if(enviar)enviar.disabled=true
   try{return await handler(form.elements)}
   catch(erro){alerta.textContent=erro.message;if(erro.errors)api.marcarErros(form,erro)}
   finally{if(enviar)enviar.disabled=false}
  }
 }
 function promptForm(title,fields,submit,handler){
  show(title)
  content.innerHTML='<form class="cfgform">'+fields+button(submit,'dark','submit')+'</form>'
  const form=content.querySelector('form')
  formEvents(form,async f=>{if(await handler(f))modal.close()})
  form.querySelector('input,textarea')?.focus()
  return form
 }
 function desabilitar(el){for(const x of el.querySelectorAll('input,select,textarea,.addTopic'))x.disabled=true}

 // ---------- Configurações ----------
 const tabs=['Modalidades e valores','Carência e suspensão','E-mails automáticos','Listas e categorias','Dados da associação']
 const icons=['M3 5h18v14H3zM3 10h18M7 15h4','M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2','M3 5h18v14H3zM3 6l9 7 9-7','M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11','M3 20h18M5 20V9h14v11M3 9l9-6 9 6M9 13v4m6-4v4']
 const mails={recebimento_cadastro:'Recebimento do cadastro',aprovacao:'Aprovação da associação',lembrete_vencimento:'Lembrete de vencimento',confirmacao_pagamento:'Confirmação de pagamento'}
 let tipos,abaAtual
 async function settings(i=0){
  abaAtual=i
  const panel=split(tabs,i,settings,icons)
  if(i===0)return modalidades(panel)
  const r=await carregar(panel,()=>api.get('/api/diretoria/configuracoes'),()=>settings(i))
  if(!r)return
  const c=r.data,fin=c.financeiro||{}
  const numero=(label,id,v,min,max)=>input(label,id,v??'',`type="number" required min="${min}" max="${max}"`)
  const forms=[null,
   '<div class="cfgpair">'+numero('Carência após vencer (dias)','financeiro.carencia_dias',fin.carencia_dias,0,365)+input('Avisos antes de vencer (dias)','financeiro.avisos_dias',(fin.avisos_dias||[]).join(', '),'required')+'</div>'
    +toggle('Suspender ao fim da carência','financeiro.suspender_atraso',fin.suspender_atraso)+toggle('Suspender em caso de contestação','financeiro.suspender_contestacao',fin.suspender_contestacao)
    +'<div class="cfgpair">'+(fin.migracao_dias_antes!==undefined?numero('Cobrança das associadas migradas (dias antes do vencimento)','financeiro.migracao_dias_antes',fin.migracao_dias_antes,1,90):'')
    +(c.cadastro?.validade_sem_cobranca_meses!==undefined?numero('Validade da modalidade sem cobrança (meses)','cadastro.validade_sem_cobranca_meses',c.cadastro.validade_sem_cobranca_meses,1,120):'')+'</div>'
    +(fin.aviso_estorno_email!==undefined?input('E-mail para aviso de estorno feito no Asaas','financeiro.aviso_estorno_email',fin.aviso_estorno_email,'type="email" maxlength="120" aria-describedby="avisoEstorno"')
     +'<p class="cfghint" id="avisoEstorno">Recebe um aviso quando alguém estorna uma cobrança direto no painel do Asaas, fora da plataforma. Nesse caso o estorno total cancela o período pago e o parcial mantém; confira o vencimento da associada e corrija em "Estender vencimento", se for preciso.</p>':'')
    +hint('Separe os dias de aviso por vírgula, de 1 a 365. As regras valem para as próximas cobranças e mudanças de situação.'),
   Object.keys(c.emails||{}).map(k=>toggle(esc(mails[k]||k),'emails.'+k,c.emails[k])).join('')+hint('Desligar um e-mail interrompe o envio automático dele para todas as pessoas.'),
   c.aulas?.categorias?`<div class="topicEditor">
    <div class="cfgrow"><strong>Categorias das aulas</strong><small id="topicCount"></small></div>
    <div class="topicEntry"><input name="newTopic" maxlength="60" aria-label="Nova categoria" placeholder="Digite uma categoria">${button('＋ Adicionar','addTopic')}</div>
    <div id="topicList"></div>
    <small>As categorias inativas ficam fora das novas aulas. As aulas já cadastradas mantêm sua categoria.</small>
   </div>`:hint('As categorias das aulas aparecem aqui quando o módulo Aulas estiver ligado.'),
   '<div class="cfgpair">'+input('WhatsApp de suporte com DDD','contato.whatsapp',c.contato?.whatsapp,'required maxlength="18" inputmode="tel"')+input('Instagram','contato.instagram','@'+(c.contato?.instagram||''),'required maxlength="31"')+'</div>'
    +input('E-mail de contato','contato.email',c.contato?.email,'required type="email" maxlength="120"')
    +input('Prazo para responder pedidos LGPD (dias)','lgpd.meta_dias',c.lgpd?.meta_dias,'required type="number" min="1" max="365"')
    +(c.lgpd&&'encarregado_nome' in c.lgpd?'<div class="cfgpair">'+input('Encarregado de dados (nome)','lgpd.encarregado_nome',c.lgpd.encarregado_nome,'maxlength="120" autocomplete="off" aria-describedby="encarregado-hint"')+input('E-mail do encarregado','lgpd.encarregado_email',c.lgpd.encarregado_email,'type="email" maxlength="120" autocomplete="off" aria-describedby="encarregado-hint"')+'</div>':'')
    +hint('O contato aparece no site e na área do associado. O prazo LGPD conta a partir da data do pedido. O encarregado aparece no rodapé do site e na política de privacidade; em branco, o rodapé não mostra.','encarregado-hint')]
  panel.innerHTML='<section><h2>'+tabs[i]+'</h2><form class="cfgform">'+forms[i]+(edita?'':soLeitura)+footer()+'</form></section>'
  const form=panel.querySelector('form')
  const topics=(c.aulas?.categorias||[]).map(x=>({nome:x.nome,ativa:!!x.ativa}))
  let addTopic
  if(i===3&&c.aulas?.categorias){
   const field=form.elements.newTopic,list=$('#topicList')
   const key=s=>s.trim().replace(/\s+/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
   function update(){
    const total=topics.filter(t=>t.ativa).length
    $('#topicCount').textContent=total+(total===1?' ativa':' ativas')+' de '+topics.length
    list.querySelectorAll('input').forEach((el,index)=>{
     el.checked=topics[index].ativa
     el.parentElement.querySelector('small').textContent=el.checked?'Ativa':'Inativa'
    })
   }
   function draw(){
    list.innerHTML=topics.map((t,index)=>toggle('<span>'+esc(t.nome)+'</span><small aria-hidden="true"></small>','topic'+index,t.ativa)).join('')
    list.querySelectorAll('input').forEach((el,index)=>{
     el.disabled=!edita
     el.onchange=()=>{
      if(!el.checked&&topics.filter(t=>t.ativa).length===1){el.checked=true;notice('Mantenha pelo menos uma categoria ativa para novas aulas.');return}
      topics[index].ativa=el.checked;field.setCustomValidity('');update()
     }
    })
    update()
   }
   addTopic=()=>{
    const nome=field.value.trim().replace(/\s+/g,' ')
    if(!nome)return invalid(field,'Digite o nome da categoria.')
    const existing=topics.find(t=>key(t.nome)===key(nome))
    if(existing)return invalid(field,existing.ativa?'Esta categoria já existe.':'Esta categoria está inativa. Reative-a na lista.')
    topics.unshift({nome,ativa:true});field.value='';field.setCustomValidity('');draw();field.focus()
    return true
   }
   panel.querySelector('.addTopic').onclick=addTopic
   field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();addTopic()}}
   draw()
  }
  if(!edita){desabilitar(form);return}
  panel.querySelector('.reset').onclick=()=>settings(i)
  formEvents(form,async f=>{
   const v=n=>f[n].value.trim()
   let depois
   if(i===1){
    const dias=G.listaDias(v('financeiro.avisos_dias'))
    if(!dias)return invalid(f['financeiro.avisos_dias'],'Separe por vírgula até 10 números de 1 a 365.')
    depois={financeiro:{carencia_dias:+v('financeiro.carencia_dias'),avisos_dias:dias,suspender_atraso:f['financeiro.suspender_atraso'].checked,suspender_contestacao:f['financeiro.suspender_contestacao'].checked}}
    if(f['financeiro.migracao_dias_antes'])depois.financeiro.migracao_dias_antes=+v('financeiro.migracao_dias_antes')
    if(f['financeiro.aviso_estorno_email'])depois.financeiro.aviso_estorno_email=v('financeiro.aviso_estorno_email')||null
    if(f['cadastro.validade_sem_cobranca_meses'])depois.cadastro={validade_sem_cobranca_meses:+v('cadastro.validade_sem_cobranca_meses')}
   }
   if(i===2)depois={emails:Object.fromEntries(Object.keys(c.emails||{}).map(k=>[k,f['emails.'+k].checked]))}
   if(i===3){
    if(!c.aulas?.categorias)return
    if(f.newTopic.value.trim()&&!addTopic())return
    depois={aulas:{categorias:topics}}
   }
   if(i===4){
    const whatsapp=v('contato.whatsapp').replace(/\D/g,''),instagram=v('contato.instagram').replace(/^@/,'')
    if(!/^\d{10,11}$/.test(whatsapp))return invalid(f['contato.whatsapp'],'Informe o DDD e o telefone.')
    if(!/^[\w.]{1,30}$/.test(instagram))return invalid(f['contato.instagram'],'Use letras, números, _ e ponto, até 30 caracteres.')
    depois={contato:{whatsapp,instagram,email:v('contato.email')},lgpd:{meta_dias:+v('lgpd.meta_dias')}}
    if(f['lgpd.encarregado_nome']){
     const nome=v('lgpd.encarregado_nome'),email=v('lgpd.encarregado_email')
     if(!nome!==!email)return invalid(f[nome?'lgpd.encarregado_email':'lgpd.encarregado_nome'],'Preencha o nome e o e-mail do encarregado, ou deixe os dois em branco.')
     depois={...depois,lgpd:{...depois.lgpd,encarregado_nome:nome||null,encarregado_email:email||null}}
    }
   }
   const mudou=G.mudancas(c,depois)
   if(!Object.keys(mudou).length)return notice('Nenhuma alteração para salvar.')
   await api.patch('/api/diretoria/configuracoes',mudou)
   if(i===3)dispatchEvent(new CustomEvent('categorias-aulas',{detail:topics.filter(x=>x.ativa).map(x=>x.nome)}))
   notice('Alterações salvas.')
   if(abaAtual===i&&location.hash==='#administracao')await settings(i)
  })
 }
 async function modalidades(panel){
  const r=await carregar(panel,()=>api.get('/api/diretoria/modalidades'),()=>settings(0))
  if(!r)return
  const lista=r.data
  const prices='<div class="cfgprices"><div class="cfgprice cfghead"><span>Modalidade</span><span>Anual</span><span>Recorrente</span><span>Documento</span><span></span></div>'+lista.map(m=>
   `<div class="cfgprice"><b>${esc(m.nome)}${m.ativo?'':' <span class="cfgtag">Inativa</span>'}</b><span>${m.cobra?G.reais(m.precoAnual):'Sem cobrança'}</span><span>${m.cobra?'12 × '+G.reais(m.precoMensal):'—'}</span><span>${m.exigeDocumento?esc(m.documentos.map(d=>d.nome).join(', ')):'Sem anexo'}</span>${edita?button('Editar','edit'):'<span></span>'}</div>`).join('')+'</div>'
  panel.innerHTML='<section><div class="cfgtop"><h2>'+tabs[0]+'</h2>'+(edita?button('＋ Nova modalidade','dark novaModalidade'):'')+'</div><div class="cfgform">'+prices
   +hint('O preço novo vale para as próximas cobranças; o que já foi cobrado não muda. Cobrança e documentos não mudam enquanto houver solicitação em andamento na modalidade.')+(edita?'':soLeitura)+'</div></section>'
  if(!edita)return
  panel.querySelectorAll('.cfgprice .edit').forEach((b,j)=>{b.onclick=()=>modalidadeForm(lista[j]);b.setAttribute('aria-label','Editar '+lista[j].nome)})
  panel.querySelector('.novaModalidade').onclick=()=>modalidadeForm(null)
 }
 async function modalidadeForm(m){
  try{tipos??=(await api.get('/api/diretoria/tipos-documento')).data}catch(erro){notice(erro.message);return}
  const docs=new Set((m?.documentos||[]).map(d=>d.slug))
  const form=promptForm(m?'Editar '+m.nome:'Nova modalidade',
   input('Nome','nome',m?.nome,'required maxlength="60"')
   +toggle('Cobra anuidade','cobra',m?m.cobra:true)
   +'<div class="cfgpair">'+input('Anuidade (R$)','precoAnual',G.valorCampo(m?.precoAnual),'inputmode="decimal"')+input('Parcela mensal (R$)','precoMensal',G.valorCampo(m?.precoMensal),'inputmode="decimal"')+'</div>'
   +toggle('Exige documento','exigeDocumento',m?m.exigeDocumento:false)
   +'<fieldset data-campo="documentos"><legend>Documentos aceitos</legend>'+tipos.map(t=>`<label class="cfgrow">${esc(t.nome)}<input type="checkbox" name="doc" value="${esc(t.slug)}" ${docs.has(t.slug)?'checked':''}></label>`).join('')+'</fieldset>'
   +'<label>Itens que a diretoria confere (um por linha, até 10)<textarea name="checklist" rows="4" maxlength="1300">'+esc((m?.checklist||[]).join('\n'))+'</textarea></label>'
   +toggle('Ativa (aparece no cadastro)','ativo',m?m.ativo:true)
   +(m&&!m.emUso?button('Apagar modalidade','edit apagar'):''),
   m?'Salvar modalidade':'Criar modalidade',async f=>{
    const cobra=f.cobra.checked,exige=f.exigeDocumento.checked
    const anual=G.centavos(f.precoAnual.value),mensal=G.centavos(f.precoMensal.value)
    if(cobra&&!(anual>0))return invalid(f.precoAnual,'Informe um valor positivo, como 499,90.')
    if(cobra&&!(mensal>0))return invalid(f.precoMensal,'Informe um valor positivo, como 49,90.')
    const documentos=[...form.querySelectorAll('[name=doc]:checked')].map(x=>x.value)
    if(exige&&!documentos.length){form.querySelector('[role=alert]').textContent='Escolha ao menos um documento.';form.querySelector('[name=doc]')?.focus();return false}
    const checklist=G.linhas(f.checklist.value)
    if(checklist.length>10||checklist.some(x=>x.length>120))return invalid(f.checklist,'Até 10 itens de até 120 caracteres.')
    const dados={nome:f.nome.value.trim(),cobra,precoAnual:cobra?anual:0,precoMensal:cobra?mensal:0,exigeDocumento:exige,documentos:exige?documentos:[],checklist,ativo:f.ativo.checked}
    if(m){
     const antes={nome:m.nome,cobra:m.cobra,precoAnual:m.precoAnual,precoMensal:m.precoMensal,exigeDocumento:m.exigeDocumento,documentos:m.documentos.map(d=>d.slug),checklist:m.checklist,ativo:m.ativo}
     const mudou=G.mudancas(antes,dados)
     if(!Object.keys(mudou).length){notice('Nenhuma alteração para salvar.');return true}
     await api.patch('/api/diretoria/modalidades/'+m.id,mudou)
    }else await api.post('/api/diretoria/modalidades',dados)
    settings(0);notice(m?'Modalidade atualizada.':'Modalidade criada.');return true
   })
  const apagar=form.querySelector('.apagar')
  if(apagar)apagar.onclick=async()=>{
   if(!confirm('Apagar a modalidade '+m.nome+'? Ela não está em uso.'))return
   try{await api.delete('/api/diretoria/modalidades/'+m.id);modal.close();settings(0);notice('Modalidade apagada.')}
   catch(erro){form.querySelector('[role=alert]').textContent=erro.message}
  }
 }

 // ---------- Cargos e convites ----------
 const modules=Object.keys(G.MODULOS),levels=Object.keys(G.NIVEIS)
 async function roles(i=0){
  const r=await carregar($('#cfgbody'),()=>Promise.all([api.get('/api/diretoria/cargos'),api.get('/api/diretoria/convites')]),()=>roles(i))
  if(!r)return
  const list=r[0].data,convites=r[1].data,role=list[i]||list[0],panel=split(list.map(x=>x.nome),i,roles)
  // O próprio cargo só a Presidência altera (a API recusa com 403).
  const proprio=role.pessoas.some(p=>p.id===pessoa?.id),pode=edita&&!role.protegido&&!proprio
  const pendentes=convites.filter(c=>c.cargo?.id===role.id)
  panel.innerHTML=`<section><div class="cfgtop"><h2>${esc(role.nome)}</h2>${role.protegido?'<span class="cfgtag">Acesso integral</span>':pode?button('Renomear','edit'):''}</div>
  <form class="cfgform"><div class="cfgmatrix" role="group" aria-label="Permissões de ${esc(role.nome)}"><div class="cfgperm cfghead"><span>Módulo</span>${levels.map(s=>'<span>'+G.NIVEIS[s]+'</span>').join('')}</div>
  ${modules.map(m=>'<div class="cfgperm"><span>'+G.MODULOS[m]+'</span>'+levels.map(s=>`<label><input type="radio" name="${m}" value="${s}" aria-label="${G.MODULOS[m]} · ${G.NIVEIS[s]}" ${role.permissoes[m]===s?'checked':''} ${pode?'':'disabled'}></label>`).join('')+'</div>').join('')}</div>
  ${hint(role.protegido?'O acesso da Presidência é protegido para evitar bloqueios do painel.':proprio&&edita?'Este é o seu cargo: só a Presidência altera as permissões e o nome dele.':'Quem tem este cargo passa a ver o painel com estas permissões no próximo carregamento da página.')}${pode?footer():edita?'':soLeitura}</form></section>
  <section><div class="cfgtop"><h2>Quem tem este cargo</h2>${edita?button('＋ Convidar pessoa','invite'):''}</div>
  ${role.pessoas.map(p=>'<div class="cfgrow"><span>'+esc(p.nome)+' · '+esc(p.email)+'</span>'+(p.id===pessoa?.id?'<span class="cfgtag">Conta atual</span>':'')+'</div>').join('')}
  ${pendentes.map(c=>'<div class="cfgrow"><span>'+esc(c.email)+' · Convite pendente até '+fmt(c.expiraEm)+'</span>'+(edita?button('Cancelar convite','remove'):'')+'</div>').join('')}
  ${!role.pessoas.length&&!pendentes.length?'<p>Nenhuma pessoa vinculada.</p>':''}</section>`
  if(pode){
   panel.querySelector('.edit').onclick=()=>promptForm('Renomear cargo',input('Nome do cargo','nome',role.nome,'required maxlength="54"'),'Salvar',async f=>{
    const nome=f.nome.value.trim()
    if(!nome)return invalid(f.nome,'Informe o nome.')
    if(nome===role.nome)return true
    await api.patch('/api/diretoria/cargos/'+role.id,{nome})
    roles(i);notice('Cargo renomeado.');return true
   })
   panel.querySelector('.reset').onclick=()=>roles(i)
   formEvents(panel.querySelector('form'),async f=>{
    const permissoes=Object.fromEntries(modules.filter(m=>f[m].value!==role.permissoes[m]).map(m=>[m,f[m].value]))
    if(!Object.keys(permissoes).length)return notice('Nenhuma alteração para salvar.')
    await api.patch('/api/diretoria/cargos/'+role.id,{permissoes})
    await roles(i);notice('Permissões atualizadas.')
   })
  }
  if(!edita)return
  panel.querySelector('.invite').onclick=()=>promptForm('Convidar para '+role.nome,input('E-mail','email','','required type="email" maxlength="120"')+hint('A pessoa recebe um link de uso único, válido por 72 horas, para criar a senha ou ligar o cargo à conta que já tem.'),'Enviar convite',async f=>{
   await api.post('/api/diretoria/convites',{email:f.email.value.trim(),cargoId:role.id})
   roles(i);notice('Convite enviado.');return true
  })
  panel.querySelectorAll('.remove').forEach((b,j)=>{
   b.setAttribute('aria-label','Cancelar convite de '+pendentes[j].email)
   b.onclick=async()=>{
    if(!confirm('Cancelar o convite de '+pendentes[j].email+'?'))return
    try{await api.delete('/api/diretoria/convites/'+pendentes[j].id);roles(i);notice('Convite cancelado.')}
    catch(erro){notice(erro.message)}
   }
  })
 }

 // ---------- Registro de ações ----------
 // Opções do filtro "Ação": as já registradas, sem repetir e em ordem (GET /api/diretoria/registro/acoes).
 let acoes=[]
 function historyView(){
  const select=(label,options)=>'<select aria-label="'+label+'"><option value="">'+label+'</option>'+options.map(([v,s])=>'<option value="'+esc(v)+'">'+esc(s)+'</option>').join('')+'</select>'
  $('#cfgextra').innerHTML=button('↓ Exportar CSV')
  $('#cfgbody').innerHTML=`<div class="cfgfilters"><input type="search" placeholder="Buscar pessoa ou detalhe" aria-label="Buscar pessoa ou detalhe">
   ${select('Módulo',Object.entries(G.MODULOS))}<select aria-label="Ação"></select>${select('Origem',Object.entries(G.ORIGENS))}${select('Todo o período',[['7','Últimos 7 dias'],['30','Últimos 30 dias'],['90','Últimos 90 dias']])}${button('Limpar','edit')}</div>
   <p role="status" id="cfgstatus"></p><section id="cfglines"></section><div class="cfgfoot" id="cfgpages"></div><div id="cfgcompare"></div>`
  const [q,m,a,s,d]=root.querySelectorAll('.cfgfilters input,.cfgfilters select')
  function opcoesAcao(){
   const atual=a.value
   a.innerHTML='<option value="">Ação</option>'+acoes.map(x=>'<option>'+esc(x)+'</option>').join('')
   a.value=atual
  }
  opcoesAcao()
  api.get('/api/diretoria/registro/acoes').then(r=>{acoes=r.data;if(a.isConnected)opcoesAcao()},()=>{})
  const heads=['Quando','Quem','Módulo','Ação','Detalhe']
  const cells=arr=>arr.map(v=>'<span>'+esc(v)+'</span>').join('')
  let page=1,pedido=0
  const filtros=()=>({busca:q.value.trim(),modulo:m.value,acao:a.value,origem:s.value,de:G.inicioPeriodo(+d.value)})
  async function draw(){
   const meu=++pedido,lines=$('#cfglines'),status=$('#cfgstatus')
   lines.setAttribute('aria-busy','true');status.textContent='Carregando registro…'
   let r
   try{r=await api.get('/api/diretoria/registro'+G.consulta({...filtros(),page,per_page:50}))}
   catch(erro){if(meu!==pedido)return;lines.removeAttribute('aria-busy');lines.innerHTML='';status.textContent=erro.message;return}
   if(meu!==pedido||!lines.isConnected)return
   lines.removeAttribute('aria-busy')
   const rows=r.data
   const filtrado=Object.values(filtros()).some(Boolean)
   status.textContent=rows.length?G.faixa(r.meta):''
   lines.innerHTML=rows.length?'<div class="cfgline cfghead">'+cells(heads)+'</div>'+rows.map(x=>'<button class="cfgline">'+cells([fmt(x.quando),x.quem||G.ORIGENS[x.origem]||'',x.moduloNome||x.modulo,x.acao,x.detalhe||''])+'</button>').join(''):'<h2>'+(filtrado?'Nenhum resultado':'Nenhuma ação registrada')+'</h2><p>'+(filtrado?'Ajuste os filtros para continuar.':'As ações da diretoria, das associadas e do sistema aparecem aqui.')+'</p>'
   $('#cfgcompare').innerHTML=''
   root.querySelectorAll('button.cfgline').forEach((b,j)=>b.onclick=()=>{
    const x=rows[j]
    root.querySelectorAll('button.cfgline').forEach(v=>v.setAttribute('aria-pressed',b===v))
    $('#cfgcompare').innerHTML='<section><div class="label">'+esc(x.moduloNome||x.modulo)+' · '+fmt(x.quando)+' · '+esc(G.ORIGENS[x.origem]||x.origem)+'</div><h2>'+esc(x.acao)+'</h2><p>'+esc(x.quem||'')+(x.detalhe?' · '+esc(x.detalhe):'')+'</p>'+(x.antes||x.depois?'<div class="cfgpair">'+hint('Antes · '+esc(G.descrever(x.antes)))+hint('Depois · '+esc(G.descrever(x.depois)))+'</div>':'')+'</section>'
    $('#cfgcompare').scrollIntoView({block:'nearest'})
   })
   const pages=r.meta?.last_page||1
   $('#cfgpages').innerHTML=pages>1?button('‹ Anteriores','prev')+'<span>'+page+' / '+pages+'</span>'+button('Próximas ›','next'):''
   if(pages>1){
    const [prev,next]=$('#cfgpages').querySelectorAll('button')
    prev.disabled=page<=1;next.disabled=page>=pages
    prev.onclick=()=>{page--;draw()};next.onclick=()=>{page++;draw()}
   }
   $('#cfgextra button').disabled=!rows.length
  }
  const exportBtn=$('#cfgextra button')
  exportBtn.onclick=async()=>{
   exportBtn.disabled=true
   try{await G.baixar('/api/diretoria/registro/exportar'+G.consulta(filtros()),'registro-aspie.csv');notice('Arquivo baixado.')}
   catch(erro){notice(erro.message)}
   finally{exportBtn.disabled=false}
  }
  let espera
  q.oninput=()=>{clearTimeout(espera);espera=setTimeout(()=>{page=1;draw()},350)}
  for(const el of [m,a,s,d])el.onchange=()=>{page=1;draw()}
  $('.cfgfilters button').onclick=()=>{for(const el of [q,m,a,s,d])el.value='';page=1;draw()}
  draw()
 }

 // ---------- Pedidos LGPD ----------
 const tiposLgpd={copia:'Cópia de dados',exclusao:'Exclusão de conta'}
 const abasLgpd=[['aberto','Abertos'],['concluido','Concluídos'],['recusado','Recusados'],['aceites','Consentimentos'],['externo','Titular sem conta']]
 async function privacy(index=0){
  const [situacao]=abasLgpd[index]
  $('#cfgbody').innerHTML='<div class="cfgfilters">'+abasLgpd.map(([,s],i)=>button(s,i===index?'dark':'')).join('')+'</div><div id="cfgrequests"></div>'
  root.querySelectorAll('.cfgfilters button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===index);b.onclick=()=>privacy(i)})
  const alvo=$('#cfgrequests')
  if(situacao==='externo')return titularExterno(alvo)
  if(situacao==='aceites'){
   const r=await carregar(alvo,()=>api.get('/api/diretoria/lgpd/aceites?per_page=100'),()=>privacy(index))
   if(!r)return
   alvo.innerHTML='<section><h2>Consentimentos</h2>'+(r.data.length?r.data.map(x=>'<div class="cfgrow"><span>'+esc(x.pessoa?.nome||'Conta anonimizada')+'</span><span>'+esc(x.tipo)+' · versão '+esc(x.versao)+' · '+fmt(x.aceitoEm)+'</span></div>').join('')+(r.meta?.total>r.data.length?'<p>Mostrando os '+r.data.length+' aceites mais recentes de '+r.meta.total+'.</p>':''):'<p>Ainda não há aceites de termos registrados.</p>')+'</section>'
   return
  }
  const r=await carregar(alvo,()=>api.get('/api/diretoria/lgpd'+G.consulta({situacao,per_page:100})),()=>privacy(index))
  if(!r)return
  const rows=r.data
  alvo.innerHTML=rows.map(x=>`<section><div class="cfgtop"><div><div class="label">${esc(tiposLgpd[x.tipo]||x.tipo)}</div><h2>${esc(x.pessoa?.nome)}${x.pessoa?.numero?' · ASPIE '+esc(aspieSessao.numeroFormatado(x.pessoa.numero)):''}</h2></div><span class="cfgtag">${x.situacao==='aberto'?'Prazo · '+G.dataBr(x.prazoEm)+(x.atrasado?' · atrasado':''):(x.situacao==='concluido'?'Concluído':'Recusado')+' em '+fmt(x.concluidoEm)}</span></div><p>Solicitado em ${fmt(x.criadoEm)}${x.decididoPor?' · decidido por '+esc(x.decididoPor):''}</p>
  ${x.situacao!=='aberto'?(x.motivo?hint('Motivo · '+esc(x.motivo)):''):hint(x.tipo==='exclusao'?'Revise o cadastro e as obrigações de retenção antes de decidir. Concluir anonimiza nome, e-mail, CPF, contatos, documentos e arquivos da pessoa e bloqueia a conta; ficam o número, a modalidade, os aceites e os registros financeiros.':'Confirme a identidade do solicitante. Concluir gera a cópia dos dados agora, caso a geração automática tenha falhado.')+(edita?'<div class="cfgfoot">'+button('Recusar com justificativa','deny')+button(x.tipo==='exclusao'?'Anonimizar conta':'Gerar cópia agora','dark approve')+'</div>':'')}</section>`).join('')||'<section><h2>Nenhum pedido nesta aba</h2><p>Os pedidos das associadas aparecem aqui assim que forem feitos na área do associado.</p></section>'
  if(!edita)return
  alvo.querySelectorAll('section').forEach((section,j)=>{
   const x=rows[j];if(!x||x.situacao!=='aberto')return
   const depois=msg=>{privacy(index);count();atualizarPainel();notice(msg)}
   section.querySelector('.deny').onclick=()=>promptForm('Recusar pedido','<label>Justificativa (a pessoa recebe este texto)<textarea name="motivo" required maxlength="1000"></textarea></label>','Confirmar recusa',async f=>{
    if(!f.motivo.value.trim())return invalid(f.motivo,'Escreva a justificativa.')
    await api.post('/api/diretoria/lgpd/'+x.id+'/recusar',{motivo:f.motivo.value.trim()})
    depois('Pedido recusado.');return true
   })
   section.querySelector('.approve').onclick=()=>x.tipo==='exclusao'
    ?promptForm('Anonimizar conta',input('Digite o nome completo de '+esc(x.pessoa?.nome),'nome','','required autocomplete="off"')+hint('Esta ação não pode ser desfeita.'),'Confirmar anonimização',async f=>{
      if(f.nome.value.trim()!==x.pessoa?.nome)return invalid(f.nome,'O nome precisa ser igual ao do cadastro.')
      await api.post('/api/diretoria/lgpd/'+x.id+'/concluir',{nome:f.nome.value.trim()})
      depois('Conta anonimizada.');return true
     })
    :promptForm('Gerar cópia dos dados',hint('A cópia é gerada agora e a pessoa recebe o aviso para baixar.'),'Gerar cópia',async()=>{
      await api.post('/api/diretoria/lgpd/'+x.id+'/concluir')
      depois('Cópia gerada.');return true
     })
  })
 }
 // Titular sem conta (contato, newsletter, pagador de inscrição): localizar mostra só contagens; anonimizar pede confirmação.
 function titularExterno(alvo){
  alvo.innerHTML='<section><h2>Titular sem conta</h2>'+hint('Para pedidos de quem não tem conta: quem assinou a newsletter ou pagou uma inscrição. Informe o e-mail, o CPF/CNPJ ou os dois. Localizar mostra só quantos registros existem, sem os dados.','externo-hint')
   +(edita?'<form class="cfgform" novalidate><div class="cfgpair">'
    +'<label>E-mail<input name="email" type="email" maxlength="254" autocomplete="off" aria-describedby="externo-hint externo-erro"></label>'
    +'<label>CPF ou CNPJ<input name="documento" inputmode="numeric" maxlength="18" autocomplete="off" aria-describedby="externo-hint externo-erro"></label>'
    +'</div><div class="cfgfoot">'+button('Localizar','dark','submit')+'</div></form><div id="externo-resultado" role="status"></div>'
    :hint('Localizar e anonimizar dados de quem não tem conta exige permissão de edição em Administração.'))+'</section>'
  if(!edita)return
  const form=alvo.querySelector('form'),resultado=$('#externo-resultado')
  const ler=()=>{
   const r=G.titularExterno(form.email.value,form.documento.value)
   if(r.campo)throw Object.assign(new Error(r.mensagem),{errors:{[r.campo]:r.mensagem}})
   return r.dados
  }
  // Mudou o e-mail ou o documento: o resultado anterior (e o botão de anonimizar) não vale mais,
  // nem a resposta de um "localizar" ainda em voo (o contador descarta).
  let consulta=0
  form.addEventListener('input',()=>{consulta++;resultado.replaceChildren()})
  async function localizar(){
   const dados=ler(),minha=++consulta
   let r
   try{r=await api.post('/api/diretoria/lgpd/titular-externo',{...dados,acao:'localizar'})}
   catch(erro){if(minha!==consulta)return;throw erro}
   if(minha!==consulta)return
   const {linhas,total,temConta}=G.contagensTitular(r?.data)
   const quem=[dados.email&&'E-mail: <strong>'+esc(dados.email)+'</strong>',dados.documento&&'CPF/CNPJ: <strong>'+esc(dados.documento)+'</strong>'].filter(Boolean).join(' · ')
   resultado.innerHTML='<div class="cfgform"><dl class="cfgcontagens">'+linhas.map(([rotulo,n])=>'<div class="cfgrow"><dt>'+rotulo+'</dt><dd>'+n+'</dd></div>').join('')+'</dl>'
    +(temConta?'<p>Este e-mail ou CPF pertence a uma conta da plataforma. Para apagar os dados dessa pessoa, use o pedido de exclusão da conta.</p>'
     :total?button('Anonimizar estes dados','deny anonimizar'):'<p>Nada encontrado com estes dados.</p>')+'</div>'
   resultado.querySelector('.anonimizar')?.addEventListener('click',()=>promptForm('Anonimizar dados do titular',
    '<p>'+quem+'</p>'+hint('Apaga as mensagens de contato e a inscrição na newsletter deste e-mail e tira nome, e-mail e documento das cobranças em que a pessoa foi pagadora. Valores e datas das cobranças ficam, como a lei exige. Esta ação não pode ser desfeita.')
    +'<label class="cfgrow">Conferi a identidade de quem pediu<input type="checkbox" name="confirmo" required></label>','Confirmar anonimização',async f=>{
     if(!f.confirmo.checked)return invalid(f.confirmo,'Confirme que conferiu a identidade do titular.')
     const feito=await api.post('/api/diretoria/lgpd/titular-externo',{...dados,acao:'anonimizar'})
     form.reset()
     resultado.replaceChildren()
     notice(feito?.message||'Dados anonimizados.')
     // O botão que abriu o modal sumiu: ao fechar, o foco volta ao começo do formulário.
     modal.addEventListener('close',()=>form.email.focus(),{once:true})
     return true
    }))
  }
  formEvents(form,localizar)
  form.querySelector('[role=alert]').id='externo-erro'
 }
 addEventListener('hashchange',route)
 count()
 route()
}
