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
 function telefone(digitos){
  const n=String(digitos||'').replace(/\D/g,'')
  return n.length===10||n.length===11?'('+n.slice(0,2)+') '+n.slice(2,-4)+'-'+n.slice(-4):n
 }
 // Texto digitado -> só dígitos (10 a 13, a regra da API); '' apaga; null se não parece telefone.
 function telefoneDigitos(texto){
  const t=String(texto||'').trim()
  if(!t)return ''
  if(!/^\+?[\d ().-]+$/.test(t))return null
  const n=t.replace(/\D/g,'')
  return /^\d{10,13}$/.test(n)?n:null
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

 // Nome do evento no idioma da tela (names = [pt, es, en]).
 const nomeEvento=(e,lang)=>e?.names?.[({es:1,en:2})[lang]||0]||e?.names?.[0]||''

 // Próximos compromissos da home: eventos, aulas e lembretes de hoje em diante, juntos por dia, em ordem.
 function proximos({eventos=[],aulas=[],lembretes=[]},hoje,lang='pt-BR',limite=2){
  const dias=new Map()
  const juntar=(d,texto)=>{if(d&&d>=hoje&&texto)dias.set(d,[...(dias.get(d)||[]),texto])}
  for(const e of eventos)juntar(e.date,[e.time,nomeEvento(e,lang)].filter(Boolean).join(' · '))
  for(const a of aulas)if(!a.recording)juntar(String(a.start||'').slice(0,10),String(a.start||'').slice(11,16)+' · '+a.title)
  for(const l of lembretes)juntar(l.dia,l.texto)
  return [...dias].sort((a,b)=>a[0]<b[0]?-1:1).slice(0,limite).map(([d,textos])=>({dia:d,texto:textos.join(' · ')}))
 }

 // O front guarda um lembrete por dia (a API aceita mais): fica o primeiro de cada dia.
 function lembretesPorDia(lista){
  const m=new Map()
  for(const l of lista||[])if(!m.has(l.dia))m.set(l.dia,l)
  return m
 }

 // Pedido LGPD mais recente de um tipo (a API devolve do mais novo para o mais antigo).
 const ultimoPedido=(pedidos,tipo)=>(pedidos||[]).find(p=>p.tipo===tipo)||null
 const pedidoAberto=(pedidos,tipo)=>ultimoPedido(pedidos,tipo)?.situacao==='aberto'

 // Link de notificação: só caminho do próprio site.
 const linkAviso=link=>api.caminhoSeguro(link)

 const publico={iso,dia,dataCurta,dinheiro,telefone,telefoneDigitos,especialidades,linkPagamento,motivo,podePagar,nomeSituacao,parcelas,nomeEvento,proximos,lembretesPorDia,ultimoPedido,pedidoAberto,linkAviso}
 if(typeof window!=='object')return publico

 // Ficha da própria associada, pedida uma vez por página (portal, home e renovação usam).
 let ficha
 const perfil=(recarregar=false)=>{
  if(recarregar||!ficha)ficha=api.get('/api/associada/perfil').then(r=>r.data)
  ficha.catch(()=>{ficha=null})
  return ficha
 }
 // Todas as páginas de uma lista (lembretes, cobranças). shortcut: para em 10 páginas, suficiente para o uso pessoal.
 async function todas(url){
  const saida=[]
  for(let page=1;page<=10;page++){
   const r=await api.get(url+(url.includes('?')?'&':'?')+'page='+page)
   saida.push(...(r.data||[]))
   if(!r.meta||page>=r.meta.last_page)break
  }
  return saida
 }
 return {...publico,perfil,todas}
})()
if(typeof module==='object')module.exports=aspieConta
