import {deleteDocument,editorialLibrary,saveDocument} from '@/db/library';
import {getUser} from '@/lib/auth';
import {demand} from '@/lib/permissions';
import {refreshPublicData} from '@/lib/public-cache';
import {apiError,jsonBody} from '@/lib/security';

const headers={'Cache-Control':'no-store'};
export async function GET(request:Request){try{
 const user=await getUser(request);demand(user,'content:publish');
 return Response.json(await editorialLibrary(user),{headers});
 }catch(error){return apiError(error)}}
export async function POST(request:Request){try{
 const user=await getUser(request);demand(user,'content:publish');
 const item=await saveDocument(await jsonBody(request),user);refreshPublicData();
 return Response.json({item},{headers});
 }catch(error){return apiError(error)}}
export async function DELETE(request:Request){try{
 const user=await getUser(request);demand(user,'content:delete');
 await deleteDocument(await jsonBody(request),user);refreshPublicData();
 return Response.json({ok:true},{headers});
 }catch(error){return apiError(error)}}
