import {mediaType,mimeFromName,type MediaAssetKind} from './media-assets';

/** fetch cannot report how much has been sent. */
function sendFile(target:{url:string;headers:Record<string,string>},file:File,onProgress:(share:number)=>void){
 return new Promise<void>((resolve,reject)=>{
  const request=new XMLHttpRequest(),fail=()=>reject(new Error('L’envoi du fichier a été interrompu. Vérifiez la connexion, puis réessayez.'));
  request.open('PUT',target.url);
  for(const [name,value] of Object.entries(target.headers))request.setRequestHeader(name,value);
  request.upload.onprogress=event=>{if(event.lengthComputable)onProgress(event.loaded/event.total)};
  request.onload=()=>request.status===200?resolve():fail();request.onerror=fail;request.onabort=fail;
  request.send(file);
 });
}
async function call(url:string,method:string,body:BodyInit,headers:Record<string,string>={'Content-Type':'application/json'}){
 const response=await fetch(url,{method,headers,body}),value=await response.json();
 if(!response.ok)throw new Error(value.error);
 return value;
}

/** Drawn again as a JPEG that every phone can show. This also removes the place and the device written in the photo. */
async function preparePanorama(file:File){
 const bitmap=await createImageBitmap(file).catch(()=>{throw new Error('Cette image ne peut pas être lue.')});
 try{
  const ratio=Math.min(1,8192/bitmap.width),canvas=document.createElement('canvas');
  canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio);
  canvas.getContext('2d')?.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const image=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
  if(!image)throw new Error('Ce panorama est trop grand pour ce navigateur. Réduisez-le à 8192 pixels de large.');
  return new File([image],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
 }finally{bitmap.close()}
}

/** Sends a video, a PDF, a sound or a panorama, straight to R2 when it is configured. The site checks types and sizes before and after. */
export async function uploadMedia(original:File,category:string,onProgress:(percent:number)=>void):Promise<{id:string;name:string;kind:MediaAssetKind;mimeType:string;byteSize:number}>{
 const announced=mimeFromName(original.name)??original.type,known=mediaType(announced,original.name);
 if(!known)throw new Error('Choisissez une vidéo MP4 ou WebM, un PDF, un son MP3, M4A, OGG ou WAV, ou un panorama JPEG, PNG ou WebP.');
 onProgress(0);
 const file=known.kind==='panorama'?await preparePanorama(original):original,mimeType=known.kind==='panorama'?'image/jpeg':announced;
 const started=await call('/api/admin/media-assets','POST',JSON.stringify({name:file.name,mimeType,size:file.size,category})),url='/api/admin/media-assets/'+started.id;
 if(started.upload)await sendFile(started.upload,file,share=>onProgress(Math.round(share*95)));
 else for(let position=0;position<started.chunkCount;position++){
  const start=position*started.chunkSize;
  await call(url,'PUT',file.slice(start,Math.min(start+started.chunkSize,file.size)),{'Content-Type':'application/octet-stream','X-Chunk-Index':String(position)});
  onProgress(Math.round(((position+1)/started.chunkCount)*95));
 }
 await call(url,'PATCH','{}');onProgress(100);
 return {id:started.id,name:file.name,kind:known.kind,mimeType,byteSize:file.size};
}
