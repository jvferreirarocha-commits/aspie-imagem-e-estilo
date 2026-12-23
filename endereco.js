// Endereço com busca do CEP no ViaCEP. Uso: const e=addressFields(div,{completo:true}); e.load(endereco); e.value(); e.api().
// completo: bairro, cidade e UF obrigatórios, como a API pede. Sem ele (telas ainda de demonstração), ficam opcionais.
// País (ISO 3166-1 alfa-2, padrão BR): fora do Brasil o CEP vira código postal opcional, bairro opcional e sem UF.
// Os campos levam data-campo="endereco.<campo da API>", para aspieApi.marcarErros destacar o erro 422.
const aspieEndereco=(()=>{
 const UFS=['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO']
 // ISO 3166-1 alfa-2; o nome sai do navegador (Intl.DisplayNames) no idioma da página.
 const PAISES=('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ '
  +'DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP '
  +'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ '
  +'OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ '
  +'UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' ')
 // Campo da tela -> campo da API.
 const API={pais:'pais',cep:'cep',street:'logradouro',number:'numero',complement:'complemento',bairro:'bairro',cidade:'cidade',uf:'uf'}
 const exterior=pais=>!!pais&&String(pais).toUpperCase()!=='BR'
 // Valor da tela -> formato da API. No Brasil: CEP só com dígitos, UF maiúscula. Fora: código postal como veio,
 // sem UF, bairro e código postal vazios viram null. Complemento vazio vira null.
 function paraApi(valor={}){
  const t=k=>String(valor[k]??'').trim()
  const pais=t('pais').toUpperCase()||'BR'
  if(exterior(pais))return {pais,cep:t('cep')||null,logradouro:t('street'),numero:t('number'),complemento:t('complement')||null,bairro:t('bairro')||null,cidade:t('cidade'),uf:null}
  return {pais,cep:t('cep').replace(/\D/g,''),logradouro:t('street'),numero:t('number'),complemento:t('complement')||null,bairro:t('bairro'),cidade:t('cidade'),uf:t('uf').toUpperCase()}
 }
 // Aceita o formato da API ou o antigo da tela; devolve o da tela.
 function daApi(e){
  if(!e||typeof e!=='object')return {}
  const saida={}
  for(const [tela,api] of Object.entries(API))saida[tela]=String(e[api]??e[tela]??'')
  saida.pais=saida.pais.toUpperCase()||'BR'
  if(!exterior(saida.pais)&&/^\d{8}$/.test(saida.cep))saida.cep=saida.cep.replace(/^(\d{5})/,'$1-')
  return saida
 }
 // Resposta do ViaCEP -> campos da tela; null se o CEP não existe.
 function viaCep(data){
  if(!data||data.erro)return null
  const uf=String(data.uf||'').toUpperCase()
  return {street:String(data.logradouro||''),bairro:String(data.bairro||''),cidade:String(data.localidade||''),uf:UFS.includes(uf)?uf:''}
 }
 // Nome do país no idioma da página; sem suporte do navegador, fica o código.
 function nomePais(codigo,lang='pt-BR'){
  try{return new Intl.DisplayNames([lang],{type:'region'}).of(codigo)||codigo}catch{return codigo}
 }
 return {UFS,PAISES,exterior,paraApi,daApi,viaCep,nomePais}
})()
if(typeof module==='object')module.exports=aspieEndereco

function addressFields(root,{completo=false}={}){
 const lang=document.documentElement.lang
 const tr=(pt,en,es)=>lang==='en'?en:lang==='es'?es:pt
 const labels={
  pais:tr('País','Country','País'),
  cep:tr('CEP','Postal code (CEP)','Código postal (CEP)'),
  street:tr('Rua','Street','Calle'),
  number:tr('Número','Number','Número'),
  complement:tr('Complemento (opcional)','Apartment, unit (optional)','Complemento (opcional)'),
  bairro:tr('Bairro','District','Barrio'),
  uf:tr('UF','State','Estado'),
  cidade:tr('Cidade','City','Ciudad')
 }
 const fields={},captions={}
 root.classList.add('address-fields')
 for(const [key,label] of Object.entries(labels)){
  const group=document.createElement('div'),caption=document.createElement('label')
  const input=document.createElement(key==='uf'||key==='pais'?'select':'input')
  input.id=caption.htmlFor=key
  input.dataset.campo='endereco.'+({street:'logradouro',number:'numero',complement:'complemento'}[key]||key)
  caption.textContent=label
  input.required=key!=='complement'&&(completo||!['bairro','cidade','uf'].includes(key))
  if(key==='pais'){
   input.autocomplete='country'
   const nomes=aspieEndereco.PAISES.map(c=>[c,aspieEndereco.nomePais(c,lang)]).sort((a,b)=>a[1].localeCompare(b[1],lang))
   // Brasil como padrão também do reset() do formulário (defaultSelected).
   input.append(...nomes.map(([c,n])=>new Option(n,c,c==='BR',c==='BR')))
   group.className='wide'
  }else if(key==='uf'){
   input.autocomplete='address-level1'
   input.append(new Option(tr('Selecione','Select','Selecciona'),''),...aspieEndereco.UFS.map(uf=>new Option(uf,uf)))
   input.options[0].disabled=true
  }else{
   input.maxLength=key==='number'?18:key==='street'?150:120
   if(input.required)input.pattern='.*\\S.*'
  }
  if(key==='bairro')group.className='wide'
  if(key==='cep'){
   input.inputMode='numeric'
   input.autocomplete='postal-code'
   input.placeholder='00000-000'
   input.pattern='[0-9]{5}-?[0-9]{3}'
   input.maxLength=9
  }else if(key==='street')input.placeholder=tr('Rua ou avenida','Street or avenue','Calle o avenida')
  else if(key==='number')input.placeholder='123'
  else if(key==='complement')input.placeholder=tr('Apto, bloco…','Apt, building…','Piso, bloque…')
  else if(key==='cidade')input.autocomplete='address-level2'
  group.append(caption,input)
  root.append(group)
  fields[key]=input
  captions[key]=caption
 }
 const {cep,pais}=fields
 const status=document.createElement('small')
 status.setAttribute('role','status')
 root.append(status)
 // Fora do Brasil: código postal livre e opcional, bairro opcional, sem UF e sem busca no ViaCEP.
 const brasil={cep:labels.cep,bairro:labels.bairro}
 const ajustarPais=()=>{
  const fora=aspieEndereco.exterior(pais.value)
  captions.cep.textContent=fora?tr('Código postal (opcional)','Postal code (optional)','Código postal (opcional)'):brasil.cep
  cep.required=!fora
  cep.pattern=fora?'[A-Za-z0-9 \\-]{2,10}':'[0-9]{5}-?[0-9]{3}'
  cep.maxLength=fora?10:9
  cep.inputMode=fora?'text':'numeric'
  cep.placeholder=fora?'':'00000-000'
  fields.bairro.required=!fora&&completo
  captions.bairro.textContent=fora?brasil.bairro+tr(' (opcional)',' (optional)',' (opcional)'):brasil.bairro
  fields.uf.required=!fora&&completo
  fields.uf.disabled=fora
  fields.uf.closest('div').hidden=fora
  if(fora){fields.uf.value='';cancel()}
 }
 pais.addEventListener('change',()=>{
  last=''
  ajustarPais()
  // Rótulos e campos mudaram: avisa o leitor de tela.
  status.textContent=aspieEndereco.exterior(pais.value)?tr('Fora do Brasil: sem UF; código postal e bairro opcionais.','Outside Brazil: no state; postal code and district optional.','Fuera de Brasil: sin estado; código postal y barrio opcionales.'):''
 })
 // Valores que vieram do ViaCEP: somem se o CEP mudar, a menos que a pessoa tenha editado.
 const filled=['street','bairro','cidade','uf']
 let controller,last='',auto={}
 const cancel=()=>{
  controller?.abort()
  controller=null
  status.textContent=''
 }
 const lookup=async()=>{
  if(aspieEndereco.exterior(pais.value))return
  const digits=cep.value.replace(/\D/g,'').slice(0,8)
  const formatted=digits.replace(/^(\d{5})(\d)/,'$1-$2')
  if(cep.value!==formatted)cep.value=formatted
  if(digits===last)return
  cancel()
  for(const key of filled)if(auto[key]&&fields[key].value===auto[key])fields[key].value=''
  auto={}
  last=digits
  if(digits.length!==8)return
  const current=controller=new AbortController()
  const timer=setTimeout(()=>current.abort(),6500)
  status.textContent=tr('Buscando endereço…','Looking up address…','Buscando dirección…')
  try{
   const res=await fetch('https://viacep.com.br/ws/'+digits+'/json/',{signal:current.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!res.ok)throw Error()
   const data=aspieEndereco.viaCep(await res.json())
   if(controller!==current)return
   if(!data){
    status.textContent=tr('Confira o CEP ou preencha o endereço.','Check the postal code or enter the address.','Revisa el código o escribe la dirección.')
   }else{
    for(const key of filled)if(data[key]&&!fields[key].value)auto[key]=fields[key].value=data[key]
    status.textContent=tr('Endereço encontrado pelo CEP. Confira os campos.','Address found. Please check the fields.','Dirección encontrada. Revisa los campos.')
   }
  }catch{
   if(controller===current)status.textContent=tr('Consulta indisponível. Preencha o endereço.','Lookup unavailable. Enter the address.','Consulta no disponible. Escribe la dirección.')
  }finally{clearTimeout(timer)}
 }
 cep.addEventListener('input',lookup)
 cep.addEventListener('change',lookup)
 for(const key of filled)fields[key].addEventListener('input',()=>{delete auto[key]})
 const value=()=>Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value.trim()]))
 return {
  load(endereco={}){
   cancel()
   const v=aspieEndereco.daApi(endereco)
   for(const key in fields)fields[key].value=v[key]||''
   // País gravado que não está na lista: entra como opção, para não virar Brasil ao salvar.
   if(v.pais&&![...pais.options].some(o=>o.value===v.pais))pais.add(new Option(aspieEndereco.nomePais(v.pais,lang),v.pais))
   pais.value=v.pais||'BR'
   ajustarPais()
   last=cep.value.replace(/\D/g,'')
   auto={}
  },
  value,
  api:()=>aspieEndereco.paraApi(value()),
  pais,
  cancel
 }
}
if(typeof document==='object'&&document.querySelector('#joinAddress'))addressFields(document.querySelector('#joinAddress'),{completo:true})
