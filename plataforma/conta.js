// Área da associada: conta, situação, financeiro e avisos. Depende de api.js (carregar antes).
// A lógica pura fica em funções testadas com node --test (testes/conta.test.mjs); o resto conversa com a API.
const aspieConta=(()=>{
 const api=typeof aspieApi==='object'?aspieApi:require('../api.js')
 const pad=n=>String(n).padStart(2,'0')

 // Data local em AAAA-MM-DD (o mesmo formato das datas sem hora da API).
 const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
 // "2027-01-10" -> Date local, sem deslocar o dia pelo fuso. null se não for data.
 function dia(valor){
  const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor||''))
  return m?new Date(+m[1],m[2]-1,+m[3]):null
 }
 const dataCurta=(valor,lang='pt-BR')=>dia(valor)?.toLocaleDateString(lang)||''

 // Centavos -> "R$ 49,90".
 const dinheiro=c=>Number.isInteger(c)?(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):''

 // Só dígitos (como a API guarda) -> "(41) 99999-0000". Outro tamanho fica como veio.
 function telefone(digitos,exterior=false){
  const n=String(digitos||'').replace(/\D/g,'')
  if(exterior)return n?'+'+n:''
  return n.length===10||n.length===11?'('+n.slice(0,2)+') '+n.slice(2,-4)+'-'+n.slice(-4):n
 }
 // Texto digitado -> só dígitos (10 a 13, a regra da API; 8 a 15 para estrangeira ou endereço fora do Brasil, D21);
 // '' apaga; null se não parece telefone.
 function telefoneDigitos(texto,exterior=false){
  const t=String(texto||'').trim()
  if(!t)return ''
  if(!/^\+?[\d ().-]+$/.test(t))return null
  const n=t.replace(/\D/g,'')
  return (exterior?/^\d{8,15}$/:/^\d{10,13}$/).test(n)?n:null
 }

 // "Visagismo, Coloração" -> ['Visagismo','Coloração'], sem repetir nem deixar vazio.
 const especialidades=texto=>[...new Set(String(texto||'').split(/[,;\n]/).map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean))]

 // Link de pagamento: só https (vem do Asaas pela API, mas não se abre outro esquema).
 function linkPagamento(url){
  try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
 }

 // Por que a associada está sem acesso, para a tela de renovação. Suspensa por atraso volta pagando, como a vencida.
 function motivo(situacao,suspensaPor){
  if(situacao==='suspensa')return suspensaPor==='atraso'?'atraso':'suspensa'
  return ['pendente','cancelada'].includes(situacao)?situacao:'vencida'
 }
 const podePagar=m=>m==='vencida'||m==='atraso'

 const situacoes={em_dia:'Em dia',carencia:'Em carência',vencida:'Vencida',suspensa:'Suspensa',pendente:'Aguardando pagamento',cancelada:'Cancelada'}
 const nomeSituacao=s=>situacoes[s]||''

 // Barra "4 de 12 parcelas pagas". null sem assinatura (plano anual).
 function parcelas(assinatura){
  if(!assinatura)return null
  const total=Math.max(1,assinatura.totalParcelas|0),pagas=Math.min(total,Math.max(0,assinatura.parcelasPagas|0))
  return {total,pagas,restantes:total-pagas,valor:assinatura.valor}
 }

 // Pedido LGPD mais recente de um tipo (a API devolve do mais novo para o mais antigo).
 const ultimoPedido=(pedidos,tipo)=>(pedidos||[]).find(p=>p.tipo===tipo)||null
 const pedidoAberto=(pedidos,tipo)=>ultimoPedido(pedidos,tipo)?.situacao==='aberto'

 // Link de notificação: só caminho do próprio site. O link absoluto do próprio site (o servidor grava assim os
 // que também vão por e-mail) vira caminho; outro endereço continua recusado.
 const linkAviso=(link,origem=globalThis.location?.origin)=>
  api.caminhoSeguro(typeof link==='string'&&origem&&link.startsWith(origem+'/')?link.slice(origem.length):link)
 // O link que também vai por e-mail passa pelo login (/login/?retorno=...). Com sessão, dá para ir direto ao retorno.
 const semLogin=caminho=>caminho?.startsWith('/login/?')&&api.caminhoSeguro(new URLSearchParams(caminho.slice(8)).get('retorno'))||caminho

 // Cupom da renovação (R6). Código como a API guarda: sem espaços nas pontas, em maiúsculas.
 const codigoCupom=v=>String(v??'').trim().toUpperCase()
 // Valor com o cupom, pelo plano da associada. d: resposta de /api/publico/cupons/validar (centavos). t: tradução (pt, en, es).
 // No recorrente, descontoCiclo diz se o desconto vale nas 12 parcelas do ciclo ou só na primeira.
 function textoCupomRenovacao(d,plano,t){
  const recorrente=plano==='recorrente',valor=dinheiro(recorrente?d?.mensal:d?.anual)
  if(!valor)return ''
  const centavos=recorrente?d.descontoMensal:d.descontoAnual,desconto=centavos>0?dinheiro(centavos):''
  const extra=desconto?t(' (desconto de '+desconto+')',' ('+desconto+' off)',' (descuento de '+desconto+')'):''
  const inicio=!recorrente?t('Renovação com o cupom: ','Renewal with the coupon: ','Renovación con el cupón: ')
   :d.descontoCiclo?t('Cada uma das 12 parcelas do ano com o cupom: ','Each of the 12 installments this year with the coupon: ','Cada una de las 12 cuotas del año con el cupón: ')
   :t('Primeira parcela com o cupom (as outras sem desconto): ','First installment with the coupon (the others at full price): ','Primera cuota con el cupón (las demás sin descuento): ')
  return inicio+valor+extra+'.'
 }
 // Código a enviar no pedido: '' sem cupom; null se é o mesmo que a API já recusou (a tela foca o campo e não envia).
 function codigoParaEnviar(digitado,recusado){
  const code=codigoCupom(digitado)
  return code&&code===recusado?null:code
 }
 // Recusa do cupom no pedido de renovação. Já há cobrança gerada sem o cupom: apagar o cupom e renovar abre essa cobrança.
 function mensagemCupomRecusado(texto,t){
  if(!/já foi gerada/i.test(String(texto||'')))return texto
  return texto+t(' Para pagar a cobrança já gerada, apague o cupom e renove de novo.',' To pay the payment already created, clear the coupon and renew again.',' Para pagar el cobro ya generado, borra el cupón y renueva de nuevo.')
 }

 const publico={iso,dia,dataCurta,dinheiro,telefone,telefoneDigitos,especialidades,linkPagamento,motivo,podePagar,nomeSituacao,parcelas,ultimoPedido,pedidoAberto,linkAviso,semLogin,codigoCupom,textoCupomRenovacao,codigoParaEnviar,mensagemCupomRecusado}
 if(typeof window!=='object')return publico

 // Campo opcional "Cupom" antes de gerar a renovação. Confere na API ao sair do campo; o servidor confere de novo no pedido.
 // codigo(): o código digitado ('' sem cupom) ou null se a API já recusou (foca o campo). erro(e): mostra o 422 errors.cupom do pedido.
 function campoCupom(caixa,{modalidade,plano,t}){
  caixa.innerHTML='<label for="cupom-renovacao"></label><input id="cupom-renovacao" name="cupom" maxlength="30" autocomplete="off" aria-describedby="cupom-renovacao-msg"><small id="cupom-renovacao-msg" role="status"></small>'
  const [rotulo,campo,msg]=caixa.children
  let ultimo='',recusado=''
  const textos=()=>{rotulo.textContent=t('Cupom de desconto (opcional)','Discount coupon (optional)','Cupón de descuento (opcional)')}
  function dizer(texto,erro=false){
   msg.textContent=texto
   if(erro)campo.setAttribute('aria-invalid','true');else campo.removeAttribute('aria-invalid')
  }
  async function validar(){
   const code=codigoCupom(campo.value)
   if(code===ultimo)return
   ultimo=code;recusado=''
   if(!code){dizer('');return}
   dizer(t('Conferindo o cupom…','Checking the coupon…','Verificando el cupón…'))
   try{
    const r=await api.post('/api/publico/cupons/validar',{code,modalidade,contexto:'renovacao',...(plano?{plano}:{})})
    if(code===ultimo)dizer(textoCupomRenovacao(r?.data,plano,t))
   }catch(erro){
    if(code!==ultimo)return
    if(erro.status===422){recusado=code;dizer(erro.message,true);return}
    // Rede ou limite: não bloqueia; o pedido de renovação confere o cupom.
    ultimo=''
    dizer(t('Não foi possível conferir o cupom agora. Ele será conferido ao gerar a cobrança.','Unable to check the coupon now. It will be checked when the payment is created.','No se pudo verificar el cupón ahora. Se verificará al generar el cobro.'))
   }
  }
  campo.addEventListener('input',()=>{ultimo='';recusado='';dizer('')})
  campo.addEventListener('change',validar)
  textos()
  return {textos,
   codigo(){const code=codigoParaEnviar(campo.value,recusado);if(code===null)campo.focus();return code},
   erro(e){
    if(!e?.errors?.cupom)return false
    recusado=codigoCupom(campo.value);dizer(mensagemCupomRecusado(e.errors.cupom,t),true);campo.focus()
    return true
   }}
 }

 // Ficha da própria associada, pedida uma vez por página (portal, home e renovação usam).
 let ficha
 const perfil=(recarregar=false)=>{
  if(recarregar||!ficha)ficha=api.get('/api/associada/perfil').then(r=>r.data)
  ficha.catch(()=>{ficha=null})
  return ficha
 }
 return {...publico,perfil,campoCupom}
})()
if(typeof module==='object')module.exports=aspieConta
