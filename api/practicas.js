'use strict';
const {initializeApp,cert,getApps}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue,FieldPath}=require('firebase-admin/firestore');
const {randomUUID}=require('node:crypto');
const C=require('../server/evaluation-core.cjs'),P=require('../server/practice-core.cjs');
const PROJECT='cetpro-san-pedro';
function firebase(){
 const existing=getApps().find(a=>a.name==='cetpro-practicas');if(existing)return {auth:getAuth(existing),db:getFirestore(existing)};
 let key;try{key=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'');if(key.project_id!==PROJECT||!key.private_key||!key.client_email)throw Error()}catch{C.fail('Falta configurar la función privada de trabajos prácticos en Vercel.',503)}
 const app=initializeApp({credential:cert(key),projectId:PROJECT},'cetpro-practicas');return {auth:getAuth(app),db:getFirestore(app)}
}
const {value}=P,stamp=()=>FieldValue.serverTimestamp(),rows=s=>s.docs.map(d=>({...d.data(),id:d.id}));
const iso=t=>t?.toDate?t.toDate().toISOString():'';
const publicTask=s=>s?.enabled?{title:s.title,instructions:s.instructions,criteria:s.criteria,revision:s.revision}:null;
const publicSubmission=s=>s?{id:s.id,attempt:s.attempt,description:s.description,link:s.link,fileName:s.fileName||'',fileSize:s.fileSize||0,status:s.status,score:s.score??null,feedback:s.feedback||'',submittedAt:iso(s.submittedAt),reviewedAt:iso(s.reviewedAt),taskRevision:s.taskRevision,studentName:s.studentName,studentEmail:s.studentEmail}:null;
function adminOnly(s){if(value(s)?.active!==true)C.fail('No tienes permisos administrativos.',403)}
function enrollment(e,uid,cid,c){if(!e||e.uid!==uid||e.courseId!==cid||e.status!=='active'||c?.status!=='published')C.fail('No tienes acceso activo a este curso.',403)}
function assertModule(p,mid,s){if(!p?.active||!P.required(p,mid))C.fail('Trabajo práctico no habilitado.',409);const i=p.modules.findIndex(m=>m.id===mid);if(i<0)C.fail('Módulo no disponible.',404);if(!p.modules.slice(0,i).every(m=>s.passed.includes(m.id)))C.fail('Aprueba primero los módulos anteriores.',403);return p.modules[i]}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Método no permitido.'})}
 try{
  const bearer=req.headers.authorization||'';if(!bearer.startsWith('Bearer '))C.fail('Inicia sesión.',401);
  const {auth,db}=firebase();let claims;try{claims=await auth.verifyIdToken(bearer.slice(7),true)}catch{C.fail('Tu sesión no es válida.',401)}
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch{C.fail('Solicitud inválida.')}}
  if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>620000)C.fail('Solicitud inválida.');
  const cid=C.id(b.cid),action=b.action,course=db.collection('cetpro_lms_courses').doc(cid),planRef=course.collection('evaluation').doc('plan'),specs=course.collection('practiceSpecs'),admin=db.collection('cetpro_web_admins').doc(claims.uid);
  const forAdmin=['overview','saveTask','list','review','detail','adminDownload'].includes(action);
  if(forAdmin){
   const out=await db.runTransaction(async t=>{
    adminOnly(await t.get(admin));const cs=await t.get(course),p=value(await t.get(planRef));
    if(!cs.exists)C.fail('Curso no encontrado.',404);
    const courses=value(cs);
    if(action==='overview'){
     const modules=p?.active?p.modules:C.modulesFromLessons(rows(await t.get(course.collection('lessons')))),by=new Map(rows(await t.get(specs)).map(x=>[x.id,x]));
     return {active:!!p?.active,modules:modules.map(m=>({id:m.id,name:m.name,required:P.required(p,m.id),task:publicTask(by.get(m.id)),enabled:by.get(m.id)?.enabled===true}))}
    }
    const mid=C.id(b.mid),specRef=specs.doc(mid),spec=value(await t.get(specRef));
    if(action==='saveTask'){
     const modules=p?.active?p.modules:C.modulesFromLessons(rows(await t.get(course.collection('lessons'))));
     if(!modules.some(m=>m.id===mid))C.fail('Módulo no encontrado.',404);
     const task=P.task(b.task);
     if(p?.active&&P.required(p,mid)&&!task.enabled)C.fail('El trabajo ya es obligatorio. No puede retirarse sin alterar la evaluación del curso.',409);
     if(!task.enabled){t.set(specRef,{...task,updatedAt:stamp(),updatedBy:claims.uid});return {ok:true}}
     t.set(specRef,{...task,revision:randomUUID(),updatedAt:stamp(),updatedBy:claims.uid});
     if(p?.active&&!P.required(p,mid))t.set(planRef,{...p,requiredPractices:{...(p.requiredPractices||{}),[mid]:true}});
     return {ok:true}
    }
    if(!spec?.enabled)C.fail('Configura primero el trabajo práctico.',409);
    if(action==='list'){
     let q=specRef.collection('submissions').orderBy(FieldPath.documentId()).limit(41);
     if(b.cursor)q=q.startAfter(C.id(b.cursor));
     const list=rows(await t.get(q)),items=list.slice(0,40).map(x=>({uid:x.id,...publicSubmission({...x,id:x.submissionId})}));
     return {items,nextCursor:list.length>40?list[39].id:''}
    }
    const uid=C.id(b.uid),record=specRef.collection('submissions').doc(uid),old=value(await t.get(record));
    if(!old)C.fail('No se encontró una entrega.',404);
    const submissionId=C.id(b.submissionId||old.submissionId),versionRef=record.collection('attempts').doc(submissionId),version=value(await t.get(versionRef));
    if(!version)C.fail('Entrega no encontrada.',404);
    if(action==='detail'){
     const history=rows(await t.get(record.collection('attempts').orderBy('attempt','desc').limit(20))).map(x=>publicSubmission({...x,id:x.id}));
     return {task:publicTask(spec),current:publicSubmission({...old,id:old.submissionId}),history}
    }
    if(action==='adminDownload'){const file=value(await t.get(record.collection('files').doc(submissionId)));if(!file)C.fail('No hay PDF adjunto.',404);return {file}}
    if(action!=='review')C.fail('Acción no válida.');
    if(old.submissionId!==submissionId||old.status!=='pending')C.fail('La entrega ya cambió o fue revisada. Actualiza el listado.',409);
    const grade=P.grade(b),enrollRef=db.collection('cetpro_lms_enrollments').doc(uid+'__'+cid),stateRef=enrollRef.collection('evaluation').doc('state');
    const e=value(await t.get(enrollRef)),s=P.stateDefaults(value(await t.get(stateRef)));
    enrollment(e,uid,cid,courses);const m=assertModule(p,mid,s);
    const progress=await Promise.all(m.lessons.map(l=>t.get(enrollRef.collection('progress').doc(l))));
    P.readyModule(p,mid,s,new Set(progress.filter(x=>x.exists).map(x=>x.id)));
    const update={...grade,reviewedAt:stamp(),reviewedBy:claims.uid};
    t.set(record,{...old,...update});t.set(versionRef,{...version,...update});
    s.results[mid]={...(s.results[mid]||{}),practiceStatus:grade.status,practiceScore:grade.score,practiceFeedback:grade.feedback,practiceReviewedAt:stamp(),practiceAttempts:old.attempt};
    const modulePassed=P.markModule(p,s,mid);t.set(stateRef,s);
    return {ok:true,modulePassed}
   });
   return res.status(200).json(out)
  }
  if(!['mine','submit','download'].includes(action))C.fail('Acción no válida.');
  if(claims.email_verified!==true)C.fail('Verifica tu correo antes de entregar trabajos.',403);
  if(b.uid!==undefined)C.fail('No puedes acceder a trabajos de otra cuenta.',403);
  const uid=claims.uid,mid=C.id(b.mid),enrollRef=db.collection('cetpro_lms_enrollments').doc(uid+'__'+cid),stateRef=enrollRef.collection('evaluation').doc('state'),specRef=specs.doc(mid),record=specRef.collection('submissions').doc(uid);
  const out=await db.runTransaction(async t=>{
   const [cs,ps,es,ss,ts,rs]=await Promise.all([t.get(course),t.get(planRef),t.get(enrollRef),t.get(stateRef),t.get(specRef),t.get(record)]);
   const p=value(ps),e=value(es),s=P.stateDefaults(value(ss)),spec=value(ts),old=value(rs);enrollment(e,uid,cid,value(cs));
   const m=assertModule(p,mid,s);if(!spec?.enabled)C.fail('Trabajo práctico no disponible.',404);
   if(action==='download'){
    const id=C.id(b.submissionId),file=value(await t.get(record.collection('files').doc(id)));
    if(!file)C.fail('No hay PDF adjunto.',404);return {file}
   }
   const progress=await Promise.all(m.lessons.map(l=>t.get(enrollRef.collection('progress').doc(l)))),done=new Set(progress.filter(x=>x.exists).map(x=>x.id));
   const complete=m.lessons.every(l=>done.has(l)),grandfathered=s.passed.includes(mid)&&!old;
   if(action==='mine'){
    const history=old?rows(await t.get(record.collection('attempts').orderBy('attempt','desc').limit(20))).map(x=>publicSubmission(x)):[];
    return {task:publicTask(spec),current:old?publicSubmission({...old,id:old.submissionId}):null,history,complete,grandfathered,modulePassed:s.passed.includes(mid),examPassed:P.examPassed(s,mid),canSubmit:complete&&!s.passed.includes(mid)&&(!old||old.status==='revision')};
   }
   P.readyModule(p,mid,s,done);
   const submissionId=C.id(b.submissionId);
   // An idempotent retry cannot create a second attempt.
   const versionRef=record.collection('attempts').doc(submissionId),saved=value(await t.get(versionRef));
   if(saved)return {ok:true,duplicate:true,modulePassed:s.passed.includes(mid)};
   if(s.passed.includes(mid)||old?.status==='approved')C.fail('El módulo o el trabajo ya fue aprobado.',409);
   if(old?.status==='pending')C.fail('Ya hay una entrega pendiente de revisión.',409);
   if(b.taskRevision!==spec.revision)C.fail('Las instrucciones cambiaron. Actualiza el trabajo antes de entregar.',409);
   const input=P.submission(b),attempt=(old?.attempt||0)+1;
   const row={submissionId,attempt,description:input.description,link:input.link,fileName:input.file?.name||'',fileSize:input.file?.size||0,status:'pending',score:null,feedback:'',taskRevision:spec.revision,studentName:e.name,studentEmail:e.email,submittedAt:stamp()};
   t.set(record,row);t.set(versionRef,row);if(input.file)t.set(record.collection('files').doc(submissionId),input.file);
   s.results[mid]={...(s.results[mid]||{}),practiceStatus:'pending',practiceScore:null,practiceFeedback:'',practiceAttempts:attempt,practiceLastAt:stamp()};
   t.set(stateRef,s);return {ok:true,modulePassed:false}
  });
  return res.status(200).json(out)
 }catch(e){if(!e.status)console.error('Prácticas: error interno',e.code||e.name);return res.status(e.status||500).json({error:e.status?e.message:'No se pudo completar la solicitud de trabajos prácticos.'})}
};
