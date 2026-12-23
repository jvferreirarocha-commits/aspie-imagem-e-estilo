const isOverdue=sessionStorage.getItem('aspie-demo')==='overdue'
if(!isOverdue&&location.hash==='#configuracoes')location.replace('./configuracoes/')
const $=s=>document.querySelector(s)
const mobile=matchMedia('(max-width:700px)')
function session(){
 const state=sessionStorage.getItem('aspie-demo')
 if((state==='overdue')!==isOverdue){location.reload();return}
 if(!isOverdue&&state!=='1'){
  location.replace('../login/')
  return
 }
 if(!isOverdue||document.body.classList.contains('suspended'))document.body.hidden=false
}
session()
window.addEventListener('pageshow',session)
window.addEventListener('pagehide',()=>document.body.hidden=true)
function sidebar(open){
 document.body.classList.toggle('closed',!open)
 $('#sidebar').inert=isOverdue||!open
 $('#menu').setAttribute('aria-expanded',String(open))
}
sidebar(!mobile.matches)
mobile.addEventListener('change',e=>sidebar(!e.matches))
$('#menu').onclick=()=>sidebar($('#sidebar').inert)
$('main').onclick=()=>{if(mobile.matches)sidebar(false)}
$('#home').onclick=e=>{if(!location.hash)e.preventDefault();if(mobile.matches)sidebar(false)}
const labels={
 'pt-BR':['br','Idioma','Notificações','Nenhuma notificação no momento.','Perfil','Conta de demonstração','Sair'],
 es:['es','Idioma','Notificaciones','No hay notificaciones.','Perfil','Cuenta de demostración','Cerrar sesión'],
 en:['us','Language','Notifications','No notifications yet.','Profile','Demo account','Sign out']
}
function translate(lang){
 if(!Object.hasOwn(labels,lang))lang='pt-BR'
 document.documentElement.lang=lang
 const [flag,language,bell,empty,profile,demo,logout]=labels[lang]
 $('#language use').setAttribute('href','#'+flag)
 for(const option of $('#languages').children)option.setAttribute('aria-pressed',String(option.lang===lang))
 $('#language').setAttribute('aria-label',language)
 $('#bell').setAttribute('aria-label',bell)
 $('#notifications strong').textContent=bell
 $('#notifications>p').textContent=empty
 alertsControl.sync()
 $('#profile').setAttribute('aria-label',profile)
 $('#edit').textContent=lang==='en'?'Edit profile':'Editar perfil'
 renderProfile()
 $('#logout').textContent=logout
 const title=lang==='en'?'Settings':lang==='es'?'Configuración':'Configurações'
 $('#settings').title=title
 $('#settings').setAttribute('aria-label',title)
 $('#backBoard span').textContent=lang==='en'?'Back to board':lang==='es'?'Volver a la dirección':'Voltar à diretoria'
 $('#support span').textContent=lang==='en'?'WhatsApp support':lang==='es'?'Soporte por WhatsApp':'Suporte por WhatsApp'
}
alertsControl.mount($('#notifications strong'))
translate(localStorage.getItem('aspie-lang'))
let active
function closePanel(){
 if(!active)return
 active.nextElementSibling.hidden=true
 active.setAttribute('aria-expanded','false')
 active=null
}
for(const button of document.querySelectorAll('.tools>div>button')){
 button.onclick=()=>{
  const open=button!==active
  closePanel()
  if(open){
   active=button
   button.setAttribute('aria-expanded','true')
   button.nextElementSibling.hidden=false
  }
 }
}
for(const option of $('#languages').children)option.onclick=()=>{
 translate(option.lang)
 localStorage.setItem('aspie-lang',option.lang)
 closePanel()
 $('#language').focus()
}
for(const event of ['click','focusin'])document.addEventListener(event,e=>{
 if(active&&!active.parentElement.contains(e.target))closePanel()
})
document.addEventListener('keydown',e=>{
 if(isOverdue||e.key!=='Escape')return
 if(active){active.focus();closePanel()}
 else{sidebar(false);$('#menu').focus()}
})
const previewMode=sessionStorage.getItem('aspie-member-preview')==='1'&&!isOverdue
$('#backBoard').hidden=!previewMode
$('#backBoard').onclick=()=>{
 window.close()
 setTimeout(()=>alert('Feche esta aba para voltar ao painel da diretoria.'),250)
}
$('#logout').onclick=()=>aspieSessao.sair()
function renderProfile(){
 const pessoa=aspieSessao.pessoa()
 const apelido=pessoa?.associada?.apelido
 $('#account strong').textContent=apelido||pessoa?.nome||''
 const lang=document.documentElement.lang
 const hello=lang==='en'?'Hello':lang==='es'?'¡Hola':'Olá'
 $('#greeting').textContent=hello+', '+aspieSessao.primeiroNome(pessoa)+'!'
}
// Foto do perfil (link assinado da API). Sem foto, ou diretoria na prévia (403), fica o ícone.
function photoProfile(){
 if(isOverdue||!pessoaAssociada())return
 aspieConta.perfil().then(f=>{
  if(!f.foto?.url)return
  const img=new Image()
  img.alt=''
  img.src=f.foto.url
  $('#profile').replaceChildren(img)
 },()=>{})
}
const pessoaAssociada=()=>!!aspieSessao.pessoa()?.associada
window.addEventListener('pageshow',renderProfile)
photoProfile()

$('#settings').onclick=()=>{if(mobile.matches)sidebar(false)}

window.addEventListener('storage',e=>{
 if(e.key==='aspie-lang')translate(e.newValue)
 if(e.key==="aspie-demo-end")$('#logout').click()
})

function scaleHome(){
 const size=Number(localStorage.getItem('aspie-demo-text'))
 document.documentElement.style.setProperty('--text',([14,16,18,20].includes(size)?size:16)+'px')
}
scaleHome()
window.addEventListener('storage',scaleHome)
