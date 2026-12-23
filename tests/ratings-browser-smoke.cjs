// Run separately: node tests/ratings-browser-smoke.cjs (installed Chromium required).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{});
 try{
 const page=await browser.newPage();let widgetCalls=0,apiCalls=0;
 const row=i=>({id:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),title:'Film '+i,title_en:null,release_year:2000,tmdb_id:i});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin==='https://filmso.me'){
   const allowed={'/ratings/':'ratings/index.html','/ratings/ratings.css':'ratings/ratings.css','/ratings/page.mjs':'ratings/page.mjs','/ratings/catalogue.mjs':'ratings/catalogue.mjs'};
   if(u.pathname==='/assets/auth-config.js')return route.fulfill({contentType:'text/javascript',body:"window.FILMSOME_AUTH={url:'https://aaxkcatrdchkjtcniyev.supabase.co',key:'sb_publishable_test'}"});
   if(allowed[u.pathname])return route.fulfill({contentType:u.pathname.endsWith('.mjs')?'text/javascript':u.pathname.endsWith('.css')?'text/css':'text/html',body:await fs.readFile(path.join(__dirname,'..',allowed[u.pathname]))});
  }
  if(u.origin==='https://aaxkcatrdchkjtcniyev.supabase.co'){
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}});
   apiCalls++;return route.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(u.searchParams.has('id')?[row(11)]:Array.from({length:11},(_,i)=>row(i+1)))});
  }
  if(u.origin==='https://embed.letterboxd.com'){widgetCalls++;return route.fulfill({contentType:'text/html',body:'<p>Mock widget score: 4.2</p>'});}
  return route.abort();
 });
 await page.goto('https://filmso.me/ratings/');
 await page.locator('.film').last().waitFor();
 assert.equal(await page.locator('.film').count(),10);assert.equal(widgetCalls,0);
 await page.locator('.load-rating').first().click();
 await page.frameLocator('iframe').getByText('Mock widget score: 4.2').waitFor();
 assert.equal(widgetCalls,1);
 await page.getByRole('button',{name:'Next'}).click();await page.getByRole('heading',{name:'Film 11 (2000)'}).waitFor();
 assert.equal(await page.locator('.film').count(),1);assert.equal(widgetCalls,1);assert.equal(apiCalls,2);
 await page.getByRole('button',{name:'Previous'}).click();await page.getByRole('heading',{name:'Film 1 (2000)',exact:true}).waitFor();assert.equal(await page.locator('.film').count(),10);
 console.log('Mock browser checks passed (no live provider calls)');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});