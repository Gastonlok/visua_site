import {createHash,createHmac} from 'node:crypto';
import {database,type SqlConnection} from '../db/client';
import {HttpError} from './permissions';

/**
 * Media files live in a private Cloudflare R2 bucket (S3 API). Without R2_* variables, new files
 * stay in PostgreSQL. Each row remembers where its own file is, so both can coexist.
 */
export type Bucket={endpoint:string;bucket:string;keyId:string;secret:string};
const names=['R2_ACCOUNT_ID','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','R2_BUCKET'] as const;
/** Each file is also copied to the backup bucket: both must fit in the 10 GB included by Cloudflare. */
const defaultMaximum=4_500_000_000;

function config():Bucket|null{
 const [account,keyId,secret,bucket]=names.map(name=>process.env[name]?.trim());
 if(!account&&!keyId&&!secret&&!bucket)return null;
 if(!account||!keyId||!secret||!bucket)throw new Error('Configuration R2 incomplète.');
 return {endpoint:process.env.R2_ENDPOINT?.trim()||`https://${account}.eu.r2.cloudflarestorage.com`,bucket,keyId,secret};
}
/** Separate keys: the ones used for daily imports cannot reach the backups. */
export function backupBucket():Bucket|null{
 const main=config(),[keyId,secret,bucket]=['R2_BACKUP_ACCESS_KEY_ID','R2_BACKUP_SECRET_ACCESS_KEY','R2_BACKUP_BUCKET'].map(name=>process.env[name]?.trim());
 if(!keyId&&!secret&&!bucket)return null;
 if(!main||!keyId||!secret||!bucket||bucket===main.bucket)throw new Error('Configuration des sauvegardes incomplète.');
 return {endpoint:main.endpoint,bucket,keyId,secret};
}
/** The media bucket, reached with the backup keys. */
export function mediaBucketFor(backup:Bucket):Bucket{return {...backup,bucket:config()!.bucket}}
export function storageEnabled(){return config()!==null}
export function mediaKey(id:string){return 'media/'+id}
export function imageKey(id:string){return 'images/'+id}

const encode=(value:string)=>encodeURIComponent(value).replace(/[!'()*]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase());
const hmac=(key:string|Buffer,value:string)=>createHmac('sha256',key).update(value).digest();
type SignOptions={expires:number;headers?:Record<string,string>;query?:Record<string,string>;now?:number;target?:Bucket|null};

/** AWS Signature V4 in the URL. Every listed header must then be sent exactly as signed. */
export function signedUrl(method:string,key:string,{expires,headers={},query={},now=Date.now(),target=config()}:SignOptions){
 if(!target)throw new Error('Stockage R2 non configuré.');
 const url=new URL(target.endpoint+'/'+[target.bucket,...key.split('/')].map(encode).join('/'));
 const stamp=new Date(now).toISOString().replace(/[-:]|\.\d{3}/g,''),day=stamp.slice(0,8),scope=day+'/auto/s3/aws4_request';
 const signed=Object.entries({...headers,host:url.host}).map(([name,value])=>[name.toLowerCase(),value.trim()]).sort(([a],[b])=>a<b?-1:1);
 const signedNames=signed.map(([name])=>name).join(';');
 const search=Object.entries({...query,'X-Amz-Algorithm':'AWS4-HMAC-SHA256','X-Amz-Credential':target.keyId+'/'+scope,'X-Amz-Date':stamp,'X-Amz-Expires':String(expires),'X-Amz-SignedHeaders':signedNames})
  .map(([name,value])=>[encode(name),encode(value)]).sort(([a],[b])=>a<b?-1:1).map(pair=>pair.join('=')).join('&');
 const request=[method,url.pathname,search,...signed.map(pair=>pair.join(':')),'',signedNames,'UNSIGNED-PAYLOAD'].join('\n');
 const secret=hmac(hmac(hmac(hmac('AWS4'+target.secret,day),'auto'),'s3'),'aws4_request');
 const signature=hmac(secret,['AWS4-HMAC-SHA256',stamp,scope,createHash('sha256').update(request).digest('hex')].join('\n')).toString('hex');
 return url.origin+url.pathname+'?'+search+'&X-Amz-Signature='+signature;
}

type SendOptions={headers?:Record<string,string>;body?:Buffer;query?:Record<string,string>;target?:Bucket};
async function send(method:string,key:string,{headers={},body,query,target}:SendOptions={}){
 return fetch(signedUrl(method,key,{expires:300,headers,query,...(target?{target}:{})}),{method,headers,cache:'no-store',signal:AbortSignal.timeout(target?60_000:20_000),...(body?{body:Uint8Array.from(body)}:{})});
}
export async function putObject(key:string,data:Buffer,type:string,target?:Bucket){
 const response=await send('PUT',key,{headers:{'content-type':type},body:data,target});
 if(!response.ok)throw new Error('Écriture R2 refusée : '+response.status);
}
export async function getObject(key:string,target?:Bucket){
 const response=await send('GET',key,{target});
 if(!response.ok)throw new Error('Lecture R2 refusée : '+response.status);
 return Buffer.from(await response.arrayBuffer());
}
/** First bytes and total size, or null when nothing was uploaded. */
export async function inspectObject(key:string){
 const response=await send('GET',key,{headers:{range:'bytes=0-15'}});
 if(response.status===404)return null;
 const total=/\/(\d+)$/.exec(response.headers.get('content-range')||'')?.[1];
 if(response.status!==206||!total)throw new Error('Contrôle R2 impossible : '+response.status);
 return {start:Buffer.from(await response.arrayBuffer()),size:Number(total)};
}
export async function deleteObject(key:string,target?:Bucket){
 const response=await send('DELETE',key,{target});
 if(!response.ok&&response.status!==404)throw new Error('Suppression R2 refusée : '+response.status);
}

/** Copies inside R2: the file does not travel through the site. */
export async function copyObject(from:Bucket,fromKey:string,to:Bucket,toKey:string){
 const response=await send('PUT',toKey,{headers:{'x-amz-copy-source':'/'+from.bucket+'/'+fromKey},target:to});
 // S3 can answer 200 and still report an error in the body.
 if(!response.ok||!(await response.text()).includes('CopyObjectResult'))throw new Error('Copie R2 refusée : '+response.status);
}
export async function listObjects(prefix:string,target:Bucket){
 const found=new Map<string,number>();let token='';
 do{
  const response=await send('GET','',{query:{'list-type':'2',prefix,...(token?{'continuation-token':token}:{})},target}),xml=await response.text();
  if(!response.ok)throw new Error('Liste R2 refusée : '+response.status);
  for(const [,item] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g))found.set(/<Key>([^<]*)<\/Key>/.exec(item)![1],Number(/<Size>(\d+)<\/Size>/.exec(item)![1]));
  token=/<IsTruncated>true</.test(xml)?/<NextContinuationToken>([^<]+)</.exec(xml)?.[1]||'':'';
 }while(token);
 return found;
}

/** The browser uploads straight to R2: the size and type are signed, and an existing file cannot be replaced. */
export function uploadTarget(key:string,type:string,size:number){
 const headers={'content-type':type,'if-none-match':'*'};
 return {url:signedUrl('PUT',key,{expires:3600,headers:{...headers,'content-length':String(size)}}),headers};
}
/** The signing time is rounded to the hour so that the browser can reuse a file it already has. */
export function downloadUrl(key:string,{type,disposition,expires}:{type:string;disposition?:string;expires:number}){
 const hour=3_600_000,now=Math.floor(Date.now()/hour)*hour;
 return signedUrl('GET',key,{now,expires:3600+expires,query:{'response-content-type':type,...(disposition?{'response-content-disposition':disposition}:{}),'response-cache-control':'private, max-age=3600'}});
}

export async function demandStorageRoom(db:SqlConnection,size:number){
 const maximum=Number(process.env.R2_MAX_BYTES)||defaultMaximum;
 const {rows}=await db.query<{used:string}>(`SELECT (SELECT coalesce(sum(byte_size),0) FROM media_assets WHERE storage='r2')
  +(SELECT coalesce(sum(byte_size),0) FROM uploaded_images WHERE storage='r2') AS used`);
 if(Number(rows[0].used)+size>maximum)throw new HttpError(413,'L’espace de stockage des médias est plein. Supprimez des fichiers inutilisés avant d’en importer d’autres.');
}

/** A file that cannot be removed now stays in the queue and is retried after the next change. */
export async function cleanStorage(){
 if(!storageEnabled())return;
 try{
  const db=await database(),{rows}=await db.query<{key:string}>('SELECT key FROM storage_deletions ORDER BY created_at LIMIT 20');
  await Promise.all(rows.map(async({key})=>{await deleteObject(key);await db.query('DELETE FROM storage_deletions WHERE key=$1',[key])}));
 }catch(error){console.error('[stockage]',error instanceof Error?error.message:'Erreur')}
}
