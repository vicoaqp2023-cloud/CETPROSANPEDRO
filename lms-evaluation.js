'use strict';
window.CETPROEval=(()=>{
 const L=window.CETPROLMS;
 const planRef=(f,cid)=>f.doc(f.db,L.COURSES,cid,'evaluation','plan');
 const stateRef=(f,eid)=>f.doc(f.db,L.ENROLLMENTS,eid,'evaluation','state');
 const activityRef=(f,eid)=>f.doc(f.db,L.ENROLLMENTS,eid,'activity','last');
 const emptyState=()=>({passed:[],results:{}});
 const data=s=>s.exists()?s.data():null;
 const unlocked=(p,s,mid)=>!p?.active||p.previous[mid]===''||s.passed.includes(p.previous[mid]);
 const remaining=r=>Math.max(0,3+(r?.extra||0)-(r?.attempts||0));
 const date=t=>t?.toDate?new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Lima'}).format(t.toDate()):'—';
 const score=n=>typeof n==='number'?new Intl.NumberFormat('es-PE',{maximumFractionDigits:2}).format(n)+'/20':'—';
 async function call(user,action,params){
  if(!user)throw new Error('Inicia sesión para continuar.');
  const token=await user.getIdToken();
  let r;try{r=await fetch('/api/evaluacion',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({action,...params}),cache:'no-store'})}catch{throw new Error('No se pudo conectar con la función de evaluaciones de Vercel.')}
  let d;try{d=await r.json()}catch{throw new Error('La función de evaluaciones aún no está disponible en Vercel. Revisa la instalación de la versión 1.6.')}
  if(!r.ok)throw new Error(d.error||'No se pudo completar la solicitud.');
  return d;
 }
 return {planRef,stateRef,activityRef,emptyState,data,unlocked,remaining,date,score,call};
})();
