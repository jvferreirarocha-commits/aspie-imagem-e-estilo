function aspieCoupons(){
 return JSON.parse(localStorage.getItem('aspie:coupons:v1')||'null')||[
 {code:'BEMVINDA',value:10,percent:true,expires:'2027-01-31',limit:50,used:12,mode:'Todas',active:true},
 {code:'ESTUDA50',value:5000,percent:false,expires:'',limit:0,used:3,mode:'Estudante',active:true},
 {code:'CONGRESSO',value:15,percent:true,expires:'2026-06-30',limit:40,used:40,mode:'Efetivo',active:true}
 ]
}
if(document.querySelector('#member')){
 const member=document.querySelector('#member')
 document.querySelector('#attachment').insertAdjacentHTML('afterend','<div><label for="coupon">Cupom de desconto (opcional)</label><input id="coupon" maxlength="30" autocomplete="off" placeholder="Digite o código"><small id="couponHint" role="status"></small></div>')
 const input=document.querySelector('#coupon'),hint=document.querySelector('#couponHint')
 function validate(){
  const code=input.value.trim().toUpperCase(),x=aspieCoupons().find(c=>c.code===code)
  const mode={full:'Efetivo',student:'Estudante',affiliate:'Afiliado',honorary:'Honorário'}[member.value]
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})
  const error=!code?'':!mode?'Selecione a modalidade.':!x||!x.active?'Cupom inválido ou inativo.':x.limit&&x.used>=x.limit?'Cupom esgotado.':x.expires&&x.expires<today?'Cupom expirado.':mode==='Honorário'||x.mode!=='Todas'&&mode!==x.mode?'Cupom indisponível nesta modalidade.':''
  input.setCustomValidity(error)
  hint.textContent=error||(code?(x.percent?x.value+'%':(x.value/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}))+' de desconto na primeira cobrança.':'')
  hint.style.color=error?'#963928':'#106144'
 }
 input.addEventListener('input',validate)
 member.addEventListener('change',validate)
 addEventListener('storage',validate)
}
