'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),C=require('../server/profile-core.cjs');
const minimal={name:'Estudiante de prueba'};
test('El registro no exige DNI, celular o domicilio',()=>{
 const p=C.normalize(minimal);assert.equal(p.documentNumber,'');assert.equal(p.mobile,'');assert.equal(p.address,'');assert.equal(C.completeness(p).percent,13)
});
test('DNI válido y campo opcional para CE',()=>{
 assert.equal(C.normalize({...minimal,documentType:'DNI',documentNumber:'12345678'}).documentNumber,'12345678');
 assert.throws(()=>C.normalize({...minimal,documentType:'DNI',documentNumber:'1234567'}));
 assert.throws(()=>C.normalize({...minimal,documentNumber:'12345678'}));
 assert.equal(C.normalize({...minimal,documentType:'CE',documentNumber:'aa-7788'}).documentNumber,'AA-7788')
});
test('Condiciones del nivel académico y normalización de celular',()=>{
 const p=C.normalize({...minimal,education:'Secundaria en curso',grade:'2°',school:'Colegio de prueba',graduationYear:'2020',mobile:'+51 999-123-456'});
 assert.equal(p.grade,'2°');assert.equal(p.graduationYear,'');assert.equal(p.mobile,'+51999123456');
 const q=C.normalize({...minimal,education:'Secundaria culminada',grade:'2°',school:'Colegio de prueba',graduationYear:'2024'},2026);
 assert.equal(q.grade,'');assert.equal(q.graduationYear,'2024');
 assert.throws(()=>C.normalize({...minimal,education:'Secundaria culminada',graduationYear:'2030'},2026));
});
test('Rechaza rol, notas, correo, UID u otros campos inyectados',()=>{
 for(const k of ['active','role','email','uid','score','status','admin'])assert.throws(()=>C.normalize({...minimal,[k]:'abc'}));
});
test('Google photo restringida al proveedor y host de Google',()=>{
 assert.equal(C.googlePhoto({photoURL:'https://lh3.googleusercontent.com/example'}),'');
 assert.equal(C.googlePhoto({providerData:[{providerId:'google.com',photoURL:'https://lh3.googleusercontent.com/a/profile'}]}),'https://lh3.googleusercontent.com/a/profile');
 assert.equal(C.googlePhoto({providerData:[{providerId:'google.com',photoURL:'https://lh3.googleusercontent.com.evil.example/a'}]}),'');
 assert.equal(C.googlePhoto({providerData:[{providerId:'google.com',photoURL:'https://someone@lh3.googleusercontent.com/a'}]}),'')
});
test('Valida dimensiones y foto JPEG limitada',()=>{
 // Minimal synthetic JPEG marker bytes for testing the validation, not a usable photo.
 function marker(w,h){const b=Buffer.from([255,216,255,192,0,8,8,h>>8,h&255,w>>8,w&255,1,255,217]);return 'data:image/jpeg;base64,'+b.toString('base64')}
 assert.equal(C.photoData(marker(320,320)),marker(320,320));
 assert.throws(()=>C.photoData(marker(401,320)));
 assert.throws(()=>C.photoData('data:image/svg+xml;base64,AAAA'));
 assert.throws(()=>C.photoData('data:image/jpeg;base64,'+'A'.repeat(160000)));
});
test('Resumen oculta parte del documento y celular, no incluye foto privada',()=>{
 const u={uid:'demo',email:'demo@example.test',displayName:'Daniel Ejemplo'},p=C.normalize({...minimal,documentType:'DNI',documentNumber:'12345678',mobile:'999123456',address:'Dirección privada',school:'Colegio'});
 const s=C.summary(u,p,false);assert.equal(s.documentMasked,'••••5678');assert.equal(s.mobileMasked,'••••3456');assert.ok(!('address' in s));assert.ok(!('photo' in s));assert.ok(!('documentNumber' in s));assert.ok(C.matches(u,p,'12345678'));
});
