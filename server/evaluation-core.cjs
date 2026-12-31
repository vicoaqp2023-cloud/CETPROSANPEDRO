'use strict';
const {createHash}=require('node:crypto');
const MINIMUM=14, BASE_ATTEMPTS=3;
function fail(message,status=400){const error=new Error(message);error.status=status;throw error}
function id(value){if(typeof value!=='string'||!(/^[A-Za-z0-9_-]{1,120}$/).test(value))fail('Identificador no válido.');return value}
function modulesFromLessons(lessons){
 const sorted=[...lessons].sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title)||a.id.localeCompare(b.id)),groups=new Map();
 for(const l of sorted){id(l.id);if(typeof l.module!=='string'||!l.module.trim())fail('Todas las lecciones deben tener módulo.');if(!groups.has(l.module))groups.set(l.module,{id:'m_'+createHash('sha256').update(l.module).digest('hex').slice(0,24),name:l.module,lessons:[]});groups.get(l.module).lessons.push(l.id)}
 if(!sorted.length||sorted.length>300||groups.size>30)fail('Se requiere de 1 a 300 lecciones y un máximo de 30 módulos.');
 return [...groups.values()];
}
function normalizeQuestions(raw){
 if(!Array.isArray(raw)||raw.length<5||raw.length>20)fail('Cada examen debe tener entre 5 y 20 preguntas.');
 return raw.map((q,i)=>{
  const prompt=typeof q?.prompt==='string'?q.prompt.trim():'',options=Array.isArray(q?.options)?q.options.map(o=>typeof o==='string'?o.trim():''):[];
  if(!prompt||prompt.length>600||options.length!==4||options.some(o=>!o||o.length>250)||new Set(options.map(o=>o.toLowerCase())).size!==4||!Number.isInteger(q.correct)||q.correct<0||q.correct>3)fail('Revisa la pregunta '+(i+1)+': enunciado, cuatro opciones diferentes y respuesta correcta.');
  return {prompt,options,correct:q.correct};
 });
}
function createPlan(modules){
 const lessonModules={},previous={};modules.forEach((m,i)=>{previous[m.id]=i?modules[i-1].id:'';m.lessons.forEach(l=>{lessonModules[l]=m.id})});
 return {active:true,modules,lessonModules,previous};
}
function grade(questions,answers){
 if(!Array.isArray(answers)||answers.length!==questions.length||answers.some(a=>!Number.isInteger(a)||a<0||a>3))fail('Responde todas las preguntas.');
 const correct=questions.reduce((n,q,i)=>n+(q.correct===answers[i]?1:0),0),total=questions.length;
 return {correct,total,score:Math.round(correct*2000/total)/100,passed:correct*20>=MINIMUM*total};
}
function checkEligible(plan,mid,state,completed){
 if(!plan?.active)fail('Las evaluaciones todavía no están habilitadas.',409);
 const index=plan.modules.findIndex(m=>m.id===mid);if(index<0)fail('Módulo no disponible.',404);
 const passed=state?.passed||[], module=plan.modules[index], result=state?.results?.[mid]||{};
 if(!plan.modules.slice(0,index).every(m=>passed.includes(m.id)))fail('Aprueba primero los módulos anteriores.',403);
 if(passed.includes(mid)||result.examPassed===true)fail('Este examen ya está aprobado.',409);
 if(!module.lessons.every(l=>completed.has(l)))fail('Completa todas las lecciones del módulo antes de rendir el examen.',403);
 if((result.attempts||0)>=BASE_ATTEMPTS+(result.extra||0))fail('Agotaste tus intentos. Solicita al administrador una nueva oportunidad.',409);
 return {module,result};
}
module.exports={MINIMUM,BASE_ATTEMPTS,fail,id,modulesFromLessons,normalizeQuestions,createPlan,grade,checkEligible};
