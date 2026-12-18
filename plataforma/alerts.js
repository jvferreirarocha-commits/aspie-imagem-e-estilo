const alertsControl=(()=>{
 const key=sessionStorage.getItem('aspie-demo')==='board'?'aspie-board-notifications':'aspie-demo-notifications'
 const enabled=()=>localStorage.getItem(key)!=='0'
 const words={
  'pt-BR':['Receber notificações','Ativadas','Desativadas','Ative as notificações para personalizar os avisos. Suas escolhas foram mantidas.'],
  en:['Receive notifications','On','Off','Turn on notifications to customize alerts. Your choices have been saved.'],
  es:['Recibir notificaciones','Activadas','Desactivadas','Activa las notificaciones para personalizar los avisos. Se conservaron tus preferencias.']
 }
 function sync(){
  const box=document.querySelector('#alerts-control')
  if(!box)return
  const on=enabled()
  const [title,yes,no,hint]=words[document.documentElement.lang]||words['pt-BR']
  const input=box.querySelector('input')
  input.checked=on
  box.querySelector('.alert-title').textContent=title
  box.querySelector('small').textContent=on?yes:no
  const table=document.querySelector('#detail table')
  if(table){
   table.classList.toggle('muted',!on)
   table.querySelectorAll('input[data-key]').forEach(option=>option.disabled=!on)
   const message=box.querySelector('p')
   message.textContent=hint
   message.hidden=on
  }
  const bell=document.querySelector('#bell')
  if(bell){
   bell.classList.toggle('muted',!on)
   document.querySelector('#notifications>p').hidden=!on
  }
 }
 function mount(parent){
  const box=document.createElement('div')
  box.id='alerts-control'
  box.innerHTML='<label><span><span class="alert-title" id="alert-title"></span><small></small></span><input type="checkbox" role="switch" aria-labelledby="alert-title"></label><p hidden></p>'
  box.querySelector('input').onchange=e=>{
   localStorage.setItem(key,e.target.checked?'1':'0')
   sync()
  }
  parent.after(box)
  sync()
 }
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)sync()})
 window.addEventListener('pageshow',sync)
 return {mount,sync,enabled}
})()
