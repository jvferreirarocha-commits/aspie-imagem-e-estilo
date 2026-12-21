const aspieAdmin=(()=>{
 const read=(k,initial)=>{try{return JSON.parse(localStorage.getItem('aspie:admin:'+k))??initial}catch{return initial}}
 function write(k,v){try{localStorage.setItem('aspie:admin:'+k,JSON.stringify(v));return true}catch{alert('Não foi possível salvar neste navegador. Verifique o espaço disponível.');return false}}
 const base={prices:[{annual:39990,monthly:3990},{annual:49990,monthly:4990}],days:15,reminders:'30, 7, 1',suspend:true,dispute:true,mail:[true,true,true,true],topics:['Consultoria','Estilo','Beleza','Carreira','Coloração pessoal','Marketing','Negócios','Visagismo'],phone:'4137987798',instagram:'aspie.br',target:15}
 const config=()=>({...base,...read('config',{})})
 // aspieSessao é const de outro script: fica no escopo global, mas não em globalThis. Não existe no site público.
 const quem=()=>typeof aspieSessao==='object'?aspieSessao.pessoa?.()?.nome||'':''
 const mask=s=>String(s??'').replace(/[\w.+-]+@[\w.-]+/g,'•••@•••').replace(/(?:\d[.() /-]*){9,}/g,'••••')
 function log(module,action,detail='',before='',after='',who=quem(),source='Diretoria'){
  const events=read('events',[])
  events.unshift({time:Date.now(),module,action:mask(action),detail:mask(detail),before:mask(before),after:mask(after),who,source})
  write('events',events)
 }
 const requests=()=>read('requests',[{name:'Carla Dias',type:'Exclusão de conta',time:Date.parse('2026-12-18T12:00:00-03:00'),id:'initial'}])
 const open=()=>requests().filter(x=>!x.result)
 function deadline(x){
  const d=new Date(x.time);d.setDate(d.getDate()+config().target)
  return d.toLocaleDateString('pt-BR')
 }
 function request(type){
  const name=quem()
  if(open().some(x=>x.name===name&&x.type===type))return
  if(!confirm('Registrar o pedido de '+type.toLowerCase()+' neste navegador? Nenhum dado será apagado ou enviado.'))return
  if(write('requests',[{type,name,id:crypto.randomUUID(),time:Date.now()},...requests()]))log('LGPD','Solicitou '+type.toLowerCase(),'Área do associado','','',name,'Associados')
 }
 function links(){
  const c=config()
  for(const a of document.querySelectorAll('a[href^="https://wa.me/554137987798"]'))a.href=a.href.replace('554137987798','55'+c.phone)
  for(const a of document.querySelectorAll('a[href="https://www.instagram.com/aspie.br/"]')){
   a.href='https://www.instagram.com/'+encodeURIComponent(c.instagram)+'/'
   if(a.querySelector('small'))a.querySelector('small').parentElement.lastChild.textContent='@'+c.instagram
  }
 }
 links()
 return {read,write,config,log,requests,open,deadline,request}
})()
