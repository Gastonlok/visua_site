import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {adapt,db} from './runtime.mjs';
import {setTestDatabase} from '../db/client.ts';
import {startStorageStub} from './storage-stub.mjs';
import {migrate} from '../scripts/migration-runner.ts';
import {provisionUser,createSession} from '../lib/auth.ts';
import {seedContent} from '../db/repository.ts';
import {seed} from '../lib/seed.ts';
import {GET as cron} from '../app/api/cron/backup/route.ts';
import {backupStatus,readDump,restoreDatabase,restoreMedia,runBackup} from '../lib/backup.ts';

const stub=await startStorageStub(process.env.SITE_URL),day=86_400_000,now=Date.now();
Object.assign(process.env,stub.env);
const call=secret=>cron(new Request('https://visuaa.test/api/cron/backup',{headers:secret?{Authorization:'Bearer '+secret}:{}}));
const latest=()=>[...stub.backups.keys()].filter(key=>key.startsWith('base/')).sort().at(-1);
const media=async id=>{const data=Buffer.from('fichier '+id);stub.files.set('media/'+id,{data,type:'video/mp4'});await db.query("INSERT INTO media_assets (id,name,kind,mime_type,byte_size,category,chunk_size,chunk_count,status,storage) VALUES ($1,'x.mp4','video','video/mp4',$2,'exploration',1,0,'ready','r2')",[id,data.length])};
const empty=async()=>{const pg=new PGlite(),target={...adapt(pg),transaction:work=>pg.transaction(tx=>work(adapt(tx))),close:()=>pg.close()};setTestDatabase(target);await migrate();setTestDatabase(db);return target};

await test('the backup is off without its keys and closed without the secret',async()=>{
 await migrate();await seedContent(seed);
 await createSession(await provisionUser('root@test.example','Éric « test »\n\tligne','admin','Backup-test-password-2026!'));
 assert.equal((await backupStatus()).state,'off');
 assert.equal((await call()).status,401);process.env.CRON_SECRET='court';assert.equal((await call('court')).status,401);
 process.env.CRON_SECRET='secret-de-test-assez-long';assert.equal((await call('mauvais')).status,401);
 assert.equal((await call('secret-de-test-assez-long')).status,500);
 Object.assign(process.env,stub.backupEnv);assert.equal((await backupStatus()).state,'problem');
});
await test('the nightly call saves the database and every media file, without sessions',async()=>{
 for(const id of ['a','b','c'])await media(id);
 stub.files.set('images/i',{data:Buffer.from('image'),type:'image/webp'});await db.query("INSERT INTO uploaded_images (id,mime_type,byte_size,storage) VALUES ('i','image/webp',5,'r2')");
 await db.query("INSERT INTO uploaded_images (id,mime_type,data,byte_size) VALUES ('ancienne','image/webp',$1,3)",[Buffer.from([0,255,10])]);
 const r=await call('secret-de-test-assez-long'),result=await r.json();assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.copied,4);
 for(const key of ['media/a','media/b','media/c','images/i'])assert.ok(stub.backups.has('medias/'+key));
 const {header,rows}=readDump(stub.backups.get(latest()).data);assert.equal(header.tables.fiches,168);assert.ok(!rows.has('sessions'));
 assert.equal((await backupStatus()).state,'ok');
 assert.equal((await runBackup(now+1000)).copied,0);
});
await test('a restored database is identical, and a filled or older one is refused',async()=>{
 const file=stub.backups.get(latest()).data,target=await empty();await restoreDatabase(target,file);
 for(const table of ['users','fiches','media_assets','audit_log'])assert.deepEqual((await target.query(`SELECT * FROM ${table} ORDER BY id`)).rows,(await db.query(`SELECT * FROM ${table} ORDER BY id`)).rows);
 assert.deepEqual([...(await target.query("SELECT data FROM uploaded_images WHERE id='ancienne'")).rows[0].data],[0,255,10]);
 await assert.rejects(restoreDatabase(target,file),/contient déjà/);await target.close();
 const older=await empty();await older.query("DELETE FROM visuaa_migrations WHERE name LIKE '0008%'");await assert.rejects(restoreDatabase(older,file),/mêmes migrations/);await older.close();
});
await test('a deleted file can be put back, then leaves the backup after 35 days',async()=>{
 stub.files.delete('media/a');assert.deepEqual(await restoreMedia(db),{missing:1,failed:0});assert.ok(stub.files.has('media/a'));
 await db.query("DELETE FROM media_assets WHERE id='b'");
 await runBackup(now+day);assert.ok(stub.backups.has('medias/media/b'));
 await runBackup(now+30*day);assert.ok(stub.backups.has('medias/media/b'));
 await runBackup(now+37*day);assert.ok(!stub.backups.has('medias/media/b'));assert.ok(stub.backups.has('medias/media/a'));
});
await test('old databases are removed, but never the last seven',async()=>{
 const count=()=>[...stub.backups.keys()].filter(key=>key.startsWith('base/')).length;
 for(let i=0;i<8;i++)await runBackup(now+(200+i)*day);
 assert.equal(count(),8);await runBackup(now+400*day);assert.equal(count(),7);
});
await test('a missing file or an outage is reported in the dashboard',async()=>{
 await media('perdu');stub.files.delete('media/perdu');const before=(await backupStatus()).at;
 const result=await runBackup(now+500*day);assert.equal(result.failed,1);assert.equal((await backupStatus()).state,'problem');assert.equal((await backupStatus()).at,before);
 await db.query("DELETE FROM media_assets WHERE id='perdu'");await runBackup();assert.equal((await backupStatus()).state,'ok');
 process.env.R2_ENDPOINT='http://127.0.0.1:1';assert.equal((await call('secret-de-test-assez-long')).status,500);assert.equal((await backupStatus()).state,'problem');
});
await stub.close();await db.close();
