function setupFinance({$,members,brl,shift,now,t}){
 const root=$('#financeiro'), sub=$('#paySub'), fold=$('#payFold')
 const pages={pagamentos:'Pagamentos',cobrancas:'Cobranças avulsas',cupons:'Cupons'}
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const today=iso(now), month=today.slice(0,7), date=d=>d.split('-').reverse().join('/')
 const modes=['Efetivo','Estudante','Afiliado','Honorário']
 const states=['Todos','Em aberto','Em atraso','Pagos','Contestados']
 const key='aspie:002:finance:v1'
 const load=()=>{const data=JSON.parse(localStorage.getItem(key)||"null");return data?{items:data.items,coupons:aspieCoupons()}:null}
 const seed=[
 [42,'Parcela',4990,1,'Cartão',0,'Parcela 5 de 12'],
 [57,'Anuidade',39990,-3,'Pix',3],
 [18,'Parcela',3990,-8,'Cartão',0,'Parcela 4 de 12'],
 [63,'Anuidade',49990,-35,'Cartão',4],
 [31,'Renovação',49990,-38,'Boleto',0,'Renovação anual'],
 [0,'Avulsa',8000,12,'Pix',0,'Workshop de março','Paula Rios'],
 [0,'Avulsa',8000,-1,'Pix',3,'Workshop de março','Nina Castro']
 ].map(([id,type,amount,offset,method,status,description=type,name],i)=>({id,type,amount,due:iso(shift(offset)),method,status,description,name,uid:'seed'+i}))
 let db=load()||{items:seed,coupons:aspieCoupons()}
 function save(next){
  try{if(next.coupons!==db.coupons)localStorage.setItem("aspie:coupons:v1",JSON.stringify(next.coupons));else localStorage.setItem(key,JSON.stringify({items:next.items}))}
  catch{alert('Não foi possível salvar neste navegador.');return false}
  if(next.coupons!==db.coupons)aspieAdmin.log('Financeiro','Salvou cupom')
  else if(next.items.length>db.items.length)aspieAdmin.log('Financeiro','Registrou cobrança avulsa',brl(next.items[0].amount))
  db=next;dispatchEvent(new Event('financechange'));return true
 }
 if(!load())save(db)
 addEventListener("storage",e=>{if(e.key===key||e.key==="aspie:coupons:v1"){db=load()||db;dispatchEvent(new Event("financechange"));if(location.hash==="#pagamentos")route()}})
 const status=x=>x.status||(x.due<today?2:1)
 const person=x=>members.find(m=>m.id===x.id)
 const name=x=>person(x)?.name||x.name||'Cadastro indisponível'
 const group=x=>person(x)?modes[person(x).type]:'Não associado'
 const badge=x=>'<span class="fbadge b'+status(x)+'">'+['','Em aberto','Em atraso','Pago','Contestado'][status(x)]+'</span>'
 function summary(){
  const sums=[3,1,2].map(s=>db.items.reduce((n,x)=>n+(status(x)===s&&x.due.startsWith(month)?x.amount:0),0))
  return {sums,upcoming:db.items.filter(x=>status(x)===1&&x.due<=iso(shift(30))).length}
 }
 function expand(open){sub.hidden=!open;fold.setAttribute('aria-expanded',open)}
 fold.onclick=()=>expand(sub.hidden)
 $('#payLink').onclick=()=>expand(true)
 function route(){
  root.querySelector('#chargeDialog[open]')?.close()
  const page=location.hash.slice(1),active=Object.hasOwn(pages,page)
  root.hidden=!active
  for(const a of document.querySelectorAll('#payLink,#paySub a')){
   if(a.hash===location.hash)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
  }
  if(!active)return
  expand(true);$('#inicio').hidden=true;$('#home').removeAttribute('aria-current')
  document.title=pages[page]+' | ASPIE'
  root.innerHTML='<div class="fbar"><div><div class="label">Financeiro</div><h2>'+pages[page]+'</h2></div><div id="faction"></div></div><div id="fbody"></div>'
  ;({pagamentos:payments,cobrancas:charges,cupons:coupons})[page]()
 }
 const options=a=>a.map(v=>'<option>'+esc(v)+'</option>').join('')
 const pair=(k,v)=>'<div class="fpair"><span>'+k+'</span><strong>'+esc(v)+'</strong></div>'
 const blank='<p class="fempty">Nenhum resultado encontrado.</p>'
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 function table(items,selected,click){
  $('#frows').innerHTML=items.length?'<div class="fline fhead"><span>Pagador</span><span>Cobrança</span><span>Valor</span><span>Vence em</span><span>Situação</span></div>'+items.map(x=>`<button class="fline" aria-pressed="${selected===x}"><span><b>${esc(name(x))}</b><small>${group(x)}</small></span><span>${esc(x.description)}</span><strong>${brl(x.amount)}</strong><span>${date(x.due)}</span>${badge(x)}</button>`).join(''):blank
  document.querySelectorAll('#frows button').forEach((b,i)=>b.onclick=()=>click(items[i]))
 }
 function validLink(s){
  try{const u=new URL(s);return ['https://asaas.com','https://www.asaas.com'].includes(u.origin)&&!u.username&&!u.password&&u.pathname.length>1}catch{return false}
 }
 function detail(x){
  const el=$('#fdetail')
  if(!x){el.innerHTML='<h2>Detalhes</h2><p>Selecione uma cobrança na lista.</p>';return}
  const late=Math.round((Date.parse(today)-Date.parse(x.due))/86400000)
  el.innerHTML=`<div class="label">${esc(x.description)}</div><h2>${esc(name(x))}</h2>
  <div class="fbar">${badge(x)}<h2>${brl(x.amount)}</h2></div>
  ${x.type==='Parcela'?'<div class="fmeter">'+Array.from({length:12},(_,i)=>'<i class="'+(i<(x.id===42?4:3)?'done':'')+'"></i>').join('')+'</div>':''}
  ${pair('Vencimento',date(x.due))}${pair('Forma',x.method)}${pair('Tipo',x.type)}
  ${x.event?pair('Evento',x.event):''}${status(x)===2?pair('Atraso',late+(late===1?' dia':' dias')):''}
  ${x.id?'<a class="fbtn" href="#associados/'+x.id+'">Ver ficha do associado ↗</a>':''}
  <div id="flinks"></div>`
  if(![1,2].includes(status(x)))return
  const links=$('#flinks')
  if(validLink(x.url)){
   links.innerHTML='<button class="fbtn primary">Copiar link de pagamento</button><a class="fbtn" target="_blank" rel="noopener noreferrer">Compartilhar no WhatsApp ↗</a><a class="fbtn" target="_blank" rel="noopener noreferrer">Abrir no Asaas ↗</a>'
   const [wa,open]=links.querySelectorAll('a')
   open.href=x.url;wa.href='https://wa.me/?text='+encodeURIComponent('ASPIE · '+x.description+' · '+brl(x.amount)+' · Vencimento '+date(x.due)+'\n'+x.url)
   links.firstChild.onclick=async e=>{try{await navigator.clipboard.writeText(x.url);e.target.textContent='Link copiado'}catch{prompt('Copie o link',x.url)}}
  }else links.innerHTML='<p>Sem link de pagamento vinculado.</p>'
  links.insertAdjacentHTML('beforeend','<details><summary>'+(x.url?'Editar':'Vincular')+' link do Asaas</summary><form><input aria-label="Link do Asaas" type="url" placeholder="https://www.asaas.com/…" value="'+esc(x.url)+'"><button class="fbtn">Salvar link</button></form></details>')
  const input=links.querySelector('input')
  input.oninput=()=>input.setCustomValidity('')
  links.querySelector('form').onsubmit=e=>{
   e.preventDefault();const url=input.value.trim()
   if(url&&!validLink(url)){input.setCustomValidity('Informe o link HTTPS da cobrança no Asaas.');input.reportValidity();return}
   const old=x.url;x.url=url
   if(save(db))detail(x);else x.url=old
  }
 }
 function csv(items){
  const rows=[['Pagador','Modalidade','Tipo','Descrição','Valor (R$)','Vencimento','Forma','Situação','Evento'],...items.map(x=>[name(x),group(x),x.type,x.description,(x.amount/100).toFixed(2).replace('.',','),date(x.due),x.method,['','Em aberto','Em atraso','Pago','Contestado'][status(x)],x.event||''])]
  const data=rows.map(row=>row.map(v=>'"'+(/^[\s]*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"').join(';')).join('\r\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}));a.download='pagamentos-'+today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 function payments(){
  $('#faction').innerHTML='<button class="fbtn" id="exportPay"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>Exportar CSV</button>'
  const titles=['Recebido','Em aberto','Em atraso']
  $('#fbody').innerHTML=`<div class="ftotals">${summary().sums.map((a,i)=>'<section><span>'+titles[i]+' em '+now.toLocaleString('pt-BR',{month:'long'})+'</span><h2>'+brl(a)+'</h2></section>').join('')}</div>
  <div class="fbar ffilters"><div id="ftabs">${states.map(s=>'<button class="fbtn">'+s+'</button>').join('')}</div>
  <div id="fselect">${[['Vencimento','Este mês','Hoje','Próximos 30 dias'],['Tipo','Anuidade','Parcela','Renovação','Avulsa'],['Forma','Pix','Cartão','Boleto']].map(a=>'<select aria-label="'+a[0]+'">'+options(a)+'</select>').join('')}</div></div>
  <div class="fgrid"><section class="flist"><div class="fbar"><input type="search" aria-label="Buscar pagamento" placeholder="Buscar pagador ou cobrança"><small id="fcount"></small></div><div id="frows"></div></section><section id="fdetail"></section></div>
  <p>Dados locais de exemplo · Sem sincronização com o Asaas.</p>`
  let tab=0,chosen
  const [due,type,method]=root.querySelectorAll('select'),q=root.querySelector('input')
  function draw(){
   const items=db.items.filter(x=>(!tab||status(x)===tab)&&(!type.selectedIndex||x.type===type.value)&&(!method.selectedIndex||x.method===method.value)&&[true,x.due.startsWith(month),x.due===today,x.due>=today&&x.due<=iso(shift(30))][due.selectedIndex]&&norm([name(x),x.description,x.event].join(' ')).includes(norm(q.value)))
   if(!items.includes(chosen))chosen=items[0]
   $('#fcount').textContent=items.length+(items.length===1?' registro':' registros')
   root.querySelectorAll('#ftabs button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===tab);b.onclick=()=>{tab=i;draw()}})
   $('#exportPay').disabled=!items.length;$('#exportPay').onclick=()=>csv(items)
   table(items,chosen,x=>{chosen=x;draw();focusDetail()});detail(chosen)
  }
  q.oninput=due.onchange=type.onchange=method.onchange=draw;draw()
 }
 function focusDetail(){if($('main').clientWidth<900)$('#fdetail').scrollIntoView({block:'start'})}
 function charges(){
  $('#fbody').innerHTML=`<div class="fgrid chargeGrid"><section><h2>Nova cobrança</h2><form id="fone">
   <div id="ftabs"><button type="button" class="fbtn">Associado</button><button type="button" class="fbtn">Pessoa de fora</button></div>
   <div id="fpayer"></div>
   <label>Evento (opcional)<input name="eventName" list="fevents" placeholder="Buscar ou digitar evento" maxlength="100"></label><datalist id="fevents"><option>Encontro regional</option><option>Workshop de março</option></datalist>
   <label>Descrição<input name="description" required maxlength="120" placeholder="Ex. Inscrição no workshop"></label>
   <div class="ffields"><label>Valor (R$)<input name="amount" inputmode="decimal" required placeholder="0,00"></label><label>Vencimento<input type="date" min="${today}" required name="due"></label></div>
   <label>Forma de pagamento<select name="method">${options(['Pix','Cartão','Boleto'])}</select></label>
   <p>Registro local. Para receber, emita a cobrança no Asaas e vincule o link. A associação permanece inalterada.</p>
   <button class="fbtn primary">Registrar cobrança</button>
  </form></section>
  <section class="chargeList"><h2>Últimas cobranças</h2>
   <input type="search" id="chargeSearch" aria-label="Buscar cobranças" placeholder="Buscar pagador ou cobrança">
   <div id="recentCharges"></div>
  </section></div>
  <dialog id="chargeDialog" aria-labelledby="chargeTitle">
   <div class="fbar"><strong id="chargeTitle">Detalhes da cobrança</strong><button type="button" aria-label="Fechar detalhes">×</button></div>
   <div id="fdetail"></div>
  </dialog>`
  const dialog=$('#chargeDialog'),search=$('#chargeSearch'),rows=$('#recentCharges')
  dialog.querySelector('button').onclick=()=>dialog.close()
  function openCharge(x){
   detail(x)
   dialog.showModal()
   $('#fdetail').scrollTop=0
  }
  const form=$('#fone'),f=form.elements,btns=root.querySelectorAll('#ftabs button')
  let external=false
  function payer(ext){
   external=ext;btns.forEach((b,i)=>b.setAttribute('aria-pressed',!!i===ext))
   $('#fpayer').innerHTML=ext?'<label>Nome do pagador<input required maxlength="90" name="payer" placeholder="Nome completo"></label>':`<label>Associado<input required name="payer" placeholder="Digite o nome ou número" list="fnames" autocomplete="off"></label><datalist id="fnames">${members.map(m=>'<option value="'+esc(m.name)+' · '+m.id+'"></option>').join('')}</datalist><small id="fmatch"></small>`
   f.payer.oninput=()=>{
    f.payer.setCustomValidity('')
    if(!external){const m=find();$('#fmatch').textContent=m?modes[m.type]+' · '+m.email:''}
   }
  }
  const find=()=>members.find(m=>m.name+' · '+m.id===f.payer.value)
  btns.forEach((b,i)=>b.onclick=()=>payer(!!i));payer(false)
  function recent(){
   const query=norm(search.value)
   const items=db.items.filter(x=>x.type==='Avulsa'&&norm([name(x),x.description,x.event].join(' ')).includes(query))
   rows.innerHTML=items.map(x=>`<button type="button" class="chargeItem" aria-haspopup="dialog">
    <span><b>${esc(name(x))}</b><small>${esc(x.description)}</small><small>Vencimento · ${date(x.due)}</small></span>
    <span><strong>${brl(x.amount)}</strong>${badge(x)}</span><span aria-hidden="true">›</span>
   </button>`).join('')||blank
   rows.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>openCharge(items[i]))
  }
  search.oninput=recent
  recent()
  f.eventName.onchange=()=>{if(!f.description.value)f.description.value=f.eventName.value}
  form.addEventListener('input',e=>e.target.setCustomValidity(''))
  form.onsubmit=e=>{
   e.preventDefault()
   const m=external?null:find(),amount=cents(f.amount.value)
   if(!f.payer.value.trim()||(!external&&!m))return invalid(f.payer,external?'Informe o nome.':'Escolha um associado da lista.')
   if(!amount)return invalid(f.amount,'Informe um valor positivo, como 80,00.')
   if(!f.description.value.trim())return invalid(f.description,'Informe a descrição.')
   const x={id:m?.id||0,name:m?.name||f.payer.value.trim(),type:'Avulsa',amount,due:f.due.value,description:f.description.value.trim(),event:f.eventName.value.trim(),method:f.method.value,status:0,uid:crypto.randomUUID()}
   if(save({...db,items:[x,...db.items]})){form.reset();payer(false);search.value='';recent();openCharge(x);$('#fdetail').insertAdjacentHTML('afterbegin','<p role="status">Cobrança registrada neste navegador.</p>')}
  }
 }
 function invalid(el,msg){el.setCustomValidity(msg);el.reportValidity()}
 function cents(v){return /^\d{1,9}([.,]\d{1,2})?$/.test(v)?Math.round(Number(v.replace(',','.'))*100):0}
 function coupons(){
  $('#faction').innerHTML='<button class="fbtn primary">＋ Novo cupom</button>'
  $('#fbody').innerHTML='<div class="fgrid fcoupons"><section class="flist" id="fcodes"></section><section id="fdetail"></section></div>'
  $('#faction button').onclick=()=>{edit(-1);focusDetail();$('#fcode').focus()}
  function edit(index,message=''){
   $('#fcodes').innerHTML='<div class="fline fhead"><span>Código</span><span>Desconto</span><span>Validade</span><span>Usos</span><span>Modalidade</span></div>'+db.coupons.map((x,i)=>{
    const state=!x.active?'Inativo':x.limit&&x.used>=x.limit?'Esgotado':x.expires&&x.expires<today?'Expirado':'Ativo'
    return `<button class="fline" aria-pressed="${index===i}"><span><b>${esc(x.code)}</b><small>${state}</small></span><strong>${x.percent?x.value+'%':brl(x.value)}</strong><span>${x.expires?date(x.expires):'Sem vencimento'}</span><span>${x.used+(x.limit?' de '+x.limit:'')} usos</span><span>${x.mode}</span></button>`
   }).join('')
   root.querySelectorAll('#fcodes button').forEach((b,i)=>b.onclick=()=>{edit(i);focusDetail()})
   const x=db.coupons[index]||{code:'',percent:true,used:0,active:true,mode:'Todas'}
   $('#fdetail').innerHTML=`<h2>${index<0?'Novo':'Editar'} cupom</h2><form>
   <label>Código<input id="fcode" name="code" maxlength="30" pattern="[A-Za-z0-9_\\-]+" required value="${esc(x.code)}" placeholder="Ex. BEMVINDA"></label>
   <div class="ffields"><label>Tipo<select name="kind"><option>Percentual</option><option>Valor fixo (R$)</option></select></label>
   <label>Desconto<input required inputmode="decimal" name="discount" value="${x.value?(x.percent?x.value:(x.value/100).toFixed(2).replace('.',',')):''}"></label></div>
   <label>Validade (opcional)<input name="expires" type="date" value="${x.expires||''}"></label>
   <div class="ffields"><label>Limite de usos<input name="limit" type="number" min="${Math.max(1,x.used)}" max="999999" placeholder="Ilimitado" value="${x.limit||''}"></label>
   <label>Modalidade<select name="mode">${options(['Todas',...modes.slice(0,3)])}</select></label></div>
   <label class="fbar">Cupom ativo<input type="checkbox" name="active" role="switch" ${x.active?'checked':''}></label>
   <p>Válido apenas na primeira cobrança. No plano recorrente, o desconto vale para a primeira parcela.</p>
   <div class="fbar"><button type="button" class="fbtn">Cancelar</button><button class="fbtn primary">Salvar</button></div><small role="status">${message}</small></form>`
   const form=root.querySelector('form'),f=form.elements
   f.kind.selectedIndex=x.percent?0:1;f.mode.value=x.mode
   f.kind.onchange=()=>f.discount.value=''
   form.querySelector('button').onclick=()=>edit(Math.max(index,0))
   form.oninput=e=>e.target.setCustomValidity('')
   form.onsubmit=e=>{
    e.preventDefault()
    const code=f.code.value.toUpperCase(),percent=!f.kind.selectedIndex,value=percent?cents(f.discount.value)/100:cents(f.discount.value)
    if(db.coupons.some((c,i)=>i!==index&&c.code===code))return invalid(f.code,'Código já cadastrado.')
    if(!value||percent&&value>100)return invalid(f.discount,percent?'Informe um percentual maior que 0 e até 100.':'Informe um valor positivo.')
    const coupons=[...db.coupons],i=index<0?coupons.length:index
    coupons[i]={code,percent,value,mode:f.mode.value,active:f.active.checked,limit:Number(f.limit.value),expires:f.expires.value,used:x.used}
    if(save({...db,coupons}))edit(i,'Cupom salvo.')
   }
  }
  edit(0)
 }
 return {summary,start(){addEventListener('hashchange',route);route()}}
}
