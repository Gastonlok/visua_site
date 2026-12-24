import {test, expect} from '@playwright/test';

test('utility strip searches the catalogue and preserves filters when changing language', async ({page}) => {
 await page.setViewportSize({width:1440,height:1000});
 await page.goto('/');
 const header=page.locator('.editorial-header');
 await expect(header.locator('.header-utilities')).toHaveCSS('background-color','rgb(255, 255, 255)');
 await expect(header.getByRole('link',{name:'Se connecter',exact:true})).toHaveAttribute('href','/connexion');
 await expect(header.getByRole('link',{name:'Mon espace',exact:true})).toHaveCount(0);
 expect((await header.boundingBox())!.height).toBeLessThanOrEqual(112);
 await page.screenshot({path:'test-results/header-new-utilities-desktop.png'});
 await page.getByRole('searchbox',{name:'Rechercher dans le catalogue'}).fill('Géologue');
 await page.getByRole('button',{name:'Lancer la recherche'}).click();
 await expect(page).toHaveURL(/experiences\?/);
 expect(new URL(page.url()).searchParams.get('q')).toBe('Géologue');
 await expect(page.locator('main input[name=q]')).toHaveValue('Géologue');
 await expect(page.locator('.experience-card').first()).toBeVisible();
 await page.locator('.utility-language summary').click();
 await page.locator('.utility-language').getByRole('link',{name:'English',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 expect(new URL(page.url()).searchParams.get('q')).toBe('Géologue');
 await expect(page.locator('.utility-language summary')).toHaveText('English');
 await expect(header.getByRole('link',{name:'Sign in',exact:true})).toBeVisible();
 await page.locator('.utility-language summary').click();
 await page.keyboard.press('Escape');
 await expect(page.locator('.utility-language')).not.toHaveAttribute('open');
 await expect(page.locator('.utility-language summary')).toBeFocused();
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Open search',exact:true}).click();
 await expect(page.getByRole('searchbox',{name:'Search the catalogue',exact:true})).toBeFocused();
});

test('mobile utility controls fit, expose search and close accessibly', async ({page}) => {
 await page.goto('/');
 for(const width of [320,390,768,1024]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.setViewportSize({width:390,height:844});
 expect((await page.locator('.editorial-header').boundingBox())!.height).toBeLessThanOrEqual(68);
 await page.getByRole('button',{name:'Ouvrir la recherche'}).click();
 await expect(page.getByRole('searchbox',{name:'Rechercher dans le catalogue'})).toBeFocused();
 await expect(page.locator('#header-search')).toBeInViewport();
 const searchBox=(await page.locator('#header-search').boundingBox())!;
 expect(searchBox.x).toBeGreaterThanOrEqual(0);
 expect(searchBox.x+searchBox.width).toBeLessThanOrEqual(390);
 await page.screenshot({path:'test-results/header-new-utilities-mobile.png'});
 await page.keyboard.press('Escape');
 await expect(page.locator('#header-search')).toBeHidden();
 await expect(page.getByRole('button',{name:'Ouvrir la recherche'})).toBeFocused();
 await page.getByRole('button',{name:'Ouvrir la recherche'}).click();
 await page.locator('.utility-language summary').click();
 await expect(page.locator('#header-search')).toBeHidden();
 await expect(page.locator('.utility-language-options')).toBeInViewport();
 await page.locator('main').dispatchEvent('pointerdown');
 await expect(page.locator('.utility-language')).not.toHaveAttribute('open');
 await page.getByRole('button',{name:'Ouvrir la recherche'}).click();
 await page.getByRole('searchbox',{name:'Rechercher dans le catalogue'}).fill('Kinshasa');
 await page.getByRole('button',{name:'Lancer la recherche'}).click();
 expect(new URL(page.url()).searchParams.get('q')).toBe('Kinshasa');
 await expect(page.locator('.experience-card').first()).toBeVisible();
 await page.locator('.utility-login').click();
 await expect(page).toHaveURL(/connexion/);
 await expect(page.getByLabel('Adresse e-mail')).toBeVisible();
});
