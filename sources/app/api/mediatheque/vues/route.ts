import {z} from 'zod';
import {countUse} from '@/db/library';
import {HttpError} from '@/lib/permissions';
import {apiError,jsonBody} from '@/lib/security';
import {isRobot} from '@/lib/robots';

const input=z.object({slug:z.string().regex(/^[a-z0-9-]{1,120}$/)});
export async function POST(request:Request){try{
 const parsed=input.safeParse(await jsonBody(request));
 if(!parsed.success)throw new HttpError(400,'Ressource introuvable.');
 if(!isRobot(request))await countUse(parsed.data.slug,'views');
 return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
 }catch(error){return apiError(error)}}
