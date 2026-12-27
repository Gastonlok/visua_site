import {database} from '@/db/client';
import {getUser} from '@/lib/auth';
import {mediaHeaders,mediaResponse,mediaUse,type MediaFile} from '@/lib/media-response';
import {can} from '@/lib/permissions';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const identifier=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type AssetRow=MediaFile&{is_public:boolean};

async function visibleAsset(id:string,request:Request){
 const url='/media-files/'+id,attachment=JSON.stringify({attachments:[{assetId:id}]});
 const row=(await (await database()).query<AssetRow>(`SELECT a.name,a.mime_type,a.byte_size,a.chunk_size,a.chunk_count,a.storage,
  (EXISTS(SELECT 1 FROM media m JOIN fiches f ON f.id=m.fiche_id WHERE m.url=$2 AND f.status='published')
   OR EXISTS(SELECT 1 FROM fiches f WHERE f.status='published' AND f.metadata @> $3::jsonb)
   OR EXISTS(SELECT 1 FROM page_visuals v WHERE v.media_id=a.id)
   OR EXISTS(SELECT 1 FROM library_items i WHERE i.media_id=a.id AND i.published_at IS NOT NULL)) AS is_public
  FROM media_assets a WHERE a.id=$1 AND a.status='ready'`,[id,url,attachment])).rows[0];
 if(!row)return null;if(row.is_public)return row;
 return can(await getUser(request),'content:write')?row:null;
}

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!identifier.test(id))return new Response('Fichier introuvable.',{status:404});
 try{
  const row=await visibleAsset(id,request);if(!row)return new Response('Fichier introuvable.',{status:404});
  return await mediaResponse(id,row,request,row.is_public,mediaUse(request));
 }catch{return new Response('Fichier momentanément indisponible.',{status:503,headers:{'Cache-Control':'no-store'}})}
}

export async function HEAD(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!identifier.test(id))return new Response(null,{status:404});
 try{const row=await visibleAsset(id,request);return row?new Response(null,{headers:mediaHeaders(row,row.is_public,{use:mediaUse(request)})}):new Response(null,{status:404})}catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}
}
