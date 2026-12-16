const $=s=>document.querySelector(s)
const isJoin=!!$('#member')
const labels={
 'pt-BR':['Voltar ao login','Cadastro','Preencha seus dados para solicitar sua associação.','Nome','Sobrenome','CPF','Telefone','E-mail','Modalidade de associação','Selecione uma modalidade','Membro Efetivo','Membro Estudante','Membro Afiliado','Membro Honorário','Criar senha','Cadastrar-se','Seu nome','Seu sobrenome','Crie sua senha','Mostrar senha','Ocultar senha','Certificado de formação em Consultoria de Imagem','Comprovante de matrícula','Anexar documento','Informe o telefone com DDD.','O cadastro ainda não está disponível. Nenhum dado foi enviado.','Recuperar senha','Informe o e-mail cadastrado para receber o link de redefinição de senha.','E-mail cadastrado','Enviar link de recuperação','O envio ainda não está disponível. Nenhum e-mail foi enviado.','A imagem nos une.','O futuro, construímos juntos.'],
 en:['Back to login','Register','Enter your details to apply for membership.','First name','Last name','CPF','Phone','Email','Membership category','Choose a category','Full member','Student member','Affiliate member','Honorary member','Create a password','Register','First name','Last name','Create your password','Show password','Hide password','Image consulting course certificate','Proof of enrollment','Attach document','Enter a phone number with area code.','Registration is not available yet. No information was sent.','Reset password','Enter your registered email address to receive a password reset link.','Registered email','Send reset link','Email delivery is not available yet. No email was sent.','Image brings us together.','Together, we shape the future.'],
 es:['Volver al inicio de sesión','Registro','Completa tus datos para solicitar la afiliación.','Nombre','Apellido','CPF','Teléfono','Correo electrónico','Modalidad de afiliación','Selecciona una modalidad','Miembro efectivo','Miembro estudiante','Miembro afiliado','Miembro honorario','Crear contraseña','Registrarse','Tu nombre','Tu apellido','Crea tu contraseña','Mostrar contraseña','Ocultar contraseña','Certificado de formación en Consultoría de Imagen','Comprobante de matrícula','Adjuntar documento','Ingresa el teléfono con código de área.','El registro aún no está disponible. No se enviaron datos.','Recuperar contraseña','Ingresa tu correo registrado para recibir el enlace de recuperación.','Correo registrado','Enviar enlace','El envío aún no está disponible. No se envió ningún correo.','La imagen nos une.','El futuro lo construimos juntos.']
}
let lang='pt-BR'
try{const saved=localStorage.getItem('aspie-lang');if(Object.hasOwn(labels,saved))lang=saved}catch{}
document.documentElement.lang=lang
const t=labels[lang]
$('.back span').textContent=t[0]
$('aside span').textContent=t[31]
$('aside em').textContent=t[32]
const fields=isJoin?'h1,.lead,label:not(#proof),option,.submit':'h1,.lead,label,.submit'
document.querySelectorAll(fields).forEach((el,i)=>el.textContent=t[i+(isJoin?1:26)])
document.title=$('h1').textContent+' | ASPIE'
if(isJoin){
 const file=$('#file'),type=$('#member'),phone=$('#phone'),pwd=$('#password'),eye=$('#show')
 $('#first').placeholder=t[16]
 $('#last').placeholder=t[17]
 pwd.placeholder=t[18]
 eye.setAttribute('aria-label',t[19])
 eye.onclick=()=>{
  const reveal=pwd.type==='password'
  pwd.type=reveal?'text':'password'
  eye.setAttribute('aria-pressed',String(reveal))
  eye.setAttribute('aria-label',t[reveal?20:19])
 }
 function updateFile(){ $('#filename').textContent=file.files[0]?.name||t[23] }
 function choose(){
  const needed=['full','student'].includes(type.value)
  $('#attachment').hidden=!needed
  file.disabled=!needed
  file.required=needed
  $('#proof').textContent=t[type.value==='full'?21:22]
  updateFile()
 }
 type.onchange=()=>{file.value='';choose()}
 file.onchange=updateFile
 window.addEventListener('pageshow',choose)
 choose()
 $('#cpf').oninput=e=>{
  const input=e.target
  input.value=input.value.replace(/\D/g,'').slice(0,11).replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,(all,a,b,offset)=>offset===8?a+'-'+b:all)
 }
 phone.oninput=()=>{
  const digits=phone.value.replace(/\D/g,'').slice(0,11)
  phone.value=digits.replace(/^(\d{2})(\d)/,'($1) $2').replace(/(\d{4,5})(\d{4})$/,'$1-$2')
  phone.setCustomValidity(digits.length<10?t[24]:'')
 }
}
$('form').oninput=()=>$('#error').textContent=''
$('form').onsubmit=e=>{
 e.preventDefault()
 if(isJoin){$('#password').value='';$('#file').value='';$('#filename').textContent=t[23]}
 $('#error').textContent=t[isJoin?25:30]
}
