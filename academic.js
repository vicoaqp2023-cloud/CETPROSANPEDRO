'use strict';
(async()=>{
 const L=window.CETPROLMS,E=window.CETPROEval,P=window.CETPROPractice,D=window.CETPROData,{$,el,records}=L;
 let f,user=null,ticket=0;
 L.brand();
 const loading=$('academicLoading'),page=$('academicPage'),login=$('academicLogin'),out=$('academicCourses'),stats=$('academicStats');
 const date=E.date;
 function tag(text,kind=''){return el('span','tag '+kind,text)}
 function progress(n,total){const p=el('progress');p.value=n;p.max=Math.max(1,total);p.setAttribute('aria-label','Lecciones completadas');return p}
 function metric(label,n,detail){const box=el('div','panel academic-stat');box.append(el('span','subtle',label),el('strong','',String(n)),el('small','subtle',detail));return box}
 const fallbackTitle=r=>r.courseTitle||'Curso inscrito';
 const courseLink=(cid,label,cls='primary')=>{const a=el('a','btn '+cls+' small',label);a.href=label==='Continuar curso'?L.resumeHref(cid):L.courseHref(cid);return a};
 function clear(){ticket++;out.replaceChildren();stats.replaceChildren();page.hidden=true;login.hidden=true;loading.hidden=false;loading.textContent='Cargando tu espacio de aprendizaje…';$('academicNotice').hidden=true}
 async function courseData(r){
  const item={r,course:null,plan:null,state:E.emptyState(),lessons:[],done:new Set(),activity:null,failed:false};
  try{
   const cs=await f.getDocFromServer(L.courseRef(f,r.courseId));if(!cs.exists())return item;
   item.course={...cs.data(),id:r.courseId};if(r.status!=='active'||item.course.status!=='published')return item;
   const [p,s,o,d,a]=await Promise.all([f.getDocFromServer(E.planRef(f,r.courseId)),f.getDocFromServer(E.stateRef(f,r.id)),f.getDocsFromServer(f.collection(f.db,L.COURSES,r.courseId,'syllabus')),f.getDocsFromServer(f.collection(f.db,L.ENROLLMENTS,r.id,'progress')),f.getDocFromServer(E.activityRef(f,r.id))]);
   const publicLessons=L.orderLessons(records(o));item.plan=E.data(p);item.state=E.data(s)||E.emptyState();item.activity=E.data(a);item.done=new Set(records(d).map(x=>x.id));item.lessons=publicLessons;
   if(item.plan?.active){const by=new Map(publicLessons.map(l=>[l.id,l]));item.lessons=item.plan.modules.flatMap(m=>m.lessons.map(id=>({...(by.get(id)||{title:'Lección',id,module:m.name}),mid:m.id})))}
   else if(!publicLessons.length){item.lessons=L.orderLessons(records(await f.getDocsFromServer(f.collection(f.db,L.COURSES,r.courseId,'lessons'))))}
  }catch(e){item.failed=true;item.error=L.error(e)}
  return item
 }
 function moduleCard(m,info){
  const {plan,state,done}=info,r=state.results?.[m.id]||{},passed=state.passed.includes(m.id),locked=!E.unlocked(plan,state,m.id),examOk=P.examPassed(state,m.id),count=m.lessons.filter(id=>done.has(id)).length,need=P.required(plan,m.id);
  const section=el('div','academic-module'),heading=el('div','academic-module-title');
  heading.append(el('strong','',m.name),tag(passed?'Aprobado':locked?'Bloqueado':count===0?'Por iniciar':'En progreso',passed?'':locked?'neutral':'warning'));section.append(heading);
  const data=el('div','academic-module-grid');
  const cell=(name,primary,secondary)=>{const box=el('div');box.append(el('small','subtle',name),el('strong','',primary));if(secondary)box.append(el('small','subtle',secondary));return box};
  data.append(cell('Lecciones',count+' / '+m.lessons.length),cell('Mejor examen',E.score(r.bestScore),examOk?'Examen aprobado':r.attempts?'Último: '+E.score(r.lastScore)+' · '+r.attempts+' intento(s)':'Sin examen'),cell('Trabajo práctico',need?E.score(r.practiceScore):'No exigido',need?(passed&&!r.practiceStatus?'Aprobación anterior':P.practiceLabel(r)):''));section.append(data);
  if(need&&r.practiceFeedback){const feed=el('div','academic-feedback');feed.append(el('small','','Observaciones del docente'),el('p','practice-text',r.practiceFeedback));if(r.practiceReviewedAt)feed.append(el('small','subtle',date(r.practiceReviewedAt)));section.append(feed)}
  return section
 }
 function renderCourse(info,u,n){
  const {r,course,plan,state,lessons,done,activity}=info,active=r.status==='active'&&course?.status==='published',evaluated=!!plan?.active;
  const card=el('article','panel academic-course'),head=el('div','academic-course-head'),text=el('div','academic-course-title'),title=el('h3','',course?.title||fallbackTitle(r));
  if(course)head.append(L.image(course,'academic-cover'));text.append(el('p','subtle',course?.category||'Curso virtual'),title,tag(L.statusName(r.status),r.status==='active'?'':'warning'));head.append(text);card.append(head);
  if(!active||info.failed){card.append(el('p','subtle',info.failed?'No se pudo consultar todo el avance. Pulsa Actualizar.':r.status==='active'?'El curso ya no está disponible.':'Los detalles académicos requieren acceso activo al curso.'));if(course?.status==='published')card.append(courseLink(r.courseId,'Ver curso','secondary'));return card}
  const completed=lessons.filter(l=>done.has(l.id)).length,total=lessons.length,percent=total?Math.round(completed/total*100):0,passed=evaluated?plan.modules.filter(m=>state.passed.includes(m.id)).length:0;
  const line=el('div','academic-course-progress'),pct=el('strong','',percent+'%');line.append(el('span','',completed+' de '+total+' lecciones completadas'),pct);card.append(line,progress(completed,total));
  if(evaluated){const meta=el('div','academic-course-meta');meta.append(el('span','',passed+' de '+plan.modules.length+' módulos aprobados'));if(plan.modules.length&&passed===plan.modules.length)meta.append(tag('Curso completado'));card.append(meta)}
  else card.append(el('p','subtle','Este curso no tiene un plan de evaluación por módulos activo.'));
  const last=lessons.find(l=>l.id===activity?.lessonId);
  if(last)card.append(el('p','subtle academic-last','Última lección abierta: '+last.title+' · '+date(activity.lastSeenAt)));
  const bar=el('div','academic-actions');bar.append(courseLink(r.courseId,evaluated&&plan.modules.every(m=>state.passed.includes(m.id))?'Repasar curso':'Continuar curso'));const rate=el('a','btn secondary small','Valorar curso');rate.href=L.courseHref(r.courseId)+'#valoraciones';bar.append(rate);card.append(bar);
  if(evaluated){
   const dd=el('details','academic-detail'),summary=el('summary','','Notas y avance por módulo');dd.append(summary);
   for(const m of plan.modules)dd.append(moduleCard(m,info));card.append(dd);
   if(n===0)dd.open=true;
   const history=el('details','academic-detail');history.append(el('summary','','Historial de exámenes'));const rows=el('div');history.append(rows);
   let loaded=false;history.ontoggle=async()=>{
    if(!history.open||loaded)return;loaded=true;rows.textContent='Consultando intentos…';
    try{const query=f.query(f.collection(f.db,L.ENROLLMENTS,r.id,'attempts'),f.orderBy('submittedAt','desc'),f.limit(30));const snap=await f.getDocsFromServer(query);if(user?.uid!==u.uid||!rows.isConnected)return;rows.replaceChildren();const items=records(snap);if(!items.length)rows.append(el('p','subtle','Todavía no tienes intentos registrados.'));else for(const a of items){const row=el('div','academic-history-row');row.append(el('span','',plan.modules.find(m=>m.id===a.mid)?.name||'Módulo'),el('strong','',E.score(a.score)),tag(a.passed?'Aprobado':'No aprobado',a.passed?'':'warning'),el('small','subtle',date(a.submittedAt)));rows.append(row)}if(items.length===30)rows.append(el('p','subtle','Se muestran los últimos 30 intentos.'))}
    catch(e){if(rows.isConnected){rows.textContent=L.error(e);loaded=false}}
   };card.append(history)
  }
  return card
 }
 async function load(){
  const u=user,t=++ticket;if(!u)return;
  $('academicRefresh').disabled=true;out.replaceChildren(el('p','notice','Consultando tus cursos…'));stats.replaceChildren();$('academicNotice').hidden=true;
  try{
   const snap=await f.getDocsFromServer(f.query(f.collection(f.db,L.ENROLLMENTS),f.where('uid','==',u.uid)));
   if(t!==ticket)return;
   const rows=records(snap).filter(x=>x.status!=='canceled').sort((a,b)=>(L.millis(b.createdAt)||0)-(L.millis(a.createdAt)||0));
   const data=[];for(let i=0;i<rows.length;i+=5){const group=await Promise.all(rows.slice(i,i+5).map(courseData));if(t!==ticket)return;data.push(...group)}
   const active=data.filter(x=>x.r.status==='active'),available=active.filter(x=>!x.failed&&x.course?.status==='published'),lessonCount=available.reduce((a,x)=>a+x.lessons.filter(l=>x.done.has(l.id)).length,0),moduleCount=available.reduce((a,x)=>a+(x.plan?.active?x.plan.modules.filter(m=>x.state.passed.includes(m.id)).length:0),0),pending=available.reduce((a,x)=>a+(x.plan?.modules||[]).filter(m=>P.required(x.plan,m.id)&&x.state.results?.[m.id]?.practiceStatus==='pending').length,0);
   stats.replaceChildren(metric('Cursos activos',active.length,'Inscripciones activadas'),metric('Lecciones completadas',lessonCount,'Cursos consultables'),metric('Módulos aprobados',moduleCount,'Evaluaciones registradas'),metric('Trabajos por revisar',pending,'Entregas pendientes'));
   const unavailable=active.length!==available.length;if(unavailable){$('academicNotice').hidden=false;$('academicNotice').textContent='Algunos cursos activos no se pudieron consultar. Los totales académicos solo incluyen los cursos disponibles.'}
   out.replaceChildren();
   if(!data.length){const p=el('div','panel academic-login');p.append(el('h3','','Aún no tienes inscripciones'),el('p','subtle','Explora los cursos y elige el que más te interese.'));const a=el('a','btn primary','Ver catálogo');a.href='aula.html';p.append(a);out.append(p)}
   else{let offset=0;const more=el('button','btn secondary','Mostrar más cursos');const append=()=>{more.remove();for(const [i,x] of data.slice(offset,offset+8).entries())out.append(renderCourse(x,u,offset+i));offset+=8;if(offset<data.length)out.append(more)};more.onclick=append;append()}
  }catch(e){if(t===ticket)out.replaceChildren(el('p','notice warning',L.error(e)))}
  finally{if(t===ticket)$('academicRefresh').disabled=false}
 }
 $('academicRefresh').onclick=load;
 $('academicLogout').onclick=async()=>{try{await f.signOut(f.auth)}catch(e){loading.hidden=false;loading.textContent=L.error(e)}};
 try{f=await D.firebase();await D.ensureAdminIsolation();f.onAuthStateChanged(f.auth,u=>{clear();user=u;$('academicLogout').hidden=!u;loading.hidden=true;login.hidden=!!u;if(u){$('academicName').textContent=u.displayName?'Hola, '+u.displayName:'Mi aprendizaje';page.hidden=false;load()}},e=>{clear();loading.textContent=L.error(e)})}catch(e){loading.textContent=L.error(e)}
})();
