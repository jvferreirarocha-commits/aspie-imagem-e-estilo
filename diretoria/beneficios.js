function setupClub({$}){
 const root=$('#club'),nav=$('#clubLink'),C=partnerClub
 let rows,current,x,lang,dirty=false,drag,reading=false,revision
 const el=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const field=(name,label,hint='',type='text',attrs='')=>`<label>${label}<input name="${name}" type="${type}" placeholder="${hint}" maxlength="120" ${attrs}></label>`
 const btn=(name,label,css='')=>`<button type="button" data-action="${name}" class="clubBtn ${css}">${label}</button>`
 const status=r=>!r.live?'Rascunho':C.expired(r.live)?'Vencido':r.draft?'Publicado · em edição':'Publicado'
 const label=r=>r.draft?.name||r.live?.name||'Novo parceiro'
 const empty=()=>({name:'',texts:['','',''],address:'',logo:'',site:'',instagram:'',whatsapp:'',email:'',discount:10,usage:'unlimited',expires:'',code:'',notify:true})
 function safeLeave(){return !reading&&(!dirty||confirm('Descartar as alterações ainda não salvas?'))}
 function persist(next,id,action,info){
  if(localStorage.getItem(C.key)!==revision){alert('As parcerias mudaram em outra aba. Recarregue a página antes de continuar.');return}
  try{const raw=JSON.stringify(next);localStorage.setItem(C.key,raw);revision=raw}
  catch{alert('Não foi possível salvar. Confira o espaço disponível no navegador.');return}
  rows=next;dirty=false;aspieAdmin.log('Benefícios',action,info)
  select(id)
 }
 function select(id){
  current=rows.find(r=>r.id===id)||rows[0]
  if(!current){current={id:crypto.randomUUID(),draft:empty()};rows=[current]}
  lang=0;dirty=false;x=structuredClone(current.draft||current.live);draw()
 }
 function move(from,to){
  if(from===to||to<0||from<0||to>=rows.length||!safeLeave())return
  const next=rows.slice();next.splice(to,0,...next.splice(from,1))
  persist(next,current.id,'Reordenou parcerias',label(rows[from]))
 }
 function draw(){
  root.innerHTML=`<div class="clubRow"><div><div class="label">Clube de benefícios</div><h2>Benefícios</h2></div>${btn('new','＋ Novo benefício','navy')}</div>
   <div class="clubRow clubNav"><div id="clubTabs"></div>${rows.length>1?'<div class="clubOrder"><button aria-label="Mover para a esquerda">←</button><button aria-label="Mover para a direita">→</button></div>':''}</div>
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
     <div class="clubInfo"><strong>Visível para associados</strong><p>O voucher aparece em Benefícios na área do associado.</p></div>
     <label class="clubRow">Avisar no sino da plataforma<input name="notify" type="checkbox" role="switch"></label>
     <small>O aviso respeita a preferência de novas parcerias do associado.</small>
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
   b.setAttribute('aria-pressed',r===current);b.onclick=()=>{if(current!==r&&safeLeave())select(r.id)}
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
   el('#clubPreview').replaceChildren(C.voucher(x,lang))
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
   e.target.setCustomValidity('');msg.textContent='';dirty=true
   for(const k of keys)x[k]=fields[k].value.trim()
   x.notify=fields.notify.checked;x.texts[lang]=fields.about.value.trim()
   if(fields.validity.value==='forever')x.expires=''
   preview()
  }
  el('input[type=file]').onchange=async e=>{
   const file=e.target.files[0];if(!file)return
   reading=true;msg.textContent='Preparando imagem…'
   try{
    if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>12582912)throw Error()
    const pic=await createImageBitmap(file),canvas=document.createElement('canvas')
    canvas.width=canvas.height=360
    const scale=360/Math.max(pic.width,pic.height),w=pic.width*scale,h=pic.height*scale
    canvas.getContext('2d').drawImage(pic,(360-w)/2,(360-h)/2,w,h);pic.close()
    x.logo=canvas.toDataURL('image/webp',.92);dirty=true;preview();msg.textContent=''
   }catch{msg.textContent='Escolha um JPG, PNG ou WebP de até 12 MB.'}
   finally{reading=false;e.target.value=''}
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
   const next=structuredClone(rows),r=next[index]
   if(publish){
    x.discount=Number(x.discount)
    x.announced=x.notify?(!r.live||!r.live.notify?Date.now():r.live.announced):null
    r.live=x;delete r.draft
   }else r.draft=x
   persist(next,r.id,publish?'Publicou benefício':'Salvou rascunho',x.name)
  }
  action('save').onclick=()=>save(true);action('draft').onclick=()=>save(false)
  action('new').onclick=()=>{
   if(!safeLeave())return
   const r={id:crypto.randomUUID(),draft:empty()};rows.push(r);select(r.id);el('[name=name]').focus()
  }
  if(current.live)action('hide').onclick=()=>{
   if(reading||!confirm('Retirar o voucher da área do associado e manter o rascunho?'))return
   const next=rows.slice();next[index]={id:current.id,draft:x};persist(next,current.id,'Despublicou benefício',x.name)
  }
  else action('delete').onclick=()=>{
   if(!reading&&confirm('Excluir este rascunho?'))persist(rows.filter(r=>r!==current),null,'Excluiu rascunho',label(current))
  }
  if(action('discard'))action('discard').onclick=()=>{
   if(!reading&&confirm('Voltar à versão publicada?')){const next=rows.slice();next[index]={id:current.id,live:current.live};persist(next,current.id,'Descartou rascunho',x.name)}
  }
 }
 function route(){
  const active=location.hash==='#beneficios'
  root.hidden=!active
  if(!active){nav.removeAttribute('aria-current');return}
  $('#inicio').hidden=true;$('#home').removeAttribute('aria-current');nav.setAttribute('aria-current','page')
  document.title='Benefícios | ASPIE'
  if(dirty||reading)return
  revision=localStorage.getItem(C.key);rows=C.load();select(current?.id)
 }
 addEventListener('hashchange',route);route()
}
