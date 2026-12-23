// Endereço com busca do CEP no ViaCEP. Uso: const e=addressFields(div,{completo:true}); e.load(endereco); e.value(); e.api().
// completo: bairro, cidade e UF obrigatórios, como a API pede. Sem ele (telas ainda de demonstração), ficam opcionais.
// Os campos levam data-campo="endereco.<campo da API>", para aspieApi.marcarErros destacar o erro 422.
const aspieEndereco=(()=>{
 const UFS=['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO']
 // Campo da tela -> campo da API.
 const API={cep:'cep',street:'logradouro',number:'numero',complement:'complemento',bairro:'bairro',cidade:'cidade',uf:'uf'}
 // Valor da tela -> formato da API (CEP só com dígitos, UF maiúscula, complemento vazio vira null).
 function paraApi(valor={}){
  const t=k=>String(valor[k]??'').trim()
  return {cep:t('cep').replace(/\D/g,''),logradouro:t('street'),numero:t('number'),complemento:t('complement')||null,bairro:t('bairro'),cidade:t('cidade'),uf:t('uf').toUpperCase()}
 }
 // Aceita o formato da API ou o antigo da tela; devolve o da tela.
 function daApi(e){
  if(!e||typeof e!=='object')return {}
  const saida={}
  for(const [tela,api] of Object.entries(API))saida[tela]=String(e[api]??e[tela]??'')
  if(/^\d{8}$/.test(saida.cep))saida.cep=saida.cep.replace(/^(\d{5})/,'$1-')
  return saida
 }
 // Resposta do ViaCEP -> campos da tela; null se o CEP não existe.
 function viaCep(data){
  if(!data||data.erro)return null
  const uf=String(data.uf||'').toUpperCase()
  return {street:String(data.logradouro||''),bairro:String(data.bairro||''),cidade:String(data.localidade||''),uf:UFS.includes(uf)?uf:''}
 }
 return {UFS,paraApi,daApi,viaCep}
})()
if(typeof module==='object')module.exports=aspieEndereco

function addressFields(root,{completo=false}={}){
 const lang=document.documentElement.lang
 const tr=(pt,en,es)=>lang==='en'?en:lang==='es'?es:pt
 const labels={
  cep:tr('CEP','Postal code (CEP)','Código postal (CEP)'),
  street:tr('Rua','Street','Calle'),
  number:tr('Número','Number','Número'),
  complement:tr('Complemento (opcional)','Apartment, unit (optional)','Complemento (opcional)'),
  bairro:tr('Bairro','District','Barrio'),
  uf:tr('UF','State','Estado'),
  cidade:tr('Cidade','City','Ciudad')
 }
 const fields={}
 root.classList.add('address-fields')
 for(const [key,label] of Object.entries(labels)){
  const group=document.createElement('div'),caption=document.createElement('label')
  const input=document.createElement(key==='uf'?'select':'input')
  input.id=caption.htmlFor=key
  input.dataset.campo='endereco.'+({street:'logradouro',number:'numero',complement:'complemento'}[key]||key)
  caption.textContent=label
  input.required=key!=='complement'&&(completo||!['bairro','cidade','uf'].includes(key))
  if(key==='uf'){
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
 }
 const {cep}=fields
 const status=document.createElement('small')
 status.setAttribute('role','status')
 root.append(status)
 // Valores que vieram do ViaCEP: somem se o CEP mudar, a menos que a pessoa tenha editado.
 const filled=['street','bairro','cidade','uf']
 let controller,last='',auto={}
 const cancel=()=>{
  controller?.abort()
  controller=null
  status.textContent=''
 }
 const lookup=async()=>{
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
   last=cep.value.replace(/\D/g,'')
   auto={}
  },
  value,
  api:()=>aspieEndereco.paraApi(value()),
  cancel
 }
}
if(typeof document==='object'&&document.querySelector('#joinAddress'))addressFields(document.querySelector('#joinAddress'),{completo:true})
