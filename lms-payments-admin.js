'use strict';
(async()=>{
 const L=window.CETPROLMS,D=window.CETPROData,{$,el,records,error}=L;
 let f,user=null,authorized=false,busy=false,requests=[],courses=new Map(),selected=null,epoch=0,configDirty=false,configLoaded=false,requestsLoaded=false;
 L.brand();
 const show=id=>{for(const k of ['loading','login','denied','admin'])$(k).hidden=k!==id};
 const notice=(msg,fail=false)=>L.showStatus('adminNotice',msg,fail);
 const isPaid=r=>Number.isInteger(r.amountCents)&&r.amountCents>0;
 const verified=r=>isPaid(r)&&!!r.verifiedAt;
 function controls(){const pending=selected?.status==='pending';$('approve').disabled=busy||!pending||!$('verifyCheck').checked;$('reject').disabled=busy||!['awaiting','pending'].includes(selected?.status);$('closeReview').disabled=busy;$('refresh').disabled=busy;$('saveSettings').disabled=busy||!configDirty||!configLoaded}
 async function adminGuard(){if(!authorized||!user||!await D.checkAdmin(f.auth.currentUser))throw new Error('La cuenta no tiene permisos administrativos.')}
 async function run(fn,success){if(!authorized||busy)return;busy=true;controls();notice('');try{await adminGuard();await fn();if(success)notice(success)}catch(e){notice(error(e),true);if($('reviewDialog').open)$('reviewStatus').textContent=error(e)}finally{busy=false;controls()}}
 function setWallets(raw){const w=L.walletConfig(raw);for(const m of ['yape','plin']){$(m+'Enabled').checked=w[m].enabled===true;$(m+'Number').value=w[m].number||'';$(m+'Holder').value=w[m].holder||'';}configDirty=false;configLoaded=true;walletRequirements();controls()}
 function walletRequirements(){for(const m of ['yape','plin']){$(m+'Number').required=$(m+'Enabled').checked;$(m+'Holder').required=$(m+'Enabled').checked}}
 $('settingsForm').oninput=()=>{configDirty=true;walletRequirements();controls()};
 $('settingsForm').onsubmit=e=>{e.preventDefault();run(async()=>{
  const w={};for(const m of ['yape','plin']){const x={enabled:$(m+'Enabled').checked,number:$(m+'Number').value.trim(),holder:$(m+'Holder').value.trim()};if(x.number&&!/^9\d{8}$/.test(x.number))throw new Error('Ingresa un celular peruano válido para '+L.walletName(m)+'.');if(x.enabled&&!L.validWallet(x))throw new Error('Completa el número y titular de '+L.walletName(m)+'.');w[m]=x.enabled?x:{enabled:false,number:'',holder:''}}
  if(!confirm('Se mostrarán los datos de los medios habilitados a quienes generen nuevas órdenes. Los medios deshabilitados quedarán sin datos públicos. ¿Guardar?'))return;
  await f.setDoc(L.paymentConfigRef(f),{...w,updatedAt:f.serverTimestamp()});setWallets(w);notice('Medios de pago guardados.');
 })};
 function rowsFor(s){return requests.filter(r=>isPaid(r)&&(s==='all'||(s==='verified'?verified(r):r.status===s)))}
 function draw(){
  $('pendingCount').textContent=requestsLoaded?String(rowsFor('pending').length):'—';$('awaitingCount').textContent=requestsLoaded?String(rowsFor('awaiting').length):'—';$('totalVerified').textContent=requestsLoaded?L.money(rowsFor('verified').reduce((n,r)=>n+r.amountCents,0)):'—';
  const q=$('search').value.trim().toLowerCase(),state=$('statusFilter').value,rows=rowsFor(state).filter(r=>[r.name,r.email,courses.get(r.courseId),r.operation,r.recipient].join(' ').toLowerCase().includes(q)).sort((a,b)=>(L.millis(b.submittedAt||b.createdAt)||0)-(L.millis(a.submittedAt||a.createdAt)||0));
  const out=$('requestList');out.replaceChildren();if(!requestsLoaded){out.append(el('p','empty','Cargando órdenes de pago…'));return}if(!rows.length){out.append(el('p','empty','No hay órdenes en este estado.'));return}
  const wrap=el('div','table-wrap'),table=el('table'),head=el('tr');['Participante / curso','Importe','Método / operación','Estado','Acción'].forEach(x=>head.append(el('th','',x)));const header=el('thead');header.append(head);table.append(header);
  const tbody=el('tbody');for(const r of rows){const tr=el('tr'),identity=el('td'),payment=el('td'),stateCell=el('td'),action=el('td');
   identity.append(el('strong','',r.name||'Participante'),el('small','table-line',r.email||''),el('small','table-line',courses.get(r.courseId)||r.courseId));
   payment.append(el('strong','',L.walletName(r.method)),el('small','table-line',r.operation||'Sin reportar'),el('small','table-line',L.peruDate(r.submittedAt||r.createdAt)));
   stateCell.append(el('span','tag '+(verified(r)?'':'warning'),L.statusName(r.status)));
   const b=el('button','btn secondary small',['pending','awaiting'].includes(r.status)?'Revisar':'Ver detalle');b.onclick=()=>{if(!busy)review(r)};action.append(b);
   tr.append(identity,el('td','amount-cell',L.money(r.amountCents)),payment,stateCell,action);tbody.append(tr)
  }table.append(tbody);wrap.append(table);out.append(wrap);
 }
 async function load({config=false}={}){
  const ticket=epoch;const [cs,rs,ps]=await Promise.all([f.getDocsFromServer(f.collection(f.db,L.COURSES)),f.getDocsFromServer(f.collection(f.db,L.ENROLLMENTS)),config?f.getDocFromServer(L.paymentConfigRef(f)):Promise.resolve(null)]);
  if(epoch!==ticket)return;courses=new Map(records(cs).map(c=>[c.id,c.title]));requests=records(rs);requestsLoaded=true;if(config&&ps)setWallets(ps.exists()?ps.data():{});draw()
 }
 $('refresh').onclick=()=>run(()=>load({config:!configDirty}),'Datos actualizados.');
 $('statusFilter').onchange=draw;$('search').oninput=draw;
 function review(r){
  selected=r;$('reviewTitle').textContent=r.status==='pending'?'Verificar pago':'Detalle de la orden';
  const d=$('reviewDetails');d.replaceChildren();for(const [label,value] of [['Participante',r.name],['Correo',r.email],['Curso',courses.get(r.courseId)||r.courseId],['Importe',L.money(r.amountCents)],['Método',L.walletName(r.method)],['Cuenta receptora',r.recipient+' · '+r.recipientName],['Operación',r.operation||'Sin reportar'],['Orden creada',L.peruDate(r.createdAt)],['Vencimiento de la cotización',L.peruDate(L.millis(r.createdAt)+86400000)],['Reporte recibido',L.peruDate(r.submittedAt)],['Estado',L.statusName(r.status)],...(r.verifiedAt?[['Confirmado el',L.peruDate(r.verifiedAt)]]:[]),...(r.reason?[['Observación',r.reason]]:[])]){const line=el('div','review-line');line.append(el('small','',label),el('strong','',value||'—'));d.append(line)}
  $('approvalArea').hidden=r.status!=='pending';$('rejectArea').hidden=!['pending','awaiting'].includes(r.status);$('verifyCheck').checked=false;$('rejectReason').value='';$('reviewStatus').textContent='';controls();if(!$('reviewDialog').open)$('reviewDialog').showModal()
 }
 $('verifyCheck').onchange=controls;
 $('closeReview').onclick=()=>{if(!busy)$('reviewDialog').close()};
 $('reviewDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 $('approve').onclick=()=>{if(!selected||selected.status!=='pending'||!$('verifyCheck').checked)return;const id=selected.id;run(async()=>{
  const ref=f.doc(f.db,L.ENROLLMENTS,id),snap=await f.getDocFromServer(ref);if(!snap.exists())throw new Error('No se encuentra la orden.');const r=snap.data();
  if(r.status!=='pending'||r.operation!==selected.operation||r.amountCents!==selected.amountCents||r.recipient!==selected.recipient||r.method!==selected.method)throw new Error('La orden cambió. Cierra y actualiza la lista antes de verificar.');
  const claim=f.doc(f.db,L.PAYMENT_REFS,L.paymentKey(r)),exists=await f.getDocFromServer(claim);if(exists.exists())throw new Error('La operación ya está registrada como confirmada. No la utilices para otra inscripción.');
  const batch=f.writeBatch(f.db);batch.set(claim,{enrollmentId:id,verifiedAt:f.serverTimestamp(),verifiedBy:user.uid});batch.update(ref,{status:'active',verifiedAt:f.serverTimestamp(),verifiedBy:user.uid});await batch.commit();$('reviewDialog').close();selected=null;await load();
 },'Pago confirmado. El participante ya tiene acceso al curso.')};
 $('reject').onclick=()=>{if(!selected||!['awaiting','pending'].includes(selected.status))return;const reason=$('rejectReason').value.trim(),id=selected.id;if(!reason){$('reviewStatus').textContent='Escribe el motivo de la observación.';return;}if(!confirm('¿Observar esta orden y permitir que el participante solicite una nueva? El acceso seguirá bloqueado.'))return;run(async()=>{await f.updateDoc(f.doc(f.db,L.ENROLLMENTS,id),{status:'rejected',reason,rejectedAt:f.serverTimestamp(),rejectedBy:user.uid});$('reviewDialog').close();selected=null;await load()},'Orden observada. El participante podrá consultar el motivo.')};
 $('loginForm').onsubmit=async e=>{e.preventDefault();$('loginBtn').disabled=true;$('loginError').textContent='';try{await f.signInWithEmailAndPassword(f.auth,$('email').value.trim(),$('password').value);$('password').value=''}catch(e){$('loginError').textContent=error(e)}finally{$('loginBtn').disabled=false}};
 async function logout(){if(busy||(configDirty&&!confirm('Hay cambios de medios de pago sin guardar. ¿Cerrar sesión?')))return;try{await f.signOut(f.auth)}catch(e){L.notify(error(e))}}
 $('logout').onclick=logout;$('deniedLogout').onclick=logout;
 try{
  f=await D.firebase();await D.ensureAdminIsolation();f.auth.languageCode='es';
  f.onAuthStateChanged(f.auth,async u=>{const ticket=++epoch;authorized=false;user=u;requests=[];courses=new Map();configDirty=false;configLoaded=false;requestsLoaded=false;selected=null;if($('reviewDialog').open)$('reviewDialog').close();$('logout').hidden=!u;if(!u){show('login');return}show('loading');try{if(!await D.checkAdmin(u))throw new Error('Esta cuenta no está autorizada como administrador del CETPRO.');if(ticket!==epoch)return;authorized=true;await load({config:true});if(ticket!==epoch)return;show('admin')}catch(e){if(ticket!==epoch)return;authorized=false;$('deniedText').textContent=error(e);show('denied')}});
 }catch(e){$('loading').textContent=error(e);$('loading').classList.add('error')}
})();
