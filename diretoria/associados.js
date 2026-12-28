// Associadas e solicitações de cadastro no painel da diretoria, ligadas à API
// (docs/api/associadas.md e docs/api/cadastro.md). A API confere a permissão de novo (403).
function setupDirectory({$,t,add,button,show,content,modal,row,atualizarPainel=()=>{}}){
 const G=aspieGestao,api=aspieApi,pessoa=aspieSessao.pessoa()
 const root=$('#directory')
 const title=t('Associados','Members','Miembros'),requestsTitle=t('Solicitações','Applications','Solicitudes')
 const editaAssociados=aspieSessao.podeEditar(pessoa,'associados')
 const editaSolicitacoes=aspieSessao.podeEditar(pessoa,'solicitacoes')
 const initials=n=>aspieSessao.iniciais(n)
 const planos={anual:'Anual',recorrente:'Recorrente'}
 const cobranca=m=>m.modalidade?.cobra===false?'Sem cobrança':planos[m.plano]||'—'
 const telefone=s=>String(s||'').replace(/^(\d\d)(\d{4,5})(\d{4})$/,'($1) $2-$3')||'—'
 const fora=e=>!!e?.pais&&e.pais!=='BR'
 // Telefone internacional (estrangeira ou endereço fora do Brasil) já vem com o código do país: sem máscara de DDD.
 const fone=x=>x.telefone&&(x.estrangeira||fora(x.endereco))?'+'+x.telefone:telefone(x.telefone)
 const endereco=e=>e?[e.logradouro,e.numero,e.complemento,e.bairro,[e.cidade,e.uf].filter(Boolean).join('/'),e.cep&&(fora(e)?e.cep:String(e.cep).replace(/^(\d{5})(\d{3})$/,'$1-$2')),fora(e)&&e.pais].filter(Boolean).join(', '):'—'
 // Estrangeira (D21) não tem CPF: a tela diz isso em vez de "—".
 const documento=x=>x.estrangeira?'Estrangeira · sem CPF':x.cpf||'—'

 // Modalidades ativas (com nome, preço e se cobram), da configuração pública. Uma vez por página.
 let modalidades
 function carregarModalidades(){
  modalidades??=api.get('/api/publico/configuracoes').then(r=>r.data?.modalidades||[])
  modalidades.catch(()=>{modalidades=null})
  return modalidades
 }

 const box=(p,c)=>add(p,'div',null,c)
 const group=(p,c='bar')=>box(p,c)
 const btn=(p,s,f,c='pill')=>button(p,s,f,c)
 function input(p,label,type='text',value='',required=true,name=''){
  const wrap=add(p,'label',label),el=add(wrap,type==='textarea'?'textarea':'input')
  if(type!=='textarea')el.type=type
  el.value=value??'';el.required=required;el.maxLength=type==='textarea'?1000:120
  if(required&&type==='text')el.pattern='.*\\S.*'
  if(name)el.name=name
  return el
 }
 // options: [[valor, texto], ...]
 function select(p,label,options,value,onchange,name=''){
  const el=add(p,'select');el.setAttribute('aria-label',label)
  for(const [v,s] of options){const o=add(el,'option',s);o.value=v}
  el.value=value??'';el.onchange=()=>onchange?.(el.value)
  if(name)el.name=name
  return el
 }
 function campoSelect(p,label,options,value,name){
  const wrap=add(p,'label',label),el=select(wrap,label,options,value,null,name)
  el.removeAttribute('aria-label')
  return el
 }
 // Grupo de rádios com legenda; cada opção pode ter uma explicação (aria-describedby). opcoes: [[valor, texto, explicação], ...].
 // Nenhuma vem marcada: quem chama confere se a pessoa escolheu.
 function escolha(p,legenda,name,opcoes){
  const fs=add(p,'fieldset');add(fs,'legend',legenda)
  return opcoes.map(([v,s,d],k)=>{
   const l=add(fs,'label',null,'check'),r=add(l,'input');r.type='radio';r.name=name;r.value=v;r.required=true;add(l,'span',s)
   if(d){const nota=add(fs,'small',d);nota.id=name+'-'+k;r.setAttribute('aria-describedby',nota.id)}
   return r
  })
 }
 // Aviso que o leitor de tela anuncia (carregando, vazio, resultado).
 function aviso(p,texto=''){const el=add(p,'p',texto,'listStatus');el.setAttribute('role','status');return el}
 function falha(p,erro,repetir){
  const el=add(p,'p',erro.message,'empty error');el.setAttribute('role','alert')
  if(repetir)btn(p,t('Tentar de novo','Try again','Intentar de nuevo'),repetir,'link')
  return el
 }
 // Formulário com envio assíncrono: trava o botão, mostra o erro da API e marca os campos do 422.
 function submit(form,text,fn){
  const error=add(form,'small','','error');error.setAttribute('role','alert')
  const b=add(form,'button',text,'primary');b.type='submit'
  form.onsubmit=async e=>{
   e.preventDefault()
   if(b.disabled)return
   error.textContent='';b.disabled=true
   try{const msg=await fn();if(msg)error.textContent=msg}
   catch(erro){error.textContent=erro.message;if(erro.errors)api.marcarErros(form,erro)}
   finally{b.disabled=false}
  }
  return error
 }
 function search(p,hint,value,oninput){
  const field=add(p,'input',null,'search');field.type='search';field.placeholder=hint;field.setAttribute('aria-label',hint);field.value=value
  let timer
  field.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>oninput(field.value.trim()),350)}
  return field
 }
 function tabs(p,items,current,fn){
  const bar=group(p,'tabs')
  items.forEach(([v,s])=>btn(bar,s,()=>fn(v)).setAttribute('aria-pressed',v===current))
  return bar
 }
 function heading(kicker,text){
  const head=group(root,'headbar'),left=box(head,'')
  add(left,'div',kicker,'label');add(left,'h2',text,'headline');return group(head)
 }
 function badge(p,label,i){return add(p,'span',label,'flagStatus s'+i)}
 const selo=(p,m)=>badge(p,G.SITUACOES[m.situacao]||m.situacao,G.SELO[m.situacao]??4)

 function fold(open){$('#peopleFold').setAttribute('aria-expanded',open);$('#peopleSub').hidden=!open}
 $('#peopleLink span').textContent=title;$('#peopleSub span').textContent=requestsTitle
 $('#peopleFold').onclick=()=>fold($('#peopleSub').hidden)
 $('#peopleLink').onclick=()=>fold(true)
 function goto(hash){if(modal.open)modal.close();if(location.hash==='#'+hash)route();else location.hash=hash}
 const naRota=hash=>location.hash==='#'+hash
 let filters={},page=1,sort=0,dir=1,stage='analise',corrected=false,query='',selected=null,section=0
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
   const id=Number(hash.split('/')[1])
   section=0
   if(id>0)profile(id);else list()
  }
 }
 addEventListener('hashchange',route)
 $('#peopleSub').onclick=()=>{corrected=false;stage='analise';query='';selected=null;goto('solicitacoes')}

 // ---------- Lista ----------
 const abas=[['',t('Todos','All','Todos')],['em_dia',t('Em dia','Current','Al día')],['carencia',t('Em carência','Grace period','En período de gracia')],['vencida',t('Vencidos','Overdue','Vencidos')],['suspensa',t('Suspensos','Suspended','Suspendidos')],['pendente','Pendentes'],['cancelada','Canceladas']]
 const cols=t(['Associado','Modalidade','Situação','Cobrança','Vence em','Cidade'],['Member','Membership','Status','Billing','Due date','City'],['Miembro','Modalidad','Estado','Cobro','Vencimiento','Ciudad'])
 const params=()=>({situacao:filters.situacao,busca:filters.busca,modalidade:filters.modalidade,uf:filters.uf,cidade:filters.cidade,especialidade:filters.especialidade,vencimento:filters.vencimento,plano:filters.plano})
 function list(){
  root.replaceChildren()
  const tools=heading(t('Cadastro da associação','Membership directory','Registro de la asociación'),title)
  let exportar
  if(editaAssociados){
   btn(tools,t('Importar','Import','Importar'),importCSV)
   exportar=btn(tools,t('Exportar','Export','Exportar'),()=>exportCSV(exportar,status))
   btn(tools,t('＋ Novo associado','＋ New member','＋ Nuevo miembro'),create,'solid')
  }
  const abasBox=box(root,'')
  function desenharAbas(resumo){
   abasBox.replaceChildren()
   const n=s=>s?resumo?.porSituacao?.[s]:resumo?.total
   const itens=abas.filter(([s])=>!['pendente','cancelada'].includes(s)||n(s)||filters.situacao===s).map(([s,l])=>[s,resumo?l+' · '+(n(s)??0):l])
   tabs(abasBox,itens,filters.situacao||'',s=>{filters.situacao=s;page=1;desenharAbas(resumo);paint()})
  }
  desenharAbas(null)
  api.get('/api/diretoria/associadas/resumo').then(r=>desenharAbas(r.data),()=>{})
  const fields=group(root,'filters')
  search(fields,t('Nome, e-mail, número ou CPF completo','Name, email, number or full CPF','Nombre, correo, número o CPF completo'),filters.busca||'',v=>{filters.busca=v;page=1;paint()})
  const modalidade=select(fields,'Modalidade',[['','Modalidade']],filters.modalidade,v=>{filters.modalidade=v;page=1;paint()})
  carregarModalidades().then(lista=>{for(const m of lista){const o=add(modalidade,'option',m.nome);o.value=m.slug}modalidade.value=filters.modalidade||''},()=>{})
  select(fields,'UF',[['','UF'],...G.UFS.map(u=>[u,u])],filters.uf,v=>{filters.uf=v;page=1;paint()})
  for(const [k,label] of [['cidade','Cidade'],['especialidade','Especialidade']]){
   const el=add(fields,'input',null,'search');el.type='search';el.placeholder=label;el.setAttribute('aria-label',label+' (nome exato)');el.value=filters[k]||''
   el.onchange=()=>{filters[k]=el.value.trim();page=1;paint()}
  }
  select(fields,'Vencimento',[['','Vencimento'],['em_30_dias','Em 30 dias'],['vencida','Já venceu'],['sem_data','Sem data']],filters.vencimento,v=>{filters.vencimento=v;page=1;paint()})
  select(fields,'Cobrança',[['','Cobrança'],['recorrente','Recorrente'],['anual','Anual']],filters.plano,v=>{filters.plano=v;page=1;paint()})
  btn(fields,t('Limpar','Clear','Limpiar'),()=>{page=1;filters={};sort=0;dir=1;list()},'link')
  const status=aviso(root)
  const frame=add(root,'section',null,'roster')
  let pedido=0,foco=0
  async function paint(){
   const meu=++pedido
   frame.setAttribute('aria-busy','true');status.textContent=t('Carregando associados…','Loading members…','Cargando miembros…')
   let r
   try{r=await api.get('/api/diretoria/associadas'+G.consulta({...params(),ordenar:G.ORDEM[sort],direcao:dir>0?'asc':'desc',page,per_page:20}))}
   catch(erro){
    if(meu!==pedido)return
    frame.replaceChildren();frame.removeAttribute('aria-busy');status.textContent=''
    falha(frame,erro,paint);return
   }
   if(meu!==pedido||!frame.isConnected)return
   frame.replaceChildren();frame.removeAttribute('aria-busy')
   const total=r.meta?.total??r.data.length,pages=r.meta?.last_page||1
   status.textContent=total?total+(total===1?' associado encontrado.':' associados encontrados.')+(pages>1?' Página '+page+' de '+pages+'.':''):''
   const table=add(box(frame,'gridScroll'),'table'),header=add(add(table,'thead'),'tr'),body=add(table,'tbody')
   cols.forEach((c,i)=>{
    const th=add(header,'th')
    th.setAttribute('aria-sort',sort===i?dir===1?'ascending':'descending':'none')
    btn(th,c+(sort===i?dir===1?' ↑':' ↓':''),()=>{dir=sort===i?-dir:1;sort=i;page=1;paint()},'sort')
   })
   for(const m of r.data){
    const tr=add(body,'tr')
    const cell=i=>{const td=add(tr,'td');td.dataset.label=cols[i];return td}
    const open=()=>goto('associados/'+m.id)
    const b=btn(cell(0),'',open,'person')
    add(b,'span',initials(m.nome),'badge avatar')
    const text=add(b,'span',m.nome);add(text,'small','ASPIE · '+m.numeroFormatado)
    cell(1).textContent=m.modalidade?.nome||'—';selo(cell(2),m)
    const charge=cell(3);charge.textContent=cobranca(m)
    if(m.situacao==='suspensa')add(charge,'small','Acesso suspenso')
    cell(4).textContent=G.dataBr(m.venceEm);cell(5).textContent=[m.cidade,m.uf].filter(Boolean).join('/')||'—'
    tr.onclick=e=>{if(!e.target.closest('button'))open()}
   }
   if(!total)add(frame,'p',t('Nenhum associado encontrado. Ajuste os filtros para continuar.','No members found. Adjust the filters.','No se encontraron miembros. Ajusta los filtros.'),'empty')
   const foot=group(frame,'footbar')
   add(foot,'small',G.faixa(r.meta))
   const controls=group(foot)
   function move(by){page+=by;foco=by;paint();frame.scrollIntoView({block:'start'})}
   const prev=btn(controls,'‹',()=>move(-1));prev.disabled=page<=1;prev.ariaLabel='Página anterior'
   add(controls,'span',page+' / '+pages)
   const next=btn(controls,'›',()=>move(1));next.disabled=page>=pages;next.ariaLabel='Próxima página'
   // O botão clicado foi recriado: o foco volta para ele (ou para o outro, se ficou desabilitado).
   if(foco){const [a,b]=foco<0?[prev,next]:[next,prev];(a.disabled?b:a).focus();foco=0}
   if(exportar)exportar.disabled=!total
  }
  paint()
 }

 // ---------- Ficha ----------
 async function profile(id){
  root.replaceChildren()
  btn(root,'← '+title,()=>goto('associados'),'link')
  const status=aviso(root,'Carregando ficha…')
  try{
   const r=await api.get('/api/diretoria/associadas/'+id)
   if(naRota('associados/'+id))drawProfile(r.data)
  }catch(erro){
   if(!naRota('associados/'+id))return
   status.textContent='';falha(root,erro,()=>profile(id))
  }
 }
 function drawProfile(m,mensagem=''){
  // Resposta que chega depois de a pessoa ter saído da ficha não redesenha a tela.
  if(!naRota('associados/'+m.id))return
  root.replaceChildren()
  btn(root,'← '+title,()=>goto('associados'),'link')
  // A região de aviso nasce vazia e é preenchida depois, para o leitor de tela anunciar.
  const status=aviso(root,'')
  if(mensagem)setTimeout(()=>{status.textContent=mensagem},100)
  const ativa=m.situacao!=='cancelada'
  const top=group(root,'memberTop'),info=box(top,'identity')
  add(info,'div','Membro '+(m.modalidade?.nome||'')+' · Desde '+G.dataBr(m.desde),'label')
  add(info,'h2',m.nome,'headline')
  const chips=group(info);selo(chips,m);badge(chips,cobranca(m),4)
  if(m.cobrancaPausada)badge(chips,'Cobrança pausada',1)
  if(m.convitePendente)badge(chips,'Convite pendente',4)
  if(m.contaBloqueada)badge(chips,'Conta bloqueada',3)
  if(editaAssociados&&ativa){
   const controls=group(info)
   if(m.modalidade?.cobra!==false)btn(controls,'Estender vencimento',()=>change(m,'date'))
   btn(controls,'Trocar modalidade',()=>change(m,'type'))
   btn(controls,'Enviar convite de acesso',()=>invite(m))
   btn(controls,m.situacao==='suspensa'?'Reativar acesso':'Suspender acesso',()=>change(m,'access'),'pill danger')
  }
  const card=box(top,'card mini')
  card.append($('.card .wave').cloneNode(true))
  card.querySelector('path').id='profileSweep'
  card.querySelectorAll('use').forEach(el=>el.setAttribute('href','#profileSweep'))
  const line=group(card,'row'),logo=add(line,'img');logo.src='../assets/aspie.webp';logo.alt='ASPIE'
  selo(line,m)
  const center=box(card,'');add(center,'div','Membro '+(m.modalidade?.nome||''),'label');add(center,'h2',m.nome)
  add(card,'span','ASPIE  •  '+m.numeroFormatado)
  const abas=[[0,t('Dados','Details','Datos')],[1,t('Histórico','History','Historial')],[2,t('Observações','Notes','Notas')]]
  if(aspieSessao.podeVer(pessoa,'financeiro'))abas.push([3,t('Financeiro','Billing','Finanzas')])
  tabs(root,abas,section,i=>{section=i;drawProfile(m)})
  const layout=box(root,section===0?'duo':'')
  const area=add(layout,'section')
  if(section===0){
   const head=group(area,'row');add(head,'h2','Dados')
   if(editaAssociados&&ativa)btn(head,'Editar dados',()=>edit(m),'link')
   const email=m.email+(m.emailVerificado?'':' · não confirmado')+(m.emailPendente?' · troca pendente para '+m.emailPendente:'')
   ;[['CPF · protegido',documento(m)],['Apelido na plataforma',m.apelido||'—'],['E-mail',email],['Telefone',fone(m)],['Endereço',endereco(m.endereco)],['Especialidades',(m.especialidades||[]).join(', ')||'—'],['Aparece no diretório',m.aceiteDiretorio?'Sim':'Não']].forEach(([k,v])=>row(area,k,v))
   const fin=add(layout,'section')
   add(group(fin,'row'),'h2','Associação')
   ;[['Número','ASPIE · '+m.numeroFormatado],['Modalidade',m.modalidade?.nome||'—'],['Cobrança',cobranca(m)],['Vencimento',G.dataBr(m.venceEm)],['Situação',(G.SITUACOES[m.situacao]||m.situacao)+(m.suspensaPor?' · por '+m.suspensaPor:'')+(m.cobrancaPausada?' · cobrança pausada':'')]].forEach(([k,v])=>row(fin,k,v))
  }else if(section===1)historico(area,m)
  else if(section===3)cobrancas(area,m)
  else observacoes(area,m)
  return status
 }
 async function historico(area,m){
  add(area,'h2','Histórico')
  const status=aviso(area,'Carregando histórico…')
  try{
   const r=await api.get('/api/diretoria/associadas/'+m.id+'/historico')
   status.textContent=r.data.length?'':'Nenhuma alteração registrada.'
   for(const h of r.data){
    const linha=row(area,h.acao,[G.dataHora(h.quando),h.quem,h.motivo].filter(Boolean).join(' · '))
    if(h.antes||h.depois)add(linha.lastChild,'small','Antes · '+G.descrever(h.antes)+' → Depois · '+G.descrever(h.depois))
   }
   if(r.meta?.last_page>1)add(area,'small','Mostrando as '+r.data.length+' alterações mais recentes de '+r.meta.total+'.')
  }catch(erro){status.textContent='';falha(area,erro,()=>{area.replaceChildren();historico(area,m)})}
 }
 // Cobranças da associada (filtro memberId do financeiro), para quem vê o Financeiro.
 async function cobrancas(area,m){
  add(area,'h2','Financeiro')
  const status=aviso(area,'Carregando cobranças…')
  try{
   const r=await api.get('/api/diretoria/financeiro/cobrancas'+G.consulta({memberId:m.id,per_page:20}))
   status.textContent=r.data.length?'':'Nenhuma cobrança registrada.'
   for(const x of r.data)row(area,x.description,['Vencimento '+G.dataBr(x.due),G.reais(x.amount),x.statusName].join(' · '))
   if(r.meta?.last_page>1)add(area,'small','Mostrando as '+r.data.length+' cobranças mais recentes de '+r.meta.total+'.')
  }catch(erro){status.textContent='';falha(area,erro,()=>{area.replaceChildren();cobrancas(area,m)})}
 }
 async function observacoes(area,m){
  add(area,'h2','Observações da diretoria')
  if(editaAssociados&&m.situacao!=='cancelada'){
   const form=add(area,'form'),note=input(form,'Nova observação','textarea','',true,'texto');note.maxLength=2000
   submit(form,'Adicionar observação',async()=>{
    if(!note.value.trim())return 'Escreva uma observação.'
    await api.post('/api/diretoria/associadas/'+m.id+'/observacoes',{texto:note.value.trim()})
    area.replaceChildren();observacoes(area,m)
   })
  }
  const status=aviso(area,'Carregando observações…')
  try{
   const r=await api.get('/api/diretoria/associadas/'+m.id+'/observacoes')
   status.textContent=r.data.length?'':'Nenhuma observação registrada.'
   for(const n of r.data)row(area,[G.dataHora(n.quando),n.quem].filter(Boolean).join(' · '),n.texto)
  }catch(erro){status.textContent='';falha(area,erro)}
 }
 // Depois de uma ação: fecha o diálogo, redesenha a ficha com a resposta e atualiza os números do painel.
 // O foco vai para o nome na ficha redesenhada (o botão que abriu o diálogo não existe mais).
 function concluido(ficha,mensagem){
  modal.close();drawProfile(ficha,mensagem);atualizarPainel()
  const nome=root.querySelector('.identity h2');if(nome){nome.tabIndex=-1;nome.focus()}
 }
 function camposEndereco(form,e){
  const f={}
  for(const [k,label,max,req] of [['cep','CEP',fora(e)?10:9,false],['logradouro','Rua',150,false],['numero','Número',18,false],['complemento','Complemento (opcional)',120,false],['bairro','Bairro',120,false],['cidade','Cidade',120,false]]){
   f[k]=input(form,label,'text',e?.[k]||'',req,'endereco.'+k);f[k].maxLength=max
  }
  f.cep.inputMode='numeric';f.cep.autocomplete='postal-code'
  f.uf=campoSelect(form,'UF',[['',''],...G.UFS.map(u=>[u,u])],e?.uf||'','endereco.uf')
  return f
 }
 function edit(m){
  show('Editar dados')
  const form=add(content,'form')
  add(form,'small',m.nome+' · '+(m.cpf||''))
  const nome=input(form,'Nome completo','text',m.nome,true,'nome')
  const apelido=input(form,'Apelido','text',m.apelido,false,'apelido');apelido.maxLength=40
  const email=input(form,'E-mail','email',m.email,true,'email')
  const tel=input(form,'Telefone com DDD','tel',m.telefone,false,'telefone')
  add(form,'small','Endereço: preencha todos os campos ou deixe todos vazios para apagar.')
  const end=camposEndereco(form,m.endereco)
  const esp=input(form,'Especialidades (separe por vírgula)','text',(m.especialidades||[]).join(', '),false,'especialidades')
  const reason=input(form,'Motivo da alteração','textarea','',true,'motivo')
  add(form,'small','Trocar o e-mail encerra as sessões da pessoa e pede uma nova confirmação.')
  submit(form,'Salvar alterações',async()=>{
   if(!reason.value.trim())return 'Informe o motivo.'
   const dados={}
   if(nome.value.trim()!==m.nome)dados.nome=nome.value.trim()
   if(apelido.value.trim()!==(m.apelido||''))dados.apelido=apelido.value.trim()||null
   if(email.value.trim().toLowerCase()!==String(m.email).toLowerCase())dados.email=email.value.trim()
   const digitos=tel.value.replace(/\D/g,'')
   if(digitos!==(m.telefone||''))dados.telefone=digitos||null
   // shortcut: o país do endereço não muda por aqui (vem o gravado, padrão Brasil); trocar de país é pelo perfil da associada.
   const exterior=fora(m.endereco)
   const novo={cep:exterior?end.cep.value.trim():end.cep.value.replace(/\D/g,''),logradouro:end.logradouro.value.trim(),numero:end.numero.value.trim(),complemento:end.complemento.value.trim()||null,bairro:end.bairro.value.trim(),cidade:end.cidade.value.trim(),uf:exterior?'':end.uf.value}
   const vazio=Object.values(novo).every(v=>!v)
   const exigidos=exterior?['logradouro','numero','cidade']:['cep','logradouro','numero','bairro','cidade','uf']
   if(!vazio&&exigidos.some(k=>!novo[k]))return exterior?'Preencha rua, número e cidade, ou deixe o endereço todo vazio.':'Preencha CEP, rua, número, bairro, cidade e UF, ou deixe o endereço todo vazio.'
   const antigo=m.endereco?{cep:String(m.endereco.cep||''),logradouro:m.endereco.logradouro||'',numero:m.endereco.numero||'',complemento:m.endereco.complemento||null,bairro:m.endereco.bairro||'',cidade:m.endereco.cidade||'',uf:m.endereco.uf||''}:null
   if(vazio&&antigo)dados.endereco=null
   else if(!vazio&&JSON.stringify(novo)!==JSON.stringify(antigo))dados.endereco=exterior?{...novo,pais:m.endereco.pais,cep:novo.cep||null,bairro:novo.bairro||null,uf:null}:novo
   const lista=G.listaTexto(esp.value)
   if(JSON.stringify(lista)!==JSON.stringify(m.especialidades||[]))dados.especialidades=lista
   if(!Object.keys(dados).length)return 'Nenhuma alteração para salvar.'
   const r=await api.patch('/api/diretoria/associadas/'+m.id,{...dados,motivo:reason.value.trim()})
   concluido(r.data,'Dados atualizados.')
  })
  nome.focus()
 }
 async function change(m,op){
  const action={date:'Estender vencimento',type:'Trocar modalidade',access:m.situacao==='suspensa'?'Reativar acesso':'Suspender acesso'}[op]
  show(action);add(content,'p',m.nome)
  const form=add(content,'form')
  let due,kind,plano,pausar
  if(op==='date'){
   due=input(form,'Novo vencimento','date',m.venceEm||'',true,'venceEm')
   due.min=G.iso(new Date(Date.now()+864e5))
   add(form,'small','Vencimento atual · '+G.dataBr(m.venceEm))
  }
  if(op==='type'){
   const st=aviso(form,'Carregando modalidades…')
   let lista=[]
   try{lista=await carregarModalidades();st.textContent=''}catch(erro){st.textContent=erro.message}
   kind=campoSelect(form,'Nova modalidade',lista.filter(x=>x.slug!==m.modalidade?.slug).map(x=>[x.slug,x.nome]),'','modalidade')
   plano=campoSelect(form,'Cobrança',[['anual','Anual'],['recorrente','Recorrente']],m.plano||'anual','plano')
   due=input(form,'Vencimento','date',m.venceEm||'',false,'venceEm')
   const ajustar=()=>{const cobra=lista.find(x=>x.slug===kind.value)?.cobra!==false;plano.disabled=due.disabled=!cobra;due.required=cobra&&!m.venceEm}
   kind.onchange=ajustar;ajustar()
   add(form,'small','Modalidade sem cobrança fica sem vencimento.')
  }
  if(op==='access'&&m.situacao==='suspensa')add(form,'small','A situação volta pelo vencimento: em dia, carência ou vencida.'+(m.cobrancaPausada?' A cobrança, que estava pausada, volta a ser gerada.':''))
  if(op==='access'&&m.situacao!=='suspensa'){
   add(form,'small','A pessoa perde o acesso ao conteúdo exclusivo até ser reativada.')
   if(m.podePausarCobranca)pausar=escolha(form,'O que fazer com a cobrança?','pausarCobranca',[
    ['1','Pausar a cobrança','No recorrente, a assinatura para. No anual, a renovação em aberto é cancelada. Parcela já vencida continua devida.'],
    ['0','Manter a cobrança','Continua cobrando. Mesmo pagando, a associada continua suspensa até alguém reativar.']])
  }
  const reason=input(form,'Motivo','textarea','',true,'motivo')
  // Suspender confere a escolha por JS (novalidate), para o erro ir ao alerta ligado ao grupo.
  if(pausar)form.noValidate=true
  const erroForm=submit(form,'Confirmar',async()=>{
   const motivo=reason.value.trim()
   if(!motivo)return 'Informe o motivo.'
   let r
   if(op==='date')r=await api.post('/api/diretoria/associadas/'+m.id+'/vencimento',{venceEm:due.value,motivo})
   if(op==='type'){
    if(!kind.value)return 'Escolha a nova modalidade.'
    r=await api.post('/api/diretoria/associadas/'+m.id+'/modalidade',{modalidade:kind.value,motivo,...(plano.disabled?{}:{plano:plano.value}),...(!due.disabled&&due.value?{venceEm:due.value}:{})})
   }
   if(op==='access'){
    const reativando=m.situacao==='suspensa',marcado=pausar?.find(x=>x.checked)
    if(pausar&&!marcado){for(const x of pausar)x.setAttribute('aria-invalid','true');pausar[0].focus();return 'Escolha o que fazer com a cobrança.'}
    try{r=await api.post('/api/diretoria/associadas/'+m.id+'/'+(reativando?'reativar':'suspender'),G.corpoSuspender(reativando,motivo,marcado&&marcado.value==='1'))}
    catch(erro){const texto=G.falhaAcesso(erro,reativando,m.cobrancaPausada);if(texto)return texto;throw erro}
    return concluido(r.data,G.mensagemAcesso(action,r.pendencias??r.data?.pendencias))
   }
   concluido(r.data,action+': feito.')
  })
  if(pausar){
   erroForm.id='erro-acesso'
   pausar[0].closest('fieldset').setAttribute('aria-describedby','erro-acesso')
   for(const x of pausar)x.onchange=()=>{for(const y of pausar)y.removeAttribute('aria-invalid')}
  }
 }
 function invite(m){
  show('Convite de acesso')
  add(content,'p','Enviar para '+m.email+' um link de uso único, válido por 7 dias, para criar a senha. O link anterior deixa de valer.')
  const form=add(content,'form')
  submit(form,'Enviar convite',async()=>{
   const r=await api.post('/api/diretoria/associadas/'+m.id+'/convite')
   modal.close();drawProfile({...m,convitePendente:true},r?.message||'Convite enviado.')
  })
 }
 // Mostra o documento da solicitação na janela do painel. O link assinado vale 10 minutos: busca um novo a cada abertura.
 async function verDocumento(solicitacao,id,mensagem=''){
  show('Documento')
  modal.classList.add('docView')
  // Esvazia ao fechar: o documento (dado pessoal) não fica carregado na página.
  modal.addEventListener('close',()=>{modal.classList.remove('docView');if(visor.isConnected)content.replaceChildren()},{once:true})
  const visor=box(content,'docBox'),st=aviso(visor,'Carregando o documento…')
  let arquivo
  try{arquivo=(await api.get('/api/diretoria/solicitacoes/'+solicitacao)).data.documentos?.find(x=>x.id===id)?.arquivo}
  catch(erro){if(visor.isConnected){st.remove();falha(visor,erro,()=>verDocumento(solicitacao,id))}return}
  if(!visor.isConnected)return
  const href=G.linkSeguro(arquivo?.url,location.origin)
  if(!href){st.textContent='O documento não está mais disponível.';return}
  const nome=arquivo.nome||'Documento',carregadoEm=Date.now()
  $('#title').textContent=nome
  st.textContent=mensagem
  if(String(arquivo.mime).startsWith('image/')){
   const img=add(visor,'img');img.alt='Documento enviado: '+nome
   img.onerror=()=>{img.remove();st.textContent='Não foi possível mostrar a imagem aqui. Abra em nova aba.'}
   img.src=href
  }else{
   const frame=add(visor,'iframe');frame.title='Documento enviado: '+nome;frame.src=href
  }
  // Celular costuma não mostrar PDF dentro da página: a nova aba continua disponível.
  const a=add(visor,'a','Abrir em nova aba','pill');a.href=href;a.target='_blank';a.rel='noopener noreferrer'
  a.setAttribute('aria-label','Abrir em nova aba: '+nome)
  if(mensagem)a.focus()
  // Clique do meio e menu de contexto também abririam o link vencido.
  a.onclick=a.onauxclick=a.oncontextmenu=e=>{
   if(Date.now()-carregadoEm<=9*60e3)return
   e.preventDefault();verDocumento(solicitacao,id,'O link do documento foi renovado. Abra de novo.')
  }
 }
 async function create(){
  show('Novo associado')
  modal.classList.add('newMember')
  const form=add(content,'form')
  const nome=input(form,'Nome completo','text','',true,'nome')
  // Estrangeira (D21): sem CPF, telefone com o código do país; o Financeiro cobra só no cartão.
  const estr=add(add(form,'label','Estrangeira, sem CPF','check'),'input');estr.type='checkbox';estr.name='estrangeira'
  estr.parentElement.prepend(estr)
  const cpf=input(form,'CPF','text','',true,'cpf');cpf.inputMode='numeric';cpf.maxLength=14
  const tel=input(form,'Telefone com DDD','tel','',false,'telefone'),email=input(form,'E-mail','email','',true,'email')
  estr.onchange=()=>{
   cpf.disabled=estr.checked;cpf.required=!estr.checked;if(estr.checked)cpf.value=''
   tel.parentElement.firstChild.textContent=estr.checked?'Telefone com o código do país':'Telefone com DDD'
   uf.disabled=estr.checked;if(estr.checked)uf.value=''
  }
  const cidade=input(form,'Cidade','text','',false,'cidade'),uf=campoSelect(form,'UF',[['',''],...G.UFS.map(u=>[u,u])],'','uf')
  const esp=input(form,'Especialidades (separe por vírgula)','text','',false,'especialidades')
  const kind=campoSelect(form,'Modalidade',[],'','modalidade')
  const plan=campoSelect(form,'Cobrança',[['anual','Anual'],['recorrente','Recorrente']],'anual','plano')
  const due=input(form,'Vencimento','date',G.iso(new Date(Date.now()+365*864e5)),true,'venceEm')
  const conv=add(add(form,'label','Enviar convite de acesso por e-mail','check'),'input');conv.type='checkbox';conv.checked=true;conv.name='enviarConvite'
  conv.parentElement.prepend(conv)
  let lista=[]
  const ajustar=()=>{const cobra=lista.find(x=>x.slug===kind.value)?.cobra!==false;plan.disabled=due.disabled=!cobra;due.required=cobra}
  kind.onchange=ajustar
  const error=submit(form,'Salvar associado',async()=>{
   if(!kind.value)return 'Escolha a modalidade.'
   const dados={nome:nome.value.trim(),email:email.value.trim(),...(estr.checked?{estrangeira:true}:{cpf:cpf.value}),modalidade:kind.value,enviarConvite:conv.checked}
   if(!plan.disabled){dados.plano=plan.value;dados.venceEm=due.value}
   if(tel.value.trim())dados.telefone=tel.value.replace(/\D/g,'')
   if(cidade.value.trim())dados.cidade=cidade.value.trim()
   if(uf.value)dados.uf=uf.value
   const e=G.listaTexto(esp.value);if(e.length)dados.especialidades=e
   const r=await api.post('/api/diretoria/associadas',dados)
   atualizarPainel();goto('associados/'+r.data.id)
  })
  nome.focus()
  try{
   lista=await carregarModalidades()
   for(const m of lista){const o=add(kind,'option',m.nome);o.value=m.slug}
   ajustar()
  }catch(erro){error.textContent=erro.message}
 }

 // ---------- Importar e exportar ----------
 const headings=['Nome','E-mail','CPF','Telefone','Modalidade','Cidade/UF','Especialidade','Cobrança','Vencimento']
 function download(rows,name){
  const escape=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
  const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(escape).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})
  const a=document.createElement('a');a.download=name+'.csv';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 async function exportCSV(b,status){
  b.disabled=true;status.textContent='Preparando o arquivo…'
  try{await G.baixar('/api/diretoria/associadas/exportar'+G.consulta(params()),'associadas-aspie.csv');status.textContent='Arquivo baixado.'}
  catch(erro){status.textContent=erro.message}
  finally{b.disabled=false}
 }
 function importCSV(){
  show('Importar associados')
  add(content,'p','Use o modelo: até 2 MB e 1.000 linhas, vencimento em DD/MM/AAAA. Nada é gravado antes da sua confirmação, e quem já tem cadastro (mesmo CPF ou e-mail) é ignorado.')
  btn(content,'Baixar modelo CSV',()=>download([headings,['Nome Exemplo','nome@example.com','00000000191','41900000000','Efetivo','Curitiba/PR','Estilo pessoal','Anual','20/08/2027']],'ASPIE-modelo'))
  const file=input(content,'Arquivo CSV','file','',true,'arquivo');file.accept='.csv,.txt,text/csv'
  const conv=add(add(content,'label','Enviar convite de acesso para as novas associadas','check'),'input');conv.type='checkbox';conv.checked=true
  conv.parentElement.prepend(conv)
  const preview=box(content,'');preview.setAttribute('aria-live','polite')
  async function enviar(confirmar){
   const f=file.files[0];if(!f)return
   preview.replaceChildren();preview.setAttribute('aria-busy','true')
   const st=add(preview,'p',confirmar?'Importando…':'Conferindo o arquivo…')
   const fd=new FormData()
   fd.append('arquivo',f);fd.append('confirmar',confirmar?'1':'0');fd.append('enviarConvites',conv.checked?'1':'0')
   let r,relatorio
   try{r=await api.upload('/api/diretoria/associadas/importar',fd);relatorio=r.data}
   catch(erro){relatorio=erro.corpo?.relatorio;st.textContent=erro.message;st.className='error';if(!relatorio){preview.removeAttribute('aria-busy');return}}
   preview.removeAttribute('aria-busy')
   if(confirmar&&r){
    st.textContent=r.data.importadas+' associados importados.'
    filters={};sort=0;dir=1;page=1;atualizarPainel()
    btn(preview,'Ver a lista',()=>{modal.close();goto('associados')},'primary')
    return
   }
   const erros=G.errosImportacao(relatorio)
   if(r)st.textContent=relatorio.total+' linhas · '+relatorio.novas+' novas · '+relatorio.existentes.length+' já cadastradas · '+erros.length+' com erro'
   if(relatorio.existentes?.length)add(preview,'small','Já cadastradas (ignoradas): linhas '+relatorio.existentes.join(', '))
   for(const e of relatorio.erros||[])row(preview,'Linha '+e.linha,(e.mensagens||[]).join(' '))
   if(!erros.length&&relatorio.novas)btn(preview,'Confirmar importação de '+relatorio.novas,()=>enviar(true),'primary')
   else if(erros.length)add(preview,'p','Corrija as linhas com erro e envie o arquivo de novo.','error')
  }
  file.onchange=()=>enviar(false)
 }

 // ---------- Solicitações ----------
 const etapas=Object.entries(G.ETAPAS)
 // Decisões enviadas e ainda sem resposta: a solicitação sai da lista na hora e o resultado chega num aviso no rodapé,
 // em qualquer tela do painel. O servidor pode demorar porque cria ou estorna a cobrança no Asaas.
 const emCurso=new Set()
 let recarregarSolicitacoes=()=>{}
 const avisos=add(document.body,'div',null,'avisos'),andamento=box(avisos,''),falhas=box(avisos,'')
 andamento.setAttribute('role','status');falhas.setAttribute('role','alert')
 for(const r of [andamento,falhas])r.setAttribute('aria-atomic','false')
 addEventListener('beforeunload',e=>{if(avisos.querySelector('.avisoDecisao:not(.feito)'))e.preventDefault()})
 async function registrarDecisao(d,acao,titulo,corpo){
  if(emCurso.has(d.id))return
  emCurso.add(d.id)
  const el=box(andamento,'avisoDecisao'),texto=add(el,'p',d.nome+' · '+titulo+': registrando…')
  let erro
  try{await api.post('/api/diretoria/solicitacoes/'+d.id+'/'+acao,corpo)}
  catch(e){erro=e}
  emCurso.delete(d.id)
  atualizarPainel();recarregarSolicitacoes()
  // Com uma janela aberta, o rodapé fica fora do alcance do teclado e do leitor de tela: o resultado espera ela fechar.
  // Consulta em vez de ouvir 'close': a janela que sai junto com a tela dela não dispara o evento.
  while(document.querySelector('dialog:modal'))await new Promise(ok=>setTimeout(ok,300))
  const fechar=()=>{
   const tinhaFoco=el.contains(document.activeElement);el.remove()
   if(tinhaFoco){const m=$('main');m.tabIndex=-1;m.focus({preventScroll:true})}
  }
  if(!erro){el.classList.add('feito');texto.textContent=d.nome+' · '+titulo+': decisão registrada.';setTimeout(fechar,8000);return}
  // O erro fica até a pessoa agir: ela pode já estar em outra solicitação ou em outra tela.
  el.classList.add('erro')
  // 409 depois de uma resposta perdida pode ser a própria decisão, que já tinha sido gravada.
  texto.textContent=d.nome+' · '+titulo+': '+(erro.status===409?'esta solicitação já mudou de etapa, por esta decisão ou por outra pessoa. Confira antes de decidir de novo.':'a decisão não foi confirmada. '+erro.message)
  const acoes=group(el)
  if(!erro.status||erro.status>=500)btn(acoes,'Tentar de novo',()=>{fechar();registrarDecisao(d,acao,titulo,corpo)})
  btn(acoes,'Ver solicitações',()=>{fechar();corrected=false;stage=acao==='conferir'?acao:d.etapa;query='';selected=d.id;goto('solicitacoes')})
  btn(acoes,'Fechar',fechar,'link')
  falhas.append(el)
 }
 function review(){
  root.replaceChildren()
  const tools=heading(t('Entrada de associados','Member onboarding','Ingreso de miembros'),requestsTitle)
  search(tools,'Nome ou CPF completo',query,v=>{query=v;selected=null;carregar()})
  const tabbar=box(root,'')
  const status=aviso(root)
  const body=box(root,'review')
  function desenharAbas(contagens){
   tabbar.replaceChildren()
   const bar=tabs(tabbar,etapas.map(([e,l])=>[e,contagens?l+' · '+(contagens[e]||0):l]),stage,e=>{stage=e;selected=null;corrected=false;desenharAbas(contagens);carregar()})
   if(corrected)btn(bar,'Somente corrigidos ×',()=>{corrected=false;desenharAbas(contagens);carregar()},'pill')
  }
  desenharAbas(null)
  let pedido=0
  // Depois de uma decisão em segundo plano, atualiza a lista, menos quando a pessoa está no meio de outra solicitação.
  const ocupada=()=>modal.open||[body,tabbar].some(x=>x.contains(document.activeElement))||body.querySelector('input:checked')||[...body.querySelectorAll('textarea')].some(x=>x.value)
  recarregarSolicitacoes=()=>{if(body.isConnected&&!ocupada())carregar(!body.hasAttribute('aria-busy'))}
  // discreta: a tela atual fica até a resposta chegar, e continua se a pessoa começou algo nesse meio-tempo ou se der erro.
  async function carregar(discreta=false){
   const meu=++pedido,ocultas=new Set(emCurso)
   if(!discreta){body.setAttribute('aria-busy','true');status.textContent='Carregando solicitações…'}
   let r
   try{r=await api.get('/api/diretoria/solicitacoes'+G.consulta({etapa:stage==='conferir'?'':stage,conferir:stage==='conferir',corrigidos:corrected,busca:query,per_page:100}))}
   catch(erro){if(meu!==pedido||discreta)return;body.replaceChildren();body.removeAttribute('aria-busy');status.textContent='';falha(body,erro,()=>carregar());return}
   if(meu!==pedido||!body.isConnected||discreta&&ocupada())return
   body.replaceChildren();body.removeAttribute('aria-busy')
   // A resposta pode ter saído antes de o servidor gravar a decisão: a solicitação decidida não volta para a lista.
   const rows=r.data.filter(x=>!ocultas.has(x.id)&&!emCurso.has(x.id)),tiradas=r.data.length-rows.length
   if(tiradas&&r.contagens?.[stage])r.contagens[stage]-=tiradas
   if(tiradas&&r.meta?.total)r.meta.total-=tiradas
   desenharAbas(r.contagens)
   status.textContent=rows.length?rows.length+(rows.length===1?' solicitação.':' solicitações.')+(r.meta?.total>rows.length?' Mostrando as '+rows.length+' mais antigas de '+r.meta.total+'.':''):''
   if(!rows.length){add(body,'section','Nenhuma solicitação nesta seleção.','empty');return}
   const active=rows.find(x=>x.id===selected)||rows[0];selected=active.id
   const rail=box(body,'rail')
   const area=add(body,'section')
   for(const s of rows){
    const el=btn(rail,'',()=>{selected=s.id;rail.querySelectorAll('.request').forEach(b=>b.setAttribute('aria-pressed',b===el));detalhe(area,s,rows)},'request')
    el.setAttribute('aria-pressed',s===active)
    add(el,'span',initials(s.nome),'badge avatar')
    const text=box(el,'');add(text,'b',s.nome);add(text,'small',(s.modalidade?.nome||'')+(s.corrigido?' · Corrigido':'')+(s.pago?' · Pago':''))
    add(el,'small',G.dataBr(s.desde).slice(0,5))
   }
   detalhe(area,active,rows)
  }
  let pedidoDetalhe=0
  async function detalhe(area,resumo,rows){
   // Só o último pedido desenha: clicar na solicitação que já está abrindo não apaga o que a pessoa começou a preencher.
   const meu=++pedidoDetalhe
   area.replaceChildren();area.setAttribute('aria-busy','true')
   const st=aviso(area,'Carregando '+resumo.nome+'…')
   let d
   try{
    d=(await api.get('/api/diretoria/solicitacoes/'+resumo.id)).data
   }catch(erro){if(meu!==pedidoDetalhe||selected!==resumo.id)return;area.removeAttribute('aria-busy');st.textContent='';falha(area,erro,()=>detalhe(area,resumo,rows));return}
   if(meu!==pedidoDetalhe||selected!==resumo.id||!area.isConnected)return
   area.replaceChildren();area.removeAttribute('aria-busy')
   const carregadoEm=Date.now()
   const head=group(area,'row')
   const left=box(head,'');add(left,'div','Membro '+(d.modalidade?.nome||''),'label');add(left,'h2',d.nome)
   badge(head,d.conferirPerfil?'Conferir perfil':G.ETAPAS[d.etapa]||G.PASSOS[d.etapa]||d.etapa,d.conferirPerfil?1:{analise:1,correcao:2,recusada:3,aprovada:0}[d.etapa]??4)
   const steps=group(area,'steps')
   const progress={analise:1,correcao:1,pagamento:2,recusada:1,aprovada:3}[d.etapa]??0
   ;['Cadastro enviado',d.etapa==='recusada'?'Recusada':d.etapa==='correcao'?'Correção':'Análise','Pagamento','Acesso'].forEach((s,k)=>add(steps,'span',s,k<progress?'done':k===progress?(d.etapa==='recusada'?'rejected':d.etapa==='aprovada'?'done':'current'):''))
   const split=box(area,'evidence'),proof=box(split,'proof')
   const docs=d.documentos||[]
   if(!docs.length)add(proof,'p','Nenhum documento enviado. A modalidade pode dispensar anexo.')
   for(const doc of docs){
    add(proof,'div','ASPIE','wordmark')
    add(proof,'strong',doc.tipo?.nome||'Documento')
    add(proof,'small',(G.DOCUMENTO[doc.situacao]||doc.situacao)+(doc.enviadoEm?' · enviado em '+G.dataHora(doc.enviadoEm):''))
    for(const mot of doc.motivos||[])add(proof,'small',mot)
    if(G.linkSeguro(doc.arquivo?.url,location.origin)){
     btn(proof,'Ver documento',()=>verDocumento(d.id,doc.id),'pill').setAttribute('aria-label','Ver documento '+(doc.arquivo.nome||''))
    }
   }
   const right=box(split,'contact')
   // D21: sem CPF, conta repetida só aparece pelo nome.
   const repetida=d.contasMesmoNome?' · '+d.contasMesmoNome+(d.contasMesmoNome>1?' outras contas':' outra conta')+' com o mesmo nome: confira se não é a mesma pessoa':''
   for(const v of [d.estrangeira?documento(d)+repetida:'CPF '+(d.cpf||'—'),fone(d),d.email+(d.emailConfirmado?'':' · e-mail não confirmado'),endereco(d.endereco)])add(right,'div',v)
   if(d.cupom)add(right,'div','Cupom '+d.cupom)
   add(right,'div',d.pagamento?'Pago em '+G.dataHora(d.pagamento.pagoEm)+(d.pagamento.pagoAte?' · válido até '+G.dataBr(d.pagamento.pagoAte):''):'Sem pagamento')
   if(d.motivo)add(right,'p','Motivo: '+d.motivo)
   const passos=Object.entries(d.historico||{}).sort((a,b)=>a[1].localeCompare(b[1]))
   if(passos.length){add(right,'h3','Histórico');for(const [k,v] of passos)add(right,'small',(G.PASSOS[k]||k)+' · '+G.dataHora(v))}
   const controls=group(area,'bar decisions')
   const next=()=>{const j=rows.findIndex(x=>x.id===d.id);selected=rows[(j+1)%rows.length].id;carregar()}
   const aberta=!['aprovada','recusada'].includes(d.etapa)
   if(!editaSolicitacoes){if(aberta)add(right,'small','Seu cargo pode ver as solicitações, mas não decidir.')}
   else if(aberta){
    let boxes=[]
    if(d.etapa==='analise'){
     add(right,'h3','Conferir')
     boxes=(d.checklist||[]).map(label=>{
      const wrap=add(right,'label',null,'check'),el=add(wrap,'input');el.type='checkbox';add(wrap,'span',label);return el
     })
    }
    const msg=input(right,d.etapa==='analise'?'Motivo da correção ou recusa':'Motivo da recusa','textarea','',false,'motivo')
    const error=add(right,'small','','error');error.setAttribute('role','alert')
    const cobra=d.modalidade?.cobra
    function decide(acao){
     error.textContent=''
     if(acao!=='aprovar'&&msg.value.trim().length<3){error.textContent='Informe o motivo (3 caracteres ou mais) antes de continuar.';msg.focus();return}
     const titulo={aprovar:G.rotuloAprovar(d,cobra),correcao:'Pedir correção',recusar:'Recusar'}[acao]
     show(titulo+' · '+d.nome)
     add(content,'p',acao==='aprovar'?(cobra&&!d.pago?'A solicitação vai para o pagamento e a cobrança é gerada. Ela entra na plataforma assim que pagar, sem nova aprovação.':'A associada é criada em dia e recebe o número de associada.'):msg.value.trim())
     add(content,'small','A solicitante recebe um aviso por e-mail.')
     const form=add(content,'form')
     let estornar
     if(acao==='recusar'&&d.pago){
      const fs=add(form,'fieldset');add(fs,'legend','A solicitação já foi paga. Estornar o pagamento?')
      estornar=['Sim, estornar','Não estornar'].map((s,k)=>{const l=add(fs,'label',null,'check'),r=add(l,'input');r.type='radio';r.name='estornar';r.value=k?'0':'1';r.required=true;add(l,'span',s);return r})
     }
     submit(form,'Confirmar decisão',async()=>{
      const corpo=acao==='aprovar'?undefined:{motivo:msg.value.trim()}
      if(estornar){const marcado=estornar.find(r=>r.checked);if(!marcado)return 'Escolha se o pagamento será estornado.';corpo.estornar=marcado.value==='1'}
      if(emCurso.has(d.id))return 'Já existe uma decisão em andamento para esta solicitação.'
      registrarDecisao(d,acao,titulo,corpo)
      // A lista antiga sai já: enquanto a nova carrega, não dá para decidir a mesma solicitação de novo.
      modal.close();selected=null;body.replaceChildren()
      const h=root.querySelector('.headline');h.tabIndex=-1;h.focus()
      carregar()
     })
    }
    if(d.etapa==='analise'){
     const approve=btn(controls,G.rotuloAprovar(d,cobra),()=>decide('aprovar'),'solid')
     const update=()=>approve.disabled=boxes.some(x=>!x.checked)
     boxes.forEach(x=>x.onchange=update);update()
     if(docs.length)btn(controls,'Pedir correção',()=>decide('correcao'))
    }
    btn(controls,'Recusar',()=>decide('recusar'),'pill danger')
   }
   if(d.conferirPerfil){
    add(right,'p','Ela pagou e já tem acesso. Os documentos passaram só pela conferência automática ou não eram exigidos.')
    if(editaSolicitacoes){
     add(right,'small','Se algo estiver errado, suspenda o acesso na ficha da associada.')
     btn(controls,'Perfil conferido',()=>{
      if(emCurso.has(d.id))return
      registrarDecisao(d,'conferir','Perfil conferido')
      selected=null;body.replaceChildren()
      const h=root.querySelector('.headline');h.tabIndex=-1;h.focus()
      carregar()
     },'solid')
    }
   }
   if(d.associadaId&&aspieSessao.podeVer(pessoa,'associados'))btn(controls,'Abrir ficha da associada',()=>{goto('associados/'+d.associadaId);const m=$('main');m.tabIndex=-1;m.focus({preventScroll:true})})
   if(rows.length>1)btn(controls,'Próxima →',next,'link')
  }
  carregar()
 }
 route()
 // members fica vazio: as telas que ainda leem a lista local (aulas, financeiro, calendário) passam a buscar na API.
 return {members:[],create,list:()=>{filters={};page=1;sort=0;dir=1;goto('associados')},requests:i=>{stage='analise';corrected=!!i;selected=null;query='';goto('solicitacoes')}}
}
