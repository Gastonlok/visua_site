import {getUser} from '@/lib/auth';
import {demand} from '@/lib/permissions';
import {apiError,jsonBody} from '@/lib/security';
import {editorialNews,saveNews} from '@/db/news';

const headers={'Cache-Control':'no-store'};

export async function GET(request:Request){
 try{
  const user=await getUser(request);
  demand(user,'content:publish');
  return Response.json({items:await editorialNews(user)},{headers});
 }catch(error){return apiError(error)}
}

export async function POST(request:Request){
 try{
  const user=await getUser(request);
  demand(user,'content:publish');
  const item=await saveNews(await jsonBody(request),user);
  return Response.json({item},{headers});
 }catch(error){return apiError(error)}
}
