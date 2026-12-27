const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

test('launch pages use authentic, optimized local screenshots and the supplied wordmark',()=>{
  for(const name of ['community','programme','screening','classics','friends','conversation']){
    const b=fs.readFileSync(path.join(root,'assets','launch',name+'.webp'));
    assert.equal(b.toString('ascii',0,4),'RIFF');
    assert.equal(b.toString('ascii',8,12),'WEBP');
    assert(b.length>1000&&b.length<120000);
  }
  const logo=fs.readFileSync(path.join(root,'assets','launch','wordmark.png'));
  assert.equal(logo.readUInt32BE(16),2130);
  assert.equal(logo.readUInt32BE(20),640);
  for(const page of ['index.html','fr/index.html']){
    const html=read(page);
    for(const name of ['community','programme','screening','classics','friends','conversation'])assert(html.includes('/assets/launch/'+name+'.webp'));
    assert.equal((html.match(/src="\/assets\/launch\/wordmark\.png"/g)||[]).length,2);
    assert.equal((html.match(/class="screen"/g)||[]).length,6);
    assert.match(html,/id="gallery"/);
    assert.match(html,/id="prev"/);
    assert.match(html,/id="next"/);
  }
});
test('launch maintains bilingual canonical routes, legal links and local official store badges',()=>{
  const en=read('index.html'),fr=read('fr/index.html');
  assert.match(en,/<html lang="en">/);
  assert.match(fr,/<html lang="fr">/);
  assert.match(en,/find your cinema people\./);
  assert.match(fr,/votre bande de cinéphiles\./);
  assert.match(en,/a little note from Vasilis\./);
  assert.match(fr,/un petit mot de Vasilis\./);
  for(const [html,lang] of [[en,'en'],[fr,'fr']]){
    assert.match(html,/href="\/fr\/" lang="fr"/);
    assert.match(html,/href="\/" lang="en"/);
    for(const route of ['privacy','terms','contact','delete-account','community-guidelines']) assert(html.includes('href="/'+route+'/?lang='+lang+'"'));
    assert(html.includes('/assets/launch/app-store-'+lang+'.svg'));
    assert(html.includes('rel="canonical" href="https://filmso.me/'+(lang==='fr'?'fr/':'')+'"'));
    assert.match(html,/id="download-modal"/);
  }
});
test('launch remains lightweight, user-controlled and ready for the approved App Store URL',()=>{
  const js=read('assets/launch/app.js'),css=read('assets/launch/style.css');
  assert(js.includes('scrollTo'));
  assert(!js.includes('setInterval('));
  assert(css.includes('scroll-snap-type'));
  assert(css.includes('prefers-reduced-motion'));
  assert(css.includes('--bg:#160f0c'));
  assert.match(js,/const APP_STORE_URL = /);
  assert.doesNotMatch(js,/supabase|fetch\(/i);
});
