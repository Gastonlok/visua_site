import {database} from '@/db/client';
import {deleteTerm,orderTerms,saveTerm} from '@/db/library';
import {readTerms} from '@/db/library-terms';
import {getUser} from '@/lib/auth';
import type {LibraryTerm} from '@/lib/library-terms';
import {demand,type User} from '@/lib/permissions';
import {refreshPublicData} from '@/lib/public-cache';
import {apiError,jsonBody} from '@/lib/security';

const headers={'Cache-Control':'no-store'};
/** Editors file their own drafts, so they can read the sections without changing them. */
export async function GET(request:Request){try{
 demand(await getUser(request),'content:write');
 return Response.json({terms:await readTerms(await database())},{headers});
 }catch(error){return apiError(error)}}

const change=(work:(value:unknown,user:User)=>Promise<LibraryTerm[]>)=>async(request:Request)=>{try{
 const user=await getUser(request);demand(user,'content:publish');
 const terms=await work(await jsonBody(request),user);refreshPublicData();
 return Response.json({terms},{headers});
 }catch(error){return apiError(error)}};
export const POST=change(saveTerm);
/** New order of the elements that share the same parent. */
export const PUT=change(orderTerms);
export const DELETE=change(deleteTerm);
