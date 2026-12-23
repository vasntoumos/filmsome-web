// Optional, explicitly authorized operator-only visual acquisition experiment.
// No evasion, login, proxy, cookies, retry, or database access.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {resolve} from 'node:path';
import {UUID,embedUrl} from '../ratings/catalogue.mjs';
const run=promisify(execFile);
const limit=Number(process.env.FILMSOME_RATINGS_CAPTURE_LIMIT??1);
if(process.env.FILMSOME_LETTERBOXD_EMBED_ACQUISITION_APPROVED!=='AUTHORIZED_EMBED_SCREENSHOT'||
  !Number.isInteger(limit)||limit<1||limit>10) throw Error('Specific provider authorization and batch limit required');
const after=process.env.FILMSOME_RATINGS_AFTER??null;
if(after&&!UUID.test(after))throw Error('Invalid cursor');
const url=new URL('https://filmso.me/ratings/');
if(after)url.searchParams.set('after',after);
const dir=resolve(process.argv[2]??'ratings-review');
await mkdir(dir);
const browser=await chromium.launch();
const records=[];
let blocked=false, last=null;
try{
 const page=await browser.newPage({viewport:{width:1000,height:850}});
 page.on('response',r=>{if(new URL(r.url()).origin==='https://embed.letterboxd.com'&&r.status()>=400)blocked=true;});
 page.on('requestfailed',r=>{if(new URL(r.url()).origin==='https://embed.letterboxd.com')blocked=true;});
 await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:15000});
 await page.locator('.film').first().waitFor({timeout:15000});
 const rows=page.locator('.film');
 for(let i=0;i<Math.min(limit,await rows.count());i++){
  if(blocked)throw Error('Provider request failed; stop without retry');
  const row=rows.nth(i),filmId=await row.getAttribute('data-film-id'),tmdbId=Number(await row.getAttribute('data-tmdb-id'));
  if(!UUID.test(filmId))throw Error('Invalid film ID');
  const source=embedUrl(tmdbId),title=await row.locator('h2').innerText();
  const responsePromise=page.waitForResponse(r=>r.request().resourceType()==='document'&&new URL(r.url()).origin==='https://embed.letterboxd.com'&&(r.status()<300||r.status()>=400),{timeout:15000});
  await row.locator('.load-rating').click();
  const response=await responsePromise;
  if(blocked||!response.ok()||!/^\/(?:tmdb\/\d+|film\/[a-z0-9-]+)\/embed-histogram\/$/.test(new URL(response.url()).pathname))throw Error('Provider unavailable; no retry');
  const frame=row.frameLocator('iframe');await frame.locator('body').waitFor({state:'visible',timeout:10000});
  // Screenshot the whole row and full iframe; never crop attribution. OCR is a suggestion, not a score.
  const path=resolve(dir,filmId+'.png');await row.screenshot({path,timeout:10000});
  if(blocked)throw Error('Provider request failed; stop without retry');
  let candidate=null;
  try{const {stdout}=await run('tesseract',[path,'stdout','--psm','11'],{timeout:10000,maxBuffer:64000});const numbers=[...new Set((stdout.match(/\b[0-5]\.\d{1,2}\b/g)??[]).map(Number).filter(n=>n>=0.5&&n<=5))];if(numbers.length===1)candidate=numbers[0];}catch{ /* manual review remains available */ }
  records.push({filmId,tmdbId,title,source,retrievedAt:new Date().toISOString(),screenshot:filmId+'.png',candidate,rating:null,reviewed:false});
  last=filmId;
  // Sequential requests and a minimum pause. No automatic reattempt.
  await new Promise(r=>setTimeout(r,2000));
 }
}finally{
 try{await writeFile(resolve(dir,'review.json'),JSON.stringify({records,resumeAfter:last,blocked},null,2),{flag:'wx'});}finally{await browser.close();}
}
