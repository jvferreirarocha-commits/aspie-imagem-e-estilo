const aspieNews=(()=>{
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('aspie-news'):null
 const labels={pt:['Comunicado','Artigo','Material ou ata'],en:['Announcement','Article','Resource or minutes'],es:['Comunicado','Artículo','Material o acta']}
 const lang=()=>labels[document.documentElement.lang]?document.documentElement.lang:'pt'
 const text=(post,l)=>({title:post[l]?.title||post.pt.title,body:post[l]?.body||post.pt.body})
 const date=(p,l)=>new Date(p.published||Date.now()).toLocaleDateString(l==='pt'?'pt-BR':l,{day:'2-digit',month:'short',year:'numeric'})
 const safe=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
 function connect(){
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open('aspie-news',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('posts')
   r.onerror=()=>reject(r.error)
   r.onsuccess=()=>resolve(r.result)
  })
 }
 async function load(){
  const db=await connect()
  return new Promise((resolve,reject)=>{
   const r=db.transaction('posts').objectStore('posts').get('data')
   r.onsuccess=()=>resolve(r.result||{rows:[],revision:0})
   r.onerror=()=>reject(r.error)
   db.close()
  })
 }
 async function store(rows,revision){
  const db=await connect()
  const data={rows,revision:revision+1}
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('posts','readwrite'),s=tx.objectStore('posts'),r=s.get('revision')
   r.onsuccess=()=>{
    if((r.result||0)!==revision){reject(new Error('Outra aba alterou as novidades. Recarregue antes de salvar.'));tx.abort();return}
    s.put(data,'data');s.put(data.revision,'revision')
   }
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)
   db.close()
  })
  channel?.postMessage(data.revision)
  return data
 }
 function live(data,paid){
  return data.rows.map(r=>r.live).filter(p=>p&&(!p.paid||paid)).sort((a,b)=>Number(b.pin)-Number(a.pin)||b.published-a.published)
 }
 function el(parent,tag,cls,value){
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(value)n.textContent=value
  parent.append(n);return n
 }
 function card(parent,p,l,open){
  const b=el(parent,'button','nwCard');b.type='button';b.onclick=open
  if(p.photo){const img=el(b,'img');img.src=p.photo.url??p.photo;img.alt=''}
  else{
   const icon=el(b,'span','nwIcon')
   icon.innerHTML='<svg viewBox="0 0 24 24"><path d="'+['M4 4h13v14q0 2 2 2H6q-2 0-2-2V4m13 4h3v11l-1 1M8 8h5m-5 4h5m-5 4h3','M4 4h9M4 9h7M4 14h4M4 19h7m2-6 7-7 2 2-7 7-3 1Z','M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6m-6 4h4'][p.kind]+'"/></svg>'
  }
  const copy=el(b,'span','nwCopy')
  el(copy,'small','',[(p.pin?({pt:'Fixado',en:'Pinned',es:'Fijado'})[l]:''),labels[l][p.kind],date(p,l)].filter(Boolean).join(' · '))
  el(copy,'strong','',text(p,l).title||'Título da novidade')
  el(b,'span','nwArrow','↗')
 }
 function link(parent,name,url){
  const a=el(parent,'a','',name+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer'
 }
 function rich(parent,body){
  let list
  for(const line of body.split('\n')){
   const bullet=line.startsWith('- '),heading=line.startsWith('## ')
   if(!bullet)list=null
   else list||=el(parent,'ul')
   const node=el(list||parent,bullet?'li':heading?'h3':'p')
   const value=line.slice(bullet?2:heading?3:0)
   const re=/\*\*([^*]+)\*\*|_([^_]+)_|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g
   let start=0
   for(const match of value.matchAll(re)){
    node.append(value.slice(start,match.index))
    if(match[1]||match[2])el(node,match[1]?'strong':'em','',match[1]||match[2])
    else if(safe(match[4]))link(node,match[3],match[4])
    else node.append(match[0])
    start=match.index+match[0].length
   }
   node.append(value.slice(start))
  }
 }
 function reader(){
  const dlg=el(document.body,'dialog','nwReader')
  const urls=[]
  const clear=()=>{urls.splice(0).forEach(u=>URL.revokeObjectURL(u));dlg.replaceChildren()}
  dlg.onclose=clear
  function start(title,back){
   clear();dlg.setAttribute('aria-label',title)
   const top=el(dlg,'div','newsHeading')
   if(back)el(top,'button','nwBack','← '+back.label).onclick=back.fn
   else el(top,'small','','ASPIE')
   const close=el(top,'button','nwClose','×')
   close.setAttribute('aria-label',({pt:'Fechar',en:'Close',es:'Cerrar'})[lang()])
   close.onclick=()=>dlg.close()
   if(!dlg.open)dlg.showModal()
   dlg.scrollTop=0;close.focus({preventScroll:true})
  }
  function show(p,l,back){
   const v=text(p,l)
   start(v.title||'Prévia',back)
   el(dlg,'small','nwKicker',labels[l][p.kind]+' · '+date(p,l))
   el(dlg,'h2','',v.title||'Título da novidade')
   if(p.photo){const img=el(dlg,'img');img.alt='';img.src=p.photo.url??p.photo}
   rich(el(dlg,'div','nwBody'),v.body)
   if(safe(p.video))link(dlg,({pt:'Assistir ao vídeo',en:'Watch video',es:'Ver video'})[l],p.video)
   for(const file of p.files){
    const a=el(dlg,'a','nwFile','↓ '+file.name+' · '+size(file))
    // Anexo da API: link assinado (file.url). Prévia do painel: arquivo local.
    if(file.url)a.href=file.url
    else{a.href=URL.createObjectURL(file);urls.push(a.href)}
    a.download=file.name
   }
  }
  function archive(posts,l){
   const label=({pt:'Todas as novidades',en:'All news',es:'Todas las novedades'})[l]
   start(label);el(dlg,'h2','',label)
   const input=el(dlg,'input');input.type='search';input.placeholder=({pt:'Buscar novidades',en:'Search news',es:'Buscar novedades'})[l]
   input.setAttribute('aria-label',input.placeholder)
   const items=el(dlg,'div')
   const list=()=>{
    const term=normalize(input.value)
    const matches=posts.filter(p=>normalize(Object.values(text(p,l)).join(' ')+' '+labels[l][p.kind]).includes(term))
    items.replaceChildren()
    for(const p of matches)card(items,p,l,()=>show(p,l,{label,fn:()=>archive(posts,l)}))
    if(!matches.length)el(items,'p','',({pt:'Nenhuma novidade encontrada.',en:'No results.',es:'Sin resultados.'})[l])
   }
   input.oninput=list;list()
  }
  return {show,archive,close:()=>{if(dlg.open)dlg.close()}}
 }
 const size=file=>file.size<1048576?Math.ceil(file.size/1024)+' KB':(file.size/1048576).toFixed(1)+' MB'
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
 return {load,store,live,labels,text,date,lang,card,reader,el,size,safe,normalize,listen:fn=>channel?.addEventListener('message',fn)}
})()

// Novidades publicadas que a associada vê (/api/novidades): as de todos e, em dia, as exclusivas.
if(document.querySelector('#homeNews')&&sessionStorage.getItem('aspie-demo')==='1'){
 const N=aspieNews,reader=N.reader(),root=document.querySelector('#homeNews'),more=document.querySelector('#allNews')
 const vazio=document.querySelector('.empty-news')
 let posts=[],falha=''
 // Aviso de erro num elemento que não some (aria-live em elemento que alterna hidden falha em leitor de tela).
 const aviso=document.createElement('p')
 aviso.setAttribute('role','status')
 vazio.after(aviso)
 function paint(){
  const l=N.lang()
  root.replaceChildren()
  root.hidden=!posts.length;more.hidden=!posts.length
  // Com falha e sem novidades, "Ainda não há publicações" seria falso: fica só o aviso.
  vazio.hidden=!!posts.length||!!falha
  aviso.textContent=falha
  more.textContent=({pt:'Ver todas',en:'View all',es:'Ver todas'})[l]+' ↗'
  more.onclick=()=>reader.archive(posts,l)
  posts.slice(0,2).forEach(p=>N.card(root,p,l,()=>reader.show(p,l)))
  document.querySelectorAll('[data-bulletin]').forEach(a=>a.remove())
 }
 // Os links das fotos e anexos valem 10 minutos: a lista é renovada antes disso.
 async function sync(){
  try{posts=await aspieConteudo.lista('/api/novidades?per_page=100');falha=''}
  catch(erro){falha=({pt:'Não foi possível carregar as novidades. ',en:'Could not load the news. ',es:'No se pudieron cargar las novedades. '})[N.lang()]+erro.message}
  paint()
 }
 // Link do aviso (sino ou e-mail): /plataforma/#novidades/ID abre a novidade por cima da tela atual. A barra volta ao
 // endereço anterior e as outras rotas não veem o hash (senão a tela de trás voltava para a home).
 async function pelaUrl(e){
  const id=location.hash.match(/^#novidades\/(\d+)$/)?.[1]
  if(!id)return
  e?.stopImmediatePropagation()
  history.replaceState(history.state,'',e?.oldURL||location.pathname+location.search)
  if(!posts.some(p=>String(p.id)===id))await sync()
  const p=posts.find(x=>String(x.id)===id)
  // Novidade que saiu do ar: abre a lista das outras (o aviso na home não aparece se ela está em outra tela).
  if(p)reader.show(p,N.lang())
  else if(posts.length)reader.archive(posts,N.lang())
  else location.hash='' // sem lista (falha da API ou nada publicado): a home mostra o aviso
 }
 addEventListener('hashchange',pelaUrl,true)
 addEventListener('pageshow',e=>{if(e.persisted)sync()})
 setInterval(()=>{if(!document.hidden)sync()},8*60000)
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 if(/^#novidades\/\d+$/.test(location.hash))pelaUrl();else sync()
}
