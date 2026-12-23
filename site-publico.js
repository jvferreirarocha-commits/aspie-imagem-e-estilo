// Partes da home ligadas à API: newsletter e contatos da ASPIE.
// Depende de api.js e publico.js (carregar antes). Cada parte falha sozinha, sem derrubar as outras.
(()=>{
 const P=aspiePublico,api=aspieApi
 const $=s=>document.querySelector(s)
 const T={
  'pt-BR':{newsletterTitulo:'Receba a newsletter',newsletterRotulo:'Seu e-mail',newsletterBotao:'Inscrever',politica:'Política de privacidade',termosUso:'Termos de uso',encarregado:'Encarregado de dados',lgpdNewsletter:'Usamos seu e-mail só para enviar a newsletter, depois que você confirmar pelo link que enviamos. Para sair, use o link no fim de cada e-mail.',saibaPolitica:'Saiba mais na Política de privacidade.',
   fechar:'Fechar',enviando:'Enviando…',confira:'Confira os campos destacados.'},
  es:{newsletterTitulo:'Recibe el boletín',newsletterRotulo:'Tu correo electrónico',newsletterBotao:'Suscribirme',politica:'Política de privacidad',termosUso:'Términos de uso',encarregado:'Encargado de datos',lgpdNewsletter:'Usamos tu correo solo para enviar el boletín, después de que lo confirmes con el enlace que te enviamos. Para darte de baja, usa el enlace al final de cada correo.',saibaPolitica:'Más información en la Política de privacidad.',
   fechar:'Cerrar',enviando:'Enviando…',confira:'Revisa los campos destacados.'},
  en:{newsletterTitulo:'Get the newsletter',newsletterRotulo:'Your e-mail',newsletterBotao:'Subscribe',politica:'Privacy policy',termosUso:'Terms of use',encarregado:'Data protection officer',lgpdNewsletter:'We use your e-mail only to send the newsletter, after you confirm through the link we send you. To unsubscribe, use the link at the end of each e-mail.',saibaPolitica:'Learn more in our Privacy policy.',
   fechar:'Close',enviando:'Sending…',confira:'Check the highlighted fields.'}
 }
 const lang=()=>Object.hasOwn(T,document.documentElement.lang)?document.documentElement.lang:'pt-BR'
 const t=k=>T[lang()][k]

 function el(tag,props={},...filhos){
  const n=Object.assign(document.createElement(tag),props)
  n.append(...filhos.filter(f=>f!==null&&f!==undefined&&f!==''))
  return n
 }
 const rotulado=(n,rotulo)=>{n.setAttribute('aria-label',rotulo);return n}
 function fechar(dialogo){
  return rotulado(el('button',{type:'button',className:'pub-fechar',onclick:()=>dialogo.close()},'×'),t('fechar'))
 }

 // Formulário com o antispam da API: token pedido ao entrar no formulário, campo-isca "site".
 const dormir=ms=>new Promise(r=>setTimeout(r,ms))
 function formulario(form,nome,url,aoEnviar){
  if(!form)return
  const retorno=form.querySelector('.pub-retorno'),botao=form.querySelector('[type=submit]')
  let pedido=null
  const token=()=>pedido??=api.get('/api/publico/formulario?formulario='+nome,{redirecionar:false})
   .then(r=>({token:r.data.token,emitido:Date.now()}),e=>{pedido=null;throw e})
  form.addEventListener('focusin',()=>token().catch(()=>{}))
  form.addEventListener('input',e=>e.target.removeAttribute('aria-invalid'))
  form.addEventListener('submit',async e=>{
   e.preventDefault()
   const invalidos=[...form.querySelectorAll('input:not([tabindex="-1"]),textarea')].filter(c=>!c.checkValidity())
   for(const c of form.querySelectorAll('[aria-invalid]'))c.removeAttribute('aria-invalid')
   if(invalidos.length){
    invalidos.forEach(c=>c.setAttribute('aria-invalid','true'))
    retorno.textContent=invalidos[0].validationMessage||t('confira')
    invalidos[0].focus()
    return
   }
   botao.disabled=true
   retorno.textContent=t('enviando')
   try{
    for(let tentativa=0;;tentativa++){
     const {token:valor,emitido}=await token()
     await dormir(P.esperaToken(emitido,Date.now()))
     pedido=null // o token vale uma vez só
     try{
      const r=await api.post(url,{...Object.fromEntries(new FormData(form)),token:valor},{redirecionar:false})
      form.reset()
      retorno.textContent=r?.message||''
      aoEnviar?.()
      break
     }catch(erro){
      // Token vencido ou recusado: pede outro e tenta de novo uma vez, sem a pessoa perder o que escreveu.
      if(erro.status===422&&erro.errors.token&&tentativa===0)continue
      throw erro
     }
    }
   }catch(erro){
    retorno.textContent=erro.message
    api.marcarErros(form,erro)
   }finally{
    botao.disabled=false
   }
  })
 }

 // Volta dos links do e-mail da newsletter (?newsletter=...&link=...).
 function avisoNewsletter(){
  const busca=new URLSearchParams(location.search)
  let aviso=P.avisoNewsletter(busca.get('newsletter'))
  if(!aviso)return
  const caminho=aviso.tipo==='confirmar'?P.linkConfirmacao(busca.get('link'),location.origin):null
  if(aviso.tipo==='confirmar'&&!caminho)aviso=P.avisoNewsletter('link-invalido')
  // A assinatura do link sai da barra de endereço (e do histórico).
  history.replaceState(null,'',location.pathname+location.hash)
  const dlg=$('#aviso-newsletter'),texto=el('p',{role:'status'},aviso.texto)
  dlg.replaceChildren(fechar(dlg),el('h2',{id:'aviso-newsletter-titulo'},aviso.titulo),texto)
  if(caminho){
   const botao=el('button',{type:'button',className:'pub-enviar'},'Confirmar inscrição')
   botao.onclick=async()=>{
    botao.disabled=true
    texto.textContent='Confirmando…'
    try{
     const r=await api.post(caminho,undefined,{redirecionar:false})
     dlg.querySelector('h2').textContent='Inscrição confirmada'
     texto.textContent=r?.message||'Inscrição confirmada.'
     botao.remove()
    }catch(erro){
     texto.textContent=erro.status===403||erro.status===404?'Este link não vale mais. Inscreva-se de novo no rodapé do site.':erro.message
     if(erro.status===410||erro.status===403||erro.status===404)botao.remove()
     else botao.disabled=false
    }
    // O botão pode ter saído: o foco vai para o fechar.
    if(!botao.isConnected)dlg.querySelector('.pub-fechar').focus()
   }
   dlg.append(botao)
  }
  dlg.showModal()
  ;(dlg.querySelector('.pub-enviar')||dlg.querySelector('.pub-fechar')).focus()
 }

 // WhatsApp, Instagram e encarregado (LGPD) das configurações públicas (o HTML traz os atuais como reserva).
 function contatos(){
  api.get('/api/publico/configuracoes',{redirecionar:false}).then(r=>{
   try{P.aplicarContatos(r?.data?.contato)}finally{P.aplicarEncarregado(r?.data?.encarregado)}
  }).catch(()=>{})
 }

 function traduzir(){
  for(const n of document.querySelectorAll('[data-t]'))if(typeof t(n.dataset.t)==='string')n.textContent=t(n.dataset.t)
 }

 formulario($('#form-newsletter'),'newsletter','/api/publico/newsletter')
 if(document.readyState==='complete')contatos()
 else addEventListener('load',contatos,{once:true})
 avisoNewsletter()
 traduzir()
 new MutationObserver(traduzir).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
})()
