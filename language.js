function setupLanguage(render){
const $=selector=>document.querySelector(selector);
const toggle=$('#switcher'), list=$('#languages');
function translate(lang){
 if(!['pt-BR','en','es'].includes(lang))lang='pt-BR';
 document.documentElement.lang=lang;
 $('.plans-link').textContent=lang==='en'?'Plans':lang==='es'?'Planes':'Planos';
 for(const option of list.children)option.setAttribute('aria-pressed',option.lang===lang);
 render(lang);
}
function menu(open){
 list.hidden=!open;
 toggle.setAttribute('aria-expanded',String(open));
}
toggle.onclick=()=>menu(list.hidden);
list.onclick=e=>{
 const option=e.target.closest('button');
 if(!option)return;
 translate(option.lang);
 try{localStorage.setItem('aspie-lang',option.lang)}catch{}
 menu(false);
 toggle.focus();
};
document.addEventListener('click',e=>{if(!e.target.closest('.language'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!list.hidden){menu(false);toggle.focus()}});
$('.language').addEventListener('focusout',e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))menu(false)});
let preferred;
try{preferred=localStorage.getItem('aspie-lang')}catch{}
translate(preferred);
}
