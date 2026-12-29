// Cadastro: o cupom é conferido na API (POST /api/publico/cupons/validar), nunca no navegador.
const aspieCupom=(()=>{
 const reais=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 // Texto do plano escolhido, a partir da resposta da API em centavos: anual e mensal já com desconto;
 // descontoAnual e descontoMensal, o desconto; descontoCiclo, se vale nas 12 parcelas.
 function textoCupom(d,plano){
  if(!d)return ''
  const recorrente=plano==='recorrente',desconto=recorrente?d.descontoMensal:d.descontoAnual
  const inicio=!recorrente?'Anuidade com o cupom: ':d.descontoCiclo?'Cada uma das 12 parcelas do ano com o cupom: ':'Primeira parcela com o cupom (as outras sem desconto): '
  return inicio+reais(recorrente?d.mensal:d.anual)+(desconto>0?' (desconto de '+reais(desconto)+')':'')+'.'
 }
 const normalizar=v=>String(v??'').trim().toUpperCase()
 return {textoCupom,normalizar}
})()
if(typeof module==='object')module.exports=aspieCupom
if(typeof document==='object'&&document.querySelector('#member')&&document.querySelector('#coupon')){
 const member=document.querySelector('#member'),plan=document.querySelector('#plan'),input=document.querySelector('#coupon'),hint=document.querySelector('#couponHint')
 let ultimo=''
 // Respostas já recebidas para o cupom digitado: voltar a uma opção não gasta o limite de pedidos, que é o mesmo do envio.
 const conferidos=new Map()
 function dizer(texto,erro){
  hint.textContent=texto
  hint.style.color=erro?'#963928':'#106144'
  if(erro)input.setAttribute('aria-invalid','true')
  else input.removeAttribute('aria-invalid')
 }
 function mostrar(r){
  input.setCustomValidity(r.recusado?r.texto:'')
  dizer(r.texto,!!r.recusado)
 }
 async function validar(){
  const code=aspieCupom.normalizar(input.value)
  const plano=plan.value||'anual',chave=code+'|'+member.value+'|'+plano
  if(chave===ultimo)return
  ultimo=chave
  input.setCustomValidity('')
  // Modalidade sem cobrança desliga o campo.
  if(!code||input.disabled){dizer('',false);return}
  if(!member.value){dizer('Selecione a modalidade para conferir o cupom.',true);return}
  if(conferidos.has(chave)){mostrar(conferidos.get(chave));return}
  dizer('Conferindo o cupom…',false)
  try{
   const r=await aspieApi.post('/api/publico/cupons/validar',{code,modalidade:member.value,plano})
   conferidos.set(chave,{texto:aspieCupom.textoCupom(r.data,plano)})
   if(chave===ultimo)mostrar(conferidos.get(chave))
  }catch(erro){
   if(erro.status===422)conferidos.set(chave,{texto:erro.message,recusado:true})
   if(chave!==ultimo)return
   // 422: cupom recusado, bloqueia o envio. Rede ou limite: o servidor confere de novo no envio.
   if(erro.status===422)mostrar(conferidos.get(chave))
   else{ultimo='';dizer('Não foi possível conferir o cupom agora. Ele será conferido ao enviar.',false)}
  }
 }
 input.addEventListener('input',()=>{ultimo='';conferidos.clear();input.setCustomValidity('');dizer('',false)})
 input.addEventListener('change',validar)
 // O cupom depende da modalidade e do plano: trocar qualquer um confere de novo.
 for(const campo of [member,plan])campo.addEventListener('change',()=>{if(input.value.trim())validar()})
}
