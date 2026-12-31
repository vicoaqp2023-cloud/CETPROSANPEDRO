'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module');
const C=require('../server/evaluation-core.cjs'),P=require('../server/practice-core.cjs');
const store=new Map(),course='cetpro_lms_courses/c1',enroll=uid=>'cetpro_lms_enrollments/'+uid+'__c1',plan=course+'/evaluation/plan';
const clone=v=>v===undefined?undefined:structuredClone(v),time=()=>({mockTimestamp:true}),snap=p=>({id:p.split('/').at(-1),exists:store.has(p),data:()=>clone(store.get(p))});
class Ref{
 constructor(p,kind='doc',q={}){this.p=p;this.kind=kind;this.q=q}
 collection(n){return new Ref(this.p+'/'+n,'collection')}
 doc(n){return new Ref(this.p+'/'+n)}
 orderBy(key,direction='asc'){return new Ref(this.p,this.kind,{...this.q,key,direction})}
 limit(limit){return new Ref(this.p,this.kind,{...this.q,limit})}
 startAfter(cursor){return new Ref(this.p,this.kind,{...this.q,cursor})}
}
function read(r){
 if(r.kind==='doc')return snap(r.p);
 let docs=[...store.keys()].filter(k=>k.startsWith(r.p+'/')&&!k.slice(r.p.length+1).includes('/')).map(snap);
 const key=x=>r.q.key==='__name__'?x.id:x.data()[r.q.key],sign=r.q.direction==='desc'?-1:1;
 if(r.q.key)docs.sort((a,b)=>sign*(key(a)>key(b)?1:key(a)<key(b)?-1:0));
 if(r.q.cursor)docs=docs.filter(x=>key(x)>r.q.cursor);
 return {docs:docs.slice(0,r.q.limit||docs.length)};
}
const db={collection:n=>new Ref(n,'collection'),async runTransaction(fn){const writes=[];const result=await fn({get:async r=>read(r),set:(r,v)=>writes.push([r.p,clone(v)])});for(const [p,v] of writes)store.set(p,v);return result}};
const auth={async verifyIdToken(token){if(!['admin','student','other','old','unverified','outside'].includes(token))throw Error();return {uid:token,email_verified:token!=='unverified'}}};
const original=Module._load;Module._load=function(n,...args){
 if(n==='firebase-admin/app')return {initializeApp:v=>v,cert:v=>v,getApps:()=>[{name:'cetpro-evaluacion'},{name:'cetpro-practicas'}]};
 if(n==='firebase-admin/auth')return {getAuth:()=>auth};
 if(n==='firebase-admin/firestore')return {getFirestore:()=>db,FieldValue:{serverTimestamp:time},FieldPath:{documentId:()=>'__name__'}};
 return original.call(this,n,...args)
};
const practice=require('../api/practicas.js'),exam=require('../api/evaluacion.js');Module._load=original;
const request=async(api,token,action,extra={})=>{
 let status=200,body;const req={method:'POST',headers:{authorization:token?'Bearer '+token:''},body:{action,cid:'c1',...extra}},res={setHeader(){},status(n){status=n;return this},json(v){body=v}};await api(req,res);return {status,body}
};
const p=(...a)=>request(practice,...a),e=(...a)=>request(exam,...a);
const lessons=[{id:'l1',module:'Módulo A',order:1,title:'Lección A'},{id:'l2',module:'Módulo B',order:2,title:'Lección B'}],mods=C.modulesFromLessons(lessons),[m1,m2]=mods,mid=m1.id;
const task={enabled:true,title:'Trabajo de aplicación',instructions:'Presenta un ejemplo original.',criteria:'Claridad y aplicación.'};
const questions=Array.from({length:10},(_,i)=>({prompt:'Pregunta '+i,options:['A','B','C','D'],correct:i%4})),answers=questions.map((q,i)=>i<7?q.correct:(q.correct+1)%4);
const file={name:'ejercicio.pdf',data:Buffer.from('%PDF-1.5\nprueba\n%%EOF').toString('base64')};
const review=(uid,id,score,accepted,feedback='')=>p('admin','review',{mid,uid,submissionId:id,score,accepted,feedback});
const state=uid=>store.get(enroll(uid)+'/evaluation/state');
async function passExam(uid){const q=await e(uid,'take',{mid});assert.equal(q.status,200);return e(uid,'submit',{mid,attemptId:q.body.attemptId,revision:q.body.revision,answers})}
test('Prácticas: flujo de examen y trabajo, privacidad, corrección, PDF, nota independiente y desbloqueo',async()=>{
 store.clear();store.set('cetpro_web_admins/admin',{active:true});store.set(course,{status:'published'});
 for(const {id,...fields} of lessons){store.set(course+'/lessons/'+id,fields);store.set(course+'/syllabus/'+id,fields)}
 for(const uid of ['student','other','old','unverified']){store.set(enroll(uid),{uid,courseId:'c1',status:'active',name:'Alumno '+uid,email:uid+'@example.test'});store.set(enroll(uid)+'/progress/l1',{completedAt:time()});store.set(enroll(uid)+'/progress/l2',{completedAt:time()})}
 assert.equal((await p(null,'overview')).status,401);
 assert.equal((await p('student','overview')).status,403);
 assert.equal((await p('admin','saveTask',{mid,task})).status,200);
 for(const m of mods)assert.equal((await e('admin','saveExam',{mid:m.id,questions})).status,200);
 assert.equal((await e('admin','activate')).status,200);
 assert.equal(store.get(plan).requiredPractices[mid],true);
 assert.equal((await p('admin','saveTask',{mid,task:{enabled:false}})).status,409);
 assert.equal((await p('unverified','mine',{mid})).status,403);
 assert.equal((await p('outside','mine',{mid})).status,403);
 const mine=await p('student','mine',{mid});assert.equal(mine.status,200);assert.equal(mine.body.canSubmit,true);
 const rev=mine.body.task.revision,delivery={mid,submissionId:'delivery_1',taskRevision:rev,description:'Mi ejemplo',link:'https://drive.google.com/file/d/example/view'};
 const g=await passExam('student');assert.equal(g.body.score,14);assert.equal(g.body.passed,true);assert.equal(g.body.modulePassed,false);assert.deepEqual(state('student').passed,[]);
 assert.equal((await e('student','take',{mid})).status,409);
 assert.equal((await e('student','take',{mid:m2.id})).status,403);
 assert.equal((await p('student','submit',{...delivery,taskRevision:'obsolete'})).status,409);
 assert.equal((await p('student','submit',delivery)).status,200);
 assert.equal((await p('student','submit',delivery)).body.duplicate,true);
 assert.equal((await p('student','submit',{...delivery,submissionId:'second'})).status,409);
 assert.equal((await p('other','mine',{mid,uid:'student'})).status,403);
 assert.equal((await p('other','detail',{mid,uid:'student'})).status,403);
 assert.equal((await p('student','review',{mid,uid:'student',submissionId:'delivery_1',score:20,accepted:true})).status,403);
 assert.equal((await p('admin','list',{mid})).body.items.length,1);
 assert.equal((await review('student','delivery_1',17,false,'Mejora el ejemplo.')).body.modulePassed,false);
 assert.equal((await p('student','mine',{mid})).body.canSubmit,true);
 assert.equal((await p('student','submit',{...delivery,submissionId:'delivery_2',link:'',file})).status,200);
 assert.equal((await p('other','download',{mid,submissionId:'delivery_2'})).status,404);
 assert.equal((await p('admin','adminDownload',{mid,uid:'student',submissionId:'delivery_2'})).body.file.data,file.data);
 assert.equal((await p('student','download',{mid,submissionId:'delivery_2'})).body.file.data,file.data);
 const r=await review('student','delivery_2',9,true,'Aceptado.');assert.equal(r.status,200);assert.equal(r.body.modulePassed,true);
 assert.equal(state('student').results[mid].practiceScore,9);assert.deepEqual(state('student').passed,[mid]);
 assert.equal((await e('student','take',{mid:m2.id})).status,200);
 const history=(await p('student','mine',{mid})).body;assert.equal(history.history.length,2);assert.equal(history.history[1].status,'revision');assert.equal(history.current.status,'approved');
 assert.equal((await review('student','delivery_2',20,true)).status,409);
 // La práctica puede aceptarse antes del examen; no desbloquea por sí sola.
 const o=await p('other','mine',{mid});assert.equal((await p('other','submit',{...delivery,taskRevision:o.body.task.revision})).status,200);
 assert.equal((await review('other','delivery_1',0,true)).body.modulePassed,false);
 assert.equal((await e('other','take',{mid:m2.id})).status,403);
 assert.equal((await passExam('other')).body.modulePassed,true);assert.deepEqual(state('other').passed,[mid]);
 // Activación posterior: mantiene módulos previamente aprobados.
 store.set(enroll('old')+'/evaluation/state',{passed:[mid,m2.id],results:{[mid]:{bestScore:14},[m2.id]:{bestScore:18}}});
 assert.equal((await p('admin','saveTask',{mid:m2.id,task})).status,200);
 assert.equal((await p('old','mine',{mid:m2.id})).body.grandfathered,true);
 assert.deepEqual(state('old').passed,[mid,m2.id]);
 store.set(enroll('student'),{uid:'student',courseId:'c1',status:'revoked'});
 assert.equal((await p('student','mine',{mid})).status,403);
});
test('Valida archivos y enlaces, evita notas fuera de rango y correcciones sin motivo',()=>{
 assert.equal(P.grade({score:12.35,accepted:true}).score,12.35);
 assert.throws(()=>P.grade({score:20.01,accepted:true}));
 assert.throws(()=>P.grade({score:10.123,accepted:true}));
 assert.throws(()=>P.grade({score:15,accepted:false,feedback:''}));
 assert.throws(()=>P.safeLink('https://drive.google.com.evil.test/file'));
 assert.throws(()=>P.safeLink('http://drive.google.com/file'));
 assert.throws(()=>P.pdf({name:'a.pdf',data:Buffer.alloc(450001).toString('base64')}));
 assert.throws(()=>P.pdf({name:'a.pdf',data:Buffer.from('not a pdf').toString('base64')}));
 assert.equal(P.pdf(file).name,'ejercicio.pdf');
 assert.throws(()=>P.submission({description:'hola',link:''}));
});
