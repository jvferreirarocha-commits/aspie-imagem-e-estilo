const $=s=>document.querySelector(s)
const lang=localStorage.getItem('aspie-lang')
const t=(pt,en,es)=>lang==='en'?en:lang==='es'?es:pt
document.documentElement.lang=t('pt-BR','en','es')
const prefix='aspie-demo-'
const fields={
 nickname:[t('Apelido','Nickname','Apodo'),'','text'],
 email:[t('E-mail','Email','Correo electrónico'),aspieSessao.pessoa()?.email||'','email'],
 tel:[t('Telefone','Phone','Teléfono'),'(41) 90000-0000','tel']
}
const title=t('Editar perfil','Edit profile','Editar perfil')
document.title=title+' | ASPIE'
$('h1').textContent=title
$('a span').textContent=t('Voltar à Home','Back to Home','Volver a Home')
$('aside span').textContent=t('Seu perfil.','Your profile.','Tu perfil.')
$('aside em').textContent=t('Sua identidade na ASPIE.','Your identity at ASPIE.','Tu identidad en ASPIE.')
$('#plan').textContent=t(['Membro efetivo','Membro estudante','Membro afiliado','Membro honorário'],['Full member','Student member','Affiliate member','Honorary member'],['Miembro efectivo','Miembro estudiante','Miembro afiliado','Miembro honorario'])[aspieSessao.indiceModalidade(aspieSessao.pessoa())]??aspieSessao.pessoa()?.associada?.modalidade??''
$('#name').textContent=aspieSessao.pessoa()?.nome||''
$('#photo').setAttribute('aria-label',t('Alterar foto','Change photo','Cambiar foto'))
$('#discard').textContent=t('Descartar','Discard','Descartar')
$('#save').textContent=t('Confirmar','Confirm','Confirmar')
const modal=$('dialog')
const say=s=>$('#status').textContent=s
const read=k=>JSON.parse(localStorage.getItem(prefix+k)||'null')||{value:fields[k][1]}
const unavailable=()=>say(t('Não foi possível salvar neste navegador.','Unable to save in this browser.','No se pudo guardar en este navegador.'))
function avatar(){
 $('#initials').textContent=$('#name').textContent.split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()
 const data=localStorage.getItem(prefix+'photo'),img=$('#photo img')
 if(data?.startsWith('data:image/jpeg;base64,')){
  img.src=data
  img.hidden=false
  $('#initials').hidden=true
 }
}
function normalize(k,s){
 s=s.trim()
 if(k==='nickname')return s.replace(/\s+/g,' ')
 if(k==='tel'){
  const n=s.replace(/[^0-9]/g,'')
  if(/^[\d ()+.-]+$/.test(s)&&/^\d{10,11}$/.test(n))return '('+n.slice(0,2)+') '+n.slice(2,-4)+'-'+n.slice(-4)
 }
 return s
}
function valid(k,v){
 if(k==='nickname')return true
 if(k==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
 return /^\+?[\d ().-]+$/.test(v)&&/^\d{10,15}$/.test(v.replace(/\D/g,''))
}
const refresh={}
for(const [key,[label,initial,type]] of Object.entries(fields)){
 const box=$('#'+key)
 box.innerHTML='<div class="row"><input autocomplete="off"><button><svg aria-hidden="true"><use/></svg></button></div>'
 const input=box.querySelector('input'),button=box.querySelector('button')
 input.type=type
 input.maxLength=key==='nickname'?40:key==='tel'?24:254
 input.setAttribute('aria-label',label)
 if(key==='nickname')input.placeholder=t('Como quer ser chamado?','How should we call you?','¿Cómo te llamamos?')
 {
  const group=document.createElement('div'),caption=document.createElement('label')
  caption.textContent=label
  input.id='field-'+key
  caption.htmlFor=input.id
  input.before(group)
  group.append(caption,input)
 }
 let saved
 const changed=()=>normalize(key,input.value)!==saved.value
 function icon(){
  const ready=changed()
  button.classList.toggle('ready',ready)
  button.querySelector('use').setAttribute('href',ready?'#check':'#pen')
  button.setAttribute('aria-label',(ready?t('Confirmar','Confirm','Confirmar'):t('Editar','Edit','Editar'))+' '+label)
 }
 function reset(){
  saved=read(key)
  input.value=saved.value
  input.readOnly=true
  icon()
 }
 refresh[key]=reset
 reset()
 function edit(){
  input.readOnly=false
  input.focus()
  input.select()
 }
 input.onclick=edit
 input.oninput=()=>{icon();say('')}
 input.onkeydown=e=>{
  if(e.key==='Escape')reset()
  if(e.key==='Enter'){e.preventDefault();button.click()}
 }
 input.onblur=()=>{if(!changed())reset()}
 button.onclick=()=>{
  if(!changed()){edit();return}
  const value=normalize(key,input.value)
  if(!valid(key,value)||input.validity.typeMismatch){
   say(t('Confira o campo ','Check the field ','Revisa el campo ')+label+'.')
   input.focus()
   return
  }
  $('#question').textContent=t('Confirmar alteração?','Confirm change?','¿Confirmar el cambio?')
  $('#newValue').textContent=label+' · '+(value||t('Usar o primeiro nome','Use first name','Usar el primer nombre'))
  $('#card').hidden=key!=='nickname'
  $('#card').textContent=t('O apelido aparece na plataforma. A carteirinha mantém seu nome completo.','Your nickname appears on the platform. Your card keeps your full name.','Tu apodo aparece en la plataforma. La credencial conserva tu nombre completo.')
  modal.onclose=reset
  $('#save').onclick=()=>{
   try{
    localStorage.setItem(prefix+key,JSON.stringify({value}))
    avatar()
    say(t('Alteração salva.','Change saved.','Cambio guardado.'))
   }catch{unavailable()}
   modal.close()
  }
  modal.showModal()
 }
}
$('#discard').onclick=()=>modal.close()
$('#photo').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
  const bitmap=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=480
  const ctx=canvas.getContext('2d'),s=Math.min(bitmap.width,bitmap.height)
  ctx.fillStyle='#f8f4ed'
  ctx.fillRect(0,0,480,480)
  ctx.drawImage(bitmap,(bitmap.width-s)/2,(bitmap.height-s)/2,s,s,0,0,480,480)
  bitmap.close()
  localStorage.setItem(prefix+'photo',canvas.toDataURL('image/jpeg',.89))
  avatar()
  say(t('Foto atualizada.','Photo updated.','Foto actualizada.'))
 }catch{say(t('Não foi possível salvar a foto. Use JPG, PNG ou WebP.','Unable to save photo. Use JPG, PNG or WebP.','No se pudo guardar la foto. Usa JPG, PNG o WebP.'))}
}
const address=addressFields($('#profileAddress'))
const addressForm=$('#addressForm')
const addressButton=$('#editAddress')
$('#addressLabel').textContent=t('Endereço','Address','Dirección')
addressButton.setAttribute('aria-label',t('Editar endereço','Edit address','Editar dirección'))
$('#cancelAddress').textContent=t('Cancelar','Cancel','Cancelar')
$('#saveAddress').textContent=t('Salvar endereço','Save address','Guardar dirección')
function displayAddress(){
 const data=JSON.parse(localStorage.getItem(prefix+'address')||'null')||{}
 address.load(data)
 $('#addressText').textContent=[data.street,data.number,data.complement,data.cep].filter(Boolean).join(', ')||t('Adicionar endereço','Add address','Añadir dirección')
 addressForm.hidden=true
 addressButton.setAttribute('aria-expanded','false')
}
refresh.address=displayAddress
addressButton.onclick=()=>{
 if(!addressForm.hidden){displayAddress();return}
 say('')
 addressForm.hidden=false
 addressButton.setAttribute('aria-expanded','true')
 $('#cep').focus()
}
$('#cancelAddress').onclick=()=>{displayAddress();addressButton.focus()}
addressForm.onsubmit=e=>{
 e.preventDefault()
 try{
  localStorage.setItem(prefix+'address',JSON.stringify(address.value()))
  displayAddress()
  addressButton.focus()
  say(t('Endereço salvo.','Address saved.','Dirección guardada.'))
 }catch{unavailable()}
}

function start(){
 if(sessionStorage.getItem('aspie-demo')==='overdue'){location.replace('../');return}
 if(sessionStorage.getItem('aspie-demo')!=='1'){location.replace('../../login/');return}
 Object.values(refresh).forEach(f=>f())
 avatar()
 document.body.hidden=false
}
window.addEventListener('pageshow',start)
window.addEventListener('pagehide',()=>document.body.hidden=true)
window.addEventListener('storage',e=>{
 if(e.key?.startsWith(prefix)){refresh[e.key.slice(prefix.length)]?.();avatar()}
})
start()
function sizeProfile(){
 document.documentElement.style.fontSize=(Number(localStorage.getItem('aspie-demo-text'))||16)+'px'
}
sizeProfile()
window.addEventListener('storage',e=>{
 if(e.key==='aspie-demo-text')sizeProfile()
 if(e.key==='aspie-demo-end'){
  sessionStorage.removeItem('aspie-demo')
  location.replace('../../login/')
 }
})
