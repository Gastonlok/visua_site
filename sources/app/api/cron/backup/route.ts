import {createHash,timingSafeEqual} from 'node:crypto';
import {runBackup} from '@/lib/backup';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=300;
const headers={'Cache-Control':'no-store'};
const hash=(value:string)=>createHash('sha256').update(value).digest();

/** Called every night by Vercel (vercel.json), which sends CRON_SECRET. */
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||secret.length<16||!timingSafeEqual(hash(request.headers.get('authorization')||''),hash('Bearer '+secret)))return Response.json({error:'Accès refusé.'},{status:401,headers});
 try{const result=await runBackup();return Response.json(result,{status:result.complete?200:500,headers})}
 catch(error){console.error('[sauvegarde]',error instanceof Error?error.message:'Erreur');return Response.json({error:'La sauvegarde a échoué.'},{status:500,headers})}
}
