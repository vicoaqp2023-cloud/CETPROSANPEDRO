'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module');
const {modulesFromLessons}=require('../server/evaluation-core.cjs');
const dbdata=new Map(),course='cetpro_lms_courses/c1',enroll='cetpro_lms_enrollments/student__c1',app={name:'cetpro-evaluacion'};
const time=()=>({mockTimestamp:true});
const clone=v=>v===undefined?undefined:structuredClone(v);
const docSnap=p=>({id:p.split('/').at(-1),exists:dbdata.has(p),data:()=>clone(dbdata.get(p))});
class Ref{
 constructor(p,kind='doc'){this.p=p;this.kind=kind}
 collection(n){return new Ref(this.p+'/'+n,'collection')}
 doc(n){return new Ref(this.p+'/'+n)}
}
const read=r=>r.kind==='doc'?docSnap(r.p):({docs:[...dbdata.keys()].filter(k=>k.startsWith(r.p+'/')&&!k.slice(r.p.length+1).includes('/')).map(docSnap)});
const db={collection:n=>new Ref(n,'collection'),async runTransaction(fn){const pending=[];const result=await fn({get:async r=>read(r),set:(r,s)=>pending.push([r.p,clone(s)])});for(const [p,v] of pending)dbdata.set(p,v);return result}};
const auth={async verifyIdToken(token){if(!['admin','student','outsider','unverified'].includes(token))throw Error('invalid');return {uid:token,email_verified:token!=='unverified'}}};
const original=Module._load;
Module._load=function(n,...args){
 if(n==='firebase-admin/app')return {initializeApp:()=>app,cert:v=>v,getApps:()=>[app]};
 if(n==='firebase-admin/auth')return {getAuth:()=>auth};
 if(n==='firebase-admin/firestore')return {getFirestore:()=>db,FieldValue:{serverTimestamp:time}};
 return original.call(this,n,...args)
};
const api=require('../api/evaluacion.js');Module._load=original;
async function request(token,action,extra={},method='POST'){
 let status=200,body;const req={method,headers:{authorization:token?'Bearer '+token:''},body:{action,cid:'c1',...extra}},res={setHeader(){},status(n){status=n;return this},json(v){body=v}};
 await api(req,res);return {status,body};
}
const ls=[{id:'ls1',module:'Módulo 1',order:1,title:'Lección 1'},{id:'ls2',module:'Módulo 2',order:2,title:'Lección 2'}],mods=modulesFromLessons(ls),[m1,m2]=mods;
const questions=Array.from({length:10},(_,i)=>({prompt:'Pregunta '+i,options:['A','B','C','D'],correct:i%4}));
const answers=n=>questions.map((q,i)=>i<n?q.correct:(q.correct+1)%4);
test('Flujo API: autorización, activación, nota, accesos, historial e intentos',async()=>{
 dbdata.clear();dbdata.set('cetpro_web_admins/admin',{active:true});dbdata.set(course,{status:'published'});for(const {id,...data} of ls){dbdata.set(course+'/lessons/'+id,data);dbdata.set(course+'/syllabus/'+id,data)}dbdata.set(enroll,{uid:'student',courseId:'c1',status:'active'});
 assert.equal((await request(null,'overview')).status,401);
 assert.equal((await request('student','overview')).status,403);
 assert.equal((await request('outsider','saveExam',{mid:m1.id,questions})).status,403);
 assert.equal((await request('admin','activate')).status,400);
 for(const m of mods)assert.equal((await request('admin','saveExam',{mid:m.id,questions})).status,200);
 assert.equal((await request('admin','activate')).status,200);
 assert.equal(dbdata.get(course+'/evaluation/plan').active,true);
 assert.equal((await request('outsider','take',{mid:m1.id})).status,403);
 assert.equal((await request('student','take',{mid:m1.id})).status,403);
 dbdata.set(enroll+'/progress/ls1',{completedAt:time()});dbdata.set(enroll+'/progress/ls2',{completedAt:time()});
 assert.equal((await request('student','take',{mid:m2.id})).status,403);
 let take=await request('student','take',{mid:m1.id});assert.equal(take.status,200);assert.ok(take.body.questions.every(q=>!('correct' in q)));
 const attempt=(quiz,n)=>request('student','submit',{mid:m1.id,attemptId:quiz.attemptId,revision:quiz.revision,answers:answers(n)});
 let g=await attempt(take.body,6);assert.equal(g.body.score,12);assert.equal(g.body.passed,false);assert.equal(g.body.remaining,2);
 let replay=await attempt(take.body,10);assert.equal(replay.body.score,12);assert.equal(replay.body.remaining,2);
 assert.equal((await request('student','take',{mid:m2.id})).status,403);
 for(let i=0;i<2;i++){take=await request('student','take',{mid:m1.id});assert.equal(take.status,200);g=await attempt(take.body,0);assert.equal(g.status,200)}
 assert.equal((await request('student','take',{mid:m1.id})).status,409);
 assert.equal((await request('student','grant',{uid:'student',mid:m1.id})).status,403);
 assert.equal((await request('admin','grant',{uid:'student',mid:m1.id})).status,200);
 take=await request('student','take',{mid:m1.id});assert.equal(take.body.remaining,3);g=await attempt(take.body,7);assert.equal(g.body.score,14);assert.equal(g.body.passed,true);
 assert.deepEqual(dbdata.get(enroll+'/evaluation/state').passed,[m1.id]);assert.equal(dbdata.get(enroll+'/evaluation/state').results[m1.id].attempts,4);
 assert.equal((await request('student','take',{mid:m2.id})).status,200);
 assert.equal((await request('student','take',{mid:m1.id})).status,409);
 assert.equal([...dbdata.keys()].filter(p=>p.includes('/attempts/')).length,4);
 dbdata.set(enroll,{uid:'student',courseId:'c1',status:'revoked'});assert.equal((await request('student','take',{mid:m2.id})).status,403);
});
