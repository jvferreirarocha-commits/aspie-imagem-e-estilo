// Confirma a troca de e-mail da associada pelo link enviado ao endereço novo (/plataforma/confirmar-email/?token=...).
// Não exige login: o token de uso único é a prova. Tira o token da barra de endereço logo ao abrir.
(()=>{
 const $=s=>document.querySelector(s)
 const token=new URLSearchParams(location.search).get('token')||''
 history.replaceState(null,'',location.pathname)
 function fim(titulo,texto,ok){
  $('.lead').textContent=titulo
  $('#error').textContent=texto
  $('#error').classList.toggle('ok',ok)
  $('#seguir').hidden=false
  $('#seguir a').focus()
 }
 if(!/^[A-Za-z0-9_-]{16,200}$/.test(token)){
  fim('Link incompleto.','Abra o link do e-mail de novo ou peça a troca outra vez no seu perfil.',false)
  return
 }
 aspieApi.post('/api/publico/associadas/confirmar-email',{token},{redirecionar:false}).then(r=>{
  fim('E-mail confirmado.',r?.message||'Use o novo endereço para entrar.',true)
 },erro=>fim('Não foi possível confirmar.',erro.message,false))
})()
