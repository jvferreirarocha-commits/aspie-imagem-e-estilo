// CPF: máscara e dígito verificador. Uso: aspieCpf.valido('123.456.789-09'), aspieCpf.formatar('12345678909').
const aspieCpf=(()=>{
 const digitos=valor=>String(valor??'').replace(/\D/g,'')
 function valido(valor){
  const d=digitos(valor)
  if(d.length!==11||/^(\d)\1{10}$/.test(d))return false
  for(const n of [9,10]){
   let soma=0
   for(let i=0;i<n;i++)soma+=Number(d[i])*(n+1-i)
   if((soma*10%11)%10!==Number(d[n]))return false
  }
  return true
 }
 // Máscara progressiva, para usar enquanto a pessoa digita.
 const formatar=valor=>digitos(valor).slice(0,11).replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/,'$1-$2')
 // Parece CPF (só dígitos, pontos e hífen), mesmo antes de conferir o dígito.
 const pareceCpf=valor=>/^[\d.\-\s]+$/.test(String(valor??'').trim())
 return {digitos,valido,formatar,pareceCpf}
})()
if(typeof module==='object')module.exports=aspieCpf
