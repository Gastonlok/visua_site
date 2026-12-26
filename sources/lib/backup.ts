import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {database,type Database,type SqlConnection} from '../db/client';
import {backupBucket,copyObject,deleteObject,getObject,imageKey,listObjects,mediaBucketFor,mediaKey,putObject} from './storage';

/**
 * Daily copy of the database and the media files to a separate R2 bucket.
 * base/<date>.gz   one line per row: table name, tab, row as JSON written by PostgreSQL itself
 * medias/<key>     same key as in the media bucket
 */
const day=86_400_000,keepDays=35,keepAtLeast=7,stateKey='backup',format='visua-backup-1';
/** Temporary data: open sessions must not come back to life with a restored database. */
const skipped=['sessions','rate_limits','storage_deletions','visuaa_migrations'];
const quote=(name:string)=>'"'+name.replaceAll('"','""')+'"';
type State={success:string|null;failed:boolean;removed:Record<string,string>};
type Header={format:string;createdAt:string;migrations:string[];tables:Record<string,number>};
export type BackupStatus={state:'ok'|'problem'|'off';at:string|null};

async function tableNames(db:SqlConnection){
 return (await db.query<{name:string}>("SELECT tablename AS name FROM pg_tables WHERE schemaname='public' AND NOT tablename=ANY($1::text[]) ORDER BY 1",[skipped])).rows.map(row=>row.name);
}
async function migrationNames(db:SqlConnection){
 return (await db.query<{name:string}>('SELECT name FROM visuaa_migrations ORDER BY name')).rows.map(row=>row.name);
}
async function tableRows(db:SqlConnection,table:string){
 return (await db.query<{line:string}>(`SELECT to_jsonb(t)::text AS line FROM public.${quote(table)} t`)).rows.map(row=>row.line);
}

export async function dumpDatabase(db:Database){
 return db.transaction(async tx=>{
  // One consistent picture, even if someone is publishing at the same time.
  await tx.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');await tx.query("SET LOCAL TIME ZONE 'UTC'");
  const header:Header={format,createdAt:new Date().toISOString(),migrations:await migrationNames(tx),tables:{}},lines:string[]=[];
  for(const table of await tableNames(tx)){
   const rows=await tableRows(tx,table);header.tables[table]=rows.length;
   for(const row of rows)lines.push(table+'\t'+row);
  }
  return gzipSync([JSON.stringify(header),...lines].join('\n'));
 });
}
export function readDump(file:Buffer){
 const [first,...lines]=gunzipSync(file).toString('utf8').split('\n'),header=JSON.parse(first) as Header,rows=new Map<string,string[]>(Object.keys(header.tables).map(name=>[name,[]]));
 if(header.format!==format)throw new Error('Format de sauvegarde inconnu.');
 for(const line of lines){const cut=line.indexOf('\t');rows.get(line.slice(0,cut))!.push(line.slice(cut+1))}
 for(const [table,count] of Object.entries(header.tables))if(rows.get(table)!.length!==count)throw new Error('Sauvegarde incomplète : '+table);
 return {header,rows};
}

const fingerprint=(rows:string[])=>createHash('sha256').update([...rows].sort().join('\n')).digest('hex');
/** Fills an empty database that has the same migrations, then compares every row. All or nothing. */
export async function restoreDatabase(db:Database,file:Buffer){
 const {header,rows}=readDump(file);
 return db.transaction(async tx=>{
  await tx.query("SET LOCAL TIME ZONE 'UTC'");
  if(JSON.stringify(await migrationNames(tx))!==JSON.stringify(header.migrations))throw new Error('Appliquer exactement les mêmes migrations que la sauvegarde avant de restaurer.');
  const links=(await tx.query<{child:string;parent:string}>(`SELECT c.relname AS child,p.relname AS parent FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_class p ON p.oid=k.confrelid
   WHERE k.contype='f' AND k.connamespace='public'::regnamespace AND c.oid<>p.oid`)).rows;
  // Parents first, so foreign keys hold.
  const waiting=new Set(rows.keys()),order:string[]=[];
  while(waiting.size){
   const next=[...waiting].filter(table=>!links.some(link=>link.child===table&&waiting.has(link.parent)));
   if(!next.length)throw new Error('Ordre de restauration impossible.');
   for(const table of next){order.push(table);waiting.delete(table)}
  }
  for(const table of order){
   const name='public.'+quote(table),lines=rows.get(table)!;
   if((await tx.query(`SELECT 1 FROM ${name} LIMIT 1`)).rows.length)throw new Error('La base à remplir contient déjà des données : '+table);
   for(let i=0;i<lines.length;i+=50)await tx.query(`INSERT INTO ${name} SELECT r.* FROM unnest($1::text[]) AS line,jsonb_populate_record(NULL::${name},line::jsonb) AS r`,[lines.slice(i,i+50)]);
   if(fingerprint(await tableRows(tx,table))!==fingerprint(lines))throw new Error('Contenu restauré différent : '+table);
  }
  return header;
 });
}

async function expectedMedia(db:SqlConnection){
 const {rows}=await db.query<{kind:string;id:string;size:number}>(`SELECT 'media' AS kind,id,byte_size AS size FROM media_assets WHERE storage='r2' AND status='ready'
  UNION ALL SELECT 'image',id,byte_size FROM uploaded_images WHERE storage='r2'`);
 return new Map(rows.map(row=>[row.kind==='media'?mediaKey(row.id):imageKey(row.id),Number(row.size)]));
}
/** Copies the files missing from one side. Returns how many could not be copied. */
async function copyMissing(keys:string[],copy:(key:string)=>Promise<void>,deadline:number){
 const waiting=[...keys];let failed=0;
 await Promise.all(Array.from({length:5},async()=>{
  for(let key=waiting.shift();key;key=waiting.shift()){
   if(Date.now()>deadline){failed++;continue}
   try{await copy(key)}catch(error){failed++;console.error('[sauvegarde]',key,error instanceof Error?error.message:'Erreur')}
  }
 }));
 return failed;
}
export async function restoreMedia(db:SqlConnection){
 const backup=backupBucket();if(!backup)throw new Error('Sauvegarde non configurée.');
 const media=mediaBucketFor(backup),expected=await expectedMedia(db),present=new Map([...await listObjects('media/',media),...await listObjects('images/',media)]);
 const missing=[...expected].filter(([key,size])=>present.get(key)!==size).map(([key])=>key);
 return {missing:missing.length,failed:await copyMissing(missing,key=>copyObject(backup,'medias/'+key,media,key),Infinity)};
}

async function readState(db:SqlConnection):Promise<State>{
 const value=(await db.query<{value:Partial<State>}>('SELECT value FROM settings WHERE key=$1',[stateKey])).rows[0]?.value;
 return {success:value?.success??null,failed:value?.failed??false,removed:value?.removed??{}};
}
async function writeState(db:SqlConnection,state:State){
 await db.query('INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=now()',[stateKey,JSON.stringify(state)]);
}
export async function backupStatus():Promise<BackupStatus>{
 if(!process.env.R2_BACKUP_BUCKET)return {state:'off',at:null};
 const {success,failed}=await readState(await database());
 return {state:failed||!success||Date.now()-Date.parse(success)>2*day?'problem':'ok',at:success};
}

export async function runBackup(now=Date.now()){
 const backup=backupBucket();if(!backup)throw new Error('Sauvegarde non configurée.');
 const db=await database(),deadline=Date.now()+200_000,state=await readState(db);
 try{
  const file=await dumpDatabase(db),name='base/'+new Date(now).toISOString().replaceAll(':','-')+'.gz';
  await putObject(name,file,'application/gzip',backup);
  // Read it back: a backup that cannot be read is not a backup.
  const saved=await getObject(name,backup);if(!saved.equals(file))throw new Error('Sauvegarde relue différente.');
  const {header}=readDump(saved);

  const expected=await expectedMedia(db),copies=await listObjects('medias/',backup),media=mediaBucketFor(backup);
  const missing=[...expected].filter(([key,size])=>copies.get('medias/'+key)!==size).map(([key])=>key);
  const failed=await copyMissing(missing,key=>copyObject(media,key,backup,'medias/'+key),deadline);

  // A deleted file stays recoverable as long as the databases that mention it.
  const removed:State['removed']={};
  for(const copy of copies.keys()){
   const key=copy.slice('medias/'.length);if(expected.has(key))continue;
   const since=state.removed[key]??new Date(now).toISOString();
   if(now-Date.parse(since)>keepDays*day)await deleteObject(copy,backup);else removed[key]=since;
  }
  const dumps=[...(await listObjects('base/',backup)).keys()].sort().reverse();
  for(const old of dumps.slice(keepAtLeast)){
   const date=Date.parse(old.slice(5,-3).replace(/T(\d\d)-(\d\d)-/,'T$1:$2:'));
   if(now-date>keepDays*day)await deleteObject(old,backup);
  }
  await writeState(db,{success:failed?state.success:new Date(now).toISOString(),failed:failed>0,removed});
  return {complete:!failed,name,bytes:file.length,rows:Object.values(header.tables).reduce((sum,count)=>sum+count,0),media:expected.size,copied:missing.length-failed,failed};
 }catch(error){
  await writeState(db,{...state,failed:true}).catch(()=>{});
  throw error;
 }
}
