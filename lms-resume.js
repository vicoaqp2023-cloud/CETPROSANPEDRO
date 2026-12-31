'use strict';
(function(){
 // Pure selection; never select a locked lesson or open a quiz automatically.
 function choose({lessons,done,plan,state,lastId,preferred}){
  const passed=state?.passed||[],results=state?.results||{};
  const allowed=l=>!!l&&(!plan?.active||plan.previous[l.mid]===''||passed.includes(plan.previous[l.mid]));
  const index=id=>lessons.findIndex(l=>l.id===id&&allowed(l));
  const exact=index(preferred);if(exact>=0)return {kind:'lesson',index:exact,source:'explicit'};
  if(plan?.active&&plan.modules.length&&plan.modules.every(m=>passed.includes(m.id)))return {kind:'finished'};
  const last=index(lastId);
  if(last>=0&&!done.has(lessons[last].id))return {kind:'lesson',index:last,source:'last'};
  if(last>=0){
   const after=lessons.findIndex((l,i)=>i>last&&allowed(l)&&!done.has(l.id));
   if(after>=0)return {kind:'lesson',index:after,source:'next'};
  }
  const first=lessons.findIndex(l=>allowed(l)&&!done.has(l.id));
  if(first>=0)return {kind:'lesson',index:first,source:last>=0?'remaining':'first'};
  if(plan?.active){
   const m=plan.modules.find(m=>!passed.includes(m.id)&&(plan.previous[m.id]===''||passed.includes(plan.previous[m.id]))&&m.lessons.every(id=>done.has(id)));
   if(m)return {kind:'assessment',mid:m.id};
  }
  const fallback=last>=0?last:lessons.findIndex(allowed);
  return {kind:'lesson',index:fallback,source:'review'};
 }
 const api={choose};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else window.CETPROResume=api;
})();
