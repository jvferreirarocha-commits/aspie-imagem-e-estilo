const aspieAgenda=(()=>{
 const key='aspie:agenda:1'
 // Chaves da pessoa logada: associada pelo número (como em diretoria/calendario.js), diretoria pelo nome.
 const pessoa=aspieSessao.pessoa()
 const member='m:'+(pessoa?.associada?.numero??''),board='d:'+(pessoa?.nome||'')
 const seed={id:'regional',names:['Encontro regional','Encuentro regional','Regional meeting'],date:'2026-12-19',time:'15:00',city:'Curitiba',format:'Presencial',place:'',signup:'',about:'Encontro presencial de associados',audience:'all',people:[],notify:false}
 const rows=()=>JSON.parse(localStorage.getItem(key)||'null')??[{id:seed.id,live:seed}]
 const pad=n=>String(n).padStart(2,'0')
 const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
 const title=e=>e.names[({es:1,en:2})[document.documentElement.lang]||0]||e.names[0]
 const stamp=e=>new Date(e.date+'T'+e.time+':00-03:00')
 const allowed=(e,id)=>e.audience==='all'||e.audience===(id.startsWith('m:')?'members':'board')||e.audience==='custom'&&e.people.includes(id)
 const visible=id=>rows().map(r=>r.live).filter(e=>e&&allowed(e,id)).sort((a,b)=>stamp(a)-stamp(b))
 const safeLink=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
 return {key,member,board,rows,iso,title,stamp,allowed,visible,safeLink}
})()
