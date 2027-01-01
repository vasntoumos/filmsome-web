import {UUID,embedUrl} from './catalogue.mjs';

export const MAX_REVIEW_ROWS=200;
const validScore=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0.5&&n<=5&&Math.abs(n*100-Math.round(n*100))<1e-8;
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)&&Number.isFinite(Date.parse(value))&&Date.parse(value)<=Date.now();

export function readReviewQueue(input){
 if(input?.version!==1||input?.method!=='manual_widget'||!Array.isArray(input.records)||input.records.length<1||input.records.length>MAX_REVIEW_ROWS)throw Error('Invalid review queue');
 const seen=new Set();
 return input.records.map(r=>{
  if(!r||typeof r.filmId!=='string'||!UUID.test(r.filmId)||seen.has(r.filmId.toLowerCase())||!Number.isSafeInteger(r.tmdbId)||r.tmdbId<1||
   typeof r.title!=='string'||!r.title.trim()||r.title.length>500||
   !(r.titleEn==null||typeof r.titleEn==='string'&&r.titleEn.length<=500)||
   !(r.year==null||Number.isInteger(r.year)&&r.year>=1800&&r.year<=2200)||
   (r.firstScreening!=null&&(typeof r.firstScreening!=='string'||!Number.isFinite(Date.parse(r.firstScreening))))||
   (r.source!==undefined&&r.source!==embedUrl(r.tmdbId)))throw Error('Invalid or duplicate film identity');
  seen.add(r.filmId.toLowerCase());
  const status=r.status??'pending';
  if(!['pending','verified','unavailable'].includes(status))throw Error('Invalid review status');
  if(status==='verified'&&(!validScore(r.rating)||!validDate(r.retrievedAt)||r.reviewed!==true))throw Error('Invalid verified score');
  return {filmId:r.filmId,tmdbId:r.tmdbId,title:r.title,titleEn:r.titleEn??null,year:r.year??null,firstScreening:r.firstScreening??null,
   source:embedUrl(r.tmdbId),status,reviewed:status==='verified',rating:status==='verified'?r.rating:null,retrievedAt:status==='verified'?r.retrievedAt:null};
 });
}
export function verifyScore(record,raw,confirmed,now=new Date()){
 if(record.status!=='pending'||confirmed!==true||typeof raw!=='string'||!/^\d(?:\.\d{1,2})?$/.test(raw.trim())||!validScore(Number(raw.trim())))throw Error('Confirm the exact film and visible score (0.5–5)');
 return {...record,status:'verified',reviewed:true,rating:Number(raw.trim()),retrievedAt:now.toISOString()};
}
export function unavailable(record){
 if(record.status!=='pending')throw Error('Film was already reviewed');
 return {...record,status:'unavailable',reviewed:false,rating:null,retrievedAt:null};
}
export function reviewExport(records){
 return {version:1,method:'manual_widget',records:readReviewQueue({version:1,method:'manual_widget',records})};
}
