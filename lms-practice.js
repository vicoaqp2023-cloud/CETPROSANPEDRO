'use strict';
window.CETPROPractice=(()=>{
 const L=window.CETPROLMS,E=window.CETPROEval,{$,el}=L;
 const required=(p,mid)=>p?.requiredPractices?.[mid]===true;
 const examPassed=(s,mid)=>s?.passed?.includes(mid)||s?.results?.[mid]?.examPassed===true;
 const practiceLabel=r=>({pending:'Pendiente de revisión',approved:'Trabajo aceptado',revision:'Corrección solicitada'})[r?.practiceStatus]||'Sin entregar';
 const date=value=>{const t=new Date(value).getTime();return value&&Number.isFinite(t)?new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Lima'}).format(new Date(t)):'—'};
 const statusText=s=>({pending:'Pendiente de revisión',approved:'Aceptado',revision:'Requiere corrección'})[s]||'Sin entrega';
 const badge=(s)=>el('span','tag '+(s==='approved'?'':s==='pending'||s==='revision'?'warning':'neutral'),statusText(s));
 async function call(user,action,params){
  if(!user)throw Error('Inicia sesión para continuar.');
  const token=await user.getIdToken();let r;try{r=await fetch('/api/practicas',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({action,...params}),cache:'no-store'})}catch{throw Error('No se pudo conectar con la función de trabajos prácticos.')}
  let data;try{data=await r.json()}catch{throw Error('La función de trabajos prácticos no está disponible. Verifica el despliegue 1.8.')}
  if(!r.ok)throw Error(data.error||'No se pudo completar la solicitud.');return data
 }
 function link(raw){
  if(typeof raw!=='string')return '';
  try{const u=new URL(raw);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(['drive.google.com','docs.google.com','onedrive.live.com','1drv.ms'].includes(u.hostname)||u.hostname.endsWith('.sharepoint.com')))return u.href}catch{}return '';
 }
 async function readPDF(file){
  if(!file)return null;if(file.size>450000||!file.name.toLowerCase().endsWith('.pdf'))throw Error('Selecciona un PDF de máximo 450 KB; para trabajos más grandes usa un enlace privado.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('El archivo no parece un PDF válido.');
  let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.slice(i,i+8192));
  return {name:file.name,data:btoa(s)}
 }
 async function download(user,admin,params,button,msg){
  button.disabled=true;try{const d=await call(user,admin?'adminDownload':'download',params);const file=d.file;
   const data=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'})),a=el('a');a.href=url;a.download=file.name;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)
  }catch(e){msg.textContent=L.error(e)}finally{button.disabled=false}
 }
 function field(label,input){const box=el('label','field',label);box.append(input);return box}
 function submissionBox(item,user,{cid,mid,uid,admin=false},compact=false){
  const box=el('div','practice-delivery'),head=el('div','practice-delivery-head');
  head.append(el('strong','','Entrega '+item.attempt),badge(item.status));box.append(head,el('p','subtle',date(item.submittedAt)));
  if(!compact)box.append(el('p','practice-text',item.description));
  const actions=el('div','practice-actions'),error=el('p','error');const safe=link(item.link);
  if(safe){const a=el('a','btn secondary small','Abrir enlace entregado');a.href=safe;a.target='_blank';a.rel='noopener noreferrer';actions.append(a)}
  if(item.fileName){const b=el('button','btn secondary small','Descargar PDF · '+item.fileName);b.type='button';b.onclick=()=>download(user,admin,{cid,mid,...(admin?{uid}:{}),submissionId:item.id},b,error);actions.append(b)}
  box.append(actions,error);
  if(item.score!=null)box.append(el('p','practice-grade','Nota docente: '+E.score(item.score)),el('p','practice-text',item.feedback||'Sin observaciones'),el('small','',date(item.reviewedAt)));
  return box;
 }
 function student(panel,d,user,ctx){
  const {cid,mid,onReload,alive}=ctx;panel.replaceChildren(el('div','eyebrow','TRABAJO PRÁCTICO'),el('h2','',d.task.title),el('p','subtle','Entrega obligatoria: el docente revisa y acepta el trabajo. El examen exige 14/20; la práctica no tiene nota mínima.'));
  const instructions=el('section','practice-instructions');instructions.append(el('h3','','Instrucciones'),el('p','practice-text',d.task.instructions));if(d.task.criteria)instructions.append(el('h3','','Criterios de revisión'),el('p','practice-text',d.task.criteria));panel.append(instructions);
  if(d.grandfathered){panel.append(el('p','notice','Este módulo ya estaba aprobado antes de requerir el trabajo. Conservas tu aprobación.'));return}
  const current=d.current;if(current)panel.append(submissionBox(current,user,{cid,mid}));
  if(d.modulePassed)panel.append(el('p','notice','Módulo aprobado. Puedes continuar con los siguientes módulos.'));
  else if(current?.status==='pending')panel.append(el('p','notice warning','Tu entrega está pendiente de revisión. Regresa a esta página para consultar el resultado.'));
  else if(current?.status==='approved')panel.append(el('p','notice',d.examPassed?'Trabajo aceptado.':'Trabajo aceptado. Falta aprobar el examen con 14/20.'));
  else if(!d.complete)panel.append(el('p','notice warning','Completa todas las lecciones del módulo antes de entregar.'));
  if(d.canSubmit){
   const form=el('form','practice-form'),desc=el('textarea'),url=el('input'),file=el('input'),msg=el('p','error'),submit=el('button','btn primary full',current?'Enviar nueva versión':'Enviar trabajo');
   desc.rows=5;desc.maxLength=3500;desc.required=true;desc.placeholder='Describe lo que hiciste y cómo cumples las instrucciones';if(current)desc.value=current.description||'';
   url.type='url';url.maxLength=2048;url.placeholder='https://drive.google.com/...';if(current)url.value=current.link||'';
   file.type='file';file.accept='.pdf,application/pdf';submit.type='submit';
   form.append(el('h3','',current?'Corregir trabajo':'Entregar trabajo'),field('Descripción del trabajo (obligatoria)',desc),field('Enlace privado de Drive o OneDrive',url),el('p','subtle','Comparte el archivo con el docente autorizado; no lo hagas público. No incluyas datos de otras personas.'),field('Adjuntar PDF (máximo 450 KB)',file),el('p','subtle','Adjunta un PDF o proporciona un enlace válido. Los archivos grandes deben entregarse por enlace.'),msg,submit);panel.append(form);
   const submissionId=crypto.randomUUID();
   form.onsubmit=async e=>{e.preventDefault();if(!alive()||submit.disabled)return;
    if(!desc.value.trim()||(!url.value.trim()&&!file.files[0])){msg.textContent='Completa la descripción y adjunta un PDF o un enlace.';return}
    if(url.value.trim()&&!link(url.value.trim())){msg.textContent='Utiliza un enlace de Drive, Google Docs, OneDrive o SharePoint.';return}
    if(!confirm('¿Enviar el trabajo a revisión? No podrás editarlo mientras esté pendiente.'))return;
    const controls=[...form.querySelectorAll('button,input,textarea')];controls.forEach(x=>x.disabled=true);msg.textContent='Enviando trabajo…';
    try{const pdf=await readPDF(file.files[0]);await call(user,'submit',{cid,mid,submissionId,taskRevision:d.task.revision,description:desc.value.trim(),link:url.value.trim(),file:pdf});if(alive()){L.notify('Trabajo entregado.');await onReload()}}
    catch(e){if(alive()){msg.textContent=L.error(e);controls.forEach(x=>x.disabled=false)}}
   }
  }
  if(d.history?.length>1){const details=el('details','progress-module');details.append(el('summary','','Historial de entregas ('+d.history.length+')'));for(const item of d.history.filter(x=>x.id!==current?.id))details.append(submissionBox(item,user,{cid,mid}));panel.append(details)}
  const reload=el('button','btn secondary','Actualizar estado');reload.type='button';reload.onclick=onReload;panel.append(reload)
 }
 return {required,examPassed,practiceLabel,call,link,date,badge,field,submissionBox,student};
})();
