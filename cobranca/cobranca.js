// Página pública da cobrança avulsa (/cobranca/?codigo=...): inscrição paga em evento, em dois passos.
// 1) Sem token: mostra o evento e o formulário; o POST sempre responde 202 pedindo para abrir o e-mail.
// 2) Com ?token=... (link do e-mail): confirma a inscrição e mostra o link de pagamento e o Pix.
// Cobrança com pagador (criada pela diretoria): mostra direto o link e o Pix. Contrato em docs/api/pagamentos.md.
// Depende de api.js (carregar antes). Lógica pura testada em testes/cobranca.test.mjs.
const aspieCobranca=(()=>{
 const FORMAS={pix:'Pix',cartao:'Cartão',boleto:'Boleto',qualquer:'Pix, cartão ou boleto'}
 // Mesmo texto da API: o 503 do modo de manutenção do Laravel viria em inglês.
 const INDISPONIVEL='O pagamento on-line está indisponível no momento. Tente mais tarde ou fale com a ASPIE.'

 // codigo (24 letras minúsculas e números, como a API) e token do link do e-mail; null se faltar ou vier inválido.
 function lerLink(search){
  const p=new URLSearchParams(search)
  const codigo=p.get('codigo')||''
  const token=(p.get('token')||'').trim()
  return {codigo:/^[a-z0-9]{24}$/.test(codigo)?codigo:null,token:token||null}
 }
 // Endereço sem o token (ele não fica no histórico nem vaza em print ou link copiado).
 const enderecoSemToken=(pathname,codigo,hash='')=>pathname+(codigo?'?codigo='+codigo:'')+hash

 const pad=n=>String(n).padStart(2,'0')
 const dinheiro=c=>Number.isInteger(c)?(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):''
 function data(valor){
  const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor||''))
  return m?pad(m[3])+'/'+m[2]+'/'+m[1]:''
 }

 // Máscara progressiva: até 11 dígitos vira CPF, de 12 a 14 vira CNPJ.
 function formatarDocumento(valor){
  const d=String(valor??'').replace(/\D/g,'').slice(0,14)
  if(d.length<=11)return d.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/,'$1-$2')
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2})$/,'$1.$2.$3/$4-$5')
 }
 // O dígito verificador fica com a API (devolve errors.document); aqui só o tamanho.
 const documentoCompleto=valor=>[11,14].includes(String(valor??'').replace(/\D/g,'').length)

 // Primeiro problema do formulário antes de enviar: [campo, mensagem] ou null.
 function problema({name,email,document}){
  if(!String(name??'').trim())return ['name','Digite seu nome completo.']
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email??'').trim()))return ['email','Digite um e-mail válido.']
  if(!documentoCompleto(document))return ['document','Digite o CPF (11 dígitos) ou o CNPJ (14 dígitos).']
  return null
 }

 // Só https: a URL vem da API, mas vira href.
 function linkPagamento(url){
  try{
   const u=new URL(String(url??''))
   return u.protocol==='https:'&&!u.username&&!u.password?u.href:null
  }catch{return null}
 }

 // O que a página mostra para a cobrança do GET.
 function tela(c){
  if(c?.open)return 'inscricao'
  if(linkPagamento(c?.url)||c?.pix?.payload)return 'pagar'
  if(c?.status==='pago')return 'paga'
  if(c?.status==='inscricoes')return 'encerrada'
  return 'indisponivel'
 }
 const textos={
  paga:'Esta cobrança já foi paga. Obrigado!',
  encerrada:'As inscrições deste evento foram encerradas.',
  indisponivel:'Esta cobrança não está disponível para pagamento. Fale com a ASPIE.'
 }

 // Linhas do resumo: [rótulo, valor], sem as vazias.
 const resumo=c=>[['Evento',c.event],['Descrição',c.description],['Valor',dinheiro(c.amount)],['Vencimento',data(c.due)],['Forma de pagamento',FORMAS[c.method]]].filter(([,v])=>v)

 // Mensagem do erro da API para a pessoa.
 const mensagem=erro=>erro?.status===503?INDISPONIVEL:erro?.status===502?'O sistema de pagamento não respondeu. Tente de novo em alguns minutos.':erro?.message||'Algo deu errado. Tente de novo.'
 // Vale a pena repetir o mesmo pedido (falha de rede ou do servidor, ou limite de tentativas).
 const repetivel=erro=>[0,429].includes(erro?.status)||erro?.status>=500

 const publico={lerLink,enderecoSemToken,dinheiro,data,formatarDocumento,documentoCompleto,problema,linkPagamento,tela,resumo,mensagem,repetivel,INDISPONIVEL}
 if(typeof window!=='object')return publico

 const $=s=>document.getElementById(s)
 const link=lerLink(location.search)
 // Token só na memória, lido uma vez.
 if(location.search)history.replaceState(null,'',enderecoSemToken(location.pathname,link.codigo,location.hash))
 const [lead,aviso,tentar,form,erroForm]=[$('lead'),$('aviso'),$('tentar'),$('inscricao'),$('error')]
 const api=url=>'/api/publico/cobrancas/'+link.codigo+url
 let cobranca=null

 function avisar(texto,ok=false,focar=false){
  aviso.textContent=texto
  aviso.classList.toggle('ok',ok)
  if(focar)aviso.focus()
 }
 function mostrarResumo(c){
  const dl=$('resumo')
  dl.replaceChildren(...resumo(c).flatMap(([k,v])=>{
   const dt=document.createElement('dt'),dd=document.createElement('dd')
   dt.textContent=k;dd.textContent=v
   return [dt,dd]
  }))
  dl.hidden=false
 }
 function mostrarPagamento(c,porEmail){
  form.hidden=true
  const url=linkPagamento(c.url)
  const pagar=$('pagar')
  pagar.hidden=!url
  if(url)pagar.href=url
  $('pix').hidden=!c.pix?.payload
  if(c.pix?.payload){
   $('pixCodigo').value=c.pix.payload
   const qr=$('qr')
   qr.hidden=!c.pix.image
   if(c.pix.image)qr.src='data:image/png;base64,'+c.pix.image
  }
  $('porEmail').hidden=!porEmail
  $('pagamento').hidden=false
  lead.textContent=url||c.pix?.payload?'Sua cobrança está pronta.':'Enviamos o link de pagamento para o seu e-mail.'
  $('pagamentoTitulo').focus()
 }
 // Erro com botão "Tentar de novo" quando faz sentido repetir.
 function falhar(erro,repetir){
  avisar(mensagem(erro),false,true)
  tentar.hidden=!repetivel(erro)
  // Foco no lead antes de esconder o botão focado: sem isso o foco cai no body (WCAG 2.4.3).
  tentar.onclick=async()=>{lead.focus();tentar.hidden=true;avisar('');await repetir()}
 }

 async function confirmar(){
  lead.textContent='Confirmando sua inscrição…'
  try{
   const r=await aspieApi.post(api('/confirmar'),{token:link.token})
   const c=r?.data||{}
   if(c.status==='ja_inscrito'){lead.textContent='Inscrição já feita.';avisar(c.message,true,true);return}
   // A cobrança da pessoa tem código próprio: recarregar a página mostra o pagamento sem confirmar de novo.
   if(c.code)history.replaceState(null,'',enderecoSemToken(location.pathname,c.code,location.hash))
   avisar('Inscrição confirmada.',true)
   mostrarResumo(c)
   mostrarPagamento(c,true)
  }catch(erro){
   lead.textContent='Não foi possível confirmar a inscrição.'
   falhar(erro,confirmar)
   // Link vencido ou adulterado: com o link ainda aberto, a pessoa pede outro pelo formulário.
   if(erro.status===422&&erro.errors?.token&&cobranca?.open)abrirFormulario()
  }
 }

 function abrirFormulario(){
  form.hidden=false
  const doc=$('documento')
  doc.oninput=()=>{doc.value=formatarDocumento(doc.value)}
  form.oninput=()=>{
   erroForm.textContent=''
   for(const el of form.querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid')
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   const dados={name:$('nome').value.trim(),email:$('email').value.trim(),document:doc.value}
   const p=problema(dados)
   if(p){
    erroForm.textContent=p[1]
    aspieApi.marcarErros(form,{errors:{[p[0]]:p[1]}})
    return
   }
   const botao=form.querySelector('.submit')
   botao.disabled=true
   try{
    const r=await aspieApi.post(api(''),dados)
    form.hidden=true
    lead.textContent='Falta só confirmar.'
    avisar(r?.data?.message||'Enviamos um link para o e-mail informado.',true,true)
   }catch(erro){
    erroForm.textContent=mensagem(erro)
    aspieApi.marcarErros(form,erro)
   }finally{
    botao.disabled=false
   }
  }
 }

 async function carregar(){
  if(!link.codigo){lead.textContent='Este link está incompleto. Abra de novo o link que você recebeu.';return}
  lead.textContent='Carregando a cobrança…'
  try{
   cobranca=(await aspieApi.get(api(''),{redirecionar:false}))?.data
  }catch(erro){
   lead.textContent=erro.status===404?'Não encontramos esta cobrança. Confira o link que você recebeu.':'Não foi possível carregar a cobrança.'
   if(erro.status!==404)falhar(erro,carregar)
   return
  }
  const t=tela(cobranca)
  if(t!=='inscricao'){$('title').textContent='Pagamento';document.title='Pagamento | ASPIE'}
  mostrarResumo(cobranca)
  if(link.token)return confirmar()
  if(t==='inscricao'){lead.textContent='Preencha seus dados. Enviamos um link para o seu e-mail confirmar a inscrição.';abrirFormulario();return}
  if(t==='pagar'){mostrarPagamento(cobranca,false);return}
  lead.textContent=textos[t]
 }

 $('copiar').onclick=async()=>{
  try{await navigator.clipboard.writeText($('pixCodigo').value);avisar('Código Pix copiado.',true)}
  catch{$('pixCodigo').select();avisar('Não foi possível copiar. Selecione o código e copie manualmente.')}
 }
 carregar()
 return publico
})()
if(typeof module==='object')module.exports=aspieCobranca
