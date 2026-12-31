'use strict';
const {initializeApp,cert,getApps}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue,FieldPath}=require('firebase-admin/firestore');
const {randomUUID}=require('node:crypto');
const C=require('../server/evaluation-core.cjs'),R=require('../server/reviews-core.cjs');
const PROJECT='cetpro-san-pedro';
function firebase(){
 const existing=getApps().find(a=>a.name==='cetpro-valoraciones');if(existing)return {auth:getAuth(existing),db:getFirestore(existing)};
 let key;try{key=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'');if(key.project_id!==PROJECT||!key.private_key||!key.client_email)throw Error()}catch{C.fail('Falta configurar la función de valoraciones en Vercel.',503)}
 const app=initializeApp({credential:cert(key),projectId:PROJECT},'cetpro-valoraciones');return {auth:getAuth(app),db:getFirestore(app)};
}
const value=s=>s.exists?s.data():null,stamp=()=>FieldValue.serverTimestamp(),iso=t=>t?.toDate?t.toDate().toISOString():'';
const personal=r=>r?{score:r.score,comment:r.comment,status:r.status,reason:r.reason||'',revision:r.revision,updatedAt:iso(r.updatedAt)}:null;
const adminRow=(d)=>({...personal(d.data()),uid:d.id,name:d.data().name||'Estudiante',email:d.data().email||''});
function eligible(e,uid,cid,c){return e?.uid===uid&&e.courseId===cid&&e.status==='active'&&c?.status==='published'}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Método no permitido.'})}
 try{
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch{C.fail('Solicitud inválida.')}}
  if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>12000)C.fail('Solicitud inválida.');
  const cid=C.id(b.cid),action=b.action,{auth,db}=firebase(),course=db.collection('cetpro_lms_courses').doc(cid),privateRows=course.collection('reviews'),publicRows=course.collection('publishedReviews'),summary=course.collection('rating').doc('summary');
  // The public endpoint returns only sanitized, anonymous approved comments.
  if(action==='public'){
   const result=await db.runTransaction(async t=>{
    if(value(await t.get(course))?.status!=='published')C.fail('Curso no disponible.',404);
    const s=value(await t.get(summary))||R.tally(null,null,null);
    let q=publicRows.orderBy('publishedAt','desc').orderBy(FieldPath.documentId(),'desc').limit(13);
    if(b.cursor){const cursor=await t.get(publicRows.doc(C.id(b.cursor)));if(!cursor.exists)C.fail('Las reseñas cambiaron. Actualiza la lista.',409);q=q.startAfter(cursor)}
    const docs=(await t.get(q)).docs;
    return {summary:{count:s.count,average:s.average||0,stars:s.stars},items:docs.slice(0,12).map(x=>R.publicReview(x.data())),nextCursor:docs.length>12?docs[11].id:''};
   });
   return res.status(200).json(result);
  }
  const bearer=req.headers.authorization||'';if(!bearer.startsWith('Bearer '))C.fail('Inicia sesión.',401);
  let claims;try{claims=await auth.verifyIdToken(bearer.slice(7),true)}catch{C.fail('Tu sesión no es válida.',401)}
  const isAdmin=['adminList','moderate'].includes(action);
  if(isAdmin){
   const result=await db.runTransaction(async t=>{
    if(value(await t.get(db.collection('cetpro_web_admins').doc(claims.uid)))?.active!==true)C.fail('No tienes permisos administrativos.',403);
    const c=value(await t.get(course));if(!c)C.fail('Curso no encontrado.',404);
    if(action==='adminList'){
     const status=b.status||'pending';if(!['all','pending','approved','rejected','hidden'].includes(status))C.fail('Estado inválido.');
     let q=privateRows;
     if(status!=='all')q=q.where('status','==',status);
     q=q.orderBy(FieldPath.documentId()).limit(41);if(b.cursor)q=q.startAfter(C.id(b.cursor));
     const docs=(await t.get(q)).docs,s=value(await t.get(summary))||R.tally(null,null,null);
     return {items:docs.slice(0,40).map(adminRow),nextCursor:docs.length>40?docs[39].id:'',summary:{count:s.count,average:s.average||0,stars:s.stars}};
    }
    const ref=privateRows.doc(C.id(b.uid)),r=value(await t.get(ref));if(!r)C.fail('No se encontró la valoración.',404);
    if(r.revision!==b.revision)C.fail('El estudiante modificó la valoración. Actualiza el listado.',409);
    const {action:choice,reason}=R.decision(b);
    if(choice==='approve'&&r.status!=='pending')C.fail('Solo puedes aprobar valoraciones pendientes.',409);
    if(choice==='reject'&&r.status!=='pending')C.fail('Solo puedes observar valoraciones pendientes.',409);
    if(choice==='hide'&&r.status!=='approved')C.fail('Solo puedes retirar valoraciones publicadas.',409);
    const s=value(await t.get(summary)),pub=publicRows.doc(r.publicId);
    if(choice==='approve'){
     if(c.status!=='published')C.fail('Publica primero el curso.',409);
     t.set(pub,{score:r.score,comment:r.comment,publishedAt:stamp()});
     t.set(summary,R.tally(s,null,r.score));
    }else if(choice==='hide'){t.delete(pub);t.set(summary,R.tally(s,r.score,null))}
    t.set(ref,{...r,status:{approve:'approved',reject:'rejected',hide:'hidden'}[choice],reason:choice==='approve'?'':reason,revision:randomUUID(),moderatedAt:stamp(),moderatedBy:claims.uid});
    return {ok:true};
   });
   return res.status(200).json(result);
  }
  if(!['mine','save','remove'].includes(action))C.fail('Acción no válida.');
  if(b.uid!==undefined)C.fail('No puedes acceder a valoraciones de otra cuenta.',403);
  const uid=C.id(claims.uid),ref=privateRows.doc(uid),enroll=db.collection('cetpro_lms_enrollments').doc(uid+'__'+cid);
  const result=await db.runTransaction(async t=>{
   const [cs,es,rs]=await Promise.all([t.get(course),t.get(enroll),t.get(ref)]),c=value(cs),e=value(es),r=value(rs);
   if(!c&&!r)C.fail('Curso no encontrado.',404);
   let canReview=false;
   if(claims.email_verified===true&&eligible(e,uid,cid,c)){
    const p=await t.get(enroll.collection('progress').limit(1));canReview=p.docs.length>0;
   }
   if(action==='mine')return {review:personal(r),canReview};
   if(action==='remove'){
    if(!r)return {ok:true};
    if(b.revision!==r.revision)C.fail('La valoración cambió. Actualiza antes de retirarla.',409);
    if(r.status==='approved'){const s=value(await t.get(summary));t.set(summary,R.tally(s,r.score,null));t.delete(publicRows.doc(r.publicId))}
    t.delete(ref);return {ok:true};
   }
   if(!canReview)C.fail('Verifica tu correo, activa tu inscripción y completa al menos una lección antes de valorar.',403);
   if((r?.revision||null)!==(b.revision||null))C.fail('La valoración cambió. Actualiza antes de guardarla.',409);
   const input=R.review(b);
   if(r?.status==='approved'&&r.score===input.score&&r.comment===input.comment)return {ok:true,unchanged:true};
   if(r?.status==='hidden'&&r.score===input.score&&r.comment===input.comment)C.fail('Modifica tu valoración según las observaciones antes de reenviar.',409);
   if(r?.status==='rejected'&&r.score===input.score&&r.comment===input.comment)C.fail('Modifica tu valoración según las observaciones antes de reenviar.',409);
   if(r?.status==='pending'&&r.score===input.score&&r.comment===input.comment)return {ok:true,unchanged:true};
   if(r?.status==='approved'){const s=value(await t.get(summary));t.set(summary,R.tally(s,r.score,null));t.delete(publicRows.doc(r.publicId))}
   t.set(ref,{...input,publicId:r?.publicId||randomUUID(),name:typeof e.name==='string'?e.name.slice(0,140):'Estudiante',email:typeof e.email==='string'?e.email.slice(0,320):'',status:'pending',reason:'',revision:randomUUID(),updatedAt:stamp()});
   return {ok:true};
  });
  return res.status(200).json(result);
 }catch(e){if(!e.status)console.error('Valoraciones: error interno',e.code||e.name);return res.status(e.status||500).json({error:e.status?e.message:'No se pudo completar la solicitud de valoraciones.'})}
};
