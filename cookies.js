// Aviso de cookies (LGPD). O site só usa cookies essenciais (login e segurança), então o aviso informa e some no "Entendi".
(()=>{
 const CHAVE='aspie-cookies'
 // Página com o script duas vezes (ou já com o aviso): não repete.
 if(document.getElementById('aspie-cookies'))return
 // A política fica na raiz do site, ao lado deste arquivo.
 const politica=new URL('privacidade/#cookies',document.currentScript?.src||location.href).href
 try{if(localStorage.getItem(CHAVE))return}catch{return}
 const textos={
  'pt-BR':['Aviso de cookies','Usamos apenas cookies essenciais, para manter seu login e proteger o site. Não usamos cookies de publicidade nem de rastreamento.','Entendi','Saiba mais'],
  en:['Cookie notice','We only use essential cookies to keep you signed in and protect the site. We do not use advertising or tracking cookies.','Got it','Learn more'],
  es:['Aviso de cookies','Solo usamos cookies esenciales para mantener tu sesión y proteger el sitio. No usamos cookies de publicidad ni de seguimiento.','Entendido','Más información']
 }
 let lang='pt-BR'
 try{const salvo=localStorage.getItem('aspie-lang');if(Object.hasOwn(textos,salvo))lang=salvo}catch{}
 const [titulo,texto,botao,saiba]=textos[lang]
 const estilo=document.createElement('style')
 estilo.textContent='#aspie-cookies{position:fixed;z-index:9999;left:16px;right:16px;bottom:16px;max-width:560px;margin-inline:auto;display:flex;gap:16px;align-items:center;padding:14px 16px 14px 20px;border-radius:18px;background:#0a2955;color:#f8f4ed;font:15px/1.45 Arial,sans-serif;box-shadow:0 10px 30px #0a29554d}'+
  '#aspie-cookies p{margin:0;flex:1;font:inherit;max-width:none}'+
  '#aspie-cookies a{all:unset;color:#bed8ff;text-decoration:underline;text-underline-offset:3px;cursor:pointer;display:inline}'+
  '#aspie-cookies a:hover{color:#fff}'+
  '#aspie-cookies a:focus-visible{outline:3px solid #bed8ff;outline-offset:2px;border-radius:2px}'+
  '#aspie-cookies button{flex:none;font:inherit;font-weight:600;border:0;border-radius:60px;padding:10px 20px;background:#f8f4ed;color:#0a2955;cursor:pointer}'+
  '#aspie-cookies button:focus-visible{outline:3px solid #bed8ff;outline-offset:3px}'+
  '@media(max-width:520px){#aspie-cookies{flex-direction:column;align-items:stretch;text-align:left}}'
 const aviso=document.createElement('section')
 aviso.id='aspie-cookies'
 aviso.lang=lang
 aviso.setAttribute('aria-label',titulo)
 const p=document.createElement('p')
 const saibaMais=document.createElement('a')
 saibaMais.href=politica
 saibaMais.textContent=saiba
 p.append(texto+' ',saibaMais)
 const ok=document.createElement('button')
 ok.type='button'
 ok.textContent=botao
 // Faixa fixa: reserva espaço no fim da página e na rolagem até o foco, para ela não cobrir o que está focado (WCAG 2.4.11).
 const raiz=document.documentElement
 const reservar=v=>{document.body.style.paddingBottom=v;raiz.style.scrollPaddingBottom=v}
 const medida=typeof ResizeObserver==='function'?new ResizeObserver(()=>reservar(aviso.offsetHeight+32+'px')):null
 ok.onclick=()=>{
  try{localStorage.setItem(CHAVE,new Date().toISOString())}catch{}
  medida?.disconnect()
  reservar('')
  aviso.remove()
  // O botão sumiu: o foco vai para o conteúdo, em vez de cair no body.
  const main=document.querySelector('main')
  if(main){if(!main.hasAttribute('tabindex'))main.tabIndex=-1;main.focus({preventScroll:true})}
 }
 aviso.append(p,ok)
 document.head.append(estilo)
 document.body.append(aviso)
 medida?.observe(aviso)
})()
