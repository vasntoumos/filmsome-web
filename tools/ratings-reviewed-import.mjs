import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {UUID,embedUrl} from '../ratings/catalogue.mjs';
export function reviewedSql(input) {
 if(!Array.isArray(input?.records)||input.records.length>200)throw Error('Invalid review file');
 const seen=new Set(),rows=[];
 for(const r of input.records){
  if(r.reviewed!==true)continue;
  if(!UUID.test(r.filmId)||seen.has(r.filmId.toLowerCase())||!Number.isSafeInteger(r.tmdbId)||r.tmdbId<1||
    typeof r.rating!=='number'||!Number.isFinite(r.rating)||r.rating<0.5||r.rating>5||Math.abs(r.rating*100-Math.round(r.rating*100))>1e-8||
    r.source!==embedUrl(r.tmdbId)||typeof r.retrievedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(r.retrievedAt)||
    !Number.isFinite(Date.parse(r.retrievedAt))||Date.parse(r.retrievedAt)>Date.now())throw Error('Invalid or duplicate reviewed rating');
  seen.add(r.filmId.toLowerCase());
  rows.push("('"+r.filmId+"'::uuid,"+r.tmdbId+"::bigint,"+r.rating+"::numeric,'"+r.retrievedAt+"'::timestamptz,'"+r.source+"'::text)");
 }
 if(!rows.length)throw Error('No reviewed scores');
 return "begin;\nwith supplied(film_id,tmdb_id,rating,retrieved_at,source_reference) as (values\n"+rows.join(",\n")+
 "\n), inserted as (insert into public.film_letterboxd_ratings(film_id,tmdb_id,rating,retrieved_at,source_reference) select s.* from supplied s join public.films f on f.id=s.film_id and f.tmdb_id=s.tmdb_id where not f.is_demo and f.archived_at is null on conflict (film_id) do nothing returning film_id,rating) select count(*) as inserted from inserted;\ncommit;\n";
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(process.argv.length!==3)throw Error('Usage: node tools/ratings-reviewed-import.mjs review.json');
 const input=JSON.parse(await readFile(process.argv[2],'utf8'));
 if(input?.method==='manual_widget'){
  if(process.env.FILMSOME_LETTERBOXD_EMBED_ACQUISITION_APPROVED!=='AUTHORIZED_MANUAL_WIDGET_REVIEW')throw Error('Specific provider authorization required');
  const {readReviewQueue}=await import('../ratings/review-model.mjs');
  input.records=readReviewQueue(input);
 }else if(process.env.FILMSOME_LETTERBOXD_EMBED_ACQUISITION_APPROVED!=='AUTHORIZED_EMBED_SCREENSHOT')throw Error('Specific provider authorization required');
 process.stdout.write(reviewedSql(input));
}