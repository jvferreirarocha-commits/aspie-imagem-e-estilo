// Funções da agenda, para eventos no formato da API ({names, date, time}): GET /api/eventos (associada e painel)
// e /api/diretoria/eventos (diretoria/calendario.js).
const aspieAgenda=(()=>{
 const pad=n=>String(n).padStart(2,'0')
 const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
 const title=e=>e.names[({es:1,en:2})[document.documentElement.lang]||0]||e.names[0]
 const stamp=e=>new Date(e.date+'T'+e.time+':00-03:00')
 const safeLink=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
 return {iso,title,stamp,safeLink}
})()
