const $=s=>document.querySelector(s)
const identifier=$('#identifier'), password=$('#password'), show=$('#show'), error=$('#error')
const messages={
 'pt-BR':['Mostrar senha','Ocultar senha','Informe um e-mail válido ou seu CPF com 11 dígitos.','Digite sua senha.','Confira o CPF: os dígitos não conferem.','Entrando…','E-mail confirmado. Entre com sua senha.','Senha alterada. Entre com a nova senha.','Convite aceito. Entre com o e-mail do convite e a senha que você criou.','Lembrar de mim','Acesso bloqueado. Fale com a diretoria da ASPIE.'],
 en:['Show password','Hide password','Enter a valid email address or an 11-digit CPF.','Enter your password.','Check your CPF: the digits do not match.','Signing in…','Email confirmed. Sign in with your password.','Password changed. Sign in with your new password.','Invitation accepted. Sign in with the invited email and the password you created.','Remember me','Access blocked. Please contact the ASPIE board.'],
 es:['Mostrar contraseña','Ocultar contraseña','Ingresa un correo válido o tu CPF de 11 dígitos.','Ingresa tu contraseña.','Revisa tu CPF: los dígitos no coinciden.','Entrando…','Correo confirmado. Ingresa con tu contraseña.','Contraseña cambiada. Ingresa con la nueva contraseña.','Invitación aceptada. Ingresa con el correo de la invitación y la contraseña que creaste.','Recordarme','Acceso bloqueado. Habla con la dirección de ASPIE.']
}
let lang='pt-BR'
try{const saved=localStorage.getItem('aspie-lang');if(Object.hasOwn(messages,saved))lang=saved}catch{}
const m=messages[lang]
const copy={
 en:['Back to the site','Sign in','Access your ASPIE account.','Email or CPF','Password','Forgot your password?','Sign in','Not a member yet?','Register and join','Image brings us together.','Together, we shape the future.','Enter your email or CPF','Enter your password'],
 es:['Volver al sitio','Iniciar sesión','Accede a tu cuenta de ASPIE.','Correo electrónico o CPF','Contraseña','¿Olvidaste tu contraseña?','Entrar','¿Aún no eres miembro?','Regístrate y asóciate','La imagen nos une.','El futuro lo construimos juntos.','Ingresa tu correo o CPF','Ingresa tu contraseña']
}[lang]
if(copy){
 document.documentElement.lang=lang
 document.title=copy[1]+' | ASPIE'
 document.querySelectorAll('.back span,h1,.lead,label[for],.forgot,.submit,.register span,#signup,aside span,aside em').forEach((el,i)=>el.textContent=copy[i])
 identifier.placeholder=copy[11]
 password.placeholder=copy[12]
}
show.setAttribute('aria-label',m[0])
show.onclick=()=>{
 const visible=password.type==='password'
 password.type=visible?'text':'password'
 show.setAttribute('aria-label',m[Number(visible)])
 show.setAttribute('aria-pressed',String(visible))
}
$('.remember span').textContent=m[9]
const form=$('form'), submit=$('.submit'), params=new URLSearchParams(location.search)
const aviso=['verificado','senha','convite'].findIndex(k=>params.get(k)==='1')
function say(text,ok=false){error.textContent=text;error.classList.toggle('ok',ok)}
if(aviso>=0)say(m[6+aviso],true)
if(params.get('bloqueado')==='1')say(m[10])
// Retorno pedido pela página que mandou para cá (?retorno= ou, se outra tela redirecionou por cima, o guardado na aba).
const retorno=params.get('retorno')||sessionStorage.getItem('aspie-retorno')
function entrar(pessoa){
 sessionStorage.removeItem('aspie-retorno')
 sessionStorage.removeItem('aspie-member-preview')
 aspieSessao.guardar(pessoa)
 location.replace(new URL(aspieSessao.destino(pessoa,retorno,aspieApi.raiz.pathname),location.origin).href)
}
// Já tem sessão (aba nova, ou voltou ao login): segue direto.
aspieApi.get('/api/auth/eu',{redirecionar:false}).then(r=>entrar(r.data),erro=>{
 if(erro.status!==401)say(erro.message)
})
form.oninput=()=>{
 say('')
 for(const el of form.querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid')
}
form.onsubmit=async e=>{
 e.preventDefault()
 const value=identifier.value.trim()
 const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
 const cpf=!email&&aspieCpf.pareceCpf(value)&&aspieCpf.digitos(value).length===11
 if(!email&&!cpf){say(m[2]);identifier.setAttribute('aria-invalid','true');identifier.focus();return}
 if(cpf&&!aspieCpf.valido(value)){say(m[4]);identifier.setAttribute('aria-invalid','true');identifier.focus();return}
 if(!password.value){say(m[3]);password.setAttribute('aria-invalid','true');password.focus();return}
 submit.disabled=true
 const label=submit.textContent
 submit.textContent=m[5]
 try{
  const r=await aspieApi.post('/api/auth/login',{identificador:value,senha:password.value,lembrar:$('#remember').checked},{redirecionar:false})
  password.value=''
  entrar(r.data)
 }catch(erro){
  say(erro.message)
  if(erro.status===422){
   password.value=''
   if(!aspieApi.marcarErros(form,erro))identifier.focus()
  }
 }finally{
  submit.disabled=false
  submit.textContent=label
 }
}
