'use strict';
const {fail,id}=require('./evaluation-core.cjs');
const PROFILE='cetpro_lms_profiles',PHOTO_PATH='private',PHOTO_DOC='photo';
const LIMIT=160000;
const EDUCATION=['','Secundaria en curso','Secundaria culminada','Educación técnica en curso','Educación técnica culminada','Educación superior en curso','Educación superior culminada','Otra situación'];
const RELATION=['','Estudiante CETPRO','Egresado CETPRO','Público general'];
const AGE=['','Menor de 18','18 años o más'];
const DOCS=['','DNI','CE','Pasaporte','Otro'];
const FIELDS={name:140,documentType:20,documentNumber:20,mobile:24,department:80,province:80,district:80,address:220,ageGroup:24,education:60,grade:10,school:160,graduationYear:4,relation:32,occupation:100,interests:280};
function text(v,max,key){if(v===undefined)v='';if(typeof v!=='string')fail('Campo inválido: '+key);v=v.trim();if(v.length>max||/[\u0000-\u001f\u007f]/.test(v))fail('Revisa el campo '+key+'.');return v}
function normalize(raw,year=new Date().getUTCFullYear()){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!(Object.hasOwn(FIELDS,k))))fail('Datos de perfil inválidos.');
 const p={};for(const [k,max] of Object.entries(FIELDS))p[k]=text(raw[k],max,k);
 if(p.name.length<2)fail('Ingresa tus nombres y apellidos.');
 if(!DOCS.includes(p.documentType)||!EDUCATION.includes(p.education)||!RELATION.includes(p.relation)||!AGE.includes(p.ageGroup))fail('Selecciona las opciones válidas del perfil.');
 if(!p.documentType&&p.documentNumber)fail('Selecciona el tipo de documento.');
 if(p.documentType==='DNI'&&p.documentNumber&&!/^\d{8}$/.test(p.documentNumber))fail('El DNI debe tener exactamente 8 dígitos.');
 if(p.documentNumber&&!/^[A-Za-z0-9-]{3,20}$/.test(p.documentNumber))fail('Ingresa un número de documento válido.');
 p.documentNumber=p.documentNumber.toUpperCase();
 if(p.mobile){p.mobile=p.mobile.replace(/[()\s-]/g,'');if(!/^\+?\d{7,15}$/.test(p.mobile))fail('Ingresa un número de celular válido.');}
 if(p.education==='Secundaria en curso'){if(p.grade&&!['1°','2°','3°','4°','5°'].includes(p.grade))fail('Selecciona un grado de secundaria.');p.graduationYear=''}
 else p.grade='';
 if(!p.education||p.education==='Otra situación'){p.school='';p.graduationYear=''}
 if(p.graduationYear&&(!/^\d{4}$/.test(p.graduationYear)||+p.graduationYear<1940||+p.graduationYear>year))fail('Revisa el año de culminación de secundaria.');
 return p;
}
function completeness(p){
 const keys=['name','documentNumber','mobile','department','province','district','education','relation'];
 if(p?.education==='Secundaria en curso')keys.push('grade','school');
 else if(p?.education&&p.education!=='Otra situación')keys.push('school');
 const filled=keys.filter(k=>typeof p?.[k]==='string'&&p[k].trim()).length;
 return {filled,total:keys.length,percent:Math.round(filled/keys.length*100)};
}
function googlePhoto(user){
 const provider=user?.providerData?.find(p=>p.providerId==='google.com');const raw=provider?.photoURL;
 if(typeof raw!=='string'||raw.length>2048)return '';
 try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname.endsWith('.googleusercontent.com')?u.href:''}catch{return ''}
}
function photoData(raw){
 if(typeof raw!=='string'||raw.length>LIMIT||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(raw))fail('La imagen debe ser JPEG comprimida (máximo 120 KB).');
 const b=Buffer.from(raw.slice(23),'base64');
 if(b.length<12||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)fail('El archivo no es una imagen JPEG válida.');
 // Reject huge/invalid dimensions even if supplied outside the browser.
 let i=2,valid=false;
 while(i+4<b.length){if(b[i++]!==255)break;while(b[i]===255)i++;const m=b[i++];if(m===0xda||m===0xd9)break;if(i+2>b.length)break;const len=b.readUInt16BE(i);if(len<2||i+len>b.length)break;if([0xc0,0xc1,0xc2].includes(m)&&len>=7){const h=b.readUInt16BE(i+3),w=b.readUInt16BE(i+5);valid=h>=1&&w>=1&&h<=400&&w<=400;break}i+=len}
 if(!valid)fail('La foto debe tener como máximo 400 × 400 píxeles.');
 return raw;
}
function account(u){return {uid:u.uid,email:u.email||'',name:u.displayName||'',emailVerified:u.emailVerified===true,disabled:u.disabled===true,createdAt:u.metadata?.creationTime||'',lastSignIn:u.metadata?.lastSignInTime||'',googleAvailable:!!googlePhoto(u),providers:(u.providerData||[]).map(p=>p.providerId).filter(x=>['password','google.com'].includes(x))}}
function profile(raw,u){const out={};for(const k of Object.keys(FIELDS))out[k]=typeof raw?.[k]==='string'?raw[k]:'';if(!out.name)out.name=u?.displayName||'';return out}
function mask(value){return value?('••••'+value.slice(-4)):''}
function summary(u,p,isAdmin){const pp=profile(p,u);return {...account(u),name:pp.name||u.email||'Sin nombre',documentMasked:mask(pp.documentNumber),mobileMasked:mask(pp.mobile),district:pp.district,province:pp.province,education:pp.education,grade:pp.grade,relation:pp.relation,completeness:completeness(pp),hasProfile:!!p,isAdmin:!!isAdmin};}
function matches(u,p,q){
 if(!q)return true;
 const term=q.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const values=[u.email,u.displayName,p?.name,p?.documentNumber,p?.mobile,p?.district,p?.province,p?.school,p?.relation];
 return values.some(v=>String(v||'').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(term))
}
module.exports={PROFILE,PHOTO_PATH,PHOTO_DOC,LIMIT,FIELDS,EDUCATION,RELATION,AGE,DOCS,normalize,completeness,googlePhoto,photoData,account,profile,summary,matches,id,fail};
