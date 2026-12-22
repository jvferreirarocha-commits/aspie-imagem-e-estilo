// aspieCoupons: lista local usada pelo painel da diretoria (diretoria/financeiro.js) até ele ser ligado à API.
function aspieCoupons(){
 return JSON.parse(localStorage.getItem('aspie:coupons:v1')||'null')||[
 {code:'BEMVINDA',value:10,percent:true,expires:'2027-01-31',limit:50,used:12,mode:'Todas',active:true},
 {code:'ESTUDA50',value:5000,percent:false,expires:'',limit:0,used:3,mode:'Estudante',active:true},
 {code:'CONGRESSO',value:15,percent:true,expires:'2026-06-30',limit:40,used:40,mode:'Efetivo',active:true}
 ]
}
// Cadastro: o cupom é conferido na API (POST /api/publico/cupons/validar), nunca no navegador.
const aspieCupom=(()=>{
 const reais=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 // Texto do desconto a partir da resposta da API (valores da primeira cobrança, em centavos).
 function textoCupom(d){
  if(!d)return ''
  return 'Desconto na primeira cobrança: '+reais(d.anual)+' no plano anual ou '+reais(d.mensal)+' na primeira parcela do recorrente.'
 }
 const normalizar=v=>String(v??'').trim().toUpperCase()
 return {textoCupom,normalizar}
})()
if(typeof module==='object')module.exports=aspieCupom
if(typeof document==='object'&&document.querySelector('#member')&&document.querySelector('#coupon')){
 const member=document.querySelector('#member'),input=document.querySelector('#coupon'),hint=document.querySelector('#couponHint')
 let ultimo=''
 function dizer(texto,erro){
  hint.textContent=texto
  hint.style.color=erro?'#963928':'#106144'
  if(erro)input.setAttribute('aria-invalid','true')
  else input.removeAttribute('aria-invalid')
 }
 async function validar(){
  const code=aspieCupom.normalizar(input.value)
  const chave=code+'|'+member.value
  if(chave===ultimo)return
  ultimo=chave
  input.setCustomValidity('')
  if(!code){dizer('',false);return}
  if(!member.value){dizer('Selecione a modalidade para conferir o cupom.',true);return}
  dizer('Conferindo o cupom…',false)
  try{
   const r=await aspieApi.post('/api/publico/cupons/validar',{code,modalidade:member.value})
   if(chave===ultimo)dizer(aspieCupom.textoCupom(r.data),false)
  }catch(erro){
   if(chave!==ultimo)return
   // 422: cupom recusado, bloqueia o envio. Rede ou limite: o servidor confere de novo no envio.
   if(erro.status===422){input.setCustomValidity(erro.message);dizer(erro.message,true)}
   else{ultimo='';dizer('Não foi possível conferir o cupom agora. Ele será conferido ao enviar.',false)}
  }
 }
 input.addEventListener('input',()=>{ultimo='';input.setCustomValidity('');dizer('',false)})
 input.addEventListener('change',validar)
 member.addEventListener('change',()=>{if(input.value.trim())validar()})
}
