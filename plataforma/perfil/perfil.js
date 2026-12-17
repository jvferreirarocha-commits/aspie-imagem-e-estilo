const $=s=>document.querySelector(s)
const lang=localStorage.getItem('aspie-lang')
const t=(pt,en,es)=>lang==='en'?en:lang==='es'?es:pt
document.documentElement.lang=t('pt-BR','en','es')
const prefix='aspie-demo-'
const fields={
 name:[t('Nome','Name','Nombre'),'Marina Costa','text'],
 email:[t('E-mail','Email','Correo electrónico'),'marina@example.com','email'],
 tel:[t('Telefone','Phone','Teléfono'),'(41) 90000-0000','tel']
}
const title=t('Editar perfil','Edit profile','Editar perfil')
document.title=title+' | ASPIE'
$('h1').textContent=title
$('a span').textContent=t('Voltar à Home','Back to Home','Volver a Home')
$('aside span').textContent=t('Seu perfil.','Your profile.','Tu perfil.')
$('aside em').textContent=t('Sua identidade na ASPIE.','Your identity at ASPIE.','Tu identidad en ASPIE.')
$('#plan').textContent=t('Membro efetivo','Full member','Miembro efectivo')
$('#photo').setAttribute('aria-label',t('Alterar foto','Change photo','Cambiar foto'))
$('#discard').textContent=t('Descartar','Discard','Descartar')
$('#save').textContent=t('Confirmar','Confirm','Confirmar')
const modal=$('dialog')
const say=s=>$('#status').textContent=s
const read=k=>JSON.parse(localStorage.getItem(prefix+k)||'null')||{value:fields[k][1],until:0}
const date=n=>new Date(n).toLocaleString(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short'})
const deadline=()=>{const d=new Date();return d.setDate(d.getDate()+60)}
const unavailable=()=>say(t('Não foi possível salvar neste navegador.','Unable to save in this browser.','No se pudo guardar en este navegador.'))
function avatar(){
 $('#initials').textContent=read('name').value.split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()
 const data=localStorage.getItem(prefix+'photo'),img=$('#photo img')
 if(data?.startsWith('data:image/jpeg;base64,')){
  img.src=data
  img.hidden=false
  $('#initials').hidden=true
 }
}
function normalize(k,s){
 s=s.trim()
 if(k==='name')return s.replace(/\s+/g,' ')
 if(k==='tel'){
  const n=s.replace(/[^0-9]/g,'')
  if(/^[\d ()+.-]+$/.test(s)&&/^\d{10,11}$/.test(n))return '('+n.slice(0,2)+') '+n.slice(2,-4)+'-'+n.slice(-4)
 }
 return s
}
function valid(k,v){
 if(k==='name')return /\p{L}/u.test(v)
 if(k==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
 return /^\+?[\d ().-]+$/.test(v)&&/^\d{10,15}$/.test(v.replace(/\D/g,''))
}
const refresh={}
for(const [key,[label,initial,type]] of Object.entries(fields)){
 const box=$('#'+key)
 box.innerHTML='<div class="row"><input autocomplete="off"><button><svg aria-hidden="true"><use/></svg></button></div><small hidden></small>'
 const input=box.querySelector('input'),button=box.querySelector('button'),note=box.querySelector('small')
 input.type=type
 input.maxLength=key==='name'?80:key==='tel'?24:254
 input.setAttribute('aria-label',label)
 if(key!=='name'){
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
  button.querySelector('use').setAttribute('href',button.disabled?'#lock':ready?'#check':'#pen')
  button.setAttribute('aria-label',(button.disabled?t('Bloqueado','Locked','Bloqueado'):ready?t('Confirmar','Confirm','Confirmar'):t('Editar','Edit','Editar'))+' '+label)
 }
 function reset(){
  saved=read(key)
  input.value=saved.value
  input.readOnly=true
  button.disabled=saved.until>Date.now()
  note.hidden=!button.disabled
  note.textContent=button.disabled?t('Nova alteração disponível em ','Next change available on ','Podrás cambiarlo el ')+date(saved.until):''
  icon()
 }
 refresh[key]=reset
 reset()
 function edit(){
  if(button.disabled&&read(key).until<=Date.now())reset()
  if(button.disabled||!input.readOnly)return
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
  if(read(key).until>Date.now()){reset();return}
  $('#question').textContent=t('Confirmar alteração?','Confirm change?','¿Confirmar el cambio?')
  $('#newValue').textContent=label+' · '+value
  $('#policy').textContent=t('Você só poderá alterar este campo novamente em 60 dias, a partir de ','You can change this field again in 60 days, starting on ','Solo podrás cambiar este campo de nuevo en 60 días, a partir del ')+date(deadline())+'.'
  $('#card').hidden=key!=='name'
  $('#card').textContent=t('O novo nome aparecerá apenas na plataforma. O nome na sua carteirinha não será alterado.','Only your platform name will change. Your membership card will keep its original name.','El cambio de nombre solo se aplica a la plataforma. Tu credencial conservará el nombre original.')
  modal.onclose=reset
  $('#save').onclick=()=>{
   if(read(key).until>Date.now()){modal.close();return}
   try{
    localStorage.setItem(prefix+key,JSON.stringify({value,until:deadline()}))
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
function start(){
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
