// Lógica pura do painel da diretoria ligado à API (associadas, solicitações, administração).
// Testada em testes/gestao.test.mjs. No navegador também expõe baixar() para os CSV da API.
const aspieGestao=(()=>{
 const SITUACOES={em_dia:'Em dia',carencia:'Em carência',vencida:'Vencida',suspensa:'Suspensa',pendente:'Pendente',cancelada:'Cancelada'}
 // Classe do selo (flagStatus s0..s4) por situação: 0 verde, 1 carência, 2 vencida, 3 suspensa, 4 neutra.
 const SELO={em_dia:0,carencia:1,vencida:2,suspensa:3,pendente:4,cancelada:3}
 // 'conferir' não é etapa: são as aprovadas que entraram pelo pagamento sem a diretoria ter visto o cadastro.
 const ETAPAS={analise:'Em análise',correcao:'Correção pedida',pagamento:'Aguardando pagamento',conferir:'Conferir perfil',recusada:'Recusadas',aprovada:'Aprovadas'}
 const PASSOS={email_pendente:'E-mail não confirmado',documentos:'Enviando documentos',validando:'Validação automática',analise:'Análise da diretoria',correcao:'Correção pedida',pagamento:'Pagamento',aprovada:'Aprovada',recusada:'Recusada',emailConfirmado:'E-mail confirmado'}
 const DOCUMENTO={pendente:'Na fila do validador',aprovado:'Aprovado',reprovado:'Reprovado',analise_manual:'Conferência da diretoria',correcao:'Reenvio pedido',substituido:'Substituído'}
 const NIVEIS={sem_acesso:'Sem acesso',ver:'Ver',editar:'Editar'}
 const MODULOS={associados:'Associados',solicitacoes:'Solicitações',dados_sensiveis:'Dados sensíveis',novidades:'Novidades',calendario:'Calendário',aulas:'Aulas',beneficios:'Benefícios',galeria:'Galeria',revista:'Revista',paginas:'Páginas',financeiro:'Financeiro',contatos:'Contatos',administracao:'Administração'}
 const ORIGENS={diretoria:'Diretoria',associados:'Associados',sistema:'Sistema'}
 const UFS='AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
 // Colunas da tabela de associadas -> campo de ordenação da API.
 const ORDEM=['nome','modalidade','situacao','plano','venceEm','cidade']

 const doisDigitos=n=>String(n).padStart(2,'0')
 const iso=d=>d.getFullYear()+'-'+doisDigitos(d.getMonth()+1)+'-'+doisDigitos(d.getDate())

 // '?a=1&b=x' sem os valores vazios; '' se não sobrar nada.
 function consulta(params){
  const q=new URLSearchParams()
  for(const [k,v] of Object.entries(params||{}))if(v!==undefined&&v!==null&&v!==''&&v!==false)q.set(k,v===true?'1':String(v))
  const s=q.toString()
  return s?'?'+s:''
 }

 // '49,90', '49.90', '1.234,56' ou 'R$ 10' -> centavos; null se não for um valor.
 function centavos(texto){
  const s=String(texto??'').trim().replace(/^R\$\s*/,'')
  let n
  if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s))n=s.replace(/\./g,'').replace(',','.')
  else if(/^\d{1,7}([.,]\d{1,2})?$/.test(s))n=s.replace(',','.')
  else return null
  return Math.round(Number(n)*100)
 }
 const reais=c=>(Number(c)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 const valorCampo=c=>(Number(c||0)/100).toFixed(2).replace('.',',')
 const dataBr=s=>/^\d{4}-\d\d-\d\d/.test(s||'')?s.slice(0,10).split('-').reverse().join('/'):'Sem data'
 const dataHora=s=>s?new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):''

 // "30, 7, 1" -> [30, 7, 1], sem repetidos e do maior para o menor; null se vazio ou algum valor fora de 1 a 365.
 function listaDias(texto){
  const partes=String(texto??'').split(/[,;\s]+/).filter(Boolean)
  if(!partes.length||partes.length>10||partes.some(p=>!/^\d{1,3}$/.test(p)||+p<1||+p>365))return null
  return [...new Set(partes.map(Number))].sort((a,b)=>b-a)
 }

 // "Visagismo, Moda" ou uma por linha -> ['Visagismo', 'Moda'], sem vazios nem repetidos.
 const listaTexto=s=>[...new Set(String(s??'').split(/[,;\n]/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean))]
 const linhas=s=>[...new Set(String(s??'').split(/\r?\n/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean))]

 // Só o que mudou, no formato aninhado do PATCH /api/diretoria/configuracoes. Listas são comparadas inteiras.
 function mudancas(antes,depois){
  const saida={}
  for(const [k,v] of Object.entries(depois||{})){
   const a=antes?.[k]
   if(v&&typeof v==='object'&&!Array.isArray(v)){
    const sub=mudancas(a,v)
    if(Object.keys(sub).length)saida[k]=sub
   }else if(JSON.stringify(a)!==JSON.stringify(v))saida[k]=v
  }
  return saida
 }

 // Antes e depois do registro de ações ({"contato.whatsapp": "******7798"}) em texto.
 function descrever(v){
  if(v===null||v===undefined||v==='')return '—'
  if(Array.isArray(v))return v.length?v.map(descrever).join(', '):'—'
  if(typeof v==='object'){const e=Object.entries(v);return e.length?e.map(([k,x])=>k+': '+descrever(x)).join(' · '):'—'}
  if(typeof v==='boolean')return v?'sim':'não'
  return String(v)
 }

 // Início do período do filtro (7, 30 ou 90 dias atrás) em AAAA-MM-DD; '' para todo o período.
 function inicioPeriodo(dias,hoje=new Date()){
  if(!dias)return ''
  return iso(new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate()-dias))
 }

 // Link de arquivo vindo da API: só http(s) e do próprio site; senão null.
 function linkSeguro(url,origem){
  if(typeof url!=='string'||!url)return null
  try{
   const u=new URL(url,origem)
   return ['http:','https:'].includes(u.protocol)&&u.origin===new URL(origem).origin?u.href:null
  }catch{return null}
 }

 // "1 – 20 de 45" a partir do meta da paginação do Laravel.
 const faixa=meta=>meta?.total?(meta.from??1)+' – '+(meta.to??meta.total)+' de '+meta.total:'0 resultados'

 // Relatório da importação -> linhas legíveis, uma por linha do arquivo com erro.
 const errosImportacao=r=>(r?.erros||[]).map(e=>'Linha '+e.linha+': '+(e.mensagens||[]).join(' '))

 // Aprovar uma solicitação em análise: modalidade que cobra e ainda não pagou vai para o pagamento.
 const rotuloAprovar=(sol,cobra)=>cobra&&!sol?.pago?'Aprovar para pagamento':'Aprovar'

 // Pedido LGPD aberto com o prazo mais próximo (a lista da API já vem ordenada pelo prazo).
 const proximoPrazo=pedidos=>(pedidos||[]).map(p=>p.prazoEm).filter(Boolean).sort()[0]||null

 // Titular sem conta (POST /api/diretoria/lgpd/titular-externo): e-mail e/ou CPF/CNPJ só com dígitos.
 // Devolve {dados} para o corpo ou {campo, mensagem} do primeiro problema.
 function titularExterno(email,documento){
  const e=String(email??'').trim().toLowerCase(),bruto=String(documento??'').trim(),d=bruto.replace(/\D/g,'')
  if(!e&&!bruto)return {campo:'email',mensagem:'Informe o e-mail, o CPF/CNPJ ou os dois.'}
  if(e&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))return {campo:'email',mensagem:'Confira o e-mail.'}
  if(bruto&&d.length!==11&&d.length!==14)return {campo:'documento',mensagem:'Informe o CPF (11 dígitos) ou o CNPJ (14 dígitos).'}
  return {dados:{...(e?{email:e}:{}),...(d?{documento:d}:{})}}
 }
 // Contagens do "localizar" em linhas para a tela; total 0 = nada encontrado.
 function contagensTitular(c){
  const n=v=>Number.isInteger(v)&&v>0?v:0
  const linhas=[['Inscrição na newsletter',n(c?.newsletter)],['Cobranças como pagador externo',n(c?.cobrancas)]]
  // temConta: o e-mail ou o CPF é de uma conta; aí vale o pedido de exclusão da conta, não a anonimização avulsa.
  return {linhas,total:linhas.reduce((t,[,v])=>t+v,0),temConta:c?.temConta===true}
 }

 // Suspender ou reativar com a cobrança no Asaas (R3): Asaas fora do ar (502), sem chave (503) ou gravação que falhou
 // depois do Asaas (500, a API desfaz no Asaas) não mudam nada. O api.js troca 5xx pela mensagem genérica; aqui a
 // diretoria fica sabendo que a situação não mudou. null: use a do erro. pausada: a ficha tinha a cobrança pausada.
 function falhaAcesso(erro,reativando,pausada=false){
  if(erro?.status===500)return 'Não foi possível concluir; nada mudou. Tente de novo.'
  if(erro?.status!==502&&erro?.status!==503)return null
  const causa=erro.status===503?'O pagamento on-line não está configurado.':'O Asaas não respondeu.'
  if(reativando)return causa+' A associada continua suspensa'+(pausada?', com a cobrança pausada':'')+'. Tente de novo mais tarde.'
  return causa+' A associada não foi suspensa. Tente de novo mais tarde ou suspenda mantendo a cobrança.'
 }
 // Mensagem depois de suspender ou reativar. pendencias: o que o Asaas não deixou desfazer, para a diretoria conferir.
 function mensagemAcesso(acao,pendencias){
  const lista=(Array.isArray(pendencias)?pendencias:[]).map(p=>String(p).trim().replace(/\.$/,'')).filter(Boolean)
  return acao+(lista.length?': feito, mas confira: '+lista.join('; ')+'.':': feito.')
 }
 // Corpo do suspender ou do reativar. pausar: a escolha "Pausar a cobrança" (sem a pergunta, false).
 const corpoSuspender=(reativando,motivo,pausar)=>reativando?{motivo}:{motivo,pausarCobranca:!!pausar}

 const publico={titularExterno,contagensTitular,SITUACOES,SELO,ETAPAS,PASSOS,DOCUMENTO,NIVEIS,MODULOS,ORIGENS,UFS,ORDEM,iso,consulta,centavos,reais,valorCampo,dataBr,dataHora,listaDias,listaTexto,linhas,mudancas,descrever,inicioPeriodo,linkSeguro,faixa,errosImportacao,rotuloAprovar,proximoPrazo,falhaAcesso,mensagemAcesso,corpoSuspender}
 if(typeof window!=='object')return publico

 // Baixa um CSV da API (cookie da sessão) sem sair da página. Erro: lança ApiErro com a mensagem amigável.
 async function baixar(url,nomePadrao){
  let r
  try{r=await fetch(url,{credentials:'same-origin',headers:{Accept:'text/csv,application/json','X-Requested-With':'XMLHttpRequest'}})}
  catch{throw new aspieApi.ApiErro(0,null)}
  if(!r.ok){
   let corpo=null
   try{corpo=await r.json()}catch{}
   if(r.status===401)aspieApi.irParaLogin()
   throw new aspieApi.ApiErro(r.status,corpo)
  }
  const nome=/filename="?([^";]+)"?/.exec(r.headers.get('Content-Disposition')||'')?.[1]||nomePadrao
  const a=document.createElement('a')
  a.download=nome;a.href=URL.createObjectURL(await r.blob())
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 return {...publico,baixar}
})()
if(typeof module==='object')module.exports=aspieGestao
