'use strict';
const {initializeApp,cert,getApps}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {randomUUID}=require('node:crypto');
const C=require('../server/evaluation-core.cjs');
const P=require('../server/practice-core.cjs');
const PROJECT='cetpro-san-pedro';
function firebase(){
 const existing=getApps().find(a=>a.name==='cetpro-evaluacion');
 if(existing)return {auth:getAuth(existing),db:getFirestore(existing)};
 let key;
 try{key=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'');if(key.project_id!==PROJECT||!key.private_key||!key.client_email)throw new Error('invalid')}catch{C.fail('Falta configurar la función de evaluaciones en Vercel.',503)}
 const app=initializeApp({credential:cert(key),projectId:PROJECT},'cetpro-evaluacion');
 return {auth:getAuth(app),db:getFirestore(app)};
}
const value=s=>s.exists?s.data():null;
const rows=s=>s.docs.map(d=>({...d.data(),id:d.id}));
const stamp=()=>FieldValue.serverTimestamp();
function ensureAdmin(doc){if(!doc.exists||doc.data().active!==true)C.fail('No tienes permisos administrativos.',403)}
function ensureEnrollment(e,uid,cid,course){
 if(!e||e.uid!==uid||e.courseId!==cid||e.status!=='active'||course?.status!=='published')C.fail('No tienes acceso activo a este curso.',403);
}
function previousResult(state,mid){return state?.results?.[mid]||{}}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Método no permitido.'})}
 try{
  const authHeader=req.headers.authorization||'';if(!authHeader.startsWith('Bearer '))C.fail('Inicia sesión para continuar.',401);
  const {auth,db}=firebase();let claims;
  try{claims=await auth.verifyIdToken(authHeader.slice(7),true)}catch{C.fail('Tu sesión no es válida. Ingresa nuevamente.',401)}
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch{C.fail('Solicitud inválida.')}}
  if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>150000)C.fail('Solicitud inválida.');
  const action=b.action,cid=C.id(b.cid);
  const course=db.collection('cetpro_lms_courses').doc(cid),planRef=course.collection('evaluation').doc('plan'),examRef=mid=>course.collection('examKeys').doc(mid);
  const admin=db.collection('cetpro_web_admins').doc(claims.uid);
  if(['overview','saveExam','activate','grant'].includes(action)){
   const out=await db.runTransaction(async t=>{
    ensureAdmin(await t.get(admin));const c=await t.get(course),p=value(await t.get(planRef));if(!c.exists)C.fail('Curso no encontrado.',404);
    if(action==='grant'){
     const uid=C.id(b.uid),mid=C.id(b.mid),enroll=db.collection('cetpro_lms_enrollments').doc(uid+'__'+cid),stateRef=enroll.collection('evaluation').doc('state');
     const e=value(await t.get(enroll)),s=value(await t.get(stateRef))||{passed:[],results:{}};
     if(!e||e.uid!==uid||e.courseId!==cid||e.status!=='active'||!p?.modules.some(m=>m.id===mid))C.fail('Inscripción o módulo no válido.',400);
     const r=previousResult(s,mid);if(P.examPassed(s,mid))C.fail('El examen ya está aprobado.',409);
     if((r.attempts||0)<C.BASE_ATTEMPTS+(r.extra||0))C.fail('El estudiante todavía tiene intentos disponibles.',409);
     s.results[mid]={...r,extra:(r.extra||0)+3,grantedAt:stamp(),grantedBy:claims.uid};
     t.set(stateRef,s);return {ok:true};
    }
    const modules=p?.active?p.modules:C.modulesFromLessons(rows(await t.get(course.collection('lessons'))));
    if(action==='overview'){
     const exams=await t.get(course.collection('examKeys')),by=new Map(rows(exams).map(e=>[e.id,e]));
     return {active:!!p?.active,modules:modules.map(m=>({...m,questions:by.get(m.id)?.questions||[],revision:by.get(m.id)?.revision||null}))};
    }
    if(action==='saveExam'){
     const mid=C.id(b.mid);if(!modules.some(m=>m.id===mid))C.fail('Módulo no encontrado.',404);
     const questions=C.normalizeQuestions(b.questions);t.set(examRef(mid),{questions,revision:randomUUID(),updatedAt:stamp(),updatedBy:claims.uid});return {ok:true};
    }
    if(p?.active)C.fail('Las evaluaciones ya están activadas.',409);
    const [examDocs,outlineDocs,practiceDocs]=await Promise.all([t.get(course.collection('examKeys')),t.get(course.collection('syllabus')),t.get(course.collection('practiceSpecs'))]),by=new Map(rows(examDocs).map(e=>[e.id,e])),outline=new Map(rows(outlineDocs).map(l=>[l.id,l]));
    if(modules.some(m=>m.lessons.some(l=>outline.get(l)?.module!==m.name)))C.fail('Antes de activar, ve a Lecciones y pulsa Actualizar temario público.');
    for(const m of modules){if(!by.has(m.id))C.fail('Configura el examen de '+m.name+' antes de activar.');C.normalizeQuestions(by.get(m.id).questions)}
    const requiredPractices=Object.fromEntries(rows(practiceDocs).filter(x=>x.enabled===true&&modules.some(m=>m.id===x.id)).map(x=>[x.id,true]));
    t.set(planRef,{...C.createPlan(modules),requiredPractices,activatedAt:stamp(),activatedBy:claims.uid});return {ok:true};
   });
   return res.status(200).json(out);
  }
  if(!['take','submit'].includes(action))C.fail('Acción no válida.');
  if(claims.email_verified!==true)C.fail('Verifica tu correo antes de rendir el examen.',403);
  const mid=C.id(b.mid),enroll=db.collection('cetpro_lms_enrollments').doc(claims.uid+'__'+cid),stateRef=enroll.collection('evaluation').doc('state');
  const result=await db.runTransaction(async t=>{
   const [cs,ps,es,ss,qs]=await Promise.all([t.get(course),t.get(planRef),t.get(enroll),t.get(stateRef),t.get(examRef(mid))]);
   ensureEnrollment(value(es),claims.uid,cid,value(cs));const p=value(ps),s=value(ss)||{passed:[],results:{}},q=value(qs);
   if(!q)C.fail('No hay examen disponible.',404);
   let attemptRef;
   if(action==='submit'){
    attemptRef=enroll.collection('attempts').doc(C.id(b.attemptId));const saved=value(await t.get(attemptRef));
    if(saved){if(saved.mid!==mid)C.fail('El intento no coincide.',409);return {score:saved.score,correct:saved.correct,total:saved.total,passed:saved.passed,modulePassed:s.passed.includes(mid),practiceRequired:P.required(p,mid),attempts:previousResult(s,mid).attempts,remaining:Math.max(0,C.BASE_ATTEMPTS+(previousResult(s,mid).extra||0)-(previousResult(s,mid).attempts||0))}}
   }
   const m=p?.modules?.find(x=>x.id===mid);if(!m)C.fail('Módulo no disponible.',404);
   const progress=await Promise.all(m.lessons.map(l=>t.get(enroll.collection('progress').doc(l))));
   const checked=C.checkEligible(p,mid,s,new Set(progress.filter(x=>x.exists).map(x=>x.id)));
   const r=checked.result;
   if(action==='take')return {questions:q.questions.map(({prompt,options})=>({prompt,options})),revision:q.revision,attemptId:randomUUID(),remaining:C.BASE_ATTEMPTS+(r.extra||0)-(r.attempts||0)};
   if(b.revision!==q.revision)C.fail('El examen cambió. Abre una nueva evaluación.',409);
   const g=C.grade(q.questions,b.answers),attempts=(r.attempts||0)+1,remaining=C.BASE_ATTEMPTS+(r.extra||0)-attempts;
   s.results[mid]={...r,attempts,bestScore:Math.max(r.bestScore??0,g.score),lastScore:g.score,lastAt:stamp(),examPassed:g.passed};
   const modulePassed=P.markModule(p,s,mid);
   t.set(attemptRef,{mid,...g,revision:q.revision,submittedAt:stamp()});
   t.set(stateRef,s);return {...g,modulePassed,practiceRequired:P.required(p,mid),attempts,remaining};
  });
  return res.status(200).json(result);
 }catch(e){if(!e.status)console.error('Evaluación: error interno',e.code||e.name);return res.status(e.status||500).json({error:e.status?e.message:'No se pudo completar la evaluación. Inténtalo nuevamente.'})}
};
