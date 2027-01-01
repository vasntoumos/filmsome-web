const test=require('node:test'),assert=require('node:assert/strict');
const id='00000000-0000-4000-8000-000000000001';
const row={filmId:id,tmdbId:389,title:'Example',year:1957};
const queue=records=>({version:1,method:'manual_widget',records});
test('review queue normalizes identities, rejects duplicates, invalid source, oversize and invented scores',async()=>{
 const {readReviewQueue}=await import('../ratings/review-model.mjs');
 const [r]=readReviewQueue(queue([row]));assert.equal(r.status,'pending');assert.equal(r.reviewed,false);assert.equal(r.rating,null);
 assert.equal(r.source,'https://embed.letterboxd.com/tmdb/389/embed-histogram/?theme=light');
 for(const invalid of [[row,row],[{...row,tmdbId:0}],[{...row,source:'https://example.com/'}],[{...row,status:'verified',reviewed:true,rating:6,retrievedAt:'2020-01-01T00:00:00.000Z'}],Array.from({length:201},()=>row)])assert.throws(()=>readReviewQueue(queue(invalid)));
});
test('verified results survive resume and generate insert-only SQL; skips do not become ratings',async()=>{
 const {readReviewQueue,reviewExport,verifyScore,unavailable}=await import('../ratings/review-model.mjs');
 const {reviewedSql}=await import('../tools/ratings-reviewed-import.mjs');
 const [a,b]=readReviewQueue(queue([row,{...row,filmId:'00000000-0000-4000-8000-000000000002',tmdbId:2}]));
 for(const [score,c] of [['4.2',false],['4.222',true],['6',true],['NaN',true],['',true]])assert.throws(()=>verifyScore(a,score,c));
 const verified=verifyScore(a,'4.24',true,new Date('2020-01-01T00:00:00.000Z'));
 const exported=reviewExport([verified,unavailable(b)]);assert.deepEqual(readReviewQueue(exported),exported.records);
 const sql=reviewedSql(exported);assert.match(sql,/4\.24::numeric/);assert.match(sql,/on conflict \(film_id\) do nothing/);assert.doesNotMatch(sql,/00000000-0000-4000-8000-000000000002/);
});
