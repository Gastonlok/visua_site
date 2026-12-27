import {countUse,publicDocuments} from '@/db/library';
import {mediaAssetUrl} from '@/lib/media-assets';
import {isRobot} from '@/lib/robots';

export const dynamic='force-dynamic';
/** Free download, without an account: adds one to the total, then gives the file. */
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,photo=new URL(request.url).searchParams.get('photo'),{documents,unavailable}=await publicDocuments();
 if(unavailable)return new Response('Téléchargement momentanément indisponible.',{status:503,headers:{'Cache-Control':'no-store'}});
 const document=documents.find(item=>item.slug===slug);
 const file=photo?document?.photos.find(item=>item.url==='/media-images/'+photo)?.url:document?.file&&mediaAssetUrl(document.file.id);
 if(!file)return new Response('Fichier introuvable.',{status:404,headers:{'Cache-Control':'no-store'}});
 // A counting problem must not prevent the download.
 if(!isRobot(request))await countUse(slug,'downloads').catch(error=>console.error('[mediatheque]',error instanceof Error?error.message:'Erreur'));
 return new Response(null,{status:302,headers:{Location:file+'?telecharger=1','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
