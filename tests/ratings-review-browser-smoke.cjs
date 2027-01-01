// Explicitly mocked browser smoke test; no real website or provider requests.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{});
 try{
  const page=await browser.newPage({acceptDownloads:true});let widgetCalls=0;
  const assets={'/ratings/review/':'ratings/review/index.html','/ratings/review/review.css':'ratings/review/review.css','/ratings/review/review.mjs':'ratings/review/review.mjs','/ratings/ratings.css':'ratings/ratings.css','/ratings/review-model.mjs':'ratings/review-model.mjs','/ratings/catalogue.mjs':'ratings/catalogue.mjs'};
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin==='https://filmso.me'&&assets[url.pathname]){
    const f=assets[url.pathname];return route.fulfill({contentType:f.endsWith('.mjs')?'text/javascript':f.endsWith('.css')?'text/css':'text/html',body:await fs.readFile(path.join(__dirname,'..',f))});
   }
   if(url.origin==='https://embed.letterboxd.com'){widgetCalls++;return route.fulfill({status:widgetCalls===2?403:200,contentType:'text/html',body:widgetCalls===2?'Forbidden':'<p>Mock verified weighted average 4.2</p>'});}
   return route.abort();
  });
  const row=i=>({filmId:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),tmdbId:i,title:'Film '+i,year:2000});
  await page.goto('https://filmso.me/ratings/review/');
  await page.locator('#queue').setInputFiles({name:'queue.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,method:'manual_widget',records:[row(1),row(2),row(3)]}))});
  await page.getByRole('heading',{name:'Film 1 (2000)'}).waitFor();
  assert.equal(widgetCalls,0);assert.ok(await page.locator('#save').isDisabled());
  await page.locator('#load').click();await page.frameLocator('iframe').getByText('Mock verified weighted average 4.2').waitFor();
  await page.locator('#score').fill('4.2');await page.locator('#confirm').check();await page.locator('#save').click();
  await page.getByRole('heading',{name:'Film 2 (2000)'}).waitFor();assert.equal(widgetCalls,1);
  await page.locator('#load').click();await page.frameLocator('iframe').getByText('Forbidden').waitFor();
  await page.locator('#stop').click();assert.ok(await page.locator('#current').isHidden());assert.match(await page.locator('#progress').innerText(),/stopped after access denial/);assert.equal(widgetCalls,2);
  const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;
  const result=JSON.parse(await fs.readFile(await download.path(),'utf8'));assert.equal(result.records[0].rating,4.2);assert.equal(result.records[0].reviewed,true);assert.equal(result.records[1].reviewed,false);assert.equal(result.records[2].status,'pending');
  console.log('Mock review browser checks passed (no live provider calls)');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
