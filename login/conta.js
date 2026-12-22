// Telas da conta no estilo do login: recuperar senha, nova senha (link do e-mail), aceitar convite, criar senha (associada),
// confirmar e-mail (link assinado) e alterar senha logado. A página diz qual é em <body data-conta>.
const aspieConta=(()=>{
 // Mesma regra da API (mínimo 8, com letra e número), para avisar antes de enviar.
 function problemaSenha(senha,confirmacao){
  if(!senha)return 'Digite a nova senha.'
  if(senha.length<8||!/\p{L}/u.test(senha)||!/\d/.test(senha))return 'A senha precisa ter pelo menos 8 caracteres, com uma letra e um número.'
  if(senha!==confirmacao)return 'As duas senhas não são iguais.'
  return ''
 }
 // Endereço da API de confirmação a partir dos parâmetros do link (id, hash, expires, signature).
 function urlVerificacao(params){
  const [id,hash,expires,signature]=['id','hash','expires','signature'].map(k=>params.get(k)||'')
  if(!/^\d+$/.test(id)||!/^[0-9a-f]{40}$/i.test(hash)||!/^\d+$/.test(expires)||!/^[0-9a-f]{64}$/i.test(signature))return null
  return '/api/auth/verificar-email/'+id+'/'+hash+'?expires='+expires+'&signature='+signature
 }
 if(typeof window!=='object')return {problemaSenha,urlVerificacao}

 const $=s=>document.querySelector(s)
 const params=new URLSearchParams(location.search)
 // Token e e-mail do link ficam só na memória: tira da barra de endereço e do histórico.
 if(location.search)history.replaceState(null,'',location.pathname+location.hash)
 const error=$('#error')
 const login=new URL('login/',aspieApi.raiz).href
 function say(texto,ok=false){error.textContent=texto;error.classList.toggle('ok',ok)}

 // Envia o formulário: confere a senha, trava o botão, mostra erro por campo e foca o campo errado.
 function enviar(form,acao){
  form.oninput=()=>{
   say('')
   for(const el of form.querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid')
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   const senha=form.querySelector('[name=senha]')
   if(senha){
    const problema=problemaSenha(senha.value,form.querySelector('[name=senhaConfirmacao]').value)
    if(problema){say(problema);senha.setAttribute('aria-invalid','true');senha.focus();return}
   }
   const vazio=[...form.querySelectorAll('input[required]')].find(el=>!el.value.trim())
   if(vazio){say('Preencha o campo "'+form.querySelector('label[for="'+vazio.id+'"]').textContent+'".');vazio.setAttribute('aria-invalid','true');vazio.focus();return}
   const botao=form.querySelector('.submit')
   botao.disabled=true
   try{
    await acao(Object.fromEntries([...form.querySelectorAll('input[name]')].map(el=>[el.name,el.value])))
   }catch(erro){
    say(erro.message)
    aspieApi.marcarErros(form,erro)
   }finally{
    botao.disabled=false
   }
  }
 }

 const paginas={
  recuperar(){
   const token=params.get('token'),email=params.get('email')
   // O pedido de link fica ligado também com token: o link vencido volta para ele.
   enviar($('#pedir'),async dados=>{
    const r=await aspieApi.post('/api/auth/esqueci-senha',{email:dados.email.trim()})
    say(r.message,true)
   })
   if(!token||!email)return
   const nova=$('#nova')
   $('#pedir').hidden=true
   nova.hidden=false
   nova.querySelector('.submit').before(error)
   document.title='Criar nova senha | ASPIE'
   $('h1').textContent='Criar nova senha'
   $('.lead').textContent='Crie uma nova senha para '+email+'. Ao salvar, todas as sessões abertas da conta são encerradas.'
   enviar(nova,async dados=>{
    try{
     await aspieApi.post('/api/auth/nova-senha',{token,email,senha:dados.senha,senhaConfirmacao:dados.senhaConfirmacao})
    }catch(erro){
     if(!erro.errors?.token&&!erro.errors?.email)throw erro
     // Link vencido ou adulterado: volta para o pedido de um link novo, com o e-mail já preenchido.
     nova.hidden=true
     $('#pedir').hidden=false
     $('#pedir .submit').before(error)
     $('#email').value=email
     $('h1').textContent='Recuperar senha'
     document.title='Recuperar senha | ASPIE'
     say(erro.message)
     $('#email').focus()
     return
    }
    location.replace(login+'?senha=1')
   })
  },
  convite(){
   const token=params.get('token')
   if(!token){say('Este link de convite está incompleto. Abra o link do e-mail de novo.');$('form').hidden=true;return}
   enviar($('form'),async dados=>{
    await aspieApi.post('/api/auth/aceitar-convite',{token,nome:dados.nome.trim(),senha:dados.senha,senhaConfirmacao:dados.senhaConfirmacao})
    location.replace(login+'?convite=1')
   })
  },
  // Convite de acesso da associada cadastrada pela diretoria (e-mail com /login/definir-senha/?token=...).
  definir(){
   const token=params.get('token')
   if(!token){say('Este link está incompleto. Abra o link do e-mail de novo.');$('form').hidden=true;return}
   enviar($('form'),async dados=>{
    await aspieApi.post('/api/publico/associadas/definir-senha',{token,senha:dados.senha,senhaConfirmacao:dados.senhaConfirmacao})
    location.replace(login+'?senha=1')
   })
  },
  async confirmar(){
   const url=urlVerificacao(params)
   const reenviar=$('#reenviar')
   reenviar.onclick=async()=>{
    reenviar.disabled=true
    try{say((await aspieApi.post('/api/auth/verificar-email/reenviar')).message,true)}
    catch(erro){say(erro.message)}
    finally{reenviar.disabled=false}
   }
   if(!url){say('Este link de confirmação está incompleto. Abra o link do e-mail de novo ou peça um novo.');reenviar.hidden=false;return}
   try{
    const r=await aspieApi.get(url,{redirecionar:false})
    $('.lead').textContent='Tudo certo.'
    say(r.message,true)
    $('#entrar').hidden=false
   }catch(erro){
    $('.lead').textContent='Não foi possível confirmar.'
    say(erro.status===403?'Este link de confirmação é inválido ou venceu (ele vale 60 minutos). Peça um novo: se precisar, entre com sua senha primeiro.':erro.message)
    reenviar.hidden=false
   }
  },
  async trocar(){
   const form=$('form'),botao=form.querySelector('.submit')
   enviar(form,async dados=>{
    const r=await aspieApi.post('/api/auth/trocar-senha',dados)
    form.reset()
    say(r.message,true)
   })
   // Só libera depois de conferir a sessão; 401 manda para o login e volta para cá.
   botao.disabled=true
   try{await aspieApi.get('/api/auth/eu')}
   finally{botao.disabled=false}
  }
 }
 const pagina=paginas[document.body.dataset.conta]
 Promise.resolve(pagina?.()).catch(erro=>say(erro.message))
 return {problemaSenha,urlVerificacao}
})()
if(typeof module==='object')module.exports=aspieConta
