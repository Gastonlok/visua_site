import {test, expect} from '@playwright/test';

test('tourism and careers have distinct entry points, with mining featured inside careers', async ({page}) => {
 const errors:string[] = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.setViewportSize({width:1440,height:1000});
 await page.goto('/');
 test.setTimeout(120000);
 await expect(page.getByRole('heading',{level:1})).toContainText('Vivez le Congo.');
 expect((await page.locator('.editorial-header').boundingBox())?.height).toBeLessThanOrEqual(112);
 for(const image of await page.locator('.immersive-home img').all()){
  await image.scrollIntoViewIfNeeded();
  await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
 }
 await page.evaluate(()=>scrollTo(0,0));
 await page.screenshot({path:'test-results/visua-immersive-desktop.png',fullPage:true});
 await page.locator('.immersive-hero .hero-actions').getByRole('link',{name:'Explorer le tourisme',exact:true}).click();
 await expect(page).toHaveURL(/\/destinations$/);
 await expect(page.getByRole('heading',{level:1})).toHaveText('Explorez le tourisme en RDC.');
 await page.goto('/');
 await page.locator('.immersive-hero .hero-actions').getByRole('link',{name:'Découvrir les métiers',exact:true}).click();
 await expect(page).toHaveURL(/\/metiers$/);
 await expect(page.locator('.career-spotlight')).toContainText('Les métiers des mines');
 await page.getByRole('link',{name:'Explorer les métiers miniers',exact:true}).click();
 await expect(page.locator('select[name=domaine]')).toHaveValue('mines');
 await page.getByLabel('Rechercher',{exact:true}).fill('Ingénieur / ingénieure des mines');
 await page.getByRole('button',{name:'Filtrer',exact:true}).click();
 await page.locator('.career-card[href*="ingenieur-planification-miniere"]').click();
 await expect(page).toHaveURL(/experiences\/ingenieur-planification-miniere/);
 await expect(page.getByRole('heading',{name:'Son rôle',exact:true})).toBeVisible();
 await expect(page.locator('.section-hero-visual figcaption')).toContainText('Photographie de contexte');
 await page.getByRole('link',{name:'Préparer sa formation',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Formations : préparer son parcours'})).toBeInViewport();
 await expect(page.locator('#competences li')).not.toHaveCount(0);
 await page.screenshot({path:'test-results/visua-immersive-career.png',fullPage:true});
 await page.locator('.detail-actions').getByRole('link',{name:'Réserver une séance'}).click();
 await expect(page).toHaveURL(/contact\?objet=demonstration&fiche=/);
 await expect(page.locator('main form')).toBeVisible();
 expect(errors).toEqual([]);
});

test('our selection asks three questions and leads to sourced answers in both languages',async({page})=>{
 await page.goto('/');
 const section=page.locator('#selection'),cards=section.locator('.question-cards a');
 await expect(section.getByRole('heading',{level:2})).toHaveText('Notre sélection');
 await expect(cards).toHaveCount(3);
 for(const [width,count] of [[1440,3],[390,1]]){
  await page.setViewportSize({width,height:900});
  expect(await cards.evaluateAll(items=>items.filter(item=>item.getBoundingClientRect().top===items[0].getBoundingClientRect().top).length)).toBe(count);
 }
 await section.getByRole('link',{name:'C’est quoi, le corridor de Lobito ?'}).click();
 await expect(page).toHaveURL(/\/questions\/corridor-de-lobito$/);
 await expect(page.getByRole('heading',{level:1})).toHaveText('C’est quoi, le corridor de Lobito ?');
 await expect(page.locator('.question-sources li')).toHaveCount(3);
 await expect(page.locator('.question-more .question-cards a')).toHaveCount(3);
 await page.goto('/?lang=en');
 await section.getByRole('link',{name:'See more questions'}).click();
 await expect(page).toHaveURL(/\/questions\?lang=en/);
 await expect(page.locator('.question-list a')).toHaveCount(6);
 await expect(page.getByRole('link',{name:'Suggest a question'})).toHaveAttribute('href',/^\/contact\?objet=information&lang=en$/);
 for(const path of ['/questions','/questions/corridor-de-lobito'])for(const width of [1440,800,390,320]){
  await page.setViewportSize({width,height:900});
  await page.goto(path+'?lang=fr');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' '+width).toBe(true);
  // The first answer is visible without scrolling on a computer.
  if(width===1440)await expect(page.locator(path==='/questions'?'.question-list li:first-child h2':'.question-intro p')).toBeInViewport();
 }
 await page.goto('/questions?lang=en');
 for(const href of await page.locator('.question-list a').evaluateAll(links=>links.map(link=>link.getAttribute('href')!))){
  expect(href).toContain('lang=en');
  const response=await page.request.get(href);expect(response.status(),href).toBe(200);
  const next=/class="home-button primary" href="([^"]+)"/.exec(await response.text())![1].replaceAll('&amp;','&');
  expect((await page.request.get(next)).status(),next).toBe(200);
 }
 expect((await page.request.get('/questions/inconnue')).status()).toBe(404);
});

test('tourism filters by place, independently of outdated career parameters',async({page})=>{
 await page.goto('/destinations?type=metier&domaine=mines');
 const form=page.locator('#catalogue-filters');
 await expect(form.locator('[name=domaine]')).toHaveCount(0);
 await expect(page.locator('.career-card')).toHaveCount(0);
 await form.getByRole('combobox',{name:'Type de lieu'}).selectOption('eaux-paysages');
 await form.getByRole('button',{name:'Filtrer'}).click();
 await expect(page).toHaveURL(/famille=eaux-paysages/);
 await expect(form).toBeInViewport();
 await expect(page.locator('.experience-card[href*="chutes-zongo"]')).toBeVisible();
 await expect(page.locator('.experience-card[href*="parc-virunga"]')).toHaveCount(0);
 await form.getByRole('link',{name:'Réinitialiser'}).click();
 await expect(form.locator('[name=famille]')).toHaveValue('all');
});

test('home is readable on mobile, respects reduced motion and keeps province links', async ({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 for(const width of [320,390,768,1024]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  if(width===390){
   expect((await page.locator('.editorial-header').boundingBox())?.height).toBeLessThanOrEqual(68);
   for(const image of await page.locator('.immersive-home img').all())await image.scrollIntoViewIfNeeded();
   await page.evaluate(()=>scrollTo(0,0));
   await page.screenshot({path:'test-results/visua-immersive-mobile.png',fullPage:true});
  }
 }
 expect(await page.locator('.immersive-home').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.effect?.getTiming().iterations===Infinity).length)).toBe(0);
 await page.locator('.territory-links').getByRole('link',{name:'Haut-Katanga',exact:true}).click();
 await expect(page).toHaveURL(/destinations\?province=Haut-Katanga/);
 await expect(page.locator('select[name=province]')).toHaveValue('Haut-Katanga');
});

test('the DRC gallery opens the selected photo and can reach a destination by keyboard',async({page})=>{
 await page.goto('/');
 const gallery=page.getByRole('region',{name:'La RDC en images'});
 const mosaic=gallery.locator('li');
 await expect(mosaic).toHaveCount(5);
 await expect(page.locator('.immersion-section')).toHaveCount(0);
 await expect(mosaic.first().getByRole('link')).toHaveAttribute('href','/experiences/pont-marechal-matadi');
 const opener=mosaic.nth(1).getByRole('button');
 await opener.focus();
 await page.keyboard.press('Enter');
 const dialog=page.getByRole('dialog',{name:'La RDC en images'});
 await expect(dialog.getByRole('heading')).toHaveText('Parc national de la Salonga');
 await page.keyboard.press('ArrowLeft');
 await expect(dialog.getByRole('heading')).toHaveText('Pont Maréchal à Matadi');
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 await expect(opener).toBeFocused();
 await gallery.getByRole('button',{name:/Voir les \d+ photos/}).click();
 await dialog.getByRole('button',{name:'Photo suivante'}).click();
 await dialog.getByRole('link',{name:'Découvrir la destination'}).click();
 await expect(page).toHaveURL(/experiences\/parc-salonga/);
 await expect(page.locator('h1')).toContainText('Parc national de la Salonga');
});

test('the nine illustrated topics follow the gallery and link to both VISUA catalogues',async({page})=>{
 await page.goto('/#rubriques');
 const topics=page.locator('#immersion + #rubriques');
 await expect(topics.getByRole('heading',{name:'Choisissez la rubrique qui vous intéresse'})).toBeVisible();
 const links=topics.getByRole('link');
 await expect(links).toHaveCount(9);
 await expect(topics.locator('.topic-grid img')).toHaveCount(9);
 for(const [width,count] of [[1440,3],[768,2],[390,1]]){
  await page.setViewportSize({width,height:900});
  const firstRow=await links.evaluateAll(items=>items.filter(item=>item.getBoundingClientRect().top===items[0].getBoundingClientRect().top).length);
  expect(firstRow).toBe(count);
 }
 await topics.getByRole('link',{name:'Métiers des mines'}).click();
 await expect(page.locator('[name=domaine]')).toHaveValue('mines');
 await page.goto('/?lang=en#rubriques');
 await expect(topics.getByRole('heading')).toHaveText('Choose a topic that interests you');
 await topics.getByRole('link',{name:'Culture and museums'}).click();
 await expect(page.locator('[name=famille]')).toHaveValue('culture-musees');
 await expect(page.locator('html')).toHaveAttribute('lang','en');
});

test('the real panorama is available on demand with a text alternative', async ({page})=>{
 let panoramaRequested=false;
 page.on('request',request=>{if(request.url().endsWith('/images/panorama.jpg'))panoramaRequested=true});
 await page.goto('/');
 await page.getByRole('link',{name:'Découvrir la visite à 360°',exact:true}).click();
 await expect(page).toHaveURL(/experiences\/premiers-pas-en-360/);
 await expect(page.locator('.visit-outline')).toContainText('Forest Tower, Danemark');
 await expect(page.locator('#alternative')).toContainText('Ce lieu n’est pas en RDC');
 expect(panoramaRequested).toBe(false);
 await page.getByRole('button',{name:'Explorer en 360°'}).click();
 await expect.poll(()=>panoramaRequested).toBe(true);
 await expect(page.locator('.viewer-stage')).toBeVisible();
});

test('English home translates the new design and keeps its links localized',async ({page})=>{
 await page.goto('/?lang=en');
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.locator('#nav-trigger-0')).toHaveText('Home');
 await expect(page.getByRole('heading',{level:1})).toContainText('Experience the Congo.');
 const gallery=page.getByRole('region',{name:'The DRC in pictures'});
 await expect(gallery.locator('li a').first()).toHaveAttribute('href','/experiences/pont-marechal-matadi?lang=en');
 await page.getByRole('link',{name:'Take a 360° tour',exact:true}).click();
 await expect(page).toHaveURL(/lang=en/);
 await expect(page.getByRole('heading',{name:'How to explore this experience'})).toBeVisible();
});

test('the immersive home and catalogue remain usable without JavaScript',async ({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 const page=await context.newPage();
 await page.goto('http://127.0.0.1:'+(process.env.E2E_PORT||'3100')+'/');
 await expect(page.getByRole('heading',{level:1})).toBeVisible();
 await expect(page.locator('.possibility-section')).toContainText('La découverte');
 await expect(page.locator('.rdc-mosaic a')).toHaveCount(5);
 await expect(page.locator('.rdc-gallery button:visible')).toHaveCount(0);
 await page.locator('.immersive-hero .hero-actions').getByRole('link',{name:'Découvrir les métiers',exact:true}).click();
 await expect(page).toHaveURL(/\/metiers$/);
 await expect(page.locator('.career-card').first()).toBeVisible();
 await context.close();
});
