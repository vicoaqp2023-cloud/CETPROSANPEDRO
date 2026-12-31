'use strict';
const {fail}=require('./evaluation-core.cjs');
const empty=()=>({count:0,total:0,stars:[0,0,0,0,0]});
function validScore(score){if(!Number.isInteger(score)||score<1||score>5)fail('Selecciona de 1 a 5 estrellas.');return score}
function review(raw){
 const score=validScore(raw.score),comment=typeof raw.comment==='string'?raw.comment.trim():'';
 // Prevent unsafe control characters, excessive text and conspicuous external links.
 if(comment.length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(comment))fail('El comentario admite hasta 1000 caracteres de texto.');
 if(/https?:\/\/|www\./i.test(comment))fail('No incluyas enlaces en el comentario.');
 return {score,comment};
}
function decision(raw){const action=raw.decision,reason=typeof raw.reason==='string'?raw.reason.trim():'';
 if(!['approve','reject','hide'].includes(action)||reason.length>500||(action!=='approve'&&!reason))fail('Selecciona una decisión y escribe un motivo para las observaciones o el retiro.');
 return {action,reason};
}
function tally(raw,oldScore,newScore){
 const a=raw||empty();
 if(!Array.isArray(a.stars)||a.stars.length!==5||a.stars.some(n=>!Number.isSafeInteger(n)||n<0))fail('El resumen de valoraciones necesita revisión administrativa.',409);
 const stars=[...a.stars];
 if(oldScore!=null){validScore(oldScore);if(stars[oldScore-1]<=0)fail('El resumen de valoraciones necesita revisión administrativa.',409);stars[oldScore-1]--}
 if(newScore!=null){validScore(newScore);stars[newScore-1]++}
 const count=stars.reduce((x,y)=>x+y,0),total=stars.reduce((x,y,i)=>x+y*(i+1),0);
 return {stars,count,total,average:count?Math.round(total/count*100)/100:0};
}
const publicReview=r=>({score:r.score,comment:r.comment,createdAt:r.publishedAt?.toDate?r.publishedAt.toDate().toISOString():''});
module.exports={empty,validScore,review,decision,tally,publicReview};
