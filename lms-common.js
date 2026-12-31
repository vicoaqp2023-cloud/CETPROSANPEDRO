'use strict';
window.CETPROLMS=(()=>{
 const COURSES='cetpro_lms_courses',ENROLLMENTS='cetpro_lms_enrollments',CONFIG='cetpro_lms_config',PAYMENT_REFS='cetpro_lms_payment_refs';
 const categories=['Informática','Peluquería y barbería','Corte y ensamblaje','Emprendimiento','Otros'];
 const $=id=>document.getElementById(id);
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
 const url=value=>window.CETPROData.normalizeMedia(value);
 const safeText=value=>typeof value==='string'?value:'';
 const orderLessons=arr=>arr.sort((a,b)=>(a.order-b.order)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 const enrollmentId=(uid,cid)=>uid+'__'+cid;
 const lessonRef=(f,cid,lid)=>f.doc(f.db,COURSES,cid,'lessons',lid);
 const outlineRef=(f,cid,lid)=>f.doc(f.db,COURSES,cid,'syllabus',lid);
 const publicLesson=(l,f)=>({module:l.module,title:l.title,order:l.order,minutes:Number.isInteger(l.minutes)&&l.minutes>0?l.minutes:null,updatedAt:f.serverTimestamp()});
 const courseHref=id=>'curso.html?id='+encodeURIComponent(id);
 const resumeHref=id=>courseHref(id)+'&continuar=1';
 const studyTime=n=>!Number.isInteger(n)||n<1?'':(n>=60?Math.floor(n/60)+' h'+(n%60?' '+n%60+' min':''):n+' min');

 const courseRef=(f,cid)=>f.doc(f.db,COURSES,cid);
 const enrollmentRef=(f,uid,cid)=>f.doc(f.db,ENROLLMENTS,enrollmentId(uid,cid));
 const progressRef=(f,uid,cid,lid)=>f.doc(f.db,ENROLLMENTS,enrollmentId(uid,cid),'progress',lid);
 const records=s=>s.docs.map(d=>({ ...d.data(),id:d.id }));
 const errors={
 'permission-denied':'Acceso denegado. Revisa que se hayan publicado las nuevas reglas del proyecto cetpro-san-pedro y que tu cuenta tenga permiso.',
 'auth/invalid-credential':'Correo o contraseña incorrectos.',
 'auth/email-already-in-use':'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.',
 'auth/weak-password':'Usa una contraseña más segura de al menos 6 caracteres.',
 'auth/invalid-email':'Ingresa un correo válido.',
 'auth/too-many-requests':'Demasiados intentos. Inténtalo más tarde.',
 'auth/network-request-failed':'No hay conexión con Firebase. Intenta nuevamente.',
 'auth/operation-not-allowed':'Habilita el inicio de sesión con correo y contraseña en Firebase Authentication.',
 'auth/unauthorized-domain':'Agrega el dominio actual a Authentication > Configuración > Dominios autorizados.'
 };
 const error=e=>errors[e?.code]||e?.message||'No se pudo completar la operación.';
 function youtube(value){if(!url(value))return '';try{const u=new URL(value),host=u.hostname.toLowerCase();let id='';if(host==='youtu.be')id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(host)){if(u.pathname==='/watch')id=u.searchParams.get('v');else if(/^\/(embed|shorts|live)\//.test(u.pathname))id=u.pathname.split('/')[2]}return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:''}catch{return ''}}
 const image=(course,cls)=>{const img=el('img',cls);img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.src=url(course.imageUrl)||'assets/hero.webp';img.onerror=()=>{img.onerror=null;img.src='assets/hero.webp'};return img};
 async function brand(){try{const data=await window.CETPROData.readCloud();const src=url(data.media.logo);if(!src)return;document.querySelectorAll('[data-logo]').forEach(box=>{const img=el('img');img.alt='';img.referrerPolicy='no-referrer';img.onload=()=>box.replaceChildren(img);img.src=src})}catch{}}
 const notify=(msg)=>{const box=$('toast');if(!box)return;box.textContent=msg;box.hidden=false;clearTimeout(notify.timer);notify.timer=setTimeout(()=>box.hidden=true,5000)};
 const showStatus=(id,msg,fail=false)=>{const n=$(id);n.hidden=!msg;n.textContent=msg;n.classList.toggle('error',!!fail)};
 const date=t=>t?.toDate?new Intl.DateTimeFormat('es-PE',{dateStyle:'medium'}).format(t.toDate()):'—';
 const money=cents=>'S/ '+(Number(cents||0)/100).toFixed(2);
 const walletName=m=>m==='yape'?'Yape':m==='plin'?'Plin':'—';
 const statuses={active:'Acceso activo',awaiting:'Por pagar',pending:'Pago por verificar',rejected:'Pago observado',canceled:'Orden cancelada',revoked:'Suspendido'};
 const statusName=s=>statuses[s]||'Sin inscripción';
 const priceAt=(c,now=Date.now())=>{
  const normal=Number.isInteger(c?.priceCents)?c.priceCents:0;
  const start=millis(c?.promoStart),end=millis(c?.promoEnd),promo=Number.isInteger(c?.promoCents)&&c.promoCents>0&&c.promoCents<normal&&start<=now&&now<end;
  return {normal,cents:promo?c.promoCents:normal,promo:!!promo,until:promo?end:null};
 };
 function millis(v){return v?.toMillis?v.toMillis():v instanceof Date?v.getTime():typeof v==='number'?v:NaN}
 const peruDate=v=>{const t=millis(v);return Number.isFinite(t)?new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Lima'}).format(t):'—'};
 const dateInput=v=>{const t=millis(v);return Number.isFinite(t)?new Date(t-5*60*60000).toISOString().slice(0,16):''};
 const parseLocal=v=>{if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v||''))return null;const d=new Date(v+'-05:00');return Number.isFinite(d.getTime())&&dateInput(d)===v?d:null};
 function cents(v){if(!/^\d{1,6}(?:\.\d{1,2})?$/.test(String(v||'')))throw new Error('Indica un importe válido en soles, con hasta dos decimales.');const n=Math.round(Number(v)*100);if(n<0||n>10000000)throw new Error('El importe está fuera del rango admitido.');return n}
 const paymentKey=r=>r.method+'__'+r.recipient+'__'+r.operation;
 const paymentConfigRef=f=>f.doc(f.db,CONFIG,'payments');
 const emptyWallet=()=>({enabled:false,number:'',holder:''});
 const walletConfig=raw=>({yape:{...emptyWallet(),...(raw?.yape||{})},plin:{...emptyWallet(),...(raw?.plin||{})}});
 const validWallet=w=>w?.enabled===true&&/^9\d{8}$/.test(w.number||'')&&typeof w.holder==='string'&&!!w.holder.trim();
 const normalizeOperation=v=>String(v||'').trim().toUpperCase().replace(/\s+/g,'');
 function priceNode(c,now=Date.now()){
  const p=priceAt(c,now),box=el('div','price-line');
  if(p.promo){box.append(el('del','price-old',money(p.normal)),el('strong','price-main',money(p.cents)),el('span','tag promo',Math.round((1-p.cents/p.normal)*100)>0?'-'+Math.round((1-p.cents/p.normal)*100)+'%':'Oferta'))}
  else box.append(el('strong','price-main',p.cents===0?'Gratis':money(p.cents)));
  if(p.promo)box.append(el('small','price-until','Oferta hasta '+peruDate(p.until)+' (Perú)'));
  return box
 }
 function courseData(form,f){const fd=new FormData(form);let obj=Object.fromEntries(fd);for(const k of ['title','description','imageUrl','category','level','status','introVideoUrl','objectives','requirements','instructorName','instructorRole','instructorImageUrl','instructorBio'])obj[k]=String(obj[k]||'').trim();obj.hours=Number(obj.hours);if(obj.imageUrl&&!url(obj.imageUrl))throw new Error('La imagen debe tener una URL HTTPS válida.');if(obj.imageUrl)obj.imageUrl=url(obj.imageUrl);
 if(obj.instructorImageUrl&&!url(obj.instructorImageUrl))throw new Error('La foto del docente debe tener una URL HTTPS válida.');
 if(obj.instructorImageUrl)obj.instructorImageUrl=url(obj.instructorImageUrl);
 if(obj.introVideoUrl&&!youtube(obj.introVideoUrl))throw new Error('Ingresa un enlace de YouTube válido para el video de presentación.');
 if(obj.introVideoUrl)obj.introVideoUrl=url(obj.introVideoUrl);
 const paid=obj.priceType==='paid',hasPromo=paid&&form.elements.promoEnabled?.checked===true;
 obj.priceCents=paid?cents(obj.priceSoles):0;
 if(paid&&obj.priceCents<=0)throw new Error('El precio de un curso de pago debe ser mayor a cero.');
 obj.promoCents=null;obj.promoStart=null;obj.promoEnd=null;
 if(hasPromo){const price=cents(obj.promoSoles),start=parseLocal(obj.promoStartLocal),end=parseLocal(obj.promoEndLocal);if(price<=0||price>=obj.priceCents)throw new Error('El precio promocional debe ser mayor a cero y menor al precio normal.');if(!start||!end||start>=end)throw new Error('Indica fechas válidas de promoción (hora peruana).');obj.promoCents=price;obj.promoStart=f.Timestamp.fromDate(start);obj.promoEnd=f.Timestamp.fromDate(end)}
 for(const key of ['priceType','priceSoles','promoEnabled','promoSoles','promoStartLocal','promoEndLocal'])delete obj[key];return obj}
 return {COURSES,ENROLLMENTS,CONFIG,PAYMENT_REFS,money,walletName,statusName,priceAt,millis,peruDate,dateInput,parseLocal,cents,paymentKey,paymentConfigRef,walletConfig,validWallet,normalizeOperation,priceNode,categories,$,el,url,safeText,orderLessons,enrollmentId,lessonRef,outlineRef,publicLesson,courseHref,resumeHref,studyTime,courseRef,enrollmentRef,progressRef,records,error,youtube,image,brand,notify,showStatus,date,courseData};
})();
