import {test,expect} from '@playwright/test';

test('library filters, switches display and keeps the search',async({page})=>{
 await page.goto('/bibliotheque');
 await expect(page.getByRole('heading',{level:1})).toHaveText('Bibliothèque');
 await expect(page.locator('.library-items.is-grid>li')).toHaveCount(24);
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^index/);
 await page.getByLabel('Thème').selectOption('agriculture');
 await page.getByRole('textbox',{name:'Rechercher',exact:true}).fill('apiculteur');
 await page.getByRole('button',{name:'Filtrer'}).click();
 await expect(page.locator('.library-items>li')).toHaveCount(1);
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^noindex/);
 await page.getByRole('link',{name:'Liste',exact:true}).click();
 await expect(page.locator('.library-items.is-list>li')).toHaveCount(1);
 await expect(page.getByRole('textbox',{name:'Rechercher',exact:true})).toHaveValue('apiculteur');
 await page.goto('/bibliotheque?page=2&vue=liste');
 await expect(page.locator('.pagination')).toContainText('Page 2');
 await expect(page.locator('.library-items.is-list>li')).toHaveCount(24);
});

test('favourites stay on the device and open as a selection',async({page})=>{
 await page.goto('/bibliotheque?selection=');
 await expect(page.getByRole('heading',{name:'Aucun favori pour le moment'})).toBeVisible();
 await page.goto('/bibliotheque?q=apiculteur');
 const button=page.locator('.library-items .favorite-button').first(),mine=page.getByRole('link',{name:/Mes favoris/});
 await expect(button).toHaveAttribute('aria-pressed','false');
 await button.click();
 await expect(button).toHaveAttribute('aria-pressed','true');
 await expect(mine).toContainText('1');
 await page.goto('/experiences/parc-virunga');
 await page.getByRole('button',{name:/^Favori/}).click();
 await page.goto('/bibliotheque');
 await expect(mine).toContainText('2');
 await mine.click();
 await expect(page.locator('.library-items>li')).toHaveCount(2);
 await expect(page.locator('.library-items .favorite-button[aria-pressed=true]')).toHaveCount(2);
});

test('light version prints without navigation and remains out of search results',async({page})=>{
 await page.goto('/bibliotheque/apiculteur');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^noindex/);
 await expect(page.getByRole('button',{name:'Imprimer ou enregistrer en PDF'})).toBeVisible();
 await expect(page.locator('main img')).toHaveCount(0);
 await page.emulateMedia({media:'print'});
 for(const hidden of ['header.header','footer','.light-actions'])await expect(page.locator(hidden)).toBeHidden();
 await expect(page.locator('.light-brand')).toBeVisible();
 expect((await page.goto('/bibliotheque/fiche-inconnue'))?.status()).toBe(404);
});

test('library works in English and on a phone',async({page})=>{
 await page.setViewportSize({width:375,height:800});
 for(const path of ['/bibliotheque?lang=en','/bibliotheque?lang=en&vue=liste','/bibliotheque/apiculteur?lang=en']){
  await page.goto(path);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),path).toBe(true);
  await expect(page.locator('main')).not.toContainText(/Bibliothèque|Version légère|Imprimer|Retour|Filtrer/);
 }
 await expect(page.getByRole('heading',{level:1})).toHaveText('Beekeeper');
});
