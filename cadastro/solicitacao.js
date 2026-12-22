// Página do cadastro: sem login mostra o formulário (login/forms.js); com login mostra o acompanhamento da
// solicitação (GET /api/cadastro/minha-solicitacao): etapas, envio dos documentos, correção, pagamento e decisão.
const aspieSolicitacao=(()=>{
 const reais=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 const ETAPAS={
  email_pendente:['Confirme seu e-mail','Abra o link que enviamos para o seu e-mail. Se não chegou, confira o spam ou peça um novo.'],
  documentos:['Envie seus documentos','Envie cada documento abaixo em PDF, JPG ou PNG, com até 10 MB.'],
  validando:['Estamos conferindo seus documentos','Isso leva de alguns segundos a 1 minuto. A página se atualiza sozinha.'],
  correcao:['Correção pedida','Reenvie os documentos indicados abaixo.'],
  pagamento:['Falta o pagamento','Conclua o pagamento na página segura do Asaas. Depois, volte aqui e atualize a situação.'],
  analise:['Aguardando a diretoria','A diretoria da ASPIE vai analisar sua solicitação. Você recebe um e-mail com a decisão.'],
  aprovada:['Associação aprovada','Boas-vindas à ASPIE! Entre de novo para acessar a plataforma.'],
  recusada:['Solicitação recusada','A diretoria da ASPIE recusou sua solicitação.']
 }
 function etapaInfo(s){
  const [titulo,texto]=ETAPAS[s?.etapa]||['Sua solicitação','']
  if(s?.etapa==='analise'&&s.pago)return {titulo,texto:'Pagamento confirmado. '+texto}
  return {titulo,texto}
 }
 const SITUACOES={pendente:'Na fila de conferência',aprovado:'Aprovado',reprovado:'Recusado',analise_manual:'Em análise pela diretoria',correcao:'Reenvio pedido pela diretoria',substituido:'Substituído'}
 const situacaoDoc=item=>item?.documento?SITUACOES[item.documento.situacao]||item.documento.situacao:'Ainda não enviado'
 // Em "documentos" pode enviar ou trocar qualquer um; em "correcao", só os recusados ou com reenvio pedido.
 function podeEnviar(etapa,item){
  if(etapa==='documentos')return true
  if(etapa!=='correcao')return false
  return !item?.documento||['reprovado','correcao'].includes(item.documento.situacao)
 }
 // Link vindo da API: só https ou o próprio site.
 function urlSegura(valor,origem){
  try{
   const u=new URL(String(valor))
   return u.protocol==='https:'||u.origin===origem?u.href:null
  }catch{return null}
 }
 function valorTexto(s){
  const v=s?.valor
  if(!s?.modalidade?.cobra||!v)return ''
  const cupom=v.cupom?' (com o cupom '+v.cupom+')':''
  return s.plano==='recorrente'?'Primeira parcela: '+reais(v.mensal)+cupom+'. As outras 11 seguem o valor da modalidade.':'Anuidade: '+reais(v.anual)+cupom+'.'
 }
 // Passos da linha do tempo. Pagamento pode vir antes ou depois da análise (análise manual), então segue o "pago".
 function passos(s){
  if(!s||s.etapa==='recusada')return []
  const nomes={email:'Confirmar e-mail',documentos:'Documentos',pagamento:'Pagamento',analise:'Análise da diretoria',aprovada:'Aprovação'}
  const lista=['email',s.documentosExigidos?.length?'documentos':null,s.modalidade?.cobra?'pagamento':null,'analise','aprovada'].filter(Boolean)
  const passo={email_pendente:'email',documentos:'documentos',validando:'documentos',correcao:'documentos',pagamento:'pagamento',analise:'analise',aprovada:'aprovada'}[s.etapa]
  const atual=lista.indexOf(passo)
  return lista.map((id,i)=>{
   let estado=i<atual?'feito':i===atual?'atual':'falta'
   if(id==='pagamento'&&s.etapa!=='pagamento')estado=s.pago?'feito':'falta'
   if(id==='aprovada'&&s.etapa==='aprovada')estado='feito'
   return {id,nome:nomes[id],estado}
  })
 }
 const MAX_BYTES=10*1024*1024
 const arquivoAceito=f=>!!f&&f.size<=MAX_BYTES&&['application/pdf','image/jpeg','image/png'].includes(f.type)
 const publico={etapaInfo,situacaoDoc,podeEnviar,urlSegura,valorTexto,passos,arquivoAceito}
 if(typeof document!=='object')return publico

 const $=s=>document.querySelector(s)
 const caixa=$('#request'),carregando=$('#carregando'),h1=$('h1')
 const URL_MINHA='/api/cadastro/minha-solicitacao'
 let espera=null,tentativas=0
 const el=(tag,props={},...filhos)=>{const e=Object.assign(document.createElement(tag),props);e.append(...filhos);return e}
 const status=el('p',{id:'requestStatus',className:'hint'})
 status.setAttribute('role','status')
 function dizer(texto,ok=false){status.textContent=texto;status.classList.toggle('ok',ok)}
 function botao(texto,acao,classe='link'){
  const b=el('button',{type:'button',className:classe,textContent:texto})
  b.onclick=async()=>{
   b.disabled=true
   try{await acao()}catch(erro){dizer(erro.message)}finally{b.disabled=false}
  }
  return b
 }

 function documento(s,item){
  const li=el('li',{className:'doc'},el('strong',{textContent:item.nome}),el('span',{className:'situacao situacao-'+(item.documento?.situacao||'falta'),textContent:situacaoDoc(item)}))
  const motivos=item.documento?.motivos||[]
  // Só os motivos do validador que recusou; em "correcao" o motivo é o da diretoria, mostrado acima.
  if(motivos.length&&item.documento.situacao==='reprovado')li.append(el('ul',{className:'motivos'},...motivos.map(m=>el('li',{textContent:m}))))
  const ver=urlSegura(item.documento?.arquivo?.url,location.origin)
  if(ver){
   const a=el('a',{href:ver,target:'_blank',rel:'noopener',textContent:'Ver arquivo enviado ('+item.documento.arquivo.nome+')'})
   li.append(el('p',{className:'hint'},a))
  }
  if(podeEnviar(s.etapa,item)){
   const id='doc-'+item.slug
   const input=el('input',{type:'file',id,accept:'.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'})
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
   svg.innerHTML='<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>'
   const rotulo=el('label',{htmlFor:id,textContent:(item.documento?'Enviar outro arquivo':'Escolher arquivo')+' (PDF, JPG ou PNG, até 10 MB)'})
   input.onchange=()=>enviar(item,input)
   li.append(el('div',{className:'upload'},input,svg,rotulo))
  }
  return li
 }

 async function enviar(item,input){
  const arquivo=input.files[0]
  if(!arquivo)return
  if(!arquivoAceito(arquivo)){input.value='';input.setAttribute('aria-invalid','true');dizer('Envie um arquivo PDF, JPG ou PNG com até 10 MB.');return}
  const dados=new FormData()
  dados.append('tipo',item.slug)
  dados.append('arquivo',arquivo)
  input.disabled=true
  dizer('Enviando '+item.nome+'…')
  try{
   const r=await aspieApi.upload(URL_MINHA+'/documentos',dados)
   mostrar(r.solicitacao).focus()
   dizer('Documento enviado.',true)
  }catch(erro){
   input.disabled=false
   input.value=''
   input.setAttribute('aria-invalid','true')
   dizer(erro.message)
   // 409: a etapa mudou (ex.: a diretoria decidiu). Recarrega para mostrar a situação real.
   if(erro.status===409)carregar()
  }
 }

 async function pagar(){
  let r
  try{r=await aspieApi.post(URL_MINHA+'/pagamento')}
  catch(erro){
   if(erro.status===409){carregar();throw erro}
   if(erro.status===503)throw new Error('O pagamento está temporariamente indisponível. Tente de novo em alguns minutos.')
   throw erro
  }
  const url=urlSegura(r?.data?.pagamentoUrl,location.origin)
  if(!url)throw new Error('O link de pagamento não está disponível agora. Tente de novo em alguns minutos.')
  location.assign(url)
 }

 function mostrar(s){
  clearTimeout(espera)
  const info=etapaInfo(s)
  h1.textContent='Sua solicitação'
  document.title='Sua solicitação | ASPIE'
  $('.lead').textContent='Modalidade '+s.modalidade.nome+'. Cada passo fica salvo: você pode sair e voltar depois.'
  const titulo=el('h2',{tabIndex:-1,textContent:info.titulo})
  const partes=[]
  const linha=passos(s)
  if(linha.length)partes.push(el('ol',{className:'passos'},...linha.map(p=>{
   const li=el('li',{className:p.estado,textContent:p.nome})
   if(p.estado==='atual')li.setAttribute('aria-current','step')
   li.append(el('span',{className:'sr-only',textContent:p.estado==='feito'?' (concluído)':p.estado==='atual'?' (etapa atual)':''}))
   return li
  })))
  partes.push(titulo,el('p',{textContent:info.texto}))
  if(s.motivo)partes.push(el('p',{className:'motivo'},el('strong',{textContent:'Motivo: '}),s.motivo))
  if(s.documentosExigidos?.length&&!['email_pendente','aprovada','recusada'].includes(s.etapa))
   partes.push(el('ul',{className:'docs'},...s.documentosExigidos.map(item=>documento(s,item))))
  const valor=valorTexto(s)
  if(valor&&['pagamento','analise','validando','documentos','correcao'].includes(s.etapa)&&!s.pago)partes.push(el('p',{className:'hint',textContent:valor}))
  const acoes=el('div',{className:'acoes'})
  if(s.etapa==='email_pendente')acoes.append(botao('Reenviar e-mail de confirmação',async()=>dizer((await aspieApi.post('/api/auth/verificar-email/reenviar')).message,true),'submit'))
  if(s.etapa==='pagamento'){
   const url=urlSegura(s.pagamentoUrl,location.origin)
   acoes.append(url?el('a',{className:'submit button-link',href:url,rel:'noopener',textContent:'Pagar agora'}):botao('Ir para o pagamento',pagar,'submit'))
  }
  if(s.etapa==='aprovada')acoes.append(el('a',{className:'submit button-link',href:'../login/',textContent:'Entrar na plataforma'}))
  if(!['aprovada','recusada'].includes(s.etapa))acoes.append(botao('Atualizar situação',()=>carregar(true)))
  acoes.append(botao('Sair',()=>aspieSessao.sair()))
  caixa.replaceChildren(...partes,status,acoes)
  carregando.hidden=true
  caixa.hidden=false
  // Validador na fila: consulta de novo sozinho, por alguns minutos.
  if(s.etapa==='validando'&&tentativas<20){tentativas++;espera=setTimeout(()=>carregar(),8000)}
  return titulo
 }

 async function carregar(avisar=false){
  try{
   const r=await aspieApi.get(URL_MINHA,{redirecionar:false})
   const titulo=mostrar(r.data)
   if(avisar){dizer('Situação atualizada.',true);titulo.focus()}
  }catch(erro){
   if(erro.status===401&&caixa.hidden){aspieCadastro.abrir();return}
   if(erro.status===401){location.replace(new URL('login/',aspieApi.raiz).href);return}
   if(!caixa.hidden){dizer(erro.message);return}
   carregando.textContent=erro.status===404?'Esta conta não tem solicitação de associação. ':erro.message+' '
   carregando.append(erro.status===404?botao('Sair',()=>aspieSessao.sair()):botao('Tentar de novo',()=>{carregando.textContent='Carregando…';return carregar()}))
  }
 }
 carregar()
 return publico
})()
if(typeof module==='object')module.exports=aspieSolicitacao
