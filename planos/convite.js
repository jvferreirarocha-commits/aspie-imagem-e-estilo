;(()=>{
 const $=selector=>document.querySelector(selector)
 const section=$('#junte-se')
 const fields=[...section.querySelectorAll('.eyebrow,h2 span,em,p,a span:first-child,img')]
 const copy={
  'pt-BR':fields.map(el=>el.alt||el.textContent),
  en:['Join ASPIE','Together, we shape','the future of our profession.','Join a community that shares knowledge, builds connections and strengthens image and style consulting across Brazil. You can be part of the next chapter.','Join ASPIE','Contact us','Professionals wave at the camera during an ASPIE gathering'],
  es:['Únete a ASPIE','El futuro de nuestra profesión','lo construimos juntos.','Forma parte de una comunidad que comparte conocimientos, crea vínculos y fortalece la consultoría de imagen y estilo en todo Brasil. Tú puedes ser parte del próximo capítulo.','Asóciate','Contáctanos','Profesionales saludan a la cámara en un encuentro de ASPIE']
 }
 function render(){
 const lang=document.documentElement.lang
 fields.forEach((el,i)=>el[el.tagName==='IMG'?'alt':'textContent']=copy[lang][i])
 }
 render()
 new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']})
 const observer=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){section.classList.add('reveal');observer.disconnect()}
 })
 observer.observe(section)
})()
