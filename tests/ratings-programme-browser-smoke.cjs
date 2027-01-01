// Mocked browser smoke test: no live catalogue or provider requests.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:800}});let apiCalls=0,widgetCalls=0;
  const assets={'/ratings/programme/':'ratings/programme/index.html','/ratings/programme/programme.css':'ratings/programme/programme.css','/ratings/programme/programme.mjs':'ratings/programme/programme.mjs','/ratings/programme-model.mjs':'ratings/programme-model.mjs','/ratings/ratings.css':'ratings/ratings.css','/ratings/catalogue.mjs':'ratings/catalogue.mjs'};
  const row=(i,p={})=>({id:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),tmdb_id:i,title:'Film '+i,title_en:null,release_year:2000,letterboxd_rating:null,...p});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin==='https://filmso.me'){
    if(u.pathname==='/assets/auth-config.js')return route.fulfill({contentType:'text/javascript',body:"window.FILMSOME_AUTH={url:'https://aaxkcatrdchkjtcniyev.supabase.co',key:'sb_publishable_test'}"});
    if(assets[u.pathname]){const f=assets[u.pathname];return route.fulfill({contentType:f.endsWith('.mjs')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body:await fs.readFile(path.join(__dirname,'..',f))});}
   }
   if(u.origin==='https://aaxkcatrdchkjtcniyev.supabase.co'){
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey,content-type','access-control-allow-methods':'POST'}});
    apiCalls++;return route.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({films:[row(1),row(2,{letterboxd_rating:4.2}),row(3,{tmdb_id:null}),row(4)],next_cursor:null})});
   }
   if(u.origin==='https://embed.letterboxd.com'){widgetCalls++;return route.fulfill({contentType:'text/html',body:'<p>Mock official widget</p>'});}
   return route.abort();
  });
  await page.goto('https://filmso.me/ratings/programme/');
  await page.getByRole('heading',{name:'Film 1 (2000)'}).waitFor();
  assert.equal(await page.locator('.programme-film').count(),2);assert.equal(await page.locator('.programme-film iframe[loading=lazy]').count(),2);
  await page.frameLocator('iframe').first().getByText('Mock official widget').waitFor();
  assert(widgetCalls>=1,'visible widget loads without a button');
  await page.locator('iframe').first().evaluate(f=>f.dataset.testOriginal='yes');
  await page.locator('#refresh').click();await page.waitForFunction(()=>!document.getElementById('refresh').disabled);
  assert.equal(await page.locator('iframe').first().getAttribute('data-test-original'),'yes');assert.equal(apiCalls,2);
  await page.locator('#scope').selectOption('all');await page.getByRole('heading',{name:'Film 3 (2000)'}).waitFor();
  assert.equal(await page.locator('.programme-film').count(),4);assert.equal(await page.locator('.programme-film iframe').count(),3);
  assert.match(await page.locator('#summary').innerText(),/4 films · 1 stored ratings · 2 missing · 1 without TMDB/);
  await page.locator('#pause').click();assert.equal(await page.locator('iframe').count(),0);
  await page.locator('#refresh').click();await page.waitForFunction(()=>!document.getElementById('refresh').disabled);
  assert.equal(await page.locator('iframe').count(),0);
  console.log('Mock one-page programme browser checks passed (no live provider calls)');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
