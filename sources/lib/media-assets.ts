export const MEDIA_CHUNK_BYTES=2_000_000;

export type MediaAssetKind='video'|'document'|'audio'|'panorama';
export type MediaAsset={
 id:string;
 name:string;
 kind:MediaAssetKind;
 mimeType:string;
 byteSize:number;
 category:string;
 url:string;
 previewUrl:string;
 createdAt:string;
 canDelete?:boolean;createdBy:string|null;
};
/** In bytes. Set on the server, see lib/media-limits.ts. */
export type MediaLimits=Record<MediaAssetKind,number>;
export const kindLabels:Record<MediaAssetKind,string>={video:'Vidéo',document:'PDF',audio:'Audio',panorama:'Panorama 360°'};

/** A name whose extension does not match its content is refused. */
const mediaTypes:Record<string,{kind:MediaAssetKind;extensions:string[]}>={
 'video/mp4':{kind:'video',extensions:['mp4','m4v']},
 'video/webm':{kind:'video',extensions:['webm']},
 'application/pdf':{kind:'document',extensions:['pdf']},
 'audio/mpeg':{kind:'audio',extensions:['mp3']},
 'audio/mp4':{kind:'audio',extensions:['m4a']},
 'audio/ogg':{kind:'audio',extensions:['ogg','oga','opus']},
 'audio/wav':{kind:'audio',extensions:['wav']},
 'image/jpeg':{kind:'panorama',extensions:['jpg','jpeg']},
 'image/png':{kind:'panorama',extensions:['png']},
 'image/webp':{kind:'panorama',extensions:['webp']},
};
const extension=(name:string)=>/\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase()??'';
/** Browsers disagree on some types (« audio/x-m4a »…): the extension decides, then the content is checked. */
export function mimeFromName(name:string){return Object.entries(mediaTypes).find(([,type])=>type.extensions.includes(extension(name)))?.[0]}
export function mediaType(mimeType:string,name:string){
 const type=mediaTypes[mimeType.toLowerCase()];
 return type?.extensions.includes(extension(name))?type:undefined;
}
export function acceptFiles(...kinds:MediaAssetKind[]){
 return Object.entries(mediaTypes).filter(([,type])=>kinds.includes(type.kind)).flatMap(([mime,type])=>[mime,...type.extensions.map(name=>'.'+name)]).join(',');
}
export function mediaAssetUrl(id:string){return '/media-files/'+id}
/** The 360° player needs CORS. A copy first cached without it would be refused, so every public player asks for it. */
export function mediaCrossOrigin(url:string){return url.startsWith('/media-files/')?'anonymous' as const:undefined}
export function formatBytes(size:number){
 if(size>=1_000_000)return (size/1_000_000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Mo';
 return Math.max(1,Math.ceil(size/1000)).toLocaleString('fr-FR')+' Ko';
}
