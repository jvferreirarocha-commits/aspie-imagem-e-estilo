;(()=>{
 const section=document.querySelector('#certificacoes')
 const fields=[...section.querySelectorAll('.eyebrow,.cert-soon,h2 span,em,p,li span,li div,img')]
 const original=fields.map(item=>item.alt||item.textContent)
 const translations={
  en:['ASPIE certifications','Coming soon','Recognition for your','professional journey','ASPIE is developing a certification program for full members. The proposal includes three levels of recognition for image consultants.','Level 01','Recognized Image Consultant','Level 02','Full Recognized Image Consultant','Level 03','Master Recognized Image Consultant','A person holding an ASPIE founding member certificate'],
  es:['Certificaciones ASPIE','Próximamente','Reconocimiento a tu','trayectoria profesional','ASPIE está desarrollando un programa de certificación para miembros efectivos. La propuesta contempla tres niveles de reconocimiento para profesionales de la consultoría de imagen.','Nivel 01','Consultor de Imagen Reconocido','Nivel 02','Consultor de Imagen Reconocido Pleno','Nivel 03','Consultor de Imagen Reconocido Máster','Una persona sostiene un certificado de miembro fundador de ASPIE']
 }
 function render(){
  const words=translations[document.documentElement.lang]||original
  fields.forEach((item,i)=>{item[item.tagName==='IMG'?'alt':'textContent']=words[i]})
 }
 render()
 new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']})
 const observer=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){section.classList.add('reveal');observer.disconnect()}
 })
 observer.observe(section)
})()
