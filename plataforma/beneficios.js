function setupBenefits({q,t}){
 const link=q('#benefitsLink'),root=q('#benefits')
 link.onclick=()=>{if(mobile.matches)sidebar(false)}
 const svg=paths=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`
 const insta=svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.6" r=".55" fill="currentColor"/>')
 const globe=svg('<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M3 9h18M3 15h18"/>')
 const wa=svg('<path d="M3.6 16.5a9.5 9.5 0 1 1 3.8 3.8L2 22z"/><path stroke="none" fill="currentColor" d="M8.2 6.8c.5 0 .9 0 1.1.5l1 2.3c.2.5-.4 1.1-1 1.7a8.2 8.2 0 0 0 3.8 3.3l1.1-1.3q.2-.3.7-.1l2.3 1.1c.6.3.3 1.5-.1 2.1-1 1.5-3.1 1.4-5.7 0C8.8 15 5 10.8 6.8 7.9q.6-1.1 1.4-1.1Z"/>')
 const mail=svg('<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3 6 9 7 9-7"/>')
 const pin=svg('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>')
 const external=(url,label,icon)=>`<a href="${url}" aria-label="${label}" title="${label}" target="_blank" rel="noopener noreferrer">${icon}</a>`
 return function route(){
  const name=t('Benefícios','Benefits','Beneficios'),on=location.hash==='#beneficios'
  link.querySelector('span').textContent=name
  link.setAttribute('aria-current',on?'page':'false')
  root.hidden=!on
  if(!on)return false
  const message=t('Olá, Studio Immagine! Faço parte da ASPIE. Como posso usar o desconto de 10%?', 'Hello, Studio Immagine! I am an ASPIE member. How can I use my 10% discount?', '¡Hola, Studio Immagine! Soy miembro de ASPIE. ¿Cómo puedo usar mi descuento del 10 %?')
  const about=t('Fundada em 2009 por Luciana Ulrich, a Studio Immagine é pioneira no Brasil em consultoria de imagem com foco em coloração pessoal.', 'Founded in 2009 by Luciana Ulrich, Studio Immagine pioneered image consulting with a focus on personal color analysis in Brazil.', 'Fundada en 2009 por Luciana Ulrich, Studio Immagine es pionera en Brasil en asesoría de imagen con enfoque en colorimetría personal.')
  const more=t('A escola já formou mais de 6 mil profissionais no Brasil e no exterior. Também oferece consultorias, mentorias e palestras, cria materiais de coloração e conecta consultoras pelo mapa de indicações do aplicativo Colormais.', 'The school has trained over 6,000 professionals in Brazil and abroad. It also offers consultations, mentoring and talks, develops color analysis tools and connects consultants through the Colormais app’s referral map.', 'La escuela ha formado a más de 6.000 profesionales en Brasil y en el extranjero. También ofrece consultorías, mentorías y conferencias, crea materiales de colorimetría y conecta a consultoras mediante el mapa de recomendaciones de la aplicación Colormais.')
  root.innerHTML=`<article class="voucher" aria-labelledby="voucher-name">
    <div class="voucher-body">
     <div class="voucher-brand"><img src="studio-immagine.webp" alt=""><div><span class="eyebrow">${t('Parceira ASPIE','ASPIE partner','Empresa asociada a ASPIE')}</span><h1 id="voucher-name">Studio Immagine</h1></div></div>
     <p>${about}</p><p>${more}</p>
     <div class="voucher-footer">
      <address>${pin}<span>Rua Ouro Branco, 160 e 168<br>Jardim Paulista, São Paulo – SP</span></address>
      <div class="voucher-links">${external('https://www.instagram.com/studioimmagine.br/','Instagram · @studioimmagine.br',insta)}${external('https://studioimmagine.com.br/',t('Site','Website','Sitio web')+' · Studio Immagine',globe)}${external('https://wa.me/5511915931584','WhatsApp · +55 11 91593-1584',wa)}<a href="mailto:falecom@studioimmagine.com.br" title="falecom@studioimmagine.com.br" aria-label="E-mail · falecom@studioimmagine.com.br">${mail}</a></div>
     </div>
    </div>
    <div class="voucher-stub">
     <svg class="voucher-art" viewBox="0 0 420 520" preserveAspectRatio="none" aria-hidden="true">${Array.from({length:19},(_,i)=>`<path d="M-40 ${165+i*6} Q180 ${175+i*11} 480 ${-215+i*13} M-40 ${570+i*10} Q225 ${315+i*6} 470 ${364+i*5}"/>`).join('')}</svg>
     <span class="eyebrow">${t('Exclusivo para associados','Members only','Exclusivo para socios')}</span>
     <div class="voucher-value"><strong>10<span>%</span></strong>${t('de desconto','off','de descuento')}</div>
     <div class="voucher-terms">${t('Uso ilimitado','Unlimited use','Uso ilimitado')} <span>·</span> ${t('Sem vencimento','No expiration','Sin vencimiento')}</div>
     ${external('https://wa.me/5511915931584?text='+encodeURIComponent(message),t('Consultar desconto pelo WhatsApp','Ask about the discount on WhatsApp','Consultar descuento por WhatsApp'),wa+t('Consultar desconto','Ask about discount','Consultar descuento'))}
    </div>
   </article>`
  return true
 }
}
