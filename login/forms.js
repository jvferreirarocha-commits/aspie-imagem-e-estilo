// Formulário de cadastro (cadastro/index.html), ligado à API: modalidades, planos e preços de
// GET /api/publico/configuracoes, termos vigentes de GET /api/publico/cadastro/termos e envio para POST /api/publico/cadastro.
// solicitacao.js decide se mostra o formulário (sem login) ou o acompanhamento (com login) e chama aspieCadastro.abrir().
const aspieCadastro=(()=>{
 const reais=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 // Modalidade e plano vindos do link de Planos (?modalidade=efetivo&plano=recorrente), se existirem e estiverem ativos.
 function escolhaInicial(params,modalidades=[],planos=[]){
  const m=params.get('modalidade'),p=params.get('plano')
  return {modalidade:modalidades.some(x=>x.slug===m)?m:'',plano:planos.some(x=>x.slug===p)?p:(planos[0]?.slug||'')}
 }
 // Preço do plano escolhido, para o texto abaixo do campo.
 function precoPlano(modalidade,plano){
  if(!modalidade)return ''
  if(!modalidade.cobra)return 'Esta modalidade não tem cobrança.'
  return plano==='recorrente'?'12 parcelas mensais de '+reais(modalidade.precoMensal)+'.':reais(modalidade.precoAnual)+' por ano, no cartão.'
 }
 // Documentos que a modalidade exige, para avisar antes do envio.
 function avisoDocumentos(modalidade){
  const docs=(modalidade?.documentos||[]).map(d=>d.nome)
  return modalidade?.exigeDocumento&&docs.length?'Depois de confirmar o e-mail, você vai enviar: '+docs.join('; ')+'.':''
 }
 // Corpo do POST /api/publico/cadastro. Preço nunca vai do cliente; cupom só em modalidade com cobrança.
 // maiorDeIdade: declaração da caixa "Tenho 18 anos ou mais" (só maiores se associam).
 // estrangeira (D21): sem CPF no corpo; a API exige endereço fora do Brasil.
 function montar(campos,modalidade){
  const t=k=>String(campos[k]??'').trim()
  const cupom=modalidade?.cobra?t('cupom').toUpperCase():''
  const estrangeira=campos.estrangeira===true
  return {nome:t('nome'),sobrenome:t('sobrenome'),email:t('email').toLowerCase(),...(estrangeira?{estrangeira:true}:{cpf:t('cpf').replace(/\D/g,'')}),telefone:t('telefone').replace(/\D/g,''),
   endereco:campos.endereco,modalidade:t('modalidade'),plano:t('plano'),cupom:cupom||null,senha:String(campos.senha??''),aceiteTermos:campos.aceiteTermos===true,maiorDeIdade:campos.maiorDeIdade===true}
 }
 const senhaFraca=s=>s.length<8||!/\p{L}/u.test(s)||!/\d/.test(s)
 // Com DDD: fixo de 8 dígitos ou celular de 9. A API confere igual (IniciarCadastroRequest).
 const FONE_BR=/^[1-9]{2}(9\d{8}|[2-5]\d{7})$/
 // Telefone como a pessoa digitou, guardando até 15 dígitos mesmo antes de ela escolher o país (senão o número
 // internacional perdia dígitos). Máscara de DDD só no Brasil, com até 11 dígitos e sem "+". erro: 'ddd', 'pais' ou ''.
 function telefone(valor,exterior){
  const digits=String(valor??'').replace(/\D/g,'').slice(0,15)
  if(exterior)return {valor:digits?'+'+digits:'',erro:digits.length<8?'pais':''}
  const comMais=/^\s*\+/.test(String(valor??''))
  // Mais de 11 dígitos no Brasil: mostra sem máscara e pede o DDD; nada some se depois ela escolher outro país.
  if(comMais||digits.length>11)return {valor:(comMais?'+':'')+digits,erro:'ddd'}
  return {valor:digits.replace(/^(\d{2})(\d)/,'($1) $2').replace(/(\d{4,5})(\d{4})$/,'$1-$2'),erro:FONE_BR.test(digits)?'':'ddd'}
 }
 const publico={escolhaInicial,precoPlano,avisoDocumentos,montar,senhaFraca,telefone}
 if(typeof document!=='object')return publico

 const $=s=>document.querySelector(s)
 const labels={
  'pt-BR':['Voltar ao login','Cadastro','Preencha seus dados para solicitar sua associação.','Nome','Sobrenome','CPF','Telefone','E-mail','Modalidade de associação','Selecione uma modalidade','Membro Efetivo','Membro Estudante','Membro Afiliado','Membro Honorário','Criar senha','Cadastrar-se','Seu nome','Seu sobrenome','Crie sua senha','Mostrar senha','Ocultar senha','Confira o CPF: os dígitos não conferem.','A senha precisa ter pelo menos 8 caracteres, com uma letra e um número.','Enviando…','Informe o DDD e o número completo. Celular tem 9 dígitos.','Tentar de novo','','','','','','A imagem nos une.','O futuro, construímos juntos.','Forma de pagamento','Cupom de desconto (opcional)','Digite o código','Mínimo de 8 caracteres, com letra e número.','Ler os termos de uso e a política de privacidade','Li e aceito os termos de uso e li a política de privacidade.','Anual','Recorrente (12 parcelas)','Tenho 18 anos ou mais.','Sou estrangeira e não tenho CPF','Sem CPF, escolha no endereço o país onde você mora. O pagamento será só por cartão de crédito internacional.','Escolha o país onde você mora: quem mora no Brasil informa o CPF.','Informe o telefone com o código do país.'],
  en:['Back to login','Register','Enter your details to apply for membership.','First name','Last name','CPF','Phone','Email','Membership category','Choose a category','Full member','Student member','Affiliate member','Honorary member','Create a password','Register','First name','Last name','Create your password','Show password','Hide password','Check your CPF: the digits do not match.','Your password needs at least 8 characters, with a letter and a number.','Sending…','Enter the area code and the full number. Mobile numbers have 9 digits.','Try again','','','','','','Image brings us together.','Together, we shape the future.','Payment schedule','Discount coupon (optional)','Enter the code','At least 8 characters, with a letter and a number.','Read the terms of use and the privacy policy','I have read and accept the terms of use, and I have read the privacy policy.','Annual','Recurring (12 installments)','I am 18 or older.','I am a foreigner and have no CPF (Brazilian taxpayer ID)','Without a CPF, choose your country of residence in the address. Payment is by international credit card only.','Choose the country where you live: residents of Brazil must enter a CPF.','Enter the phone number with the country code.'],
  es:['Volver al inicio de sesión','Registro','Completa tus datos para solicitar la afiliación.','Nombre','Apellido','CPF','Teléfono','Correo electrónico','Modalidad de afiliación','Selecciona una modalidad','Miembro efectivo','Miembro estudiante','Miembro afiliado','Miembro honorario','Crear contraseña','Registrarse','Tu nombre','Tu apellido','Crea tu contraseña','Mostrar contraseña','Ocultar contraseña','Revisa tu CPF: los dígitos no coinciden.','La contraseña necesita al menos 8 caracteres, con una letra y un número.','Enviando…','Ingresa el código de área y el número completo. El celular tiene 9 dígitos.','Intentar de nuevo','','','','','','La imagen nos une.','El futuro lo construimos juntos.','Forma de pago','Cupón de descuento (opcional)','Escribe el código','Mínimo 8 caracteres, con una letra y un número.','Leer los términos de uso y la política de privacidad','He leído y acepto los términos de uso, y he leído la política de privacidad.','Anual','Recurrente (12 cuotas)','Tengo 18 años o más.','Soy extranjera y no tengo CPF','Sin CPF, elige en la dirección el país donde vives. El pago es solo con tarjeta de crédito internacional.','Elige el país donde vives: quien vive en Brasil informa el CPF.','Escribe el teléfono con el código del país.']
 }
 let lang='pt-BR'
 try{const saved=localStorage.getItem('aspie-lang');if(Object.hasOwn(labels,saved))lang=saved}catch{}
 document.documentElement.lang=lang
 const t=labels[lang]
 const textos=[['.back span',0],['h1',1],['.lead',2],['label[for=first]',3],['label[for=last]',4],['label[for=cpf]',5],['label[for=phone]',6],['label[for=email]',7],['label[for=member]',8],['#member option[value=""]',9],['label[for=password]',14],['.submit',15],['aside span',31],['aside em',32],['label[for=plan]',33],['label[for=coupon]',34],['#passwordHint',36],['#termsText summary',37],['label[for=terms] span',38],['label[for=adult] span',41],['label[for=foreign] span',42],['#foreignHint',43]]
 for(const [sel,i] of textos){const el=$(sel);if(el)el.textContent=t[i]}
 document.title=t[1]+' | ASPIE'
 const nomesModalidade={efetivo:10,estudante:11,afiliado:12,honorario:13}
 const nomesPlano={anual:39,recorrente:40}

 const form=$('form'),error=$('#error'),carregando=$('#carregando')
 const member=$('#member'),plan=$('#plan'),phone=$('#phone'),pwd=$('#password'),eye=$('#show'),cpf=$('#cpf'),coupon=$('#coupon')
 $('#first').placeholder=t[16]
 $('#last').placeholder=t[17]
 pwd.placeholder=t[18]
 coupon.placeholder=t[35]
 eye.setAttribute('aria-label',t[19])
 eye.onclick=()=>{
  const reveal=pwd.type==='password'
  pwd.type=reveal?'text':'password'
  eye.setAttribute('aria-pressed',String(reveal))
  eye.setAttribute('aria-label',t[reveal?20:19])
 }
 cpf.oninput=()=>{
  cpf.value=aspieCpf.formatar(cpf.value)
  cpf.setCustomValidity(cpf.value.length===14&&!aspieCpf.valido(cpf.value)?t[21]:'')
 }
 // Fora do Brasil o telefone é internacional (código do país, até 15 dígitos), sem a máscara de DDD.
 // O select de país nasce depois, no endereco.js (carregado após este script): busca na hora do uso.
 const paisSelect=()=>$('#joinAddress #pais'),foreign=$('#foreign')
 const fora=()=>aspieEndereco.exterior(paisSelect()?.value)
 phone.oninput=()=>{
  const r=telefone(phone.value,fora())
  phone.value=r.valor
  phone.setCustomValidity(r.erro==='pais'?t[45]:r.erro==='ddd'?t[24]:'')
 }
 // Estrangeira: some o CPF e o país precisa ser fora do Brasil (a API recusa o contrário).
 const ajustarEstrangeira=()=>{
  const sem=foreign.checked
  $('#cpfField').hidden=sem
  cpf.disabled=sem
  const hint=$('#foreignHint'),erro=sem&&!fora()?t[44]:''
  hint.hidden=!sem
  hint.textContent=erro||t[43]
  if(sem)foreign.setAttribute('aria-describedby','foreignHint');else foreign.removeAttribute('aria-describedby')
  paisSelect()?.setCustomValidity(erro)
  phone.placeholder=fora()?'+1 202 555 0123':'(00) 00000-0000'
  phone.autocomplete=fora()?'tel':'tel-national'
  if(phone.value)phone.oninput()
 }
 foreign.addEventListener('change',ajustarEstrangeira)
 $('#joinAddress').addEventListener('change',e=>{if(e.target.id==='pais')ajustarEstrangeira()})
 // Estado restaurado pelo navegador (voltar, recarregar) já aparece certo.
 document.addEventListener('DOMContentLoaded',ajustarEstrangeira)
 pwd.addEventListener('input',()=>pwd.setCustomValidity(pwd.value&&senhaFraca(pwd.value)?t[22]:''))

 let modalidades=[]
 const atual=()=>modalidades.find(m=>m.slug===member.value)
 function escolher(){
  const m=atual(),cobra=!m||m.cobra
  $('#planField').hidden=!cobra
  $('#couponField').hidden=!cobra
  coupon.disabled=!cobra
  const aviso=$('#attachment')
  aviso.textContent=avisoDocumentos(m)
  aviso.hidden=!aviso.textContent
  $('#planPrice').textContent=cobra?precoPlano(m,plan.value):''
 }
 member.addEventListener('change',escolher)
 plan.addEventListener('change',escolher)

 function termos(lista){
  const caixa=$('#termsText div')
  caixa.replaceChildren(...lista.flatMap(x=>{
   const titulo=document.createElement('h2'),texto=document.createElement('div')
   titulo.textContent=({termos:'Termos de uso',privacidade:'Política de privacidade'}[x.tipo]||x.tipo)+' (versão '+x.versao+')'
   // O texto é o Markdown simples dos termos: markdown.js devolve HTML já escapado.
   texto.innerHTML=aspieMarkdown.html(x.texto)
   return [titulo,texto]
  }))
 }

 // Carrega modalidades, planos e termos e mostra o formulário. Erro: mensagem e botão para tentar de novo.
 async function abrir(){
  carregando.hidden=false
  carregando.textContent='Carregando…'
  try{
   const [cfg,ter]=await Promise.all([aspieApi.get('/api/publico/configuracoes'),aspieApi.get('/api/publico/cadastro/termos')])
   modalidades=cfg.data.modalidades||[]
   const planos=cfg.data.planos||[]
   if(!modalidades.length||!planos.length||!ter.data?.length){carregando.textContent='O cadastro está temporariamente indisponível. Tente de novo mais tarde.';return}
   member.replaceChildren(member.options[0],...modalidades.map(m=>new Option(nomesModalidade[m.slug]?t[nomesModalidade[m.slug]]:m.nome,m.slug)))
   plan.replaceChildren(...planos.map(p=>new Option(nomesPlano[p.slug]?t[nomesPlano[p.slug]]:p.nome,p.slug)))
   const inicial=escolhaInicial(new URLSearchParams(location.search),modalidades,planos)
   member.value=inicial.modalidade
   plan.value=inicial.plano
   termos(ter.data)
   escolher()
   carregando.hidden=true
   form.hidden=false
  }catch(erro){
   carregando.textContent=erro.message+' '
   const botao=document.createElement('button')
   botao.type='button'
   botao.className='link'
   botao.textContent=t[25]
   botao.onclick=abrir
   carregando.append(botao)
  }
 }

 function say(texto,ok=false){error.textContent=texto;error.classList.toggle('ok',ok)}
 form.oninput=()=>{
  say('')
  for(const el of form.querySelectorAll('[aria-invalid]'))if(el!==coupon)el.removeAttribute('aria-invalid')
 }
 // Depois do envio: some o formulário e fica o aviso para confirmar o e-mail.
 function confirmarEmail(mensagem,email){
  form.hidden=true
  // Daqui em diante o texto é só em português, mesmo com outro idioma escolhido.
  $('.access').lang='pt-BR'
  $('h1').textContent='Confirme seu e-mail'
  document.title='Confirme seu e-mail | ASPIE'
  $('.lead').textContent=mensagem
  const caixa=$('#request'),p=document.createElement('p'),entrar=document.createElement('a')
  p.className='hint'
  p.textContent='Abra o link que enviamos para '+email+'. Depois, entre com seu e-mail ou CPF e a senha que você criou para enviar os documentos e acompanhar a solicitação.'
  entrar.className='submit button-link'
  entrar.href='../login/'
  entrar.textContent='Ir para o login'
  caixa.replaceChildren(p,entrar)
  caixa.hidden=false
  $('h1').focus()
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const botao=form.querySelector('.submit')
  const endereco=aspieEndereco.paraApi(Object.fromEntries([...form.querySelectorAll('#joinAddress input,#joinAddress select')].map(el=>[el.id,el.value])))
  const dados=montar({nome:$('#first').value,sobrenome:$('#last').value,cpf:cpf.value,estrangeira:foreign.checked,telefone:phone.value,email:$('#email').value,endereco,
   modalidade:member.value,plano:plan.value||'anual',cupom:coupon.value,senha:pwd.value,aceiteTermos:$('#terms').checked,maiorDeIdade:$('#adult').checked},atual())
  botao.disabled=true
  botao.textContent=t[23]
  try{
   const r=await aspieApi.post('/api/publico/cadastro',dados,{redirecionar:false})
   form.reset()
   confirmarEmail(r?.message||'Recebemos seu cadastro.',dados.email)
  }catch(erro){
   say(erro.message)
   if(erro.status===422)aspieApi.marcarErros(form,erro)
   // Cupom recusado no envio (ex.: esgotou depois da conferência): o texto verde do cupom não pode ficar.
   if(erro.errors?.cupom){const h=$('#couponHint');h.textContent=erro.errors.cupom;h.style.color='#963928'}
  }finally{
   botao.disabled=false
   botao.textContent=t[15]
  }
 }
 return {...publico,abrir}
})()
if(typeof module==='object')module.exports=aspieCadastro
