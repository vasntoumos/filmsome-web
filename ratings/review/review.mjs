import {readReviewQueue,reviewExport,verifyScore,unavailable} from '../review-model.mjs';
const $=id=>document.getElementById(id);
let records=[],index=-1,stopped=false,loaded=false;
const controls=['load','score','confirm','save','unavailable','stop'];
const error=message=>$('error').textContent=message;
function clearWidget(){
 $('widget').replaceChildren();$('widget-status').textContent='';loaded=false;
}
function render(){
 clearWidget();error('');$('score').value='';$('confirm').checked=false;
 index=records.findIndex(r=>r.status==='pending');
 const done=records.filter(r=>r.status!=='pending').length;
 const verified=records.filter(r=>r.status==='verified').length;
 $('export').disabled=!records.length;
 $('progress').textContent=records.length?done+' / '+records.length+' reviewed · '+verified+' scores saved'+(stopped?' · stopped after access denial. Export progress.':index<0?' · complete. Export results.':''):'Choose a review queue to begin.';
 const c=records[index];
 $('current').hidden=stopped||!c;controls.forEach(id=>$(id).disabled=true);
 if(!c||stopped)return;
 $('film-title').textContent=c.title+(c.year?' ('+c.year+')':'');
 $('film-meta').textContent=[c.titleEn&&c.titleEn!==c.title?c.titleEn:'','TMDB '+c.tmdbId,c.firstScreening?'First screening: '+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(c.firstScreening)): ''].filter(Boolean).join(' · ');
 $('load').disabled=false;
}
$('queue').addEventListener('change',async()=>{
 const file=$('queue').files?.[0];if(!file)return;
 if(records.length&&!window.confirm('Replace this review queue? Export your progress first if needed.')){$('queue').value='';return;}
 try{
  if(file.size>512000)throw Error('Review file is too large');
  const next=readReviewQueue(JSON.parse(await file.text()));records=next;stopped=false;render();
 }catch(e){error(e instanceof Error?e.message:'Could not read review queue');}
});
$('load').addEventListener('click',()=>{
 const c=records[index];if(!c||stopped||$('widget').firstChild)return;
 $('load').disabled=true;
 const frame=document.createElement('iframe');frame.title='Letterboxd ratings for '+c.title;frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=c.source;
 $('widget-status').textContent='Check the widget. If it reports access denied, stop the review.';
 $('stop').disabled=false;
 frame.addEventListener('load',()=>{
  if(!frame.isConnected||stopped)return;
  loaded=true;
  $('score').disabled=$('confirm').disabled=$('unavailable').disabled=false;
  // A cross-origin load event does not establish a successful HTTP response.
  // Never inspect the frame or infer a score. The operator must verify it.
 });
 $('widget').append(frame);
});
function updateSave(){
 $('save').disabled=!loaded||stopped||!$('confirm').checked||!$('score').value.trim();
}
$('score').addEventListener('input',updateSave);$('confirm').addEventListener('change',updateSave);
$('score-form').addEventListener('submit',e=>{
 e.preventDefault();if(!loaded||stopped||index<0)return;
 try{records[index]=verifyScore(records[index],$('score').value,$('confirm').checked);render();}catch(e){error(e.message);}
});
$('unavailable').addEventListener('click',()=>{if(loaded&&!stopped&&index>=0){records[index]=unavailable(records[index]);render();}});
$('stop').addEventListener('click',()=>{if(index>=0){stopped=true;render();}});
$('export').addEventListener('click',()=>{
 try{
  const blob=new Blob([JSON.stringify(reviewExport(records),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='filmsome-ratings-review.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(e){error(e.message);}
});
render();