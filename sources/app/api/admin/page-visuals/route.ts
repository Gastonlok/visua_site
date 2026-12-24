import {database} from '@/db/client';
import {audit} from '@/db/repository';
import {getUser} from '@/lib/auth';
import {demand,HttpError} from '@/lib/permissions';
import {apiError,jsonBody} from '@/lib/security';
import {pageVisualSaveInput,visualSlots,visualImageId,visualVideoId} from '@/lib/page-visuals';
import {refreshPublicData} from '@/lib/public-cache';
import {readPageVisuals} from '@/lib/page-visuals-server';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{const user=await getUser(request);demand(user,'visuals:manage');return Response.json({slots:visualSlots,values:await readPageVisuals()},{headers:{'Cache-Control':'no-store'}})}catch(error){return apiError(error)}}
export async function PUT(request:Request){try{
 const user=await getUser(request);demand(user,'visuals:manage');
 const parsed=pageVisualSaveInput.safeParse(await jsonBody(request));if(!parsed.success)throw new HttpError(400,parsed.error.issues[0]?.message||'Vérifiez le visuel et ses crédits.');
 const {slot,value,version}=parsed.data;
 const entry=await (await database()).transaction(async tx=>{
  await tx.query('SELECT pg_advisory_xact_lock(hashtext($1))',['page-visual:'+slot]);
  const old=(await tx.query<{version:number}>('SELECT version FROM page_visuals WHERE slot=$1 FOR UPDATE',[slot])).rows[0];
  if((old?.version||0)!==version)throw new HttpError(409,'Ce visuel a été modifié par une autre personne. Rechargez avant de publier.');
  const mediaId=value?.kind==='video'?visualVideoId(value.url):null;
  const imageId=value?visualImageId(value.kind==='video'?value.poster:value.url):null;
  if(mediaId){const media=(await tx.query<{kind:string;status:string}>('SELECT kind,status FROM media_assets WHERE id=$1 FOR KEY SHARE',[mediaId])).rows[0];if(!media||media.kind!=='video'||media.status!=='ready')throw new HttpError(400,'La vidéo est introuvable ou son import est incomplet.')}
  if(imageId){const image=(await tx.query<{fiche_id:string|null}>('SELECT fiche_id FROM uploaded_images WHERE id=$1 FOR KEY SHARE',[imageId])).rows[0];if(!image||image.fiche_id)throw new HttpError(400,'Importez une image dédiée à ce visuel de page.')}
  const next=version+1;
  await tx.query('INSERT INTO page_visuals (slot,value,version,media_id,image_id,updated_by) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(slot) DO UPDATE SET value=EXCLUDED.value,version=EXCLUDED.version,media_id=EXCLUDED.media_id,image_id=EXCLUDED.image_id,updated_by=EXCLUDED.updated_by,updated_at=now()',[slot,value?JSON.stringify(value):null,next,mediaId,imageId,user.id]);
  await audit(tx,user.id,value?'visual:publish':'visual:reset',slot);
  return {value,version:next};
 });refreshPublicData();return Response.json({entry},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return apiError(error)}}
