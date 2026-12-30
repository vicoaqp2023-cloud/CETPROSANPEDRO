'use strict';
(()=>{
 const api=window.CETPROData;
 // All CMS text is inserted as text, never as arbitrary HTML.
 const brandMarks=[...document.querySelectorAll('.brandmark')].map(e=>({e,defaultHTML:e.innerHTML}));
 const hero=document.querySelector('.hero-photo img'),heroDefault=hero.getAttribute('src');
 let renderVersion=0;
 const favicon=document.createElement('link');favicon.rel='icon';document.head.append(favicon);
 function render(data){
  const version=++renderVersion;const {fields,media}=api.decode(data);window.CETPRO_CONTENT=fields;
  for(const el of document.querySelectorAll('[data-cms]'))if(Object.hasOwn(fields,el.dataset.cms))el.textContent=fields[el.dataset.cms];
  document.title=fields.page_title||api.defaults.page_title;
  document.querySelector('meta[name="description"]').setAttribute('content',fields.page_description);
  brandMarks.forEach(({e,defaultHTML})=>{
   e.innerHTML=defaultHTML;e.classList.remove('custom-logo');
   if(media.logo){const img=document.createElement('img');img.alt='Logo institucional';img.referrerPolicy='no-referrer';
    img.onload=()=>{if(version!==renderVersion)return;e.replaceChildren(img);e.classList.add('custom-logo')};
    img.onerror=()=>{if(version!==renderVersion)return;e.innerHTML=defaultHTML;e.classList.remove('custom-logo')};
    img.src=media.logo;
   }
  });
  if(media.logo)favicon.href=media.logo;else favicon.removeAttribute('href');
  hero.onerror=null;hero.src=heroDefault;
  if(media.hero){const image=new Image();image.referrerPolicy='no-referrer';image.onload=()=>{if(version===renderVersion){hero.onerror=()=>{hero.onerror=null;hero.src=heroDefault};hero.src=media.hero}};image.src=media.hero}
  for(const key of ['tech','textil','belleza']){
   const el=document.querySelector('.photo-'+key);el.style.removeProperty('background-image');el.classList.remove('custom-photo');
   if(media[key]){
    const image=new Image();image.referrerPolicy='no-referrer';
    image.onload=()=>{if(version===renderVersion){el.style.backgroundImage='url('+JSON.stringify(media[key])+')';el.classList.add('custom-photo')}};
    image.src=media[key];
   }
  }
  const links=document.querySelector('#contactLinks');links.replaceChildren();
  function add(label,href){const a=document.createElement('a');a.href=href;a.textContent=label;links.append(a)}
  const email=fields.contact_email.trim(),phone=fields.contact_phone.trim(),wa=fields.contact_whatsapp.replace(/\D/g,'');
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))add(email,'mailto:'+email);
  if(/^\+?[\d\s()\-]{6,25}$/.test(phone))add(phone,'tel:'+phone.replace(/[^+\d]/g,''));
  if(/^\d{9,15}$/.test(wa))add('Escríbenos por WhatsApp','https://wa.me/'+wa);
  window.CETPROApplyModules?.(fields);
 }
 if(api.configured()){
  api.subscribeCloud(render,e=>{console.warn('No se pudo leer contenido publicado. Se conserva la última versión disponible.',e.code||e.message)});
 }else{
  render(api.getLocal());
  window.addEventListener('storage',e=>{if(e.key===api.localKey||e.key===null)render(api.getLocal())})
 }
})();
