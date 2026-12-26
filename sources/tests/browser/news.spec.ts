import {test,expect,type APIRequestContext} from '@playwright/test';

const headers={Origin:'http://127.0.0.1:'+(process.env.E2E_PORT||'3100')};
const endpoint='/api/admin/actualites';
const password='Browser-test-password-2026!';
async function login(client:APIRequestContext,email='admin@visuaa.test'){
 const r=await client.post('/api/auth/login',{headers,data:{email,password}});
 expect(r.ok()).toBe(true);
}
test('news replaces the old tourism feature and keeps the gallery and regional links',async({page})=>{
 await page.goto('/#actualites');
 const news=page.locator('#rubriques + #actualites');
 await expect(news.getByRole('heading',{name:'Dernières actualités'})).toBeVisible();
 await expect(page.getByText('L’évasion commence ici.')).toHaveCount(0);
 await expect(page.locator('#immersion #tourisme')).toBeVisible();
 for(const width of [1440,768,390,320]){
  await page.setViewportSize({width,height:960});
  await news.scrollIntoViewIfNeeded();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  for(const img of await news.locator('img').all()){
   await img.scrollIntoViewIfNeeded();
   await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
  }
  if(width===1440||width===390)await news.screenshot({path:'outputs/news-home-'+width+'.png',animations:'disabled'});
 }
 await news.getByRole('link',{name:'Toutes les actualités'}).click();
 await expect(page).toHaveURL(/\/actualite$/);
 await page.goto('/?lang=en#actualites');
 await expect(news.getByRole('link',{name:'All news'})).toHaveAttribute('href','/actualite?lang=en');
});

test('publishers can draft, publish, correct and withdraw a story with a cover',async({page,request})=>{
 test.setTimeout(150000);
 expect((await request.get(endpoint)).status()).toBe(401);
 await login(page.request);
 await page.goto('/dashboard');
 await page.getByRole('navigation',{name:'Navigation de mon espace'}).getByRole('link',{name:'Actualités'}).click();
 const panel=page.locator('.news-panel');
 const title='Rencontre avec une géologue '+Date.now();
 await panel.getByRole('button',{name:'Nouvelle actualité'}).click();
 await panel.getByLabel('Titre',{exact:true}).fill(title);
 await panel.getByLabel('Rubrique').selectOption('metiers');
 await panel.getByLabel('Résumé').fill('Une rencontre pour découvrir les métiers des mines.');
 await panel.getByLabel('Texte de l’article').fill('Premier paragraphe.\n\nSecond paragraphe.');
 await panel.locator('input[type=file]').setInputFiles('public/images/metier.webp');
 await panel.getByLabel('Description de la photo').fill('La carrière de Goma');
 await expect.poll(()=>panel.locator('.news-picture img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
 await panel.screenshot({path:'outputs/news-editor.png'});
 async function submit(label:string){
  const response=page.waitForResponse(r=>r.url().endsWith(endpoint)&&r.request().method()==='POST');
  await panel.getByRole('button',{name:label,exact:true}).click();
  const r=await response;
  expect(r.status(),await r.text()).toBe(200);
  return (await r.json()).item;
 }
 const first=await submit('Enregistrer le brouillon');
 const path='/actualite/'+first.id;
 expect(first.publishedAt).toBeNull();
 expect((await request.get(path)).status()).toBe(404);
 expect(await (await request.get('/')).text()).not.toContain(title);
 const row=panel.locator('article').filter({hasText:title});
 await row.getByRole('button',{name:'Modifier'}).click();
 const article=await submit('Publier');
 expect(article.publishedAt).toBeTruthy();
 expect((await page.request.post(endpoint,{headers,data:{...first,publish:false}})).status()).toBe(409);
 await page.goto('/');
 const section=page.locator('#actualites');
 await expect(section.locator('article').first()).toContainText(title);
 await expect(section.locator('img').first()).toHaveAttribute('src',first.image);
 await section.getByText(title).click();
 await expect(page.locator('article h1')).toHaveText(title);
 await expect(page.locator('.article-body p')).toHaveCount(2);
 expect(await (await request.get('/sitemap.xml')).text()).toContain(path);
 await page.goto('/actualite?theme=territoires');
 await expect(page.locator('#actualites')).not.toContainText(title);
 await page.goto('/actualite?theme=metiers');
 await expect(page.locator('#actualites')).toContainText(title);
 await page.goto('/dashboard?tab=news');
 await row.getByRole('button',{name:'Modifier'}).click();
 await panel.getByLabel('Titre',{exact:true}).fill(title+' corrigée');
 const corrected=await submit('Publier les modifications');
 expect(corrected.publishedAt).toBe(article.publishedAt);
 await row.getByRole('button',{name:'Modifier'}).click();
 page.once('dialog',dialog=>dialog.accept());
 const withdrawn=await submit('Retirer du site');
 expect(withdrawn.publishedAt).toBeNull();
 expect((await request.get(path)).status()).toBe(404);
 expect(await (await request.get('/sitemap.xml')).text()).not.toContain(path);
});

test('content managers can publish, support cannot, only three most recent are featured',async({page,request,browser})=>{
 test.setTimeout(120000);
 await login(request);
 for(const role of ['support','content_manager']){
  const email=role+Date.now()+'@test.example';
  const r=await request.post('/api/admin/users',{headers,data:{role,email,password,name:'Equipe VISUA'}});
  expect(r.status()).toBe(201);
  const ctx=await browser.newContext({baseURL:headers.Origin});
  await login(ctx.request,email);
  const client=ctx.request;
  const article={title:'Actualité',version:0,topic:'territoires',summary:'',body:'Présentation de la galerie.',image:'',imageCredit:'',imageAlt:'',publish:true};
  if(role==='support'){
   expect((await client.get(endpoint)).status()).toBe(403);
   expect((await client.post(endpoint,{headers,data:article})).status()).toBe(403);
  }else{
   const articles=[];
   for(let i=1;i<=4;i++){
    const r=await client.post(endpoint,{headers,data:{...article,title:'Publication tourisme '+i}});
    expect(r.status()).toBe(200);
    articles.push((await r.json()).item);
   }
   await page.goto('/#actualites');
   const home=page.locator('#actualites');
   await expect(home.locator('h3')).toHaveText(['Publication tourisme 4','Publication tourisme 3','Publication tourisme 2']);
   await page.goto('/actualite?theme=territoires');
   await expect(home.locator('article')).toHaveCount(4);
   for(const item of articles)expect((await client.post(endpoint,{headers,data:{...item,publish:false}})).status()).toBe(200);
  }
  await ctx.close();
 }
});
