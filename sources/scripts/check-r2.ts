/** Checks the R2 keys of .env.r2.local on the bucket they name, with one temporary file. Prints no secret. */
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
for(const line of readFileSync(process.env.R2_ENV_FILE||'.env.r2.local','utf8').split(/\r?\n/)){
 const match=/^\s*(R2_[A-Z_]+)\s*=\s*["']?([^"']*)["']?\s*$/.exec(line);if(match)process.env[match[1]]=match[2].trim();
}
const {uploadTarget,downloadUrl,inspectObject,deleteObject,putObject,getObject}=await import('../lib/storage');
const origin=process.argv[2]||'http://localhost:3000',key='media/essai-'+randomUUID(),bytes=Buffer.from('%PDF-essai VISUA é');
let failed=false;
const check=(label:string,ok:boolean,detail:unknown='')=>{if(!ok)failed=true;console.log((ok?'OK     ':'ÉCHEC  ')+label,detail)};
try{
 check('absent avant import',await inspectObject(key)===null);
 const target=uploadTarget(key,'application/pdf',bytes.length),put=(body:Buffer,headers=target.headers)=>fetch(target.url,{method:'PUT',headers,body:Uint8Array.from(body)});
 let r=await put(Buffer.concat([bytes,bytes]));check('taille différente refusée',r.status===403,r.status);
 r=await put(bytes,{...target.headers,'content-type':'text/html'});check('type différent refusé',r.status===403,r.status);
 r=await put(bytes);check('import direct',r.status===200,r.status);
 r=await put(bytes);check('remplacement refusé',r.status===412,r.status);
 const found=await inspectObject(key);check('contrôle du contenu',found?.size===bytes.length&&found.start.toString().startsWith('%PDF-'));
 const url=downloadUrl(key,{type:'application/pdf',disposition:`inline; filename="essai.pdf"; filename*=UTF-8''${encodeURIComponent("l'été (1).pdf")}`,expires:3600});
 r=await fetch(url,{headers:{Range:'bytes=0-4'}});check('lecture partielle par lien',r.status===206&&await r.text()==='%PDF-',r.headers.get('content-disposition'));
 r=await fetch(url.replace(/Signature=./,'Signature=x'));check('lien falsifié refusé',r.status===403||r.status===400,r.status);
 r=await fetch(url.split('?')[0]);check('accès sans lien refusé',r.status>=400,r.status);
 await putObject(key+'-image',bytes,'image/webp');check('écriture par le serveur',(await getObject(key+'-image')).equals(bytes));
 for(const method of ['PUT','GET']){
  r=await fetch(target.url,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':method==='PUT'?'content-type,if-none-match':'range'}});
  check('règle CORS '+method+' pour '+origin,r.headers.get('access-control-allow-origin')===origin,r.status);
 }
}catch(error){failed=true;console.log('ÉCHEC ',error instanceof Error?error.message.replace(/https?:\S+/g,'<adresse>'):'Erreur')}
finally{for(const name of [key,key+'-image'])await deleteObject(name).catch(()=>console.log('Nettoyage à refaire'))}
check('nettoyage',await inspectObject(key)===null);
process.exitCode=failed?1:0;
