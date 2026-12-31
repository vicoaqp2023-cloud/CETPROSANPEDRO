'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{choose}=require('../lms-resume.js');
const lessons=[{id:'a',mid:'m1'},{id:'b',mid:'m1'},{id:'c',mid:'m2'},{id:'d',mid:'m2'}];
const plan={active:true,previous:{m1:'',m2:'m1'},modules:[{id:'m1',lessons:['a','b']},{id:'m2',lessons:['c','d']}]};
const input=(done,lastId,passed=[],preferred=null)=>({lessons,done:new Set(done),plan,state:{passed,results:{}},lastId,preferred});
test('Reanuda la última lección abierta sin completarla',()=>assert.deepEqual(choose(input([],'b')),{kind:'lesson',index:1,source:'last'}));
test('Al completar retoma la siguiente disponible, incluyendo un módulo aprobado',()=>{
 assert.equal(choose(input(['a'],'a')).index,1);assert.equal(choose(input(['a','b'],'b',['m1'])).index,2);
});
test('La reanudación nunca desbloquea un módulo sin aprobar; indica evaluación pendiente',()=>{
 assert.deepEqual(choose(input(['a','b'],'c')),{kind:'assessment',mid:'m1'});
 assert.equal(choose(input([],'c',[],'d')).index,0);
 assert.deepEqual(choose(input(['a','b','c','d'],'d',['m1','m2'])),{kind:'finished'});
});
test('Lección eliminada o sin actividad: recupera la primera disponible; selección manual válida',()=>{
 assert.equal(choose(input(['a'],'deleted')).index,1);assert.equal(choose(input(['a'],'a',[],'a')).index,0);
});
test('Curso sin plan: siguiente lección y repaso al terminar',()=>{
 const raw={...input(['a','b'],'b'),plan:null};assert.equal(choose(raw).index,2);
 assert.equal(choose({...raw,done:new Set(['a','b','c','d']),lastId:'d'}).index,3);
});
