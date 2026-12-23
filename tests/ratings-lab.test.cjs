const test=require('node:test'),assert=require('node:assert/strict');
const id='00000000-0000-4000-8000-000000000001';
test('official URL and bounded public catalogue',async()=>{
 const m=await import('../ratings/catalogue.mjs');
 assert.equal(m.embedUrl(389),'https://embed.letterboxd.com/tmdb/389/embed-histogram/?theme=light');
 assert.throws(()=>m.embedUrl('389'));assert.throws(()=>m.catalogueUrl('bad'));
 const u=m.catalogueUrl(id);assert.equal(u.searchParams.get('id'),'gt.'+id);
 assert.equal(u.searchParams.get('limit'),'11');assert.equal(u.searchParams.get('archived_at'),'is.null');assert.equal(u.searchParams.get('is_demo'),'eq.false');
 const f={id,title:'Example',title_en:null,release_year:1957,tmdb_id:389};
 assert.deepEqual(m.validatePage([f]),{films:[f],hasMore:false});
 assert.throws(()=>m.validatePage([f,f]));assert.throws(()=>m.validatePage([{...f,tmdb_id:0}]));
});
test('reviewed import is append-only, identity checked, excludes unreviewed and rejects invalid values',async()=>{
 const {reviewedSql}=await import('../tools/ratings-reviewed-import.mjs');
 const row={filmId:id,tmdbId:389,rating:4.6,reviewed:true,source:'https://embed.letterboxd.com/tmdb/389/embed-histogram/?theme=light',retrievedAt:'2020-01-01T00:00:00.000Z'};
 const sql=reviewedSql({records:[row,{...row,reviewed:false}]});
 assert.match(sql,/f.id=s.film_id and f.tmdb_id=s.tmdb_id/);assert.match(sql,/on conflict \(film_id\) do nothing/);
 assert.equal((sql.match(/4\.6::numeric/g)||[]).length,1);
 for(const bad of [{rating:6},{rating:4.123},{source:'https://invalid.invalid'},{filmId:"'DROP TABLE"},{retrievedAt:'bad'},{reviewed:false}])assert.throws(()=>reviewedSql({records:[{...row,...bad}]}));
 assert.throws(()=>reviewedSql({records:[row,row]}));
});