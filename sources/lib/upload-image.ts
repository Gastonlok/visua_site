import {openPdf} from './open-pdf';
import {prepareImageUpload} from './prepare-image-upload';

export async function uploadImage(file:File):Promise<string>{
 const image=await prepareImageUpload(file),response=await fetch('/api/admin/images',{method:'POST',headers:{'Content-Type':image.type},body:image}),value=await response.json();
 if(!response.ok)throw new Error(value.error);
 return value.url;
}

const picture=(canvas:HTMLCanvasElement)=>new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
async function firstPage(file:File){
 const {task}=await openPdf(new Uint8Array(await file.arrayBuffer()));
 try{
  const page=await (await task.promise).getPage(1),viewport=page.getViewport({scale:900/page.getViewport({scale:1}).width}),canvas=document.createElement('canvas');
  canvas.width=viewport.width;canvas.height=Math.min(viewport.height,1600);
  await page.render({canvas,viewport}).promise;
  return await picture(canvas);
 }finally{await task.destroy()}
}
async function videoFrame(file:File){
 const video=document.createElement('video'),url=URL.createObjectURL(file),ready=(event:string)=>new Promise<void>((resolve,reject)=>{video.addEventListener(event,()=>resolve(),{once:true});video.addEventListener('error',()=>reject(new Error('Vidéo illisible')),{once:true});setTimeout(()=>reject(new Error('Délai dépassé')),8000)});
 try{
  video.muted=true;video.preload='auto';const loaded=ready('loadeddata');video.src=url;await loaded;
  const placed=ready('seeked');video.currentTime=Math.min(2,video.duration/3||0);await placed;
  const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext('2d')?.drawImage(video,0,0);
  return await picture(canvas);
 }finally{video.removeAttribute('src');URL.revokeObjectURL(url)}
}
/** The first page of a PDF or a frame of a video. Without one, the resource simply has no cover. */
export async function coverFrom(file:File):Promise<string>{
 try{
  const blob=file.name.toLowerCase().endsWith('.pdf')?await firstPage(file):/\.(mp4|m4v|webm)$/i.test(file.name)?await videoFrame(file):null;
  return blob?await uploadImage(new File([blob],'couverture.jpg',{type:'image/jpeg'})):'';
 }catch{return ''}
}
