'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module');
const dbdata=new Map(),app={name:'cetpro-perfiles'};
const time=()=>({mockTimestamp:true}),clone=v=>v===undefined?undefined:structuredClone(v);
const snap=p=>({exists:dbdata.has(p),data:()=>clone(dbdata.get(p)),id:p.split('/').at(-1)});
class Ref{constructor(p){this.p=p}collection(n){return new Ref(this.p+'/'+n)}doc(n){return new Ref(this.p+'/'+n)}async get(){return snap(this.p)}}
const db={collection:n=>new Ref(n),async getAll(...refs){return refs.map(r=>snap(r.p))},async runTransaction(fn){const pending=[];const result=await fn({get:async r=>snap(r.p),set:(r,v)=>pending.push([r.p,clone(v)]),delete:r=>pending.push([r.p,undefined])});for(const [p,v] of pending){if(v===undefined)dbdata.delete(p);else dbdata.set(p,v)}return result}};
const users=['admin','alice','bob','new','unverified'].map(uid=>({uid,email:uid+'@example.test',displayName:uid,emailVerified:uid!=='unverified',metadata:{creationTime:'2026-01-01T00:00:00Z'},providerData:uid==='alice'?[{providerId:'google.com',photoURL:'https://lh3.googleusercontent.com/a/photo'}]:[{providerId:'password'}]}));
const auth={async verifyIdToken(t){if(!users.some(u=>u.uid===t))throw Error('bad');return {uid:t}},async getUser(uid){const u=users.find(u=>u.uid===uid);if(!u){const e=Error();e.code='auth/user-not-found';throw e}return u},async listUsers(n,cursor){const i=Number(cursor||0);return {users:users.slice(i,i+n),pageToken:i+n<users.length?String(i+n):undefined}}};
const orig=Module._load;Module._load=function(n,...args){if(n==='firebase-admin/app')return {initializeApp:()=>app,cert:v=>v,getApps:()=>[app]};if(n==='firebase-admin/auth')return {getAuth:()=>auth};if(n==='firebase-admin/firestore')return {getFirestore:()=>db,FieldValue:{serverTimestamp:time}};return orig.call(this,n,...args)};
const api=require('../api/perfil.js');Module._load=orig;
async function req(token,action,extra={}){let status=200,body;await api({method:'POST',headers:{authorization:token?'Bearer '+token:''},body:{action,...extra}},{setHeader(){},status(n){status=n;return this},json(v){body=v}});return {status,body}}
const p={name:'Alice Ejemplo',documentType:'DNI',documentNumber:'12345678',mobile:'999999999',address:'Domicilio privado',education:'Secundaria en curso',grade:'3°',school:'Colegio de prueba'};
const photo='data:image/jpeg;base64,'+Buffer.from([255,216,255,192,0,8,8,1,64,1,64,1,255,217]).toString('base64');
test('API perfiles: aislamiento, registro opcional, administrador solo consulta, foto y concurrencia',async()=>{
 dbdata.set('cetpro_web_admins/admin',{active:true});
 assert.equal((await req(null,'mine')).status,401);
 assert.equal((await req('alice','directory')).status,403);
 assert.equal((await req('bob','student',{uid:'alice'})).status,403);
 assert.equal((await req('alice','mine',{uid:'bob'})).status,400);
 let mine=await req('alice','mine');assert.equal(mine.body.revision,0);assert.equal(mine.body.photo.src,'https://lh3.googleusercontent.com/a/photo');
 assert.equal((await req('unverified','save',{profile:p,revision:0,accept:true})).status,403);
 assert.equal((await req('alice','save',{profile:p,revision:0,accept:false})).status,400);
 let first=await req('alice','save',{profile:p,revision:0,accept:true,photoAction:'upload',photo});
 assert.equal(first.status,200);assert.equal(first.body.revision,1);assert.equal(first.body.photo.src,photo);
 assert.ok(!('jpeg' in dbdata.get('cetpro_lms_profiles/alice')));
 assert.equal((await req('alice','save',{profile:p,revision:0,accept:true})).status,409);
 assert.equal((await req('bob','save',{uid:'alice',profile:p,revision:1,accept:true})).status,400);
 assert.equal((await req('admin','save',{uid:'alice',profile:p,revision:1,accept:true})).status,400);
 assert.equal((await req('bob','mine')).body.profile.documentNumber,'');
 const listing=await req('admin','directory');assert.equal(listing.body.items.length,5);assert.ok(listing.body.items.some(r=>r.uid==='new'&&!r.hasProfile));
 assert.ok(!JSON.stringify(listing.body).includes('Domicilio privado'));assert.ok(!JSON.stringify(listing.body).includes(photo));assert.ok(listing.body.items.find(r=>r.uid==='alice').documentMasked==='••••5678');
 const filtered=await req('admin','directory',{query:'12345678'});assert.deepEqual(filtered.body.items.map(i=>i.uid),['alice']);
 const detail=await req('admin','student',{uid:'alice'});assert.equal(detail.body.profile.address,'Domicilio privado');assert.equal(detail.body.photo.src,photo);
 let removed=await req('alice','save',{profile:{name:'Alice Ejemplo'},revision:1,accept:true,photoAction:'none'});assert.equal(removed.status,200);assert.equal(removed.body.photo.src,'');assert.equal(dbdata.has('cetpro_lms_profiles/alice/private/photo'),false);
 let google=await req('alice','save',{profile:p,revision:2,accept:true,photoAction:'google'});assert.equal(google.status,200);assert.equal(google.body.photo.src,'https://lh3.googleusercontent.com/a/photo');
 dbdata.set('cetpro_web_admins/admin',{active:false});assert.equal((await req('admin','directory')).status,403);
});
