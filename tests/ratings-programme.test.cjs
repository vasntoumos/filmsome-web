const test=require('node:test'),assert=require('node:assert/strict');
const film=(i,patch={})=>({id:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),title:'Film '+i,title_en:null,release_year:2000,tmdb_id:i,letterboxd_rating:null,...patch});
test('programme uses existing timed 21-day public discovery contract, accumulates all pages',async()=>{
 const {fetchProgramme}=await import('../ratings/programme-model.mjs');
 const first=Array.from({length:500},(_,i)=>film(i+1));
 const cfg={url:'https://aaxkcatrdchkjtcniyev.supabase.co',key:'sb_publishable_fixture'};
 const args=[];const rows=await fetchProgramme(cfg,{now:'2027-01-02T00:00:00.000Z',fetcher:async(url,options)=>{
  assert.equal(url,cfg.url+'/rest/v1/rpc/discover_films');assert.equal(options.method,'POST');args.push(JSON.parse(options.body));
  return {ok:true,json:async()=>args.length===1?{films:first,next_cursor:first.at(-1).id}:{films:[film(501)],next_cursor:null}};
 }});
 assert.equal(rows.length,501);assert.equal(args.length,2);assert.equal(args[0].p_days,21);assert.equal(args[0].p_after,null);assert.equal(args[1].p_after,first.at(-1).id);assert.equal(args[0].p_now,args[1].p_now);
});
test('missing filter excludes rated and unmapped films; all mode preserves the complete list',async()=>{
 const {validateProgrammePage,programmeCounts,programmeSelection}=await import('../ratings/programme-model.mjs');
 const {films}=validateProgrammePage({films:[film(1),film(2,{letterboxd_rating:4.2}),film(3,{tmdb_id:null}),film(4,{letterboxd_rating:9})],next_cursor:null});
 assert.deepEqual(programmeCounts(films),{total:4,rated:1,missing:2,noId:1});
 assert.deepEqual(programmeSelection(films,'missing').map(f=>f.tmdb_id),[1,4]);assert.equal(programmeSelection(films,'all').length,4);
 assert.throws(()=>validateProgrammePage({films:[film(1),film(1)],next_cursor:null}));
 assert.throws(()=>validateProgrammePage({films:[film(1)],next_cursor:film(1).id}));
});