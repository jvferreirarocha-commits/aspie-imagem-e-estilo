const aspieAlbums=(()=>{
const events=[
  ['inaugural','28.03.2025','São Paulo','Evento inaugural ASPIE','Evento inaugural ASPIE','ASPIE inaugural event'],
  ['curitiba','24.05.2025','Curitiba','Experiência ASPIE','Experiencia ASPIE','ASPIE Experience'],
  ['sp','07.06.2025','São Paulo','Jornada ASPIE','Jornada ASPIE','ASPIE Day'],
  ['recife','12.08.2025','Recife','Jornada ASPIE','Jornada ASPIE','ASPIE Day'],
  ['online','24.02.2026','Online','Jornada ASPIE · Gestão financeira','Jornada ASPIE · Gestión financiera','ASPIE Day · Financial management'],
  ['cinema','30.04.2026','Curitiba','Pré-estreia de O Diabo Veste Prada 2','Preestreno de El diablo viste de Prada 2','The Devil Wears Prada 2 preview'],
  ['aluf','15.05.2026','São Paulo','Pré-congresso ASPIE na ALUF','Precongreso ASPIE en ALUF','ASPIE pre-congress at ALUF'],
  ['congresso','16.05.2026','São Paulo','I Congresso ASPIE','I Congreso ASPIE','First ASPIE Congress'],
  ['sephora','02.06.2026','Curitiba','Experiência ASPIE com Lancôme e Sephora','Experiencia ASPIE con Lancôme y Sephora','ASPIE Experience with Lancôme and Sephora'],
  ['portugal','18.09.2026','Portugal','Encontro ASPIE','Encuentro ASPIE','ASPIE gathering']
 ];
 const sources={
  sephora:['jMCRF1mF4TZkfSAU8'],congresso:['hJJ99PddcFLC7VPX8'],aluf:['9bwbeuGkN8LEjiQf9'],
  cinema:['rKP92X3V17Zn24s98'],online:['qDNv1dzaPUng6i28A'],recife:['Q6i5FnrxKFtQRX3t9'],
  sp:['P6w3VKzrqPpbsc1o8'],curitiba:['2Xreq6n4BB4eDTuU9'],inaugural:['eoCj5Ra1vonwV6XK8']
 }
 // Match the red studio and parquet backdrop to the supplied Congress group shot.
 // Keep photos without a reliable date in a separate collection.
 const extra={
  portugal:[11,'galeria/portugal/mesa'],sephora:[
   'galeria/sephora/palestra',4,'benefit5','galeria/sephora/demonstracao',
   'galeria/sephora/grupo','galeria/sephora/macarons','galeria/sephora/sacolas',
   'galeria/sephora/participantes'
  ],
  congresso:[
   1,2,'benefit2','pequena3','benefit3','pequena4',8,
   'galeria/congresso/185631','galeria/congresso/185649','galeria/congresso/185638',9,
   'grande2','grande3','grande4','faq','pequena1','pequena2',
   ...['184852','184910','184921','185028','185041','185055','185108','185117','185126',
       '185147','185259','185311','185338','185441','185458','185513','185704']
     .map(id=>'galeria/congresso/'+id)
  ],
  aluf:['galeria/aluf/grupo'],inaugural:['planos'],
  momentos:['grande1',3,6,'capa']
 }
 const moments=['momentos','','ASPIE','Palestras e bastidores','Charlas y encuentros','Talks and behind the scenes']
 const credit={recife:'Samara Cristine',sp:'Michel Santana',congresso:'Michel Santana'}
 const seed=()=>events.slice().reverse().concat([moments]).map(ev=>{
  const id=ev[0]
  const list=(ev===moments?[]:['trajetoria/'+id]).concat((extra[id]||[]).map(x=>typeof x==='number'?'eventos/'+x:x))
  return {id,ev,featured:id==='congresso',rotate:id!=='momentos',credit:credit[id]||'',url:sources[id]?'https://photos.app.goo.gl/'+sources[id][0]:'',photos:list.map(path=>({path,src:'../assets/'+path+'.webp'}))}
 })
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('aspie-gallery'):null
 const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 function connect(){
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open('aspie-albums',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('gallery')
   r.onsuccess=()=>resolve(r.result)
   r.onerror=()=>reject(r.error)
  })
 }
 async function load(){
  try{
   const db=await connect()
   const data=await new Promise((resolve,reject)=>{
    const r=db.transaction('gallery').objectStore('gallery').get('collection')
    r.onsuccess=()=>resolve(r.result)
    r.onerror=()=>reject(r.error)
    db.close()
   })
   if(data){
    for(const a of data.rows)for(const p of a.photos)if(p.blob)p.src=URL.createObjectURL(p.blob)
    return data
   }
  }catch{return {revision:0,rows:seed(),failed:true}}
  return {revision:0,rows:seed()}
 }
 async function save(rows,revision){
  const db=await connect()
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('gallery','readwrite'),store=tx.objectStore('gallery')
    const r=store.get('revision')
    r.onsuccess=()=>{
     if((r.result||0)!==revision){reject(new Error('Outra aba atualizou a galeria. Recarregue a página.'));tx.abort();return}
     const clean=rows.map(a=>({...a,photos:a.photos.map(p=>p.blob?{path:p.path,blob:p.blob}:p)}))
     store.put({rows:clean,revision:revision+1},'collection')
     store.put(revision+1,'revision')
    }
   tx.oncomplete=resolve
   tx.onabort=()=>reject(tx.error)
   db.close()
  })
  channel?.postMessage(revision+1)
 }
 function release(rows){for(const a of rows)for(const p of a.photos)if(p.blob)URL.revokeObjectURL(p.src)}
 return {load,save,release,events,escape,listen:fn=>channel?.addEventListener('message',fn)}
})()
