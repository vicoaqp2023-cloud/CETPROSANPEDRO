'use strict';
(async()=>{
 const L=window.CETPROLMS, {$,el,error,records}=L,D=window.CETPROData,E=window.CETPROEval,P=window.CETPROPractice,R=window.CETPROResume,V=window.CETPROReviews;
 let f,user=null,courses=[],enrollments=new Map(),mode='all',category='Todas',selected=null,current=null,lessons=[],done=new Set(),lessonIndex=0,authMode='login',busy=false,epoch=0,learningEpoch=0,ready=false,catalogReady=false,authReady=false,catalogError='',detailEpoch=0,wallets=null,chosenMethod='';
 const isCoursePage=location.pathname.endsWith('/curso.html'),routeId=isCoursePage?new URLSearchParams(location.search).get('id'):'';
 let resumeRequested=isCoursePage&&new URLSearchParams(location.search).get('continuar')==='1',lastPublicCourse=null,outlineEpoch=0,enrollmentLoading=false,examPlan=null,examState=E.emptyState(),lessonLoadEpoch=0,examView=null;
 L.brand();if(isCoursePage)setView('detail');renderCatalog();
 const sessionName=()=>user?.displayName||user?.email||'';
 const authButtons=()=>{for(const id of ['account','registerAccount','heroRegister'])$(id).disabled=!ready||!authReady};
 function updateVerification(){const pending=!!user&&!user.emailVerified;$('authNotice').hidden=!pending;if(pending)$('verifyMessage').textContent='Confirma el correo '+(user.email||'de tu cuenta')+' para poder inscribirte en los cursos.';else $('verifyStatus').textContent=''}
 function syncSession(){
  $('userName').textContent=sessionName();$('account').textContent=user?'Cerrar sesión':'Iniciar sesión';
  $('registerAccount').hidden=!!user;$('heroRegister').hidden=!!user;$('navMine').hidden=!user;$('navProfile').hidden=!user;$('navAcademic').hidden=!user;
  $('heroAction').classList.toggle('mint',!!user);$('heroAction').classList.toggle('hero-secondary',!user);
  authButtons();updateVerification();
 }
 function requestRegistration(){if(ready&&authReady&&!user)showAuth('register')}
 $('registerAccount').onclick=requestRegistration;$('heroRegister').onclick=requestRegistration;
 async function verificationAction(kind){
  const u=user;if(!u||busy)return;
  $('resendVerification').disabled=true;$('checkVerification').disabled=true;
  $('verifyStatus').textContent=kind==='send'?'Enviando correo…':'Comprobando verificación…';
  try{
   if(kind==='send'){await f.sendEmailVerification(u);if(user?.uid===u.uid)$('verifyStatus').textContent='Correo enviado. Revisa tu bandeja de entrada y spam.'}
   else{await u.reload();await u.getIdToken(true);if(user?.uid!==u.uid)return;if(u.emailVerified){updateVerification();L.notify('Correo verificado. Ya puedes inscribirte.')}else $('verifyStatus').textContent='Todavía no figura como verificado. Abre el enlace de tu correo y vuelve a comprobar.'}
  }catch(e){if(user?.uid===u.uid)$('verifyStatus').textContent=error(e)}finally{$('resendVerification').disabled=false;$('checkVerification').disabled=false}
 }
 $('resendVerification').onclick=()=>verificationAction('send');$('checkVerification').onclick=()=>verificationAction('check');
 function handleRegisterHash(){if(location.hash.toLowerCase()==='#ingresar'&&ready&&authReady){history.replaceState(null,'',location.pathname+location.search);if(!user)showAuth();return}if(location.hash.toLowerCase()==='#registro'&&ready&&authReady){if(!user)requestRegistration();else{history.replaceState(null,'',location.pathname+location.search);if(!user.emailVerified)$('authNotice').scrollIntoView({behavior:'smooth'});else L.notify('Ya tienes una sesión iniciada.')}}}
 window.addEventListener('hashchange',handleRegisterHash);
 function filter(){renderCatalog()}
 function setView(view){$('catalogView').hidden=view!=='catalog';$('learningView').hidden=view!=='learning';$('courseView').hidden=view!=='detail';if(view!=='detail'){const frame=$('publicPreview').querySelector('iframe');if(frame&&lastPublicCourse)renderPreview(lastPublicCourse)}}
 function catalogView(which='all'){++learningEpoch;current=null;$('videoFrame').replaceChildren();if(isCoursePage){V.invalidate($('publicReviews'));setView('detail');renderCoursePage();window.scrollTo({top:0,behavior:'smooth'});return}mode=which;category='Todas';$('search').value='';setView('catalog');renderCatalog();window.scrollTo({top:0,behavior:'smooth'})}
 $('navCatalog').onclick=async()=>{if(isCoursePage){location.href='aula.html';return}catalogView();await loadCatalog();if(user)await loadEnrollments()};
 $('navMine').onclick=async()=>{if(isCoursePage){location.href='aula.html#mis-cursos';return}catalogView('mine');await loadEnrollments();await loadCatalog()};
 $('backCatalog').onclick=()=>{if(isCoursePage&&location.hash==='#valoraciones'){history.replaceState(null,'',location.pathname+location.search);delete $('publicReviews').dataset.scrolled}catalogView('mine')};
 function goReviews(e){if(!isCoursePage)return;e.preventDefault();if(busy)return;if(examView&&$('examPanel').querySelector('form')&&!confirm('¿Salir sin enviar la evaluación o el trabajo?'))return;history.replaceState(null,'',L.courseHref(routeId)+'#valoraciones');++learningEpoch;current=null;examView=null;$('videoFrame').replaceChildren();const root=$('publicReviews');V.invalidate(root);delete root.dataset.scrolled;setView('detail');renderCoursePage();requestAnimationFrame(()=>root.scrollIntoView({block:'start'}))}
 $('learningRate').onclick=goReviews;
 $('heroAction').onclick=()=>$('catalogHeading').scrollIntoView({behavior:'smooth'});
 $('search').oninput=filter;
 function renderCatalog(){
  if(isCoursePage){renderCoursePage();return}
  $('catalogTitle').textContent=mode==='mine'?'Mis cursos':'Explora nuestros cursos';
  $('catalogDesc').textContent=mode==='mine'?'Retoma tus cursos y consulta el estado de tus inscripciones.':'Cursos cortos para aprender haciendo.';
  $('categories').replaceChildren(...['Todas',...L.categories].map(c=>{const b=el('button','pill'+(category===c?' active':''),c);b.setAttribute('aria-pressed',String(category===c));b.onclick=()=>{category=c;filter()};return b}));
  const q=$('search').value.trim().toLocaleLowerCase('es');
  const source=mode==='mine'?courses.filter(c=>{const r=enrollments.get(c.id);return r&&r.status!=='canceled'}):courses;
  const rows=source.filter(c=>(category==='Todas'||c.category===category)&&[c.title,c.description,c.category].join(' ').toLowerCase().includes(q));
  $('catalogCount').textContent=catalogReady?rows.length+' '+(rows.length===1?'curso':'cursos'):catalogError?'No disponible':'Cargando…';
  $('courseGrid').replaceChildren(...rows.map(card));
  if(catalogError)L.showStatus('catalogStatus',catalogError,true);else if(catalogReady)L.showStatus('catalogStatus',rows.length?'':mode==='mine'?'Todavía no tienes inscripciones disponibles. Explora el catálogo.':courses.length?'No encontramos cursos con esos filtros.':'Todavía no hay cursos publicados. El administrador puede crearlos desde el panel.');
 }
 function card(c){
  const a=el('article','course-card'),photo=el('a','course-photo'),body=el('div','body'),meta=el('div','meta'),foot=el('div','card-bottom'),b=el('a','btn primary');
  photo.href=L.courseHref(c.id);photo.setAttribute('aria-label','Ver curso: '+c.title);photo.append(L.image(c),el('span','tag',c.category));meta.append(el('span','',c.level),el('span','','·'),el('span','',c.hours+' h referenciales'));
  const row=enrollments.get(c.id),active=row?.status==='active',p=L.priceAt(c);
  foot.append(L.priceNode(c));
  if(row&&row.status!=='canceled')foot.append(el('span','tag '+(active?'':'warning'),L.statusName(row.status)));
  b.textContent=active?'Continuar curso':row?.status==='awaiting'?'Completar pago':row?.status==='pending'?'Ver solicitud':'Ver curso';
  b.href=active?L.resumeHref(c.id):L.courseHref(c.id);foot.append(b);
  const title=el('h3'),titleLink=el('a','course-title-link',c.title);titleLink.href=L.courseHref(c.id);title.append(titleLink);
  const rating=el('div','course-rating');rating.hidden=true;body.append(meta,title,rating,el('p','course-summary',c.description),foot);if(f)V.cardRating(f,c.id,rating);a.append(photo,body);return a;
 }
 async function loadCatalog(){try{if(isCoursePage){if(!routeId||!(/^[A-Za-z0-9_-]{1,120}$/).test(routeId))throw new Error('No se encontró este curso.');const s=await f.getDocFromServer(L.courseRef(f,routeId));if(!s.exists()||s.data().status!=='published')throw new Error('Este curso no está disponible.');courses=[{...s.data(),id:s.id}];catalogReady=true;catalogError='';renderCoursePage();return}const s=await f.getDocsFromServer(f.query(f.collection(f.db,L.COURSES),f.where('status','==','published')));courses=records(s).sort((a,b)=>a.title.localeCompare(b.title));catalogReady=true;catalogError='';renderCatalog()}catch(e){catalogError=isCoursePage&&e?.code==='permission-denied'?'Este curso no está disponible o no se ha publicado.':error(e);renderCatalog()}}
 async function loadEnrollments(){const ticket=++epoch;enrollments=new Map();enrollmentLoading=!!user;renderCatalog();if(!user)return;try{const s=await f.getDocsFromServer(f.query(f.collection(f.db,L.ENROLLMENTS),f.where('uid','==',user.uid)));if(ticket!==epoch)return;enrollments=new Map(records(s).map(x=>[x.courseId,x]))}catch(e){if(ticket===epoch)L.notify(error(e))}finally{if(ticket===epoch){enrollmentLoading=false;renderCatalog()}}}
 function renderPreview(c){
  const area=$('publicPreview'),v=L.youtube(c.introVideoUrl);area.replaceChildren();
  const img=L.image(c);area.append(img);
  if(v){const play=el('button','presentation-play');play.type='button';play.setAttribute('aria-label','Reproducir video de presentación');play.append(el('span','play-symbol','▶'),el('span','play-label','Ver presentación'));play.onclick=()=>{const iframe=el('iframe');iframe.title='Presentación del curso: '+c.title;iframe.src='https://www.youtube-nocookie.com/embed/'+v+'?autoplay=1';iframe.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';area.replaceChildren(iframe)};area.append(play);$('previewCaption').textContent=''}
  else $('previewCaption').textContent='Video de presentación próximamente.';
 }
 function renderInstructor(c){
  const area=$('instructorContent');area.replaceChildren();
  if(!L.safeText(c.instructorName).trim()){area.append(el('p','subtle','Docente por confirmar.'));return}
  const row=el('div','instructor-profile'),photo=el('div','instructor-photo'),name=el('div');
  const initial=(c.instructorName.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('')).toUpperCase();
  photo.textContent=initial;
  const source=L.url(c.instructorImageUrl);if(source){const img=el('img');img.alt='Foto de '+c.instructorName;img.referrerPolicy='no-referrer';img.onload=()=>photo.replaceChildren(img);img.src=source}
  name.append(el('h3','',c.instructorName));if(c.instructorRole)name.append(el('p','subtle',c.instructorRole));row.append(photo,name);area.append(row);if(c.instructorBio)area.append(el('p','profile-text instructor-bio',c.instructorBio))
 }
 async function loadPublicOutline(c){
  const token=++outlineEpoch,area=$('publicOutline');area.replaceChildren();$('outlineSummary').textContent='';$('toggleOutline').hidden=true;$('publicLessonCount').textContent='Temario';L.showStatus('outlineStatus','Cargando temario…');
  try{const snap=await f.getDocsFromServer(f.collection(f.db,L.COURSES,c.id,'syllabus'));if(token!==outlineEpoch)return;const rows=L.orderLessons(records(snap));if(!rows.length){L.showStatus('outlineStatus','El temario se publicará próximamente.');return}
  const groups=new Map();for(const row of rows){const k=row.module||'Lecciones';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row)}
  $('publicLessonCount').textContent=rows.length+(rows.length===1?' lección':' lecciones');
  const totalKnown=rows.every(x=>Number.isInteger(x.minutes)&&x.minutes>0);
  $('outlineSummary').textContent=groups.size+(groups.size===1?' módulo':' módulos')+' · '+rows.length+(rows.length===1?' lección':' lecciones')+(totalKnown?' · '+L.studyTime(rows.reduce((sum,x)=>sum+x.minutes,0))+' de estudio estimado':'');
  L.showStatus('outlineStatus','');
  for(const [name,items] of groups){const details=el('details','outline-module'),summary=el('summary'),head=el('div','outline-module-heading'),count=el('span','outline-module-count',items.length+(items.length===1?' lección':' lecciones'));const known=items.every(x=>Number.isInteger(x.minutes)&&x.minutes>0);if(known)count.textContent+=' · '+L.studyTime(items.reduce((n,x)=>n+x.minutes,0));head.append(el('strong','',name),count);summary.append(head,el('span','outline-chevron','⌄'));details.append(summary);details.open=area.children.length===0;const ul=el('ul','outline-items');for(const item of items){const li=el('li'),title=el('span','',item.title);title.prepend(el('span','outline-lock','▸ '));li.append(title);if(L.studyTime(item.minutes))li.append(el('small','',L.studyTime(item.minutes)));ul.append(li)}details.append(ul);area.append(details)}
  const all=[...area.querySelectorAll('details')],toggle=$('toggleOutline');toggle.hidden=false;const sync=()=>toggle.textContent=all.every(x=>x.open)?'Contraer módulos':'Expandir módulos';all.forEach(x=>x.addEventListener('toggle',sync));toggle.onclick=()=>{const open=!all.every(x=>x.open);all.forEach(x=>x.open=open);sync()};sync();
  }catch(e){if(token===outlineEpoch)L.showStatus('outlineStatus','El temario no está disponible todavía. El resto de la ficha sigue visible.',true)}
 }
 function renderCoursePage(){
  const c=courses[0];$('publicCourseShell').hidden=!c||!!catalogError;L.showStatus('publicCourseStatus',catalogError||(!c?'Cargando información del curso…':''),!!catalogError);if(!c||catalogError)return;
  if(lastPublicCourse!==c){lastPublicCourse=c;document.title=c.title+' | CETPRO Virtual';$('publicBreadcrumb').textContent=c.title;$('publicTitle').textContent=c.title;$('publicCategory').textContent=c.category;$('publicLevel').textContent='Nivel '+c.level.toLowerCase();$('publicHours').textContent=c.hours+' h';$('publicDescription').textContent=c.description;$('publicByline').hidden=!c.instructorName;$('publicByline').textContent=c.instructorName?'Docente: '+c.instructorName:'';const goals=L.safeText(c.objectives).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);$('publicOutcomesSection').hidden=!goals.length;$('publicOutcomes').replaceChildren(...goals.map(x=>el('li','',x)));$('publicRequirementsSection').hidden=!L.safeText(c.requirements).trim();$('publicRequirements').textContent=c.requirements||'';renderInstructor(c);renderPreview(c);loadPublicOutline(c)}
  const row=enrollments.get(c.id),b=$('publicEnroll'),p=L.priceAt(c);$('publicPrice').replaceChildren(L.priceNode(c));$('publicEnrollmentState').textContent=row&&row.status!=='canceled'?L.statusName(row.status):'';b.disabled=!ready||!authReady||enrollmentLoading||row?.status==='revoked';
  b.textContent=row?.status==='active'?'Continuar curso':row?.status==='awaiting'?'Completar pago':row?.status==='pending'?'Consultar solicitud':row?.status==='revoked'?'Acceso suspendido':p.cents===0?'Inscribirme gratis':'Inscribirme al curso';
  b.onclick=()=>row?.status==='active'?openLearning(c):showDetail(c);
  if(authReady)V.mount($('publicReviews'),c,user,row,()=>user?.uid,()=>showAuth());
  if(resumeRequested&&ready&&authReady&&!enrollmentLoading){resumeRequested=false;const u=new URL(location.href);u.searchParams.delete('continuar');history.replaceState(null,'',u.pathname+u.search+u.hash);if(row?.status==='active')openLearning(c);}
  if(location.hash==='#valoraciones'&&!$('courseView').hidden&&!$('publicReviews').dataset.scrolled){$('publicReviews').dataset.scrolled='1';requestAnimationFrame(()=>$('publicReviews').scrollIntoView({block:'start'}));}
  $('publicRegister').hidden=!!user;$('publicRegister').disabled=!ready||!authReady;$('publicRegister').onclick=requestRegistration;
  $('publicPaymentNote').textContent=p.cents>0?'Pago por Yape o Plin. El acceso se habilita después de verificar el abono.':'Inscripción gratuita con correo verificado.';
 }

 function showAuth(which='login'){if(busy||!ready||!authReady||user)return;authMode=which;syncAuth();if(!$('authDialog').open)$('authDialog').showModal();(which==='register'?$('displayName'):$('email')).focus()}
 function syncAuth(){
  const register=authMode==='register',reset=authMode==='reset';$('authTitle').textContent=register?'Crea tu cuenta gratis':reset?'Recuperar contraseña':'Iniciar sesión';
  $('authIntro').textContent=register?'Abierta a estudiantes del CETPRO y a cualquier persona interesada en aprender.':reset?'Te enviaremos un enlace de recuperación.':'Accede a tus cursos y guarda tu progreso.';
  $('nameLabel').hidden=!register;$('displayName').required=register;$('confirmLabel').hidden=!register;$('confirmPassword').required=register;$('confirmPassword').value='';$('registerInfo').hidden=!register;$('passwordLabel').hidden=reset;$('password').required=!reset;$('password').autocomplete=register?'new-password':'current-password';$('authSubmit').textContent=register?'Crear mi cuenta':reset?'Enviar enlace':'Ingresar';
  $('googleOption').hidden=reset;$('toggleAuth').textContent=authMode==='login'?'Crear una cuenta gratis':'Ya tengo una cuenta · Iniciar sesión';$('forgot').hidden=reset;$('authError').textContent='';
 }
 $('toggleAuth').onclick=()=>showAuth(authMode==='login'?'register':'login');
 $('forgot').onclick=()=>showAuth('reset');
 $('closeAuth').onclick=()=>{if(!busy)$('authDialog').close()};
 $('authDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 $('authDialog').addEventListener('close',()=>{if(location.hash.toLowerCase()==='#registro')history.replaceState(null,'',location.pathname+location.search);$('password').value='';$('confirmPassword').value=''});
 $('closeCourse').onclick=()=>$('courseDialog').close();
 $('account').onclick=async()=>{if(!ready||!authReady||busy)return;if(user){try{await f.signOut(f.auth);L.notify('Sesión cerrada.')}catch(e){L.notify(error(e))}}else showAuth()};
 const authControls=['authSubmit','toggleAuth','forgot','closeAuth','googleAuth'];
 function setAuthBusy(value){busy=value;authControls.forEach(id=>$(id).disabled=value);$('googleAuth').textContent='Continuar con Google'}
 const googleErrors={
  'auth/popup-closed-by-user':'Se cerró la ventana de Google. Puedes volver a intentarlo.',
  'auth/cancelled-popup-request':'Se canceló la solicitud. Inténtalo de nuevo.',
  'auth/popup-blocked':'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes o usa correo y contraseña.',
  'auth/unauthorized-domain':'Este dominio no está autorizado en Firebase. Comunícate con la administración del CETPRO.',
  'auth/operation-not-allowed':'El acceso con Google no está habilitado. Usa correo y contraseña o consulta con la administración.',
  'auth/operation-not-supported-in-this-environment':'Abre el aula en tu navegador habitual o ingresa con correo y contraseña.',
  'auth/account-exists-with-different-credential':'Este correo ya tiene una cuenta con otro método de acceso. Ingresa con tu método habitual o recupera tu contraseña.',
  'auth/network-request-failed':'No se pudo conectar con Google. Revisa tu conexión y vuelve a intentarlo.',
  'auth/web-storage-unsupported':'El navegador no permite guardar la sesión. Abre el aula en el navegador habitual o usa correo y contraseña.'
 };
 $('googleAuth').onclick=async()=>{
  if(busy||!ready||!authReady||user||authMode==='reset')return;
  setAuthBusy(true);$('authError').textContent='';
  try{
   const provider=new f.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
   const result=await f.signInWithPopup(f.auth,provider);
   user=result.user;syncSession();
   $('authDialog').close();
   if(selected&&$('courseDialog').open)showDetail(selected);
   L.notify('Sesión iniciada con Google.');
  }catch(e){$('authError').textContent=googleErrors[e?.code]||'No se pudo iniciar sesión con Google. Inténtalo nuevamente o usa correo y contraseña.'}
  finally{setAuthBusy(false)}
 };
 $('authForm').onsubmit=async e=>{
  e.preventDefault();if(busy||!ready||!authReady||user)return;setAuthBusy(true);$('authError').textContent='';
  const email=$('email').value.trim(),pwd=$('password').value;
  try{
   if(authMode==='reset'){await f.sendPasswordResetEmail(f.auth,email);$('authError').textContent='Si existe una cuenta con este correo, recibirás un enlace de recuperación.';return}
   if(authMode==='register'){
    const name=$('displayName').value.trim();if(!name)throw new Error('Ingresa tu nombre y apellidos.');if(pwd!==$('confirmPassword').value)throw new Error('Las contraseñas no coinciden.');
    const res=await f.createUserWithEmailAndPassword(f.auth,email,pwd);
    try{await f.updateProfile(res.user,{displayName:name})}catch(e){L.notify('Cuenta creada, pero no se pudo guardar el nombre de perfil.')}
    user=res.user;syncSession();
    try{await f.sendEmailVerification(res.user);$('verifyStatus').textContent='Te enviamos un enlace de verificación. Revisa tu bandeja de entrada y spam.';L.notify('Cuenta creada. Verifica tu correo.')}catch(e){$('verifyStatus').textContent='Cuenta creada. Pulsa Reenviar correo para solicitar la verificación.'}
   }else await f.signInWithEmailAndPassword(f.auth,email,pwd);
   $('authDialog').close();$('password').value='';
   if(selected&&$('courseDialog').open)showDetail(selected);
  }catch(e){$('authError').textContent=error(e)}finally{setAuthBusy(false)}
 };
 function showDetail(c){
  selected=c;const ticket=++detailEpoch;wallets=null;chosenMethod='';const row=enrollments.get(c.id),p=L.priceAt(c),b=$('enroll');
  $('detailTitle').textContent=c.title;$('detailStatus').textContent='';const body=$('detailBody');body.replaceChildren(el('p','subtle',c.category+' · '+c.level+' · '+c.hours+' h referenciales'));if(!['awaiting','pending','active','revoked'].includes(row?.status))body.append(L.priceNode(c));
  $('courseRegister').hidden=!!user;$('courseRegister').disabled=!ready||!authReady;$('cancelOrder').hidden=true;$('paymentArea').hidden=true;$('paymentArea').replaceChildren();b.disabled=!authReady||!ready;
  if(!$('courseDialog').open)$('courseDialog').showModal();
  if(!user){b.textContent='Iniciar sesión para inscribirme';return}
  if(row?.status==='active'){b.textContent='Continuar curso';return}
  if(row?.status==='revoked'){b.disabled=true;b.textContent='Inscripción suspendida';return}
  if(row?.status==='pending'){
   b.disabled=true;b.textContent='Pago pendiente de verificación';renderOrder(row);$('detailStatus').textContent='Tu solicitud ya fue enviada. El administrador verificará el pago antes de activar el acceso. Consulta Mis cursos o actualiza la página.';return;
  }
  if(row?.status==='awaiting'){
   b.textContent='Enviar operación para verificar';renderOrder(row);$('cancelOrder').hidden=false;return;
  }
  if(row?.status==='rejected')$('detailStatus').textContent='Orden observada: '+(row.reason||'Comunícate con el CETPRO antes de volver a pagar.');
  if(p.cents===0){b.textContent='Inscribirme gratis';return}
  b.textContent='Generar orden de pago';b.disabled=true;
  const area=$('paymentArea');area.hidden=false;area.append(el('p','subtle','Consultando los medios de pago…'));
  (async()=>{try{const snap=await f.getDocFromServer(L.paymentConfigRef(f)),w=L.walletConfig(snap.exists()?snap.data():{});if(ticket!==detailEpoch||selected?.id!==c.id||!$('courseDialog').open)return;wallets=w;area.replaceChildren();const options=['yape','plin'].filter(m=>L.validWallet(w[m]));
   if(!options.length){area.append(el('p','notice warning','Todavía no hay medios de pago habilitados para este curso.'));return}
   const label=el('label','field','Medio de pago'),select=el('select');select.setAttribute('aria-label','Medio de pago');options.forEach(m=>{const opt=new Option(L.walletName(m),m);select.append(opt)});chosenMethod=select.value;select.onchange=()=>chosenMethod=select.value;label.append(select);area.append(label,el('p','subtle','Primero genera la orden. Verás el importe exacto y el número receptor a utilizar.'));b.disabled=false;
  }catch(e){if(ticket===detailEpoch){area.textContent=error(e);b.disabled=true}}})();
 }
 function renderOrder(r){
  const area=$('paymentArea'),deadline=L.millis(r.createdAt)+86400000,expired=Date.now()>deadline;area.hidden=false;area.replaceChildren();
  const panel=el('div','order-box'),head=el('div','order-heading');head.append(el('span','tag wallet '+r.method,L.walletName(r.method)),el('strong','order-amount',L.money(r.amountCents)));panel.append(head);
  for(const [label,value] of [['Celular receptor',r.recipient],['Titular',r.recipientName],['Cotización válida hasta',L.peruDate(deadline)+' (Perú)']]){const item=el('div','review-line');item.append(el('small','',label),el('strong','',value));panel.append(item)}
  if(r.status==='pending'){const op=el('div','review-line');op.append(el('small','','Operación reportada'),el('strong','',r.operation));panel.append(op);area.append(panel);return}
  const instructions=expired?'La cotización venció. Si ya pagaste dentro del plazo, reporta la operación para revisión. Si no pagaste, cancela esta orden y genera una nueva.':'Realiza el pago desde tu aplicación Yape o Plin al número indicado. Comprueba el titular antes de pagar. No se cobra desde esta página.';
  panel.append(el('p',expired?'notice warning':'subtle',instructions));area.append(panel);
  const label=el('label','field','Número de operación'),input=el('input');input.id='paymentOperation';input.placeholder='Código de operación del comprobante';input.maxLength=40;input.autocomplete='off';input.setAttribute('aria-label','Número de operación');label.append(input);area.append(label,el('p','subtle','No ingreses contraseñas, códigos de verificación ni claves de tu aplicación de pago.'));
 }
 $('courseRegister').onclick=requestRegistration;
 async function verifyUser(u){
  await u.reload();await u.getIdToken(true);updateVerification();if(u.emailVerified)return true;
  const button=el('button','btn secondary small','Reenviar correo de verificación');button.onclick=async()=>{button.disabled=true;try{await f.sendEmailVerification(u);L.notify('Correo de verificación enviado.')}catch(e){L.notify(error(e))}finally{button.disabled=false}};
  $('detailStatus').textContent='Confirma tu correo electrónico antes de inscribirte. Luego vuelve a intentarlo.';$('detailStatus').append(document.createElement('br'),button);return false;
 }
 $('cancelOrder').onclick=async()=>{
  const c=selected,r=c&&enrollments.get(c.id);if(busy||!user||r?.status!=='awaiting')return;
  if(!confirm('Cancela solo si aún no has pagado. Si ya realizaste el pago, reporta el número de operación. ¿Cancelar esta orden?'))return;busy=true;$('cancelOrder').disabled=true;$('enroll').disabled=true;
  try{await f.updateDoc(L.enrollmentRef(f,user.uid,c.id),{status:'canceled',canceledAt:f.serverTimestamp()});await loadEnrollments();showDetail(c);L.notify('Orden cancelada. Puedes generar otra.')}catch(e){$('detailStatus').textContent=error(e)}finally{busy=false;$('cancelOrder').disabled=false;if(enrollments.get(c.id)?.status==='awaiting')$('enroll').disabled=false}
 };
 $('enroll').onclick=async()=>{
  if(busy||!selected||!ready||!authReady)return;const c=selected;
  if(!user){showAuth();return}
  const row=enrollments.get(c.id);
  if(row?.status==='active'){$('courseDialog').close();openLearning(c);return}
  if(['pending','revoked'].includes(row?.status))return;
  const operation=row?.status==='awaiting'?L.normalizeOperation($('paymentOperation')?.value):'';
  if(row?.status==='awaiting'&&!/^[A-Z0-9-]{4,40}$/.test(operation)){$('detailStatus').textContent='Ingresa un número de operación válido (4 a 40 letras, números o guiones).';return}
  busy=true;$('enroll').disabled=true;$('detailStatus').textContent='Comprobando cuenta…';let leaveDisabled=false;
  try{
   const u=user;if(!await verifyUser(u))return;
   const ref=L.enrollmentRef(f,u.uid,c.id);
   if(row?.status==='awaiting'){
    await f.updateDoc(ref,{status:'pending',operation,submittedAt:f.serverTimestamp()});await loadEnrollments();showDetail(c);L.notify('Operación enviada. El acceso se activará cuando verifiquen el pago.');leaveDisabled=true;return;
   }
   const freshSnap=await f.getDocFromServer(L.courseRef(f,c.id));if(!freshSnap.exists()||freshSnap.data().status!=='published')throw new Error('Este curso ya no está disponible.');
   const fresh={...freshSnap.data(),id:c.id},p=L.priceAt(fresh),prior=L.priceAt(c);
   if(p.cents!==prior.cents){courses=courses.map(x=>x.id===c.id?fresh:x);renderCatalog();showDetail(fresh);$('detailStatus').textContent='El precio cambió. Revisa el nuevo importe antes de continuar.';leaveDisabled=true;return}
   const base={uid:u.uid,courseId:c.id,name:(u.displayName||'Estudiante').slice(0,100),email:u.email,createdAt:f.serverTimestamp()};
   if(p.cents===0){await f.setDoc(ref,{...base,status:'active'});await loadEnrollments();$('courseDialog').close();L.notify('Inscripción realizada.');busy=false;await openLearning(fresh);return}
   if(!chosenMethod)throw new Error('Selecciona un medio de pago habilitado.');
   const snap=await f.getDocFromServer(L.paymentConfigRef(f)),w=L.walletConfig(snap.exists()?snap.data():{})[chosenMethod];
   if(!L.validWallet(w))throw new Error('El medio de pago ya no está disponible. Cierra y vuelve a abrir el curso.');
   await f.setDoc(ref,{...base,status:'awaiting',amountCents:p.cents,method:chosenMethod,recipient:w.number,recipientName:w.holder});
   await loadEnrollments();showDetail(fresh);L.notify('Orden creada. Revisa el importe y el titular antes de pagar.');leaveDisabled=true;
  }catch(e){$('detailStatus').textContent=e?.code==='permission-denied'?'No se pudo generar o actualizar la orden. Comprueba que las reglas estén actualizadas, que el precio y medio de pago sigan vigentes y vuelve a abrir el curso.':error(e)}
  finally{busy=false;if(!leaveDisabled)$('enroll').disabled=['pending','revoked'].includes(enrollments.get(c.id)?.status)||(!row&&L.priceAt(c).cents>0&&!chosenMethod&&!wallets)}
 };
 async function openLearning(c,preferred=null,summary=null){
  if(!user||enrollments.get(c.id)?.status!=='active'){showDetail(c);return}
  if(isCoursePage&&location.hash==='#valoraciones'){history.replaceState(null,'',location.pathname+location.search);delete $('publicReviews').dataset.scrolled}
  const ticket=++learningEpoch,uid=user.uid,eid=L.enrollmentId(uid,c.id);current=c;lessons=[];done=new Set();lessonIndex=0;examPlan=null;examState=E.emptyState();examView=null;setView('learning');$('learningShell').hidden=true;$('videoFrame').replaceChildren();$('examPanel').hidden=true;L.showStatus('learningStatus','Cargando las lecciones…');window.scrollTo({top:0,behavior:'smooth'});
  try{
   const [planSnap,progressRecords,activitySnap]=await Promise.all([f.getDocFromServer(E.planRef(f,c.id)),f.getDocsFromServer(f.collection(f.db,L.ENROLLMENTS,eid,'progress')),f.getDocFromServer(E.activityRef(f,eid)).catch(()=>null)]);
   if(ticket!==learningEpoch||user?.uid!==uid)return;
   const plan=E.data(planSnap);let data,state=E.emptyState();
   if(plan?.active){
    const [outline,stateSnap]=await Promise.all([f.getDocsFromServer(f.collection(f.db,L.COURSES,c.id,'syllabus')),f.getDocFromServer(E.stateRef(f,eid))]);
    const by=new Map(records(outline).map(l=>[l.id,l]));state=E.data(stateSnap)||E.emptyState();
    data=plan.modules.flatMap(m=>m.lessons.map(id=>{const l=by.get(id);if(!l)throw new Error('El temario de este curso requiere una actualización administrativa.');return {...l,mid:m.id}}));
   }else data=L.orderLessons(records(await f.getDocsFromServer(f.collection(f.db,L.COURSES,c.id,'lessons'))));
   if(ticket!==learningEpoch||user?.uid!==uid)return;
   examPlan=plan?.active?plan:null;examState=state;lessons=data;done=new Set(records(progressRecords).map(x=>x.id));
   const last=activitySnap&&E.data(activitySnap),target=R.choose({lessons,done,plan:examPlan,state:examState,lastId:last?.lessonId,preferred});
   lessonIndex=target.kind==='lesson'?target.index:-1;
   $('learningRate').href=L.courseHref(c.id)+'#valoraciones';$('learnTitle').textContent=c.title;$('learnCategory').textContent=c.category;$('learnDescription').textContent=c.description;$('learningShell').hidden=false;L.showStatus('learningStatus','');drawLessons();
   if(summary){showExamResult(summary);return}
   if(target.kind==='finished'){showCourseFinished();return}
   if(target.kind==='assessment'){showResumeAssessment(examPlan.modules.find(m=>m.id===target.mid));return}
   await drawLesson();if(ticket===learningEpoch&&['last','next','remaining'].includes(target.source)&&lessons[lessonIndex])L.notify('Retomaste: '+lessons[lessonIndex].title);
  }catch(e){if(ticket===learningEpoch)L.showStatus('learningStatus',e?.code==='permission-denied'?'No se pudo leer el avance de este curso. Verifica que estén publicadas las reglas de la versión 1.6 y que tu inscripción esté activa.':error(e),true)}
 }
 function canOpen(l){return !!l&&(!examPlan||E.unlocked(examPlan,examState,l.mid))}
 function canExam(m){return E.unlocked(examPlan,examState,m.id)&&!P.examPassed(examState,m.id)&&m.lessons.every(id=>done.has(id))&&E.remaining(examState.results[m.id])>0}
 function examLabel(m){
  const r=examState.results[m.id];if(P.examPassed(examState,m.id))return 'Examen aprobado · '+E.score(r?.bestScore);
  if(!E.unlocked(examPlan,examState,m.id))return 'Examen bloqueado';
  if(!m.lessons.every(id=>done.has(id)))return 'Examen · completa las lecciones';
  if(E.remaining(r)===0)return 'Examen · sin intentos disponibles';
  return (r?.attempts?'Reintentar examen':'Rendir examen')+' · '+E.remaining(r)+' intento(s)';
 }
 function drawLessons(){
  const completed=lessons.filter(l=>done.has(l.id)).length,pct=lessons.length?Math.round(completed/lessons.length*100):0;
  $('learnPercent').textContent=pct+'%';$('learnProgress').value=pct;$('learnCount').textContent=completed+' de '+lessons.length+' lecciones completadas';
  $('learnExamCount').hidden=!examPlan;if(examPlan)$('learnExamCount').textContent=examPlan.modules.filter(m=>examState.passed.includes(m.id)).length+' de '+examPlan.modules.length+' módulos aprobados';
  const list=$('lessonList');list.replaceChildren();let group=null;
  for(const [i,l] of lessons.entries()){
   if(l.module!==group){group=l.module;list.append(el('div','lesson-group',group||'Lecciones'))}
   const allowed=canOpen(l),b=el('button','lesson-item'+(i===lessonIndex&&!examView?' active':'')+(!allowed?' locked-lesson':''));b.setAttribute('aria-current',i===lessonIndex&&!examView?'step':'false');b.disabled=!allowed||busy;
   b.append(el('span','completion'+(done.has(l.id)&&allowed?' done':''),!allowed?'🔒':done.has(l.id)?'✓':String(i+1)),el('span','',l.title));b.onclick=()=>selectLesson(i);list.append(b);
   if(examPlan&&lessons[i+1]?.mid!==l.mid){const m=examPlan.modules.find(x=>x.id===l.mid),exam=el('button','exam-menu'+(examView===m.id?' selected':''),examLabel(m));exam.disabled=!canExam(m)||busy;exam.onclick=()=>startExam(m);list.append(exam);if(P.required(examPlan,m.id)){const practice=el('button','exam-menu practice-menu'+(examView==='practice:'+m.id?' selected':''),'Trabajo práctico · '+(E.unlocked(examPlan,examState,m.id)?(examState.passed.includes(m.id)&&!examState.results[m.id]?.practiceStatus?'Módulo aprobado':P.practiceLabel(examState.results[m.id])):'Bloqueado'));practice.disabled=!E.unlocked(examPlan,examState,m.id)||busy;practice.onclick=()=>startPractice(m);list.append(practice)}}
  }
  if(!lessons.length)list.append(el('p','empty','Aún no se han agregado lecciones.'));
 }
 function selectLesson(i){if(busy||!canOpen(lessons[i]))return;if(examView&&$('examPanel').querySelector('form')&&!confirm('¿Salir de la evaluación o trabajo sin enviarlo? Tus cambios no se guardarán.'))return;lessonIndex=i;examView=null;drawLessons();drawLesson()}
 function navButtons(){
  const l=lessons[lessonIndex],passed=!!examPlan&&(P.examPassed(examState,l?.mid)||['pending','approved'].includes(examState.results[l?.mid]?.practiceStatus));
  $('prevLesson').disabled=busy||lessonIndex<=0||!canOpen(lessons[lessonIndex-1]);$('nextLesson').disabled=busy||!canOpen(lessons[lessonIndex+1]);
  $('completeLesson').disabled=busy||!l||(passed&&done.has(l.id));$('completeLesson').textContent=done.has(l?.id)?(passed?'Completada · evaluación registrada':'Desmarcar completada'):'Marcar como completada';
 }
 async function drawLesson(){
  const l=lessons[lessonIndex],u=user,c=current,view=++lessonLoadEpoch,ticket=learningEpoch;
  $('examPanel').hidden=true;$('examPanel').replaceChildren();$('lessonEmpty').hidden=false;$('lessonEmpty').textContent=l?'Cargando lección…':'Selecciona una lección para empezar.';$('lessonContent').hidden=true;$('videoFrame').replaceChildren();if(!l||!canOpen(l)||!u||!c)return;
  try{
   let lesson=l;
   if(examPlan){const snap=await f.getDocFromServer(L.lessonRef(f,c.id,l.id));if(!snap.exists())throw new Error('La lección no está disponible.');lesson=snap.data()}
   if(ticket!==learningEpoch||view!==lessonLoadEpoch||user?.uid!==u.uid||examView)return;
   $('lessonEmpty').hidden=true;$('lessonContent').hidden=false;
   $('lessonModule').textContent=l.module||'Lección';$('lessonTitle').textContent=lesson.title;$('lessonBody').textContent=lesson.body||'';const v=L.youtube(lesson.videoUrl);
   if(v){const frame=el('iframe');frame.title='Video: '+lesson.title;frame.src='https://www.youtube-nocookie.com/embed/'+v;frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';$('videoFrame').append(frame)}
   const m=L.url(lesson.materialUrl);$('materialLink').hidden=!m;if(m)$('materialLink').href=m;else $('materialLink').removeAttribute('href');
   navButtons();
   f.setDoc(E.activityRef(f,L.enrollmentId(u.uid,c.id)),{lessonId:l.id,lastSeenAt:f.serverTimestamp()}).catch(()=>{if(ticket===learningEpoch&&view===lessonLoadEpoch)L.notify('No se pudo registrar la última lección visitada.')});
  }catch(e){if(ticket===learningEpoch&&view===lessonLoadEpoch)$('lessonEmpty').textContent=error(e)}
 }
 $('prevLesson').onclick=()=>selectLesson(lessonIndex-1);$('nextLesson').onclick=()=>selectLesson(lessonIndex+1);
 $('completeLesson').onclick=async()=>{
  if(busy||!user||!current||examView||!canOpen(lessons[lessonIndex]))return;const uid=user.uid,c=current.id,l=lessons[lessonIndex],id=l.id,ticket=learningEpoch;busy=true;navButtons();drawLessons();
  try{const ref=L.progressRef(f,uid,c,id);if(done.has(id)){if(examPlan&&(P.examPassed(examState,l.mid)||['pending','approved'].includes(examState.results[l.mid]?.practiceStatus)))return;await f.deleteDoc(ref);if(ticket===learningEpoch)done.delete(id)}else{await f.setDoc(ref,{completedAt:f.serverTimestamp()});if(ticket===learningEpoch)done.add(id)}}
  catch(e){L.notify(error(e))}finally{busy=false;if(ticket===learningEpoch){drawLessons();navButtons();if(examPlan&&canExam(examPlan.modules.find(m=>m.id===l.mid)))L.notify('Ya puedes rendir el examen del módulo.')}}
 };
 function showExamPanel(mid){
  ++lessonLoadEpoch;examView=mid;lessonIndex=-1;$('lessonContent').hidden=true;$('lessonEmpty').hidden=true;$('videoFrame').replaceChildren();const panel=$('examPanel');panel.hidden=false;panel.replaceChildren();drawLessons();return panel
 }
 async function startPractice(m){
  if(!m||busy||!user||!current||!P.required(examPlan,m.id)||!E.unlocked(examPlan,examState,m.id))return;
  if(examView&&examView!=='practice:'+m.id&&$('examPanel').querySelector('form')&&!confirm('¿Salir de la evaluación o trabajo sin enviarlo?'))return;
  const u=user,c=current,ticket=learningEpoch,view='practice:'+m.id,panel=showExamPanel(view);const alive=()=>ticket===learningEpoch&&user?.uid===u.uid&&examView===view;
  panel.append(el('p','notice','Cargando trabajo práctico…'));busy=true;drawLessons();
  try{const d=await P.call(u,'mine',{cid:c.id,mid:m.id});if(!alive())return;P.student(panel,d,u,{cid:c.id,mid:m.id,alive,onReload:async()=>{if(!alive())return;await openLearning(c);if(user?.uid===u.uid&&current?.id===c.id)await startPractice(examPlan?.modules.find(x=>x.id===m.id))}})}
  catch(e){if(alive()){panel.replaceChildren(el('p','notice warning',error(e)));const retry=el('button','btn secondary','Reintentar');retry.onclick=()=>startPractice(m);panel.append(retry)}}finally{busy=false;if(ticket===learningEpoch)drawLessons()}
 }
 function showResumeAssessment(m){const p=showExamPanel('resume:'+m.id);p.append(el('div','eyebrow','CONTINÚA TU CURSO'),el('h2','',m.name),el('p','subtle','Ya completaste las lecciones de este módulo. Revisa lo que falta para continuar.'));const r=examState.results[m.id];if(!P.examPassed(examState,m.id)){const b=el('button','btn primary full',E.remaining(r)>0?'Rendir examen':'Sin intentos disponibles');b.disabled=!canExam(m);b.onclick=()=>startExam(m);p.append(b);if(!E.remaining(r))p.append(el('p','notice warning','Solicita otra oportunidad a la administración.'))}if(P.required(examPlan,m.id)){const b=el('button','btn secondary full','Trabajo práctico · '+P.practiceLabel(r));b.onclick=()=>startPractice(m);p.append(b)}const review=el('button','btn secondary','Repasar última lección del módulo');review.onclick=()=>selectLesson(lessons.findIndex(l=>l.id===m.lessons.at(-1)));p.append(review)}
 function showCourseFinished(){const p=showExamPanel('finished');p.append(el('div','eyebrow','CURSO COMPLETADO'),el('h2','','¡Todos los módulos aprobados!'),el('p','subtle','Has aprobado las evaluaciones del curso. Puedes repasar las lecciones desde el menú.'));const link=el('a','btn primary','Valorar este curso');link.href=L.courseHref(current.id)+'#valoraciones';link.onclick=goReviews;p.append(link)}
 async function startExam(m){
  if(busy||!user||!current||!canExam(m))return;if(examView&&$('examPanel').querySelector('form')&&!confirm('¿Salir de la evaluación o trabajo sin enviarlo?'))return;
  const u=user,c=current,ticket=learningEpoch,p=showExamPanel(m.id);p.append(el('p','notice','Cargando evaluación…'));busy=true;drawLessons();
  try{
   const d=await E.call(u,'take',{cid:c.id,mid:m.id});if(ticket!==learningEpoch||examView!==m.id)return;
   p.replaceChildren(el('div','eyebrow','EVALUACIÓN DEL MÓDULO'),el('h2','',m.name),el('p','subtle',d.questions.length+' preguntas · Nota mínima 14/20 · '+d.remaining+' intento(s) disponible(s)'));
   const form=el('form','exam-form');
   d.questions.forEach((q,i)=>{
    const group=el('fieldset','exam-question'),legend=el('legend','',(i+1)+'. '+q.prompt);group.append(legend);
    q.options.forEach((option,j)=>{const label=el('label','exam-option'),input=el('input');input.type='radio';input.name='q'+i;input.value=String(j);input.required=true;label.append(input,el('span','',option));group.append(label)});form.append(group)
   });
   const status=el('p','error'),submit=el('button','btn primary full','Enviar examen');status.setAttribute('role','alert');submit.type='submit';form.append(status,submit);p.append(form);
   form.onsubmit=async e=>{
    e.preventDefault();if(busy||ticket!==learningEpoch||examView!==m.id||!form.reportValidity())return;
    const fd=new FormData(form),answers=d.questions.map((_,i)=>Number(fd.get('q'+i)));if(!confirm('¿Enviar la evaluación? Se registrará este intento.'))return;busy=true;submit.disabled=true;form.querySelectorAll('input').forEach(i=>i.disabled=true);drawLessons();status.textContent='Calificando…';
    try{const result=await E.call(u,'submit',{cid:c.id,mid:m.id,attemptId:d.attemptId,revision:d.revision,answers});if(ticket!==learningEpoch)return;busy=false;await openLearning(c,null,{...result,mid:m.id})}
    catch(e){if(ticket===learningEpoch){status.textContent=error(e);submit.disabled=false;form.querySelectorAll('input').forEach(i=>i.disabled=false)}}
    finally{busy=false;if(ticket===learningEpoch)drawLessons()}
   };
  }catch(e){if(ticket===learningEpoch){p.replaceChildren(el('p','notice warning',error(e)));const retry=el('button','btn secondary','Volver a intentar');retry.onclick=()=>startExam(m);p.append(retry)}}
  finally{busy=false;if(ticket===learningEpoch)drawLessons()}
 }
 function showExamResult(result){
  const m=examPlan?.modules.find(x=>x.id===result.mid);if(!m)return;const p=showExamPanel(m.id);
  p.append(el('div','eyebrow','RESULTADO DE EVALUACIÓN'),el('h2','',m.name),el('div','grade-result '+(result.passed?'passed':'failed'),E.score(result.score)),el('h3','',result.passed?(examState.passed.includes(m.id)?'Módulo aprobado':'Examen aprobado · falta el trabajo práctico'):'Aún no alcanzas la nota mínima'),el('p','subtle',result.correct+' de '+result.total+' respuestas correctas · Nota mínima 14/20.'));
  if(result.passed&&!examState.passed.includes(m.id)){p.append(el('p','notice warning','El siguiente módulo se desbloqueará cuando el trabajo práctico esté aceptado por el docente.'));const work=el('button','btn primary','Consultar trabajo práctico');work.onclick=()=>startPractice(m);p.append(work)}
  else if(result.passed){const next=examPlan.modules[examPlan.modules.findIndex(x=>x.id===m.id)+1];if(next){p.append(el('p','','Se desbloqueó '+next.name+'.'));const b=el('button','btn primary','Continuar al siguiente módulo');b.onclick=()=>selectLesson(lessons.findIndex(l=>l.mid===next.id));p.append(b)}else{p.append(el('p','','Completaste los módulos y sus evaluaciones.'))}}
  else if(result.remaining>0){p.append(el('p','','Repasa el contenido. Te quedan '+result.remaining+' intento(s).'));const b=el('button','btn primary','Volver a rendir');b.onclick=()=>startExam(m);p.append(b)}
  else p.append(el('p','notice warning','Agotaste los intentos. Comunícate con la administración del CETPRO para solicitar otra oportunidad.'));
 }
 try{
  f=await D.firebase();await D.ensureAdminIsolation();ready=true;f.auth.languageCode='es';
  f.onAuthStateChanged(f.auth,async u=>{const changed=user?.uid!==u?.uid;user=u;authReady=true;syncSession();handleRegisterHash();if(changed&&current)catalogView();if(!isCoursePage&&u&&location.hash==='#mis-cursos'){mode='mine';history.replaceState(null,'',location.pathname+location.search)}await loadEnrollments();if(selected&&$('courseDialog').open)showDetail(selected);});
  await loadCatalog();
 }catch(e){ready=false;authButtons();catalogError=error(e);renderCatalog()}
})();
