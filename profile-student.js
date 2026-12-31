'use strict';
(async()=>{
 const L=window.CETPROLMS,D=window.CETPROData,P=window.CETPROProfiles,{$,el}=L,form=$('profileForm');
 let f,user=null,data=null,photoAction='keep',photoSrc='',ticket=0,saving=false,dirty=false,photoTicket=0,photoLoading=false;
 L.brand();
 function message(text,error=false){L.showStatus('profileMessage',text,error)}
 function values(){return Object.fromEntries(P.fields.map(k=>[k,form.elements[k].value.trim()]))}
 function education(){
  const v=form.elements.education.value,current=v==='Secundaria en curso',school=!!v&&v!=='Otra situación';
  $('gradeField').hidden=!current;$('schoolField').hidden=!school;$('graduationField').hidden=!school||current;
  $('schoolLabel').textContent=current?'Colegio donde estudias':'Colegio donde culminaste secundaria';
  form.elements.documentNumber.inputMode=form.elements.documentType.value==='DNI'?'numeric':'text';
 }
 function updateCompletion(){const c=P.complete(values());$('completionPercent').textContent=c.percent+'%';$('completionBar').value=c.percent;$('completionText').textContent=c.filled+' de '+c.total+' datos recomendados';}
 function renderAvatar(){P.avatar($('editAvatar'),form.elements.name.value,photoSrc)}
 function fill(d){
  data=d;dirty=false;photoAction='keep';photoSrc=d.photo.src||'';
  for(const k of P.fields)form.elements[k].value=d.profile[k]||'';
  $('studentHeading').textContent=d.profile.name||d.account.name||'Mi perfil';$('studentEmail').textContent=d.account.email;$('profileAccountEmail').value=d.account.email;
  $('studentBadges').replaceChildren(P.badge(d.account.emailVerified?'Correo verificado':'Correo sin verificar',!d.account.emailVerified));
  if(d.account.providers.includes('google.com'))$('studentBadges').append(P.badge('Cuenta Google'));
  P.avatar($('studentAvatar'),d.profile.name,photoSrc);renderAvatar();$('googlePhoto').hidden=!d.photo.google;$('profileConsent').checked=d.noticeAccepted;
  $('profileSavedDate').textContent=d.updatedAt?'Última actualización: '+P.formatDate(d.updatedAt):'Tu ficha aún no ha sido guardada.';
  $('saveProfile').disabled=!d.account.emailVerified;
  $('photoHint').textContent='JPG, PNG o WebP. Se recorta y comprime automáticamente.';
  education();updateCompletion();
  if(!d.account.emailVerified)message('Verifica tu correo desde el aula virtual antes de guardar los datos. Puedes seguir consultando tu cuenta.',true);
  else message('');
 }
 async function load(showCourses=true){
  const t=++ticket,u=user;if(!u)return;
  $('profileLoading').hidden=false;$('profileLoading').textContent='Cargando tu perfil…';
  try{
   const d=await P.call(u,'mine');if(t!==ticket)return;
   fill(d);$('profilePage').hidden=false;$('profileLoading').hidden=true;
   if(showCourses)P.courseList(f,u,u.uid,$('myCourseList'),false,()=>t===ticket&&user?.uid===u.uid);
  }catch(e){if(t===ticket){$('profileLoading').textContent=L.error(e);$('profilePage').hidden=true;const b=el('button','btn secondary small','Reintentar');b.onclick=()=>load();$('profileLoading').append(document.createTextNode(' '),b)}}
 }
 form.addEventListener('input',e=>{dirty=true;education();updateCompletion();if(e.target===form.elements.name)renderAvatar()});
 $('uploadPhoto').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;const n=++photoTicket;photoLoading=true;$('saveProfile').disabled=true;
  try{const src=await P.compress(file);if(n!==photoTicket||!user)return;photoAction='upload';photoSrc=src;dirty=true;renderAvatar();$('photoHint').textContent='Foto preparada. Guarda tu perfil para conservarla.';message('')}
  catch(e){if(n===photoTicket)message(L.error(e),true)}finally{if(n===photoTicket){photoLoading=false;$('saveProfile').disabled=!data?.account.emailVerified}e.target.value=''}
 };
 $('googlePhoto').onclick=()=>{if(!data?.photo.google)return;++photoTicket;photoLoading=false;photoAction='google';photoSrc=data.photo.google;dirty=true;renderAvatar();$('saveProfile').disabled=!data.account.emailVerified;$('photoHint').textContent='Se usará tu foto de Google al guardar.'};
 $('removePhoto').onclick=()=>{++photoTicket;photoLoading=false;photoAction='none';photoSrc='';dirty=true;renderAvatar();$('saveProfile').disabled=!data?.account.emailVerified;$('photoHint').textContent='Se quitará la foto al guardar.'};
 $('reloadProfile').onclick=()=>{if(!dirty||confirm('¿Descartar los cambios de tu ficha?')){++photoTicket;photoLoading=false;load(true)}};
 form.onsubmit=async e=>{
  e.preventDefault();if(saving||photoLoading||!data||!user)return;
  const u=user,t=ticket,p=values();if(p.name.length<2){message('Ingresa tus nombres y apellidos.',true);return}
  if(p.documentType==='DNI'&&p.documentNumber&&!/^\d{8}$/.test(p.documentNumber)){message('El DNI debe tener 8 dígitos.',true);form.elements.documentNumber.focus();return}
  if(p.education!=='Secundaria en curso')p.grade='';else p.graduationYear='';
  if(!p.education||p.education==='Otra situación'){p.school='';p.graduationYear=''}
  saving=true;const controls=[...form.querySelectorAll('input,select,button')].map(x=>[x,x.disabled]);controls.forEach(([x])=>x.disabled=true);$('saveProfile').textContent='Guardando…';
  try{const result=await P.call(u,'save',{profile:p,revision:data.revision,accept:$('profileConsent').checked,photoAction,...(photoAction==='upload'?{photo:photoSrc}:{})});
   if(t!==ticket)return;fill(result);message('Tu perfil se guardó correctamente.');L.notify('Perfil actualizado.');
  }catch(e){if(t===ticket)message(L.error(e),true)}
  finally{saving=false;controls.forEach(([x,d])=>x.disabled=d);$('saveProfile').textContent='Guardar mi perfil';$('saveProfile').disabled=!data?.account.emailVerified}
 };
 $('profileLogout').onclick=async()=>{if(dirty&&!confirm('Hay cambios sin guardar. ¿Cerrar sesión?'))return;await f.signOut(f.auth)};
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 try{
  f=await D.firebase();await D.ensureAdminIsolation();
  f.onAuthStateChanged(f.auth,u=>{++ticket;++photoTicket;photoLoading=false;user=u;data=null;dirty=false;form.reset();photoSrc='';$('profilePage').hidden=true;$('profileLogin').hidden=!!u;$('profileLogout').hidden=!u;$('profileLoading').hidden=!u;if(u)load();else $('myCourseList').replaceChildren()});
 }catch(e){$('profileLoading').textContent=L.error(e)}
})();
