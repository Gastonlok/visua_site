import {readFileSync} from 'node:fs';
import {test,expect,type Page} from '@playwright/test';
test.use({actionTimeout:30000});

test('library opens on its sections, topics and shelves',async({page})=>{
 await page.goto('/mediatheque');
 await expect(page.getByRole('heading',{level:1})).toHaveText('Médiathèque');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^index/);
 await expect(page.locator('.library-sections>li')).toHaveCount(3);
 await expect(page.locator('.library-topics:not(.library-formats) a')).toHaveCount(9);
 await expect(page.locator('.library-shelf')).toHaveCount(6);
 await page.screenshot({path:'outputs/library-home.png',fullPage:true});
 await page.locator('.library-shelf').filter({hasText:'Agriculture'}).getByRole('link',{name:/Tout voir/}).click();
 await expect(page.getByRole('heading',{level:1})).toHaveText('Agriculture');
 await expect(page.locator('.library-trail')).toContainText('Métiers');
 await expect(page.locator('.library-toolbar')).toContainText('50 contenus');
 await page.locator('.library-topics').getByRole('link',{name:/Élevage/}).click();
 await expect(page.locator('.library-items>li')).toHaveCount(8);
 await page.goto('/mediatheque/sujets/eau');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^index/);
 await expect(page.locator('.library-items>li')).toHaveCount(11);
 expect((await page.goto('/mediatheque/sujets/inconnu'))?.status()).toBe(404);
 // Addresses shared before sections existed.
 await page.goto('/mediatheque?theme=destinations');
 await expect(page.locator('.library-toolbar')).toContainText('22 contenus');
});

test('library filters, switches display and keeps the search',async({page})=>{
 await page.goto('/mediatheque');
 await page.getByRole('combobox',{name:'Catégorie',exact:true}).selectOption('agriculture');
 await page.getByRole('textbox',{name:'Rechercher',exact:true}).fill('apiculteur');
 await page.getByRole('button',{name:'Filtrer'}).click();
 await expect(page.locator('.library-items>li')).toHaveCount(1);
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^noindex/);
 await page.getByRole('link',{name:'Liste',exact:true}).click();
 await expect(page.locator('.library-items.is-list>li')).toHaveCount(1);
 await expect(page.getByRole('textbox',{name:'Rechercher',exact:true})).toHaveValue('apiculteur');
 await page.goto('/mediatheque?page=2&vue=liste');
 await expect(page.locator('.pagination')).toContainText('Page 2');
 await expect(page.locator('.library-items.is-list>li')).toHaveCount(24);
});

test('favourites stay on the device and open as a selection',async({page})=>{
 await page.goto('/mediatheque?selection=');
 await expect(page.getByRole('heading',{name:'Aucun favori pour le moment'})).toBeVisible();
 await page.goto('/mediatheque?q=apiculteur');
 const button=page.locator('.library-items .favorite-button').first(),mine=page.getByRole('link',{name:/Mes favoris/});
 await expect(button).toHaveAttribute('aria-pressed','false');
 await button.click();
 await expect(button).toHaveAttribute('aria-pressed','true');
 await expect(mine).toContainText('1');
 await page.goto('/experiences/parc-virunga');
 await page.getByRole('button',{name:/^Favori/}).click();
 await page.goto('/mediatheque');
 await expect(mine).toContainText('2');
 await mine.click();
 await expect(page.locator('.library-items>li')).toHaveCount(2);
 await expect(page.locator('.library-items .favorite-button[aria-pressed=true]')).toHaveCount(2);
});

test('light version prints without navigation and remains out of search results',async({page})=>{
 await page.goto('/mediatheque/apiculteur');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^noindex/);
 await expect(page.getByRole('button',{name:'Imprimer ou enregistrer en PDF'})).toBeVisible();
 await expect(page.locator('main img')).toHaveCount(0);
 await page.emulateMedia({media:'print'});
 for(const hidden of ['header.header','footer','.light-actions'])await expect(page.locator(hidden)).toBeHidden();
 await expect(page.locator('.light-brand')).toBeVisible();
 expect((await page.goto('/mediatheque/fiche-inconnue'))?.status()).toBe(404);
});

test('library works in English and on a phone',async({page})=>{
 await page.setViewportSize({width:375,height:800});
 for(const path of ['/mediatheque?lang=en','/mediatheque/categories/agriculture?lang=en','/mediatheque?lang=en&vue=liste','/mediatheque/apiculteur?lang=en']){
  await page.goto(path);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),path).toBe(true);
  await expect(page.locator('main')).not.toContainText(/Médiathèque|Version légère|Imprimer|Retour|Filtrer|Catégorie|Sujets|Tout voir|contenus/);
 }
 await expect(page.getByRole('heading',{level:1})).toHaveText('Beekeeper');
});

test('old addresses lead to the media library, which has its own place in the menu',async({page,request})=>{
 for(const [from,to] of [['/bibliotheque?q=apiculteur','/mediatheque?q=apiculteur'],['/bibliotheque/apiculteur','/mediatheque/apiculteur']]){
  const answer=await request.get(from,{maxRedirects:0});expect(answer.status()).toBe(308);expect(answer.headers().location).toContain(to);
 }
 await page.goto('/');
 await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('button',{name:'Médiathèque'}).click();
 await page.locator('#navigation-panel').getByRole('link',{name:'Toute la médiathèque'}).click();
 await expect(page.getByRole('heading',{level:1})).toHaveText('Médiathèque');
 await expect(page.locator('.library-sections img').first()).toBeVisible();
});

/** A small but real PDF: two pages of text in a standard font. */
function pdf(words:string[]){
 const objects=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Count '+words.length+'/Kids['+words.map((_,i)=>(4+i*2)+' 0 R').join(' ')+']>>','<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ...words.flatMap((word,i)=>{const text='BT /F1 36 Tf 60 700 Td ('+word+') Tj ET';return ['<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents '+(5+i*2)+' 0 R>>','<</Length '+text.length+'>>stream\n'+text+'\nendstream']})];
 let body='%PDF-1.4\n';const places=objects.map((object,i)=>{const at=body.length;body+=(i+1)+' 0 obj'+object+'endobj\n';return at}),start=body.length;
 return Buffer.from(body+'xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+places.map(at=>String(at).padStart(10,'0')+' 00000 n \n').join('')+'trailer<</Size '+(objects.length+1)+'/Root 1 0 R>>\nstartxref\n'+start+'\n%%EOF');
}
function sound(){
 const samples=8000,data=Buffer.alloc(44+samples,128);
 data.write('RIFF',0);data.writeUInt32LE(36+samples,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);data.writeUInt32LE(8000,24);data.writeUInt32LE(8000,28);data.writeUInt16LE(1,32);data.writeUInt16LE(8,34);data.write('data',36);data.writeUInt32LE(samples,40);return data;
}
const origin='http://127.0.0.1:'+(process.env.E2E_PORT||'3100');
async function administrator(page:Page){
 expect((await page.request.post('/api/auth/login',{headers:{Origin:origin},data:{email:'admin@visuaa.test',password:'Browser-test-password-2026!'}})).ok()).toBe(true);
 const panel=page.locator('.library-panel'),button=(name:string|RegExp)=>panel.getByRole('button',{name,exact:true}),field=(name:string)=>panel.getByRole('combobox',{name,exact:true}).or(panel.getByRole('textbox',{name,exact:true})).or(panel.getByLabel(name,{exact:true}));
 return {panel,button,field,done:(text:string|RegExp)=>expect(panel.getByRole('status').first()).toHaveText(text)};
}
const fits=(page:Page)=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);

test('a PDF is imported, filed, previewed, published, read online, shared, downloaded, counted, archived and deleted',async({page,request,context})=>{
 test.setTimeout(240000);
 await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
 const {panel,button,field,done}=await administrator(page),stamp=String(Date.now()),section='Orientation '+stamp,topic='Lycéens '+stamp,title='Choisir son métier '+stamp;
 await page.goto('/dashboard');
 await page.getByRole('navigation',{name:'Navigation de mon espace'}).getByRole('link',{name:'Médiathèque'}).click();
 await button('Catégories et sujets').click();
 await button('Nouvelle catégorie').click();
 await field('Nom').fill(section);
 await panel.locator('input[type=file]').setInputFiles('public/images/metier.webp');
 await expect(panel.getByAltText('Aperçu de l’image')).toBeVisible();
 await button('Enregistrer').click();await done('Catégorie enregistrée.');
 await button('Monter : '+section).click();await done('Ordre enregistré.');
 await button('Nouveau sujet').click();await field('Nom').fill(topic);await button('Enregistrer').click();await done('Sujet enregistré.');
 await page.goto('/mediatheque');
 await expect(page.locator('main')).not.toContainText(section);

 await page.goto('/dashboard?tab=library');
 await button('Ajouter une ressource').click();
 await field('Importer un fichier').setInputFiles({name:'piege.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n1 0 obj<</S/JavaScript/JS(app.alert(1))>>endobj\n%%EOF')});
 await expect(panel.getByRole('alert')).toContainText('Ce PDF contient un programme');
 await field('Importer un fichier').setInputFiles({name:'guide_'+stamp+'.pdf',mimeType:'application/pdf',buffer:pdf(['Bonjour Kinshasa','Deuxieme page'])});
 await expect(panel.locator('.library-file')).toContainText('guide_'+stamp+'.pdf');
 // The cover is the first page of the document.
 await expect(panel.getByAltText('Aperçu de la couverture')).toBeVisible();
 await field('Titre').fill(title);
 await field('Résumé').fill('Un guide pour préparer son orientation.');
 await field('Catégorie').selectOption({label:section});
 await panel.getByRole('checkbox',{name:topic}).check();
 await field('Mots-clés, séparés par des virgules (facultatif)').fill('lycée, conseil '+stamp);
 await field('Métiers et destinations associés').fill('geologue');
 await panel.locator('.library-fiches li button').first().click();
 await expect(panel.locator('.library-fiches .is-chosen li')).toHaveCount(1);
 await button('Publier').click();
 // Nothing typed is lost when publication is refused.
 await expect(panel.getByRole('alert')).toHaveText('Confirmez les droits de diffusion avant de publier.');
 await expect(field('Titre')).toHaveValue(title);
 await panel.getByRole('checkbox',{name:/le droit de diffuser/}).check();
 await panel.getByRole('checkbox',{name:/Recommander/}).check();
 await panel.screenshot({path:'outputs/media-editor.png'});
 const [preview]=await Promise.all([context.waitForEvent('page'),button('Aperçu').click()]);
 await expect(preview.getByRole('heading',{level:1})).toHaveText(title);
 await expect(preview.locator('.resource-preview')).toContainText('Brouillon');
 const previewUrl=preview.url();await preview.close();
 expect((await request.get(previewUrl)).status()).toBe(404);
 await button('Publier').click();await done('Ressource publiée dans la médiathèque.');

 await page.goto('/mediatheque');
 await expect(page.locator('.library-sections')).toContainText(section);
 for(const name of ['Ressources recommandées','Ajouts récents'])await expect(page.locator('.library-shelf').filter({hasText:name})).toContainText(title);
 await page.screenshot({path:'outputs/media-home.png',fullPage:true});
 await page.goto('/mediatheque?q='+encodeURIComponent('conseil '+stamp));
 await expect(page.locator('.library-items>li')).toHaveCount(1);
 await page.getByRole('link',{name:title,exact:true}).click();
 await expect(page.getByRole('heading',{level:1})).toHaveText(title);
 await expect(page.locator('.library-trail')).toContainText(section);
 await expect(page.locator('main').getByRole('link',{name:topic})).toBeVisible();
 const path=new URL(page.url()).pathname;
 const data=JSON.parse(await page.locator('main script[type="application/ld+json"]').innerText());
 expect([data['@type'],data.name,data.isAccessibleForFree]).toEqual(['DigitalDocument',title,true]);
 // The reader is only downloaded on demand, then shows the real text of the page.
 await expect(page.locator('.pdf-viewer')).toHaveCount(0);
 await page.getByRole('button',{name:'Lire en ligne'}).click();
 await expect(page.locator('.pdf-text')).toContainText('Bonjour Kinshasa',{timeout:60000});
 await expect(page.locator('.pdf-bar [role=status]')).toHaveText('Page 1 / 2');
 await page.screenshot({path:'outputs/media-pdf.png',fullPage:true});
 await page.getByRole('button',{name:'Page suivante'}).click();
 await expect(page.locator('.pdf-text')).toContainText('Deuxieme page');
 await page.getByRole('button',{name:'Agrandir'}).click();
 await expect(page.locator('.pdf-sheet canvas')).toBeVisible();
 await page.evaluate(()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true})});
 await page.getByRole('button',{name:'Partager'}).click();
 await expect(page.locator('.share-action [role=status]')).toHaveText('Lien copié.');
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(origin+path);
 const link=(await page.getByRole('link',{name:/^Télécharger/}).first().getAttribute('href'))!,first=await request.get(link,{maxRedirects:0});
 expect(first.status()).toBe(302);
 const file=first.headers().location,answer=await request.get(file,{maxRedirects:0});
 expect(answer.status()).toBe(302);expect(decodeURIComponent(answer.headers().location)).toContain('attachment;');
 await page.getByRole('button',{name:/^Favori/}).first().click();
 await page.goto('/mediatheque');
 await page.getByRole('link',{name:/Mes favoris/}).click();
 await expect(page.locator('.library-items>li')).toHaveCount(1);
 // The resource also appears where people look for this career.
 await page.goto('/experiences/dans-les-pas-du-geologue');
 await expect(page.locator('.resources-block')).toContainText(title);
 await page.goto('/metiers');
 await expect(page.locator('.resources-block')).toContainText(title);
 await page.setViewportSize({width:375,height:800});
 for(const address of ['/mediatheque',path,'/metiers']){await page.goto(address);expect(await fits(page),address).toBe(true)}
 await page.goto(path);await page.getByRole('button',{name:'Lire en ligne'}).click();
 await expect(page.locator('.pdf-text')).toContainText('Bonjour');expect(await fits(page)).toBe(true);
 await page.screenshot({path:'outputs/media-pdf-phone.png',fullPage:true});
 await page.goto(path+'?lang=en');await expect(page.locator('main')).not.toContainText(/Télécharger|Lire en ligne|Partager|Auteur|Fichier|Langue|Mots-clés|Ressources|Sujets/);
 await page.goto(path+'?lang=fr');
 await page.setViewportSize({width:1280,height:800});

 page.on('dialog',dialog=>void dialog.accept());
 await page.goto('/dashboard?tab=library');
 await expect(panel.locator('.news-list article').filter({hasText:title})).toContainText('1 consultation · 1 téléchargement');
 await button('Modifier : '+title).click();
 await button('Archiver').click();await done('Ressource archivée.');
 expect((await request.get(path)).status()).toBe(404);
 for(const address of [link,file])expect((await request.get(address,{maxRedirects:0})).status(),address).toBe(404);
 await button('Modifier : '+title).click();
 await button('Supprimer').click();await done('Ressource supprimée.');
 for(const [name,text] of [[section,'Catégorie supprimée.'],[topic,'Sujet supprimé.']]){
  await button('Catégories et sujets').click();await button('Modifier : '+name).click();await button('Supprimer').click();await done(text);
 }
 // A catalogue entry shows its place, deduced from its category.
 await page.goto('/dashboard?tab=contents&fiche=geologue');
 const place=page.locator('.library-place');
 await expect(place.getByLabel('Catégorie de la médiathèque')).toContainText('Automatique : Métiers › Mines › Exploration et géosciences');
 await expect(place.getByRole('checkbox',{name:'Études et recherche'})).toBeChecked();
});

test('several files become drafts at once, and each kind of media has its own player',async({page})=>{
 test.setTimeout(240000);
 const {panel,button,field,done}=await administrator(page),stamp=String(Date.now());
 await page.goto('/dashboard?tab=library');
 await button('Importer plusieurs fichiers').click();
 await field('Catégorie').selectOption('territoires');
 const photo=readFileSync('public/images/metier.webp');
 await field('Fichiers').setInputFiles([
  {name:'recit '+stamp+'.wav',mimeType:'audio/wav',buffer:sound()},{name:'faux '+stamp+'.pdf',mimeType:'application/pdf',buffer:Buffer.from('<html>')},
  {name:'fleuve '+stamp+'.webp',mimeType:'image/webp',buffer:photo},{name:'rive '+stamp+'.webp',mimeType:'image/webp',buffer:readFileSync('public/images/hero.webp')}]);
 await button('Importer').click();
 // One bad file does not stop the others.
 await expect(panel.getByRole('alert')).toContainText('2 brouillons créés, mais');
 await expect(panel.getByRole('alert')).toContainText('faux '+stamp+'.pdf');
 await button('Terminer').click();await done('2 brouillons créés.');

 const publish=async(name:string,body:string)=>{
  await button('Modifier : '+name).click();await field('Résumé').fill('Un essai du lecteur intégré.');
  if(body)await field('Description ou transcription').fill(body);
  await panel.getByRole('checkbox',{name:/le droit de diffuser/}).check();await button('Publier').click();await done('Ressource publiée dans la médiathèque.');
  return (await panel.locator('.news-list article').filter({hasText:name}).getByRole('link',{name:'Voir'}).getAttribute('href'))!;
 };
 const audio=await publish('recit '+stamp,'Le récit complet.'),gallery=await publish('fleuve '+stamp,'');
 await page.goto(audio);
 await expect.poll(()=>page.locator('.resource-player audio').evaluate((player:HTMLAudioElement)=>player.duration)).toBe(1);
 await page.goto(gallery);
 await expect(page.locator('.photo-grid li')).toHaveCount(2);
 await page.getByRole('button',{name:/^Agrandir/}).first().click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.getByRole('status')).toHaveText('1 / 2');
 await page.keyboard.press('ArrowRight');await expect(dialog.getByRole('status')).toHaveText('2 / 2');
 await page.screenshot({path:'outputs/media-gallery.png'});
 const [saved]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('link',{name:'Télécharger la photo'}).click()]);
 expect(saved.suggestedFilename()).toMatch(/\.webp$/);
 await page.keyboard.press('Escape');await expect(dialog).toBeHidden();

 // A panorama must be twice as wide as it is high; it opens in the 360° viewer.
 const image=async(width:number,height:number)=>Buffer.from(await page.evaluate(async([w,h])=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const pen=canvas.getContext('2d')!;for(let i=0;i<16;i++){pen.fillStyle='hsl('+i*22+' 60% 45%)';pen.fillRect(i*w/16,0,w/16,h)}return canvas.toDataURL('image/jpeg',.8).split(',')[1]},[width,height]),'base64');
 const square=await image(2100,2100),wide=await image(4096,2048);
 await page.goto('/dashboard?tab=library');await button('Ajouter une ressource').click();
 await field('Type de ressource').selectOption('panorama');
 await field('Importer un fichier').setInputFiles({name:'carre.jpg',mimeType:'image/jpeg',buffer:square});
 await expect(panel.getByRole('alert')).toContainText('deux fois plus large');
 await field('Importer un fichier').setInputFiles({name:'panorama '+stamp+'.jpg',mimeType:'image/jpeg',buffer:wide});
 await expect(panel.locator('.library-file')).toContainText('Panorama 360°');
 await field('Catégorie').selectOption('visites-360');await field('Résumé').fill('Un essai du lecteur à 360°.');
 await panel.getByRole('checkbox',{name:/le droit de diffuser/}).check();await button('Publier').click();await done('Ressource publiée dans la médiathèque.');
 await page.goto((await panel.locator('.news-list article').filter({hasText:'panorama '+stamp}).getByRole('link',{name:'Voir'}).getAttribute('href'))!);
 await page.getByRole('button',{name:'Explorer en 360°'}).click();
 await expect(page.locator('.viewer-stage canvas')).toBeVisible();
 await expect(page.locator('.viewer-overlay')).toHaveCount(0);await expect(page.locator('.viewer-shell .error-message')).toHaveCount(0);
 await page.screenshot({path:'outputs/media-panorama.png'});
 for(const [format,count] of [['audio',1],['photo',1]] as const){await page.goto('/mediatheque?format='+format+'&q='+stamp);await expect(page.locator('.library-items>li')).toHaveCount(count)}
});
