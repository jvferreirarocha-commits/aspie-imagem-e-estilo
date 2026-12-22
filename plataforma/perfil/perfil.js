// Perfil da associada: lê e grava em /api/associada/perfil (docs/api/associadas.md, "Perfil").
const $=s=>document.querySelector(s)
const lang=localStorage.getItem('aspie-lang')
const t=(pt,en,es)=>lang==='en'?en:lang==='es'?es:pt
document.documentElement.lang=t('pt-BR','en','es')
const conta=aspieConta
let ficha=null
// Campo da tela -> [rótulo, tipo do input, valor da ficha, valor mostrado].
const fields={
 nickname:[t('Apelido','Nickname','Apodo'),'text',f=>f.apelido||''],
 email:[t('E-mail','Email','Correo electrónico'),'email',f=>f.email||''],
 tel:[t('Telefone','Phone','Teléfono'),'tel',f=>conta.telefone(f.telefone)],
 skills:[t('Especialidades (separe por vírgula)','Specialties (comma separated)','Especialidades (separa con comas)'),'text',f=>(f.especialidades||[]).join(', ')]
}
const title=t('Editar perfil','Edit profile','Editar perfil')
document.title=title+' | ASPIE'
$('h1').textContent=title
$('a span').textContent=t('Voltar à Home','Back to Home','Volver a Home')
$('aside span').textContent=t('Seu perfil.','Your profile.','Tu perfil.')
$('aside em').textContent=t('Sua identidade na ASPIE.','Your identity at ASPIE.','Tu identidad en ASPIE.')
const plano=()=>t(['Membro efetivo','Membro estudante','Membro afiliado','Membro honorário'],['Full member','Student member','Affiliate member','Honorary member'],['Miembro efectivo','Miembro estudiante','Miembro afiliado','Miembro honorario'])[['efetivo','estudante','afiliado','honorario'].indexOf(ficha?.modalidade?.slug)]??ficha?.modalidade?.nome??''
$('#photo').setAttribute('aria-label',t('Alterar foto','Change photo','Cambiar foto'))
$('#removePhoto').textContent=t('Remover foto','Remove photo','Quitar foto')
$('#discard').textContent=t('Descartar','Discard','Descartar')
$('#save').textContent=t('Confirmar','Confirm','Confirmar')
$('#confirmPassword label').textContent=t('Senha atual, para confirmar','Current password, to confirm','Contraseña actual, para confirmar')
$('#directoryLabel').textContent=t('Aparecer no diretório público','Show me in the public directory','Aparecer en el directorio público')
$('#directoryHint').textContent=t('Mostra nome, modalidade, cidade e especialidades. Nunca e-mail, telefone ou CPF.','Shows name, membership type, city and specialties. Never email, phone or CPF.','Muestra nombre, modalidad, ciudad y especialidades. Nunca correo, teléfono ni CPF.')
const modal=$('dialog')
const say=s=>$('#status').textContent=s

// Valor digitado -> o que vai para a API. undefined = inválido.
function paraApi(k,valor){
 const v=valor.trim()
 if(k==='nickname')return v.replace(/\s+/g,' ')||null
 if(k==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)?v.toLowerCase():undefined
 if(k==='tel'){const n=conta.telefoneDigitos(v);return n===null?undefined:n||null}
 const lista=conta.especialidades(v)
 return lista.length<=10&&lista.every(s=>s.length<=60)?lista:undefined
}
const nomesApi={nickname:'apelido',tel:'telefone',skills:'especialidades'}

function aplicar(nova){
 ficha=nova
 $('#name').textContent=ficha.nome||''
 $('#plan').textContent=plano()
 $('#cpf').textContent=ficha.cpf||t('Não informado','Not provided','No informado')
 $('#directoryInput').checked=!!ficha.aceiteDiretorio
 Object.values(refresh).forEach(f=>f())
 avatar()
}
function avatar(){
 $('#initials').textContent=aspieSessao.iniciais(ficha?.nome)
 const img=$('#photo img'),url=ficha?.foto?.url
 img.hidden=!url
 $('#initials').hidden=!!url
 $('#removePhoto').hidden=!url
 if(url&&img.getAttribute('src')!==url)img.src=url
}
// Mensagem de erro da API no campo certo.
function erroNoCampo(erro,input){
 say(erro.message)
 if(erro.status===422&&input){input.setAttribute('aria-invalid','true');input.focus()}
}

const refresh={}
for(const [key,[label,type,ler]] of Object.entries(fields)){
 const box=$('#'+key)
 box.innerHTML='<div class="row"><input><button><svg aria-hidden="true"><use/></svg></button></div>'
 const input=box.querySelector('input'),button=box.querySelector('button')
 input.type=type
 input.autocomplete={nickname:'nickname',email:'email',tel:'tel-national'}[key]||'off'
 input.maxLength=key==='nickname'?40:key==='tel'?24:key==='skills'?660:254
 if(key==='nickname')input.placeholder=t('Como quer ser chamado?','How should we call you?','¿Cómo te llamamos?')
 {
  const group=document.createElement('div'),caption=document.createElement('label')
  caption.textContent=label
  input.id='field-'+key
  caption.htmlFor=input.id
  input.before(group)
  group.append(caption,input)
 }
 if(key==='email'){
  const pendente=document.createElement('small')
  pendente.id='emailPending'
  pendente.setAttribute('aria-live','polite')
  box.append(pendente)
  input.setAttribute('aria-describedby','emailPending')
 }
 let saved=''
 const changed=()=>input.value.trim()!==saved
 function icon(){
  const ready=changed()
  button.classList.toggle('ready',ready)
  button.querySelector('use').setAttribute('href',ready?'#check':'#pen')
  button.setAttribute('aria-label',(ready?t('Confirmar','Confirm','Confirmar'):t('Editar','Edit','Editar'))+' '+label)
 }
 function reset(){
  saved=ficha?ler(ficha):''
  input.value=saved
  input.readOnly=true
  input.removeAttribute('aria-invalid')
  if(key==='email')$('#emailPending').textContent=ficha?.emailPendente?t('Aguardando a confirmação de ','Waiting for confirmation of ','Esperando la confirmación de ')+ficha.emailPendente+t('. Abra o link enviado para esse e-mail.','. Open the link sent to that address.','. Abre el enlace enviado a ese correo.'):''
  icon()
 }
 refresh[key]=reset
 // Só leitura até a ficha chegar: sem ela, gravar mandaria valor sem relação com o perfil.
 reset()
 function edit(){
  if(!ficha)return
  input.readOnly=false
  input.focus()
  input.select()
 }
 input.onclick=edit
 input.oninput=()=>{icon();say('');input.removeAttribute('aria-invalid')}
 input.onkeydown=e=>{
  if(e.key==='Escape')reset()
  if(e.key==='Enter'){e.preventDefault();button.click()}
 }
 input.onblur=()=>{if(!changed())reset()}
 button.onclick=()=>{
  if(!ficha)return
  if(!changed()){edit();return}
  const valor=paraApi(key,input.value)
  if(valor===undefined||input.validity.typeMismatch){
   say(t('Confira o campo ','Check the field ','Revisa el campo ')+label+'.')
   input.setAttribute('aria-invalid','true')
   input.focus()
   return
  }
  const email=key==='email'
  $('#question').textContent=t('Confirmar alteração?','Confirm change?','¿Confirmar el cambio?')
  $('#newValue').textContent=label+' · '+((Array.isArray(valor)?valor.join(', '):valor)||(key==='nickname'?t('Usar o primeiro nome','Use first name','Usar el primer nombre'):t('Remover','Remove','Quitar')))
  $('#card').hidden=key!=='nickname'&&!email
  $('#card').textContent=email?t('Enviamos um link para o novo e-mail. A troca só vale depois que você abrir o link.','We will send a link to the new address. The change only takes effect after you open it.','Enviaremos un enlace al nuevo correo. El cambio vale cuando abras el enlace.'):t('O apelido aparece na plataforma. A carteirinha mantém seu nome completo.','Your nickname appears on the platform. Your card keeps your full name.','Tu apodo aparece en la plataforma. La credencial conserva tu nombre completo.')
  $('#confirmPassword').hidden=!email
  $('#password').value=''
  $('#password').required=email
  erroModal('')
  // Fechar sem gravar devolve o valor salvo; com erro 422 o campo fica com o valor digitado e marcado.
  modal.onclose=()=>{if(!modal.dataset.salvando&&!input.hasAttribute('aria-invalid'))reset()}
  $('#save').onclick=async()=>{
   const senha=$('#password')
   if(email&&!senha.value){erroModal(t('Digite sua senha atual para confirmar.','Enter your current password to confirm.','Escribe tu contraseña actual para confirmar.'),senha);return}
   erroModal('')
   $('#save').disabled=true
   modal.dataset.salvando='1'
   say(t('Salvando…','Saving…','Guardando…'))
   let r
   try{
    r=email?await aspieApi.post('/api/associada/perfil/email',{email:valor,senha:senha.value}):await aspieApi.patch('/api/associada/perfil',{[nomesApi[key]]:valor})
   }catch(erro){
    $('#save').disabled=false
    delete modal.dataset.salvando
    say('')
    if(email&&erro.errors?.senha){erroModal(erro.message,senha);return}
    if(erro.status===422||!modal.open){
     // 422: o erro é do valor; o diálogo fecha e o campo fica marcado, com o que foi digitado.
     input.setAttribute('aria-invalid','true')
     modal.close()
     erroNoCampo(erro,input)
     return
    }
    // Rede, 429, 5xx: o diálogo continua aberto, com o valor digitado, para tentar de novo.
    erroModal(erro.message,$('#save'))
    return
   }
   $('#save').disabled=false
   delete modal.dataset.salvando
   modal.close()
   if(email){
    const ok=r?.message||t('Enviamos um link de confirmação para o novo e-mail.','We sent a confirmation link to the new email.','Enviamos un enlace de confirmación al nuevo correo.')
    say(ok)
    // O pedido já valeu: falha ao recarregar a ficha não é falha ao gravar.
    try{aplicar(await conta.perfil(true))}
    catch{reset();say(ok+' '+t('Atualize a página para ver o e-mail aguardando confirmação.','Reload the page to see the email awaiting confirmation.','Recarga la página para ver el correo pendiente de confirmación.'))}
   }else{
    aplicar(r.data)
    say(t('Alteração salva.','Change saved.','Cambio guardado.'))
   }
   button.focus()
  }
  modal.showModal()
 }
}
// Erro dentro do diálogo modal: o #status fica atrás dele, inerte.
function erroModal(texto,foco){
 $('#modalErro').textContent=texto
 const senha=$('#password')
 if(foco===senha)senha.setAttribute('aria-invalid','true')
 else senha.removeAttribute('aria-invalid')
 foco?.focus()
}
$('#password').oninput=()=>{$('#password').removeAttribute('aria-invalid');$('#modalErro').textContent=''}
$('#discard').onclick=()=>modal.close()
$('#photo').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error(t('Use JPG, PNG ou WebP.','Use JPG, PNG or WebP.','Usa JPG, PNG o WebP.'))
  const bitmap=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=480
  const ctx=canvas.getContext('2d'),s=Math.min(bitmap.width,bitmap.height)
  ctx.fillStyle='#f8f4ed'
  ctx.fillRect(0,0,480,480)
  ctx.drawImage(bitmap,(bitmap.width-s)/2,(bitmap.height-s)/2,s,s,0,0,480,480)
  bitmap.close()
  const blob=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.89))
  if(!blob)throw new Error(t('Use JPG, PNG ou WebP.','Use JPG, PNG or WebP.','Usa JPG, PNG o WebP.'))
  const dados=new FormData()
  dados.append('foto',blob,'foto.jpg')
  say(t('Enviando foto…','Uploading photo…','Enviando foto…'))
  aplicar((await aspieApi.upload('/api/associada/perfil/foto',dados)).data)
  say(t('Foto atualizada.','Photo updated.','Foto actualizada.'))
 }catch(erro){say(t('Não foi possível salvar a foto. ','Unable to save photo. ','No se pudo guardar la foto. ')+erro.message)}
}
$('#removePhoto').onclick=async()=>{
 if(!confirm(t('Remover sua foto?','Remove your photo?','¿Quitar tu foto?')))return
 try{
  aplicar((await aspieApi.delete('/api/associada/perfil/foto')).data)
  say(t('Foto removida.','Photo removed.','Foto quitada.'))
  $('#photo').focus()
 }catch(erro){say(erro.message)}
}
$('#directoryInput').onchange=async e=>{
 const input=e.target,ligado=input.checked,tinhaFoco=document.activeElement===input
 input.disabled=true
 try{
  aplicar((await aspieApi.patch('/api/associada/perfil',{aceiteDiretorio:ligado})).data)
  say(ligado?t('Você aparece no diretório público.','You are listed in the public directory.','Apareces en el directorio público.'):t('Você saiu do diretório público.','You left the public directory.','Saliste del directorio público.'))
 }catch(erro){input.checked=!ligado;say(erro.message)}
 finally{input.disabled=false;if(tinhaFoco)input.focus()}
}

// Endereço: a API pede bairro, cidade e UF; o ViaCEP (endereco.js) preenche quando acha o CEP.
const address=addressFields($('#profileAddress'))
$('#street').autocomplete='address-line1'
$('#complement').autocomplete='address-line2'
const extras={bairro:t('Bairro','Neighborhood','Barrio'),cidade:t('Cidade','City','Ciudad'),uf:t('UF','State','Estado')}
for(const [id,label] of Object.entries(extras)){
 if($('#'+id))continue
 const group=document.createElement('div'),caption=document.createElement('label'),input=document.createElement('input')
 input.id=caption.htmlFor=id
 caption.textContent=label
 input.required=true
 input.pattern='.*\\S.*'
 input.maxLength=id==='uf'?2:120
 if(id==='uf'){input.pattern='[A-Za-z]{2}';input.autocomplete='address-level1';input.style.textTransform='uppercase'}
 if(id==='cidade')input.autocomplete='address-level2'
 group.append(caption,input)
 $('#profileAddress small[role=status]').before(group)
}
$('#profileAddress').addEventListener('viacep',e=>{
 const d=e.detail
 $('#bairro').value=d.bairro||$('#bairro').value
 $('#cidade').value=d.localidade||$('#cidade').value
 $('#uf').value=d.uf||$('#uf').value
})
const addressForm=$('#addressForm')
const addressButton=$('#editAddress')
$('#addressLabel').textContent=t('Endereço','Address','Dirección')
addressButton.setAttribute('aria-label',t('Editar endereço','Edit address','Editar dirección'))
$('#cancelAddress').textContent=t('Cancelar','Cancel','Cancelar')
$('#saveAddress').textContent=t('Salvar endereço','Save address','Guardar dirección')
function displayAddress(){
 const e=ficha?.endereco||{},cep=e.cep?String(e.cep).replace(/^(\d{5})(\d{3})$/,'$1-$2'):''
 address.load({cep,street:e.logradouro,number:e.numero,complement:e.complemento})
 for(const id of Object.keys(extras))$('#'+id).value=e[id]||''
 $('#addressText').textContent=[e.logradouro,e.numero,e.complemento,e.bairro,[e.cidade,e.uf].filter(Boolean).join('/'),cep].filter(Boolean).join(', ')||t('Adicionar endereço','Add address','Añadir dirección')
 addressForm.hidden=true
 addressButton.setAttribute('aria-expanded','false')
}
refresh.address=displayAddress
addressButton.onclick=()=>{
 if(!addressForm.hidden){displayAddress();return}
 if(!ficha)return
 say('')
 addressForm.hidden=false
 addressButton.setAttribute('aria-expanded','true')
 $('#cep').focus()
}
$('#cancelAddress').onclick=()=>{displayAddress();addressButton.focus()}
addressForm.onsubmit=async e=>{
 e.preventDefault()
 const v=address.value()
 const endereco={cep:v.cep,logradouro:v.street,numero:v.number,complemento:v.complement||null,bairro:$('#bairro').value.trim(),cidade:$('#cidade').value.trim(),uf:$('#uf').value.trim().toUpperCase()}
 $('#saveAddress').disabled=true
 say(t('Salvando…','Saving…','Guardando…'))
 try{
  aplicar((await aspieApi.patch('/api/associada/perfil',{endereco})).data)
  addressButton.focus()
  say(t('Endereço salvo.','Address saved.','Dirección guardada.'))
 }catch(erro){
  say(erro.message)
  // Erros da API vêm como endereco.cep, endereco.uf...: o campo da tela tem outro id.
  const ids={cep:'cep',logradouro:'street',numero:'number',complemento:'complement',bairro:'bairro',cidade:'cidade',uf:'uf'}
  const campo=Object.keys(erro.errors||{}).map(k=>ids[k.replace('endereco.','')]).find(Boolean)
  if(campo){$('#'+campo).setAttribute('aria-invalid','true');$('#'+campo).focus()}
 }finally{$('#saveAddress').disabled=false}
}
addressForm.oninput=e=>e.target.removeAttribute?.('aria-invalid')

let carregado=false
async function carregar(){
 say(t('Carregando seu perfil…','Loading your profile…','Cargando tu perfil…'))
 try{
  aplicar(await conta.perfil(carregado))
  carregado=true
  say('')
 }catch(erro){
  say(t('Não foi possível carregar seu perfil. ','Unable to load your profile. ','No se pudo cargar tu perfil. ')+erro.message)
 }
}
function start(){
 if(sessionStorage.getItem('aspie-demo')==='overdue'){location.replace('../');return}
 if(sessionStorage.getItem('aspie-demo')!=='1'){location.replace('../../login/');return}
 document.body.hidden=false
 carregar()
}
window.addEventListener('pageshow',start)
window.addEventListener('pagehide',()=>document.body.hidden=true)
function sizeProfile(){
 document.documentElement.style.fontSize=(Number(localStorage.getItem('aspie-demo-text'))||16)+'px'
}
sizeProfile()
window.addEventListener('storage',e=>{
 if(e.key==='aspie-demo-text')sizeProfile()
})
