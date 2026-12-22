// Verificação pública da carteirinha (aberta pelo QR): GET /api/publico/carteirinhas/{codigo}. Sem CPF nem e-mail.
(()=>{
 const P=aspiePublico,api=aspieApi
 const cartao=document.querySelector('.cartao')
 const el=(tag,texto,classe)=>Object.assign(document.createElement(tag),texto?{textContent:texto}:{},classe?{className:classe}:{})

 function mostrar(...filhos){
  cartao.replaceChildren(...filhos)
  cartao.removeAttribute('aria-busy')
 }
 function aviso(titulo,texto){mostrar(el('h2',titulo),el('p',texto,'nota'))}

 async function verificar(){
  const codigo=P.codigoCarteirinha(location.search)
  if(!codigo)return aviso('Carteirinha não encontrada','O código do QR está incompleto. Aponte a câmera de novo para o QR da carteirinha.')
  try{
   const {data:c}=await api.get('/api/publico/carteirinhas/'+codigo,{redirecionar:false})
   const dados=el('dl')
   for(const [rotulo,valor] of [['Nome',c.nome],['Modalidade',c.modalidade],['Validade',P.dataBR(c.validade)||'Sem vencimento']]){
    if(valor)dados.append(el('dt',rotulo),el('dd',valor))
   }
   const hoje=new Date().toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})
   mostrar(
    el('span',c.valida?'✓ Carteirinha válida':'✕ Carteirinha sem validade',c.valida?'selo valida':'selo invalida'),
    el('h2',c.valida?'Associado em dia':'Associado sem acesso no momento'),
    dados,
    el('p','Situação conferida em '+hoje+'.'+(c.valida?'':' Fora do prazo de pagamento, suspensa ou cancelada.'),'nota'))
  }catch(erro){
   if(erro.status===404)aviso('Carteirinha não encontrada','Não há carteirinha com este código. Confira se o QR é de uma carteirinha da ASPIE.')
   else aviso('Não foi possível verificar agora',erro.message)
  }
 }
 verificar()
 aspiePublico.carregarEncarregado(aspieApi)
})()
