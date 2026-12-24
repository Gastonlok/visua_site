import {test,expect} from '@playwright/test';

test('public discovery and private areas have distinct crawler rules',async({page,request})=>{
 const robots=await request.get('/robots.txt');
 const rules=await robots.text();
 expect(rules).toMatch(/^Allow: \/$/m);
 expect(rules).not.toMatch(/^Disallow: \/$/m);
 expect(rules).toContain('Disallow: /admin');
 const login=await request.get('/connexion');
 expect(login.headers()['x-robots-tag']).toContain('noindex');

 const response=await page.goto('/');
 expect(response?.headers()['x-robots-tag']).toBeUndefined();
 await expect(page).toHaveTitle(/VISUA.*Tourisme.*métiers en RDC/);
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^index, follow/);
 const site=JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
 expect(site).toMatchObject({'@type':'WebSite',name:'VISUA',url:page.url()});
});

test('sitemap contains distinct public URLs and reciprocal language links',async({page,request})=>{
 const sitemap=await request.get('/sitemap.xml');
 expect(sitemap.status()).toBe(200);
 const data=await page.evaluate(xml=>{
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  const urls=Array.from(doc.getElementsByTagName('url'));
  const locations=urls.map(entry=>entry.getElementsByTagName('loc')[0].textContent!);
  const all=new Set(locations);
  return {
   error:!!doc.querySelector('parsererror'),
   paths:locations.map(href=>{const url=new URL(href);return url.pathname+url.search}),
   broken:urls.some(entry=>Array.from(entry.getElementsByTagNameNS('http://www.w3.org/1999/xhtml','link'))
    .some(link=>!all.has(link.getAttribute('href')!))),
  };
 },await sitemap.text());
 expect(data.error).toBe(false);
 expect(data.broken).toBe(false);
 expect(new Set(data.paths).size).toBe(data.paths.length);
 expect(data.paths).toEqual(expect.arrayContaining(['/','/?lang=en','/metiers?domaine=mines',
  '/metiers?domaine=mines&lang=en','/destinations?famille=parcs-reserves','/experiences/parc-virunga?lang=en']));
 expect(data.paths.some(path=>/^\/(admin|dashboard|connexion|inscription|api)\b/.test(path))).toBe(false);
 expect(data.paths).not.toContain('/experiences');
 expect(data.paths).not.toContain('/metiers?domaine=btp');
});

test('topics, pages and articles have specific metadata, excluding search and empty results',async({page})=>{
 const canonical=page.locator('link[rel=canonical]');
 await page.goto('/metiers?domaine=mines');
 const origin=new URL(page.url()).origin;
 await expect(canonical).toHaveAttribute('href',origin+'/metiers?domaine=mines');
 await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href',origin+'/metiers?domaine=mines&lang=en');
 await expect(page).toHaveTitle(/Métiers des mines en RDC/);
 await page.goto('/metiers?domaine=mines&page=2&lang=en');
 await expect(canonical).toHaveAttribute('href',origin+'/metiers?domaine=mines&page=2&lang=en');
 await expect(page).toHaveTitle(/Mining careers.*Page 2/);
 for(const path of ['/catalogue?q=agriculture','/metiers?domaine=btp','/destinations?page=999']){
  await page.goto(path);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/^noindex/);
 }
 await page.goto('/experiences/parc-virunga?lang=fr');
 await expect(canonical).toHaveAttribute('href',origin+'/experiences/parc-virunga');
 await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',/virunga-gorilles/);
 const article=JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
 expect(article.mainEntityOfPage.breadcrumb.itemListElement[1].item).toBe(origin+'/destinations');
 expect(article.url).toBe(origin+'/experiences/parc-virunga');
});
