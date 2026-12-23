// Partes da home ligadas à API: agenda, novidades, parceiros, contato, newsletter e contatos da ASPIE.
// Depende de api.js e publico.js (carregar antes). Cada parte falha sozinha, sem derrubar as outras.
(()=>{
 const P=aspiePublico,api=aspieApi
 const $=s=>document.querySelector(s)
 const T={
  'pt-BR':{agendaRotulo:'Agenda e novidades',agendaTitulo:'Acompanhe a ASPIE.',agendaDestaque:'Encontros, notícias e parcerias.',eventosTitulo:'Próximos eventos',novidadesTitulo:'Novidades',parceirosTitulo:'Clube de Benefícios',parceirosNota:'Descontos em marcas parceiras, exclusivos para associados.',diretorioLink:'Encontre um profissional associado no diretório',
   contatoRotulo:'Contato',contatoTitulo:'Fale com',contatoDestaque:'a ASPIE',contatoNota:'Envie sua mensagem. A diretoria responde no e-mail informado.',campoNome:'Nome',campoEmail:'E-mail',campoAssunto:'Assunto',campoMensagem:'Mensagem',enviarMensagem:'Enviar mensagem',
   newsletterTitulo:'Receba a newsletter',newsletterRotulo:'Seu e-mail',newsletterBotao:'Inscrever',politica:'Política de privacidade',termosUso:'Termos de uso',encarregado:'Encarregado de dados',lgpdContato:'Usamos estes dados para responder sua mensagem e guardamos a conversa como histórico de atendimento, até você pedir a exclusão.',lgpdNewsletter:'Usamos seu e-mail só para enviar a newsletter, depois que você confirmar pelo link que enviamos. Para sair, use o link no fim de cada e-mail.',saibaPolitica:'Saiba mais na Política de privacidade.',
   eventos:['Carregando a agenda…','Nenhum evento aberto ao público na agenda agora.','Não foi possível carregar a agenda agora.'],
   novidades:['Carregando as novidades…','Nenhuma novidade publicada ainda.','Não foi possível carregar as novidades agora.'],
   parceiros:['Carregando as parcerias…','Novas parcerias em breve.','Não foi possível carregar as parcerias agora.'],
   inscricao:'Inscrições',desconto:'de desconto',usoUnico:'Uso único',validoAte:'Válido até',fixada:'Fixada',tipos:['Comunicado','Artigo','Material ou ata'],
   ler:'Ler',fechar:'Fechar',video:'Assistir ao vídeo',anexos:'Anexos',enviando:'Enviando…',confira:'Confira os campos destacados.',
   formato:{Presencial:'Presencial',Online:'Online','Híbrido':'Híbrido'}},
  es:{agendaRotulo:'Agenda y novedades',agendaTitulo:'Sigue a ASPIE.',agendaDestaque:'Encuentros, noticias y alianzas.',eventosTitulo:'Próximos eventos',novidadesTitulo:'Novedades',parceirosTitulo:'Club de Beneficios',parceirosNota:'Descuentos en marcas asociadas, exclusivos para socios.',diretorioLink:'Encuentra a un profesional asociado en el directorio',
   contatoRotulo:'Contacto',contatoTitulo:'Habla con',contatoDestaque:'ASPIE',contatoNota:'Envía tu mensaje. La junta responde al correo informado.',campoNome:'Nombre',campoEmail:'Correo electrónico',campoAssunto:'Asunto',campoMensagem:'Mensaje',enviarMensagem:'Enviar mensaje',
   newsletterTitulo:'Recibe el boletín',newsletterRotulo:'Tu correo electrónico',newsletterBotao:'Suscribirme',politica:'Política de privacidad',termosUso:'Términos de uso',encarregado:'Encargado de datos',lgpdContato:'Usamos estos datos para responder tu mensaje y guardamos la conversación como historial de atención, hasta que pidas su eliminación.',lgpdNewsletter:'Usamos tu correo solo para enviar el boletín, después de que lo confirmes con el enlace que te enviamos. Para darte de baja, usa el enlace al final de cada correo.',saibaPolitica:'Más información en la Política de privacidad.',
   eventos:['Cargando la agenda…','No hay eventos abiertos al público en la agenda.','No fue posible cargar la agenda.'],
   novidades:['Cargando las novedades…','Aún no hay novedades publicadas.','No fue posible cargar las novedades.'],
   parceiros:['Cargando las alianzas…','Nuevas alianzas pronto.','No fue posible cargar las alianzas.'],
   inscricao:'Inscripciones',desconto:'de descuento',usoUnico:'Uso único',validoAte:'Válido hasta',fixada:'Fijada',tipos:['Comunicado','Artículo','Material o acta'],
   ler:'Leer',fechar:'Cerrar',video:'Ver el video',anexos:'Archivos',enviando:'Enviando…',confira:'Revisa los campos destacados.',
   formato:{Presencial:'Presencial',Online:'En línea','Híbrido':'Híbrido'}},
  en:{agendaRotulo:'Calendar and news',agendaTitulo:'Follow ASPIE.',agendaDestaque:'Events, news and partnerships.',eventosTitulo:'Upcoming events',novidadesTitulo:'News',parceirosTitulo:'Benefits Club',parceirosNota:'Discounts from partner brands, exclusive to members.',diretorioLink:'Find a member professional in the directory',
   contatoRotulo:'Contact',contatoTitulo:'Talk to',contatoDestaque:'ASPIE',contatoNota:'Send your message. The board replies to the e-mail you provide.',campoNome:'Name',campoEmail:'E-mail',campoAssunto:'Subject',campoMensagem:'Message',enviarMensagem:'Send message',
   newsletterTitulo:'Get the newsletter',newsletterRotulo:'Your e-mail',newsletterBotao:'Subscribe',politica:'Privacy policy',termosUso:'Terms of use',encarregado:'Data protection officer',lgpdContato:'We use this data to reply to your message and keep the conversation as a service record until you ask us to delete it.',lgpdNewsletter:'We use your e-mail only to send the newsletter, after you confirm through the link we send you. To unsubscribe, use the link at the end of each e-mail.',saibaPolitica:'Learn more in our Privacy policy.',
   eventos:['Loading the calendar…','No public events on the calendar right now.','Could not load the calendar right now.'],
   novidades:['Loading the news…','No news published yet.','Could not load the news right now.'],
   parceiros:['Loading partnerships…','New partnerships coming soon.','Could not load partnerships right now.'],
   inscricao:'Registration',desconto:'off',usoUnico:'Single use',validoAte:'Valid until',fixada:'Pinned',tipos:['Announcement','Article','Resource or minutes'],
   ler:'Read',fechar:'Close',video:'Watch the video',anexos:'Attachments',enviando:'Sending…',confira:'Check the highlighted fields.',
   formato:{Presencial:'In person',Online:'Online','Híbrido':'Hybrid'}}
 }
 const lang=()=>Object.hasOwn(T,document.documentElement.lang)?document.documentElement.lang:'pt-BR'
 const t=k=>T[lang()][k]

 function el(tag,props={},...filhos){
  const n=Object.assign(document.createElement(tag),props)
  n.append(...filhos.filter(f=>f!==null&&f!==undefined&&f!==''))
  return n
 }
 const linkExterno=(texto,url)=>el('a',{href:url,target:'_blank',rel:'noopener noreferrer'},texto)
 const rotulado=(n,rotulo)=>{n.setAttribute('aria-label',rotulo);return n}
 const imagemLocal=url=>P.urlLocal(url,location.origin)

 // Listas: estado (0 carregando, 1 vazio, 2 erro) no parágrafo com role=status; itens na lista.
 const listas={eventos:{dados:null,erro:false},novidades:{dados:null,erro:false},parceiros:{dados:null,erro:false}}
 const montar={
  eventos:ev=>{
   const local=[t('formato')[ev.format]||ev.format,ev.city].filter(Boolean).join(' · ')
   const inscricao=P.linkSeguro(ev.signup)
   return el('li',{className:'pub-item'},
    el('small',{},[P.dataEvento(ev.date,ev.time,lang()),local].filter(Boolean).join(' · ')),
    el('strong',{},P.nomeEvento(ev,lang())),
    ev.about?el('p',{},ev.about):null,
    inscricao?rotulado(linkExterno(t('inscricao'),inscricao),t('inscricao')+': '+P.nomeEvento(ev,lang())):null)
  },
  novidades:post=>{
   const {title}=P.textoNovidade(post,lang())
   const botao=el('button',{type:'button',className:'pub-abrir'},
    el('small',{},[post.pin?t('fixada'):'',t('tipos')[post.kind]||'',P.dataPublicacao(post.published,lang())].filter(Boolean).join(' · ')),
    el('strong',{},title))
   botao.onclick=()=>lerNovidade(post)
   return el('li',{className:'pub-item'},botao)
  },
  parceiros:p=>{
   const logo=imagemLocal(p.logo?.url)
   const extra=[p.usage==='once'?t('usoUnico'):'',p.expires?t('validoAte')+' '+P.dataBR(p.expires):''].filter(Boolean).join(' · ')
   return el('li',{className:'pub-item pub-parceiro'},
    logo?el('img',{src:logo,alt:'',loading:'lazy',decoding:'async'}):null,
    el('div',{},
     el('strong',{},p.name),
     Number.isInteger(p.discount)?el('span',{className:'pub-desconto'},p.discount+'% '+t('desconto')):null,
     el('p',{},P.textoParceiro(p,lang())),
     extra?el('small',{},extra):null))
  }
 }
 function desenhar(nome){
  const {dados,erro}=listas[nome],estado=$('[data-estado="'+nome+'"]'),ul=$('#'+nome+'-lista')
  ul.replaceChildren(...(dados||[]).map(montar[nome]))
  // O role=status fica sempre na tela (vazio, só some visualmente pelo CSS): o leitor de tela anuncia a troca do texto.
  estado.textContent=erro?t(nome)[2]:!dados?t(nome)[0]:dados.length?'':t(nome)[1]
 }
 function carregar(nome,url){
  desenhar(nome)
  api.get(url,{redirecionar:false}).then(r=>{
   listas[nome].dados=Array.isArray(r?.data)?r.data:[]
  },()=>{listas[nome].erro=true}).then(()=>desenhar(nome))
 }

 // Leitura da novidade num diálogo (o foco volta ao botão ao fechar).
 const leitor=$('#novidade-leitor')
 function partes(no,lista){
  for(const p of lista){
   if(p.tipo==='texto')no.append(p.valor)
   else if(p.tipo==='link')no.append(linkExterno(p.valor,p.url))
   else no.append(el(p.tipo,{},p.valor))
  }
  return no
 }
 function fechar(dialogo){
  return rotulado(el('button',{type:'button',className:'pub-fechar',onclick:()=>dialogo.close()},'×'),t('fechar'))
 }
 function lerNovidade(post){
  const {title,body}=P.textoNovidade(post,lang())
  const foto=imagemLocal(post.photo?.url),video=P.linkSeguro(post.video)
  const corpo=el('div',{className:'pub-corpo'},...P.blocosTexto(body).map(b=>b.tipo==='ul'
   ?el('ul',{},...b.itens.map(i=>partes(el('li'),i)))
   :partes(el(b.tipo),b.partes)))
  const arquivos=(post.files||[]).map(f=>imagemLocal(f.url)?el('li',{},linkExterno(f.name,imagemLocal(f.url))):null).filter(Boolean)
  leitor.replaceChildren(...[fechar(leitor),
   el('small',{},[t('tipos')[post.kind]||'',P.dataPublicacao(post.published,lang())].filter(Boolean).join(' · ')),
   el('h2',{id:'novidade-leitor-titulo'},title),
   foto?el('img',{src:foto,alt:''}):null,
   corpo,
   video?el('p',{},linkExterno(t('video'),video)):null,
   arquivos.length?el('div',{},el('h3',{},t('anexos')),el('ul',{},...arquivos)):null].filter(Boolean))
  leitor.showModal()
  leitor.querySelector('.pub-fechar').focus()
 }
 leitor.addEventListener('click',e=>{if(e.target===leitor)leitor.close()})

 // Formulários com o antispam da API: token pedido ao entrar no formulário, campo-isca "site".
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
  if($('#agenda'))for(const nome of Object.keys(listas))desenhar(nome)
 }

 // Agenda e contato saíram da home (decisão de tela com o João): o código só roda se as seções voltarem ao HTML.
 const agenda=$('#agenda')
 if(agenda)$('.event-links button')?.addEventListener('click',()=>{
  $('#agenda').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
  $('#agenda-title').focus({preventScroll:true})
 })
 // As listas só são pedidas quando a agenda se aproxima da tela: o começo da home não espera por elas.
 if(agenda)new IntersectionObserver((entradas,obs)=>{
  if(!entradas.some(e=>e.isIntersecting))return
  obs.disconnect()
  carregar('eventos','/api/publico/eventos?per_page=4')
  carregar('novidades','/api/publico/novidades?per_page=4')
  carregar('parceiros','/api/publico/beneficios')
 },{rootMargin:'800px 0px'}).observe(agenda)
 formulario($('#form-contato'),'contato','/api/publico/contato')
 formulario($('#form-newsletter'),'newsletter','/api/publico/newsletter')
 if(document.readyState==='complete')contatos()
 else addEventListener('load',contatos,{once:true})
 avisoNewsletter()
 traduzir()
 new MutationObserver(traduzir).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
})()
