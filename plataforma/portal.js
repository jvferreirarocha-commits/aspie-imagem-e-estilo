if(location.hash==='#configuracoes')window.opener=null
const $=s=>document.querySelector(s)
const mobile=matchMedia('(max-width:700px)')
function session(){
 if(sessionStorage.getItem('aspie-demo')!=='1'){
  location.replace('../login/')
  return
 }
 document.body.hidden=false
}
session()
window.addEventListener('pageshow',session)
window.addEventListener('pagehide',()=>document.body.hidden=true)
function sidebar(open){
 document.body.classList.toggle('closed',!open)
 $('#sidebar').inert=!open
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
 $('#notifications p').textContent=empty
 $('#profile').setAttribute('aria-label',profile)
 $('#edit').textContent=lang==='en'?'Edit profile':'Editar perfil'
 renderProfile()
 $('#logout').textContent=logout
 const title=lang==='en'?'Settings':lang==='es'?'Configuración':'Configurações'
 $('#settings').title=title
 $('#settings').setAttribute('aria-label',title)
 $('#preferences h1').textContent=title
 window.dispatchEvent(new Event('aspie-language'))
 $('#support span').textContent=lang==='en'?'WhatsApp support':lang==='es'?'Soporte por WhatsApp':'Suporte por WhatsApp'
 route()
}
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
 if(e.key!=='Escape')return
 if(active){active.focus();closePanel()}
 else{sidebar(false);$('#menu').focus()}
})
$('#logout').onclick=()=>{
 sessionStorage.removeItem('aspie-demo')
 location.replace('../login/')
}
function renderProfile(){
 const name=JSON.parse(localStorage.getItem('aspie-demo-name')||'null')?.value||'Marina Costa'
 $('#account strong').textContent=name
 const lang=document.documentElement.lang
 const hello=lang==='en'?'Hello':lang==='es'?'¡Hola':'Olá'
 $('#greeting').textContent=hello+', '+name.trim().split(/\s+/)[0]+'!'
 const photo=localStorage.getItem('aspie-demo-photo')
 if(photo?.startsWith('data:image/jpeg;base64,')){
  const img=new Image()
  img.alt=''
  img.src=photo
  $('#profile').replaceChildren(img)
 }
}
window.addEventListener('pageshow',renderProfile)
window.addEventListener('storage',renderProfile)
function route(){
 const settings=location.hash==='#configuracoes'
 const title=settings?$('#settings').title:'Home'
 $('#preferences').hidden=!settings
 $('main').setAttribute('aria-label',title)
 document.title=title+' | ASPIE'
 $('#home').setAttribute('aria-current',settings?'false':'page')
 $('#settings').setAttribute('aria-current',settings?'page':'false')
}
window.addEventListener('hashchange',route)
$('#settings').onclick=()=>{if(mobile.matches)sidebar(false)}

window.addEventListener('storage',e=>{
 if(e.key==='aspie-lang')translate(e.newValue)
 if(e.key==="aspie-demo-end")$('#logout').click()
})
