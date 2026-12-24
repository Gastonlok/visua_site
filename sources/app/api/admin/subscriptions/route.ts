import {database} from '@/db/client';
import {audit} from '@/db/repository';
import {getUser} from '@/lib/auth';
import {demand,HttpError} from '@/lib/permissions';
import {apiError,jsonBody,pageNumber} from '@/lib/security';
import {subscriptionInput,subscriptionStatuses} from '@/lib/subscriptions';
import {z} from 'zod';
export const dynamic='force-dynamic';
const columns=`id,name,email,organization,offer,starts_on::text AS "startsOn",coalesce(ends_on::text,'') AS "endsOn",status,notes,version`;
export async function GET(request:Request){try{
 const user=await getUser(request);demand(user,'subscriptions:manage');
 const params=new URL(request.url).searchParams,page=pageNumber(request),q=(params.get('q')||'').trim().slice(0,200),status=params.get('status')||'';
 if(status&&!Object.hasOwn(subscriptionStatuses,status))throw new HttpError(400,'Statut invalide.');
 const db=await database(),values=[q,status];
 const where="WHERE ($1='' OR concat_ws(' ',name,email,organization,offer) ILIKE '%'||$1||'%') AND ($2='' OR status=$2)";
 const items=(await db.query('SELECT '+columns+' FROM subscriptions '+where+' ORDER BY updated_at DESC,id LIMIT 20 OFFSET $3',[...values,(page-1)*20])).rows;
 const total=Number((await db.query<{n:string}>('SELECT count(*) AS n FROM subscriptions '+where,values)).rows[0].n);
 return Response.json({items,total,page,pageSize:20},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return apiError(error)}}
export async function PUT(request:Request){try{
 const user=await getUser(request);demand(user,'subscriptions:manage');
 const parsed=subscriptionInput.safeParse(await jsonBody(request));if(!parsed.success)throw new HttpError(400,parsed.error.issues[0]?.message||'Vérifiez les champs.');
 const s=parsed.data,db=await database();
 const item=await db.transaction(async tx=>{
  const old=(await tx.query<{version:number}>('SELECT version FROM subscriptions WHERE id=$1 FOR UPDATE',[s.id])).rows[0];
  if((old?.version||0)!==s.version)throw new HttpError(409,'Cet abonnement a changé. Rechargez avant de l’enregistrer.');
  const values=[s.name,s.email,s.organization,s.offer,s.startsOn,s.endsOn||null,s.status,s.notes,s.id];
  if(old)await tx.query('UPDATE subscriptions SET name=$1,email=$2,organization=$3,offer=$4,starts_on=$5,ends_on=$6,status=$7,notes=$8,version=version+1,updated_at=now() WHERE id=$9',values);
  else await tx.query('INSERT INTO subscriptions (name,email,organization,offer,starts_on,ends_on,status,notes,id,created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[...values,user.id]);
  await audit(tx,user.id,old?'subscription:update':'subscription:create',s.id);
  return (await tx.query('SELECT '+columns+' FROM subscriptions WHERE id=$1',[s.id])).rows[0];
 });return Response.json({item},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return apiError(error)}}
export async function DELETE(request:Request){try{
 const user=await getUser(request);demand(user,'subscriptions:manage');
 const parsed=z.object({id:z.string().uuid(),version:z.number().int().positive()}).safeParse(await jsonBody(request));if(!parsed.success)throw new HttpError(400,'Identifiant et version requis.');
 await (await database()).transaction(async tx=>{
  const result=await tx.query('DELETE FROM subscriptions WHERE id=$1 AND version=$2',[parsed.data.id,parsed.data.version]);
  if(!result.rowCount)throw new HttpError(409,'Cet abonnement a changé. Rechargez avant de le supprimer.');
  await audit(tx,user.id,'subscription:delete',parsed.data.id);
 });return Response.json({ok:true});
 }catch(error){return apiError(error)}}
