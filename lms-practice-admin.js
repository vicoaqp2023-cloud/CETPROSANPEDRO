'use strict';
window.CETPROPracticeAdmin=(()=>{
 const L=window.CETPROLMS,E=window.CETPROEval,P=window.CETPROPractice,{el}=L;
 async function render(out,user,cid,alive,opts={}){
  out.replaceChildren(el('p','subtle','Cargando trabajos prácticos…'));
  try{
   const d=await P.call(user,'overview',{cid});if(!alive())return;out.replaceChildren();
   out.append(el('p','notice',d.active?'Las prácticas que actives serán obligatorias para los alumnos que aún no aprobaron ese módulo. Las aprobaciones anteriores se conservan.':'Configura prácticas en los módulos que lo requieran. Se exigirán al activar las evaluaciones del curso.'));
   if(!d.modules.length){out.append(el('p','empty','Agrega lecciones al curso primero.'));return}
   const select=el('select');for(const m of d.modules)select.append(new Option(m.name+(m.enabled?' · Con práctica':' · Sin práctica'),m.id));if(d.modules.some(m=>m.id===opts.mid))select.value=opts.mid;
   out.append(P.field('Módulo del curso',select));const area=el('div');out.append(area);let dirty=false,mid=select.value,view=0;
   select.onchange=()=>{if(dirty&&!confirm('¿Descartar cambios en las instrucciones?')){select.value=mid;return}mid=select.value;dirty=false;draw()};
   async function draw(){
    const v=++view,m=d.modules.find(x=>x.id===mid);if(!m||!alive())return;area.replaceChildren();
    const form=el('form','practice-form'),enabled=el('input');enabled.type='checkbox';enabled.checked=m.enabled;enabled.disabled=m.required;const check=el('label','practice-check');check.append(enabled,el('strong','','Este módulo requiere un trabajo práctico'));form.append(check);
    const fields=el('div'),title=el('input'),instructions=el('textarea'),criteria=el('textarea');title.maxLength=160;instructions.maxLength=6000;instructions.rows=6;criteria.maxLength=2000;criteria.rows=3;title.value=m.task?.title||'';instructions.value=m.task?.instructions||'';criteria.value=m.task?.criteria||'';fields.append(P.field('Título del trabajo',title),P.field('Instrucciones para el estudiante',instructions),P.field('Criterios de calificación (opcional)',criteria));form.append(fields);
    const status=el('p','error'),save=el('button','btn primary','Guardar trabajo');save.type='submit';form.append(el('p','subtle','La práctica debe ser aceptada por el docente. Su nota puede ser de 0 a 20 sin mínimo obligatorio. El examen mantiene la nota mínima de 14.'),status,save);area.append(form);
    function sync(){fields.hidden=!enabled.checked;title.required=enabled.checked;instructions.required=enabled.checked;[title,instructions,criteria].forEach(x=>x.disabled=!enabled.checked)}
    sync();enabled.onchange=()=>{dirty=true;sync()};form.oninput=()=>dirty=true;
    form.onsubmit=async e=>{e.preventDefault();if(!alive()||save.disabled)return;
     if(d.active&&enabled.checked&&!m.required&&!confirm('¿Hacer obligatoria esta práctica? No se podrá retirar después de activarla. Los módulos ya aprobados permanecerán aprobados.'))return;
     if(d.active&&m.required&&!confirm('¿Actualizar las instrucciones? Las entregas y notas anteriores se conservarán.'))return;
     save.disabled=true;try{await P.call(user,'saveTask',{cid,mid:m.id,task:{enabled:enabled.checked,title:title.value,instructions:instructions.value,criteria:criteria.value}});if(alive()){dirty=false;L.notify('Trabajo práctico guardado.');await render(out,user,cid,alive,{mid:m.id})}}catch(e){if(alive()){status.textContent=L.error(e);save.disabled=false}}
    };
    if(m.enabled){const inbox=el('section','practice-inbox');area.append(inbox);await list(m,inbox,()=>alive()&&v===view)}
   }
   async function list(m,inbox,valid){
    let cursor='',stack=[],next='',items=[],filter='';const title=el('div','practice-inbox-title');title.append(el('h3','','Entregas del módulo'),el('p','subtle','Abre una entrega para descargar, calificar y registrar observaciones.'));inbox.append(title);
    const tools=el('div','practice-actions'),sel=el('select');for(const [a,b] of [['','Todos los estados'],['pending','Pendientes de revisión'],['revision','Corrección solicitada'],['approved','Aceptados']])sel.append(new Option(b,a));const refresh=el('button','btn secondary small','Actualizar entregas');tools.append(sel,refresh);inbox.append(tools);
    const listArea=el('div'),pagination=el('div','practice-actions'),previous=el('button','btn secondary small','Anterior'),following=el('button','btn secondary small','Siguiente');pagination.append(previous,following);inbox.append(listArea,pagination);
    const detail=el('div','practice-detail');inbox.append(detail);
    function paint(){listArea.replaceChildren();const subset=items.filter(i=>!filter||i.status===filter);if(!subset.length)listArea.append(el('p','empty',next?'No hay entregas con este filtro en esta página.':'Todavía no hay entregas con este filtro.'));for(const r of subset){const row=el('div','practice-queue-row'),info=el('div'),btn=el('button','btn secondary small',r.status==='pending'?'Revisar y calificar':'Ver entrega');info.append(el('strong','',r.studentName||'Estudiante'),el('p','subtle',r.studentEmail||''),P.badge(r.status),el('small','',' · Entrega '+r.attempt+' · '+P.date(r.submittedAt)));if(r.score!=null)info.append(el('p','subtle','Nota: '+E.score(r.score)));btn.onclick=()=>show(r);row.append(info,btn);listArea.append(row)}previous.disabled=!stack.length;following.disabled=!next;}
    async function load(){
     listArea.textContent='Cargando entregas…';detail.replaceChildren();previous.disabled=true;following.disabled=true;
     try{const data=await P.call(user,'list',{cid,mid:m.id,cursor});if(!valid())return;items=data.items;next=data.nextCursor;paint()}catch(e){if(valid())listArea.textContent=L.error(e)}
    }
    refresh.onclick=load;sel.onchange=()=>{filter=sel.value;paint()};previous.onclick=()=>{cursor=stack.pop()||'';load()};following.onclick=()=>{if(!next)return;stack.push(cursor);cursor=next;load()};
    let detailTicket=0;
    async function show(r){
     const ticket=++detailTicket;detail.replaceChildren(el('p','subtle','Consultando entrega…'));detail.scrollIntoView({behavior:'smooth',block:'nearest'});
     try{
      const data=await P.call(user,'detail',{cid,mid:m.id,uid:r.uid});if(!valid()||ticket!==detailTicket)return;
      const current=data.current;detail.replaceChildren(el('h3','',r.studentName||'Estudiante'),P.submissionBox(current,user,{cid,mid:m.id,uid:r.uid,admin:true}));
      if(current.status==='pending'){
       const form=el('form','practice-form'),grade=el('input'),feedback=el('textarea'),decision=el('select'),msg=el('p','error'),save=el('button','btn primary','Guardar calificación');
       grade.type='number';grade.min='0';grade.max='20';grade.step='.01';grade.required=true;feedback.rows=4;feedback.maxLength=2000;decision.append(new Option('Aceptar trabajo','accept'),new Option('Solicitar corrección','revision'));decision.onchange=()=>feedback.required=decision.value==='revision';save.type='submit';
       form.append(P.field('Nota del docente (0 a 20)',grade),P.field('Resultado de revisión',decision),P.field('Observaciones',feedback),el('p','subtle','Aceptar permite completar el módulo cuando el alumno también aprueba su examen; la nota de práctica no tiene mínimo. Solicitar corrección habilita una nueva entrega.'),msg,save);
       form.onsubmit=async e=>{e.preventDefault();if(!valid()||save.disabled)return;if(!confirm('¿Registrar la nota y '+(decision.value==='accept'?'aceptar el trabajo':'solicitar una corrección')+'? Se conservará en el historial.'))return;save.disabled=true;
        try{await P.call(user,'review',{cid,mid:m.id,uid:r.uid,submissionId:current.id,score:Number(grade.value),accepted:decision.value==='accept',feedback:feedback.value});if(valid()){L.notify('Calificación guardada.');await load();await show(r)}}catch(e){if(valid()){msg.textContent=L.error(e);save.disabled=false}}
       };detail.append(form)
      }
      if(data.history?.length>1){const history=el('details','progress-module');history.append(el('summary','','Historial de entregas'));for(const row of data.history.filter(x=>x.id!==current.id))history.append(P.submissionBox(row,user,{cid,mid:m.id,uid:r.uid,admin:true}));detail.append(history)}
     }catch(e){if(valid()&&ticket===detailTicket)detail.replaceChildren(el('p','error',L.error(e)))}
    }
    await load()
   }
   draw();
  }catch(e){if(alive())out.replaceChildren(el('p','notice warning',L.error(e)))}
 }
 return {render};
})();
