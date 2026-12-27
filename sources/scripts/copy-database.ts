/**
 * Copies a whole VISUA database to an empty PostgreSQL database, then compares both.
 *   SOURCE_DATABASE_URL, TARGET_DATABASE_URL, and DATABASE_CA_CERT_FILE for Supabase.
 * The source is only read. The target is written in one transaction: all or nothing.
 */
import {readFileSync} from 'node:fs';
import pg from 'pg';
import {connectionConfig} from '../lib/database-url';

const required=(name:string)=>{const value=process.env[name];if(!value)throw new Error(name+' manquante.');return value};
const sourceUrl=required('SOURCE_DATABASE_URL'),targetUrl=required('TARGET_DATABASE_URL');
const address=(url:string)=>{const u=new URL(url);return u.host+u.pathname};
if(address(sourceUrl)===address(targetUrl))throw new Error('La source et la cible sont la même base.');
const caFile=process.env.DATABASE_CA_CERT_FILE;
const ca=caFile?readFileSync(caFile,'utf8'):undefined;
const limit=Number(process.env.TARGET_LIMIT_MB||450);

// Parents first, so foreign keys hold.
const tables=['users','sessions','fiches','media','uploaded_images','media_assets','media_asset_chunks','points_of_interest',
 'requests','audit_log','settings','rate_limits','subscriptions','page_visuals','news_articles','questions','library_terms','library_items','library_item_images','library_item_fiches','library_stats'];
// Added after the Neon source stopped receiving migrations: it may not exist there.
const optional=new Set(['questions','library_terms','library_items','library_item_images','library_item_fiches','library_stats']);
const id=(name:string)=>'"'+name.replaceAll('"','""')+'"';
const source=new pg.Client(connectionConfig(sourceUrl,'')),target=new pg.Client(connectionConfig(targetUrl,ca));

type Column={name:string;type:string};
async function columns(client:pg.Client,table:string){
 return (await client.query<Column>(`SELECT a.attname AS name,format_type(a.atttypid,a.atttypmod) AS type FROM pg_attribute a
  WHERE a.attrelid=to_regclass($1) AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attname`,['public.'+table])).rows;
}
async function fingerprint(client:pg.Client,table:string,cols:Column[]){
 const row=`md5(ROW(${cols.map(c=>id(c.name)).join(',')})::text)`;
 return (await client.query<{rows:string;hash:string|null}>(`SELECT count(*) AS rows,md5(string_agg(h,'' ORDER BY h)) AS hash FROM (SELECT ${row} AS h FROM public.${id(table)}) x`)).rows[0];
}

await source.connect();
try{
 await target.connect();
 for(const client of [source,target])await client.query("SET TIME ZONE 'UTC'; SET bytea_output='hex'; SET extra_float_digits=1; SET search_path=public");
 await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');

 const extra=(await source.query<{name:string}>("SELECT tablename AS name FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('visuaa_migrations','storage_deletions') AND NOT tablename=ANY($1::text[])",[tables])).rows;
 if(extra.length)throw new Error('Tables inconnues dans la source : '+extra.map(t=>t.name).join(', '));
 const size=Number((await source.query("SELECT coalesce(sum(pg_total_relation_size(c.oid)),0) AS size FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r'")).rows[0].size)/1048576;
 console.log('Taille des données : '+size.toFixed(1)+' Mo');
 if(size>limit)throw new Error(`Les données dépassent ${limit} Mo : choisir une offre plus grande ou déplacer les vidéos.`);

 const plan:{table:string;cols:Column[]}[]=[];
 for(const table of tables){
  const [from,to]=await Promise.all([columns(source,table),columns(target,table)]);
  if(!from.length&&to.length&&optional.has(table)){console.log(table+' : absente de la source, laissée telle quelle');continue}
  if(!from.length||JSON.stringify(from)!==JSON.stringify(to))throw new Error('Structure différente ou table absente : '+table+'. Appliquer les mêmes migrations des deux côtés.');
  if((await target.query(`SELECT 1 FROM public.${id(table)} LIMIT 1`)).rowCount)throw new Error('La cible contient déjà des données : '+table);
  plan.push({table,cols:from});
 }

 await target.query('BEGIN');
 try{
  for(const {table,cols} of plan){
   // Text keeps every microsecond and number exactly; binary columns stay binary.
   const read=cols.map(c=>c.type==='bytea'?id(c.name):id(c.name)+'::text').join(',');
   const write=`INSERT INTO public.${id(table)} (${cols.map(c=>id(c.name)).join(',')}) VALUES (${cols.map((c,i)=>'$'+(i+1)+'::'+(c.type==='bytea'?'bytea':'text::'+c.type)).join(',')})`;
   await source.query({text:`DECLARE rows_to_copy NO SCROLL CURSOR FOR SELECT ${read} FROM public.${id(table)}`});
   for(;;){
    const batch=(await source.query<unknown[]>({text:'FETCH 10 FROM rows_to_copy',rowMode:'array'})).rows;
    if(!batch.length)break;
    for(const row of batch)await target.query(write,row);
   }
   await source.query('CLOSE rows_to_copy');
   const [before,after]=await Promise.all([fingerprint(source,table,cols),fingerprint(target,table,cols)]);
   if(before.rows!==after.rows||before.hash!==after.hash)throw new Error('Copie différente de la source : '+table);
   console.log(`${table} : ${after.rows} ligne(s), contenu identique`);
  }
  // The site connects as the table owner. This closes the tables to Supabase's public web API.
  for(const table of [...tables,'visuaa_migrations'])await target.query(`ALTER TABLE public.${id(table)} ENABLE ROW LEVEL SECURITY`);
  await target.query('COMMIT');
 }catch(error){await target.query('ROLLBACK');throw error}
 console.log('Copie terminée et vérifiée.');
}finally{await Promise.allSettled([source.end(),target.end()])}
