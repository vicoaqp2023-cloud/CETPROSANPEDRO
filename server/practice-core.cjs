'use strict';
const C=require('./evaluation-core.cjs');
const MAX_PDF=450000;
const value=s=>s.exists?s.data():null;
const required=(p,mid)=>p?.requiredPractices?.[mid]===true;
const examPassed=(s,mid)=>!!s?.passed?.includes(mid)||s?.results?.[mid]?.examPassed===true;
const practicePassed=(s,mid)=>s?.results?.[mid]?.practiceStatus==='approved' && typeof s.results[mid].practiceScore==='number';
function markModule(plan,state,mid){
 if(!state.passed.includes(mid)&&examPassed(state,mid)&&(!required(plan,mid)||practicePassed(state,mid)))state.passed=[...state.passed,mid];
 return state.passed.includes(mid);
}
function readyModule(p,mid,s,done){
 if(!p?.active||!required(p,mid))C.fail('Este módulo no exige un trabajo práctico.',409);
 const i=p.modules.findIndex(m=>m.id===mid);if(i<0)C.fail('Módulo no disponible.',404);
 if(!p.modules.slice(0,i).every(m=>s.passed.includes(m.id)))C.fail('Aprueba primero los módulos anteriores.',403);
 const m=p.modules[i];if(!m.lessons.every(id=>done.has(id)))C.fail('Completa las lecciones del módulo antes de entregar.',403);
 return m
}
function task(raw){
 if(!raw||typeof raw!=='object'||typeof raw.enabled!=='boolean')C.fail('Configuración de trabajo inválida.');
 if(!raw.enabled)return {enabled:false,title:'',instructions:'',criteria:''};
 const title=typeof raw.title==='string'?raw.title.trim():'',instructions=typeof raw.instructions==='string'?raw.instructions.trim():'',criteria=typeof raw.criteria==='string'?raw.criteria.trim():'';
 if(!title||title.length>160||!instructions||instructions.length>6000||criteria.length>2000)C.fail('Completa el título y las instrucciones; revisa la extensión.');
 return {enabled:true,title,instructions,criteria}
}
function safeLink(raw){
 if(raw==null||raw==='')return '';
 if(typeof raw!=='string'||raw.length>2048||/[\x00-\x20<>"'\\]/.test(raw))C.fail('Enlace inválido.');
 try{
  const u=new URL(raw),h=u.hostname;
  if(u.protocol!=='https:'||u.username||u.password||u.port||!(['drive.google.com','docs.google.com','onedrive.live.com','1drv.ms'].includes(h)||h.endsWith('.sharepoint.com')))throw Error();
  return u.href;
 }catch{C.fail('Usa un enlace HTTPS de Google Drive, Google Docs, OneDrive o SharePoint.')}
}
function pdf(raw){
 if(!raw)return null;
 if(!raw||typeof raw!=='object'||typeof raw.name!=='string'||typeof raw.data!=='string'||raw.data.length>Math.ceil(MAX_PDF/3)*4||!raw.name.toLowerCase().endsWith('.pdf')||raw.name.length>100||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw.data))C.fail('Selecciona un PDF de hasta 450 KB.');
 const bytes=Buffer.from(raw.data,'base64');if(bytes.length>MAX_PDF||bytes.length<12||bytes.subarray(0,5).toString()!=='%PDF-'||!bytes.subarray(-2048).toString().includes('%%EOF'))C.fail('El archivo no parece un PDF válido o supera 450 KB.');
 return {name:raw.name.replace(/[\x00-\x1f\x7f<>:"/\\|?*]/g,'_'),data:raw.data,size:bytes.length}
}
function submission(raw){
 const description=typeof raw.description==='string'?raw.description.trim():'';
 if(description.length>3500)C.fail('La descripción admite hasta 3500 caracteres.');
 const link=safeLink(raw.link),file=pdf(raw.file);
 if(!description||(!link&&!file))C.fail('Escribe una breve descripción y adjunta un PDF o un enlace privado.');
 return {description,link,file}
}
function grade(raw){
 const score=raw.score,feedback=typeof raw.feedback==='string'?raw.feedback.trim():'';
 if(typeof score!=='number'||!Number.isFinite(score)||score<0||score>20||Math.round(score*100)!==Number((score*100).toFixed(6)))C.fail('La nota debe ser de 0 a 20, con máximo dos decimales.');
 if(typeof raw.accepted!=='boolean')C.fail('Selecciona si aceptas el trabajo o solicitas corrección.');
 if(feedback.length>2000||(!raw.accepted&&!feedback))C.fail('Escribe observaciones para que el alumno pueda corregir su trabajo.');
 return {score,feedback,status:raw.accepted?'approved':'revision'};
}
function stateDefaults(s){return s?{...s,passed:Array.isArray(s.passed)?s.passed:[],results:s.results||{}}:{passed:[],results:{}}}
module.exports={MAX_PDF,required,examPassed,practicePassed,markModule,readyModule,task,safeLink,pdf,submission,grade,stateDefaults,value};
