'use strict';
(()=>{
 const api=window.CETPROData,$=id=>document.getElementById(id);
 const visibleFields=api.schema.filter(f=>!f.key.startsWith("course_")&&f.key!=="aula_tag");
 const sections=[...new Set(visibleFields.map(f=>f.group))];
 let data=api.decode({}),original=api.decode({}),changedMedia=new Set(),section='media',busy=false,loadingImage=0,cloud=api.configured(),fb=null,sessionEpoch=0;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const show=id=>{for(const k of ['loadingPanel','loginPanel','deniedPanel','editor'])$(k).hidden=k!==id};
 const feedback=(msg,isError=false)=>{$('saveStatus').textContent=msg;$('saveStatus').classList.toggle('error',isError)};
 const dirty=()=>JSON.stringify(data.fields)!==JSON.stringify(original.fields)||changedMedia.size>0;
 function refreshStatus(){
  const d=dirty();$('dirtyLabel').textContent=d?'Cambios sin guardar':'Sin cambios pendientes';
  $('saveDetails').textContent=cloud?'Los cambios se reflejarán en la página pública al recargar.':'Los cambios se guardan solo en este navegador.';
  $('saveBtn').disabled=busy||loadingImage>0||!d;$('discard').disabled=busy||loadingImage>0||!d;
  $('restoreSection').disabled=busy||loadingImage>0;document.querySelectorAll('#contentPane input,#contentPane textarea,#contentPane button').forEach(el=>el.disabled=busy||loadingImage>0);$('saveBtn').textContent=busy?'Guardando…':cloud?'Publicar cambios':'Guardar en este navegador';
 }
 function markMedia(key){if((data.media[key]||'')===(original.media[key]||''))changedMedia.delete(key);else changedMedia.add(key);refreshStatus()}
 function nav(){let el=$('navGroups');for(const group of sections){let b=document.createElement('button');b.className='nav-item';b.dataset.section=group;b.textContent=group;el.append(b)}document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{if(busy||loadingImage)return;section=b.dataset.section;render()})}
 function render(){
  document.querySelectorAll('[data-section]').forEach(b=>{b.classList.toggle('active',b.dataset.section===section);b.setAttribute('aria-current',b.dataset.section===section?'page':'false')});
  $('sectionTitle').textContent=section==='media'?'Logo e imágenes':section;
  $('sectionDescription').textContent=section==='media'?'Pega una URL HTTPS directa de cada imagen y verifica la vista previa antes de publicar.':'Edita los textos de esta sección. Los datos se aplican al sitio sin modificar su diseño.';
  const pane=$('contentPane');pane.replaceChildren();
  if(section==='media'){const grid=document.createElement('div');grid.className='media-grid';for(const m of api.mediaSchema)grid.append(mediaCard(m));pane.append(grid)}else{
   if(section==='Aula digital'){const help=document.createElement('p');help.textContent='Los cursos se muestran automáticamente desde CETPRO Virtual. ';const link=document.createElement('a');link.href='admin-cursos.html';link.textContent='Administrar cursos';link.style.fontWeight='700';link.style.color='#117e71';help.append(link);pane.append(help)}
   const grid=document.createElement('div');grid.className='fields';
   for(const f of visibleFields.filter(f=>f.group===section)){
    const box=document.createElement('div');box.className='field'+(f.kind==='long'?' wide':'');
    const label=document.createElement('label');label.className='field-label';label.htmlFor=f.key;label.textContent=f.label;
    const input=document.createElement(f.kind==='long'?'textarea':'input');input.id=f.key;input.maxLength=f.max;if(f.kind==='long')input.rows=4;else input.type=f.kind==='email'?'email':'text';input.value=data.fields[f.key]??f.default;
    const count=document.createElement('small');count.textContent=input.value.length+' / '+f.max;
    input.oninput=()=>{data.fields[f.key]=input.value;count.textContent=input.value.length+' / '+f.max;refreshStatus()};box.append(label,input,count);grid.append(box)
   }pane.append(grid)
  }refreshStatus()
 }
 function originalPreview(el,m){
  el.className='media-preview '+m.class;el.style.removeProperty('background-image');el.replaceChildren();
  if(m.key==='logo'){const mark=document.createElement('span');mark.className='brand-icon';mark.textContent='SP';el.append(mark)}
  else if(m.default)el.style.backgroundImage='url("'+m.default+'")';
 }
 function previewURL(el,m,value,status){
  originalPreview(el,m);
  const url=api.normalizeMedia(value);if(!url)return;
  const img=document.createElement('img');img.alt='Vista previa de '+m.label;img.referrerPolicy='no-referrer';
  img.onload=()=>{if(img.parentNode!==el)return;el.classList.add('custom');el.style.removeProperty('background-image');if(status)status.textContent='Vista previa cargada';};
  img.onerror=()=>{if(img.parentNode!==el)return;originalPreview(el,m);if(status)status.textContent='No se puede cargar la imagen. Revisa que el enlace sea directo y público.';};
  el.replaceChildren(img);el.classList.add('custom');img.src=url;
 }
 function testImage(url,label){
  return new Promise((resolve,reject)=>{
   const img=new Image();img.referrerPolicy='no-referrer';
   const timeout=setTimeout(()=>{img.onload=null;img.onerror=null;reject(new Error('La imagen tarda demasiado: '+label+'. Usa un enlace directo y público.'))},10000);
   img.onload=()=>{clearTimeout(timeout);resolve(true)};
   img.onerror=()=>{clearTimeout(timeout);reject(new Error('No se pudo cargar la imagen de '+label+'. Comprueba que la URL sea directa y pública.'))};
   img.src=url;
  })
 }
 function mediaCard(m){
  const card=document.createElement('article');card.className='media-card';
  const preview=document.createElement('div');const status=document.createElement('div');status.className='media-caption';status.setAttribute('aria-live','polite');
  status.textContent=data.media[m.key]?'URL personalizada':'Imagen original';previewURL(preview,m,data.media[m.key],status);
  const body=document.createElement('div');body.className='media-body';
  const h=document.createElement('h3');h.textContent=m.label;
  const desc=document.createElement('p');desc.textContent=m.description;
  const label=document.createElement('label');label.className='field-label';label.htmlFor='media-'+m.key;label.textContent='URL de imagen';
  const input=document.createElement('input');input.id='media-'+m.key;input.type='url';input.maxLength=2048;input.placeholder='https://…/imagen.webp';input.value=data.media[m.key]||'';input.autocomplete='off';
  const actions=document.createElement('div');actions.className='media-actions';
  const verify=document.createElement('button');verify.type='button';verify.className='button primary small';verify.textContent='Verificar imagen';
  input.oninput=()=>{const val=input.value.trim();if(val)data.media[m.key]=val;else delete data.media[m.key];markMedia(m.key);status.textContent=val?'URL modificada. Verifica la imagen.':'Se conservará la imagen original.';input.setCustomValidity(val&&!api.validMedia(val)?'Ingresa un enlace HTTPS válido.':'');};
  verify.onclick=async()=>{if(busy||loadingImage)return;const raw=input.value.trim(),url=api.normalizeMedia(raw);if(!raw){originalPreview(preview,m);status.textContent='Imagen original';return}if(!url){feedback('Ingresa una URL HTTPS válida para '+m.label+'.',true);input.focus();return}
   loadingImage++;refreshStatus();status.textContent='Comprobando enlace…';
   try{await testImage(url,m.label);data.media[m.key]=url;input.value=url;markMedia(m.key);previewURL(preview,m,url,status);feedback('Imagen verificada. Publica los cambios para aplicarla.')}
   catch(e){originalPreview(preview,m);status.textContent=e.message;feedback(e.message,true)}
   finally{loadingImage--;refreshStatus()}
  };
  const restore=document.createElement('button');restore.className='button secondary small';restore.textContent='Usar original';restore.onclick=()=>{if(busy||loadingImage)return;delete data.media[m.key];markMedia(m.key);render()};
  body.append(h,desc,label,input,actions,status);actions.append(verify,restore);card.append(preview,body);return card;
 }
 function begin(snapshot){original=clone(snapshot);data=clone(snapshot);changedMedia=new Set();section='media';$('modePill').textContent=cloud?'Firebase conectado':'Demostración local';$('modeAlert').hidden=cloud;$('signOut').hidden=!cloud;show('editor');render();feedback('')}
 $('restoreSection').onclick=()=>{if(busy||loadingImage)return;if(!confirm('¿Restaurar los valores originales de esta sección? Los cambios se aplicarán al guardar.'))return;if(section==='media'){for(const m of api.mediaSchema){delete data.media[m.key];markMedia(m.key)}}else for(const f of visibleFields.filter(x=>x.group===section))data.fields[f.key]=f.default;render();feedback('Sección restaurada. Guarda los cambios para aplicarlos.')};
 $('discard').onclick=()=>{if(!dirty()||busy||!confirm('¿Descartar todos los cambios pendientes?'))return;data=clone(original);changedMedia.clear();render();feedback('Cambios descartados.')};
 $('saveBtn').onclick=async()=>{
  if(busy||loadingImage||!dirty())return;
  const email=data.fields.contact_email.trim(),wa=data.fields.contact_whatsapp.trim();
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){section='Admisión y contacto';render();feedback('Verifica el correo institucional.',true);return}
  if(wa&&!/^\+?\d{9,15}$/.test(wa)){section='Admisión y contacto';render();feedback('WhatsApp requiere código de país y número, sin espacios.',true);return}
  for(const m of api.mediaSchema){
   const v=data.media[m.key];if(v&&!api.validMedia(v)){section='media';render();feedback('URL inválida de '+m.label+'. Utiliza un enlace HTTPS directo.',true);$('media-'+m.key)?.focus();return}
  }
  const snapshot=api.decode(data),mediaToSave=new Set(changedMedia);busy=true;refreshStatus();feedback('Verificando imágenes y guardando…');
  try{await Promise.all(api.mediaSchema.filter(m=>mediaToSave.has(m.key)&&snapshot.media[m.key]).map(m=>testImage(snapshot.media[m.key],m.label)));if(cloud)await api.publish(snapshot);else api.setLocal(snapshot);original=clone(snapshot);data=clone(snapshot);changedMedia.clear();feedback(cloud?'Cambios publicados correctamente. Recarga la página pública para verlos.':'Cambios guardados en este navegador. Abre la página pública en otra pestaña.')}
  catch(e){feedback(e.code==='permission-denied'?'Publicación rechazada. Revisa los permisos de Firebase.':e.message||'No se pudo guardar. Intenta de nuevo.',true)}
  finally{busy=false;render()}
 };
 window.addEventListener('beforeunload',e=>{if(dirty()||busy){e.preventDefault();e.returnValue=''}});
 nav();
 const logout=async()=>{if(busy||loadingImage)return;if(dirty()&&!confirm('Hay cambios pendientes. ¿Cerrar sesión sin guardarlos?'))return;try{data=clone(original);changedMedia.clear();await fb.signOut(fb.auth)}catch(e){feedback('No se pudo cerrar sesión.',true)}};
 $('signOut').onclick=logout;$('retrySession').onclick=logout;
 $('loginForm').onsubmit=async e=>{e.preventDefault();if(!fb)return;$('loginBtn').disabled=true;$('loginError').textContent='';try{await fb.signInWithEmailAndPassword(fb.auth,$('email').value.trim(),$('password').value);$('password').value=''}catch(e){$('loginError').textContent='No se pudo iniciar sesión. Verifica tu correo, contraseña y configuración de Firebase.'}finally{$('loginBtn').disabled=false}};
 async function init(){
  if(!cloud){begin(api.getLocal());return}
  try{fb=await api.firebase();fb.onAuthStateChanged(fb.auth,async user=>{const epoch=++sessionEpoch;if(!user){show('loginPanel');$('signOut').hidden=true;return}
   show('loadingPanel');try{await api.ensureAdminIsolation();const allowed=await api.checkAdmin(user);if(epoch!==sessionEpoch)return;if(!allowed){$('deniedMessage').textContent='Tu cuenta está autenticada, pero falta activar el documento cetpro_web_admins con tu UID en Firestore.';show('deniedPanel');return}
    const snapshot=await api.readCloud();if(epoch===sessionEpoch)begin(snapshot)
   }catch(e){if(epoch!==sessionEpoch)return;$('deniedMessage').textContent=e.code==='cetpro/unsafe-rules'?e.message:'No se pudo verificar el acceso o cargar el contenido. Revisa las reglas de cetpro_web y cetpro_web_admins, y la conexión a Firebase.';show('deniedPanel')}
  })}catch(e){$('deniedMessage').textContent='No se pudo conectar con Firebase. Verifica firebase-config.js y tu conexión.';show('deniedPanel');$('retrySession').hidden=true}
 }
 init();
})();
