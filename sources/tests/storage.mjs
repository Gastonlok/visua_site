import assert from 'node:assert/strict';
import {test} from 'node:test';
import {db} from './runtime.mjs';
import {startStorageStub} from './storage-stub.mjs';
import {migrate} from '../scripts/migration-runner.ts';
import {provisionUser,createSession,cookieHeader} from '../lib/auth.ts';
import {POST as uploadImage} from '../app/api/admin/images/route.ts';
import {POST as createMedia,GET as listMedia} from '../app/api/admin/media-assets/route.ts';
import {PUT as uploadChunk,PATCH as finishMedia,DELETE as deleteMedia} from '../app/api/admin/media-assets/[id]/route.ts';
import {GET as preview} from '../app/api/admin/media-assets/[id]/content/route.ts';
import {GET as publicMedia,HEAD as headMedia} from '../app/media-files/[id]/route.ts';
import {GET as publicImage} from '../app/media-images/[id]/route.ts';
import {PUT as saveVisual} from '../app/api/admin/page-visuals/route.ts';
import {visualSlotById} from '../lib/page-visuals.ts';
import {cleanStorage} from '../lib/storage.ts';

const origin=process.env.SITE_URL,stub=await startStorageStub(origin);
const useStorage=on=>{for(const [name,value] of Object.entries(stub.env))if(on)process.env[name]=value;else delete process.env[name]};
const req=(cookie='',method='GET',body,extra={})=>new Request(origin+'/api/admin/test',{method,headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json',...extra},...(method==='GET'||method==='HEAD'?{}:{body:JSON.stringify(body)})});
const params=id=>({params:Promise.resolve({id})});
const mp4=Buffer.from([0,0,0,12,0x66,0x74,0x79,0x70,0x69,0x73,0x6f,0x6d]);
const start=async(cookie,size=mp4.length,extra={})=>createMedia(req(cookie,'POST',{name:'l’été.mp4',mimeType:'video/mp4',size,category:'exploration',...extra}));
const put=(upload,body)=>fetch(upload.url,{method:'PUT',headers:upload.headers,body});
const image=cookie=>uploadImage(new Request(origin+'/api/admin/images',{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'image/png'},body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')}));
const queue=async()=>(await db.query('SELECT key FROM storage_deletions')).rows.map(row=>row.key);
let admin,editor,other,old;

await test('without R2 settings, files stay in the database',async()=>{
 await migrate();useStorage(false);
 admin=cookieHeader(await createSession(await provisionUser('root@test.example','Admin','admin','Storage-test-password-2026!')));
 editor=cookieHeader(await createSession(await provisionUser('editor@test.example','Éditeur','editor','Storage-test-password-2026!')));
 other=cookieHeader(await createSession(await provisionUser('other@test.example','Autre','editor','Storage-test-password-2026!')));
 old=await (await start(admin)).json();assert.equal(old.upload,undefined);assert.equal(old.chunkCount,1);
 assert.equal((await uploadChunk(new Request(origin,{method:'PUT',headers:{Origin:origin,Cookie:admin,'X-Chunk-Index':'0'},body:mp4}),params(old.id))).status,200);
 assert.equal((await finishMedia(req(admin,'PATCH',{}),params(old.id))).status,200);
 process.env.R2_BUCKET='seul';assert.equal((await start(admin)).status,503);useStorage(false);
});
await test('a file goes straight to R2, is checked, then served by a temporary link',async()=>{
 useStorage(true);
 const file=await (await start(editor)).json(),id=file.id;assert.ok(file.upload.url.startsWith(stub.endpoint+'/medias/media/'+id+'?'));assert.ok(!JSON.stringify(file).includes('secret'));
 assert.equal((await finishMedia(req(editor,'PATCH',{}),params(id))).status,409);
 assert.equal((await uploadChunk(new Request(origin,{method:'PUT',headers:{Origin:origin,Cookie:editor,'X-Chunk-Index':'0'},body:mp4}),params(id))).status,409);
 assert.equal((await put(file.upload,mp4)).status,200);assert.equal((await put(file.upload,mp4)).status,412);
 assert.equal((await finishMedia(req(other,'PATCH',{}),params(id))).status,403);
 assert.equal((await preview(req(admin),params(id))).status,404);
 assert.equal((await finishMedia(req(editor,'PATCH',{}),params(id))).status,200);
 assert.equal((await finishMedia(req(editor,'PATCH',{}),params(id))).status,200);
 assert.equal(Number((await db.query('SELECT count(*) AS n FROM media_asset_chunks WHERE media_id=$1',[id])).rows[0].n),0);
 // Unpublished: no link without the right to edit.
 assert.equal((await publicMedia(req(),params(id))).status,404);assert.equal((await headMedia(req('','HEAD'),params(id))).status,404);assert.equal((await preview(req(),params(id))).status,401);
 let r=await preview(req(admin),params(id));assert.equal(r.status,302);assert.match(r.headers.get('Cache-Control'),/no-store/);
 r=await fetch(r.headers.get('Location'),{headers:{Range:'bytes=4-7'}});assert.equal(r.status,206);assert.equal(await r.text(),'ftyp');assert.equal(r.headers.get('content-type'),'video/mp4');
 const value={...visualSlotById['home.hero'].fallback,url:'/media-files/'+id,credit:'Vidéaste test'};
 assert.equal((await saveVisual(req(admin,'PUT',{slot:'home.hero',version:0,value}))).status,200);
 r=await publicMedia(req(),params(id));assert.equal(r.status,302);assert.match(r.headers.get('Cache-Control'),/public/);
 assert.equal((await deleteMedia(req(editor,'DELETE',{}),params(id))).status,409);assert.ok(stub.files.has('media/'+id));
 assert.equal((await saveVisual(req(admin,'PUT',{slot:'home.hero',version:1,value:null}))).status,200);
 assert.equal((await deleteMedia(req(editor,'DELETE',{}),params(id))).status,200);assert.ok(!stub.files.has('media/'+id));assert.deepEqual(await queue(),[]);
});
await test('a disguised file is refused and removed',async()=>{
 const file=await (await start(admin)).json();await put(file.upload,Buffer.from('<script></sc'));
 assert.equal((await finishMedia(req(admin,'PATCH',{}),params(file.id))).status,400);
 assert.ok(!stub.files.has('media/'+file.id));assert.equal((await db.query('SELECT id FROM media_assets WHERE id=$1',[file.id])).rows.length,0);
});
await test('images are stored in R2 and removed with the content that used them',async()=>{
 const r=await image(admin);assert.equal(r.status,201,await r.clone().text());const id=(await r.json()).url.split('/').pop();
 assert.ok(stub.files.has('images/'+id));assert.equal((await db.query('SELECT data FROM uploaded_images WHERE id=$1',[id])).rows[0].data,null);
 const shown=await publicImage(req(),params(id));assert.equal(shown.status,200);assert.equal(shown.headers.get('Content-Type'),'image/webp');assert.ok((await shown.arrayBuffer()).byteLength>0);
 // As when a deleted page removes its image through a cascade.
 await db.query('DELETE FROM uploaded_images WHERE id=$1',[id]);assert.deepEqual(await queue(),['images/'+id]);
 await cleanStorage();assert.ok(!stub.files.has('images/'+id));assert.deepEqual(await queue(),[]);
});
await test('abandoned imports are cleaned, and the storage limit is enforced',async()=>{
 const file=await (await start(admin)).json();await put(file.upload,mp4);
 await db.query("UPDATE media_assets SET created_at=now()-interval '48 hours' WHERE id=$1",[file.id]);
 const next=await (await start(admin)).json();assert.ok(!stub.files.has('media/'+file.id));
 process.env.R2_MAX_BYTES=String(mp4.length+5);assert.equal((await start(admin)).status,413);assert.equal((await image(admin)).status,413);delete process.env.R2_MAX_BYTES;
 assert.equal((await deleteMedia(req(admin,'DELETE',{}),params(next.id))).status,200);
});
await test('an R2 outage keeps the deletion for later, and files kept in the database still work',async()=>{
 const file=await (await start(admin)).json();await put(file.upload,mp4);await finishMedia(req(admin,'PATCH',{}),params(file.id));
 process.env.R2_ENDPOINT='http://127.0.0.1:1';
 assert.equal((await deleteMedia(req(admin,'DELETE',{}),params(file.id))).status,200);assert.deepEqual(await queue(),['media/'+file.id]);
 assert.equal((await image(admin)).status,503);
 process.env.R2_ENDPOINT=stub.endpoint;await cleanStorage();assert.ok(!stub.files.has('media/'+file.id));assert.deepEqual(await queue(),[]);
 const r=await preview(req(admin,'GET',undefined,{Range:'bytes=4-7'}),params(old.id));assert.equal(r.status,206);assert.equal(await r.text(),'ftyp');
 assert.equal((await (await listMedia(req(admin))).json()).items.length,1);
});
await stub.close();await db.close();
