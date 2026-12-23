function setupClub({$}){
 const root=$('#club'),nav=$('#clubLink'),C=partnerClub,A=aspieApi,K=aspieConteudoPainel,base='/api/diretoria/beneficios'
 let rows,current,x,lang,dirty=false,drag,reading=false
 const el=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const field=(name,label,hint='',type='text',attrs='')=>`<label>${label}<input name="${name}" type="${type}" placeholder="${hint}" maxlength="120" ${attrs}></label>`
 const btn=(name,label,css='')=>`<button type="button" data-action="${name}" class="clubBtn ${css}">${label}</button>`
 const status=r=>!r.live?'Rascunho':C.expired(r.live)?'Vencido':r.draft?'Publicado · em edição':'Publicado'
 const label=r=>r.draft?.name||r.live?.name||'Novo parceiro'
 const empty=()=>({name:'',texts:['','',''],address:'',logo:null,site:'',instagram:'',whatsapp:'',email:'',discount:10,usage:'unlimited',expires:'',code:'',notify:true})
 function safeLeave(){return !reading&&(!dirty||confirm('Descartar as alterações ainda não salvas?'))}
 // Chamada à API com a tela travada; depois recarrega a lista e abre o benefício (id).
 async function persist(fn,id,done,where='#clubMsg'){
  if(reading)return
  reading=true;root.inert=true
  const msg=el(where);if(msg)msg.textContent='Salvando…'
  let error
  try{const r=await fn();id=r?.data?.id??id}catch(err){error=err}
  finally{reading=false;root.inert=false}
  if(error){
   if(msg)msg.textContent=error.message
   const k=Object.keys(error.errors||{})[0],field=k&&root.querySelector('[name="'+CSS.escape({'texts.0':'about'}[k]||k)+'"]')
   if(field){if(k==='texts.0')el('#clubLang button')?.click();field.setAttribute('aria-invalid','true');field.focus()}
   else K.focar(msg)
   if(!error.saved)return
  }
  dirty=false
  await load(id,error?'Rascunho salvo, mas não publicado. '+error.message:done,error?'#clubMsg':where)
 }
 // Salva o rascunho: cria (POST) na primeira vez, depois PUT.
 async function store(){
  const r=current.id?await A.put(base+'/'+current.id,K.beneficio(x)):await A.post(base,K.beneficio(x))
  current.id=r.data.id
  return r
 }
 async function load(id,message='',where='#clubMsg'){
  try{rows=(await A.get(base)).data.map(K.registro)}
  catch(err){K.estado(root,'Não foi possível carregar os benefícios. '+err.message,route,'clubBtn');return}
  select(id);if(message){el(where).textContent=message;K.focar(el(where))}
 }
 function select(id){
  current=rows.find(r=>r.id===id)||rows[0]
  if(!current){current={draft:empty()};rows=[current]}
  lang=0;dirty=false;x=structuredClone(current.draft||current.live);draw()
 }
 function move(from,to){
  if(from===to||to<0||from<0||to>=rows.length||!safeLeave())return
  if(rows.some(r=>!r.id))return el('#clubOrderMsg').textContent='Salve o rascunho do novo benefício antes de mudar a ordem.'
  const next=rows.slice();next.splice(to,0,...next.splice(from,1))
  persist(()=>A.put(base+'/ordem',{ids:next.map(r=>r.id)}),current.id,'Ordem salva: '+label(rows[from])+' na posição '+(to+1)+' de '+rows.length+'.','#clubOrderMsg')
 }
 function draw(){
  root.innerHTML=`<div class="clubRow"><div><div class="label">Clube de benefícios</div><h2>Benefícios</h2></div>${btn('new','＋ Novo benefício','navy')}</div>
   <div class="clubRow clubNav"><div id="clubTabs"></div>${rows.length>1?'<div class="clubOrder"><p id="clubOrderMsg" role="status"></p><button type="button" aria-label="Mover '+E(label(current))+' para a esquerda">←</button><button type="button" aria-label="Mover '+E(label(current))+' para a direita">→</button></div>':''}</div>
   <div id="clubPreview" aria-label="Prévia do voucher"></div>
   <form id="clubForm" class="clubGrid" novalidate>
    <section><div class="clubRow"><h2>Dados do parceiro</h2><div id="clubLang">${['Português','Español','English'].map((l,i)=>btn(i,l)).join('')}</div></div>
    <div class="clubFields">
     <div class="clubFull clubLogo">${field('name','Nome da empresa','Nome do parceiro','text','required')}<label class="clubBtn">Trocar logo<input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Trocar logo"></label></div>
     <label class="clubFull">Apresentação<textarea name="about" rows="4" maxlength="950" placeholder="Conte um pouco sobre a empresa"></textarea></label>
     <label class="clubFull">Endereço<textarea name="address" rows="2" maxlength="220" placeholder="Rua, número, bairro, cidade e estado"></textarea></label>
     ${field('whatsapp','WhatsApp','(11) 90000-0000','tel')}${field('instagram','Instagram','@empresa ou link do perfil')}
     ${field('site','Site','https://empresa.com.br')}${field('email','E-mail','contato@empresa.com.br','email')}
    </div>
    <h3>Condições do benefício</h3>
    <div class="clubFields">${field('discount','Desconto (%)','10','number','min="1" max="100" step="1" required')}
     <label>Uso<select name="usage"><option value="unlimited">Ilimitado</option><option value="once">Único por associado</option></select></label>
     <label>Validade<select name="validity"><option value="forever">Sem vencimento</option><option value="date">Até uma data</option></select></label>
     ${field('expires','Válido até','','date')}${field('code','Código do cupom (opcional)','Ex. ASPIE10')}
    </div></section>
    <section class="clubPublish"><div class="clubRow"><h2>Publicação</h2><span id="clubState"></span></div>
     <div class="clubInfo"><strong>Visível para associados</strong><p>O voucher aparece em Benefícios na área do associado.${current.live?' Resgates: '+current.resgates.associadas+(current.resgates.associadas===1?' associado':' associados')+' · '+current.resgates.usos+(current.resgates.usos===1?' uso.':' usos.'):''}</p></div>
     <label class="clubRow">Avisar no sino da plataforma<input name="notify" type="checkbox" role="switch" aria-describedby="clubNotifyHint"></label>
     <small id="clubNotifyHint">O aviso respeita a preferência de novas parcerias do associado.${K.jaPublicado(current)?' Já publicado antes. Marque para avisar de novo, por exemplo se a data mudou.':''}</small>
     <p id="clubMsg" role="status"></p>
     <div class="clubButtons">${btn('draft','Salvar rascunho')}${btn('save',current.live?'Salvar e publicar':'Publicar','navy')}</div>
     ${current.live?btn('hide','Despublicar benefício','quiet'):btn('delete','Excluir rascunho','quiet')}
     ${current.live&&current.draft?btn('discard','Descartar rascunho','quiet'):''}
    </section>
   </form>`
  const f=el('form'),fields=f.elements,action=k=>el('[data-action="'+k+'"]'),msg=el('#clubMsg')
  const index=rows.indexOf(current)
  rows.forEach((r,i)=>{
   const b=document.createElement('button');b.className='clubBtn';b.textContent=label(r);b.title=status(r);b.draggable=rows.length>1
   b.setAttribute('aria-pressed',r===current);b.onclick=()=>{if(current!==r&&safeLeave()){select(r.id);K.focar(el('#clubTabs [aria-pressed=true]'))}}
   b.ondragstart=()=>drag=i;b.ondragover=e=>e.preventDefault()
   b.ondrop=e=>{e.preventDefault();move(drag,i)}
   el('#clubTabs').append(b)
  })
  all('.clubOrder button').forEach((b,i)=>{const n=index+(i?1:-1);b.disabled=!rows[n];b.onclick=()=>move(index,n)})
  const keys=['name','address','whatsapp','instagram','site','email','usage','expires','code','discount']
  for(const k of keys)fields[k].value=x[k]
  fields.notify.checked=x.notify;fields.validity.value=x.expires?'date':'forever'
  function preview(){
   fields.expires.parentElement.hidden=fields.validity.value==='forever'
   el('#clubPreview').replaceChildren(C.voucher(...K.voucher(x,lang)))
   el('#clubState').textContent=dirty?'Não salvo':status(current)
   el('#clubState').classList.toggle('active',!dirty&&!!current.live&&!C.expired(current.live))
  }
  function language(i){
   lang=i;fields.about.value=x.texts[i];fields.about.placeholder=i?'Sem tradução, será usado o texto em português.':'Conte um pouco sobre a empresa'
   all('#clubLang button').forEach((b,j)=>{b.setAttribute('aria-pressed',j===i);b.onclick=()=>language(j)})
   preview()
  }
  language(0)
  f.onsubmit=e=>e.preventDefault()
  f.oninput=e=>{
   if(e.target.type==='file')return
   e.target.setCustomValidity('');e.target.removeAttribute('aria-invalid');msg.textContent='';dirty=true
   for(const k of keys)x[k]=fields[k].value.trim()
   x.notify=fields.notify.checked;x.texts[lang]=fields.about.value.trim()
   if(fields.validity.value==='forever')x.expires=''
   preview()
  }
  // O logo vai para a API na hora; o benefício precisa existir antes (cria o rascunho, se for novo).
  el('input[type=file]').onchange=async e=>{
   const file=e.target.files[0];e.target.value='';if(!file||reading)return
   reading=true;root.inert=true;msg.textContent='Preparando imagem…'
   try{
    if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>12582912)throw Error()
    const pic=await createImageBitmap(file),canvas=document.createElement('canvas')
    canvas.width=canvas.height=360
    const scale=360/Math.max(pic.width,pic.height),w=pic.width*scale,h=pic.height*scale
    canvas.getContext('2d').drawImage(pic,(360-w)/2,(360-h)/2,w,h);pic.close()
    const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.92))
    if(!blob)throw Error()
    if(!current.id){msg.textContent='Criando o rascunho para receber o logo…';await store()}
    msg.textContent='Enviando logo…'
    x.logo=(await K.enviar(A,base+'/'+current.id+'/arquivos','arquivo',new File([blob],'logo.webp',{type:'image/webp'}))).data
    dirty=true;preview();msg.textContent='Logo enviado. Salve o rascunho ou publique para guardar.'
   }catch(err){msg.textContent=err instanceof A.ApiErro?err.message:'Escolha um JPG, PNG ou WebP de até 12 MB.'}
   finally{reading=false;root.inert=false}
  }
  function invalid(k,m){fields[k].setCustomValidity(m);fields[k].reportValidity();msg.textContent=m}
  function save(publish){
   if(reading)return
   for(const v of f.elements)v.setCustomValidity?.('')
   if(publish){
    if(!x.name)return invalid('name','Informe o nome da empresa.')
    if(!x.texts[0]){language(0);return invalid('about','Inclua a apresentação em português.')}
    if(!fields.discount.validity.valid)return invalid('discount','Informe um percentual inteiro de 1 a 100.')
    for(const k of ['whatsapp','instagram','site','email'])if(x[k]&&(!C.contact(k,x[k])||!fields[k].validity.valid))return invalid(k,'Confira o contato informado.')
    if(fields.validity.value==='date'&&(!x.expires||C.expired(x)))return invalid('expires','Informe uma data de hoje em diante.')
   }
   persist(async()=>{
    const r=await store()
    if(!publish)return r
    try{return await A.post(base+'/'+current.id+'/publicar')}catch(err){err.saved=true;throw err}
   },current.id,publish?'Benefício publicado.':'Rascunho salvo.')
  }
  action('save').onclick=()=>save(true);action('draft').onclick=()=>save(false)
  action('new').onclick=()=>{
   if(!safeLeave())return
   if(!rows.some(r=>!r.id))rows.push({draft:empty()})
   select(undefined);el('[name=name]').focus()
  }
  if(current.live)action('hide').onclick=()=>{
   if(reading||!confirm('Retirar o voucher da área do associado e manter o rascunho?'))return
   persist(async()=>{if(dirty)await store();return A.post(base+'/'+current.id+'/despublicar')},current.id,'Benefício retirado da área do associado.')
  }
  else action('delete').onclick=()=>{
   if(reading||!confirm('Excluir este rascunho?'))return
   if(!current.id){rows=rows.filter(r=>r!==current);dirty=false;select(rows[0]?.id);return}
   persist(()=>A.delete(base+'/'+current.id),null,'Rascunho excluído.')
  }
  if(action('discard'))action('discard').onclick=()=>{
   if(!reading&&confirm('Voltar à versão publicada?'))persist(()=>A.post(base+'/'+current.id+'/descartar'),current.id,'Rascunho descartado.')
  }
 }
 function route(){
  const active=location.hash==='#beneficios'
  root.hidden=!active
  if(!active){nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Benefícios | ASPIE'
  if(dirty||reading)return
  if(!rows)K.estado(root,'Carregando benefícios…')
  load(current?.id)
 }
 addEventListener('hashchange',route);route()
}
