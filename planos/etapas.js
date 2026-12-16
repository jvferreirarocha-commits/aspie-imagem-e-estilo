;(()=>{
 const section=document.querySelector('#como-se-associar')
 const fields=[...section.querySelectorAll('.eyebrow,h2 span,em,h3,p,a')]
 const copy={
  'pt-BR':fields.map(f=>f.textContent),
  en:['Membership application','Join ASPIE in','a few steps','Gather your documents','Check the requirements for your membership category and have the necessary documents ready.','Open the portal','Click “Sign in” at the top right of the site. Then select “Cadastre-se” to register.','Complete your application','Enter your details, select your membership category and upload the required documents in the form.','Wait for approval','ASPIE will review your application. You will receive the payment link only after approval.','Open the portal','Ask a question'],
  es:['Proceso de afiliación','Únete a ASPIE en','pocos pasos','Prepara los documentos','Consulta los requisitos de tu modalidad y reúne los documentos necesarios.','Accede al portal','Haz clic en “Entrar” en la esquina superior derecha del sitio. Luego selecciona “Cadastre-se” para registrarte.','Completa el registro','Introduce tus datos, elige la modalidad de afiliación y envía los documentos a través del formulario.','Espera la aprobación','ASPIE revisará tu solicitud. Solo recibirás el enlace de pago una vez aprobada.','Acceder al portal','Resolver dudas']
 }
 function render(){
  const labels=copy[document.documentElement.lang]||copy['pt-BR']
  fields.forEach((el,i)=>el.textContent=labels[i])
 }
 render()
 new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']})
 const lines=[...section.querySelectorAll('li:not(:last-child)')]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function progress(){
  const top=lines[0].getBoundingClientRect().top
  const fraction=(innerHeight*.9-top)/(innerHeight*.55)
  lines.forEach((line,i)=>line.style.setProperty('--fill',(reduced.matches?100:Math.min(100,Math.max(0,(fraction*3-i)*100)))+'%'))
 }
 progress()
 addEventListener('scroll',progress,{passive:true})
 addEventListener('resize',progress)
 reduced.addEventListener('change',progress)
})()
