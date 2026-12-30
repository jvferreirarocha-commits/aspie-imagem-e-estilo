// Lógica pura do financeiro (testada em testes/diretoria.test.mjs). Contrato: docs/api/pagamentos.md.
const aspieFinanceiro=(()=>{
 const tipos={anuidade:'Anuidade',parcela:'Parcela',renovacao:'Renovação',avulsa:'Avulsa'}
 const formas={pix:'Pix',cartao:'Cartão',boleto:'Boleto',qualquer:'Pix, cartão ou boleto'}
 const abas=[['Todos',''],['Em aberto','em_aberto'],['Em atraso','em_atraso'],['Pagos','pago'],['Contestados','contestado'],['Estornados','estornado']]
 const vencimentos=[['Vencimento',''],['Este mês','mes'],['Hoje','hoje'],['Próximos 30 dias','30dias']]
 const modalidades=[['Todas','todas'],['Efetivo','efetivo'],['Estudante','estudante'],['Afiliado','afiliado']]
 // Cor da etiqueta (classes b1 a b4 do financeiro.css).
 const cor=s=>({em_aberto:1,inscricoes:1,em_atraso:2,pago:3,contestado:4,estornado:4}[s]||0)

 // "80", "80,5", "1.234,56" ou "R$ 80,00" -> centavos; 0 se inválido.
 function centavos(v){
  let s=String(v??'').trim().replace(/^R\$\s*/,'')
  if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s))s=s.replaceAll('.','')
  return /^\d{1,9}([.,]\d{1,2})?$/.test(s)?Math.round(Number(s.replace(',','.'))*100):0
 }

 // Filtros da tela -> query da API (aba e vencimento pelo índice; tipo e forma pelo slug).
 function filtros({aba=0,vencimento=0,tipo='',forma='',busca='',page=1,per_page=50}={}){
  const q=new URLSearchParams()
  const status=abas[aba]?.[1],venc=vencimentos[vencimento]?.[1]
  if(status)q.set('status',status)
  if(venc)q.set('vencimento',venc)
  if(tipos[tipo])q.set('tipo',tipo)
  if(formas[forma])q.set('forma',forma)
  if(String(busca).trim())q.set('busca',String(busca).trim())
  if(page>1)q.set('page',String(page))
  if(per_page)q.set('per_page',String(per_page))
  return q.toString()
 }

 // Link de pagamento que vem da API: só HTTPS do Asaas (produção ou sandbox), sem usuário e senha.
 function linkPagamento(s){
  try{const u=new URL(s);return u.protocol==='https:'&&/(^|\.)asaas\.com$/.test(u.hostname)&&!u.username&&!u.password&&u.pathname.length>1}catch{return false}
 }

 // Formulário do cupom -> corpo do POST/PATCH. Percentual inteiro de 1 a 100; valor fixo em centavos.
 // valeCadastro e valeRenovacao: onde o cupom vale (pelo menos um, conferido na tela). descontoCiclo: no recorrente, nas 12 parcelas.
 function cupomParaApi({code,percent,discount,expires,limit,mode,active,valeCadastro,valeRenovacao,descontoCiclo}){
  const value=percent?(/^\d{1,3}$/.test(String(discount).trim())?Number(discount):0):centavos(discount)
  return {code:String(code||'').trim().toUpperCase(),percent:!!percent,value,expires:expires||null,limit:Number(limit)>0?Number(limit):null,mode:mode||'todas',active:!!active,
   valeCadastro:!!valeCadastro,valeRenovacao:!!valeRenovacao,descontoCiclo:!!descontoCiclo}
 }
 // Onde o cupom vale, para a lista. Cupom antigo, sem os campos, vale só no cadastro.
 function ondeVale(c){
  const cadastro=c?.valeCadastro??true,renovacao=!!c?.valeRenovacao
  return cadastro&&renovacao?'Cadastro e renovação':renovacao?'Renovação':'Cadastro'
 }
 // Estorno de cobrança da associação (não avulsa) pergunta o que fazer com o período pago.
 const daAssociacao=tipo=>['anuidade','parcela','renovacao'].includes(tipo)
 // R4: estorno total cancela o período pago por padrão; o parcial mantém.
 const manterPorPadrao=parcial=>!!parcial
 // Estorno parcial: reais digitados -> centavos, de 1 centavo até o que ainda pode voltar (restante, em centavos).
 function valorEstorno(texto,restante){
  if(!(restante>0))return {erro:'Não há mais nada a devolver nesta cobrança.'}
  const valor=centavos(texto)
  if(!valor)return {erro:'Informe o valor a devolver, como 50,00.'}
  if(valor>restante)return {erro:'O valor passa do que ainda pode ser devolvido ('+(restante/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+').'}
  return {valor}
 }
 // Corpo do POST .../estornar. valor só no parcial (sem ele a API devolve o que falta); manterPeriodo só quando a
 // pergunta existe (manter null na avulsa); cancelar a assinatura só no total. devolve: o que volta, para a confirmação.
 function corpoEstorno({motivo,parcial,valor,restante,manter,cancelarAssinatura}){
  const corpo={motivo,cancelarAssinatura:!parcial&&!!cancelarAssinatura}
  if(manter!==null&&manter!==undefined)corpo.manterPeriodo=!!manter
  if(parcial)corpo.valor=valor
  return {corpo,devolve:parcial?valor:restante}
 }

 // Nome do arquivo no Content-Disposition, ou o padrão.
 function nomeArquivo(disposicao,padrao){
  const m=/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(String(disposicao||''))
  if(!m)return padrao
  try{return decodeURIComponent(m[1]).replace(/[\\/]/g,'')||padrao}catch{return padrao}
 }

 // Avisos da tela de pagamentos a partir do resumo ({status, erro, raw}).
 function avisos(resumo){
  if(resumo?.status==='erro')return ['Não foi possível carregar os totais. '+(resumo.erro||'')]
  const n=resumo?.raw?.estornosComFalha,w=resumo?.raw?.webhooksComFalha
  const x=resumo?.raw?.estornosExternos
  return [n&&n+(n===1?' estorno falhou':' estornos falharam')+'. Abra a cobrança e repita o estorno.',
   x&&x+(x===1?' estorno foi feito':' estornos foram feitos')+' direto no Asaas. Confira o vencimento nas fichas das associadas.',
   w&&w+' aviso'+(w===1?'':'s')+' do Asaas com falha. Fale com o suporte técnico.'].filter(Boolean)
 }

 // Associada escolhida na cobrança avulsa (busca do financeiro): estrangeira (D21) não tem CPF, mas paga só no cartão.
 // Devolve o problema para a tela, ou '' se pode cobrar.
 function pagadorAssociada(m,forma){
  if(!m)return ''
  if(m.estrangeira)return forma==='cartao'?'':'Associada estrangeira paga só com cartão.'
  return m.temCpf?'':'Cadastro sem CPF: não é possível gerar a cobrança.'
 }
 return {tipos,formas,abas,vencimentos,modalidades,cor,centavos,filtros,linkPagamento,cupomParaApi,ondeVale,daAssociacao,manterPorPadrao,valorEstorno,corpoEstorno,nomeArquivo,avisos,pagadorAssociada}
})()
if(typeof module==='object')module.exports=aspieFinanceiro

function setupFinance({$,brl,now}){
 const F=aspieFinanceiro,api=aspieApi,BASE='/api/diretoria/financeiro'
 const root=$('#financeiro'), sub=$('#paySub'), fold=$('#payFold')
 const pages={pagamentos:'Pagamentos',cobrancas:'Cobranças avulsas',cupons:'Cupons'}
 const pessoa=aspieSessao.pessoa()
 const canSee=aspieSessao.podeVer(pessoa,'financeiro'),canEdit=aspieSessao.podeEditar(pessoa,'financeiro')
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const today=iso(now), date=d=>d?esc(String(d).slice(0,10).split('-').reverse().join('/')):''
 const when=s=>s?new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):''
 const badge=x=>'<span class="fbadge b'+F.cor(x.status)+'">'+esc(x.statusName)+'</span>'
 // Link de inscrição não tem pagador: a API manda name null.
 const payer=x=>x.name??'Link de inscrição'
 const kind=x=>F.tipos[x.type]||x.type, method=x=>F.formas[x.method]||x.method
 // 502/503 do Asaas trazem mensagem útil; o api.js troca 5xx pela genérica.
 const why=e=>[502,503].includes(e.status)&&e.corpo?.message||e.message
 const readOnly='<p>Seu cargo pode consultar o financeiro, mas não alterar.</p>'
 // Resumo para o card da home (painel.js lê summary() ao receber 'financechange').
 // status: carregando, ok, erro ou sem-acesso; sem 'ok' o card não mostra números.
 let resumo={status:canSee?'carregando':'sem-acesso'}
 async function loadSummary(){
  try{
   const r=(await api.get(BASE+'/resumo')).data
   resumo={status:'ok',sums:[r.recebido,r.emAberto,r.emAtraso],upcoming:r.vencendo30Dias,raw:r}
   return r
  }catch(e){resumo={status:'erro',erro:e.message};throw e}
  finally{paintTotals();dispatchEvent(new Event('financechange'))}
 }
 // Totais e avisos da tela de pagamentos, se ela estiver aberta.
 function paintTotals(){
  const warn=root.querySelector('#fwarn')
  if(!warn)return
  root.querySelectorAll('.ftotals h2').forEach((h,i)=>h.textContent=resumo.status==='ok'?brl(resumo.sums[i]):resumo.status==='erro'?'—':'…')
  const text=F.avisos(resumo).join('\n')
  // Só reescreve quando muda, para o role=alert não repetir o mesmo aviso.
  if(warn.dataset.text!==text){warn.dataset.text=text;warn.innerHTML=text?'<p class="fwarn" role="alert">'+text.split('\n').map(esc).join('<br>')+'</p>':''}
 }
 // Confirmação curta (no diálogo aberto, se houver), lida pelo leitor de tela.
 const say=(t,failed)=>{const n=root.querySelector('dialog[open] .fnote')||root.querySelector('#fnote');if(n){n.classList.toggle('ferror',!!failed);n.textContent=t}}
 // Envia sem inert (que derruba o foco); aria-busy impede o envio duplo.
 async function sending(form,run){
  if(form.getAttribute('aria-busy'))return
  const btn=form.querySelector('.primary')
  form.setAttribute('aria-busy','true');btn?.setAttribute('aria-disabled','true')
  try{await run()}finally{form.removeAttribute('aria-busy');btn?.removeAttribute('aria-disabled')}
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
  root.innerHTML='<div class="fbar"><div><div class="label">Financeiro</div><h2>'+pages[page]+'</h2></div><div id="faction"></div></div><p class="fnote" id="fnote" role="status"></p><div id="fbody"></div>'
  if(!canSee){$('#fbody').innerHTML='<p class="fempty" role="alert">Seu cargo não tem acesso ao financeiro.</p>';return}
  ;({pagamentos:payments,cobrancas:charges,cupons:coupons})[page]()
 }
 const options=a=>a.map(v=>'<option>'+esc(v)+'</option>').join('')
 const pair=(k,v)=>'<div class="fpair"><span>'+k+'</span><strong>'+esc(v)+'</strong></div>'
 const blank='<p class="fempty">Nenhum resultado encontrado.</p>'
 const loading=t=>'<p class="fempty">'+(t||'Carregando…')+'</p>'
 const failure=e=>'<p class="fempty ferror" role="alert">'+esc(e.message)+'</p>'
 function table(items,selected,click){
  $('#frows').innerHTML=items.length?'<div class="fline fhead"><span>Pagador</span><span>Cobrança</span><span>Valor</span><span>Vence em</span><span>Situação</span></div>'+items.map(x=>`<button class="fline" aria-pressed="${selected?.id===x.id}"><span><b>${esc(payer(x))}</b><small>${esc(x.group)}</small></span><span>${esc(x.description)}</span><strong>${brl(x.amount)}${x.refundedAmount&&x.status==='pago'?'<small>'+brl(x.refundedAmount)+' estornado</small>':''}${x.refundError?'<small class="ferror">Estorno com problema</small>':''}</strong><span>${date(x.due)}</span>${badge(x)}</button>`).join(''):blank
  // Só troca o aria-pressed: redesenhar a lista tiraria o foco do botão.
  const buttons=[...document.querySelectorAll('#frows button')]
  buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(o=>o.setAttribute('aria-pressed',o===b));click(items[i])})
 }
 async function copy(button,text,done){
  try{await navigator.clipboard.writeText(text);button.textContent=done}catch{prompt('Copie o texto',text)}
 }
 // Detalhe da cobrança: busca na API (com QR do Pix e parcelas) e liga copiar, WhatsApp, Asaas e estorno.
 let detailToken=0
 async function detail(x,changed){
  const el=$('#fdetail'),token=++detailToken
  if(!x){el.innerHTML='<h2>Detalhes</h2><p>Selecione uma cobrança na lista.</p>';return}
  el.setAttribute('aria-busy','true')
  const head=`<div class="label">${esc(x.description)}</div><h2>${esc(payer(x))}</h2>`
  el.innerHTML=head+loading('Carregando detalhes…')
  try{x=(await api.get(BASE+'/cobrancas/'+x.id)).data}
  catch(e){
   if(token!==detailToken||!el.isConnected)return
   el.removeAttribute('aria-busy')
   el.innerHTML=head+failure(e)+'<button type="button" class="fbtn">Tentar de novo</button>'
   el.querySelector('button').onclick=()=>{el.focus();detail(x,changed)}
   return
  }
  if(token!==detailToken||!el.isConnected)return
  el.removeAttribute('aria-busy')
  const refunded=x.refundedAt||x.refundedAmount
  el.innerHTML=`<div class="label">${esc(x.description)}</div><h2>${esc(payer(x))}</h2>
  ${x.refundError?'<p class="fwarn" role="alert"><strong>O último estorno falhou:</strong> '+esc(x.refundError)+'</p>':''}
  <div class="fbar">${badge(x)}<h2>${brl(x.amount)}</h2></div>
  ${x.installmentsPaid!=null?'<div class="fmeter" role="img" aria-label="'+x.installmentsPaid+' de 12 parcelas pagas">'+Array.from({length:12},(_,i)=>'<i class="'+(i<x.installmentsPaid?'done':'')+'"></i>').join('')+'</div>':''}
  ${pair('Vencimento',date(x.due))}${pair('Forma',method(x))}${pair('Tipo',kind(x))}
  ${x.discount?pair('Desconto',brl(x.discount)):''}${x.event?pair('Evento',x.event):''}
  ${x.lateDays?pair('Atraso',x.lateDays+(x.lateDays===1?' dia':' dias')):''}
  ${x.paidAt?pair('Pago em',when(x.paidAt)):''}${x.cardRefusedAt?pair('Cartão recusado em',when(x.cardRefusedAt)):''}
  ${refunded?pair('Estornado',(x.refundedAmount?brl(x.refundedAmount):'')+(x.refundedAt?' em '+when(x.refundedAt):'')):''}
  ${x.refundReason?pair('Motivo do estorno',x.refundReason):''}
  ${x.status==='inscricoes'?pair('Código do link',x.code):''}
  ${x.memberNumber!=null?pair('Associado nº',aspieSessao.numeroFormatado(x.memberNumber)):''}
  ${Number.isInteger(x.memberId)&&aspieSessao.podeVer(aspieSessao.pessoa(),'associados')?'<p><a href="#associados/'+x.memberId+'">Ver ficha do associado ↗</a></p>':''}
  <div id="flinks"></div>`
  const links=$('#flinks')
  if(F.linkPagamento(x.url)){
   links.innerHTML='<button type="button" class="fbtn primary">Copiar link de pagamento</button><a class="fbtn" target="_blank" rel="noopener noreferrer">Compartilhar no WhatsApp ↗</a><a class="fbtn" target="_blank" rel="noopener noreferrer">Abrir no Asaas ↗</a>'
   const [wa,open]=links.querySelectorAll('a')
   open.href=x.url;wa.href='https://wa.me/?text='+encodeURIComponent('ASPIE · '+x.description+' · '+brl(x.amount)+' · Vencimento '+date(x.due)+'\n'+x.url)
   links.firstChild.onclick=e=>copy(e.target,x.url,'Link copiado')
  }else if(['em_aberto','em_atraso'].includes(x.status))links.innerHTML='<p>Sem link de pagamento do Asaas.</p>'
  if(x.pix?.payload){
   links.insertAdjacentHTML('beforeend',(x.pix.image?'<img class="fpix" alt="QR Code do Pix" width="180" height="180">':'')+'<button type="button" class="fbtn">Copiar código Pix</button>')
   if(x.pix.image)links.querySelector('img').src='data:image/png;base64,'+x.pix.image
   links.lastChild.onclick=e=>copy(e.target,x.pix.payload,'Código Pix copiado')
  }
  if(x.status==='pago'&&canEdit)refundForm(links,x,changed)
 }
 function refundForm(links,x,changed){
  // Parcial já feito deixa a cobrança paga com refundedAmount: o total devolve o que falta. Sem nada a devolver, sem estorno.
  const restante=x.amount-(x.refundedAmount||0)
  if(restante<=0)return
  const periodo=F.daAssociacao(x.type)
  links.insertAdjacentHTML('beforeend',`<details><summary>Estornar pagamento</summary><form novalidate>
   <label>Motivo do estorno<textarea name="motivo" required minlength="5" maxlength="500" rows="3"></textarea></label>
   <fieldset aria-describedby="festornoErro"><legend>Quanto devolver?</legend>
    <label class="fradio"><input type="radio" name="parcial" value="0" checked>Estorno total (${brl(restante)})</label>
    <label class="fradio"><input type="radio" name="parcial" value="1">Estorno parcial</label>
    <div id="fvalor" hidden><label>Valor a devolver (R$)<input name="valor" inputmode="decimal" placeholder="0,00" autocomplete="off" aria-describedby="fvalorAjuda festornoErro"></label><small id="fvalorAjuda">Até ${brl(restante)}.</small></div>
    <small id="fescolha" role="status"></small>
   </fieldset>
   ${x.type==='parcela'?'<label class="fbar" id="fassinatura">Cancelar também a assinatura<input type="checkbox" name="cancelarAssinatura"></label>':''}
   ${periodo?`<fieldset aria-describedby="festornoErro"><legend>O que acontece com a associação?</legend>
    <label class="fradio"><input type="radio" name="manterPeriodo" value="0" checked aria-describedby="fperiodo0">Cancelar o período pago</label><small id="fperiodo0">O vencimento volta ao que era antes desta cobrança.</small>
    <label class="fradio"><input type="radio" name="manterPeriodo" value="1" aria-describedby="fperiodo1">Manter o período pago</label><small id="fperiodo1">Cortesia: o dinheiro volta e o vencimento não muda.</small>
   </fieldset>`:''}
   <p>O valor volta para quem pagou. As taxas do Asaas não são devolvidas.</p>
   <button class="fbtn primary">Confirmar estorno</button><small class="ferror" id="festornoErro" role="alert"></small></form></details>`)
  const form=links.querySelector('details form'),f=form.elements,msg=form.querySelector('#festornoErro')
  const parcial=()=>f.parcial.value==='1'
  // Trocar total/parcial volta a pergunta do período ao padrão daquele tipo e avisa a mudança (sem mover o foco).
  for(const r of f.parcial)r.onchange=()=>{
   const p=parcial()
   form.querySelector('#fvalor').hidden=!p
   const assinatura=form.querySelector('#fassinatura')
   if(assinatura){assinatura.hidden=p;if(p)f.cancelarAssinatura.checked=false}
   if(periodo)f.manterPeriodo.value=F.manterPorPadrao(p)?'1':'0'
   form.querySelector('#fescolha').textContent=(p?'Informe o valor a devolver no campo abaixo.':'Estorno total de '+brl(restante)+'.')
    +(periodo?' Período pago: '+(F.manterPorPadrao(p)?'manter':'cancelar')+'.':'')
  }
  form.oninput=e=>{e.target.setCustomValidity?.('');e.target.removeAttribute('aria-invalid')}
  form.onsubmit=async e=>{
   e.preventDefault()
   const motivo=f.motivo.value.trim()
   if(motivo.length<5)return invalid(f.motivo,'Descreva o motivo com pelo menos 5 caracteres.')
   const v=parcial()?F.valorEstorno(f.valor.value,restante):{}
   if(v.erro)return invalid(f.valor,v.erro)
   const {corpo,devolve}=F.corpoEstorno({motivo,parcial:parcial(),valor:v.valor,restante,manter:periodo?f.manterPeriodo.value==='1':null,cancelarAssinatura:f.cancelarAssinatura?.checked})
   if(!confirm('Estornar '+brl(devolve)+' de '+(x.name||'quem pagou')+'?'+(!periodo?'':corpo.manterPeriodo?' O vencimento não muda.':' O vencimento volta ao de antes desta cobrança.')))return
   msg.textContent=''
   sending(form,async()=>{
    try{
     await api.post(BASE+'/cobrancas/'+x.id+'/estornar',corpo)
     if(!form.isConnected)return
     const totals=loadSummary().then(()=>true,()=>false)
     changed?.();await detail(x,changed);focusDetail()
     say('Estorno registrado.'+(await totals?'':' Os totais do mês não foram atualizados.'))
    }catch(err){
     if(!form.isConnected)return
     msg.textContent=why(err);api.marcarErros(form,err)
     // Falha ou resultado incerto fica em refundError: a lista passa a mostrar "Estorno com problema".
     if(err.errors?.estorno)changed?.()
    }
   })
  }
 }
 // Exporta pelo servidor (mesmos filtros da lista). O api.js só lê JSON, então aqui é fetch direto.
 async function exportCsv(query,button){
  button.disabled=true
  try{
   const r=await fetch(BASE+'/cobrancas/exportar?'+query,{credentials:'same-origin',headers:{Accept:'text/csv, application/json','X-Requested-With':'XMLHttpRequest'}})
   if(!r.ok){
    let corpo=null;try{corpo=await r.json()}catch{}
    if(r.status===401)api.irParaLogin()
    throw new api.ApiErro(r.status,corpo)
   }
   const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download=F.nomeArquivo(r.headers.get('Content-Disposition'),'pagamentos-'+today+'.csv');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }catch(e){if(e.status!==401)alert('Não foi possível exportar. '+(e.message||''))}
  finally{button.disabled=false}
 }
 function payments(){
  $('#faction').innerHTML='<button class="fbtn" id="exportPay"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>Exportar CSV</button>'
  const titles=['Recebido','Em aberto','Em atraso'],monthName=now.toLocaleString('pt-BR',{month:'long'})
  const slugs=(o,label)=>[label,...Object.values(o)]
  $('#fbody').innerHTML=`<div class="ftotals" aria-live="polite">${titles.map(t=>'<section><span>'+t+' em '+monthName+'</span><h2>…</h2></section>').join('')}</div><div id="fwarn"></div>
  <div class="fbar ffilters"><div id="ftabs">${F.abas.map(s=>'<button class="fbtn">'+s[0]+'</button>').join('')}</div>
  <div id="fselect"><select aria-label="Vencimento">${options(F.vencimentos.map(v=>v[0]))}</select><select aria-label="Tipo">${options(slugs(F.tipos,'Tipo'))}</select><select aria-label="Forma">${options(slugs(F.formas,'Forma'))}</select></div></div>
  <div class="fgrid"><section class="flist"><div class="fbar"><input type="search" aria-label="Buscar pagamento" placeholder="Buscar pagador ou cobrança"><small id="fcount" role="status"></small></div><div id="frows"></div><div id="fmore"></div></section><section id="fdetail" tabindex="-1"></section></div>`
  paintTotals();loadSummary().catch(()=>{}) // a falha aparece nos totais (paintTotals)
  let tab=0,chosen,items=[],page=1,last=1,timer,token=0
  const [due,type,way]=root.querySelectorAll('select'),q=root.querySelector('input')
  const screen=()=>({aba:tab,vencimento:due.selectedIndex,tipo:Object.keys(F.tipos)[type.selectedIndex-1],forma:Object.keys(F.formas)[way.selectedIndex-1],busca:q.value})
  // Respostas que chegam depois de trocar de tela são ignoradas (rows.isConnected).
  async function load(more=false){
   const t=++token,rows=$('#frows'),count=$('#fcount'),shown=items.length
   page=more?page+1:1
   rows.setAttribute('aria-busy','true')
   if(!more){rows.innerHTML=loading();count.textContent=''}
   try{
    const r=await api.get(BASE+'/cobrancas?'+F.filtros({...screen(),page}))
    if(t!==token||!rows.isConnected)return
    items=more?[...items,...r.data]:r.data;last=r.meta?.last_page||1
    count.textContent=(r.meta?.total??items.length)+((r.meta?.total??items.length)===1?' registro':' registros')
    draw()
    if(more)rows.querySelectorAll('button')[shown]?.focus()
   }catch(e){if(t===token&&rows.isConnected){rows.innerHTML=failure(e);$('#fmore').replaceChildren()}}
   finally{if(t===token)rows.removeAttribute('aria-busy')}
  }
  const reload=()=>load()
  // O detalhe só é buscado quando a pessoa escolhe uma cobrança.
  function draw(){
   root.querySelectorAll('#ftabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
   $('#exportPay').disabled=!items.length
   table(items,chosen,x=>{chosen=x;detail(x,reload);focusDetail()})
   $('#fmore').innerHTML=page<last?'<button type="button" class="fbtn">Carregar mais</button>':''
   if(page<last)$('#fmore button').onclick=()=>load(true)
  }
  // Exportação sem page nem per_page: o CSV leva todos os registros do filtro.
  $('#exportPay').onclick=e=>exportCsv(F.filtros({...screen(),per_page:0}),e.currentTarget)
  due.onchange=type.onchange=way.onchange=()=>load()
  q.oninput=()=>{clearTimeout(timer);timer=setTimeout(load,350)}
  root.querySelectorAll('#ftabs button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===tab);b.onclick=()=>{tab=i;load()}})
  detail(null);load()
 }
 function focusDetail(){
  const d=root.querySelector('#fdetail')
  if($('main').clientWidth<900)d.scrollIntoView({block:'start'})
  d.focus({preventScroll:true})
 }
 function charges(){
  const evento=sessionStorage.getItem('aspie-cobranca-evento')||''
  sessionStorage.removeItem('aspie-cobranca-evento')
  $('#fbody').innerHTML=`<div class="fgrid chargeGrid"><section><h2>Nova cobrança</h2><form id="fone" novalidate>
   <div id="ftabs" role="group" aria-label="Quem paga"><button type="button" class="fbtn">Associado</button><button type="button" class="fbtn">Pessoa de fora</button><button type="button" class="fbtn">Link de inscrição</button></div>
   <div id="fpayer"></div>
   <label>Evento (opcional)<input name="event" list="fevents" placeholder="Buscar ou digitar evento" maxlength="100"></label><datalist id="fevents"></datalist>
   <label>Descrição<input name="description" required maxlength="120" placeholder="Ex. Inscrição no workshop"></label>
   <div class="ffields"><label>Valor (R$)<input name="amount" inputmode="decimal" required placeholder="0,00"></label><label>Vencimento<input type="date" min="${today}" required name="due"></label></div>
   <label>Forma de pagamento<select name="method">${Object.entries(F.formas).map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join('')}</select></label>
   <p>A cobrança é criada no Asaas e o link de pagamento aparece em seguida. Valor mínimo: R$ 5,00. A associação permanece inalterada.</p>
   ${canEdit?'<button class="fbtn primary">Criar cobrança</button>':readOnly}<small class="ferror" role="alert" id="fformMsg"></small>
  </form></section>
  <section class="chargeList"><h2>Últimas cobranças</h2>
   <input type="search" id="chargeSearch" aria-label="Buscar cobranças" placeholder="Buscar pagador ou cobrança">
   <div id="recentCharges"></div>
  </section></div>
  <dialog id="chargeDialog" aria-labelledby="chargeTitle">
   <div class="fbar"><strong id="chargeTitle">Detalhes da cobrança</strong><button type="button" aria-label="Fechar detalhes">×</button></div>
   <p class="fnote" role="status"></p><div id="fdetail" tabindex="-1"></div>
  </dialog>`
  const dialog=$('#chargeDialog'),search=$('#chargeSearch'),rows=$('#recentCharges')
  dialog.querySelector('button').onclick=()=>dialog.close()
  async function openCharge(x){
   dialog.querySelector('.fnote').textContent=''
   if(!dialog.open)dialog.showModal()
   $('#fdetail').scrollTop=0
   await detail(x,recent)
  }
  const form=$('#fone'),f=form.elements,btns=root.querySelectorAll('#ftabs button'),msg=$('#fformMsg')
  form.inert=!canEdit
  f.event.value=evento
  const eventList=$('#fevents')
  if(aspieSessao.podeVer(pessoa,'calendario'))api.get('/api/diretoria/eventos?per_page=100').then(r=>{
   if(eventList.isConnected)eventList.innerHTML=options([...new Set(r.data.map(e=>(e.live||e.draft).names?.[0]).filter(Boolean))])
  },()=>{})
  let payerKind='associada',found=new Map(),lookup
  function choosePayer(i){
   payerKind=['associada','externo','aberta'][i];btns.forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
   $('#fpayer').innerHTML=i===1?'<label>Nome do pagador<input required maxlength="90" name="name" placeholder="Nome completo" autocomplete="off"></label><div class="ffields"><label>E-mail<input required type="email" maxlength="120" name="email" autocomplete="off"></label><label>CPF ou CNPJ<input required maxlength="20" name="document" inputmode="numeric" autocomplete="off"></label></div>'
    :i===2?'<p>Sem pagador: cada pessoa se inscreve pelo link e recebe a própria cobrança.</p>'
    :'<label>Associado<input required name="associada" data-campo="memberId" placeholder="Digite o nome ou número" list="fnames" autocomplete="off" aria-describedby="fmatch"></label><datalist id="fnames"></datalist><small id="fmatch" aria-live="polite"></small>'
   if(i)return
   f.associada.oninput=()=>{
    // Troca de associada também apaga o aviso antigo da forma de pagamento.
    f.associada.setCustomValidity('');f.method.setCustomValidity('')
    const m=found.get(f.associada.value)
    $('#fmatch').textContent=m?m.modalidade+(m.estrangeira?' · Estrangeira: só cartão.':m.temCpf?'':' · Sem CPF no cadastro: a cobrança não pode ser gerada.'):''
    if(m?.estrangeira)f.method.value='cartao'
    clearTimeout(lookup)
    if(!m&&f.associada.value.trim().length>=2)lookup=setTimeout(searchMembers,300)
   }
  }
  async function searchMembers(){
   const term=f.associada?.value.trim()
   if(!term)return
   try{
    // Busca do próprio financeiro: não pede a permissão Associados (D17).
    const r=await api.get(BASE+'/associadas?busca='+encodeURIComponent(term))
    if(!form.isConnected)return
    const rotulo=m=>m.nome+' · '+aspieSessao.numeroFormatado(m.numero)
    for(const m of r.data)found.set(rotulo(m),m)
    if(f.associada?.value.trim()===term)$('#fnames').innerHTML=r.data.map(m=>'<option value="'+esc(rotulo(m))+'"></option>').join('')
   }catch(e){if(form.isConnected)$('#fmatch').textContent=e.message}
  }
  btns.forEach((b,i)=>b.onclick=()=>choosePayer(i));choosePayer(evento?2:0)
  let recentToken=0
  async function recent(){
   const t=++recentToken
   rows.setAttribute('aria-busy','true')
   try{
    const r=await api.get(BASE+'/cobrancas?'+F.filtros({tipo:'avulsa',busca:search.value,per_page:20}))
    if(t!==recentToken||!rows.isConnected)return
    const items=r.data
    rows.innerHTML=items.map(x=>`<button type="button" class="chargeItem" aria-haspopup="dialog">
     <span><b>${esc(payer(x))}</b><small>${esc(x.description)}</small><small>Vencimento · ${date(x.due)}</small></span>
     <span><strong>${brl(x.amount)}</strong>${badge(x)}</span><span aria-hidden="true">›</span>
    </button>`).join('')||blank
    rows.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>openCharge(items[i]))
   }catch(e){if(t===recentToken)rows.innerHTML=failure(e)}
   finally{if(t===recentToken)rows.removeAttribute('aria-busy')}
  }
  let searching
  search.oninput=()=>{clearTimeout(searching);searching=setTimeout(recent,350)}
  rows.innerHTML=loading();recent()
  f.event.onchange=()=>{if(!f.description.value)f.description.value=f.event.value}
  form.addEventListener('input',e=>e.target.setCustomValidity?.(''))
  form.onsubmit=async e=>{
   e.preventDefault()
   if(!canEdit)return
   const amount=F.centavos(f.amount.value),m=payerKind==='associada'?found.get(f.associada.value):null
   if(payerKind==='associada'&&!m)return invalid(f.associada,'Escolha um associado da lista.')
   const problema=F.pagadorAssociada(m,f.method.value)
   if(problema)return invalid(m?.estrangeira?f.method:f.associada,problema)
   if(payerKind==='externo'){for(const k of ['name','email','document'])if(!f[k].value.trim()||!f[k].checkValidity())return invalid(f[k],k==='email'?'Informe um e-mail válido.':k==='name'?'Informe o nome.':'Informe o CPF ou CNPJ.')}
   if(!f.description.value.trim())return invalid(f.description,'Informe a descrição.')
   if(amount<500)return invalid(f.amount,'Informe um valor a partir de R$ 5,00, como 80,00.')
   if(!f.due.value||f.due.value<today)return invalid(f.due,'Informe um vencimento a partir de hoje.')
   const body={payer:payerKind,description:f.description.value.trim(),event:f.event.value.trim()||null,amount,due:f.due.value,method:f.method.value}
   if(m)body.memberId=m.id
   if(payerKind==='externo')Object.assign(body,{name:f.name.value.trim(),email:f.email.value.trim(),document:f.document.value.trim()})
   msg.textContent='Criando a cobrança…'
   sending(form,async()=>{
    try{
     const x=(await api.post(BASE+'/cobrancas',body)).data
     if(!form.isConnected)return
     msg.textContent='';form.reset();found.clear();choosePayer(0);search.value='';recent()
     const totals=loadSummary().then(()=>true,()=>false)
     await openCharge(x)
     say('Cobrança criada.'+(await totals?'':' Os totais do mês não foram atualizados.'))
    }catch(err){if(form.isConnected){msg.textContent=why(err);api.marcarErros(form,err)}}
   })
  }
 }
 function invalid(el,msg){el.setCustomValidity(msg);el.reportValidity();el.focus()}
 // Envio de cupom em andamento: a lista espera por ele, senão voltaria com os valores antigos.
 let couponSend=Promise.resolve()
 function coupons(){
  $('#faction').innerHTML=canEdit?'<button class="fbtn primary" disabled>＋ Novo cupom</button>':''
  $('#fbody').innerHTML='<div class="fgrid fcoupons"><section class="flist" id="fcodes" aria-busy="true">'+loading()+'</section><section id="fdetail" tabindex="-1"></section></div>'
  let list=[]
  const codes=$('#fcodes')
  // Trocar de cupom no meio do envio descartaria o resultado, inclusive o erro.
  const saving=()=>{const busy=!!$('#fdetail form[aria-busy]');if(busy)say('Aguarde: o cupom ainda está sendo salvo.');return busy}
  if(canEdit)$('#faction button').onclick=()=>{if(saving())return;edit(-1);focusDetail();$('#fcode').focus()}
  couponSend.then(()=>api.get(BASE+'/cupons')).then(r=>{if(codes.isConnected){list=r.data;edit(canEdit||!list.length?-1:0)}},e=>{if(codes.isConnected)codes.innerHTML=failure(e)}).finally(()=>{codes.removeAttribute('aria-busy');if(canEdit&&codes.isConnected)$('#faction button').disabled=false}) // antes da lista, ela apagaria o que foi digitado
  function edit(index){
   $('#fcodes').innerHTML=list.length?'<div class="fline fhead"><span>Código</span><span>Desconto</span><span>Validade</span><span>Usos</span><span>Modalidade</span></div>'+list.map((x,i)=>
    `<button class="fline" aria-pressed="${index===i}"><span><b>${esc(x.code)}</b><small>${esc(x.state)} · ${esc(F.ondeVale(x))}</small></span><strong>${x.percent?Number(x.value)+'%':brl(x.value)}</strong><span>${x.expires?date(x.expires):'Sem vencimento'}</span><span>${Number(x.used)+(x.limit?' de '+Number(x.limit):'')} usos</span><span>${esc(x.modeName)}</span></button>`
   ).join(''):'<p class="fempty">Nenhum cupom cadastrado.</p>'
   root.querySelectorAll('#fcodes button').forEach((b,i)=>b.onclick=()=>{if(saving())return;say('');edit(i);focusDetail()})
   const x=list[index]||{code:'',percent:true,used:0,active:true,mode:null,valeCadastro:true,valeRenovacao:false,descontoCiclo:false}
   $('#fdetail').innerHTML=`<h2>${index<0?'Novo cupom':'Editar cupom '+esc(x.code)}</h2><form novalidate>
   <label>Código<input id="fcode" name="code" maxlength="30" pattern="[A-Za-z0-9_\\-]+" required value="${esc(x.code)}" placeholder="Ex. BEMVINDA" ${index<0||!canEdit?'':'readonly aria-describedby="fcodeAjuda"'}></label>
   ${index<0||!canEdit?'':'<small id="fcodeAjuda">O código não muda depois de criado. Para usar outro, crie um cupom novo e desative este.</small>'}
   <div class="ffields"><label>Tipo<select name="percent"><option>Percentual</option><option>Valor fixo (R$)</option></select></label>
   <label>Desconto<input required inputmode="decimal" name="value" value="${x.value?(x.percent?Number(x.value):(Number(x.value)/100).toFixed(2).replace('.',',')):''}"></label></div>
   <label>Validade (opcional)<input name="expires" type="date" value="${esc(x.expires||'')}"></label>
   <div class="ffields"><label>Limite de usos<input name="limit" type="number" min="${Math.max(1,Number(x.used)||0)}" max="999999" placeholder="Ilimitado" value="${Number(x.limit)||''}"></label>
   <label>Modalidade<select name="mode">${F.modalidades.map(([l,v])=>'<option value="'+v+'">'+l+'</option>').join('')}</select></label></div>
   <fieldset aria-describedby="fondeAjuda"><legend>Onde o cupom vale</legend>
    <label class="fbar">Cadastro<input type="checkbox" name="valeCadastro" role="switch" ${(x.valeCadastro??true)?'checked':''}></label>
    <label class="fbar">Renovação<input type="checkbox" name="valeRenovacao" role="switch" ${x.valeRenovacao?'checked':''}></label>
    <small id="fondeAjuda">Marque ao menos uma opção.</small>
   </fieldset>
   <label class="fbar">Desconto em todas as parcelas do ano<input type="checkbox" name="descontoCiclo" role="switch" aria-describedby="fcicloAjuda" ${x.descontoCiclo?'checked':''}></label>
   <small id="fcicloAjuda">No plano recorrente, aplica o desconto nas 12 parcelas do ano. Desmarcado, vale só na 1ª parcela.</small>
   <label class="fbar">Cupom ativo<input type="checkbox" name="active" role="switch" ${x.active?'checked':''}></label>
   <p>No plano anual, o desconto vale na cobrança do cadastro ou da renovação, conforme marcado acima.</p>
   ${x.aviso?'<p class="faviso">'+esc(x.aviso)+'</p>':''}
   ${canEdit?'<div class="fbar"><button type="button" class="fbtn">Cancelar</button><button class="fbtn primary">Salvar</button></div>':readOnly}<small role="status"></small><small class="ferror" role="alert"></small></form>`
   const form=root.querySelector('#fdetail form'),f=form.elements,status=form.querySelector('[role=status]'),alerta=form.querySelector('[role=alert]')
   form.inert=!canEdit
   f.percent.selectedIndex=x.percent?0:1;f.mode.value=x.mode||'todas'
   f.percent.onchange=()=>f.value.value=''
   if(!canEdit)return
   // Cancelar volta ao que está salvo, sem trocar entre novo e edição.
   form.querySelector('button').onclick=()=>{if(saving())return;edit(index);focusDetail()}
   form.oninput=e=>e.target.setCustomValidity('')
   form.onsubmit=async e=>{
    e.preventDefault()
    if(saving())return
    const body=F.cupomParaApi({code:f.code.value,percent:!f.percent.selectedIndex,discount:f.value.value,expires:f.expires.value,limit:f.limit.value,mode:f.mode.value,active:f.active.checked,
     valeCadastro:f.valeCadastro.checked,valeRenovacao:f.valeRenovacao.checked,descontoCiclo:f.descontoCiclo.checked})
    if(!body.code||!f.code.checkValidity())return invalid(f.code,'Use só letras, números, - e _.')
    if(!body.valeCadastro&&!body.valeRenovacao)return invalid(f.valeCadastro,'Marque onde o cupom vale: cadastro, renovação ou os dois.')
    if(!body.value||body.percent&&body.value>100)return invalid(f.value,body.percent?'Informe um percentual inteiro maior que 0 e até 100.':'Informe um valor positivo.')
    if(!f.limit.checkValidity())return invalid(f.limit,'O limite não pode ser menor que os usos já feitos.')
    status.textContent='Salvando…';alerta.textContent=''
    couponSend=sending(form,async()=>{
     try{
      const isNew=x.id==null
      const saved=(await(isNew?api.post(BASE+'/cupons',body):api.patch(BASE+'/cupons/'+x.id,body))).data
      if(!form.isConnected)return say('Cupom '+saved.code+' salvo.') // foi a outra tela do Financeiro
      list=isNew?[...list,saved]:list.map(c=>c.id===saved.id?saved:c)
      edit(list.findIndex(c=>c.id===saved.id));focusDetail();say(saved.aviso?'Cupom salvo, mas não vale em todos os planos: veja o aviso no cupom.':'Cupom salvo.')
     }catch(err){
      if(!form.isConnected)return say(err.status>=400&&err.status<500?'O cupom '+body.code+' não foi salvo: '+err.message:'Não deu para confirmar se o cupom '+body.code+' foi salvo. Confira na lista de cupons.',true)
      say('');status.textContent='';alerta.textContent=err.message;api.marcarErros(form,err)
     }
    })
   }
  }
 }
 return {summary:()=>resumo,start(){addEventListener('hashchange',route);route();if(canSee)loadSummary().catch(()=>{})}} // falha vira status 'erro' no resumo
}
