'use strict';
(() => {
  const L=window.CETPROLMS,D=window.CETPROData,{el,$}=L;
  const grid=$('homeCourseGrid'),status=$('homeCourseStatus'),message=$('homeCourseMessage'),retry=$('retryHomeCourses'),count=$('homeCourseCount');
  let firebase=null,courses=[],unsubscribe=null,epoch=0,timeout=0,promoTimer=0,confirmed=false;
  const published=c=>c.status==='published'&&typeof c.title==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(c.id);
  function showStatus(text,canRetry=false){
    message.textContent=text;status.hidden=!text;retry.hidden=!canRetry;
  }
  function card(c){
    const a=el('article','home-course-card'),photo=el('a','home-course-photo'),body=el('div','home-course-body'),meta=el('div','home-course-meta'),foot=el('div','home-course-footer');
    const href=L.courseHref(c.id);photo.href=href;photo.setAttribute('aria-label','Ver curso: '+c.title);photo.append(L.image(c),el('span','home-course-category',c.category));
    const title=el('h4'),link=el('a','home-course-title',c.title);link.href=href;title.append(link);
    meta.append(el('span','',c.level),el('span','','·'),el('span','',c.hours+' h referenciales'));
    if(c.instructorName)body.append(meta,title,el('p','home-course-instructor','Docente: '+c.instructorName),el('p','home-course-summary',c.description));
    else body.append(meta,title,el('p','home-course-summary',c.description));
    const rating=el('div','course-rating');rating.hidden=true;body.insertBefore(rating,body.querySelector('.home-course-summary'));if(firebase)window.CETPROReviews.cardRating(firebase,c.id,rating);
    const b=el('a','button primary home-course-link','Ver curso');b.href=href;b.setAttribute('aria-label','Ver curso: '+c.title);
    foot.append(L.priceNode(c),b);body.append(foot);a.append(photo,body);return a;
  }
  function render(){
    grid.replaceChildren(...courses.map(card));grid.setAttribute('aria-busy','false');
    count.textContent=courses.length+' '+(courses.length===1?'curso':'cursos');count.hidden=false;
    showStatus(courses.length?'':'Todavía no hay cursos publicados. Vuelve pronto para conocer nuestra oferta virtual.');
    clearTimeout(promoTimer);
    // Refresh only when one of the already published offers starts or expires.
    const now=Date.now(),next=courses.flatMap(c=>[L.millis(c.promoStart),L.millis(c.promoEnd)]).filter(t=>Number.isFinite(t)&&t>now).sort((a,b)=>a-b)[0];
    if(next)promoTimer=setTimeout(render,Math.min(2147483647,Math.max(100,next-now+100)));
  }
  function cleanup(){if(unsubscribe){unsubscribe();unsubscribe=null}clearTimeout(timeout);clearTimeout(promoTimer)}
  function fail(ticket,e){
    if(ticket!==epoch)return;
    cleanup();confirmed=false;courses=[];grid.replaceChildren();count.hidden=true;grid.setAttribute('aria-busy','false');
    showStatus('No pudimos cargar los cursos. Comprueba tu conexión o inténtalo nuevamente.',true);
    console.warn('Catálogo público no disponible:',e?.code||e?.message||'sin respuesta');
  }
  async function connect(){
    const ticket=++epoch;cleanup();confirmed=false;count.hidden=true;grid.setAttribute('aria-busy','true');
    showStatus('Cargando cursos publicados…');
    timeout=setTimeout(()=>{if(ticket===epoch&&!confirmed){grid.setAttribute('aria-busy','false');showStatus('La conexión está tardando. Puedes reintentar.',true)}},15000);
    try{
      const f=await D.firebase();if(ticket!==epoch)return;firebase=f;
      const query=f.query(f.collection(f.db,L.COURSES),f.where('status','==','published'));
      unsubscribe=f.onSnapshot(query,{includeMetadataChanges:true},snapshot=>{
        if(ticket!==epoch)return;
        // Never use a potentially stale offline listing as a confirmed catalogue.
        if(snapshot.metadata.fromCache){
          if(confirmed){clearTimeout(promoTimer);confirmed=false;courses=[];grid.replaceChildren();count.hidden=true;showStatus('Sin conexión. Vuelve a consultar los cursos cuando se restablezca.',true)}
          return;
        }
        clearTimeout(timeout);confirmed=true;
        courses=L.records(snapshot).filter(published).sort((a,b)=>a.title.localeCompare(b.title,'es'));
        render();
      },e=>fail(ticket,e));
    }catch(e){fail(ticket,e)}
  }
  retry.addEventListener('click',connect);
  window.addEventListener('pagehide',()=>{++epoch;cleanup()});
  window.addEventListener('pageshow',e=>{if(e.persisted)connect()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&confirmed)render()});
  connect();
})();
