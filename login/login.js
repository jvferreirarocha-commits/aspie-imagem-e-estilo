const $=s=>document.querySelector(s)
const identifier=$('#identifier'), password=$('#password'), show=$('#show'), error=$('#error')
const messages={
 'pt-BR':['Mostrar senha','Ocultar senha','Informe um e-mail válido ou seu CPF com 11 dígitos.','Digite sua senha.','Acesso de demonstração. Confira o login e a senha.'],
 en:['Show password','Hide password','Enter a valid email address or an 11-digit CPF.','Enter your password.','Demo access. Check your login and password.'],
 es:['Mostrar contraseña','Ocultar contraseña','Ingresa un correo válido o tu CPF de 11 dígitos.','Ingresa tu contraseña.','Acceso de demostración. Revisa tu usuario y contraseña.']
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
 document.querySelectorAll('.back span,h1,.lead,label,.forgot,.submit,.register span,#signup,aside span,aside em').forEach((el,i)=>el.textContent=copy[i])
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
$('form').oninput=()=>{error.textContent=''}
$('form').onsubmit=e=>{
 e.preventDefault()
 const value=identifier.value.trim()
 const demo=['000','001','002'].includes(value)
 if(demo && password.value==='000'){
  password.value=''
  sessionStorage.removeItem('aspie-member-preview')
  sessionStorage.setItem('aspie-demo',value==='002'?'board':value==='001'?'overdue':'1')
  location.assign(value==='002'?'../diretoria/':'../plataforma/')
  return
 }
 if(!demo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)&&!/^([0-9]{11}|[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2})$/.test(value)){
  error.textContent=m[2];identifier.focus()
 }else if(!password.value){
  error.textContent=m[3];password.focus()
 }else{
  password.value='';error.textContent=m[4]
 }
}
