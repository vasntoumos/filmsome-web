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
  let catalogueRows=[row(1),row(2,{letterboxd_rating:4.2}),row(3,{tmdb_id:null}),row(4)];
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin==='https://filmso.me'){
    if(u.pathname==='/assets/auth-config.js')return route.fulfill({contentType:'text/javascript',body:"window.FILMSOME_AUTH={url:'https://aaxkcatrdchkjtcniyev.supabase.co',key:'sb_publishable_test'}"});
    if(assets[u.pathname]){const f=assets[u.pathname];return route.fulfill({contentType:f.endsWith('.mjs')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body:await fs.readFile(path.join(__dirname,'..',f))});}
   }
   if(u.origin==='https://aaxkcatrdchkjtcniyev.supabase.co'){
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey,content-type','access-control-allow-methods':'POST'}});
    apiCalls++;return route.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({films:catalogueRows,next_cursor:null})});
   }
   if(u.origin==='https://embed.letterboxd.com'){widgetCalls++;return route.fulfill({contentType:'text/html',body:'<p>Mock official widget</p><p style="position:absolute;bottom:0">Powered by Letterboxd</p>'});}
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
  // Reproduce the iPhone's 402px viewport with the original 57-film queue.
  catalogueRows=Array.from({length:57},(_,i)=>row(i+1,{title:'Film '+(i+1)+' with a fairly long programme title',title_en:'Original title '+(i+1)}));
  await page.setViewportSize({width:402,height:874});
  await page.reload();
  await page.locator('.programme-film').last().waitFor();
  assert.equal(await page.locator('.programme-film').count(),57);
  const dimensions=await page.evaluate(()=>{
   const cards=[...document.querySelectorAll('.programme-film')],rect=el=>el.getBoundingClientRect();
   const a=rect(cards[0]),b=rect(cards[1]),w=rect(cards[0].querySelector('.programme-widget')),f=rect(cards[0].querySelector('iframe'));
   return {height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,twoColumns:Math.abs(a.top-b.top)<1&&b.left>a.right,wholeFrame:Math.abs(f.width-w.width)<1&&Math.abs(f.height-w.height)<1};
  });
  assert(dimensions.twoColumns,'compact phone view places two cards side by side');
  assert(dimensions.height<10000,'all 57 films fit comfortably below Safari’s observed 14400pt capture cutoff');
  assert.equal(dimensions.width,402,'no horizontal overflow');
  assert(dimensions.wholeFrame,'entire iframe, not a crop, fits in its wrapper');
  await page.locator('iframe').first().evaluate(f=>f.dataset.testOriginal='yes');
  await page.locator('#layout').click();
  assert.equal(await page.locator('#layout').getAttribute('aria-pressed'),'false');
  await page.locator('#layout').click();
  assert.equal(await page.locator('iframe').first().getAttribute('data-test-original'),'yes','layout toggle preserves live frames');
  await page.evaluate(()=>{window.print=()=>{window.printCalled=true;};});
  await page.locator('#print').click();
  assert.equal(await page.evaluate(()=>window.printCalled),true);
  // Only mocked requests are used. Scroll through to load the native lazy frames before print.
  for(let i=0;i<57;i+=4)await page.locator('.programme-film').nth(i).scrollIntoViewIfNeeded();
  await page.locator('.programme-film').last().scrollIntoViewIfNeeded();
  await page.frameLocator('iframe').last().getByText('Powered by Letterboxd').waitFor();
  await page.evaluate(()=>window.scrollTo(0,0));
  if(process.env.RATINGS_TEST_SCREENSHOT)await page.screenshot({path:process.env.RATINGS_TEST_SCREENSHOT});
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.programme-film').count(),57);
  assert.equal(await page.locator('.toolbar').isVisible(),false);
  assert.equal(await page.locator('.programme-film').first().evaluate(el=>getComputedStyle(el).breakInside),'avoid');
  if(process.env.RATINGS_TEST_PDF)await page.pdf({path:process.env.RATINGS_TEST_PDF,preferCSSPageSize:true,printBackground:true});
  console.log('Mock one-page programme browser checks passed (no live provider calls); 57-card mobile document height:',dimensions.height);
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
