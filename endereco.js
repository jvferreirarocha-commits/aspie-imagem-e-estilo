function addressFields(root){
 const lang=document.documentElement.lang
 const tr=(pt,en,es)=>lang==='en'?en:lang==='es'?es:pt
 const labels={
  cep:tr('CEP','Postal code (CEP)','Código postal (CEP)'),
  street:tr('Rua','Street','Calle'),
  number:tr('Número','Number','Número'),
  complement:tr('Complemento (opcional)','Apartment, unit (optional)','Complemento (opcional)')
 }
 const fields={}
 root.classList.add('address-fields')
 for(const [key,label] of Object.entries(labels)){
  const group=document.createElement('div'),caption=document.createElement('label'),input=document.createElement('input')
  input.id=caption.htmlFor=key
  caption.textContent=label
  input.required=key!=='complement'
  input.maxLength=key==='number'?18:150
  if(input.required)input.pattern='.*\\S.*'
  if(key==='cep'){
   input.inputMode='numeric'
   input.autocomplete='postal-code'
   input.placeholder='00000-000'
   input.pattern='[0-9]{5}-?[0-9]{3}'
   input.maxLength=9
  }else if(key==='street')input.placeholder=tr('Rua ou avenida','Street or avenue','Calle o avenida')
  else if(key==='number')input.placeholder='123'
  else input.placeholder=tr('Apto, bloco…','Apt, building…','Piso, bloque…')
  group.append(caption,input)
  root.append(group)
  fields[key]=input
 }
 const {cep,street}=fields
 const status=document.createElement('small')
 status.setAttribute('role','status')
 root.append(status)
 let controller,last='',auto=''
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
  if(street.value===auto)street.value=''
  auto=''
  last=digits
  if(digits.length!==8)return
  const current=controller=new AbortController()
  const timer=setTimeout(()=>current.abort(),6500)
  status.textContent=tr('Buscando rua…','Looking up street…','Buscando calle…')
  try{
   const res=await fetch('https://viacep.com.br/ws/'+digits+'/json/',{signal:current.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!res.ok)throw Error()
   const data=await res.json()
   if(controller!==current)return
   if(data.erro||!data.logradouro){
    status.textContent=tr('Confira o CEP ou digite a rua.','Check the postal code or enter the street.','Revisa el código o escribe la calle.')
   }else{
    auto=street.value=data.logradouro
    root.dispatchEvent(new CustomEvent('viacep',{detail:data}))
    status.textContent=[data.bairro,data.localidade,data.uf].filter(Boolean).join(' · ')
   }
  }catch{
   if(controller===current)status.textContent=tr('Consulta indisponível. Digite a rua.','Lookup unavailable. Enter the street.','Consulta no disponible. Escribe la calle.')
  }finally{clearTimeout(timer)}
 }
 cep.addEventListener('input',lookup)
 cep.addEventListener('change',lookup)
 street.addEventListener('input',()=>{cancel();auto=''})
 return {
  load(value={}){
   cancel()
   for(const key in fields)fields[key].value=value[key]||''
   last=cep.value.replace(/\D/g,'')
   auto=street.value
  },
  value:()=>Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value.trim()])),
  cancel
 }
}
if(document.querySelector('#joinAddress'))addressFields(document.querySelector('#joinAddress'))
