'use strict';
(async()=>{
 const L=window.CETPROLMS, {$,el,error,records}=L,D=window.CETPROData;
 let f,user=null,courses=[],enrollments=new Map(),mode='all',category='Todas',selected=null,current=null,lessons=[],done=new Set(),lessonIndex=0,authMode='login',busy=false,epoch=0,learningEpoch=0,ready=false,catalogReady=false,authReady=false,catalogError='',detailEpoch=0,wallets=null,chosenMethod='';
 L.brand();renderCatalog();
 const sessionName=()=>user?.displayName||user?.email||'';
 const authButtons=()=>{for(const id of ['account','registerAccount','heroRegister'])$(id).disabled=!ready||!authReady};
 function updateVerification(){const pending=!!user&&!user.emailVerified;$('authNotice').hidden=!pending;if(pending)$('verifyMessage').textContent='Confirma el correo '+(user.email||'de tu cuenta')+' para poder inscribirte en los cursos.';else $('verifyStatus').textContent=''}
 function syncSession(){
  $('userName').textContent=sessionName();$('account').textContent=user?'Cerrar sesión':'Iniciar sesión';
  $('registerAccount').hidden=!!user;$('heroRegister').hidden=!!user;$('navMine').hidden=!user;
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
 function handleRegisterHash(){if(location.hash.toLowerCase()==='#registro'&&ready&&authReady){if(!user)requestRegistration();else{history.replaceState(null,'',location.pathname+location.search);if(!user.emailVerified)$('authNotice').scrollIntoView({behavior:'smooth'});else L.notify('Ya tienes una sesión iniciada.')}}}
 window.addEventListener('hashchange',handleRegisterHash);
 function filter(){renderCatalog()}
 function setView(view){$('catalogView').hidden=view!=='catalog';$('learningView').hidden=view!=='learning'}
 function catalogView(which='all'){++learningEpoch;current=null;$('videoFrame').replaceChildren();mode=which;category='Todas';$('search').value='';setView('catalog');renderCatalog();window.scrollTo({top:0,behavior:'smooth'})}
 $('navCatalog').onclick=async()=>{catalogView();await loadCatalog();if(user)await loadEnrollments()};
 $('navMine').onclick=async()=>{catalogView('mine');await loadEnrollments();await loadCatalog()};
 $('backCatalog').onclick=()=>catalogView('mine');
 $('heroAction').onclick=()=>$('catalogHeading').scrollIntoView({behavior:'smooth'});
 $('search').oninput=filter;
 function renderCatalog(){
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
  const a=el('article','course-card'),photo=el('div','course-photo'),body=el('div','body'),meta=el('div','meta'),foot=el('div','card-bottom'),b=el('button','btn primary');
  photo.append(L.image(c),el('span','tag',c.category));meta.append(el('span','',c.level),el('span','','·'),el('span','',c.hours+' h referenciales'));
  const row=enrollments.get(c.id),active=row?.status==='active',p=L.priceAt(c);
  foot.append(L.priceNode(c));
  if(row&&row.status!=='canceled')foot.append(el('span','tag '+(active?'':'warning'),L.statusName(row.status)));
  b.textContent=active?'Continuar curso':row?.status==='awaiting'?'Completar pago':row?.status==='pending'?'Ver solicitud':'Ver curso';
  foot.append(b);b.onclick=()=>active?openLearning(c):showDetail(c);
  body.append(meta,el('h3','',c.title),el('p','',c.description),foot);a.append(photo,body);return a;
 }
 async function loadCatalog(){try{const s=await f.getDocsFromServer(f.query(f.collection(f.db,L.COURSES),f.where('status','==','published')));courses=records(s).sort((a,b)=>a.title.localeCompare(b.title));catalogReady=true;catalogError='';renderCatalog()}catch(e){catalogError=error(e);renderCatalog()}}
 async function loadEnrollments(){const ticket=++epoch;enrollments=new Map();if(!user){renderCatalog();return}try{const s=await f.getDocsFromServer(f.query(f.collection(f.db,L.ENROLLMENTS),f.where('uid','==',user.uid)));if(ticket!==epoch)return;enrollments=new Map(records(s).map(x=>[x.courseId,x]));renderCatalog()}catch(e){if(ticket===epoch)L.notify(error(e))}}
 function showAuth(which='login'){if(busy||!ready||!authReady||user)return;authMode=which;syncAuth();if(!$('authDialog').open)$('authDialog').showModal();(which==='register'?$('displayName'):$('email')).focus()}
 function syncAuth(){
  const register=authMode==='register',reset=authMode==='reset';$('authTitle').textContent=register?'Crea tu cuenta gratis':reset?'Recuperar contraseña':'Iniciar sesión';
  $('authIntro').textContent=register?'Abierta a estudiantes del CETPRO y a cualquier persona interesada en aprender.':reset?'Te enviaremos un enlace de recuperación.':'Accede a tus cursos y guarda tu progreso.';
  $('nameLabel').hidden=!register;$('displayName').required=register;$('confirmLabel').hidden=!register;$('confirmPassword').required=register;$('confirmPassword').value='';$('registerInfo').hidden=!register;$('passwordLabel').hidden=reset;$('password').required=!reset;$('password').autocomplete=register?'new-password':'current-password';$('authSubmit').textContent=register?'Crear mi cuenta':reset?'Enviar enlace':'Ingresar';
  $('toggleAuth').textContent=authMode==='login'?'Crear una cuenta gratis':'Ya tengo una cuenta · Iniciar sesión';$('forgot').hidden=reset;$('authError').textContent='';
 }
 $('toggleAuth').onclick=()=>showAuth(authMode==='login'?'register':'login');
 $('forgot').onclick=()=>showAuth('reset');
 $('closeAuth').onclick=()=>{if(!busy)$('authDialog').close()};
 $('authDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 $('authDialog').addEventListener('close',()=>{if(location.hash.toLowerCase()==='#registro')history.replaceState(null,'',location.pathname+location.search);$('password').value='';$('confirmPassword').value=''});
 $('closeCourse').onclick=()=>$('courseDialog').close();
 $('account').onclick=async()=>{if(!ready||!authReady||busy)return;if(user){try{await f.signOut(f.auth);L.notify('Sesión cerrada.')}catch(e){L.notify(error(e))}}else showAuth()};
 $('authForm').onsubmit=async e=>{
  e.preventDefault();if(busy||!ready||!authReady||user)return;busy=true;const authControls=['authSubmit','toggleAuth','forgot','closeAuth'];authControls.forEach(id=>$(id).disabled=true);$('authError').textContent='';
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
  }catch(e){$('authError').textContent=error(e)}finally{busy=false;authControls.forEach(id=>$(id).disabled=false)}
 };
 function showDetail(c){
  selected=c;const ticket=++detailEpoch;wallets=null;chosenMethod='';const row=enrollments.get(c.id),p=L.priceAt(c),b=$('enroll');
  $('detailTitle').textContent=c.title;$('detailStatus').textContent='';const body=$('detailBody');body.replaceChildren(L.image(c,'preview-img'),el('p','',c.description),el('p','subtle',c.category+' · '+c.level+' · '+c.hours+' h referenciales'));if(!['awaiting','pending','active','revoked'].includes(row?.status))body.append(L.priceNode(c));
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
 async function openLearning(c){
  if(!user||enrollments.get(c.id)?.status!=='active'){showDetail(c);return}
  const ticket=++learningEpoch,uid=user.uid;current=c;lessons=[];done=new Set();lessonIndex=0;setView('learning');$('learningShell').hidden=true;$('videoFrame').replaceChildren();L.showStatus('learningStatus','Cargando las lecciones…');window.scrollTo({top:0,behavior:'smooth'});
  try{
   const [lessonRecords,progressRecords]=await Promise.all([f.getDocsFromServer(f.collection(f.db,L.COURSES,c.id,'lessons')),f.getDocsFromServer(f.collection(f.db,L.ENROLLMENTS,L.enrollmentId(uid,c.id),'progress'))]);
   if(ticket!==learningEpoch||user?.uid!==uid)return;
   lessons=L.orderLessons(records(lessonRecords));done=new Set(records(progressRecords).map(x=>x.id));lessonIndex=Math.max(0,lessons.findIndex(l=>!done.has(l.id)));
   $('learnTitle').textContent=c.title;$('learnCategory').textContent=c.category;$('learnDescription').textContent=c.description;$('learningShell').hidden=false;L.showStatus('learningStatus','');drawLessons();drawLesson();
  }catch(e){if(ticket===learningEpoch)L.showStatus('learningStatus',error(e),true)}
 }
 function drawLessons(){
  const completed=lessons.filter(l=>done.has(l.id)).length,pct=lessons.length?Math.round(completed/lessons.length*100):0;
  $('learnPercent').textContent=pct+'%';$('learnProgress').value=pct;$('learnCount').textContent=completed+' de '+lessons.length+' lecciones completadas';
  const list=$('lessonList');list.replaceChildren();let group=null;
  for(const [i,l] of lessons.entries()){if(l.module!==group){group=l.module;list.append(el('div','lesson-group',group||'Lecciones'))}const b=el('button','lesson-item'+(i===lessonIndex?' active':''));b.setAttribute('aria-current',i===lessonIndex?'step':'false');b.append(el('span','completion'+(done.has(l.id)?' done':''),done.has(l.id)?'✓':String(i+1)),el('span','',l.title));b.onclick=()=>{lessonIndex=i;drawLessons();drawLesson()};list.append(b)}
  if(!lessons.length)list.append(el('p','empty','Aún no se han agregado lecciones.'));
 }
 function drawLesson(){
  const l=lessons[lessonIndex];$('lessonEmpty').hidden=!!l;$('lessonContent').hidden=!l;$('videoFrame').replaceChildren();if(!l)return;
  $('lessonModule').textContent=l.module||'Lección';$('lessonTitle').textContent=l.title;$('lessonBody').textContent=l.body||'';const v=L.youtube(l.videoUrl);
  if(v){const frame=el('iframe');frame.title='Video: '+l.title;frame.src='https://www.youtube-nocookie.com/embed/'+v;frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';$('videoFrame').append(frame)}
  const m=L.url(l.materialUrl);$('materialLink').hidden=!m;if(m)$('materialLink').href=m;else $('materialLink').removeAttribute('href');
  $('prevLesson').disabled=lessonIndex===0;$('nextLesson').disabled=lessonIndex===lessons.length-1;$('completeLesson').disabled=busy;$('completeLesson').textContent=done.has(l.id)?'Desmarcar completada':'Marcar como completada';
 }
 $('prevLesson').onclick=()=>{if(lessonIndex>0){lessonIndex--;drawLessons();drawLesson()}};
 $('nextLesson').onclick=()=>{if(lessonIndex<lessons.length-1){lessonIndex++;drawLessons();drawLesson()}};
 $('completeLesson').onclick=async()=>{
  if(busy||!user||!current||!lessons[lessonIndex])return;const uid=user.uid,c=current.id,id=lessons[lessonIndex].id,ticket=learningEpoch;busy=true;$('completeLesson').disabled=true;
  try{const ref=L.progressRef(f,uid,c,id);if(done.has(id)){await f.deleteDoc(ref);if(ticket===learningEpoch)done.delete(id)}else{await f.setDoc(ref,{completedAt:f.serverTimestamp()});if(ticket===learningEpoch)done.add(id)}if(ticket===learningEpoch)drawLessons()}catch(e){L.notify(error(e))}finally{busy=false;if(ticket===learningEpoch){$('completeLesson').disabled=false;$('completeLesson').textContent=done.has(lessons[lessonIndex]?.id)?'Desmarcar completada':'Marcar como completada'}}
 };
 try{
  f=await D.firebase();await D.ensureAdminIsolation();ready=true;f.auth.languageCode='es';
  f.onAuthStateChanged(f.auth,async u=>{const changed=user?.uid!==u?.uid;user=u;authReady=true;syncSession();handleRegisterHash();if(changed&&current)catalogView();await loadEnrollments();if(selected&&$('courseDialog').open)showDetail(selected);});
  await loadCatalog();
 }catch(e){ready=false;authButtons();catalogError=error(e);renderCatalog()}
})();
