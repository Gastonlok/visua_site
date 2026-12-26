/**
 * pnpm backup:check     restores the latest backup into a temporary database in memory, and compares it
 * pnpm backup:restore   restores it into TARGET_DATABASE_URL, an empty database with the same migrations
 * Options: --file=base/<date>.gz for an older one, --media to also put missing files back in the media bucket.
 * Keys come from .env.r2-production.local and .env.r2-backup.local.
 */
import {existsSync,readFileSync} from 'node:fs';
for(const envFile of ['.env.r2-production.local','.env.r2-backup.local'])if(existsSync(envFile))for(const line of readFileSync(envFile,'utf8').split(/\r?\n/)){
 const match=/^\s*(R2_[A-Z_]+)\s*=\s*["']?([^"']*)["']?\s*$/.exec(line);if(match)process.env[match[1]]=match[2].trim();
}
const option=(name:string)=>process.argv.find(value=>value.startsWith('--'+name+'='))?.split('=').slice(1).join('=');
const restore=process.argv.includes('--restore'),target=process.env.TARGET_DATABASE_URL;
if(restore&&!target)throw new Error('TARGET_DATABASE_URL manquante.');
if(restore)process.env.DATABASE_URL=target;
else process.env.VISUA_TEST_DATABASE='memory://';
if(process.env.DATABASE_CA_CERT_FILE)process.env.DATABASE_CA_CERT=readFileSync(process.env.DATABASE_CA_CERT_FILE,'utf8');

const {backupBucket,getObject,listObjects}=await import('../lib/storage');
const {restoreDatabase,restoreMedia}=await import('../lib/backup');
const {database}=await import('../db/client');
const {migrate}=await import('./migration-runner');
const backup=backupBucket();if(!backup)throw new Error('Clés de sauvegarde manquantes.');
const files=[...(await listObjects('base/',backup)).keys()].sort(),name=option('file')||files.at(-1);
if(!name)throw new Error('Aucune sauvegarde trouvée.');
const db=await database();
try{
 await migrate();
 const header=await restoreDatabase(db,await getObject(name,backup));
 console.log(`${name} (${files.length} disponible(s)) : contenu identique.`);console.table(header.tables);
 if(process.argv.includes('--media')&&restore)console.log('Médias remis en place :',await restoreMedia(db));
 console.log(restore?'Restauration terminée.':'Vérification terminée : cette sauvegarde peut être restaurée.');
}finally{await db.close()}
