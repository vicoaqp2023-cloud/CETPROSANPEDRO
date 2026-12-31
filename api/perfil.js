'use strict';
const {initializeApp,cert,getApps}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const C=require('../server/profile-core.cjs');
const PROJECT='cetpro-san-pedro';
function firebase(){
 const existing=getApps().find(a=>a.name==='cetpro-perfiles');
 if(existing)return {auth:getAuth(existing),db:getFirestore(existing)};
 let key;try{key=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'');if(key.project_id!==PROJECT||!key.private_key||!key.client_email)throw new Error('invalid')}catch{C.fail('Falta configurar la función privada de perfiles en Vercel.',503)}
 const app=initializeApp({credential:cert(key),projectId:PROJECT},'cetpro-perfiles');return {auth:getAuth(app),db:getFirestore(app)};
}
const value=s=>s.exists?s.data():null;
const iso=t=>t?.toDate?t.toDate().toISOString():'';
const stamp=()=>FieldValue.serverTimestamp();
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Método no permitido.'})}
 try{
  const bearer=req.headers.authorization||'';if(!bearer.startsWith('Bearer '))C.fail('Inicia sesión.',401);
  const {auth,db}=firebase();let claims;
  try{claims=await auth.verifyIdToken(bearer.slice(7),true)}catch{C.fail('Tu sesión no es válida. Ingresa nuevamente.',401)}
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch{C.fail('Solicitud inválida.')}}
  if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>175000)C.fail('Solicitud inválida.');
  const profileRef=uid=>db.collection(C.PROFILE).doc(uid);
  const photoRef=uid=>profileRef(uid).collection(C.PHOTO_PATH).doc(C.PHOTO_DOC);
  const role=uid=>db.collection('cetpro_web_admins').doc(uid);
  if(['directory','student'].includes(b.action)&&value(await role(claims.uid).get())?.active!==true)C.fail('No tienes permisos administrativos.',403);
  if(b.action==='directory'){
   if(b.query!==undefined&&(typeof b.query!=='string'||b.query.length>140))C.fail('Búsqueda inválida.');
   if(b.cursor!==undefined&&(typeof b.cursor!=='string'||b.cursor.length>2048))C.fail('Página inválida.');
   const q=(b.query||'').trim();let cursor=b.cursor||undefined,items=[],scanned=0;
   // Search up to 3 bounded batches; page through remaining matches without exposing private photos.
   for(let i=0;i<(q?3:1);i++){
    const page=await auth.listUsers(40,cursor),users=page.users;cursor=page.pageToken;
    if(users.length){
     const docs=await db.getAll(...users.map(u=>profileRef(u.uid)),...users.map(u=>role(u.uid)));
     users.forEach((u,j)=>{const p=value(docs[j]);if(C.matches(u,p,q))items.push(C.summary(u,p,value(docs[j+users.length])?.active===true))});
     scanned+=users.length;
    }
    if(!cursor||items.length)break;
   }
   return res.status(200).json({items,nextCursor:cursor||'',scanned});
  }
  if(!['mine','save','student'].includes(b.action))C.fail('Acción no válida.');
  const uid=b.action==='student'?C.id(b.uid):claims.uid;
  // Never use a client-supplied UID for save/mine.
  if(b.action!=='student'&&b.uid!==undefined)C.fail('No se admite modificar otra cuenta.');
  let u;try{u=await auth.getUser(uid)}catch(e){if(e.code==='auth/user-not-found')C.fail('Cuenta no encontrada.',404);throw e}
  const ref=profileRef(uid),photo=photoRef(uid),google=C.googlePhoto(u);
  if(b.action==='save'){
   if(!u.emailVerified)C.fail('Verifica tu correo electrónico antes de guardar tus datos.',403);
   const p=C.normalize(b.profile);if(b.accept!==true)C.fail('Confirma que has leído el aviso de privacidad.');
   if(!Number.isInteger(b.revision)||b.revision<0)C.fail('Versión del perfil inválida.');
   const action=b.photoAction||'keep';if(!['keep','upload','google','none'].includes(action))C.fail('Acción de foto inválida.');
   if(action==='google'&&!google)C.fail('Tu cuenta no tiene una foto de Google disponible.');
   const jpeg=action==='upload'?C.photoData(b.photo):'';
   await db.runTransaction(async t=>{
    const old=value(await t.get(ref));
    if((old?.revision||0)!==b.revision)C.fail('El perfil cambió. Recarga tus datos antes de guardar.',409);
    const mode=action==='keep'?(old?.photoMode||'google'):action;
    t.set(ref,{...p,photoMode:mode,revision:b.revision+1,noticeAcceptedAt:old?.noticeAcceptedAt||stamp(),createdAt:old?.createdAt||stamp(),updatedAt:stamp()});
    if(action==='upload')t.set(photo,{jpeg,updatedAt:stamp()});else if(action!=='keep')t.delete(photo);
   });
  }
  const [ps,ph]=await db.getAll(ref,photo),raw=value(ps),mode=raw?.photoMode||'google',src=mode==='upload'?(value(ph)?.jpeg||''):mode==='google'?google:'';
  const out={account:C.account(u),profile:C.profile(raw,u),photo:{mode,src,...(b.action==='student'?{}:{google})},revision:raw?.revision||0,complete:C.completeness(C.profile(raw,u)),noticeAccepted:!!raw?.noticeAcceptedAt,updatedAt:iso(raw?.updatedAt),isAdmin:b.action==='student'?value(await role(uid).get())?.active===true:false};
  return res.status(200).json(out);
 }catch(e){if(!e.status)console.error('Perfiles: error interno',e.code||e.name);return res.status(e.status||500).json({error:e.status?e.message:'No se pudo completar la consulta de perfiles. Revisa la conexión e inténtalo de nuevo.'})}
};
