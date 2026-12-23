// Aceite de versão nova dos termos (e ciência da política) na área logada: associada e diretoria.
// sessao.js chama aspieAceites.abrir(pendentes) quando GET /api/auth/eu traz aceitesPendentes não vazio.
// O modal não fecha sem o aceite (Esc não fecha): a API não bloqueia, quem segura é a tela. Quem não concorda sai da conta.
// Envia POST /api/auth/aceites com {versoes: [{tipo, versao}]}. Lógica pura testada em testes/lgpd.test.mjs.
const aspieAceites=(()=>{
 const TEXTOS={
  'pt-BR':{termos:'Termos de uso',privacidade:'Política de privacidade',tituloTermos:'Atualizamos os termos de uso',tituloPolitica:'Atualizamos a política de privacidade',tituloAmbos:'Atualizamos os termos e a política',
   intro:'Leia o que mudou antes de continuar.',versao:'versão',publicada:'publicada em',novaAba:'(abre em nova aba)',
   aceitaTermos:'Ao continuar, você aceita os termos de uso',cienciaPolitica:'confirma que leu a nova política de privacidade',e:' e ',
   aceito:'Li e aceito',li:'Li a nova política',enviando:'Enviando…',sair:'Sair da conta',feito:'Pronto. Registramos sua resposta.'},
  en:{termos:'Terms of use',privacidade:'Privacy policy',tituloTermos:'We updated our terms of use',tituloPolitica:'We updated our privacy policy',tituloAmbos:'We updated our terms and privacy policy',
   intro:'Read what changed before you continue.',versao:'version',publicada:'published on',novaAba:'(opens in a new tab)',
   aceitaTermos:'By continuing, you accept the terms of use',cienciaPolitica:'confirm that you read the new privacy policy',e:' and ',
   aceito:'I have read and accept',li:'I have read the new policy',enviando:'Sending…',sair:'Sign out',feito:'Done. We recorded your response.'},
  es:{termos:'Términos de uso',privacidade:'Política de privacidad',tituloTermos:'Actualizamos los términos de uso',tituloPolitica:'Actualizamos la política de privacidad',tituloAmbos:'Actualizamos los términos y la política',
   intro:'Lee lo que cambió antes de continuar.',versao:'versión',publicada:'publicada el',novaAba:'(abre en otra pestaña)',
   aceitaTermos:'Al continuar, aceptas los términos de uso',cienciaPolitica:'confirmas que leíste la nueva política de privacidad',e:' y ',
   aceito:'Leí y acepto',li:'Leí la nueva política',enviando:'Enviando…',sair:'Cerrar sesión',feito:'Listo. Registramos tu respuesta.'}
 }
 const CAMINHOS={termos:'termos/',privacidade:'privacidade/'}

 // Só os tipos conhecidos, com versão em texto; um por tipo (o primeiro que vier).
 function validos(pendentes){
  const vistos=new Set()
  return (Array.isArray(pendentes)?pendentes:[]).filter(p=>{
   const ok=Object.hasOwn(CAMINHOS,p?.tipo)&&typeof p.versao==='string'&&p.versao!==''&&!vistos.has(p.tipo)
   if(ok)vistos.add(p.tipo)
   return ok
  })
 }
 const corpo=pendentes=>({versoes:validos(pendentes).map(({tipo,versao})=>({tipo,versao}))})

 const dataCurta=(iso,lang)=>{
  const t=Date.parse(iso)
  return Number.isNaN(t)?'':new Date(t).toLocaleDateString(lang,{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'America/Sao_Paulo'})
 }
 // Textos do modal: título, itens com link para o texto, nota do que o botão significa e o rótulo do botão.
 function textos(pendentes,lang='pt-BR'){
  const T=TEXTOS[lang]||TEXTOS['pt-BR'],lista=validos(pendentes)
  const termos=lista.some(p=>p.tipo==='termos'),politica=lista.some(p=>p.tipo==='privacidade')
  return {
   titulo:termos&&politica?T.tituloAmbos:termos?T.tituloTermos:T.tituloPolitica,
   intro:T.intro,
   itens:lista.map(p=>{
    const data=dataCurta(p.publicadoEm,lang)
    return {tipo:p.tipo,nome:T[p.tipo],caminho:CAMINHOS[p.tipo],detalhe:T.versao+' '+p.versao+(data?', '+T.publicada+' '+data:'')}
   }),
   nota:(termos?T.aceitaTermos+(politica?T.e+T.cienciaPolitica:''):T.cienciaPolitica.replace(/^./,c=>c.toUpperCase()))+'.',
   botao:termos?T.aceito:T.li,
   novaAba:T.novaAba,enviando:T.enviando,sair:T.sair,feito:T.feito
  }
 }
 // Foco preso: próximo índice ao apertar Tab (voltar = Shift+Tab), dando a volta nas pontas.
 // atual -1 (foco fora da lista, como no título): Tab vai ao primeiro, Shift+Tab ao último.
 function proximoFoco(total,atual,voltar){
  if(total<1)return -1
  if(atual<0)return voltar?total-1:0
  return voltar?(atual-1+total)%total:(atual+1)%total
 }

 const publico={validos,corpo,textos,proximoFoco}
 if(typeof document!=='object')return publico

 let aberto=null
 function estilo(){
  if(document.getElementById('aspie-aceite-estilo'))return
  const s=document.createElement('style')
  s.id='aspie-aceite-estilo'
  s.textContent='#aspie-aceite{max-width:min(520px,calc(100vw - 32px));border:0;border-radius:20px;padding:26px 28px;background:#fffdf9;color:#102441;font:16px/1.5 Arial,sans-serif;box-shadow:0 20px 60px #0a295540}'+
   '#aspie-aceite::backdrop{background:#0a2955b3}'+
   '#aspie-aceite h2{font:400 26px/1.2 Playfair,Georgia,serif;margin:0 0 10px}'+
   '#aspie-aceite h2:focus{outline:none}'+
   '#aspie-aceite p{margin:0 0 12px;color:#384f6a}'+
   '#aspie-aceite ul{margin:0 0 14px;padding-left:20px}'+
   '#aspie-aceite a{color:#104faf;font-weight:600;text-decoration:underline;text-underline-offset:3px}'+
   '#aspie-aceite button{font:inherit;font-weight:600;border:0;border-radius:60px;padding:12px 24px;background:#104faf;color:#fff;cursor:pointer;width:100%}'+
   '#aspie-aceite button[aria-disabled=true]{opacity:.6;cursor:default}'+
   '#aspie-aceite button.sair{background:none;color:#104faf;margin-top:8px}'+
   '#aspie-aceite :is(a,button):focus-visible{outline:3px solid #4883ce;outline-offset:3px}'+
   '#aspie-aceite [role=alert]{color:#8b372a;font-weight:600}'+
   '#aspie-aceite :is([role=alert],[role=status]):empty{display:none}'
  document.head.append(s)
 }
 const el=(tag,props={},...filhos)=>{const e=Object.assign(document.createElement(tag),props);e.append(...filhos);return e}
 const sr=texto=>el('span',{textContent:' '+texto,style:'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'})

 function montar(pendentes,resolver){
  const t=textos(pendentes,document.documentElement.lang)
  const raiz=aspieApi.raiz||new URL('/',location.origin)
  const dlg=el('dialog',{id:'aspie-aceite'})
  dlg.setAttribute('role','dialog')
  dlg.setAttribute('aria-modal','true')
  dlg.setAttribute('aria-labelledby','aspie-aceite-titulo')
  dlg.setAttribute('aria-describedby','aspie-aceite-intro aspie-aceite-nota')
  const titulo=el('h2',{id:'aspie-aceite-titulo',tabIndex:-1,textContent:t.titulo})
  const itens=el('ul',{},...t.itens.map(i=>el('li',{},
   el('a',{href:new URL(i.caminho,raiz).href,target:'_blank',rel:'noopener'},i.nome,sr(t.novaAba)),': '+i.detalhe+'.')))
  const erro=el('p',{role:'alert'}),situacao=el('p',{role:'status'})
  const botao=el('button',{type:'button',textContent:t.botao})
  const sair=el('button',{type:'button',className:'sair',textContent:t.sair,onclick:()=>aspieSessao.sair()})
  // Fora do modal (que some no sucesso), para o leitor de tela anunciar que deu certo.
  const aviso=el('p',{role:'status',style:'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'})
  document.body.append(aviso)
  let aceito=false
  // aria-disabled em vez de disabled: o foco fica no botão durante o envio, em vez de cair no body.
  botao.onclick=async()=>{
   if(botao.getAttribute('aria-disabled')==='true')return
   botao.setAttribute('aria-disabled','true')
   situacao.textContent=t.enviando
   erro.textContent=''
   try{
    await aspieApi.post('/api/auth/aceites',corpo(pendentes))
    aceito=true
    dlg.close()
    dlg.remove()
    aberto=null
    // O foco ia para o body: vai para o conteúdo da página.
    const alvo=document.querySelector('main')||document.querySelector('h1')
    if(alvo){if(!alvo.hasAttribute('tabindex'))alvo.tabIndex=-1;alvo.focus()}
    aviso.textContent=t.feito
    resolver()
   }catch(e){
    situacao.textContent=''
    erro.textContent=e.message
    botao.removeAttribute('aria-disabled')
    botao.focus()
   }
  }
  // Esc não fecha: o aceite é obrigatório para seguir.
  dlg.addEventListener('cancel',e=>e.preventDefault())
  dlg.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();return}
   if(e.key!=='Tab')return
   const focaveis=[...dlg.querySelectorAll('a[href],button:not(:disabled)')]
   const i=proximoFoco(focaveis.length,focaveis.indexOf(document.activeElement),e.shiftKey)
   if(i<0)return
   e.preventDefault()
   focaveis[i].focus()
  })
  // Se o navegador fechar mesmo assim (Esc repetido no Chrome), o modal volta.
  dlg.addEventListener('close',()=>{if(!aceito&&dlg.isConnected)dlg.showModal()})
  dlg.append(titulo,el('p',{id:'aspie-aceite-intro',textContent:t.intro}),itens,el('p',{id:'aspie-aceite-nota',textContent:t.nota}),situacao,erro,botao,sair)
  return {dlg,titulo}
 }

 // Abre o modal (uma vez por página) e resolve quando a conta registrar o aceite.
 function abrir(pendentes){
  if(!validos(pendentes).length)return Promise.resolve()
  if(aberto)return aberto
  aberto=new Promise(resolver=>{
   estilo()
   const {dlg,titulo}=montar(pendentes,resolver)
   const mostrar=()=>{document.body.append(dlg);dlg.showModal();titulo.focus()}
   // As áreas logadas começam com o body escondido até conferir a sessão: espera aparecer.
   if(!document.body.hidden)return mostrar()
   const obs=new MutationObserver(()=>{if(!document.body.hidden){obs.disconnect();mostrar()}})
   obs.observe(document.body,{attributes:true,attributeFilter:['hidden']})
  })
  return aberto
 }
 return {...publico,abrir}
})()
if(typeof module==='object')module.exports=aspieAceites
