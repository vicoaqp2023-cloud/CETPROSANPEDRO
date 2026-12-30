'use strict';
window.CETPROData=(()=>{
 const schema=window.CETPRO_SCHEMA,mediaSchema=window.CETPRO_MEDIA,localKey='cetpro-cms-demo-v2-url';
 const CONTENT='cetpro_web',DOC='principal',ADMINS='cetpro_web_admins';
 const defaults=Object.fromEntries(schema.map(f=>[f.key,f.default]));
 const configured=()=>{const c=window.CETPRO_FIREBASE||{};return ['apiKey','projectId','authDomain','appId'].every(k=>typeof c[k]==='string'&&c[k].trim().length>0)};
 function normalizeMedia(s){
  if(typeof s!=='string')return '';s=s.trim();
  if(!s||s.length>2048||/[\s"'<>\\\u0000-\u001f\u007f]/.test(s))return '';
  try{const u=new URL(s);return u.protocol==='https:'&&u.hostname&& !u.username&&!u.password&&u.href.length<=2048?u.href:''}catch{return ''}
 }
 const validMedia=s=>!!normalizeMedia(s);
 function fields(input){const safe={...defaults};if(input&&typeof input==='object')for(const f of schema){let val=input[f.key];if(typeof val==='string'&&val.length<=f.max)safe[f.key]=val}
  // Old stock copy is retired; preserve any custom institutional wording.
  if(safe.aula_intro==='Explora una muestra interactiva de recursos para fortalecer tus competencias.')safe.aula_intro=defaults.aula_intro;
  if(safe.footer_note==='Imágenes ilustrativas · Recursos digitales de demostración')safe.footer_note=defaults.footer_note;
  return safe}
 function cleanMedia(input){const safe={};for(const m of mediaSchema){const u=normalizeMedia(input?.[m.key]);if(u)safe[m.key]=u}return safe}
 function decode(raw){return {fields:fields(raw?.fields),media:cleanMedia(raw?.media)}}
 function getLocal(){try{return decode(JSON.parse(localStorage.getItem(localKey)||'{}'))}catch{return decode({})}}
 function setLocal(data){localStorage.setItem(localKey,JSON.stringify(decode(data)))}
 let firebasePromise=null,checkPromise=null;
 function firebase(){
  if(!configured())return Promise.reject(new Error('Firebase no está configurado.'));
  if(!firebasePromise)firebasePromise=(async()=>{
   const v='https://www.gstatic.com/firebasejs/13.5.1/';
   const [app,db,auth]=await Promise.all([import(v+'firebase-app.js'),import(v+'firebase-firestore.js'),import(v+'firebase-auth.js')]);
   const instance=app.initializeApp(window.CETPRO_FIREBASE);
   return {db:db.getFirestore(instance),auth:auth.getAuth(instance),...app,...db,...auth}
  })();
  return firebasePromise;
 }
 const docData=s=>decode(s.exists()?s.data():{});
 async function readCloud(){const f=await firebase();return docData(await f.getDocFromServer(f.doc(f.db,CONTENT,DOC)))}
 async function subscribeCloud(onValue,onError){
  try{const f=await firebase();return f.onSnapshot(f.doc(f.db,CONTENT,DOC),s=>onValue(docData(s)),onError)}catch(e){onError(e);return ()=>{}}
 }
 async function checkAdmin(user){if(!user)return false;const f=await firebase(),s=await f.getDocFromServer(f.doc(f.db,ADMINS,user.uid));return s.exists()&&s.data().active===true}
 // Detect the project's known broad anonymous rule BEFORE exposing the editor.
 // No records are created or changed by this check; it reads only a dedicated probe path.
 async function ensureAdminIsolation(){
  if(!checkPromise)checkPromise=(async()=>{
   const f=await firebase();const probe=f.initializeApp(window.CETPRO_FIREBASE,'cetpro-web-security-check');
   try{
    const probeDb=f.getFirestore(probe);
    try{await f.getDocFromServer(f.doc(probeDb,ADMINS,'security-probe-check'))}
    catch(e){if(e.code==='permission-denied')return true;throw e}
    const error=new Error('Las reglas todavía permiten leer administradores sin iniciar sesión. Publica las nuevas reglas de Firestore antes de usar el panel.');
    error.code='cetpro/unsafe-rules';throw error;
   }finally{await f.deleteApp(probe).catch(()=>{})}
  })();
  try{return await checkPromise}catch(e){checkPromise=null;throw e}
 }
 async function publish(data){
  const f=await firebase();
  await ensureAdminIsolation();
  if(!await checkAdmin(f.auth.currentUser))throw new Error('Esta cuenta no tiene permisos de administración.');
  for(const m of mediaSchema)if(data.media[m.key]&&!validMedia(data.media[m.key]))throw new Error('URL inválida: '+m.label);
  const snapshot=decode(data);
  await f.setDoc(f.doc(f.db,CONTENT,DOC),{fields:snapshot.fields,media:snapshot.media,updatedAt:f.serverTimestamp()});
 }
 return {schema,mediaSchema,defaults,configured,decode,normalizeMedia,validMedia,localKey,getLocal,setLocal,firebase,readCloud,subscribeCloud,checkAdmin,ensureAdminIsolation,publish};
})();
