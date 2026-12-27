import {createServer} from 'node:http';
/** In-memory stand-in for R2: same rules as the real bucket for sizes, types, overwrites, ranges and CORS. */
export async function startStorageStub(origin){
 const files=new Map(),backups=new Map(),buckets={medias:files,sauvegardes:backups};
 const server=createServer((request,response)=>{
  const url=new URL(request.url,'http://stub'),[,bucket,...parts]=url.pathname.split('/'),key=parts.join('/'),store=buckets[bucket];
  if(request.headers.origin===origin){response.setHeader('Access-Control-Allow-Origin',origin);response.setHeader('Access-Control-Allow-Headers','content-type,if-none-match,range');response.setHeader('Access-Control-Allow-Methods','GET,PUT')}
  if(request.method==='OPTIONS'){response.writeHead(request.headers.origin===origin?204:403).end();return}
  const signed=(url.searchParams.get('X-Amz-SignedHeaders')||'').split(';');
  if(!url.searchParams.get('X-Amz-Signature')){response.writeHead(403).end();return}
  // As with the real keys: the ones used for imports cannot reach the backups.
  if(bucket==='sauvegardes'&&!url.searchParams.get('X-Amz-Credential').startsWith('sauvegarde/')){response.writeHead(403).end();return}
  if(request.method==='GET'&&!key){
   const prefix=url.searchParams.get('prefix'),all=[...store].filter(([name])=>name.startsWith(prefix)).sort(([a],[b])=>a<b?-1:1),from=Number(url.searchParams.get('continuation-token')||0),page=all.slice(from,from+2),more=from+2<all.length;
   response.writeHead(200).end(`<ListBucketResult><IsTruncated>${more}</IsTruncated>${page.map(([name,file])=>`<Contents><Key>${name}</Key><Size>${file.data.length}</Size></Contents>`).join('')}${more?`<NextContinuationToken>${from+2}</NextContinuationToken>`:''}</ListBucketResult>`);return;
  }
  const source=request.headers['x-amz-copy-source'];
  if(request.method==='PUT'&&source){
   const [,from,...name]=source.split('/'),file=buckets[from].get(name.join('/'));
   if(file)store.set(key,file);response.writeHead(file?200:404).end(file?'<CopyObjectResult/>':'<Error/>');return;
  }
  if(request.method==='PUT'){
   if(signed.includes('if-none-match')&&store.has(key)){request.resume();response.writeHead(412).end();return}
   const chunks=[];request.on('data',chunk=>chunks.push(chunk));request.on('end',()=>{store.set(key,{data:Buffer.concat(chunks),type:request.headers['content-type']});response.writeHead(200).end()});return;
  }
  if(request.method==='DELETE'){store.delete(key);response.writeHead(204).end();return}
  const file=store.get(key);if(!file){response.writeHead(404).end();return}
  const headers={'Content-Type':url.searchParams.get('response-content-type')||file.type,'Accept-Ranges':'bytes',...(url.searchParams.has('response-content-disposition')?{'Content-Disposition':url.searchParams.get('response-content-disposition')}:{})};
  const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.range||'');
  if(!range){response.writeHead(200,{...headers,'Content-Length':file.data.length}).end(file.data);return}
  const start=Number(range[1]),end=Math.min(range[2]?Number(range[2]):Infinity,file.data.length-1);
  if(start>end){response.writeHead(416).end();return}
  response.writeHead(206,{...headers,'Content-Length':end-start+1,'Content-Range':`bytes ${start}-${end}/${file.data.length}`}).end(file.data.subarray(start,end+1));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const endpoint='http://127.0.0.1:'+server.address().port;
 return {files,backups,endpoint,env:{R2_ENDPOINT:endpoint,R2_ACCOUNT_ID:'test',R2_ACCESS_KEY_ID:'test',R2_SECRET_ACCESS_KEY:'test',R2_BUCKET:'medias'},backupEnv:{R2_BACKUP_ACCESS_KEY_ID:'sauvegarde',R2_BACKUP_SECRET_ACCESS_KEY:'test',R2_BACKUP_BUCKET:'sauvegardes'},close:()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve)})};
}
