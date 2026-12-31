'use strict';
(async()=>{
 const L=window.CETPROLMS,{$,el,error,records}=L,D=window.CETPROData,E=window.CETPROEval,P=window.CETPROPractice;
 let f,user=null,authorized=false,courses=[],current=null,lessons=[],lessonEdit=null,tab='info',busy=false,epoch=0,adminEpoch=0,courseDirty=false,lessonDirty=false,examDirty=false,activePlan=false,examOverview=null,progressTicket=0;
 L.brand();
 for(const c of L.categories)$('courseCategory').append(new Option(c,c));
 const show=id=>{for(const k of ['loading','login','denied','admin'])$(k).hidden=k!==id};
 const notice=(s,failed=false)=>L.showStatus('adminNotice',s,failed);
 const canWrite=async()=>{if(!authorized||!user||!await D.checkAdmin(f.auth.currentUser))throw new Error('La cuenta ya no tiene permisos de administración.')};
 const guard=()=>!busy&&(!(courseDirty||lessonDirty||examDirty)||confirm('Hay cambios sin guardar. ¿Deseas descartarlos?'));
 async function run(fn,success){if(busy||!authorized)return;busy=true;notice('');const controls=[...document.querySelectorAll('#admin button,#logout')].map(b=>[b,b.disabled]);controls.forEach(([b])=>b.disabled=true);try{await canWrite();await fn();if(success)notice(success)}catch(e){notice(error(e),true)}finally{busy=false;controls.forEach(([b,d])=>{if(b.isConnected)b.disabled=d});setTabAvailability()}}
 function setTabAvailability(){document.querySelectorAll('[data-tab]').forEach(b=>b.disabled=busy||(b.dataset.tab!=='info'&&!current?.id));$('newLesson').disabled=busy||!current?.id||activePlan;$('syncOutline').disabled=busy||!current?.id}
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
 function closeEditor(){++epoch;current=null;courseDirty=false;lessonDirty=false;examDirty=false;activePlan=false;examOverview=null;$('editor').hidden=true;$('editorEmpty').hidden=false;drawCourses()}
 function selectCourse(c){++epoch;current=c;lessons=[];lessonEdit=null;courseDirty=false;lessonDirty=false;examDirty=false;activePlan=false;examOverview=null;$('editorEmpty').hidden=true;$('editor').hidden=false;$('lessonForm').hidden=true;$('editHeading').textContent=c?.id?'Editar curso':'Nuevo curso';$('courseForm').reset();setForm($('courseForm'),c||{hours:4,status:'draft'});fillPrice(c);preview();$('publicCourseLink').hidden=!c?.id||c?.status!=='published';if(c?.id)$('publicCourseLink').href=L.courseHref(c.id);drawCourses();switchTab('info');notice('')}
 function switchTab(t){tab=t;for(const key of ['info','lessons','students','exams','practices','reviews'])$(key+'Tab').hidden=key!==t;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));setTabAvailability();if(t==='lessons')loadLessons();if(t==='students')loadStudents();if(t==='exams')loadExams();if(t==='practices')loadPractices();if(t==='reviews')loadReviews()}
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(tab===b.dataset.tab)return;if(guard()){courseDirty=false;lessonDirty=false;examDirty=false;$('lessonForm').hidden=true;if(current){setForm($('courseForm'),current);fillPrice(current)}switchTab(b.dataset.tab)}});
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
 $('refreshPractices').onclick=()=>loadPractices();
 function loadReviews(){if(!current?.id||!authorized)return;const ticket=++epoch,cid=current.id,u=user;window.CETPROReviewAdmin.render($('reviewsAdmin'),u,cid,()=>ticket===epoch&&authorized&&tab==='reviews'&&current?.id===cid&&user?.uid===u.uid)}
 function loadPractices(){if(!current?.id||!authorized)return;const ticket=++epoch,cid=current.id,u=user;window.CETPROPracticeAdmin.render($('practiceAdmin'),u,cid,()=>ticket===epoch&&authorized&&tab==='practices'&&current?.id===cid&&user?.uid===u.uid)}
 async function loadLessons(){if(!current?.id)return;const ticket=++epoch,id=current.id,out=$('lessonsList');out.textContent='Cargando lecciones…';try{const [s,p]=await Promise.all([f.getDocsFromServer(f.collection(f.db,L.COURSES,id,'lessons')),f.getDocFromServer(E.planRef(f,id))]);if(ticket!==epoch||current?.id!==id||tab!=='lessons')return;activePlan=!!E.data(p)?.active;lessons=L.orderLessons(records(s));setTabAvailability();drawLessons()}catch(e){if(ticket===epoch)out.textContent=error(e)}}
 function drawLessons(){const list=$('lessonsList');list.replaceChildren();if(activePlan)list.append(el('p','notice','Evaluaciones activas: puedes actualizar el contenido de las lecciones, pero no agregar, eliminar, cambiar de módulo o reordenar.'));for(const l of lessons){const row=el('div','lesson-admin'),label=el('div'),actions=el('div','actions');label.append(el('strong','',l.order+'. '+l.title),el('small','',l.module+(L.studyTime(l.minutes)?' · '+L.studyTime(l.minutes):'')));const edit=el('button','btn secondary small','Editar'),del=el('button','btn danger small','Eliminar');edit.onclick=()=>{if(guard())editLesson(l)};del.onclick=()=>{if(!guard()||!confirm('¿Eliminar esta lección? El avance asociado dejará de contarse.'))return;run(async()=>{if(current.status==='published'&&lessons.length<=1)throw new Error('Archiva el curso antes de eliminar su última lección.');const batch=f.writeBatch(f.db);batch.delete(L.lessonRef(f,current.id,l.id));batch.delete(L.outlineRef(f,current.id,l.id));await batch.commit();lessonDirty=false;$('lessonForm').hidden=true;await loadLessons()},'Lección eliminada.')};actions.append(edit);if(!activePlan)actions.append(del);row.append(label,actions);list.append(row)}if(!lessons.length)list.append(el('p','empty','Agrega la primera lección de este curso.'))}
 function editLesson(l){lessonEdit=l?.id||null;lessonDirty=false;$('lessonForm').reset();setForm($('lessonForm'),l||{module:'Módulo 1',order:(lessons.at(-1)?.order||0)+1});$('lessonForm').elements.module.readOnly=activePlan;$('lessonForm').elements.order.readOnly=activePlan;$('lessonHeading').textContent=l?.id?'Editar lección':'Nueva lección';$('lessonForm').hidden=false;$('lessonForm').scrollIntoView({behavior:'smooth',block:'start'})}
 $('newLesson').onclick=()=>{if(!activePlan&&guard())editLesson()};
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
 const wrap=el('div','table-wrap'),table=el('table'),thead=el('thead'),head=el('tr');for(const title of ['Estudiante','Inscripción','Estado','Avance','Acción'])head.append(el('th','',title));thead.append(head);table.append(thead);const tbody=el('tbody');for(const r of rows.sort((a,b)=>a.name.localeCompare(b.name))){const tr=el('tr'),name=el('td');name.append(el('strong','',r.name),el('br'),el('small','',r.email),el('br'));const ficha=el('a','link','Ver ficha');ficha.href='admin-alumnos.html?uid='+encodeURIComponent(r.uid);name.append(ficha);const status=el('td');status.append(el('span','tag '+(r.status==='active'?'':'warning'),L.statusName(r.status)));const action=el('td');
 if(['active','revoked'].includes(r.status)){const b=el('button','btn secondary small',r.status==='active'?'Suspender':'Reactivar');b.onclick=()=>{if(!confirm(r.status==='active'?'¿Suspender esta inscripción?':'¿Reactivar esta inscripción?'))return;run(async()=>{await f.updateDoc(f.doc(f.db,L.ENROLLMENTS,r.id),{status:r.status==='active'?'revoked':'active'});await loadStudents()},'Inscripción actualizada.')};action.append(b)}
 else{const b=el('a','btn secondary small','Ver pagos');b.href='admin-pagos.html';action.append(b)}
 const progress=el('td'),view=el('button','btn secondary small','Ver avance');view.onclick=()=>showProgress(r,cid);progress.append(view);tr.append(name,el('td','',L.date(r.createdAt)),status,progress,action);tbody.append(tr)}table.append(tbody);wrap.append(table);out.append(el('p','status-line',rows.length+' inscripciones · '+rows.filter(r=>r.status==='active').length+' activas'),wrap);
 }catch(e){if(ticket===epoch)out.textContent=error(e)}}
 $('refreshStudents').onclick=loadStudents;
 // Administración de evaluaciones y seguimiento individual.
 async function loadExams(keep=null){
  if(!current?.id)return;const cid=current.id,ticket=++epoch,out=$('examAdmin');out.textContent='Cargando evaluaciones…';
  try{const overview=await E.call(user,'overview',{cid});if(ticket!==epoch||tab!=='exams'||current?.id!==cid)return;examOverview=overview;activePlan=overview.active;examDirty=false;drawExamAdmin(keep)}
  catch(e){if(ticket===epoch)out.replaceChildren(el('p','notice warning',error(e)))}
 }
 $('refreshExams').onclick=()=>{if(guard())loadExams()};
 function drawExamAdmin(keep){
  const out=$('examAdmin'),info=examOverview;out.replaceChildren();
  const readyCount=info.modules.filter(m=>m.questions.length>=5).length;
  out.append(el('p',info.active?'notice':'notice warning',info.active?'Evaluaciones activas. El orden de los módulos está protegido. Puedes actualizar las preguntas; las notas anteriores se conservan.':readyCount+' de '+info.modules.length+' exámenes configurados. El bloqueo se activa cuando todos los módulos tienen examen.'));
  const select=el('select'),label=el('label','field','Módulo del curso');for(const m of info.modules)select.append(new Option(m.name+' · '+(m.questions.length?m.questions.length+' preguntas':'Sin examen'),m.id));if(keep&&info.modules.some(m=>m.id===keep))select.value=keep;label.append(select);out.append(label);
  const zone=el('div');out.append(zone);
  let selected=select.value;
  const draw=()=>{const m=info.modules.find(x=>x.id===selected);if(m)editExam(m,zone)};
  select.onchange=()=>{if(busy||(examDirty&&!confirm('¿Descartar los cambios de este examen?'))){select.value=selected;return}selected=select.value;examDirty=false;draw()};
  draw();
  if(!info.active){
   const a=el('button','btn primary full','Activar evaluaciones y bloqueo por módulo');a.disabled=readyCount!==info.modules.length||!info.modules.length;
   a.onclick=()=>{if(examDirty){notice('Guarda primero los cambios del examen.',true);return}if(!confirm('¿Activar evaluaciones para todos los inscritos? Se conservarán sus lecciones completadas; deberán aprobar cada módulo con 14/20. Después de activar no podrás cambiar el orden o número de lecciones y módulos en este curso.'))return;run(async()=>{await E.call(user,'activate',{cid:current.id});await loadExams(selected)},'Evaluaciones activadas. Los estudiantes deben aprobar cada módulo.')};
   out.append(el('p','subtle','Antes de activar, comprueba todos los temarios. Los alumnos ya inscritos mantienen su avance, pero también deberán rendir las evaluaciones.'),a);
  }
 }
 const blankQuestion=()=>({prompt:'',options:['','','',''],correct:0});
 function editExam(m,zone){
  zone.replaceChildren();const form=el('form','exam-editor'),list=el('div','exam-question-list');
  const questions=m.questions.length?m.questions:Array.from({length:5},blankQuestion);
  function addQuestion(q){
   const box=el('fieldset','exam-question exam-admin-question'),legend=el('legend'),prompt=el('textarea');prompt.rows=2;prompt.required=true;prompt.maxLength=600;prompt.value=q.prompt;const pl=el('label','field','Enunciado');pl.append(prompt);box.append(legend,pl);
   q.options.forEach((v,i)=>{const label=el('label','field','Opción '+String.fromCharCode(65+i)),input=el('input');input.required=true;input.maxLength=250;input.value=v;input.className='exam-option-input';label.append(input);box.append(label)});
   const row=el('div','two-fields'),label=el('label','field','Respuesta correcta'),answer=el('select');answer.className='answer-select';for(let i=0;i<4;i++)answer.append(new Option(String.fromCharCode(65+i),String(i)));answer.value=String(q.correct);label.append(answer);const del=el('button','btn secondary small','Quitar pregunta');del.type='button';del.onclick=()=>{if(list.children.length<=5)return;box.remove();examDirty=true;renumber()};del.classList.add('remove-question');row.append(label,del);box.append(row);list.append(box);
  }
  function renumber(){const boxes=[...list.children];boxes.forEach((b,i)=>{b.querySelector('legend').textContent='Pregunta '+(i+1);b.querySelector('.remove-question').disabled=boxes.length<=5});add.disabled=boxes.length>=20}
  const add=el('button','btn secondary','Agregar pregunta');add.type='button';add.onclick=()=>{if(list.children.length<20){addQuestion(blankQuestion());examDirty=true;renumber()}};
  const save=el('button','btn primary','Guardar examen');save.type='submit';const actions=el('div','form-actions');actions.append(add,save);questions.forEach(addQuestion);form.append(el('p','subtle','5 a 20 preguntas, 4 alternativas por pregunta. Todas valen lo mismo. Las respuestas correctas permanecen privadas.'),list,actions);zone.append(form);renumber();
  const importLabel=el('label','field','Importar banco privado de preguntas (JSON, opcional)'),file=el('input');file.type='file';file.accept='.json,application/json';importLabel.append(file);const importZone=el('div');zone.prepend(importLabel,importZone);
  file.onchange=async()=>{importZone.replaceChildren();try{
   const chosen=file.files[0];if(!chosen)return;if(chosen.size>300000)throw new Error('El banco es demasiado grande.');
   const bank=JSON.parse(await chosen.text()),entries=bank.modules;if(!Array.isArray(entries)||!entries.length||entries.length>30)throw new Error('El archivo no tiene el formato de banco esperado.');
   const label=el('label','field','Elige las preguntas para '+m.name),pick=el('select');entries.forEach((entry,i)=>pick.append(new Option(String(entry.name||'Módulo '+(i+1)),String(i))));const known=entries.findIndex(e=>e.name===m.name);if(known>=0)pick.value=String(known);label.append(pick);const apply=el('button','btn secondary','Cargar preguntas en este examen');apply.type='button';
   apply.onclick=()=>{const qs=entries[Number(pick.value)]?.questions;if(!Array.isArray(qs)||qs.length<5||qs.length>20||qs.some(q=>typeof q.prompt!=='string'||q.prompt.length>600||!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>typeof o!=='string'||o.length>250)||!Number.isInteger(q.correct)||q.correct<0||q.correct>3)){notice('Formato de preguntas inválido.',true);return}if(!confirm('¿Cargar las preguntas del banco en el examen de '+m.name+'? Aún debes guardarlo.'))return;list.replaceChildren();qs.forEach(addQuestion);examDirty=true;renumber()};importZone.append(label,apply);
  }catch(e){notice(error(e),true)}};
  form.oninput=()=>examDirty=true;
  form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;const data=[...list.children].map(b=>({prompt:b.querySelector('textarea').value,options:[...b.querySelectorAll('.exam-option-input')].map(i=>i.value),correct:Number(b.querySelector('.answer-select').value)}));run(async()=>{await E.call(user,'saveExam',{cid:current.id,mid:m.id,questions:data});examDirty=false;await loadExams(m.id)},'Examen guardado.')};
 }
 $('closeProgress').onclick=()=>{$('studentProgressDialog').close()};
 $('studentProgressDialog').addEventListener('close',()=>{++progressTicket;$('studentProgressBody').replaceChildren()});
 async function showProgress(row,cid){
  if(!authorized||!user||current?.id!==cid)return;const ticket=++progressTicket,out=$('studentProgressBody'),dialog=$('studentProgressDialog');$('progressStudentName').textContent=row.name;out.textContent='Consultando avance…';if(!dialog.open)dialog.showModal();
  try{
   const [ls,ps,planSnap,stateSnap,activitySnap,attemptsSnap]=await Promise.all([
    f.getDocsFromServer(f.collection(f.db,L.COURSES,cid,'lessons')),f.getDocsFromServer(f.collection(f.db,L.ENROLLMENTS,row.id,'progress')),
    f.getDocFromServer(E.planRef(f,cid)),f.getDocFromServer(E.stateRef(f,row.id)),f.getDocFromServer(E.activityRef(f,row.id)),
    f.getDocsFromServer(f.query(f.collection(f.db,L.ENROLLMENTS,row.id,'attempts'),f.orderBy('submittedAt','desc'),f.limit(50)))]);
   if(ticket!==progressTicket||!dialog.open||!authorized)return;
   const all=L.orderLessons(records(ls)),completed=new Map(records(ps).map(x=>[x.id,x])),plan=E.data(planSnap),state=E.data(stateSnap)||E.emptyState(),activity=E.data(activitySnap),attempts=records(attemptsSnap);
   const count=all.filter(l=>completed.has(l.id)).length,pct=all.length?Math.round(100*count/all.length):0,by=new Map(all.map(l=>[l.id,l]));
   const progress=el('progress');progress.max=100;progress.value=pct;const cards=el('div','progress-stats');
   for(const [big,small] of [[pct+'%','Avance de lecciones'],[count+'/'+all.length,'Lecciones completadas'],[plan?.active?state.passed.length+'/'+plan.modules.length:'—','Módulos aprobados']]){const box=el('div','progress-stat');box.append(el('strong','',big),el('small','',small));cards.append(box)}
   out.replaceChildren(el('p','subtle',row.email+' · '+L.statusName(row.status)),cards,progress);
   const recent=el('div','notice');recent.append(el('strong','','Última lección abierta'),el('p','',activity?(by.get(activity.lessonId)?.title||'Lección no disponible')+' · '+E.date(activity.lastSeenAt):'No hay una visita registrada todavía.'));
   const recentCompletion=all.filter(l=>completed.has(l.id)).sort((a,b)=>(completed.get(b.id)?.completedAt?.toMillis()||0)-(completed.get(a.id)?.completedAt?.toMillis()||0))[0];
   if(recentCompletion)recent.append(el('small','','Última lección marcada: '+recentCompletion.title+' · '+E.date(completed.get(recentCompletion.id).completedAt)));
   out.append(recent,el('h3','','Detalle por módulo'));
   const groups=plan?.active?plan.modules:[...new Set(all.map(l=>l.module))].map(name=>({name,lessons:all.filter(l=>l.module===name).map(l=>l.id)}));
   for(const m of groups){const box=el('details','progress-module'),summary=el('summary'),n=m.lessons.filter(id=>completed.has(id)).length,passed=plan?.active&&state.passed.includes(m.id),r=state.results[m.id];summary.append(el('strong','',m.name),el('span','tag '+(passed?'':'neutral'),n+'/'+m.lessons.length+' lecciones'));box.append(summary);
    if(plan?.active){const grade=el('div','exam-progress-line');grade.append(el('strong','',passed?'Aprobado':!E.unlocked(plan,state,m.id)?'Bloqueado':P.examPassed(state,m.id)?'Examen aprobado · falta práctica':r?.attempts?'Pendiente de aprobar':'Sin evaluación'),el('span','','Mejor nota: '+E.score(r?.bestScore)+' · Última: '+E.score(r?.lastScore)+' · '+(r?.attempts||0)+' intento(s) · '+E.remaining(r)+' disponible(s)'));box.append(grade);if(P.required(plan,m.id))box.append(el('p','subtle','Trabajo práctico: '+(passed&&!r?.practiceStatus?'Aprobación anterior':P.practiceLabel(r))+' · Nota: '+E.score(r?.practiceScore)));
     if(row.status==='active'&&!P.examPassed(state,m.id)&&E.unlocked(plan,state,m.id)&&E.remaining(r)===0){const grant=el('button','btn secondary small','Habilitar 3 intentos más');grant.onclick=async()=>{if(!confirm('¿Dar tres nuevos intentos para '+m.name+'? Se conservarán las notas e intentos anteriores.'))return;grant.disabled=true;try{await E.call(user,'grant',{cid,uid:row.uid,mid:m.id});await showProgress(row,cid)}catch(e){L.notify(error(e));grant.disabled=false}};box.append(grant)}}
    for(const id of m.lessons){const l=by.get(id);if(!l)continue;const line=el('div','progress-lesson');line.append(el('span','',completed.has(id)?'✓':'○'),el('span','',l.title),el('small','',completed.has(id)?E.date(completed.get(id).completedAt):'Por completar'));box.append(line)}out.append(box)}
   if(plan?.active){out.append(el('h3','','Historial de evaluaciones (últimos 50 intentos)'));if(!attempts.length)out.append(el('p','empty','Aún no se han registrado exámenes.'));for(const a of attempts){const line=el('div','progress-lesson');line.append(el('span','tag '+(a.passed?'':'warning'),E.score(a.score)),el('span','',plan.modules.find(m=>m.id===a.mid)?.name||'Módulo'),el('small','',E.date(a.submittedAt)));out.append(line)}}
   out.append(el('p','subtle','El registro muestra las lecciones abiertas y las que el alumno marca como completadas; no mide tiempo real de reproducción ni garantiza que se haya visto el video.'));
  }catch(e){if(ticket===progressTicket)out.textContent=error(e)}
 }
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
  f.onAuthStateChanged(f.auth,async u=>{const ticket=++adminEpoch;++epoch;authorized=false;user=u;courses=[];if($('studentProgressDialog').open)$('studentProgressDialog').close();closeEditor();$('logout').hidden=!u;if(!u){show('login');return}show('loading');try{if(!await D.checkAdmin(u))throw new Error('Esta cuenta no está autorizada como administrador del CETPRO.');if(ticket!==adminEpoch)return;authorized=true;await loadCourses();if(ticket!==adminEpoch)return;show('admin');const route=new URLSearchParams(location.search).get('curso');if(route){const c=courses.find(x=>x.id===route);if(c){selectCourse(c);switchTab('students')}}}catch(e){if(ticket!==adminEpoch)return;authorized=false;$('deniedText').textContent=error(e);show('denied')}});
 }catch(e){$('loading').textContent=error(e);$('loading').classList.add('error')}
})();
