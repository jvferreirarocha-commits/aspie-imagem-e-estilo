// Página do cadastro: sem login mostra o formulário (login/forms.js); com login mostra o acompanhamento da
// solicitação (GET /api/cadastro/minha-solicitacao): etapas, envio dos documentos, correção, pagamento e decisão.
const aspieSolicitacao=(()=>{
 const reais=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 const ETAPAS={
  email_pendente:['Confirme seu e-mail','Abra o link que enviamos para o seu e-mail. Se não chegou, confira o spam ou peça um novo.'],
  documentos:['Envie seus documentos','Envie cada documento abaixo em PDF, JPG ou PNG, com até 10 MB.'],
  validando:['Estamos conferindo seus documentos','Isso leva de alguns segundos a 1 minuto. A página se atualiza sozinha.'],
  correcao:['Correção pedida','Reenvie os documentos indicados abaixo.'],
  pagamento:['Falta o pagamento','Conclua o pagamento na página segura do Asaas. Assim que ele for confirmado, seu acesso é liberado.'],
  analise:['Aguardando a diretoria','A diretoria da ASPIE vai analisar sua solicitação. Você recebe um e-mail com a decisão.'],
  aprovada:['Associação aprovada','Boas-vindas à ASPIE! Seu acesso à plataforma está liberado.'],
  recusada:['Solicitação recusada','A diretoria da ASPIE recusou sua solicitação.']
 }
 // aguardando: a pessoa acabou de voltar do Asaas (?pagamento=ok) e a confirmação ainda não chegou.
 function etapaInfo(s,aguardando=false){
  if(aguardando&&s?.etapa==='pagamento')return {titulo:'Estamos confirmando seu pagamento',texto:'Isso costuma levar poucos segundos. Você entra na plataforma sozinha assim que o Asaas confirmar.'}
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
 // Link vindo da API: só https ou o próprio site (o arquivo vem como caminho, /api/arquivos/...).
 function urlSegura(valor,origem){
  if(!valor)return null
  try{
   const u=new URL(String(valor),origem)
   return u.protocol==='https:'||u.origin===origem?u.href:null
  }catch{return null}
 }
 function valorTexto(s){
  const v=s?.valor
  if(!s?.modalidade?.cobra||!v)return ''
  const cupom=v.cupom?' (com o cupom '+v.cupom+')':''
  return s.plano==='recorrente'?'Primeira parcela: '+reais(v.mensal)+cupom+'. As outras 11 seguem o valor da modalidade.':'Anuidade: '+reais(v.anual)+cupom+'.'
 }
 // Passos da linha do tempo. Quem paga entra na hora: a análise da diretoria só aparece quando está acontecendo,
 // antes do pagamento (conferência manual) ou depois, em solicitação paga antes desta regra.
 function passos(s){
  if(!s||s.etapa==='recusada')return []
  const nomes={email:'Confirmar e-mail',documentos:'Documentos',pagamento:'Pagamento',analise:'Análise da diretoria',aprovada:s.modalidade?.cobra?'Acesso':'Aprovação'}
  const lista=['email',s.documentosExigidos?.length?'documentos':null,...(!s.modalidade?.cobra?['analise']:s.etapa!=='analise'?['pagamento']:s.pago?['pagamento','analise']:['analise','pagamento']),'aprovada'].filter(Boolean)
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
 // Consulta automática na etapa "validando": 'agendar' até o teto, 'esgotou' depois; fora dela, 'parar' (zera o contador).
 const MAX_TENTATIVAS=20
 const proximaConsulta=(etapa,tentativas)=>etapa!=='validando'?'parar':tentativas<MAX_TENTATIVAS?'agendar':'esgotou'
 // Volta do Asaas: consulta mais rápida, por uns 2 minutos.
 const MAX_CONFIRMACAO=30
 const consultaPagamento=tentativas=>tentativas<MAX_CONFIRMACAO?'agendar':'esgotou'
 // O que a tela mostra, sem as URLs assinadas (mudam a cada consulta): igual = nada a redesenhar.
 const assinatura=s=>JSON.stringify([s?.etapa,s?.pago,s?.motivo,s?.pagamentoUrl,(s?.documentosExigidos||[]).map(i=>[i.slug,i.documento?.situacao,i.documento?.arquivo?.nome,i.documento?.motivos])])
 // Autorização do validador automático (envio ao exterior): só com o validador ligado, texto da API e algum documento para enviar.
 const textoAutorizacao=s=>{
  const v=s?.validacaoAutomatica
  const texto=v?.disponivel===true&&typeof v.texto==='string'?v.texto.trim():''
  return texto&&(s.documentosExigidos||[]).some(i=>podeEnviar(s.etapa,i))?texto:''
 }
 // Revisão humana (art. 20): a API decide (podePedirRevisao), pelas mesmas regras que recusam o pedido com 409.
 const podePedirRevisao=s=>s?.podePedirRevisao===true
 const publico={etapaInfo,situacaoDoc,podeEnviar,urlSegura,valorTexto,passos,arquivoAceito,proximaConsulta,consultaPagamento,assinatura,textoAutorizacao,podePedirRevisao}
 if(typeof document!=='object')return publico

 const $=s=>document.querySelector(s)
 const caixa=$('#request'),carregando=$('#carregando'),h1=$('h1')
 const URL_MINHA='/api/cadastro/minha-solicitacao'
 let espera=null,tentativas=0,ultima='',atual=null
 // O endereço não prova o pagamento: só muda o texto e liga a consulta. Quem libera o acesso é a API.
 let voltouDoPagamento=new URLSearchParams(location.search).get('pagamento')==='ok'
 // Caixa da autorização: começa desmarcada e guarda a escolha entre um envio e outro (a tela é redesenhada).
 let autoriza=false,autorizacaoNaTela=false
 const el=(tag,props={},...filhos)=>{const e=Object.assign(document.createElement(tag),props);e.append(...filhos);return e}
 // Região live fixa no HTML (fora de #request, que é redesenhado), para o leitor de tela anunciar as mudanças.
 const status=$('#requestStatus')
 function dizer(texto,ok=false){status.textContent=texto;status.classList.toggle('ok',ok)}
 function botao(texto,acao,classe='link'){
  const b=el('button',{type:'button',className:classe,textContent:texto})
  // aria-disabled em vez de disabled: durante o envio o foco fica no botão, em vez de cair no body.
  b.onclick=async()=>{
   if(b.getAttribute('aria-disabled')==='true')return
   b.setAttribute('aria-disabled','true')
   try{await acao()}catch(erro){dizer(erro.message)}finally{b.removeAttribute('aria-disabled')}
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
   // O nome do documento entra no rótulo: com 2 ou mais documentos, cada campo diz qual arquivo recebe.
   const rotulo=el('label',{htmlFor:id},(item.documento?'Enviar outro arquivo':'Escolher arquivo')+' (PDF, JPG ou PNG, até 10 MB)',el('span',{className:'sr-only',textContent:': '+item.nome}))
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
  dados.append('autorizaValidacaoAutomatica',autorizacaoNaTela&&autoriza?'1':'0')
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

 function caixaAutorizacao(texto){
  // Rótulo curto; o texto legal da API fica num parágrafo ligado à caixa. A escolha vai junto no envio do arquivo.
  const caixa=el('input',{type:'checkbox',id:'autoriza-validacao',checked:autoriza})
  caixa.setAttribute('aria-describedby','autoriza-texto autoriza-ajuda')
  caixa.onchange=()=>{autoriza=caixa.checked}
  return el('div',{className:'autoriza'},
   el('p',{id:'autoriza-texto',textContent:texto}),
   el('label',{className:'remember',htmlFor:'autoriza-validacao'},caixa,el('span',{textContent:'Autorizo a leitura automática deste documento'})),
   el('p',{className:'hint',id:'autoriza-ajuda',textContent:'Opcional. Marque antes de escolher o arquivo. Sem marcar, a diretoria confere seus documentos manualmente.'}))
 }

 // Reprovação do validador: a diretoria analisa os mesmos documentos (a solicitação vai para "analise").
 async function pedirRevisao(){
  let r
  try{r=await aspieApi.post(URL_MINHA+'/revisao')}
  catch(erro){if(erro.status===409||erro.status===422)await carregar();throw erro}
  await carregar()
  dizer(r?.message||'Pedido enviado. A diretoria vai analisar seus documentos.',true)
  // O botão sumiu no redesenho: o foco vai para o título da caixa nova.
  caixa.querySelector('h2')?.focus()
 }

 async function pagar(){
  let r
  try{r=await aspieApi.post(URL_MINHA+'/pagamento')}
  catch(erro){
   if(erro.status===409){carregar();throw erro}
   // Texto fixo, igual ao da API: o 503 do modo de manutenção do Laravel vem em inglês.
   if(erro.status===503)throw new Error('O pagamento está temporariamente indisponível. Tente de novo em alguns minutos. Se continuar, fale com a ASPIE.')
   throw erro
  }
  const url=urlSegura(r?.data?.pagamentoUrl,location.origin)
  if(!url)throw new Error('O link de pagamento não está disponível agora. Tente de novo em alguns minutos.')
  location.assign(url)
 }

 // Associação criada: a sessão guardada nesta aba ainda não sabe, então busca de novo antes de abrir a plataforma.
 async function entrar(){
  const pessoa=(await aspieApi.get('/api/auth/eu',{redirecionar:false})).data
  aspieSessao.guardar(pessoa)
  location.replace(aspieSessao.destino(pessoa,null,aspieApi.raiz.pathname))
 }

 function mostrar(s){
  clearTimeout(espera)
  dizer('')
  ultima=assinatura(s);atual=s
  const aguardando=voltouDoPagamento&&s.etapa==='pagamento'
  const info=etapaInfo(s,aguardando)
  // A tela da solicitação é só em português, mesmo com outro idioma escolhido no formulário.
  caixa.parentElement.lang='pt-BR'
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
  const autorizacao=textoAutorizacao(s)
  autorizacaoNaTela=!!autorizacao
  if(autorizacao)partes.push(caixaAutorizacao(autorizacao))
  if(s.documentosExigidos?.length&&!['email_pendente','aprovada','recusada'].includes(s.etapa))
   partes.push(el('ul',{className:'docs'},...s.documentosExigidos.map(item=>documento(s,item))))
  if(podePedirRevisao(s))partes.push(el('p',{className:'hint',id:'revisao-ajuda',textContent:'Acha que o documento recusado está correto? Peça que a diretoria analise o mesmo arquivo, sem reenviar.'}))
  const valor=valorTexto(s)
  if(valor&&['pagamento','analise','validando','documentos','correcao'].includes(s.etapa)&&!s.pago)partes.push(el('p',{className:'hint',textContent:valor}))
  const acoes=el('div',{className:'acoes'})
  if(s.etapa==='email_pendente')acoes.append(botao('Reenviar e-mail de confirmação',async()=>dizer((await aspieApi.post('/api/auth/verificar-email/reenviar')).message,true),'submit'))
  if(podePedirRevisao(s)){
   const b=botao('Pedir análise da diretoria',pedirRevisao,'submit')
   b.setAttribute('aria-describedby','revisao-ajuda')
   acoes.append(b)
  }
  if(s.etapa==='pagamento'&&!aguardando){
   const url=urlSegura(s.pagamentoUrl,location.origin)
   acoes.append(url?el('a',{className:'submit button-link',href:url,rel:'noopener',textContent:'Pagar agora'}):botao('Ir para o pagamento',pagar,'submit'))
  }
  if(s.etapa==='aprovada')acoes.append(botao('Entrar na plataforma',entrar,'submit'))
  if(!['aprovada','recusada'].includes(s.etapa))acoes.append(botao('Atualizar situação',()=>carregar(true)))
  acoes.append(botao('Sair',()=>aspieSessao.sair()))
  caixa.replaceChildren(...partes,acoes)
  carregando.hidden=true
  caixa.hidden=false
  agendar(s)
  return titulo
 }
 const PAROU='Ainda estamos conferindo. Use "Atualizar situação" para ver se terminou.'
 // Validador na fila: consulta de novo sozinho, por alguns minutos; depois avisa que parou.
 function agendar(s){
  clearTimeout(espera)
  if(voltouDoPagamento&&s.etapa==='pagamento'){
   if(consultaPagamento(tentativas)==='agendar'){
    // Anunciado uma vez, com o aviso de que a página muda sozinha.
    if(!tentativas){const info=etapaInfo(s,true);dizer(info.titulo+'. '+info.texto,true)}
    tentativas++;espera=setTimeout(()=>carregar(false,true),4000);return
   }
   // Desistiu de esperar: volta a tela normal, com o botão de pagar, para quem saiu do Asaas sem concluir.
   voltouDoPagamento=false;tentativas=0
   const foco=caixa.contains(document.activeElement),titulo=mostrar(s)
   if(foco)titulo.focus()
   dizer('O Asaas ainda não confirmou o pagamento. Se você já pagou, não pague de novo: avisamos por e-mail quando o acesso for liberado.')
   return
  }
  const passo=proximaConsulta(s.etapa,tentativas)
  if(passo==='parar')tentativas=0
  else if(passo==='agendar'){tentativas++;espera=setTimeout(()=>carregar(false,true),8000)}
  else dizer(PAROU)
 }

 // avisar: clique em "Atualizar situação". automatico: consulta do timer, que só redesenha se algo mudou.
 async function carregar(avisar=false,automatico=false){
  if(avisar)tentativas=0
  try{
   const r=await aspieApi.get(URL_MINHA,{redirecionar:false})
   if(voltouDoPagamento&&r.data.etapa==='aprovada'){
    voltouDoPagamento=false
    // Se não der para entrar sozinha, a tela mostra o botão "Entrar na plataforma".
    try{await entrar();return}catch{/* segue para mostrar() */}
   }
   if(automatico&&assinatura(r.data)===ultima){agendar(r.data);return}
   const foco=caixa.contains(document.activeElement)
   const titulo=mostrar(r.data)
   if(avisar)dizer('Situação atualizada.',true)
   if(avisar||foco)titulo.focus()
  }catch(erro){
   // Voltou do Asaas sem sessão: entra e retorna para cá, em vez de ver o formulário de cadastro.
   if(erro.status===401&&voltouDoPagamento){location.replace(aspieSessao.login()+'?retorno='+encodeURIComponent(location.pathname+location.search));return}
   if(erro.status===401&&caixa.hidden){aspieCadastro.abrir();return}
   if(erro.status===401){location.replace(new URL('login/',aspieApi.raiz).href);return}
   // Conta bloqueada: o servidor já derrubou a sessão; o login explica (como em sessao.js).
   if(erro.status===403){aspieSessao.limpar();location.replace(aspieSessao.login()+'?bloqueado=1');return}
   // Uma consulta que falha não encerra a espera do pagamento.
   if(automatico&&voltouDoPagamento){agendar(atual);return}
   if(!caixa.hidden){dizer(automatico?PAROU:erro.message);return}
   if(erro.status===404){semSolicitacao();return}
   carregando.textContent=erro.message+' '
   carregando.append(botao('Tentar de novo',()=>{carregando.textContent='Carregando…';return carregar()}))
  }
 }
 // Conta sem solicitação (associada antiga, diretoria criada pelo painel): leva para a área da pessoa.
 async function semSolicitacao(){
  carregando.textContent='Esta conta não tem solicitação de associação. '
  try{
   const pessoa=(await aspieApi.get('/api/auth/eu',{redirecionar:false})).data
   if(pessoa?.cargo||pessoa?.associada){
    aspieSessao.guardar(pessoa)
    carregando.append(el('a',{className:'link',href:aspieSessao.destino(pessoa,null,aspieApi.raiz.pathname),textContent:pessoa.cargo?'Ir para o painel da diretoria':'Ir para a plataforma'}),' ')
   }
  }catch{/* sem a sessão, fica só o botão Sair */}
  carregando.append(botao('Sair',()=>aspieSessao.sair()))
 }
 carregar()
 return publico
})()
if(typeof module==='object')module.exports=aspieSolicitacao
