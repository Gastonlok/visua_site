import {test,expect} from '@playwright/test';

test('home film keeps its titles clear and its links below the picture',async({page})=>{
 const oldImages:string[]=[];
 page.on('request',request=>{if(request.url().includes('/images/hero-motion-'))oldImages.push(request.url());});
 await page.goto('/');
 const hero=page.locator('.immersive-hero');
 const film=hero.locator('.hero-media');
 await expect(hero.getByRole('heading',{level:1})).toHaveAccessibleName('Vivez le Congo.');
 await expect(hero.locator('h1')).toHaveCSS('clip-path','inset(50%)');
 await expect(film).toHaveText('');
 await expect(film.locator('img')).toHaveCount(0);
 await expect(film.locator('video')).not.toHaveAttribute('poster',/hero-motion-/);
 await expect(hero.locator('.hero-actions a')).toHaveCount(3);
 for(const width of [1440,768,390,320]){
  await page.setViewportSize({width,height:900});
  const box=await film.boundingBox();
  const actions=await hero.locator('.hero-actions').boundingBox();
  expect(actions!.y).toBeGreaterThanOrEqual(box!.y+box!.height-1);
  expect(box!.width/box!.height).toBeGreaterThanOrEqual(16/9-0.01);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 expect(oldImages).toEqual([]);
});

test('the home and expanded gallery keep credits on the dedicated page',async({page})=>{
 for(const path of ['/','/?lang=en']){
  await page.goto(path);
  await expect(page.locator('body')).not.toContainText(/\b(?:pause|sources?|cr[ée]dits?)\b/i,{useInnerText:true});
  await expect(page.locator('a[href^="/credits"]')).toHaveCount(0);
  await page.locator('.rdc-gallery-heading button').click();
  await expect(page.locator('.rdc-viewer')).toBeVisible();
  await expect(page.locator('.rdc-caption small')).toHaveCount(0);
  await page.keyboard.press('Escape');
 }
 await page.goto('/credits');
 await expect(page.locator('main li').first()).toBeVisible();
 await expect(page.locator('footer a[href^="/credits"]')).toBeVisible();
});

test('hero video plays silently, pauses offscreen and preserves a manual pause',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/');
 const video=page.locator('.hero-media video');
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>!v.paused&&v.currentTime>0)).toBe(true);
 expect(await video.evaluate((v:HTMLVideoElement)=>v.muted&&v.loop&&v.playsInline)).toBe(true);
 await page.locator('#tourisme').scrollIntoViewIfNeeded();
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await page.evaluate(()=>scrollTo(0,0));
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>!v.paused)).toBe(true);
 const control=page.getByRole('button',{name:'Mettre l’animation en pause',exact:true});
 await expect(control).not.toHaveAttribute('title');
 await expect(control.locator('svg')).toHaveCount(0);
 await expect(control).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await control.click();
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await page.locator('#tourisme').scrollIntoViewIfNeeded();
 await page.evaluate(()=>scrollTo(0,0));
 await expect(page.getByRole('button',{name:'Lancer l’animation',exact:true})).toBeVisible();
 expect(await video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await page.getByRole('button',{name:'Lancer l’animation',exact:true}).press('Space');
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>!v.paused)).toBe(true);
});

test('reduced motion skips the old image and only downloads video on explicit play',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 let requested=false;
 page.on('request',request=>{if(request.url().endsWith('/videos/visua-hero.mp4'))requested=true;});
 await page.goto('/');
 const video=page.locator('.hero-media video');
 await expect(page.getByRole('button',{name:'Lancer l’animation',exact:true})).toBeVisible();
 expect(await video.getAttribute('src')).toBeNull();
 await expect(page.locator('.hero-media img')).toHaveCount(0);
 await expect(video).not.toHaveAttribute('poster',/hero-motion-/);
 expect(requested).toBe(false);
 await page.getByRole('button',{name:'Lancer l’animation',exact:true}).click();
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>!v.paused)).toBe(true);
 expect(requested).toBe(true);
});

test('blocked autoplay leaves a working text-free play button',async({page})=>{
 await page.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play;
  let clicked=false;
  document.addEventListener('click',()=>{clicked=true;},{capture:true,once:true});
  HTMLMediaElement.prototype.play=function(){
   if(!clicked)return Promise.reject(new DOMException('Blocked','NotAllowedError'));
   return play.call(this);
  };
 });
 await page.goto('/');
 const button=page.locator('.hero-media button');
 await expect(button).toHaveText('');
 await expect(button.locator('svg')).toBeVisible();
 await button.click();
 await expect(page.locator('.hero-media video')).toHaveJSProperty('paused',false);
 await expect(button.locator('svg')).toHaveCount(0);
});

test('a video failure leaves a usable illustrated hero',async({page})=>{
 await page.route('**/videos/visua-hero.mp4',route=>route.abort());
 await page.goto('/');
 await expect(page.locator('.motion-toggle')).toHaveCount(0);
 const poster=page.locator('.hero-media>img');
 await expect(poster).not.toHaveAttribute('src',/hero-motion-/);
 await expect.poll(()=>poster.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
 await expect(page.getByRole('heading',{level:1})).toContainText('Vivez le Congo.');
 await page.locator('.immersive-hero').getByRole('link',{name:'Explorer le tourisme'}).click();
 await expect(page).toHaveURL(/\/destinations$/);
});
