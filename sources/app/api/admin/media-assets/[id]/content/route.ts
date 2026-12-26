import {database} from '@/db/client';
import {getUser} from '@/lib/auth';
import {mediaFileColumns,mediaResponse,type MediaFile} from '@/lib/media-response';
import {demand} from '@/lib/permissions';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const identifier=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function asset(id:string,request:Request){
 demand(await getUser(request),'content:write');
 return (await (await database()).query<MediaFile>("SELECT "+mediaFileColumns+" FROM media_assets WHERE id=$1 AND status='ready'",[id])).rows[0];
}

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!identifier.test(id))return new Response('Fichier introuvable.',{status:404});
 try{
  const row=await asset(id,request);if(!row)return new Response('Fichier introuvable.',{status:404});
  return await mediaResponse(id,row,request,false);
 }catch(error){
  if(error&&typeof error==='object'&&'status' in error)return new Response('Accès refusé.',{status:Number(error.status)});
  return new Response('Fichier momentanément indisponible.',{status:503,headers:{'Cache-Control':'no-store'}});
 }
}
