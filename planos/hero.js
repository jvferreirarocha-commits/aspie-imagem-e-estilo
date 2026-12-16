setupLanguage(lang=>{
 const [first,last,body,login,home,contact]={
  'pt-BR':['Planos de','associação','Conheça as modalidades, os valores e as certificações da ASPIE. Confira os requisitos e as etapas para se associar.','Entrar','Página inicial','Falar com a ASPIE pelo WhatsApp'],
  en:['Membership','plans','Explore ASPIE membership options, fees and certifications. Learn about the requirements and how to apply.','Sign in','Home','Contact ASPIE on WhatsApp'],
  es:['Planes de','afiliación','Conoce las modalidades, las tarifas y las certificaciones de ASPIE. Consulta los requisitos y los pasos para asociarte.','Entrar','Inicio','Contactar a ASPIE por WhatsApp']
 }[lang]
 const el=s=>document.querySelector(s)
 document.title=first+' '+last+' | ASPIE'
 el('h1 span').textContent=first
 el('h1 em').textContent=last
 el('.plans-hero p').textContent=body
 el('.login span').textContent=login
 el('.brand-home').setAttribute('aria-label','ASPIE · '+home)
 el('#whatsapp-fixo').setAttribute('aria-label',contact)
 el('#switcher use').setAttribute('href','#'+(lang==='pt-BR'?'br':lang==='en'?'us':'es'))
 el('#switcher').setAttribute('aria-label',(lang==='en'?'Language: ':'Idioma: ')+el('#languages [aria-pressed=true]').textContent.trim())
})

const members=document.querySelector('#modalidades')
const parts=[...members.querySelectorAll('.eyebrow,h2 span,h2 em,p,.guide span,dt span,dd')]
const categories={
 'pt-BR':parts.map(part=>part.textContent),
 en:['Membership categories','Find your place','at ASPIE','Are you studying image consulting, working with clients or pursuing a related profession? Find the category that fits your training and experience.','Ask our team',
 'Student Member','For students enrolled in an image consulting course of at least 140 hours. Please provide proof of enrollment from your school.',
 'Full Member','For practicing image consultants with a certificate showing at least 140 hours of training in image consulting.',
 'Affiliate Member','For professionals in related fields who help people develop their personal image or style.',
 'Honorary Member','Recognition for emeritus members aged 60 or older with at least 15 years of experience in image consulting.'],
 es:['Modalidades de asociación','Encuentra tu','lugar en ASPIE','¿Estudias asesoría de imagen, ya atiendes a clientes o trabajas en un área afín? Consulta qué categoría corresponde a tu formación y experiencia.','Consulta con el equipo',
 'Miembro Estudiante','Para quienes cursan una formación en asesoría de imagen de al menos 140 horas. Presenta un comprobante de matrícula emitido por tu centro de estudios.',
 'Miembro Efectivo','Para profesionales en activo que cuentan con un certificado de al menos 140 horas de formación en asesoría de imagen.',
 'Miembro Afiliado','Para profesionales de áreas afines que ayudan a otras personas a desarrollar su imagen personal o su estilo.',
 'Miembro Honorario','Reconocimiento para miembros eméritos de 60 años o más con al menos 15 años de experiencia en asesoría de imagen.']
}
function updateMembers(){
 const text=categories[document.documentElement.lang]||categories['pt-BR']
 parts.forEach((part,i)=>part.textContent=text[i])
}
new MutationObserver(updateMembers).observe(document.documentElement,{attributeFilter:['lang']})
updateMembers()
const header=document.querySelector('header')
function updateHeader(){
 const bounds=members.getBoundingClientRect()
 const middle=header.offsetHeight/2
 const inSteps=document.querySelector('#como-se-associar').getBoundingClientRect().top<=middle
 const inInvite=document.getElementById("junte-se").getBoundingClientRect().top<=middle
 const light=(inSteps && !inInvite) || (bounds.top<=middle && bounds.bottom>middle)
 header.classList.toggle('on-blue',inInvite || (bounds.bottom<=middle && !inSteps))
 if(header.classList.contains('on-white')===light)return
 header.classList.toggle('on-white',light)
 header.querySelector('img').src=light?'../assets/aspie-black.webp':'../assets/aspie.webp'
}
window.addEventListener('scroll',updateHeader,{passive:true})
window.addEventListener('resize',updateHeader)
updateHeader()
