'use strict';
const icons={
 brand:'<path d="M4 20V7l8-4 8 4v13M4 8l8 4 8-4M12 12v9M7 11v5m10-5v5" stroke-width="2.1"/>',
 pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',moon:'<path d="M20.8 14.5A9 9 0 0 1 9.5 3.2 9 9 0 1 0 20.8 14.5Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
 checkcircle:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5 5-5"/>',spark:'<path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Zm7 0v4m-2-2h4"/>',
 graduation:'<path d="m2 10 10-5 10 5-10 5-10-5Zm4 2v5c4 3 8 3 12 0v-5m4-2v7"/>',book:'<path d="M3 5h7l2 2 2-2h7v14h-7l-2 1.5L10 19H3zM12 7v13"/>',
 laptop:'<rect x="5" y="3" width="14" height="13" rx="2"/><path d="m5 16-3 5h20l-3-5M9 21h6"/>',users:'<path d="M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3m20 0v-3a4 4 0 0 0-3-3.9"/><circle cx="9" cy="7" r="4"/><path d="M16 3a4 4 0 0 1 0 8"/>',message:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-4a8.5 8.5 0 1 1 15-4.5Z"/><path d="M9 11h6M9 15h3"/>',
 chevron:'<path d="m9 6 6 6-6 6"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2z"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
 scissors:'<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="m8.5 9 11 11M8.5 15 20 4M14 10l6-6"/>',tool:'<path d="m14 5 3 3 3-3a6 6 0 0 1-7 8L6 20a2.1 2.1 0 0 1-3-3l7-7a6 6 0 0 1 4-8z"/>',lightbulb:'<path d="M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0c-.8.6-1 1.2-1 2H9c0-.8-.2-1.4-1-2Z"/>',
 briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 13h18M10 13v2h4v-2"/>',brain:'<path d="M12 4a4 4 0 0 0-7 2 4 4 0 0 0-2 7 4 4 0 0 0 3 6 4 4 0 0 0 6 1V4Zm0 0a4 4 0 0 1 7 2 4 4 0 0 1 2 7 4 4 0 0 1-3 6 4 4 0 0 1-6 1M6 6l2 2m-2 7 2 2m10-11-2 2m2 7-2 2"/>',
 code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',chart:'<path d="M3 3v18h18M7 15l4-5 4 3 5-7m-4 0h4v4"/>',file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h8"/>',
 checklist:'<path d="M10 5h10M10 12h10M10 19h10M3 5l2 2 3-4M3 12l2 2 3-4M3 19l2 2 3-4"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',
};
function renderIcons(root=document){root.querySelectorAll('i[data-icon]').forEach(el=>{const path=icons[el.dataset.icon];if(path)el.innerHTML='<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>'})}
renderIcons();
const $=sel=>document.querySelector(sel);
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function upper(s){return s.charAt(0).toUpperCase()+s.slice(1)}
let store=(()=>{try{return window.localStorage}catch{return null}})();
const read=(k,d)=>{try{return JSON.parse(store.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{store.setItem(k,JSON.stringify(v))}catch{}};
let theme=read('cetpro-theme','light');
function applyTheme(){document.documentElement.dataset.theme=theme;$('.theme-toggle i').dataset.icon=theme==='dark'?'sun':'moon';$('.theme-toggle').setAttribute('aria-label',theme==='dark'?'Activar tema claro':'Activar tema oscuro');renderIcons($('.theme-toggle'))}
applyTheme();
$('.theme-toggle').onclick=()=>{theme=theme==='dark'?'light':'dark';save('cetpro-theme',theme);applyTheme()};
const menu=$('.menu-toggle'), nav=$('.nav');
menu.onclick=()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',open);menu.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');menu.querySelector('i').dataset.icon=open?'x':'menu';renderIcons(menu)};
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{if(nav.classList.contains('open'))menu.click()}));
if('IntersectionObserver' in window){const menuLinks=[...nav.querySelectorAll('a')];let obs=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){menuLinks.forEach(a=>a.classList.toggle('active',a.hash==='#'+e.target.id))}})},{rootMargin:'-20% 0px -45% 0px'});menuLinks.forEach(a=>{const sect=$(a.hash);if(sect)obs.observe(sect)})}
let currentFilter='all';
const normalized=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function filterPrograms(){let match=0;let q=normalized($('#programSearch').value.trim());document.querySelectorAll('.programcard').forEach(card=>{let show=(currentFilter==='all'||card.dataset.cat===currentFilter)&&normalized(card.dataset.search+' '+card.textContent).includes(q);card.hidden=!show;if(show)match++});$('#noResults').hidden=match!==0}
document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{currentFilter=b.dataset.filter;document.querySelectorAll('.filter').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',x===b)});filterPrograms()});
$('#programSearch').oninput=filterPrograms;
const programs={
 tech:{title:'Soporte Técnico y Operaciones de Centros de Cómputo',type:'Tecnología e informática',desc:'Orienta tu formación hacia el uso, mantenimiento y soporte de equipos de cómputo y herramientas digitales.',skills:['Operación de sistemas y aplicaciones','Diagnóstico básico y mantenimiento de equipos','Soluciones digitales y soporte a usuarios','Organización de información y buenas prácticas de seguridad']},
 textil:{title:'Corte y Ensamblaje',type:'Diseño y producción textil',desc:'Desarrolla conocimientos y destrezas para elaborar prendas, empleando técnicas de confección y criterios de calidad.',skills:['Medición, trazado y corte de materiales','Operación segura de máquinas de costura','Ensamblaje y acabados de prendas','Organización de un taller y emprendimiento textil']},
 belleza:{title:'Peluquería y Barbería',type:'Estética y cuidado personal',desc:'Explora técnicas de peluquería y barbería para ofrecer servicios con criterios de higiene, estética y atención al cliente.',skills:['Cuidado del cabello y cuero cabelludo','Técnicas de corte y peinado','Barbería y diseño de estilos','Higiene, organización del servicio y atención al cliente']}
};
const dialog=$('#dialog'), content=$('#dialogContent');
function open(html){content.innerHTML=html;renderIcons(content);if(!dialog.open)dialog.showModal();content.querySelector('h2')?.focus();dialog.scrollTop=0}
function title(label,heading){return '<div class="eyebrow dark">'+esc(label)+'</div><h2 id="dialogTitle" tabindex="-1">'+esc(heading)+'</h2>'}
$('.close-dialog').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
function program(id){const p=programs[id];open(title(p.type,p.title)+'<p>'+esc(p.desc)+'</p><h3>¿Qué habilidades puedes desarrollar?</h3><ul>'+p.skills.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul><div class="dialog-note">Ciclo: Auxiliar Técnico · Modalidad presencial. Contenidos orientativos. Consulta en el CETPRO por módulos, horarios, vacantes y requisitos vigentes.</div><button class="button primary" id="chooseProgram">Solicitar orientación</button>');$('#chooseProgram').onclick=()=>orientacion(id)}
function orientacion(id=''){open(title('Admisión','Prepara tu consulta')+'<p>Selecciona el programa que te interesa y prepara un mensaje para consultar directamente con la institución.</p><form id="orientationForm"><label class="formlabel" for="interest">Programa de interés</label><select id="interest" required><option value="">Seleccionar programa</option>'+Object.entries(programs).map(([key,p])=>'<option value="'+key+'" '+(key===id?'selected':'')+'>'+esc(p.title)+'</option>').join('')+'<option value="otro">Aún no lo he decidido</option></select><label class="formlabel" for="question">¿Qué información necesitas?</label><select id="question"><option>Horarios, requisitos y vacantes</option><option>Duración y módulos de formación</option><option>Documentos para la matrícula</option><option>Información general de admisión</option></select><label class="formlabel" for="extra">Consulta adicional (opcional)</label><textarea id="extra" rows="3" placeholder="Escribe tu duda" maxlength="500"></textarea><button class="button primary" type="submit">Preparar mensaje</button></form><div class="dialog-note" style="margin-top:15px">Esta herramienta no realiza una matrícula ni envía mensajes automáticamente. No requiere datos personales.</div><div id="orientationResult"></div>');$('#orientationForm').onsubmit=e=>{e.preventDefault();const interest=$('#interest').value;const msg='Buenos días, '+(window.CETPRO_CONTENT?.institution_name||'CETPRO San Pedro de Aplao')+'. Me gustaría recibir información sobre '+(programs[interest]?.title||'sus programas de estudios')+'. Mi consulta es sobre: '+$('#question').value+'.'+($('#extra').value.trim()?' '+$('#extra').value.trim():'')+' Muchas gracias.';showOutput('orientationResult',msg,'consulta-admision.txt')}}
function vocacion(){open(title('Orientación vocacional','¿Qué te gustaría hacer?')+'<p>Elige la actividad que más llama tu atención. Te mostraremos la especialidad que podrías explorar.</p><form id="vocForm">'+[['tech','Resolver problemas con tecnología','Me interesa utilizar computadoras y herramientas digitales.'],['textil','Crear con mis manos','Me gusta diseñar, cortar, coser y confeccionar.'],['belleza','Transformar estilos','Me atrae la estética, el cuidado personal y la atención a clientes.']].map(([key,t,d])=>'<label class="radio-option"><input type="radio" name="voc" value="'+key+'" required><span><strong>'+t+'</strong><small>'+d+'</small></span></label>').join('')+'<button class="button primary" type="submit">Ver recomendación</button></form><p class="dialog-note">La recomendación es orientativa y no sustituye una evaluación vocacional profesional.</p>');$('#vocForm').onsubmit=e=>{e.preventDefault();const id=new FormData(e.target).get('voc');program(id)}}
const lessons={
 ia:{title:'Inteligencia artificial aplicada',items:[['Comprender la IA','La IA generativa crea contenido según patrones aprendidos. Verifica los resultados antes de utilizarlos y evita incluir información personal. Actividad: identifica dos tareas de tu especialidad que podrían apoyarse con IA.'],['Formular una buena instrucción','Describe el objetivo, contexto, formato y restricciones. Actividad: escribe una instrucción para preparar material de estudio y revisa si es suficientemente precisa.'],['Evaluar el resultado','Contrasta los datos con fuentes confiables, corrige los errores y adapta el resultado. Actividad: elabora tres criterios para revisar una respuesta generada.']]},
 web:{title:'Creación de páginas web',items:[['Estructura con HTML','HTML define títulos, párrafos, enlaces e imágenes. Actividad: escribe el esquema de una página para tu especialidad.'],['Estilo con CSS','CSS define colores, espaciado, tamaño y distribución. Actividad: elige una paleta de tres colores con buen contraste.'],['Interactividad con JavaScript','JavaScript responde a acciones como pulsar botones. Actividad: imagina una interacción útil para el sitio de un pequeño negocio.']]},
 negocio:{title:'Emprendimiento digital',items:[['Identifica una necesidad','Observa un problema y define a quién ayudarías. Actividad: redacta una necesidad concreta de tu comunidad.'],['Define tu producto o servicio','Explica qué ofreces, para quién y por qué es útil. Actividad: redacta una propuesta de valor en una oración.'],['Crea un plan básico','Elige un canal digital, registra ingresos y gastos y mide resultados. Actividad: anota tres acciones para iniciar tu emprendimiento.']]}
};
let progress=read('cetpro-progress',{});
function updateProgress(id){const val=Array.isArray(progress[id])?progress[id].length:0;$('#bar-'+id).style.width=(val/3*100)+'%';$('#progress-'+id).textContent=val+' de 3 actividades'}
Object.keys(lessons).forEach(updateProgress);
function lesson(id){const l=lessons[id];if(!l)return;progress[id]=Array.isArray(progress[id])?progress[id]:[];open(title('Aula digital · demostración',l.title)+'<p>Lee cada actividad y márcala al completarla. Tu progreso se guarda en este navegador.</p><div class="lesson-count" id="lessonCount">'+progress[id].length+' de 3 completadas</div>'+l.items.map(([t,d],i)=>'<label class="lesson-check"><input type="checkbox" data-step="'+i+'" '+(progress[id].includes(i)?'checked':'')+'><span class="lesson-text"><strong>'+esc(t)+'</strong>'+esc(d)+'</span></label>').join('')+'<div class="dialog-note" style="margin-top:15px">Contenido de muestra. No otorga constancia ni certificación.</div>');content.querySelectorAll('[data-step]').forEach(c=>c.onchange=()=>{progress[id]=[...content.querySelectorAll('[data-step]:checked')].map(x=>Number(x.dataset.step));save('cetpro-progress',progress);updateProgress(id);$('#lessonCount').textContent=progress[id].length+' de 3 completadas'+(progress[id].length===3?' · ¡Actividad finalizada!':'')})}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2200)}
function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function showOutput(container,t,filename){const node=$('#'+container);node.innerHTML='<div class="dialog-result">'+esc(t)+'</div><div class="dialog-actions"><button class="button primary" id="downloadOutput">Descargar texto</button><button class="button textbutton" id="copyOutput">Copiar</button></div>';$('#downloadOutput').onclick=()=>download(t,filename);$('#copyOutput').onclick=async()=>{try{await navigator.clipboard.writeText(t);toast('Texto copiado')}catch{toast('Selecciona y copia el texto manualmente')}}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action],[data-program],[data-course]');if(!b)return;if(b.dataset.program)program(b.dataset.program);else if(b.dataset.course)lesson(b.dataset.course);else ({orientacion,vocacion}[b.dataset.action])?.()});

// Update the interactive program and lesson data from the published CMS snapshot.
window.CETPROApplyModules=function(fields){
 for(const id of Object.keys(programs)){
  const p=programs[id],base='program_'+id+'_';
  p.title=fields[base+'title'];p.type=fields[base+'type'];p.desc=fields[base+'description'];
  p.skills=fields[base+'skills'].split('\n').map(s=>s.trim()).filter(Boolean);
 }
 for(const id of Object.keys(lessons)){
  const l=lessons[id],base='course_'+id+'_';l.title=fields[base+'title'];
  l.items=[1,2,3].map(n=>[fields[base+n+'_title'],fields[base+n+'_body']]);
 }
 filterPrograms();
};
