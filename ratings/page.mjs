import {fetchCatalogue,embedUrl,UUID} from './catalogue.mjs';
const list=document.querySelector('#films'),status=document.querySelector('#status'),prev=document.querySelector('#prev'),next=document.querySelector('#next'),retry=document.querySelector('#retry');
const initial=new URL(location.href).searchParams.get('after');
const cursors=[initial && UUID.test(initial)?initial:null];
let pageIndex=0, generation=0, last=null, busy=false;
function item(f){
 const card=document.createElement('article');card.className='film';card.dataset.filmId=f.id;card.dataset.tmdbId=String(f.tmdb_id);
 const title=document.createElement('h2');title.textContent=f.title+(f.release_year?' ('+f.release_year+')':'');card.append(title);
 if(f.title_en&&f.title_en!==f.title){const alt=document.createElement('p');alt.textContent=f.title_en;card.append(alt);}
 const widget=document.createElement('div');widget.className='widget';const button=document.createElement('button');button.textContent='Load rating';button.type='button';button.className='load-rating';
 const msg=document.createElement('p');msg.setAttribute('role','status');
 button.addEventListener('click',()=>{
  if(widget.querySelector('iframe'))return;
  button.disabled=true;msg.textContent='Loading official widget…';
  const frame=document.createElement('iframe');frame.title='Letterboxd ratings for '+f.title;
  frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=embedUrl(f.tmdb_id);
  frame.addEventListener('load',()=>{clearTimeout(timer);msg.textContent='If unavailable, open the official film page.';});
  const timer=setTimeout(()=>{if(frame.isConnected)msg.textContent='Widget is taking longer than expected.';},12000);
  widget.append(frame);
 });
 const link=document.createElement('a');link.textContent='Open on Letterboxd';link.href='https://letterboxd.com/tmdb/'+f.tmdb_id+'/';link.target='_blank';link.rel='noopener noreferrer';
 widget.append(button,msg,link);card.append(widget);return card;
}
async function load(){
 const token=++generation;busy=true;prev.disabled=next.disabled=true;retry.hidden=true;status.textContent='Loading films…';list.replaceChildren();
 try{const data=await fetchCatalogue(window.FILMSOME_AUTH,cursors[pageIndex]);if(token!==generation)return;
  for(const f of data.films)list.append(item(f));
  last=data.films.at(-1)?.id??null;status.textContent=data.films.length?('Showing '+data.films.length+' films'):'No more films';next.disabled=!data.hasMore;prev.disabled=pageIndex===0;
 }catch{if(token!==generation)return;status.textContent='Catalogue unavailable. Please try again.';retry.hidden=false;prev.disabled=pageIndex===0;}
 finally{if(token===generation)busy=false;}
}
prev.addEventListener('click',()=>{if(!busy&&pageIndex>0){pageIndex--;load();}});
next.addEventListener('click',()=>{if(!busy&&last&&!next.disabled){cursors.splice(pageIndex+1);cursors.push(last);pageIndex++;load();}});
retry.addEventListener('click',()=>{if(!busy)load();});load();