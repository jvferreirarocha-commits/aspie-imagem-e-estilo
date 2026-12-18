const catalogoAulas = [
 {
  "id": 1,
  "title": "Identidade e estilo pessoal",
  "cat": "Estilo",
  "img": "../assets/galeria/congresso/185631.webp",
  "name": "Helena Prado",
  "desc": "Como traduzir a rotina e as referências de uma pessoa em escolhas de estilo.",
  "steps": [
   "Escolha três looks que você usa com frequência.",
   "Anote o que se repete nas formas, cores e texturas.",
   "Monte uma nova combinação mantendo dois desses elementos."
  ],
  "material": true,
  "start": "2026-12-22T19:30:00-03:00"
 },
 {
  "id": 2,
  "title": "Cor e expressão na maquiagem",
  "cat": "Beleza",
  "img": "../assets/galeria/sephora/palestra.webp",
  "name": "Laura Reis",
  "desc": "Observe como o contraste entre maquiagem e roupa muda o foco do olhar.",
  "steps": [
   "Escolha uma roupa neutra e observe o rosto sob luz natural.",
   "Compare dois tons de batom mantendo a mesma iluminação.",
   "Registre em qual composição o olhar vai primeiro para o rosto."
  ],
  "material": false,
  "start": "2027-01-12T19:30:00-03:00"
 },
 {
  "id": 3,
  "title": "A primeira consulta de imagem",
  "cat": "Consultoria",
  "img": "../assets/benefit2.webp",
  "name": "Beatriz Lima",
  "desc": "Construa um roteiro de escuta para o primeiro encontro com um cliente.",
  "steps": [
   "Pergunte em quais situações escolher uma roupa é mais difícil.",
   "Peça um exemplo recente e escute sem sugerir soluções.",
   "Resuma o objetivo em uma frase e confirme com o cliente."
  ],
  "material": false,
  "start": "2027-02-09T19:30:00-03:00"
 },
 {
  "id": 11,
  "title": "Consultoria de imagem no varejo",
  "name": "Dani Macedo",
  "cat": "Consultoria",
  "img": "../assets/aspie.webp",
  "start": "2026-11-24T19:22:00-03:00",
  "duration": "1:18:04",
  "recording": "https://us06web.zoom.us/rec/share/pe6q3CHUK_Vko6ZkEz5ld58d5o56LhTJ0LnZ55YhTvNelU-oFdBsSO7f72moVuJ6.hGdQFdzLfQWDsrqy",
  "material": false,
  "desc": "Dani Macedo apresenta seis serviços que consultores de imagem podem oferecer a lojistas, da escolha das coleções ao atendimento no provador.",
  "steps": [
   "Curadoria de compras e coleções",
   "Visual merchandising",
   "Gestão de estoque",
   "Workshops de styling",
   "Treinamento de equipes",
   "Atendimento no provador"
  ]
 }
];

// Catálogo compartilhado entre a diretoria e o associado neste navegador.
const lessonKey='aspie:board:lessons:1'
const lessonTime=c=>c.start.slice(11,16).replace(':','h')
const lessonEnd=c=>Date.parse(c.start)+(Number(c.minutes)||60)*60000
const lessonDefaults={minutes:60,steps:[],desc:'',name:'',cat:'Consultoria',img:'../assets/benefit2.webp',audience:2,alerts:[true,false,false]}
let lessonsDB
try{lessonsDB=JSON.parse(localStorage.getItem(lessonKey))}catch{}
if(!Array.isArray(lessonsDB))lessonsDB=[
 ...catalogoAulas.map(c=>({...lessonDefaults,...c,published:true,minutes:c.id===11?78:60})),
 {...lessonDefaults,id:12,title:'Precificação de consultoria',cat:'Carreira',img:'../assets/benefit3.webp',published:false}
]
function syncLessons(){
 catalogoAulas.splice(0,catalogoAulas.length,...lessonsDB.filter(c=>c.published&&c.start))
}
syncLessons()
function lessonAsset(id,file){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('aspie-lesson-media',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('files')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('files',file?'readwrite':'readonly'),store=tx.objectStore('files')
   const op=file?store.put(file,id):file===null?store.delete(id):store.get(id)
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
async function openLessonFile(asset,player){
 try{
  const file=await lessonAsset(asset.id)
  if(!file)throw Error()
  const url=URL.createObjectURL(file)
  if(player){
   player.src=url
   player.onloadedmetadata=()=>URL.revokeObjectURL(url)
  }else{
   const a=document.createElement('a');a.href=url;a.download=asset.name;a.click()
   setTimeout(()=>URL.revokeObjectURL(url),15000)
  }
 }catch{alert('Arquivo indisponível neste navegador.')}
}
addEventListener('storage',e=>{if(e.key===lessonKey&&!location.pathname.includes('/diretoria/'))location.reload()})
