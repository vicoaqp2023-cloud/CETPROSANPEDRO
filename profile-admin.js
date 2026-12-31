'use strict';
(async()=>{
 const L=window.CETPROLMS,D=window.CETPROData,P=window.CETPROProfiles,{$,el}=L;
 let f,user=null,authorized=false,rows=[],cursors=[''],index=0,next='',query='',epoch=0,detailsEpoch=0;
 L.brand();
 function notice(text,fail=false){L.showStatus('directoryNotice',text,fail)}
 function render(){
  const filter=$('directoryFilter').value,visible=rows.filter(r=>!filter||(filter==='missing'?!r.relation:r.relation===filter));
  $('directoryCount').textContent=visible.length;$('directoryProfiles').textContent=visible.filter(r=>r.hasProfile).length;$('directoryVerified').textContent=visible.filter(r=>r.emailVerified).length;
  $('directoryPageLabel').textContent='Página '+(index+1)+(query?' · Búsqueda: '+query:'');$('directoryPrev').disabled=index===0;$('directoryNext').disabled=!next;
  const out=$('directoryList');out.replaceChildren();
  if(!visible.length){out.append(el('p','empty',next?'No hay coincidencias en esta página. Continúa con Siguiente para buscar más cuentas.':'No se encontraron cuentas.'));return}
  const wrap=el('div','table-wrap'),table=el('table','directory-table'),head=el('thead'),tr=el('tr');
  for(const h of ['Estudiante','Documento / celular','Ubicación','Estudios','Ficha','Acción'])tr.append(el('th','',h));head.append(tr);table.append(head);
  const body=el('tbody');
  const td=(label,...children)=>{const n=el('td');if(label)n.dataset.label=label;n.append(...children);return n};
  for(const r of visible){
   const tr=el('tr'),person=el('div','directory-person'),avatar=el('div','account-avatar'),text=el('div');P.avatar(avatar,r.name);
   text.append(el('strong','',r.name),el('small','',r.email||'Sin correo'));
   if(r.isAdmin)text.append(P.badge('Administrador'));
   if(r.disabled)text.append(P.badge('Cuenta deshabilitada',true));else if(!r.emailVerified)text.append(P.badge('Sin verificar',true));
   person.append(avatar,text);
   const b=el('button','btn secondary small','Ver ficha');b.onclick=()=>detail(r.uid);
   tr.append(td('',person),td('Documento / celular',el('div','',r.documentMasked||'—'),el('small','',r.mobileMasked||'—')),td('Ubicación',el('div','',[r.district,r.province].filter(Boolean).join(' · ')||'—')),td('Estudios',el('div','',r.education||'—'),el('small','',[r.grade,r.relation].filter(Boolean).join(' · '))),td('Ficha',P.badge(r.hasProfile?r.completeness.percent+'%':'Sin llenar',!r.hasProfile)),td('',b));body.append(tr);
  }
  table.append(body);wrap.append(table);out.append(wrap)
 }
 async function load(){
  const t=++epoch,u=user;if(!authorized||!u)return;notice('');$('directoryList').textContent='Consultando cuentas…';$('directoryCount').textContent='—';$('directoryProfiles').textContent='—';$('directoryVerified').textContent='—';$('directoryPrev').disabled=true;$('directoryNext').disabled=true;
  try{const result=await P.call(u,'directory',{query,cursor:cursors[index]});if(t!==epoch||!authorized)return;rows=result.items;next=result.nextCursor;render()}
  catch(e){if(t===epoch){rows=[];next='';$('directoryList').replaceChildren();notice(L.error(e),true);$('directoryPrev').disabled=index===0}}
 }
 $('directorySearchForm').onsubmit=e=>{e.preventDefault();query=$('directorySearch').value.trim();cursors=[''];index=0;load()};
 $('directoryFilter').onchange=render;$('directoryRefresh').onclick=load;
 $('directoryNext').onclick=()=>{if(!next)return;cursors[index+1]=next;index++;load()};
 $('directoryPrev').onclick=()=>{if(index){index--;load()}};
 function block(title,fields){
  const section=el('section','detail-block');section.append(el('h3','',title));const grid=el('div','detail-grid');
  for(const [name,val] of fields){const item=el('div');item.append(el('small','',name),el('strong','',val||'No indicado'));grid.append(item)}section.append(grid);return section
 }
 async function detail(uid){
  if(!authorized)return;const t=++detailsEpoch,u=user,dialog=$('studentDetail'),out=$('detailContent');
  $('detailName').textContent='Consultando ficha…';out.replaceChildren(el('p','subtle','Cargando datos privados…'));if(!dialog.open)dialog.showModal();
  const alive=()=>authorized&&user?.uid===u.uid&&detailsEpoch===t&&dialog.open;
  try{
   const data=await P.call(u,'student',{uid});if(!alive())return;const p=data.profile,a=data.account;
   $('detailName').textContent=p.name||a.name||'Estudiante';out.replaceChildren();
   const header=el('div','detail-header'),avatar=el('div','account-avatar'),text=el('div');P.avatar(avatar,p.name,data.photo.src);text.append(el('strong','',a.email||'Sin correo'),el('p','subtle',data.revision?'Ficha '+data.complete.percent+'% · Actualizada '+P.formatDate(data.updatedAt):'Todavía no llenó su ficha personal.'),P.badge(a.emailVerified?'Correo verificado':'Correo sin verificar',!a.emailVerified));header.append(avatar,text);out.append(header);
   out.append(block('Datos personales',[['Nombres y apellidos',p.name],['Documento',[p.documentType,p.documentNumber].filter(Boolean).join(' ')],['Celular',p.mobile],['Grupo de edad',p.ageGroup],['Registro de cuenta',P.formatDate(a.createdAt)],['Último inicio de sesión',P.formatDate(a.lastSignIn)],['Estado',a.disabled?'Deshabilitada':'Habilitada'],['Método de acceso',a.providers.map(x=>x==='google.com'?'Google':'Correo y contraseña').join(' / ')]]));
   out.append(block('Ubicación',[['Departamento',p.department],['Provincia',p.province],['Distrito',p.district],['Dirección',p.address]]));
   out.append(block('Formación académica',[['Nivel de estudios',p.education],['Grado de secundaria',p.grade],['Colegio',p.school],['Año de culminación',p.graduationYear],['Vínculo con CETPRO',p.relation],['Ocupación',p.occupation],['Intereses',p.interests]]));
   const course=el('section','detail-block'),list=el('div');course.append(el('h3','','Cursos e historial de inscripciones'),list);out.append(course);P.courseList(f,u,uid,list,true,alive);
  }catch(e){if(alive())out.replaceChildren(el('p','error',L.error(e)))}
 }
 function close(){++detailsEpoch;if($('studentDetail').open)$('studentDetail').close();$('detailContent').replaceChildren()}
 $('closeStudent').onclick=close;$('closeStudentBottom').onclick=close;$('studentDetail').addEventListener('close',()=>{++detailsEpoch;$('detailContent').replaceChildren()});
 $('directoryLogout').onclick=()=>f.signOut(f.auth);
 try{
  f=await D.firebase();await D.ensureAdminIsolation();
  f.onAuthStateChanged(f.auth,async u=>{
   const t=++epoch;authorized=false;user=u;close();rows=[];$('directoryList').replaceChildren();$('directoryPage').hidden=true;$('directoryLoading').hidden=!u;$('directoryDenied').hidden=!!u;$('directoryLogout').hidden=!u;
   if(!u)return;
   try{
    if(!await D.checkAdmin(u))throw new Error('Esta cuenta no tiene permisos de administración.');if(t!==epoch)return;
    authorized=true;$('directoryLoading').hidden=true;$('directoryDenied').hidden=true;$('directoryPage').hidden=false;index=0;cursors=[''];query='';$('directorySearch').value='';load();
    const uid=new URLSearchParams(location.search).get('uid');if(uid&&/^[A-Za-z0-9_-]{1,120}$/.test(uid))detail(uid);
   }catch(e){if(t!==epoch)return;$('directoryLoading').hidden=true;$('directoryDenied').hidden=false;$('directoryDeniedText').textContent=L.error(e)}
  })
 }catch(e){$('directoryLoading').textContent=L.error(e)}
})();
