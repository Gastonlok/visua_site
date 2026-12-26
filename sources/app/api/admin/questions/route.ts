import {editorialQuestions,saveHomeQuestions,saveQuestion} from '@/db/questions';
import {getUser} from '@/lib/auth';
import {demand} from '@/lib/permissions';
import {refreshPublicData} from '@/lib/public-cache';
import {apiError,jsonBody} from '@/lib/security';

const headers={'Cache-Control':'no-store'};

export async function GET(request:Request){
 try{
  const user=await getUser(request);
  demand(user,'content:publish');
  return Response.json(await editorialQuestions(user),{headers});
 }catch(error){return apiError(error)}
}

export async function POST(request:Request){
 try{
  const user=await getUser(request);
  demand(user,'content:publish');
  const item=await saveQuestion(await jsonBody(request),user);
  refreshPublicData();
  return Response.json({item},{headers});
 }catch(error){return apiError(error)}
}

/** Chooses the three questions of the homepage. */
export async function PUT(request:Request){
 try{
  const user=await getUser(request);
  demand(user,'content:publish');
  const home=await saveHomeQuestions(await jsonBody(request),user);
  refreshPublicData();
  return Response.json({home},{headers});
 }catch(error){return apiError(error)}
}
