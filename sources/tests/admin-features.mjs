import assert from 'node:assert/strict';
import {test} from 'node:test';
import {db} from './runtime.mjs';
import {migrate} from '../scripts/migration-runner.ts';
import {provisionUser,createSession,cookieHeader} from '../lib/auth.ts';
import {POST as createUser,PATCH as updateUser,GET as users} from '../app/api/admin/users/route.ts';
import {GET as contents,POST as saveContent} from '../app/api/admin/contenus/route.ts';
import {GET as requests,PATCH as updateRequest} from '../app/api/admin/demandes/route.ts';
import {POST as createRequest} from '../app/api/demandes/route.ts';
import {GET as settings} from '../app/api/admin/settings/route.ts';
import {GET as audit} from '../app/api/admin/audit/route.ts';
import {GET as subscriptions,PUT as saveSubscription,DELETE as deleteSubscription} from '../app/api/admin/subscriptions/route.ts';
import {GET as visuals,PUT as saveVisual} from '../app/api/admin/page-visuals/route.ts';
import {POST as uploadImage} from '../app/api/admin/images/route.ts';
import {POST as createMedia,GET as listMedia} from '../app/api/admin/media-assets/route.ts';
import {PUT as uploadChunk,PATCH as finishMedia,DELETE as deleteMedia} from '../app/api/admin/media-assets/[id]/route.ts';
import {GET as publicMedia,HEAD as headMedia} from '../app/media-files/[id]/route.ts';
import {GET as publicImage} from '../app/media-images/[id]/route.ts';
import {readPageVisuals} from '../lib/page-visuals-server.ts';
import {visualSlotById} from '../lib/page-visuals.ts';
import {seed} from '../lib/seed.ts';
import {seedContent,contentBySlug} from '../db/repository.ts';
const origin=process.env.SITE_URL,password='Strong-team-test-password-2026!';
const req=(cookie='',method='GET',body,path='/api/admin/test',extra={})=>new Request(origin+path,{method,headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json',...extra},...(method==='GET'||method==='HEAD'?{}:{body:JSON.stringify(body)})});
const session=async id=>cookieHeader(await createSession(id));
let admin,support,manager,editor,viewer,supportId,managerId,uploaded,video,subscription;
await test('migration is repeatable and admin creates the two delegated roles',async()=>{
 await migrate();await migrate();admin=await session(await provisionUser('root@test.example','Admin principal','admin',password));
 for(const role of ['support','content_manager']){
  const r=await createUser(req(admin,'POST',{email:role+'@test.example',name:role,password,role}));assert.equal(r.status,201,await r.clone().text());
  const id=(await db.query('SELECT id FROM users WHERE email=$1',[role+'@test.example'])).rows[0].id;
  if(role==='support'){supportId=id;support=await session(id)}else{managerId=id;manager=await session(id)}
 }
 editor=await session(await provisionUser('editor@test.example','Editor','editor',password));viewer=await session(await provisionUser('viewer@test.example','Viewer','viewer',password));
});
await test('role matrix protects every administrative resource at the API boundary',async()=>{
 for(const handler of [users,settings,audit])for(const cookie of [support,manager,editor,viewer])assert.equal((await handler(req(cookie))).status,403);
 for(const cookie of [support,viewer]){assert.equal((await contents(req(cookie))).status,403);assert.equal((await listMedia(req(cookie))).status,403)}
 for(const cookie of [manager,editor,viewer])assert.equal((await subscriptions(req(cookie))).status,403);
 for(const cookie of [support,editor,viewer])assert.equal((await visuals(req(cookie))).status,403);
 assert.equal((await requests(req(manager))).status,403);
 for(const handler of [subscriptions,visuals,users,contents,requests])assert.equal((await handler(req())).status,401);
 for(const cookie of [support,manager])assert.equal((await createUser(req(cookie,'POST',{role:'admin'}))).status,403);
 assert.equal((await saveSubscription(req(manager,'PUT',{}))).status,403);
 assert.equal((await saveVisual(req(support,'PUT',{}))).status,403);
 assert.equal((await deleteSubscription(req(viewer,'DELETE',{}))).status,403);
 assert.equal((await updateRequest(req(manager,'PATCH',{}))).status,403);
});
await test('support manages information and assistance requests without gaining content access',async()=>{
 for(const intent of ['information','assistance']){
  const id=crypto.randomUUID();const r=await createRequest(req('','POST',{id,name:'Client Support',email:intent+'@test.example',organization:'École',intent,message:'Une demande de renseignements et de suivi.',consent:true,website:''},'/api/demandes'));assert.equal(r.status,201,await r.clone().text());
  const list=await (await requests(req(support))).json();assert.ok(list.items.some(item=>item.id===id));
  assert.equal((await updateRequest(req(support,'PATCH',{id,status:'contacted'}))).status,200);
 }
});
await test('subscription lifecycle validates dates, paginates, detects stale updates and protects personal details',async()=>{
 subscription={id:crypto.randomUUID(),version:0,name:'École pilote',email:'ecole@test.example',organization:'École test',offer:'Licence institutionnelle',startsOn:'2026-12-01',endsOn:'2027-11-30',status:'active',notes:'Suivi de renouvellement.'};
 assert.equal((await saveSubscription(req(support,'PUT',{...subscription,endsOn:'2026-11-01'}))).status,400);
 assert.equal((await saveSubscription(req(support,'PUT',{...subscription,startsOn:'2026-02-30'}))).status,400);
 assert.equal((await saveSubscription(req(support,'PUT',subscription,'/api/admin/subscriptions',{Origin:'https://evil.example'}))).status,403);
 let r=await saveSubscription(req(support,'PUT',subscription));assert.equal(r.status,200,await r.clone().text());subscription=(await r.json()).item;assert.equal(subscription.version,1);assert.equal(subscription.startsOn,'2026-12-01');
 const list=await (await subscriptions(req(support,'GET',undefined,'/api/admin/subscriptions?q=pilote&status=active'))).json();assert.equal(list.total,1);assert.equal(list.items[0].notes,subscription.notes);
 r=await saveSubscription(req(admin,'PUT',{...subscription,status:'paused'}));assert.equal(r.status,200);assert.equal((await saveSubscription(req(support,'PUT',{...subscription,status:'cancelled'}))).status,409);
 assert.equal((await deleteSubscription(req(support,'DELETE',{id:subscription.id,version:1}))).status,409);
 assert.equal((await deleteSubscription(req(support,'DELETE',{id:subscription.id,version:2}))).status,200);
});
await test('content manager can update published catalogue records but cannot access support data',async()=>{
 await seedContent([seed.find(s=>s.slug==='premiers-pas-en-360')]);
 const item=await contentBySlug('premiers-pas-en-360');assert.equal(item.status,'published');
 assert.equal((await saveContent(req(editor,'POST',item))).status,403);
 const r=await saveContent(req(manager,'POST',{...item,title:'Démonstration gérée par le responsable des médias'}));assert.equal(r.status,200,await r.clone().text());
});
await test('page visual image upload survives orphan cleanup and conflicting edits are rejected',async()=>{
 const body=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQImWMQqdjyH4QZYAwASvQI/eVH7P4AAAAASUVORK5CYII=','base64');
 const upload=()=>uploadImage(new Request(origin+'/api/admin/images',{method:'POST',headers:{Cookie:manager,Origin:origin,'Content-Type':'image/png'},body}));
 let r=await upload();assert.equal(r.status,201);uploaded=await r.json();const value={kind:'image',url:uploaded.url,poster:'',alt:'Visuel personnalisé de la destination',credit:'Photographe test',source:'',rightsConfirmed:true};
 assert.equal((await saveVisual(req(manager,'PUT',{slot:'constructor',version:0,value}))).status,400);
 assert.equal((await saveVisual(req(manager,'PUT',{slot:'page.destinations',version:0,value:{...value,rightsConfirmed:false}}))).status,400);
 assert.equal((await saveVisual(req(manager,'PUT',{slot:'page.destinations',version:0,value:{...value,url:'javascript:alert(1)'}}))).status,400);
 r=await saveVisual(req(manager,'PUT',{slot:'page.destinations',version:0,value}));assert.equal(r.status,200,await r.clone().text());
 assert.equal((await readPageVisuals())['page.destinations'].value.url,uploaded.url);
 assert.equal((await saveVisual(req(admin,'PUT',{slot:'page.destinations',version:0,value:null}))).status,409);
 const id=uploaded.url.split('/').pop();await db.query("UPDATE uploaded_images SET created_at=now()-interval '48 hours' WHERE id=$1",[id]);await upload();assert.equal((await publicImage(req(),{params:Promise.resolve({id})})).status,200);
 assert.equal((await saveVisual(req(admin,'PUT',{slot:'page.destinations',version:1,value:null}))).status,200);
 assert.equal((await saveVisual(req(manager,'PUT',{slot:'page.destinations',version:1,value}))).status,409);
});
await test('publishing a library video makes it public with range support and blocks deletion until reset',async()=>{
 const bytes=Buffer.from([0,0,0,12,0x66,0x74,0x79,0x70,0x69,0x73,0x6f,0x6d]);
 let r=await createMedia(req(admin,'POST',{name:'accueil.mp4',mimeType:'video/mp4',size:bytes.length,category:'exploration'}));assert.equal(r.status,201);video=await r.json();const params={params:Promise.resolve({id:video.id})};
 r=await uploadChunk(new Request(origin+'/api/admin/media-assets/'+video.id,{method:'PUT',headers:{Origin:origin,Cookie:admin,'X-Chunk-Index':'0'},body:bytes}),params);assert.equal(r.status,200);assert.equal((await finishMedia(req(admin,'PATCH',{}),params)).status,200);
 assert.equal((await publicMedia(req(),params)).status,404);
 const value={...visualSlotById['home.hero'].fallback,url:'/media-files/'+video.id,credit:'Vidéaste test'};
 r=await saveVisual(req(manager,'PUT',{slot:'home.hero',version:0,value}));assert.equal(r.status,200,await r.clone().text());
 r=await publicMedia(req('','GET',undefined,'/media-files/'+video.id,{Range:'bytes=4-7'}),params);assert.equal(r.status,206);assert.equal(await r.text(),'ftyp');assert.match(r.headers.get('Cache-Control'),/public/);
 assert.equal((await headMedia(req('','HEAD'),params)).status,200);
 assert.equal((await deleteMedia(req(manager,'DELETE',{}),params)).status,409);
 assert.equal((await saveVisual(req(admin,'PUT',{slot:'home.hero',version:1,value:null}))).status,200);
 assert.equal((await publicMedia(req(),params)).status,404);
 // The content manager may manage an administrator's file once all page references are removed.
 assert.equal((await deleteMedia(req(manager,'DELETE',{}),params)).status,200);
});
await test('role revocation invalidates sessions and the last administrator stays protected',async()=>{
 assert.equal((await updateUser(req(admin,'PATCH',{id:supportId,role:'viewer',status:'active'}))).status,200);
 assert.equal((await subscriptions(req(support))).status,401);
 assert.equal((await updateUser(req(admin,'PATCH',{id:managerId,role:'content_manager',status:'disabled'}))).status,200);
 assert.equal((await visuals(req(manager))).status,401);
 const id=(await db.query("SELECT id FROM users WHERE role='admin' AND status='active'")).rows[0].id;
 assert.equal((await updateUser(req(admin,'PATCH',{id,role:'support',status:'active'}))).status,409);
 const actions=(await db.query("SELECT action FROM audit_log WHERE action LIKE 'visual:%' OR action LIKE 'subscription:%'")).rows;assert.ok(actions.length>=7);
});
await db.close();
