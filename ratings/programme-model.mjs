import {UUID,PROJECT_URL} from './catalogue.mjs';
export const PROGRAMME_PAGE_SIZE=500;
export const MAX_PROGRAMME_PAGES=4;
const safeRating=r=>typeof r==='number'&&Number.isFinite(r)&&r>=0.5&&r<=5;
export function programmeArgs(now,after=null){
 if(typeof now!=='string'||!Number.isFinite(Date.parse(now))||(after!==null&&(typeof after!=='string'||!UUID.test(after))))throw Error('Invalid programme query');
 return {p_tmdb:true,p_days:21,p_titles:false,p_rare:false,p_version:null,p_now:now,p_day:null,p_cinema:null,p_maximum:null,p_after:after,p_limit:PROGRAMME_PAGE_SIZE};
}
export function validateProgrammePage(value,after=null){
 if(!value||!Array.isArray(value.films)||value.films.length>PROGRAMME_PAGE_SIZE)throw Error('Invalid programme page');
 let last=after?.toLowerCase()??'';
 const films=value.films.map(f=>{
  if(!f||typeof f.id!=='string'||!UUID.test(f.id)||f.id.toLowerCase()<=last||typeof f.title!=='string'||!f.title.trim()||
   !(f.title_en==null||typeof f.title_en==='string')||!(f.release_year==null||Number.isInteger(f.release_year))||
   !(f.tmdb_id==null||Number.isSafeInteger(f.tmdb_id)&&f.tmdb_id>0))throw Error('Invalid programme film');
  last=f.id.toLowerCase();
  return {id:f.id,title:f.title,title_en:f.title_en??null,release_year:f.release_year??null,tmdb_id:f.tmdb_id??null,rating:safeRating(f.letterboxd_rating)?f.letterboxd_rating:null};
 });
 const next=value.next_cursor;
 if(next!==null&&(typeof next!=='string'||!UUID.test(next)||next.toLowerCase()!==last||films.length!==PROGRAMME_PAGE_SIZE))throw Error('Invalid programme cursor');
 if(next===null&&films.length===PROGRAMME_PAGE_SIZE)throw Error('Missing programme cursor');
 return {films,next};
}
export async function fetchProgramme(config,{now=new Date().toISOString(),fetcher=fetch}={}){
 if(config?.url!==PROJECT_URL||typeof config.key!=='string'||!config.key.startsWith('sb_publishable_'))throw Error('Invalid public configuration');
 const films=[];let after=null;
 for(let i=0;i<MAX_PROGRAMME_PAGES;i++){
  const response=await fetcher(PROJECT_URL+'/rest/v1/rpc/discover_films',{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},body:JSON.stringify(programmeArgs(now,after)),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Programme unavailable');
  const page=validateProgrammePage(await response.json(),after);
  films.push(...page.films);if(page.next===null)return films;
  after=page.next;
 }
 throw Error('Programme exceeds the safe page limit; no incomplete list displayed');
}
export function programmeCounts(films){
 return {total:films.length,rated:films.filter(f=>f.tmdb_id&&f.rating!==null).length,missing:films.filter(f=>f.tmdb_id&&f.rating===null).length,noId:films.filter(f=>!f.tmdb_id).length};
}
export function programmeSelection(films,mode){
 const collator=new Intl.Collator('en',{sensitivity:'base',numeric:true});
 return films.filter(f=>mode==='all'||mode==='missing'&&f.tmdb_id&&f.rating===null).sort((a,b)=>collator.compare(a.title,b.title)||a.id.localeCompare(b.id));
}
