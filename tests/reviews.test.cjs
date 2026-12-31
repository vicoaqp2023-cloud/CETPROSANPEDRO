'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),R=require('../server/reviews-core.cjs');
const data=new Map(),course='cetpro_lms_courses/c1',enroll=u=>'cetpro_lms_enrollments/'+u+'__c1',summary=course+'/rating/summary',priv=u=>course+'/reviews/'+u;
let clock=0;const clone=x=>x===undefined?undefined:structuredClone(x);
const snap=p=>({id:p.split('/').at(-1),exists:data.has(p),data:()=>clone(data.get(p))});
class Ref{
 constructor(p,kind='doc',q={orders:[]}){this.p=p;this.kind=kind;this.q=q}
 collection(n){return new Ref(this.p+'/'+n,'collection')}
 doc(n){return new Ref(this.p+'/'+n)}
 orderBy(key,dir='asc'){return new Ref(this.p,this.kind,{...this.q,orders:[...this.q.orders,{key,dir}]})}
 where(key,op,val){return new Ref(this.p,this.kind,{...this.q,filter:{key,val}})}
 limit(limit){return new Ref(this.p,this.kind,{...this.q,limit})}
 startAfter(cursor){return new Ref(this.p,this.kind,{...this.q,cursor})}
}
function read(r){
 if(r.kind==='doc')return snap(r.p);
 let docs=[...data.keys()].filter(k=>k.startsWith(r.p+'/')&&!k.slice(r.p.length+1).includes('/')).map(snap);
 if(r.q.filter)docs=docs.filter(x=>x.data()[r.q.filter.key]===r.q.filter.val);
 const key=(x,k)=>k==='__name__'?x.id:x.data()[k];
 docs.sort((a,b)=>{for(const {key:k,dir} of r.q.orders){const av=key(a,k),bv=key(b,k);if(av!==bv)return (av>bv?1:-1)*(dir==='desc'?-1:1)}return 0});
 if(r.q.cursor){const i=docs.findIndex(x=>x.id===(typeof r.q.cursor==='string'?r.q.cursor:r.q.cursor.id));if(i>=0)docs=docs.slice(i+1);else docs=docs.filter(x=>x.id>r.q.cursor)}
 return {docs:docs.slice(0,r.q.limit??docs.length)};
}
const db={collection:n=>new Ref(n,'collection'),async runTransaction(fn){const writes=[];let written=false;const result=await fn({get:async r=>{assert.equal(written,false,'Firestore transactions must read before writing');return read(r)},set:(r,v)=>{written=true;writes.push([r.p,clone(v)])},delete:r=>{written=true;writes.push([r.p,undefined])}});for(const [p,v] of writes){if(v===undefined)data.delete(p);else data.set(p,v)}return result}};
const auth={async verifyIdToken(token,revoked){assert.equal(revoked,true);if(!['admin','a','b','outsider','unverified','inactive','noprog'].includes(token))throw Error();return {uid:token,email_verified:token!=='unverified'}}};
const orig=Module._load;Module._load=function(n,...args){
 if(n==='firebase-admin/app')return {initializeApp:x=>x,cert:x=>x,getApps:()=>[{name:'cetpro-valoraciones'}]};
 if(n==='firebase-admin/auth')return {getAuth:()=>auth};
 if(n==='firebase-admin/firestore')return {getFirestore:()=>db,FieldValue:{serverTimestamp:()=>++clock},FieldPath:{documentId:()=>'__name__'}};
 return orig.call(this,n,...args)
};const api=require('../api/valoraciones.js');Module._load=orig;
async function req(token,action,params={},method='POST'){
 let status=200,body;await api({method,headers:{authorization:token?'Bearer '+token:''},body:{action,cid:'c1',...params}},{setHeader(){},status(n){status=n;return this},json(v){body=v}});return {status,body}
}
function setup(){
 data.clear();data.set(course,{status:'published'});data.set('cetpro_web_admins/admin',{active:true});
 for(const u of ['a','b','unverified','inactive','noprog']){data.set(enroll(u),{uid:u,courseId:'c1',status:u==='inactive'?'pending':'active',name:'Estudiante '+u,email:u+'@example.test'});if(u!=='noprog')data.set(enroll(u)+'/progress/l1',{completedAt:1})}
}
const moderation=(u,decision,reason='',revision=data.get(priv(u))?.revision)=>req('admin','moderate',{uid:u,decision,reason,revision});
const save=(u,score,comment,revision=null)=>req(u,'save',{score,comment,revision});
test('Valoraciones: inscripción y avance requeridos, moderación anónima, promedio exacto, edición, retiro y privacidad',async()=>{
 setup();assert.equal((await req(null,'save',{score:5})).status,401);
 for(const u of ['outsider','unverified','inactive','noprog'])assert.equal((await save(u,5,'Hola')).status,403);
 assert.equal((await req('a','mine',{uid:'b'})).status,403);
 assert.equal((await req('a','adminList')).status,403);
 assert.equal((await req('a','moderate',{uid:'a',decision:'approve'})).status,403);
 assert.equal((await req(null,'public')).body.summary.count,0);
 assert.equal((await save('a',5,'Excelente')).status,200);
 assert.equal((await save('a',4,'Otro comentario')).status,409);
 assert.equal((await req(null,'public')).body.items.length,0);
 assert.equal((await req('admin','adminList',{status:'pending'})).body.items.length,1);
 assert.equal((await moderation('a','approve','', 'stale')).status,409);
 assert.equal((await moderation('a','approve')).status,200);
 let pub=(await req(null,'public')).body;assert.deepEqual(pub.summary,{count:1,average:5,stars:[0,0,0,0,1]});
 assert.deepEqual(Object.keys(pub.items[0]).sort(),['comment','createdAt','score']);
 assert.equal((await save('b',1,'No me gustó')).status,200);
 assert.equal((await moderation('b','approve')).status,200);
 assert.equal(data.get(summary).average,3);assert.equal(data.get(summary).count,2);
 // Editing approved opinion removes its old contribution until reviewed again.
 const old=data.get(priv('a')).revision;
 assert.equal((await save('a',4,'Aprendí bastante',old)).status,200);
 assert.equal(data.get(summary).average,1);assert.equal(data.get(summary).count,1);
 assert.equal((await moderation('a','reject','')).status,400);
 assert.equal((await moderation('a','reject','Quita datos personales')).status,200);
 assert.equal((await req('a','mine')).body.review.status,'rejected');
 assert.equal((await req(null,'public')).body.items.length,1);
 assert.equal((await save('a',4,'Comentario corregido',data.get(priv('a')).revision)).status,200);
 assert.equal((await moderation('a','approve')).status,200);assert.equal(data.get(summary).average,2.5);
 assert.equal((await moderation('b','hide','Contiene datos personales')).status,200);assert.equal(data.get(summary).average,4);
 assert.equal((await req('a','remove',{revision:'bad'})).status,409);
 data.set(enroll('a'),{uid:'a',courseId:'c1',status:'revoked'});
 assert.equal((await req('a','remove',{revision:data.get(priv('a')).revision})).status,200);assert.equal(data.get(summary).count,0);
 assert.equal((await req('a','mine')).body.review,null);
 data.set(course,{status:'archived'});assert.equal((await req(null,'public')).status,404);
});
test('Paginación de opiniones públicas y filtros administrativos',async()=>{
 setup();
 for(let i=0;i<16;i++){const uid='u'+String(i).padStart(2,'0');data.set(priv(uid),{status:'approved',score:3,comment:'OK',revision:'r',publicId:'p'+i});data.set(course+'/publishedReviews/p'+i,{score:3,comment:'OK',publishedAt:i})}
 data.set(summary,{count:16,average:3,total:48,stars:[0,0,16,0,0]});
 const first=(await req(null,'public')).body;assert.equal(first.items.length,12);assert.ok(first.nextCursor);
 assert.equal((await req(null,'public',{cursor:first.nextCursor})).body.items.length,4);
 assert.equal((await req('admin','adminList',{status:'pending'})).body.items.length,0);
 assert.equal((await req('admin','adminList',{status:'approved'})).body.items.length,16);
});
test('Validación de notas, texto, motivos y resumen',()=>{
 for(const v of [0,6,2.5,'5'])assert.throws(()=>R.review({score:v,comment:'bien'}));
 assert.throws(()=>R.review({score:5,comment:'https://example.test'}));
 assert.throws(()=>R.review({score:5,comment:'x'.repeat(1001)}));
 assert.deepEqual(R.review({score:1,comment:''}),{score:1,comment:''});
 assert.throws(()=>R.decision({decision:'hide',reason:''}));
 assert.throws(()=>R.tally(null,5,null));
 assert.equal(R.tally(R.tally(null,null,1),null,4).average,2.5);
});
