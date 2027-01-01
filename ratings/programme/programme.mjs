import {embedUrl} from '../catalogue.mjs';
import {fetchProgramme,programmeCounts,programmeSelection} from '../programme-model.mjs';
const $=id=>document.getElementById(id);
let films=[],busy=false,paused=false,hasLoaded=false;
const cards=new Map();
function makeCard(f){
 const card=document.createElement('article');card.className='programme-film';card.dataset.filmId=f.id;
 const heading=document.createElement('h2'),meta=document.createElement('p'),widget=document.createElement('div'),footer=document.createElement('a');
 widget.className='programme-widget';
 footer.textContent='Open on Letterboxd';footer.target='_blank';footer.rel='noopener noreferrer';
 card.append(heading,meta,widget,footer);
 return {card,heading,meta,widget,footer,tmdbId:null};
}
function updateCard(entry,f){
 entry.heading.textContent=f.title+(f.release_year?' ('+f.release_year+')':'');
 entry.meta.textContent=[f.title_en&&f.title_en!==f.title?f.title_en:null,f.tmdb_id?'TMDB '+f.tmdb_id:'No TMDB ID',f.rating===null?'No stored score':'Stored score: '+f.rating.toFixed(1)].filter(Boolean).join(' · ');
 entry.footer.hidden=!f.tmdb_id;
 if(f.tmdb_id)entry.footer.href='https://letterboxd.com/tmdb/'+f.tmdb_id+'/';
 if(entry.tmdbId!==f.tmdb_id){entry.widget.replaceChildren();entry.tmdbId=f.tmdb_id;}
 if(paused){entry.widget.replaceChildren();return;}
 if(!f.tmdb_id||entry.widget.firstChild)return;
 const frame=document.createElement('iframe');
 frame.title='Letterboxd ratings for '+f.title;
 frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=embedUrl(f.tmdb_id);
 entry.widget.append(frame);
}
function render(){
 const count=programmeCounts(films),selection=programmeSelection(films,$('scope').value);
 const visible=new Set(selection.map(f=>f.id));
 $('print').disabled=paused||!selection.length;
 // Keep existing visible frames mounted across refreshes; never retry a failed frame automatically.
 for(const [id,entry] of cards)if(!visible.has(id)){entry.card.remove();cards.delete(id);}
 // Preserve the node order for unchanged rows. New/reordered rows are inserted in place.
 let position=$('programme').firstElementChild;
 for(const f of selection){
  let entry=cards.get(f.id);if(!entry){entry=makeCard(f);cards.set(f.id,entry);}
  updateCard(entry,f);
  if(entry.card!==position)$('programme').insertBefore(entry.card,position);
  position=entry.card.nextElementSibling;
 }
 $('summary').textContent=count.total+' films · '+count.rated+' stored ratings · '+count.missing+' missing · '+count.noId+' without TMDB · '+selection.length+' displayed'+(paused?' · widgets stopped':'');
}
async function refresh(){
 if(busy)return;busy=true;$('refresh').disabled=true;
 try{const next=await fetchProgramme(window.FILMSOME_AUTH);films=next;hasLoaded=true;render();}
 catch{$('summary').textContent=hasLoaded?'Programme refresh failed. Keeping the last successful list.':'Programme unavailable. Try refreshing the programme.';}
 finally{busy=false;$('refresh').disabled=false;}
}
$('layout').addEventListener('click',()=>{
 const compact=document.querySelector('main').classList.toggle('compact');
 $('layout').setAttribute('aria-pressed',String(compact));
});
$('print').addEventListener('click',()=>{if(hasLoaded&&!paused)window.print();});
$('scope').addEventListener('change',()=>{if(hasLoaded)render();});
$('refresh').addEventListener('click',refresh);
$('pause').addEventListener('click',()=>{paused=true;$('pause').disabled=true;if(hasLoaded)render();});
refresh();
