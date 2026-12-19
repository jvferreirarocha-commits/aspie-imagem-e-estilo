(()=>{
 const copy=structuredClone(siteOriginal.copy)
 for(const [lang,rows] of Object.entries(copy))copy[lang]=[rows[0],...siteContent.items('faq').map(x=>lang!=='pt-BR'&&rows[x.ref]||[x.question,x.answer])]
 const root=document.querySelector('#faq')
 const list=root.querySelector('.faq-list')
 const rows=copy['pt-BR'].slice(1).map((_,i)=>{
  const row=document.createElement('div')
  row.className='faq-row'
  row.innerHTML='<button type="button" aria-expanded="false" aria-controls="faq-answer-'+i+'"></button><div class="faq-answer" id="faq-answer-'+i+'" aria-hidden="true"><div><p></p></div></div>'
  list.append(row)
  const button=row.firstElementChild
  button.onclick=()=>{
   const open=button.getAttribute('aria-expanded')==='false'
   rows.forEach(other=>{
    const active=other===row&&open
    other.firstElementChild.setAttribute('aria-expanded',String(active))
    other.lastElementChild.setAttribute('aria-hidden',String(!active))
   })
  }
  return row
 })
 function render(){
  const [labels,...items]=copy[document.documentElement.lang]||copy['pt-BR']
  ;['.eyebrow','h2 span','h2 em','.faq-cta .join-link','.faq-cta a:last-child'].forEach((s,i)=>root.querySelector(s).textContent=labels[i])
  root.querySelector('img').alt=labels[5]
  rows.forEach((r,i)=>{
   r.firstElementChild.textContent=items[i][0]
   r.querySelector('p').textContent=items[i][1]
  })
 }
 render()
 new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']})
})()
