'use strict';
window.CETPROReviews=(()=>{
 const L=window.CETPROLMS,{el}=L,cache=new Map(),mounts=new WeakMap();
 const labels={pending:'Pendiente de publicación',approved:'Publicada',rejected:'Requiere corrección',hidden:'Retirada'};
 const scoreText=n=>new Intl.NumberFormat('es-PE',{minimumFractionDigits:1,maximumFractionDigits:1}).format(Number(n)||0);
 const countText=n=>n+' '+(n===1?'valoración':'valoraciones');
 const stars=n=>{const x=el('span','review-stars','★'.repeat(Math.max(0,Math.min(5,Math.round(n))))+'☆'.repeat(5-Math.max(0,Math.min(5,Math.round(n)))));x.setAttribute('aria-hidden','true');return x};
 const date=v=>{const t=new Date(v);return v&&Number.isFinite(t.getTime())?new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeZone:'America/Lima'}).format(t):''};
 function summaryLine(s){const box=el('div','rating-line');if(s?.count>0){box.append(stars(s.average),el('strong','',scoreText(s.average)+'/5'),el('small','subtle','('+countText(s.count)+')'))}else box.append(el('small','subtle','Sin valoraciones aún'));return box}
 async function call(user,action,params){
  const headers={'Content-Type':'application/json'};if(user)headers.Authorization='Bearer '+await user.getIdToken();
  let res;try{res=await fetch('/api/valoraciones',{method:'POST',headers,body:JSON.stringify({action,...params}),cache:'no-store'})}catch{throw Error('No se pudo conectar con valoraciones.')}
  let data;try{data=await res.json()}catch{throw Error('La función de valoraciones aún no está disponible. Verifica el despliegue 1.9.')}
  if(!res.ok)throw Error(data.error||'No se pudo consultar las valoraciones.');return data;
 }
 async function cardRating(f,cid,box){
  try{
   let x=cache.get(cid);if(!x||Date.now()-x.at>60000){x={at:Date.now(),promise:f.getDocFromServer(f.doc(f.db,L.COURSES,cid,'rating','summary')).then(s=>s.exists()?s.data():{count:0,average:0})};cache.set(cid,x);x.promise.catch(()=>{if(cache.get(cid)===x)cache.delete(cid)})}
   const r=await x.promise;if(box.isConnected){box.replaceChildren(summaryLine(r));box.hidden=false}
  }catch{/* No bloquea el catálogo si el resumen aún no está disponible. */}
 }
 function ratingSummary(s){
  const box=el('div','review-summary'),big=el('div','review-overall'),dist=el('div','review-distribution');
  if(!s?.count){box.append(el('p','subtle','Este curso todavía no tiene valoraciones publicadas.'));return box}
  big.append(el('strong','review-number',scoreText(s.average)),stars(s.average),el('span','subtle',countText(s.count)));box.append(big);
  for(let i=5;i>=1;i--){const row=el('div','review-distribution-row'),n=s.stars?.[i-1]||0,p=el('progress');p.max=s.count;p.value=n;p.setAttribute('aria-label',i+' estrellas: '+n+' valoraciones');row.append(el('span','',i+' ★'),p,el('small','subtle',String(n)));dist.append(row)}
  box.append(dist);return box;
 }
 function reviewCard(r){const card=el('article','review-card'),head=el('div','review-head'),avatar=el('span','review-avatar','E'),info=el('div');info.append(el('strong','','Estudiante inscrito'),el('small','subtle',date(r.createdAt)));head.append(avatar,info);card.append(head,summaryLine({count:1,average:r.score}));card.lastChild.querySelector('small')?.remove();if(r.comment)card.append(el('p','review-comment',r.comment));return card}
 function reviewForm(area,data,u,c,alive,reload){
  area.replaceChildren();
  const r=data.review;
  const head=el('div','review-own-heading');head.append(el('h3','','Mi valoración'));if(r)head.append(el('span','tag '+(r.status==='approved'?'':'warning'),labels[r.status]||r.status));area.append(head);
  if(r?.reason)area.append(el('p','notice warning','Observación del administrador: '+r.reason));
  if(r?.status==='pending')area.append(el('p','subtle','Tu opinión está en revisión. Se publicará de forma anónima después de la moderación.'));
  if(r?.status==='approved')area.append(el('p','subtle','Tu opinión está publicada. Si la editas, volverá a revisión y dejará de aparecer mientras tanto.'));
  if(data.canReview){
   const form=el('form','review-form'),fieldset=el('fieldset','review-star-field'),legend=el('legend','','Califica tu experiencia'),options=el('div','review-options'),msg=el('p','error'),label=el('label','field','Comentario (opcional)'),input=el('textarea'),save=el('button','btn primary',r?'Guardar valoración':'Enviar valoración');
   fieldset.append(legend);for(let n=1;n<=5;n++){const option=el('label','review-option'),radio=el('input');radio.type='radio';radio.name='score';radio.value=n;radio.required=true;radio.checked=r?.score===n;option.append(radio,el('span','review-option-label',n+' ★'));options.append(option)}fieldset.append(options);
   input.rows=4;input.maxLength=1000;input.placeholder='¿Qué te pareció el contenido, las explicaciones o los materiales?';input.value=r?.comment||'';label.append(input);const counter=el('small','subtle');const sync=()=>counter.textContent=input.value.length+' / 1000';sync();input.oninput=sync;save.type='submit';msg.setAttribute('role','status');form.append(fieldset,label,counter,el('p','subtle','Tu nombre y correo no se mostrarán en la reseña pública. No escribas DNI, teléfono, correos ni datos de otras personas.'),msg,save);area.append(form);
   form.onsubmit=async e=>{e.preventDefault();if(!alive()||save.disabled)return;const score=Number(new FormData(form).get('score'));if(!score)return;save.disabled=true;msg.textContent='Guardando…';try{await call(u,'save',{cid:c.id,score,comment:input.value,revision:r?.revision||null});if(alive()){cache.delete(c.id);await reload()}}catch(e){if(alive()){msg.textContent=L.error(e);save.disabled=false}}};
  }else{area.append(el('p','subtle','Para enviar o editar una opinión, necesitas correo verificado, inscripción activa y haber marcado al menos una lección como completada.'));if(r){area.append(stars(r.score),el('p','review-comment',r.comment||'Sin comentario'))}}
  if(r){const del=el('button','btn secondary small','Retirar mi valoración'),status=el('p','error');del.type='button';del.onclick=async()=>{if(!alive()||!confirm('¿Retirar tu valoración? Ya no contará en el promedio del curso.'))return;del.disabled=true;try{await call(u,'remove',{cid:c.id,revision:r.revision});if(alive()){cache.delete(c.id);await reload()}}catch(e){if(alive()){status.textContent=L.error(e);del.disabled=false}}};area.append(del,status)}
 }
 function mount(root,c,u,row,uid,signIn){
  if(!root)return;const key=[c.id,u?.uid||'',u?.emailVerified||false,row?.status||''].join('|');
  if(mounts.get(root)?.key===key)return;
  const token={key},alive=()=>mounts.get(root)===token&&(uid()||'')===(u?.uid||'');mounts.set(root,token);
  const render=async()=>{if(!alive())return;root.replaceChildren(el('h2','','Valoraciones y comentarios'));
   const publicArea=el('div'),myArea=el('div','review-own');root.append(publicArea,myArea);
   const refresh=el('button','btn secondary small','Actualizar valoraciones');refresh.type='button';refresh.onclick=render;root.append(refresh);
   publicArea.append(el('p','subtle','Consultando valoraciones…'));
   if(u)myArea.append(el('p','subtle','Consultando tu valoración…'));
   else{myArea.append(el('p','','¿Ya estudiaste este curso? Comparte tu experiencia.'));const b=el('button','btn secondary','Iniciar sesión para valorar');b.onclick=signIn;myArea.append(b)}
   let cursor='',more=el('button','btn secondary small','Ver más opiniones'),list=el('div','review-list');
   const active=()=>alive()&&publicArea.isConnected;
   async function publicLoad(append=false){
    more.disabled=true;
    try{const d=await call(null,'public',{cid:c.id,...(append?{cursor}:{})});if(!active())return;
     if(!append){publicArea.replaceChildren(ratingSummary(d.summary),list);if(!d.items.length)list.append(el('p','subtle','Las opiniones aprobadas aparecerán aquí.'))}
     for(const item of d.items)list.append(reviewCard(item));cursor=d.nextCursor||'';more.remove();if(cursor)publicArea.append(more);
    }catch(e){if(active()){const msg=el('p','notice warning',L.error(e));if(!append)publicArea.replaceChildren(msg);else publicArea.append(msg)}}
    finally{more.disabled=false}
   }
   more.onclick=()=>publicLoad(true);const tasks=[publicLoad()];
   if(u)tasks.push((async()=>{try{const d=await call(u,'mine',{cid:c.id});if(active())reviewForm(myArea,d,u,c,active,render)}catch(e){if(active())myArea.replaceChildren(el('p','notice warning',L.error(e)))}})());
   await Promise.all(tasks);
  };render();
 }
 return {call,cardRating,mount,invalidate:root=>mounts.delete(root),ratingSummary,summaryLine,stars,date,labels};
})();
