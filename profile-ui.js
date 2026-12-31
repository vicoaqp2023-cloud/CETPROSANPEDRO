'use strict';
window.CETPROProfiles=(()=>{
 const L=window.CETPROLMS,D=window.CETPROData,E=window.CETPROEval,{$,el}=L;
 const fields=['name','documentType','documentNumber','mobile','department','province','district','address','ageGroup','education','grade','school','graduationYear','relation','occupation','interests'];
 const initials=name=>String(name||'SP').trim().split(/\s+/).slice(0,2).map(n=>n[0]||'').join('').toUpperCase()||'SP';
 function imageSource(s){
  if(typeof s!=='string')return '';
  if(s.length<=160000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s))return s;
  try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname.endsWith('.googleusercontent.com')?u.href:''}catch{return ''}
 }
 function avatar(node,name,src=''){
  const safe=imageSource(src);if(node.dataset.image===safe&&safe&&node.querySelector('img'))return;node.replaceChildren(document.createTextNode(initials(name)));node.dataset.image=safe;if(!safe)return;
  const img=el('img');img.alt='Foto de perfil';img.referrerPolicy='no-referrer';img.onload=()=>{if(node.dataset.image===safe)node.replaceChildren(img)};img.onerror=()=>{};node.dataset.image=safe;img.src=safe;
 }
 async function call(user,action,data={}){
  if(!user)throw new Error('Inicia sesión para continuar.');const token=await user.getIdToken();
  let r;try{r=await fetch('/api/perfil',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({action,...data}),cache:'no-store'})}catch{throw new Error('No se pudo conectar con la función de perfiles.')}
  let result;try{result=await r.json()}catch{throw new Error('La función de perfiles no está disponible. Revisa que la versión 1.7 esté desplegada en Vercel.')}
  if(!r.ok)throw new Error(result.error||'No se pudo completar la solicitud.');return result;
 }
 function formatDate(value){const t=new Date(value).getTime();return value&&Number.isFinite(t)?new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Lima'}).format(new Date(t)):'—'}
 const badge=(label,warning=false)=>el('span','tag'+(warning?' warning':''),label);
 function complete(p){
  const keys=['name','documentNumber','mobile','department','province','district','education','relation'];
  if(p.education==='Secundaria en curso')keys.push('grade','school');else if(p.education&&p.education!=='Otra situación')keys.push('school');
  const filled=keys.filter(k=>p[k]?.trim()).length;return {filled,total:keys.length,percent:Math.round(filled/keys.length*100)};
 }
 async function compress(file){
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw new Error('Selecciona una imagen JPG, PNG o WebP de hasta 10 MB.');
  const url=URL.createObjectURL(file);
  try{
   const img=new Image();img.src=url;await img.decode();
   const side=Math.min(img.naturalWidth,img.naturalHeight);if(!side||img.naturalWidth*img.naturalHeight>50000000)throw new Error('La imagen es demasiado grande. Elige otra.');
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=320;const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320);
   ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,320,320);
   for(const quality of [.86,.72,.55,.4]){const data=canvas.toDataURL('image/jpeg',quality);if(data.length<=160000&&data.startsWith('data:image/jpeg;base64,'))return data}
   throw new Error('No se pudo comprimir la imagen. Prueba con otra foto.')
  }finally{URL.revokeObjectURL(url)}
 }
 async function courseList(f,user,uid,out,admin=false,alive=()=>true){
  out.replaceChildren(el('p','subtle','Cargando inscripciones…'));
  try{
   const snap=await f.getDocsFromServer(f.query(f.collection(f.db,L.ENROLLMENTS),f.where('uid','==',uid)));
   if(!alive())return;
   const rows=L.records(snap).filter(x=>x.status!=='canceled').sort((a,b)=>(L.millis(b.createdAt)||0)-(L.millis(a.createdAt)||0));
   out.replaceChildren();
   if(!rows.length){out.append(el('p','empty','Todavía no hay inscripciones.'));return}
   let offset=0;const box=el('div');out.append(box);
   const more=el('button','btn secondary small','Ver más cursos');more.type='button';out.append(more);
   async function page(){
    more.disabled=true;
    const group=rows.slice(offset,offset+8);offset+=group.length;
    for(const r of group){
     const section=el('div','profile-course'),info=el('div','course-info'),title=el('h3','','Curso inscrito'),details=el('p','subtle','Inscripción: '+L.date(r.createdAt));
     info.append(title,badge(L.statusName(r.status),r.status!=='active'),details);section.append(info);box.append(section);
     try{
      const cs=await f.getDocFromServer(L.courseRef(f,r.courseId));
      if(!alive())return;
      if(cs.exists()){
       const c=cs.data();title.textContent=c.title||'Curso inscrito';
       if(!admin&&c.status==='published'){const a=el('a','btn '+(r.status==='active'?'primary':'secondary')+' small',r.status==='active'?'Continuar curso':'Ver curso');a.href=r.status==='active'?L.resumeHref(r.courseId):L.courseHref(r.courseId);section.append(a)}
       if(admin){const a=el('a','btn secondary small','Gestionar curso');a.href='admin-cursos.html?curso='+encodeURIComponent(r.courseId);section.append(a)}
       if(r.status==='active'||admin){
        const [progress,outline]=await Promise.all([f.getDocsFromServer(f.collection(f.db,L.ENROLLMENTS,r.id,'progress')),f.getDocsFromServer(f.collection(f.db,L.COURSES,r.courseId,'syllabus'))]);
        if(!alive())return;
        const ids=new Set(outline.docs.map(d=>d.id)),n=progress.docs.filter(d=>ids.has(d.id)).length,total=ids.size;
        if(total){const p=el('progress');p.max=total;p.value=n;p.setAttribute('aria-label','Lecciones completadas');info.append(p,el('p','',n+' de '+total+' lecciones · '+Math.round(n/total*100)+'%'))}
        else info.append(el('p','subtle',progress.size+' lecciones marcadas · temario pendiente'));
        try{const [plan,state]=await Promise.all([f.getDocFromServer(E.planRef(f,r.courseId)),f.getDocFromServer(E.stateRef(f,r.id))]);if(!alive())return;const data=E.data(plan),passed=E.data(state)?.passed||[];if(data?.active){const totalModules=data.modules.length;info.append(el('p','subtle',passed.length+' de '+totalModules+' módulos aprobados'+(passed.length===totalModules?' · Curso completado':'')))}}catch{}
       }
      }else title.textContent='Curso no disponible';
     }catch{if(alive())info.append(el('p','subtle','No se pudo consultar el detalle del curso.'));}
    }
    if(alive()){more.hidden=offset>=rows.length;more.disabled=false}
   }
   more.onclick=page;await page();
  }catch(e){if(alive())out.replaceChildren(el('p','error',L.error(e)))}
 }
 return {fields,call,avatar,badge,complete,formatDate,compress,courseList};
})();
