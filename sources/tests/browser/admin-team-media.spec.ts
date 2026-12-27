import {test,expect,type Page} from '@playwright/test';
test.use({actionTimeout:20000});
const password='Browser-test-password-2026!';
async function login(page:Page,email='admin@visuaa.test'){
 await page.goto('/connexion');await page.getByLabel('Adresse e-mail',{exact:true}).fill(email);await page.getByLabel('Mot de passe',{exact:true}).fill(password);await page.getByRole('button',{name:'Se connecter',exact:true}).click();await expect(page).toHaveURL(/dashboard/);
}
const origin='http://127.0.0.1:'+(process.env.E2E_PORT||'3100');
test('administrator assigns roles, support follows subscriptions and content manager sees only its tools',async({page,browser})=>{
 test.setTimeout(180000);await login(page);await page.goto('/dashboard?tab=users');
 await expect(page.getByRole('heading',{name:'Utilisateurs et rôles',exact:true})).toBeVisible();
 const form=page.locator('form').filter({has:page.getByRole('heading',{name:'Créer un compte',exact:true})});
 const suffix=Date.now();
 for(const role of ['support','content_manager']){
  await form.getByLabel('Nom',{exact:true}).fill(role==='support'?'Responsable assistance':'Responsable médias');await form.getByLabel('E-mail',{exact:true}).fill(role+suffix+'@test.example');await form.getByLabel('Mot de passe initial').fill(password);await form.getByLabel('Rôle',{exact:true}).selectOption(role);
  const saved=page.waitForResponse(r=>r.url().endsWith('/api/admin/users')&&r.request().method()==='POST');await form.getByRole('button',{name:'Créer le compte',exact:true}).click();expect((await saved).status()).toBe(201);
 }
 const supportContext=await browser.newContext(),support=await supportContext.newPage();await login(support,'support'+suffix+'@test.example');
 const nav=support.getByRole('navigation',{name:'Navigation de mon espace'});await expect(nav.getByRole('link',{name:'Abonnements',exact:true})).toBeVisible();await expect(nav.getByRole('link',{name:'Demandes et assistance',exact:true})).toBeVisible();await expect(nav.getByRole('link',{name:'Visuels des pages'})).toHaveCount(0);await expect(nav.getByRole('link',{name:'Utilisateurs et rôles'})).toHaveCount(0);
 await nav.getByRole('link',{name:'Abonnements',exact:true}).click();await support.getByRole('button',{name:'Ajouter un abonnement'}).click();await support.getByLabel('Nom du client',{exact:true}).fill('École partenaire');await support.getByLabel('E-mail du client').fill('ecole@test.example');await support.getByLabel('Offre convenue').fill('Licence annuelle');await support.getByLabel('Date de début').fill('2026-12-01');await support.getByLabel('Date de fin').fill('2027-11-30');await support.getByLabel('Statut de l’abonnement').selectOption('active');await support.getByRole('button',{name:'Enregistrer l’abonnement',exact:true}).click();await expect(support.getByRole('status')).toContainText('Abonnement enregistré.');await support.getByRole('button',{name:'Fermer',exact:true}).click();await expect(support.getByRole('heading',{name:'École partenaire'})).toBeVisible();
 await support.screenshot({path:'outputs/admin-support-subscriptions.png',fullPage:true});
 await support.setViewportSize({width:390,height:844});await support.screenshot({path:'outputs/admin-support-mobile.png',fullPage:true});expect(await support.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const managerContext=await browser.newContext(),manager=await managerContext.newPage();await login(manager,'content_manager'+suffix+'@test.example');
 const managerNav=manager.getByRole('navigation',{name:'Navigation de mon espace'});await expect(managerNav.getByRole('link',{name:'Visuels des pages'})).toBeVisible();await expect(managerNav.getByRole('link',{name:'Abonnements',exact:true})).toHaveCount(0);await expect(managerNav.getByRole('link',{name:'Demandes et assistance'})).toHaveCount(0);
 expect((await manager.request.get('/api/admin/subscriptions')).status()).toBe(403);expect((await support.request.get('/api/admin/page-visuals')).status()).toBe(403);
 await managerContext.close();await supportContext.close();
});

test('visual editor imports an image, replaces a page image with uploaded video and restores originals',async({page,browser})=>{
 test.setTimeout(240000);await login(page);
 const initial=await (await page.request.get('/api/admin/page-visuals')).json();for(const slot of ['home.hero','page.destinations','home.tourism']){const entry=initial.values[slot];if(entry?.value)expect((await page.request.put('/api/admin/page-visuals',{headers:{Origin:origin},data:{slot,version:entry.version,value:null}})).ok()).toBe(true)}
 await page.goto('/dashboard?tab=visuals');
 await expect(page.getByRole('heading',{name:'Visuels des pages',exact:true})).toBeVisible();await expect(page.getByLabel('Emplacement',{exact:true})).toHaveValue('home.hero');
 await page.getByLabel('Type de média').selectOption('image');await page.getByLabel('Importer une image',{exact:false}).setInputFiles('public/images/kinshasa.webp');await expect(page.getByRole('status')).toContainText('Image importée.');await page.getByLabel('Description du visuel').fill('Kinshasa, image d’accueil personnalisée');await page.getByLabel('Crédit / auteur').fill('Irene2005 · Test local');await page.getByLabel('Je dispose des droits').check();await page.getByRole('button',{name:'Publier ce visuel',exact:true}).click();await expect(page.getByRole('status')).toContainText('Visuel publié.');
 const publicContext=await browser.newContext(),publicPage=await publicContext.newPage();await publicPage.goto('/');await expect(publicPage.locator('.hero-media>img')).toHaveAttribute('alt','Kinshasa, image d’accueil personnalisée');await expect(publicPage.locator('.hero-media video')).toHaveCount(0);
 page.on('dialog',d=>d.accept());await page.getByRole('button',{name:'Restaurer le visuel d’origine'}).click();await expect(page.getByRole('status')).toContainText('Visuel d’origine restauré.');
 await page.getByLabel('Page',{exact:true}).selectOption({label:'Tourisme'});await expect(page.getByLabel('Emplacement',{exact:true})).toHaveValue('page.destinations');await page.getByLabel('Type de média').selectOption('video');
 await page.getByLabel('Importer une vidéo, un PDF ou un son').setInputFiles('public/videos/visua-hero.mp4');await expect(page.locator('.media-library').getByRole('status').filter({hasText:'Fichier importé et classé'})).toContainText('Fichier importé et classé');await page.getByRole('button',{name:'Utiliser cette vidéo',exact:true}).first().click();await page.getByLabel('Description du visuel').fill('Séquence animée de découverte du Congo');await page.getByLabel('Crédit / auteur').fill('VISUAA · Illustration animée');await page.getByLabel('Je dispose des droits').check();
 await page.screenshot({path:'outputs/admin-page-visual-editor.png',fullPage:true});await page.getByRole('button',{name:'Publier ce visuel',exact:true}).click();await expect(page.getByRole('status')).toContainText('Visuel publié.');
 await publicPage.goto('/destinations');const video=publicPage.locator('.section-hero-visual video');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime>0&&!v.paused)).toBe(true);await expect(publicPage.locator('.section-hero-visual figcaption')).toContainText('VISUAA · Illustration animée');await publicPage.locator('.section-hero-visual').getByRole('button',{name:'Mettre l’animation en pause'}).click();await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);await publicPage.screenshot({path:'outputs/public-tourism-video.png',fullPage:false});
 await publicPage.setViewportSize({width:390,height:844});await publicPage.screenshot({path:'outputs/public-tourism-video-mobile.png',fullPage:false});expect(await publicPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'outputs/admin-page-visual-editor-mobile.png',fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 // Reuse the same video in an immersive home tile and check its controls stay usable above the overlay.
 const state=await (await page.request.get('/api/admin/page-visuals')).json(),value=state.values['page.destinations'].value;
 expect((await page.request.put('/api/admin/page-visuals',{headers:{Origin:origin},data:{slot:'home.tourism',version:state.values['home.tourism']?.version||0,value}})).ok()).toBe(true);
 // Played normally first, the same file must still be usable by the 360° player.
 expect(await publicPage.locator('.section-hero-visual video').getAttribute('crossorigin')).toBe('anonymous');
 await publicPage.goto('/');const tile=publicPage.locator('.universe-card').first();await tile.scrollIntoViewIfNeeded();await expect.poll(()=>tile.locator('video').evaluate((v:HTMLVideoElement)=>v.currentTime>0&&!v.paused)).toBe(true);await tile.getByRole('button',{name:'Mettre l’animation en pause'}).click();await expect.poll(()=>tile.locator('video').evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);await tile.screenshot({path:'outputs/public-home-tile-video.png'});
 await page.request.put('/api/admin/page-visuals',{headers:{Origin:origin},data:{slot:'home.tourism',version:(state.values['home.tourism']?.version||0)+1,value:null}});
 await page.getByRole('button',{name:'Restaurer le visuel d’origine'}).click();await expect(page.getByRole('status')).toContainText('Visuel d’origine restauré.');
 await publicPage.goto('/destinations');await expect(publicPage.locator('.section-hero-visual video')).toHaveCount(0);await publicContext.close();
});
