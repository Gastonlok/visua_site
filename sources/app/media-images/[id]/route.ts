import { database } from '@/db/client';
import { getUser } from '@/lib/auth';
import { can } from '@/lib/permissions';
import { getObject,imageKey } from '@/lib/storage';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const identifier=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type Row={mime_type:string;data:Uint8Array|null;storage:string;hidden:boolean};

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!identifier.test(id))return new Response('Image introuvable.',{status:404});
 try{
  // Hidden: it belongs to resources of the media library, and none of them is published.
  const row=(await (await database()).query<Row>(`SELECT mime_type,data,storage,
   coalesce((SELECT bool_and(i.published_at IS NULL) FROM library_items i WHERE i.image_id=$1 OR i.id IN (SELECT item_id FROM library_item_images WHERE image_id=$1)),false) AS hidden
   FROM uploaded_images WHERE id=$1`,[id])).rows[0];
  if(!row||row.hidden&&!can(await getUser(request),'content:write'))return new Response('Image introuvable.',{status:404,headers:{'Cache-Control':'no-store'}});
  const data=row.storage==='r2'?await getObject(imageKey(id)):row.data;
  if(!data)throw new Error('Image vide');
  const body=Uint8Array.from(data).buffer;
  return new Response(body,{headers:{'Content-Type':row.mime_type,'Content-Length':String(data.length),'Cache-Control':row.hidden?'private, no-store':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff',
   ...(new URL(request.url).searchParams.has('telecharger')?{'Content-Disposition':`attachment; filename="visua-${id.slice(0,8)}.webp"`}:{})}});
 }catch{
  return new Response('Image momentanément indisponible.',{status:503,headers:{'Cache-Control':'no-store'}});
 }
}
