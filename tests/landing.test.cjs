const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('landing page renders actual optimized product screenshots',()=>{
  for(const name of ['invites','activity','home-programme','selected-screening','community','conversation']){
    assert(home.includes('./assets/screenshots/'+name+'.webp'),name+' missing from homepage');
    assert(fs.statSync(path.join(root,'assets','screenshots',name+'.webp')).size>1000);
  }
  assert(home.includes('data-screenshot-carousel'));
  assert(home.includes('data-carousel-next'));
  assert(home.includes('data-carousel-prev'));
});
test('landing keeps brand, contact and legal paths',()=>{
  assert(home.includes('you. a film.someone else.'));
  for(const p of ['/privacy/','/terms/','/contact/','/delete-account/'])assert(home.includes(p));
});
test('landing carousel remains lightweight and user-controlled',()=>{
  const js=fs.readFileSync(path.join(root,'assets/carousel.js'),'utf8');
  assert(js.includes('scrollTo'));
  assert(!js.includes('setInterval('));
  const css=fs.readFileSync(path.join(root,'assets/landing.css'),'utf8');
  assert(css.includes('scroll-snap-type'));
  assert(css.includes('prefers-reduced-motion'));
});

test('French landing has localized navigation, screen captions, and working paths',()=>{
  const fr=fs.readFileSync(path.join(root,'fr','index.html'),'utf8');
  assert.match(home,/href="\/fr\/" lang="fr"/);
  assert.match(fr,/<html lang="fr">/);
  assert.match(fr,/href="\/" lang="en"/);
  assert.match(fr,/aria-current="page" aria-label="Français, langue actuelle"/);
  assert.match(fr,/href="\/privacy\/\?lang=fr"/);
  assert.match(fr,/id="beta-waitlist-form"/);
  assert.match(fr,/data-screenshot-carousel/);
  assert.match(fr,/le bon film passe déjà quelque part/);
  assert.doesNotMatch(fr,/<a href="#how-it-works">How it works<\/a>/);
  for(const name of ['invites','activity','home-programme','selected-screening','community','conversation']) {
    assert(fr.includes('/assets/screenshots/'+name+'.webp'));
  }
});

test('December campaign palette and updated feature sections are shared by both languages',()=>{
  const css=fs.readFileSync(path.join(root,'assets/landing.css'),'utf8');
  for(const token of ['--bg: #291913','--cream: #f5ebdd','--red: #e75045'])assert(css.includes(token));
  for(const page of ['index.html','fr/index.html']){
    const html=fs.readFileSync(path.join(root,page),'utf8');
    assert.match(html,/<meta name="theme-color" content="#291913">/);
    assert.match(html,/class="more-cinema" aria-labelledby="more-title"/);
    assert.equal((html.match(/class="more-item"/g)||[]).length,2);
    assert.equal((html.match(/id="beta-waitlist-form"/g)||[]).length,1);
    assert.equal((html.match(/data-carousel-dot="/g)||[]).length,6);
  }
});

test('December video is local, lightweight and plays only on request',()=>{
  const video=path.join(root,'assets','screenshots','programme-preview.mp4');
  assert(fs.statSync(video).size>1000&&fs.statSync(video).size<500000);
  for(const name of ['home-programme','community','conversation','selected-screening']){
    const b=fs.readFileSync(path.join(root,'assets','screenshots',name+'.webp'));
    assert.equal(b.toString('ascii',0,4),'RIFF');
    assert.equal(b.toString('ascii',8,12),'WEBP');
    assert(b.length<120000);
  }
  for(const page of ['index.html','fr/index.html']){
    const html=fs.readFileSync(path.join(root,page),'utf8');
    assert.match(html,/<video controls playsinline muted preload="none"/);
    assert.doesNotMatch(html,/<video[^>]*autoplay/);
    assert.match(html,/programme-preview\.mp4/);
    assert.equal((html.match(/class="carousel-slide"/g)||[]).length,6);
  }
});
