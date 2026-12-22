// Diretório público: GET /api/publico/diretorio, com os filtros na URL (o link da busca pode ser compartilhado).
(()=>{
 const P=aspiePublico,api=aspieApi
 const $=s=>document.querySelector(s)
 const form=$('.filtros'),estado=$('.estado'),lista=$('.resultados'),paginas=$('.paginas'),sugestoes=$('#especialidades')
 const vistas=new Set()
 // vista: última página mostrada com sucesso, para voltar a ela se a troca de página falhar.
 let pagina=1,ultima=1,pedido=0,vista=1

 function el(tag,texto,classe){const n=document.createElement(tag);if(texto)n.textContent=texto;if(classe)n.className=classe;return n}
 function cartao(p){
  const li=el('li')
  li.append(el('h2',p.nome),el('p',p.modalidade))
  const local=[p.cidade,p.uf].filter(Boolean).join(' / ')
  if(local)li.append(el('p',local))
  const esp=Array.isArray(p.especialidades)?p.especialidades.filter(e=>typeof e==='string'&&e):[]
  if(esp.length){
   const ul=el('ul','','etiquetas');ul.setAttribute('aria-label','Especialidades')
   ul.append(...esp.map(e=>el('li',e)));li.append(ul)
   // A API só filtra pela especialidade exata: as já vistas viram sugestões do campo.
   for(const e of esp)if(!vistas.has(e)){vistas.add(e);sugestoes.append(Object.assign(el('option'),{value:e}))}
  }
  return li
 }
 const filtros=()=>Object.fromEntries(new FormData(form))

 async function buscar(mudouFiltro){
  const atual=++pedido
  const consulta=P.consultaDiretorio({...filtros(),page:pagina})
  const naUrl=new URLSearchParams(consulta);naUrl.delete('per_page')
  history.replaceState(null,'',location.pathname+(naUrl.size?'?'+naUrl:'')+location.hash)
  estado.textContent='Buscando…'
  lista.setAttribute('aria-busy','true')
  try{
   const r=await api.get('/api/publico/diretorio?'+consulta,{redirecionar:false})
   if(atual!==pedido)return
   const dados=Array.isArray(r?.data)?r.data:[]
   ultima=Math.max(1,r?.meta?.last_page||1)
   const total=r?.meta?.total??dados.length
   // Página além da última (ex.: ?page=9999 no link): vai para a última.
   if(!dados.length&&pagina>ultima){pagina=ultima;return buscar(mudouFiltro)}
   vista=pagina
   lista.replaceChildren(...dados.map(cartao))
   estado.textContent=total?total+(total===1?' profissional encontrado.':' profissionais encontrados.'):'Nenhum profissional encontrado com esses filtros. Tente outra cidade ou limpe a busca.'
   paginas.hidden=ultima<=1
   paginas.querySelector('span').textContent='Página '+pagina+' de '+ultima
   paginas.querySelector('[data-pagina="-1"]').disabled=pagina<=1
   paginas.querySelector('[data-pagina="1"]').disabled=pagina>=ultima
   // Troca de página: o foco vai para o primeiro resultado, para quem navega pelo teclado não voltar ao topo.
   const primeiro=lista.querySelector('h2')
   if(!mudouFiltro&&primeiro){primeiro.tabIndex=-1;primeiro.focus()}
  }catch(erro){
   if(atual!==pedido)return
   // Troca de página que falhou: fica a lista e a paginação de antes, para tentar de novo.
   if(mudouFiltro){lista.replaceChildren();paginas.hidden=true}
   else pagina=vista
   estado.textContent=erro.status===422?'Confira os filtros: '+erro.message:'Não foi possível carregar o diretório. '+erro.message
  }finally{
   if(atual===pedido)lista.removeAttribute('aria-busy')
  }
 }

 form.addEventListener('submit',e=>{e.preventDefault();pagina=1;buscar(true)})
 form.addEventListener('reset',()=>setTimeout(()=>{pagina=1;buscar(true)}))
 paginas.addEventListener('click',e=>{
  const b=e.target.closest('[data-pagina]')
  if(!b||b.disabled)return
  pagina=Math.min(ultima,Math.max(1,pagina+Number(b.dataset.pagina)))
  buscar(false)
 })

 // Filtros que vieram no link.
 const busca=new URLSearchParams(location.search)
 for(const nome of ['cidade','uf','especialidade'])if(busca.get(nome))form.elements[nome].value=nome==='uf'?busca.get(nome).toUpperCase():busca.get(nome).slice(0,120)
 if(form.elements.uf.selectedIndex<0)form.elements.uf.value=''
 pagina=Math.max(1,Number.parseInt(busca.get('page'),10)||1)
 buscar(true)
 aspiePublico.carregarEncarregado(aspieApi)
})()
