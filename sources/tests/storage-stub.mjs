import {createServer} from 'node:http';
/** In-memory stand-in for R2: same rules as the real bucket for sizes, types, overwrites, ranges and CORS. */
export async function startStorageStub(origin){
 const files=new Map();
 const server=createServer((request,response)=>{
  const url=new URL(request.url,'http://stub'),key=url.pathname.split('/').slice(2).join('/');
  if(request.headers.origin===origin){response.setHeader('Access-Control-Allow-Origin',origin);response.setHeader('Access-Control-Allow-Headers','content-type,if-none-match,range');response.setHeader('Access-Control-Allow-Methods','GET,PUT')}
  if(request.method==='OPTIONS'){response.writeHead(request.headers.origin===origin?204:403).end();return}
  const signed=(url.searchParams.get('X-Amz-SignedHeaders')||'').split(';');
  if(!url.searchParams.get('X-Amz-Signature')){response.writeHead(403).end();return}
  if(request.method==='PUT'){
   if(signed.includes('if-none-match')&&files.has(key)){request.resume();response.writeHead(412).end();return}
   const chunks=[];request.on('data',chunk=>chunks.push(chunk));request.on('end',()=>{files.set(key,{data:Buffer.concat(chunks),type:request.headers['content-type']});response.writeHead(200).end()});return;
  }
  if(request.method==='DELETE'){files.delete(key);response.writeHead(204).end();return}
  const file=files.get(key);if(!file){response.writeHead(404).end();return}
  const headers={'Content-Type':url.searchParams.get('response-content-type')||file.type,'Accept-Ranges':'bytes','Content-Disposition':url.searchParams.get('response-content-disposition')||'inline'};
  const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.range||'');
  if(!range){response.writeHead(200,{...headers,'Content-Length':file.data.length}).end(file.data);return}
  const start=Number(range[1]),end=Math.min(range[2]?Number(range[2]):Infinity,file.data.length-1);
  if(start>end){response.writeHead(416).end();return}
  response.writeHead(206,{...headers,'Content-Length':end-start+1,'Content-Range':`bytes ${start}-${end}/${file.data.length}`}).end(file.data.subarray(start,end+1));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const endpoint='http://127.0.0.1:'+server.address().port;
 return {files,endpoint,env:{R2_ENDPOINT:endpoint,R2_ACCOUNT_ID:'test',R2_ACCESS_KEY_ID:'test',R2_SECRET_ACCESS_KEY:'test',R2_BUCKET:'medias'},close:()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve)})};
}
