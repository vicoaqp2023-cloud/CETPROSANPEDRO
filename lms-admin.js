'use strict';
(async()=>{
 const L=window.CETPROLMS,{$,el,error,records}=L,D=window.CETPROData;
 let f,user=null,authorized=false,courses=[],current=null,lessons=[],lessonEdit=null,tab='info',busy=false,epoch=0,adminEpoch=0,courseDirty=false,lessonDirty=false;
 L.brand();
 for(const c of L.categories)$('courseCategory').append(new Option(c,c));
 const show=id=>{for(const k of ['loading','login','denied','admin'])$(k).hidden=k!==id};
 const notice=(s,failed=false)=>L.showStatus('adminNotice',s,failed);
 const canWrite=async()=>{if(!authorized||!user||!await D.checkAdmin(f.auth.currentUser))throw new Error('La cuenta ya no tiene permisos de administración.')};
 const guard=()=>!busy&&(!(courseDirty||lessonDirty)||confirm('Hay cambios sin guardar. ¿Deseas descartarlos?'));
 async function run(fn,success){if(busy||!authorized)return;busy=true;notice('');document.querySelectorAll('#admin button,#logout').forEach(b=>b.disabled=true);try{await canWrite();await fn();if(success)notice(success)}catch(e){notice(error(e),true)}finally{busy=false;document.querySelectorAll('#admin button,#logout').forEach(b=>b.disabled=false);setTabAvailability()}}
 function setTabAvailability(){document.querySelectorAll('[data-tab]').forEach(b=>b.disabled=busy||(b.dataset.tab!=='info'&&!current?.id));$('newLesson').disabled=busy||!current?.id;$('syncOutline').disabled=busy||!current?.id}
 const stateName=s=>s==='published'?'Publicado':s==='archived'?'Archivado':'Borrador';
 function drawCourses(){const q=$('courseSearch').value.trim().toLowerCase();const out=$('courseList');out.replaceChildren();for(const c of courses.filter(x=>x.title.toLowerCase().includes(q))){const b=el('button','admin-course'+(c.id===current?.id?' selected':''));b.append(el('strong','',c.title),el('small','',L.priceAt(c).cents===0?'Gratuito':L.money(L.priceAt(c).cents)),el('span','tag '+(c.status==='published'?'':c.status==='archived'?'neutral':'warning'),stateName(c.status)));b.onclick=()=>{if(guard())selectCourse(c)};out.append(b)}if(!out.children.length)out.append(el('p','empty','No hay cursos para mostrar.'))}
 $('courseSearch').oninput=drawCourses;
 async function loadCourses(){const s=await f.getDocsFromServer(f.collection(f.db,L.COURSES));courses=records(s).sort((a,b)=>a.title.localeCompare(b.title));drawCourses()}
 function setForm(form,obj){for(const [k,v] of Object.entries(obj))if(form.elements.namedItem(k))form.elements.namedItem(k).value=v??'';}
 function preview(){for(const [id,field] of [['imagePreview','imageUrl'],['instructorPreview','instructorImageUrl']]){const img=$(id),src=L.url($('courseForm').elements[field].value);img.hidden=!src;if(src){img.onerror=()=>img.hidden=true;img.onload=()=>img.hidden=false;if(img.getAttribute('src')!==src)img.src=src}else img.removeAttribute('src')}}
 function priceFields(){
  const paid=$('priceType').value==='paid',promo=paid&&$('promoEnabled').checked;
  $('priceSolesLabel').hidden=!paid;$('priceSoles').required=paid;$('priceSoles').disabled=!paid;$('promoToggle').hidden=!paid;$('promoFields').hidden=!promo;
  for(const id of ['promoSoles','promoStartLocal','promoEndLocal']){$(id).required=promo;$(id).disabled=!promo}
  $('pricingHint').textContent=paid?'El acceso se habilita solo después de verificar el pago en Yape o Plin.':'Los cursos gratuitos se activan inmediatamente al inscribirse.';
 }
 function fillPrice(c){$('priceType').value=(c?.priceCents||0)>0?'paid':'free';$('priceSoles').value=((c?.priceCents||0)/100).toFixed(2);$('promoEnabled').checked=Number.isInteger(c?.promoCents);$('promoSoles').value=c?.promoCents!=null?(c.promoCents/100).toFixed(2):'';$('promoStartLocal').value=L.dateInput(c?.promoStart);$('promoEndLocal').value=L.dateInput(c?.promoEnd);priceFields()}
 $('courseForm').oninput=()=>{courseDirty=true;preview();priceFields()};$('lessonForm').oninput=()=>lessonDirty=true;
 function closeEditor(){++epoch;current=null;courseDirty=false;lessonDirty=false;$('editor').hidden=true;$('editorEmpty').hidden=false;drawCourses()}
 function selectCourse(c){++epoch;current=c;lessons=[];lessonEdit=null;courseDirty=false;lessonDirty=false;$('editorEmpty').hidden=true;$('editor').hidden=false;$('lessonForm').hidden=true;$('editHeading').textContent=c?.id?'Editar curso':'Nuevo curso';$('courseForm').reset();setForm($('courseForm'),c||{hours:4,status:'draft'});fillPrice(c);preview();$('publicCourseLink').hidden=!c?.id||c?.status!=='published';if(c?.id)$('publicCourseLink').href=L.courseHref(c.id);drawCourses();switchTab('info');notice('')}
 function switchTab(t){tab=t;for(const key of ['info','lessons','students'])$(key+'Tab').hidden=key!==t;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));setTabAvailability();if(t==='lessons')loadLessons();if(t==='students')loadStudents()}
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(tab===b.dataset.tab)return;if(guard()){courseDirty=false;lessonDirty=false;$('lessonForm').hidden=true;if(current){setForm($('courseForm'),current);fillPrice(current)}switchTab(b.dataset.tab)}});
 $('newCourse').onclick=()=>{if(guard())selectCourse({title:'',description:'',category:'Informática',hours:4,level:'Inicial',status:'draft',imageUrl:''})};
 $('cancelCourse').onclick=()=>{if(guard())closeEditor()};
 $('courseForm').onsubmit=e=>{e.preventDefault();run(async()=>{
  const obj=L.courseData($('courseForm'),f);if(!obj.title||!obj.description||!Number.isInteger(obj.hours)||obj.hours<1||obj.hours>500)throw new Error('Completa los campos requeridos.');
  if(obj.status==='archived'&&current?.id){
   const s=await f.getDocsFromServer(f.query(f.collection(f.db,L.ENROLLMENTS),f.where('courseId','==',current.id)));
   if(records(s).some(r=>['pending','awaiting'].includes(r.status)))throw new Error('Resuelve primero las órdenes y pagos pendientes desde Gestión de pagos.');
  }
  if(obj.status==='published'){
   if(!current?.id)throw new Error('Primero guarda el borrador y agrega al menos una lección.');
   const s=await f.getDocsFromServer(f.collection(f.db,L.COURSES,current.id,'lessons'));if(s.empty)throw new Error('Agrega al menos una lección antes de publicar.');
   if(obj.priceCents>0){const cfg=await f.getDocFromServer(L.paymentConfigRef(f)),w=L.walletConfig(cfg.exists()?cfg.data():{});if(!L.validWallet(w.yape)&&!L.validWallet(w.plin))throw new Error('Configura y habilita Yape o Plin en Gestión de pagos antes de publicar un curso de pago.')}
  }
  const ref=current?.id?L.courseRef(f,current.id):f.doc(f.collection(f.db,L.COURSES));await f.setDoc(ref,{...obj,updatedAt:f.serverTimestamp()});courseDirty=false;
  try{if(current?.id)await syncPublicOutline(ref.id)}catch(e){await loadCourses();selectCourse(courses.find(c=>c.id===ref.id));throw new Error('Se guardó la ficha, pero no se sincronizó el temario. Publica las reglas 1.3 y pulsa Actualizar temario público. '+error(e))}
  await loadCourses();selectCourse(courses.find(c=>c.id===ref.id));
 },'Curso guardado correctamente.')};
 async function syncPublicOutline(cid){
  const [privateSnap,publicSnap]=await Promise.all([f.getDocsFromServer(f.collection(f.db,L.COURSES,cid,'lessons')),f.getDocsFromServer(f.collection(f.db,L.COURSES,cid,'syllabus'))]);
  const own=records(privateSnap),pub=new Map(records(publicSnap).map(x=>[x.id,x])),ops=[];
  for(const l of own){const prev=pub.get(l.id),fields=L.publicLesson(l,f);if(!prev||['module','title','order','minutes'].some(k=>prev[k]!==fields[k]))ops.push(['set',l.id,fields]);pub.delete(l.id)}
  for(const id of pub.keys())ops.push(['delete',id]);
  for(let i=0;i<ops.length;i+=6){const batch=f.writeBatch(f.db);for(const [kind,id,data] of ops.slice(i,i+6)){const ref=L.outlineRef(f,cid,id);if(kind==='set')batch.set(ref,data);else batch.delete(ref)}await batch.commit()}
 }
 $('syncOutline').onclick=()=>{if(!current?.id||!guard())return;run(async()=>{await syncPublicOutline(current.id);await loadLessons()},'Temario público actualizado. Solo se publican títulos, módulos, orden y duración.')};
 async function loadLessons(){if(!current?.id)return;const ticket=++epoch,id=current.id,out=$('lessonsList');out.textContent='Cargando lecciones…';try{const s=await f.getDocsFromServer(f.collection(f.db,L.COURSES,id,'lessons'));if(ticket!==epoch||current?.id!==id||tab!=='lessons')return;lessons=L.orderLessons(records(s));drawLessons()}catch(e){if(ticket===epoch)out.textContent=error(e)}}
 function drawLessons(){const list=$('lessonsList');list.replaceChildren();for(const l of lessons){const row=el('div','lesson-admin'),label=el('div'),actions=el('div','actions');label.append(el('strong','',l.order+'. '+l.title),el('small','',l.module+(L.studyTime(l.minutes)?' · '+L.studyTime(l.minutes):'')));const edit=el('button','btn secondary small','Editar'),del=el('button','btn danger small','Eliminar');edit.onclick=()=>{if(guard())editLesson(l)};del.onclick=()=>{if(!guard()||!confirm('¿Eliminar esta lección? El avance asociado dejará de contarse.'))return;run(async()=>{if(current.status==='published'&&lessons.length<=1)throw new Error('Archiva el curso antes de eliminar su última lección.');const batch=f.writeBatch(f.db);batch.delete(L.lessonRef(f,current.id,l.id));batch.delete(L.outlineRef(f,current.id,l.id));await batch.commit();lessonDirty=false;$('lessonForm').hidden=true;await loadLessons()},'Lección eliminada.')};actions.append(edit,del);row.append(label,actions);list.append(row)}if(!lessons.length)list.append(el('p','empty','Agrega la primera lección de este curso.'))}
 function editLesson(l){lessonEdit=l?.id||null;lessonDirty=false;$('lessonForm').reset();setForm($('lessonForm'),l||{module:'Módulo 1',order:(lessons.at(-1)?.order||0)+1});$('lessonHeading').textContent=l?.id?'Editar lección':'Nueva lección';$('lessonForm').hidden=false;$('lessonForm').scrollIntoView({behavior:'smooth',block:'start'})}
 $('newLesson').onclick=()=>{if(guard())editLesson()};
 $('cancelLesson').onclick=()=>{if(guard()){$('lessonForm').hidden=true;lessonDirty=false}};
 $('lessonForm').onsubmit=e=>{e.preventDefault();run(async()=>{
  const fields=Object.fromEntries(new FormData($('lessonForm')));for(const k of ['module','title','body','videoUrl','materialUrl'])fields[k]=fields[k].trim();fields.order=Number(fields.order);fields.minutes=fields.minutes===''?null:Number(fields.minutes);if(fields.minutes!==null&&(!Number.isInteger(fields.minutes)||fields.minutes<1||fields.minutes>30000))throw new Error('La duración debe ser un número entero de minutos válido.');
  if(!fields.module||!fields.title||!fields.body||!Number.isInteger(fields.order))throw new Error('Completa todos los campos obligatorios.');
  if(fields.videoUrl&&!L.youtube(fields.videoUrl))throw new Error('Ingresa un enlace directo a un video válido de YouTube.');
  if(fields.materialUrl&&!L.url(fields.materialUrl))throw new Error('El material debe tener una URL HTTPS válida.');
  if(fields.videoUrl)fields.videoUrl=L.url(fields.videoUrl);if(fields.materialUrl)fields.materialUrl=L.url(fields.materialUrl);
  const ref=lessonEdit?L.lessonRef(f,current.id,lessonEdit):f.doc(f.collection(f.db,L.COURSES,current.id,'lessons'));
  const batch=f.writeBatch(f.db);batch.set(ref,{...fields,updatedAt:f.serverTimestamp()});batch.set(L.outlineRef(f,current.id,ref.id),L.publicLesson(fields,f));await batch.commit();lessonDirty=false;$('lessonForm').hidden=true;await loadLessons();
 },'Lección guardada.')};
 async function loadStudents(){if(!current?.id)return;const ticket=++epoch,cid=current.id,out=$('studentList');out.textContent='Cargando estudiantes…';try{const s=await f.getDocsFromServer(f.query(f.collection(f.db,L.ENROLLMENTS),f.where('courseId','==',cid)));if(ticket!==epoch||tab!=='students'||current?.id!==cid)return;const rows=records(s);out.replaceChildren();if(!rows.length){out.append(el('p','empty','Todavía no hay inscritos.'));return}
 const wrap=el('div','table-wrap'),table=el('table'),thead=el('thead'),head=el('tr');for(const title of ['Estudiante','Inscripción','Estado','Acción'])head.append(el('th','',title));thead.append(head);table.append(thead);const tbody=el('tbody');for(const r of rows.sort((a,b)=>a.name.localeCompare(b.name))){const tr=el('tr'),name=el('td');name.append(el('strong','',r.name),el('br'),el('small','',r.email));const status=el('td');status.append(el('span','tag '+(r.status==='active'?'':'warning'),L.statusName(r.status)));const action=el('td');
 if(['active','revoked'].includes(r.status)){const b=el('button','btn secondary small',r.status==='active'?'Suspender':'Reactivar');b.onclick=()=>{if(!confirm(r.status==='active'?'¿Suspender esta inscripción?':'¿Reactivar esta inscripción?'))return;run(async()=>{await f.updateDoc(f.doc(f.db,L.ENROLLMENTS,r.id),{status:r.status==='active'?'revoked':'active'});await loadStudents()},'Inscripción actualizada.')};action.append(b)}
 else{const b=el('a','btn secondary small','Ver pagos');b.href='admin-pagos.html';action.append(b)}
 tr.append(name,el('td','',L.date(r.createdAt)),status,action);tbody.append(tr)}table.append(tbody);wrap.append(table);out.append(el('p','status-line',rows.length+' inscripciones · '+rows.filter(r=>r.status==='active').length+' activas'),wrap);
 }catch(e){if(ticket===epoch)out.textContent=error(e)}}
 $('refreshStudents').onclick=loadStudents;
 $('seed').onclick=()=>{if(!guard()||!confirm('Se crearán cuatro cursos introductorios como borradores. Los cursos existentes no se modificarán. ¿Continuar?'))return;run(async()=>{
  let n=0;for(const c of window.CETPRO_SEED){
   const ref=L.courseRef(f,c.id),snap=await f.getDocFromServer(ref);if(snap.exists())continue;
   const {id,lessons,...fields}=c,batch=f.writeBatch(f.db);batch.set(ref,{...fields,imageUrl:'',status:'draft',updatedAt:f.serverTimestamp()});lessons.forEach((l,i)=>{const lid='leccion-'+(i+1),fields={module:l[0],title:l[1],body:l[2],order:i+1,videoUrl:'',materialUrl:'',minutes:null,updatedAt:f.serverTimestamp()};batch.set(L.lessonRef(f,id,lid),fields);batch.set(L.outlineRef(f,id,lid),L.publicLesson(fields,f))});await batch.commit();n++;
  }await loadCourses();closeEditor();notice(n?n+' cursos creados como borradores. Revisa sus contenidos antes de publicarlos.':'Los cursos de ejemplo ya existen.');
 })};
 $('loginForm').onsubmit=async e=>{e.preventDefault();$('loginBtn').disabled=true;$('loginError').textContent='';try{await f.signInWithEmailAndPassword(f.auth,$('email').value.trim(),$('password').value);$('password').value=''}catch(e){$('loginError').textContent=error(e)}finally{$('loginBtn').disabled=false}};
 async function logout(){if(!guard())return;try{await f.signOut(f.auth)}catch(e){L.notify(error(e))}}
 $('logout').onclick=logout;$('deniedLogout').onclick=logout;
 try{
  f=await D.firebase();await D.ensureAdminIsolation();f.auth.languageCode='es';
  f.onAuthStateChanged(f.auth,async u=>{const ticket=++adminEpoch;++epoch;authorized=false;user=u;courses=[];closeEditor();$('logout').hidden=!u;if(!u){show('login');return}show('loading');try{if(!await D.checkAdmin(u))throw new Error('Esta cuenta no está autorizada como administrador del CETPRO.');if(ticket!==adminEpoch)return;authorized=true;await loadCourses();if(ticket!==adminEpoch)return;show('admin')}catch(e){if(ticket!==adminEpoch)return;authorized=false;$('deniedText').textContent=error(e);show('denied')}});
 }catch(e){$('loading').textContent=error(e);$('loading').classList.add('error')}
})();
