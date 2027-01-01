// Set this single value to the approved App Store product URL on launch day.
const APP_STORE_URL = 'https://apps.apple.com/fr/app/film-some/id6829734211?l=en-GB';
const copy = {
en:{
hero:'find your cinema people.',lead:'Meet other cinephiles in Paris, make friends over a film, and find rare screenings in seconds.',aside:'Someone else loves that obscure film too. ♡',android:'Android<br>coming soon.',look:'A little look inside.',previous:'Back',next:'Next',programme:'Find a film.',community:'See who’s going.',screening:'Choose a screening.',classics:'Rediscover a classic.',friends:'Make plans with friends.',conversation:'Talk cinema.',galleryNote:'Actual app screenshots. Swipe for more.',detailsTitle:'The film.some idea.',d1:'Make cinema friends.',d1p:'Find people who are going to the films you love. Add friends, discover cinema clubs, and make plans around a screening.',d2:'Rare screenings, minus the detective work.',d2p:'The Paris cinema programme, made simple. Search by film or director, filter rare screenings and classics, and see where and when to go.',d3:'Go together. Or go solo.',d3p:'Share your plans with friends or keep them private, join screening conversations, and revisit your nights in your cinema diary.',noteTitle:'a little note from Vasilis.',noteBody:'Paris has too many films and never enough evenings. I wanted to find the screenings I’d be sad to miss, and the people who wanted to see them too. So I made film.some.',signoff:'See you at the cinema <span aria-label="love">♡</span>',expansionTitle:'Paris first. <span aria-label="love">♡</span>',expansionBody:'More cities around the world are on our watchlist.',getApp:'Get the app',privacy:'Privacy',terms:'Terms',contact:'Contact',appleCredit:'Apple and the Apple logo are trademarks of Apple Inc. App Store is a service mark of Apple Inc.',modalTitle:'almost showtime.',modalBody:'The App Store link will be available shortly.',modalDone:'See you soon ♡',badgeAlt:'Download on the App Store',galleryAria:'Film.some screenshots',previousAria:'Previous screenshot',nextAria:'Next screenshot',close:'Close',guidelines:'Community guidelines',deleteAccount:'Delete account'},
fr:{
hero:'votre bande de cinéphiles.',lead:'Rencontrez d’autres cinéphiles à Paris, faites-vous de nouveaux amis et trouvez les séances rares en quelques secondes.',aside:'Il y a sûrement quelqu’un qui veut voir ce film rare aussi. ♡',android:'Bientôt<br>sur Android.',look:'Un petit aperçu.',previous:'Préc.',next:'Suiv.',programme:'Trouvez votre film.',community:'Découvrez qui y va.',screening:'Choisissez une séance.',classics:'Redécouvrez un classique.',friends:'Organisez une sortie entre amis.',conversation:'Parlons cinéma.',galleryNote:'Captures réelles de l’appli. Faites défiler.',detailsTitle:'L’idée de film.some.',d1:'Faites des rencontres cinéphiles.',d1p:'Rencontrez celles et ceux qui vont voir les films que vous aimez. Ajoutez des amis, découvrez des ciné-clubs et organisez vos sorties.',d2:'Les séances rares, sans jouer les détectives.',d2p:'Le programme des cinémas parisiens, en toute simplicité. Cherchez par film ou réalisateur, filtrez les séances rares et les classiques, puis trouvez où et quand y aller.',d3:'Ensemble. Ou en solo.',d3p:'Partagez vos sorties ou gardez-les privées, échangez autour des séances et retrouvez vos souvenirs dans votre journal de cinéma.',noteTitle:'un petit mot de Vasilis.',noteBody:'À Paris, il y a trop de films et jamais assez de soirées. Je voulais trouver les séances que je ne voulais surtout pas rater, et les gens qui avaient envie d’y aller aussi. Alors j’ai créé film.some.',signoff:'On se voit au cinéma <span aria-label="cœur">♡</span>',expansionTitle:'Paris d’abord. <span aria-label="cœur">♡</span>',expansionBody:'D’autres villes à travers le monde sont déjà sur notre liste.',getApp:'Télécharger l’appli',privacy:'Confidentialité',terms:'Conditions',contact:'Contact',appleCredit:'Apple et le logo Apple sont des marques d’Apple Inc. App Store est une marque de service d’Apple Inc.',modalTitle:'le film commence bientôt.',modalBody:'Le lien vers l’App Store sera disponible très bientôt.',modalDone:'À très bientôt ♡',badgeAlt:'Télécharger dans l’App Store',galleryAria:'Captures d’écran de film.some',previousAria:'Capture précédente',nextAria:'Capture suivante',close:'Fermer',guidelines:'Règles de la communauté',deleteAccount:'Supprimer le compte'}
};
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
let lang=document.documentElement.lang==='fr'?'fr':'en';
function setLanguage(next){
  lang=next;const t=copy[lang];document.documentElement.lang=lang;
  $$('[data-i]').forEach(el=>{el.innerHTML=t[el.dataset.i]||''});
  $$('[data-lang]').forEach(el=>el.dataset.lang===lang?el.setAttribute('aria-current','page'):el.removeAttribute('aria-current'));
  $$('[data-legal]').forEach(el=>el.href='/'+el.dataset.legal+'/?lang='+lang);
  const badge=$('#store-badge-img');badge.src='/assets/launch/app-store-'+lang+'.svg';badge.alt=t.badgeAlt;
  $('[data-download]').setAttribute('aria-label',t.badgeAlt);
  $('#gallery').setAttribute('aria-label',t.galleryAria);$('#prev').setAttribute('aria-label',t.previousAria);$('#next').setAttribute('aria-label',t.nextAria);$('.close').setAttribute('aria-label',t.close);
  if(APP_STORE_URL){$('[data-download]').href=APP_STORE_URL;$('.footer-download').href=APP_STORE_URL;}
  document.title=lang==='fr'?'film.some — votre bande de cinéphiles.':'film.some — find your cinema people.';
}

const gallery=$('#gallery'),cards=[...$$('.screen')],count=$('#gallery-count');
let index=0,frame=0;
function updateGallery(){
  const start=gallery.getBoundingClientRect().left+parseFloat(getComputedStyle(gallery).paddingLeft);
  let nearest=0,min=Infinity;cards.forEach((card,i)=>{const distance=Math.abs(card.getBoundingClientRect().left-start);if(distance<min){min=distance;nearest=i;}});
  index=nearest;
  count.textContent=(index+1)+' / '+cards.length;
  $('#prev').disabled=gallery.scrollLeft<=3;
  $('#next').disabled=gallery.scrollLeft+gallery.clientWidth>=gallery.scrollWidth-3;
}
function toCard(i){
  const n=Math.max(0,Math.min(cards.length-1,i)),base=cards[0].offsetLeft;
  gallery.scrollTo({left:cards[n].offsetLeft-base,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
gallery.addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(updateGallery)},{passive:true});window.addEventListener('resize',updateGallery);
$('#prev').addEventListener('click',()=>toCard(index-1));$('#next').addEventListener('click',()=>toCard(index+1));
gallery.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();toCard(index+(e.key==='ArrowRight'?1:-1))}});
const modal=$('#download-modal');$('[data-download]').addEventListener('click',e=>{if(!APP_STORE_URL){e.preventDefault();modal.showModal()}});$('.close').addEventListener('click',()=>modal.close());$('.modal-done').addEventListener('click',()=>modal.close());modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
setLanguage(lang);updateGallery();
