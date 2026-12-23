// Sessão da pessoa logada, vinda de GET /api/auth/eu. Depende de api.js (carregar antes).
// Nas páginas protegidas: <script defer src="../sessao.js" data-area="plataforma|configuracoes|diretoria">,
// antes dos outros scripts. Ele lê a sessão guardada nesta aba, define o estado que as telas já usam
// (sessionStorage 'aspie-demo': '1' em dia, 'overdue' sem acesso ao conteúdo, 'board' diretoria) e confere no servidor.
// A proteção de verdade é da API (401/403); aqui só se evita mostrar a tela errada.
const aspieSessao=(()=>{
 const api=typeof aspieApi==='object'?aspieApi:require('./api.js')
 const CHAVE='aspie-sessao'

 // Estado da tela para a pessoa, na área pedida. null = não pode ficar nesta área.
 function estadoSessao(pessoa,area,atual){
  if(!pessoa)return null
  const a=pessoa.associada
  const membro=a?(a.emDia?'1':'overdue'):null
  if(area==='diretoria')return pessoa.cargo?'board':null
  if(area==='configuracoes')return atual==='board'&&pessoa.cargo?'board':membro||(pessoa.cargo?'board':null)
  // Sem registro de associada, a área dela não abre nem como prévia: o backend recusa /api/associada/*, /api/aulas etc. com 403.
  return membro
 }

 // Para onde ir depois do login: o retorno pedido, se a pessoa pode ver aquela área; senão, a área dela.
 function destino(pessoa,retorno,base='/'){
  const padrao=base+(pessoa?.cargo?'diretoria/':pessoa?.associada?'plataforma/':'cadastro/')
  const r=api.caminhoSeguro(retorno)
  if(!pessoa||!r||!r.startsWith(base))return padrao
  const resto=r.slice(base.length)
  if(resto.startsWith('diretoria/'))return pessoa.cargo?r:padrao
  if(resto.startsWith('plataforma/configuracoes/'))return pessoa.cargo||pessoa.associada?r:padrao
  if(resto.startsWith('plataforma/'))return pessoa.associada?r:padrao
  if(resto.startsWith('login/senha/')||resto.startsWith('login/confirmar-email/'))return r
  if(resto.startsWith('login/')||resto.startsWith('recuperar-senha/'))return padrao
  return r
 }

 const podeVer=(pessoa,modulo)=>['ver','editar'].includes(pessoa?.permissoes?.[modulo])
 const podeEditar=(pessoa,modulo)=>pessoa?.permissoes?.[modulo]==='editar'
 const primeiroNome=pessoa=>pessoa?.associada?.apelido||String(pessoa?.nome||'').trim().split(/\s+/)[0]||''
 const iniciais=nome=>String(nome||'').split(/\s+/).map(p=>p.match(/\p{L}/u)?.[0]).filter(Boolean).filter((_,i,l)=>i===0||i===l.length-1).join('').toUpperCase()
 // 42 -> "000 042", como na carteirinha.
 const numeroFormatado=n=>Number.isInteger(n)&&n>=0?String(n).padStart(6,'0').replace(/^(\d+)(\d{3})$/,'$1 $2'):''

 // Posição da modalidade na ordem das telas (0 efetivo, 1 estudante, 2 afiliado, 3 honorário); -1 se não houver.
 const indiceModalidade=pessoa=>['efetivo','estudante','afiliado','honorario'].indexOf(pessoa?.associada?.modalidadeSlug)

 // O localStorage é do navegador, não da conta: tudo o que as telas guardam com o prefixo aspie: ou aspie-
 // some no logout e quando outra pessoa entra. Ficam só as preferências de interface e as chaves da própria sessão.
 const PREFERENCIAS=new Set(['aspie-lang','aspie-cookies','aspie-demo-text','aspie-board-text','aspie-demo-notifications','aspie-board-notifications','aspie-dono','aspie-sessao-fim'])
 const chavePessoal=k=>/^aspie[:-]/.test(k)&&!PREFERENCIAS.has(k)

 const publico={estadoSessao,destino,podeVer,podeEditar,primeiroNome,iniciais,numeroFormatado,indiceModalidade,chavePessoal}
 if(typeof window!=='object')return publico

 const area=document.currentScript?.dataset.area
 const login=()=>new URL('login/',api.raiz).href
 function pessoa(){
  try{return JSON.parse(sessionStorage.getItem(CHAVE))}catch{return null}
 }
 function apagarDadosLocais(){
  try{for(const k of Object.keys(localStorage))if(chavePessoal(k))localStorage.removeItem(k)}catch{}
 }
 function guardar(p){
  try{
   if(localStorage.getItem('aspie-dono')!==String(p?.id)){apagarDadosLocais();localStorage.setItem('aspie-dono',String(p?.id))}
  }catch{}
  sessionStorage.setItem(CHAVE,JSON.stringify(p))
 }
 function limpar(){
  for(const k of [CHAVE,'aspie-demo','aspie-member-preview'])sessionStorage.removeItem(k)
  apagarDadosLocais()
  try{localStorage.removeItem('aspie-dono')}catch{}
 }
 // Conta bloqueada: o servidor já derrubou a sessão (403 do middleware 'ativo'); o login explica.
 function bloqueado(){limpar();location.replace(login()+'?bloqueado=1')}
 async function sair(todas=false){
  try{
   await api.post(todas?'/api/auth/sair-de-todas':'/api/auth/logout',undefined,{redirecionar:false})
   localStorage.setItem('aspie-sessao-fim',String(Date.now()))
  }catch(erro){
   if(erro.status===403){bloqueado();return true}
   // 401: a sessão já tinha acabado. Outro erro: a sessão continua no servidor, então não finge que saiu.
   if(erro.status!==401){alert('Não foi possível sair. '+erro.message);return false}
  }
  limpar()
  location.replace(login())
  return true
 }
 // Saiu em outra aba: esta também sai.
 addEventListener('storage',e=>{if(e.key==='aspie-sessao-fim'&&e.newValue){limpar();location.replace(login())}})

 if(area){
  const cache=pessoa()
  if(!cache){
   // Aba nova: o login confere a sessão no servidor e volta para cá.
   const retorno=location.pathname+location.search+location.hash
   sessionStorage.setItem('aspie-retorno',retorno)
   sessionStorage.removeItem('aspie-demo')
   location.replace(login()+'?retorno='+encodeURIComponent(retorno))
  }else{
   const estado=estadoSessao(cache,area,sessionStorage.getItem('aspie-demo'))
   if(estado)sessionStorage.setItem('aspie-demo',estado)
   else sessionStorage.removeItem('aspie-demo')
   api.get('/api/auth/eu').then(r=>{
    if(JSON.stringify(r.data)!==JSON.stringify(cache)){guardar(r.data);location.reload();return}
    // Versão nova dos termos ou da política (aceites.js, quando a página o carrega): modal até a conta registrar.
    const pendentes=r.data?.aceitesPendentes
    if(Array.isArray(pendentes)&&pendentes.length&&typeof aspieAceites==='object')
     aspieAceites.abrir(pendentes).then(()=>guardar({...r.data,aceitesPendentes:[]}))
   },erro=>{
    // 401 já foi para o login. Rede, 429 ou 5xx: fica com a sessão guardada, sem alerta; as próximas chamadas mostram o erro.
    if(erro.status===403)bloqueado()
   })
  }
 }

 return {...publico,pessoa,guardar,limpar,sair,login}
})()
if(typeof module==='object')module.exports=aspieSessao
