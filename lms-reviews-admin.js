'use strict';
window.CETPROReviewAdmin=(()=>{
 const L=window.CETPROLMS,V=window.CETPROReviews,{el}=L;
 async function render(out,u,cid,alive){
  out.replaceChildren();const overall=el('div'),tools=el('div','review-admin-tools'),select=el('select'),refresh=el('button','btn secondary small','Actualizar'),list=el('div'),nav=el('div','practice-actions'),prev=el('button','btn secondary small','Anterior'),next=el('button','btn secondary small','Siguiente');
  select.setAttribute('aria-label','Filtrar estado');for(const [v,t] of [['pending','Pendientes de revisión'],['approved','Publicadas'],['rejected','Observadas'],['hidden','Retiradas'],['all','Todas']])select.append(new Option(t,v));tools.append(select,refresh);nav.append(prev,next);out.append(overall,tools,list,nav);
  let cursor='',stack=[],nextCursor='',generation=0;
  async function load(){const g=++generation;list.textContent='Cargando valoraciones…';prev.disabled=next.disabled=true;
   try{const d=await V.call(u,'adminList',{cid,status:select.value,cursor});if(!alive()||g!==generation)return;overall.replaceChildren(V.ratingSummary(d.summary));list.replaceChildren();nextCursor=d.nextCursor||'';if(!d.items.length)list.append(el('p','empty','No hay valoraciones en este estado.'));for(const r of d.items)list.append(card(r,g));prev.disabled=!stack.length;next.disabled=!nextCursor}
   catch(e){if(alive()&&g===generation)list.textContent=L.error(e)}
  }
  function card(r,g){
   const box=el('article','review-admin-card'),header=el('div','review-admin-head'),person=el('div'),badge=el('span','tag '+(r.status==='approved'?'':'warning'),V.labels[r.status]||r.status);
   person.append(el('strong','',r.name),el('p','subtle',r.email));header.append(person,badge);box.append(header,V.summaryLine({count:1,average:r.score}),el('p','review-comment',r.comment||'Sin comentario'),el('small','subtle',V.date(r.updatedAt)));
   if(r.reason)box.append(el('p','notice warning','Motivo: '+r.reason));
   if(r.status==='pending'||r.status==='approved'){
    const form=el('form','review-moderation'),label=el('label','field','Motivo de observación o retiro (obligatorio para retirar)'),reason=el('textarea'),msg=el('p','error'),buttons=el('div','practice-actions');reason.rows=2;reason.maxLength=500;reason.placeholder='Ej. elimina datos personales de la opinión.';label.append(reason);form.append(label,buttons,msg);
    const valid=()=>alive()&&generation===g&&box.isConnected;
    const action=(choice,text,cls)=>{const b=el('button','btn '+cls+' small',text);b.type='button';b.onclick=async()=>{if(!valid())return;if(choice!=='approve'&&!reason.value.trim()){msg.textContent='Escribe un motivo para que el estudiante pueda corregir su opinión.';return}if(!confirm(choice==='approve'?'¿Publicar esta opinión anónima?':choice==='reject'?'¿Solicitar corrección de la opinión?':'¿Retirar esta opinión publicada del promedio?'))return;const controls=[...form.querySelectorAll('button,textarea')];controls.forEach(x=>x.disabled=true);try{await V.call(u,'moderate',{cid,uid:r.uid,revision:r.revision,decision:choice,reason:reason.value});if(valid()){L.notify('Valoración actualizada.');await load()}}catch(e){if(valid()){msg.textContent=L.error(e);controls.forEach(x=>x.disabled=false)}}};return b};
    if(r.status==='pending')buttons.append(action('approve','Publicar','primary'),action('reject','Solicitar corrección','secondary'));else buttons.append(action('hide','Retirar de publicación','secondary'));box.append(form);
   }
   return box
  }
  select.onchange=()=>{cursor='';stack=[];load()};refresh.onclick=()=>{cursor='';stack=[];load()};prev.onclick=()=>{cursor=stack.pop()||'';load()};next.onclick=()=>{if(nextCursor){stack.push(cursor);cursor=nextCursor;load()}};await load()
 }
 return {render};
})();
