import {test,expect,type APIRequestContext} from '@playwright/test';

const headers={Origin:'http://127.0.0.1:'+(process.env.E2E_PORT||'3100')};
const endpoint='/api/admin/questions';
const password='Browser-test-password-2026!';
async function login(client:APIRequestContext,email='admin@visuaa.test'){
 const r=await client.post('/api/auth/login',{headers,data:{email,password}});
 expect(r.ok()).toBe(true);
}

test('the administrator creates, publishes, features and withdraws a question',async({page,request})=>{
 test.setTimeout(240000);
 expect((await request.get(endpoint)).status()).toBe(401);
 await login(page.request);
 await page.goto('/dashboard');
 await page.getByRole('navigation',{name:'Navigation de mon espace'}).getByRole('link',{name:'Notre sélection'}).click();
 const panel=page.locator('.questions-panel'),rows=panel.locator('.news-list article');
 await expect(rows).toHaveCount(6);
 await panel.screenshot({path:'outputs/questions-list.png'});
 const title='Combien de provinces compte la RDC ? '+Date.now();
 await panel.getByRole('button',{name:'Nouvelle question'}).click();
 const field=(name:string)=>panel.getByLabel(name,{exact:true});
 await field('Question').fill(title);
 await field('Réponse courte').fill('Vingt-six provinces.');
 await field('Titre de la partie').fill('Depuis quand ?');
 await field('Texte de la partie').fill('Depuis le découpage de 2015.');
 async function submit(label:string,status=200,method='POST'){
  const response=page.waitForResponse(r=>r.url().endsWith(endpoint)&&r.request().method()===method);
  await panel.getByRole('button',{name:label,exact:true}).click();
  const r=await response;
  expect(r.status(),await r.text()).toBe(status);
  return r.json();
 }
 // Nothing typed is lost when publication is refused.
 await submit('Publier',400);
 await expect(panel.getByRole('alert')).toHaveText('Ajoutez une photo avant de publier.');
 await expect(field('Question')).toHaveValue(title);
 await panel.locator('input[type=file]').setInputFiles('public/images/metier.webp');
 await field('Description de la photo').fill('Une carrière à Goma');
 await field('Nom de la source 1').fill('Source de test');
 await field('Adresse de la source 1').fill('https://example.com/provinces');
 await field('Texte du bouton').fill('Explorer les territoires');
 await field('Page à ouvrir').fill('/destinations');
 await panel.screenshot({path:'outputs/questions-editor.png'});
 const {item:first}=await submit('Enregistrer le brouillon'),path='/questions/'+first.slug;
 expect(first.slug).toMatch(/^combien-de-provinces-compte-la-rdc-/);
 expect((await request.get(path)).status()).toBe(404);
 expect(await (await request.get('/questions')).text()).not.toContain(title);
 const editButton=panel.getByRole('button',{name:'Modifier : '+title});
 await editButton.click();
 const {item:published}=await submit('Publier');
 expect((await page.request.post(endpoint,{headers,data:{...first,publish:false}})).status()).toBe(409);

 // The newest question takes the first automatic place, on the French site only.
 await page.goto('/');
 const cards=page.locator('#selection .question-cards a');
 await expect(cards).toHaveCount(3);
 await expect(cards.first()).toContainText(title);
 await cards.first().click();
 await expect(page.getByRole('heading',{level:1})).toHaveText(title);
 await expect(page.locator('.question-section h2')).toHaveText('Depuis quand ?');
 await expect(page.locator('.question-sources a')).toHaveAttribute('href','https://example.com/provinces');
 await expect(page.locator('.question-actions a')).toHaveAttribute('href','/destinations');
 await page.goto('/?lang=en');
 await expect(cards).toHaveCount(3);
 await expect(page.locator('#selection')).not.toContainText(title);
 await page.goto(path+'?lang=en');
 await expect(page.getByText('This answer is only available in French.')).toBeVisible();
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',headers.Origin+path);
 const sitemap=await (await request.get('/sitemap.xml')).text();
 expect(sitemap).toContain(path+'<');
 expect(sitemap).not.toContain(path+'?lang=en');

 await page.goto('/dashboard?tab=questions');
 await editButton.click();
 await panel.getByRole('button',{name:'Ajouter la version anglaise'}).click();
 await field('Question (anglais)').fill('How many provinces does the DRC have?');
 await submit('Publier les modifications',400);
 await expect(panel.getByRole('alert')).toContainText('version anglaise');
 await field('Réponse courte (anglais)').fill('Twenty-six provinces.');
 await field('Titre de la partie (anglais)').fill('Since when?');
 await field('Texte de la partie (anglais)').fill('Since the 2015 reform.');
 await field('Description de la photo (anglais)').fill('A quarry in Goma');
 await field('Texte du bouton (anglais)').fill('Explore the territories');
 const {item:translated}=await submit('Publier les modifications');
 expect(translated.slug).toBe(first.slug);
 expect(translated.publishedAt).toBe(published.publishedAt);
 await page.goto(path+'?lang=en');
 await expect(page.getByRole('heading',{level:1})).toHaveText('How many provinces does the DRC have?');
 await expect(page.locator('.question-actions a')).toHaveAttribute('href','/destinations?lang=en');

 await page.goto('/dashboard?tab=questions');
 await panel.getByLabel('Place 1').selectOption('ou-vivent-les-bonobos');
 await submit('Enregistrer l’accueil',200,'PUT');
 await page.goto('/?lang=fr');
 await expect(cards.nth(0)).toContainText('Où vivent les bonobos ?');
 await expect(cards.nth(1)).toContainText(title);

 await page.goto('/dashboard?tab=questions');
 await editButton.click();
 page.once('dialog',dialog=>dialog.accept());
 await submit('Retirer du site');
 expect((await request.get(path)).status()).toBe(404);
 await panel.getByLabel('Place 1').selectOption('');
 await submit('Enregistrer l’accueil',200,'PUT');
 for(const width of [1440,390,320]){
  await page.setViewportSize({width,height:900});
  await editButton.click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBe(true);
  if(width===390)await panel.screenshot({path:'outputs/questions-editor-390.png'});
  await panel.getByRole('button',{name:'Annuler'}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width)).toBe(true);
 }
});

test('built-in questions can be corrected and withdrawn, and only publishers have access',async({request,browser})=>{
 test.setTimeout(120000);
 await login(request);
 const list=async()=>(await (await request.get(endpoint)).json()).items;
 const save=(data:object)=>request.post(endpoint,{headers,data});
 const okapi=(await list()).find((item:{slug:string})=>item.slug==='okapi-zebre-ou-girafe'),path='/questions/'+okapi.slug;
 const answer='Non, c’est une girafe de forêt.';
 const r=await save({...okapi,fr:{...okapi.fr,answer},publish:true});
 expect(r.status(),await r.text()).toBe(200);
 let saved=(await r.json()).item;
 expect(saved.image).toBe(okapi.image);
 expect((await list()).filter((item:{slug:string})=>item.slug===okapi.slug)).toHaveLength(1);
 expect(await (await request.get(path)).text()).toContain(answer);
 expect((await save({...okapi,publish:true})).status()).toBe(409);
 for(const bad of [{image:'/images/kinshasa.webp'},{sources:[{title:'x',url:'javascript:alert(1)'}]},{fr:{...okapi.fr,next:{label:'x',href:'//example.com'}}}])
  expect((await save({...saved,...bad,publish:true})).status()).toBe(400);
 saved=(await (await save({...saved,publish:false})).json()).item;
 expect((await request.get(path)).status()).toBe(404);
 expect((await request.put(endpoint,{headers,data:[okapi.slug,'','']})).status()).toBe(400);
 expect((await request.put(endpoint,{headers,data:['prix-du-cobalt','prix-du-cobalt','']})).status()).toBe(400);
 expect((await save({...saved,fr:okapi.fr,publish:true})).status()).toBe(200);
 expect((await request.get(path)).status()).toBe(200);
 for(const [role,status] of [['support',403],['content_manager',200]] as const){
  const email=role+'-questions-'+Date.now()+'@test.example';
  expect((await request.post('/api/admin/users',{headers,data:{role,email,password,name:'Equipe VISUA'}})).status()).toBe(201);
  const ctx=await browser.newContext({baseURL:headers.Origin});
  await login(ctx.request,email);
  expect((await ctx.request.get(endpoint)).status()).toBe(status);
  expect((await ctx.request.put(endpoint,{headers,data:['','','']})).status()).toBe(status);
  await ctx.close();
 }
});
