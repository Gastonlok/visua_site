import {inflateSync} from 'node:zlib';
import {HttpError} from './permissions';
import type {MediaAssetKind} from './media-assets';

const text=(data:Buffer,start:number,end:number)=>data.subarray(start,end).toString('latin1');
/** The first bytes must match the announced type. */
export function validSignature(type:string,data:Buffer){
 switch(type){
  case 'application/pdf':return text(data,0,5)==='%PDF-';
  case 'video/mp4':case 'audio/mp4':return data.length>=12&&text(data,4,8)==='ftyp';
  case 'video/webm':return data.length>=4&&data.readUInt32BE(0)===0x1a45dfa3;
  case 'audio/mpeg':return text(data,0,3)==='ID3'||data.length>=2&&data[0]===0xff&&(data[1]&0xe0)===0xe0;
  case 'audio/ogg':return text(data,0,4)==='OggS';
  case 'audio/wav':return text(data,0,4)==='RIFF'&&text(data,8,12)==='WAVE';
  case 'image/jpeg':return data.length>=3&&data[0]===0xff&&data[1]===0xd8&&data[2]===0xff;
  case 'image/png':return data.length>=8&&text(data,1,8)==='PNG\r\n\x1a\n';
  case 'image/webp':return text(data,0,4)==='RIFF'&&text(data,8,12)==='WEBP';
 }
 return false;
}

const inflatedLimit=40_000_000;
/** Names that make a PDF run a script or start a program. */
const active=/\/(JavaScript|JS|Launch)(?![A-Za-z0-9])/;
const names=(part:string)=>part.replace(/#([0-9a-f]{2})/gi,(_,code)=>String.fromCharCode(parseInt(code,16)));
/** Reads the visible objects and the compressed ones. This is not an antivirus. */
export function activePdf(data:Buffer){
 const file=data.toString('latin1');
 // Drawings and pictures are not objects: their random bytes could look like a name.
 if(active.test(names(file.replace(/\bstream\r?\n[\s\S]*?endstream/g,''))))return true;
 let left=inflatedLimit;
 for(const match of file.matchAll(/\/ObjStm\b[\s\S]{0,600}?\bstream\r?\n/g)){
  const start=match.index+match[0].length,end=file.indexOf('endstream',start);
  let content:Buffer;
  try{content=inflateSync(data.subarray(start,end<0?undefined:end),{maxOutputLength:left})}
  // Unreadable or oversized: the check cannot conclude.
  catch{return true}
  left-=content.length;
  if(left<=0||active.test(names(content.toString('latin1'))))return true;
 }
 return false;
}

export function needsFullCheck(kind:MediaAssetKind){return kind==='document'||kind==='panorama'}
export async function demandSafeFile(kind:MediaAssetKind,data:Buffer){
 if(kind==='document'&&activePdf(data))throw new HttpError(400,'Ce PDF contient un programme ou n’a pas pu être contrôlé. Exportez-le à nouveau en PDF simple, puis réessayez.');
 if(kind!=='panorama')return;
 let size:{width?:number;height?:number};
 try{const {default:sharp}=await import('sharp');size=await sharp(data,{limitInputPixels:140_000_000}).metadata()}
 catch{throw new HttpError(400,'Le fichier ne contient pas une image valide.')}
 const {width=0,height=0}=size;
 if(width<2000||Math.abs(width/height-2)>.04)throw new HttpError(400,'Un panorama 360° doit être deux fois plus large que haut, avec au moins 2000 pixels de large.');
}
