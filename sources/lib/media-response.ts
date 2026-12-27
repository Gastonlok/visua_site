import {database} from '../db/client';
import {downloadUrl,mediaKey} from './storage';

export type MediaFile={name:string;mime_type:string;byte_size:number;chunk_size:number;chunk_count:number;storage:string};
/** `reader`: for our own PDF reader. Download managers seize any answer that names a file, and the reader would get nothing. */
export type MediaUse='open'|'download'|'reader';
export function mediaUse(request:Request):MediaUse{const {searchParams}=new URL(request.url);return searchParams.has('telecharger')?'download':searchParams.has('lecture')?'reader':'open'}
export const mediaFileColumns='name,mime_type,byte_size,chunk_size,chunk_count,storage';

function disposition(name:string,use:MediaUse){
 if(use==='reader')return undefined;
 const fallback=name.replace(/[^a-zA-Z0-9._-]+/g,'_').slice(0,120)||'media';
 return `${use==='download'?'attachment':'inline'}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}
export function mediaHeaders(row:MediaFile,isPublic:boolean,{length=row.byte_size,use='open'}:{length?:number;use?:MediaUse}={}){
 const named=disposition(row.name,use);
 return {'Content-Type':row.mime_type,'Content-Length':String(length),...(named?{'Content-Disposition':named}:{}),'Accept-Ranges':'bytes','Cache-Control':isPublic?'public, max-age=300, must-revalidate':'private, no-store','X-Content-Type-Options':'nosniff'};
}

/** Call only after checking access: the R2 link works for anyone who has it until it expires. */
export async function mediaResponse(id:string,row:MediaFile,request:Request,isPublic:boolean,use:MediaUse='open'){
 if(row.storage==='r2')return new Response(null,{status:302,headers:{
  Location:downloadUrl(mediaKey(id),{type:row.mime_type,disposition:disposition(row.name,use),expires:isPublic?4*3600:3600}),
  'Cache-Control':isPublic?'public, max-age=300, must-revalidate':'private, no-store'}});
 const range=request.headers.get('range');
 if(range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range.trim());if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':`bytes */${row.byte_size}`}});
  const start=match[1]?Number(match[1]):Math.max(0,row.byte_size-Number(match[2]));
  const requestedEnd=match[2]&&match[1]?Number(match[2]):row.byte_size-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(requestedEnd)||start<0||start>=row.byte_size||requestedEnd<start)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${row.byte_size}`}});
  const end=Math.min(requestedEnd,row.byte_size-1,start+row.chunk_size-1),first=Math.floor(start/row.chunk_size),last=Math.floor(end/row.chunk_size);
  const parts=(await (await database()).query<{position:number;data:Uint8Array}>('SELECT position,data FROM media_asset_chunks WHERE media_id=$1 AND position BETWEEN $2 AND $3 ORDER BY position',[id,first,last])).rows;
  if(parts.length!==last-first+1)return new Response('Fichier momentanément indisponible.',{status:503,headers:{'Cache-Control':'no-store'}});
  const combined=Buffer.concat(parts.map(part=>Buffer.from(part.data))),offset=start-first*row.chunk_size,body=combined.subarray(offset,offset+(end-start+1));
  return new Response(Uint8Array.from(body).buffer,{status:206,headers:{...mediaHeaders(row,isPublic,{length:body.length,use}),'Content-Range':`bytes ${start}-${end}/${row.byte_size}`}});
 }
 let position=0;const db=await database();
 const stream=new ReadableStream<Uint8Array>({async pull(controller){
  if(position>=row.chunk_count){controller.close();return}
  try{const part=(await db.query<{data:Uint8Array}>('SELECT data FROM media_asset_chunks WHERE media_id=$1 AND position=$2',[id,position++])).rows[0];if(!part)throw new Error('Morceau manquant');controller.enqueue(Uint8Array.from(part.data))}catch(error){controller.error(error)}
 }});
 return new Response(stream,{headers:mediaHeaders(row,isPublic,{use})});
}
