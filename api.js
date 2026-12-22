// Cliente da API da ASPIE (mesmo domínio, login por cookie do Sanctum).
// Uso: aspieApi.get('/api/auth/eu'), aspieApi.post(url, dados), aspieApi.put(url, dados), aspieApi.upload(url, formData).
// Erro: lança ApiErro {status, message, errors}; 401 manda para o login com retorno.
const aspieApi=(()=>{
 const raiz=typeof document==='object'&&document.currentScript?new URL('./',document.currentScript.src):null
 const mensagens={
  0:'Não foi possível conectar. Verifique sua internet e tente de novo.',
  401:'Sua sessão expirou. Entre de novo.',
  403:'Você não tem permissão para fazer isso.',
  404:'Não encontramos o que você procurou.',
  419:'Sua sessão expirou. Recarregue a página e tente de novo.',
  422:'Confira os campos destacados.',
  429:'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.',
  500:'Algo deu errado do nosso lado. Tente de novo em alguns minutos.'
 }

 // Valor de um cookie, já decodificado (o XSRF-TOKEN do Laravel vem codificado).
 function lerCookie(cookies,nome){
  for(const parte of String(cookies||'').split(';')){
   const i=parte.indexOf('=')
   if(i>0&&parte.slice(0,i).trim()===nome){
    try{return decodeURIComponent(parte.slice(i+1).trim())}catch{return null}
   }
  }
  return null
 }

 // {campo: 'primeira mensagem'} a partir do 422 do Laravel ({errors: {campo: ['...']}}).
 function errosPorCampo(corpo){
  const saida={}
  const errors=corpo&&typeof corpo.errors==='object'?corpo.errors:{}
  for(const [campo,lista] of Object.entries(errors)){
   const texto=Array.isArray(lista)?lista[0]:lista
   if(typeof texto==='string'&&texto)saida[campo]=texto
  }
  return saida
 }

 // Mensagem para a pessoa, sem detalhe técnico.
 function mensagemErro(status,corpo){
  const doServidor=corpo&&typeof corpo.message==='string'?corpo.message.trim():''
  if(status===422)return Object.values(errosPorCampo(corpo))[0]||doServidor||mensagens[422]
  if(status===403)return doServidor&&doServidor!=='Acesso negado.'?doServidor:mensagens[403]
  if(status>=500)return mensagens[500]
  if(status===404||status===401||status===419||status===429||status===0)return mensagens[status]
  return doServidor||mensagens[500]
 }

 // Só aceita caminho do próprio site ("/plataforma/#aulas"), nunca outro domínio.
 function caminhoSeguro(valor){
  if(typeof valor!=='string'||!/^\/(?![\/\\])/.test(valor)||/[\u0000-\u001f]/.test(valor))return null
  return valor
 }

 class ApiErro extends Error{
  constructor(status,corpo){
   super(mensagemErro(status,corpo))
   this.name='ApiErro'
   this.status=status
   this.errors=errosPorCampo(corpo)
   this.corpo=corpo
  }
 }

 function irParaLogin(){
  const retorno=location.pathname+location.search+location.hash
  try{
   sessionStorage.removeItem('aspie-sessao')
   sessionStorage.removeItem('aspie-demo')
   sessionStorage.setItem('aspie-retorno',retorno)
  }catch{}
  location.assign(new URL('login/?retorno='+encodeURIComponent(retorno),raiz||location.origin+'/').href)
 }

 const xsrf=()=>lerCookie(document.cookie,'XSRF-TOKEN')
 async function prepararCsrf(){
  const r=await fetch('/sanctum/csrf-cookie',{credentials:'same-origin',headers:{Accept:'application/json'}})
  if(!r.ok)throw new ApiErro(r.status,null)
 }

 async function pedir(metodo,url,dados,opcoes={},repetiu=false){
  const escrita=metodo!=='GET'
  const headers={Accept:'application/json','X-Requested-With':'XMLHttpRequest'}
  let body
  if(dados instanceof FormData)body=dados
  else if(dados!==undefined){headers['Content-Type']='application/json';body=JSON.stringify(dados)}
  let resposta
  try{
   if(escrita&&!xsrf())await prepararCsrf()
   if(escrita)headers['X-XSRF-TOKEN']=xsrf()||''
   resposta=await fetch(url,{method:metodo,credentials:'same-origin',headers,body})
  }catch(erro){
   if(erro instanceof ApiErro)throw erro
   throw new ApiErro(0,null)
  }
  if(resposta.status===419&&escrita&&!repetiu){
   await prepararCsrf()
   return pedir(metodo,url,dados,opcoes,true)
  }
  const tipo=resposta.headers.get('Content-Type')||''
  let corpo=null
  if(resposta.status!==204&&tipo.includes('json')){
   try{corpo=await resposta.json()}catch{corpo=null}
  }
  if(resposta.ok)return corpo
  if(resposta.status===401&&opcoes.redirecionar!==false)irParaLogin()
  throw new ApiErro(resposta.status,corpo)
 }

 // Erros por campo: marca aria-invalid nos campos do formulário (pelo name ou data-campo) e foca o primeiro.
 function marcarErros(form,erro){
  for(const el of form.querySelectorAll('[aria-invalid]'))el.removeAttribute('aria-invalid')
  let primeiro=null
  for(const campo of Object.keys(erro?.errors||{})){
   const el=form.querySelector('[name="'+CSS.escape(campo)+'"],[data-campo="'+CSS.escape(campo)+'"]')
   if(!el)continue
   el.setAttribute('aria-invalid','true')
   primeiro??=el
  }
  primeiro?.focus()
  return primeiro
 }

 const publico={lerCookie,errosPorCampo,mensagemErro,caminhoSeguro,ApiErro}
 if(typeof window!=='object')return publico
 return {...publico,raiz,marcarErros,irParaLogin,
  get:(url,opcoes)=>pedir('GET',url,undefined,opcoes),
  post:(url,dados,opcoes)=>pedir('POST',url,dados,opcoes),
  patch:(url,dados,opcoes)=>pedir('PATCH',url,dados,opcoes),
  put:(url,dados,opcoes)=>pedir('PUT',url,dados,opcoes),
  delete:(url,opcoes)=>pedir('DELETE',url,undefined,opcoes),
  upload:(url,formData,opcoes)=>pedir('POST',url,formData,opcoes)}
})()
if(typeof module==='object')module.exports=aspieApi
