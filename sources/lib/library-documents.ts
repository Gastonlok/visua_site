import type {MediaAssetKind} from './media-assets';

/** « file » is the kind of the main file. A gallery has photos instead. */
export const documentTypes=[
 {id:'video',label:'Vidéo',plural:'Vidéos',file:'video',format:'video'},
 {id:'video360',label:'Vidéo 360°',plural:'Vidéos 360°',file:'video',format:'360'},
 {id:'panorama',label:'Panorama 360°',plural:'Panoramas 360°',file:'panorama',format:'360'},
 {id:'galerie',label:'Galerie photo',plural:'Galeries photo',file:null,format:'photo'},
 {id:'audio',label:'Audio',plural:'Audios',file:'audio',format:'audio'},
 {id:'guide',label:'Guide',plural:'Guides',file:'document',format:'pdf'},
 {id:'brochure',label:'Brochure',plural:'Brochures',file:'document',format:'pdf'},
 {id:'livre',label:'Livre',plural:'Livres',file:'document',format:'pdf'},
 {id:'rapport',label:'Rapport',plural:'Rapports',file:'document',format:'pdf'},
] as const satisfies {id:string;label:string;plural:string;file:MediaAssetKind|null;format:string}[];
export type DocumentType=typeof documentTypes[number]['id'];
export function documentType(id:DocumentType){return documentTypes.find(type=>type.id===id)!}
/** The type given to a file nobody has classified yet. */
export const defaultTypes:Record<MediaAssetKind,DocumentType>={video:'video',audio:'audio',panorama:'panorama',document:'guide'};
export const documentLanguages={fr:'Français',en:'Anglais',ln:'Lingala',sw:'Swahili',kg:'Kikongo',lua:'Tshiluba'} as const;
export type DocumentLanguage=keyof typeof documentLanguages;
export const maxPhotos=60;
export type DocumentFile={id:string;name:string;kind:MediaAssetKind;mimeType:string;byteSize:number};
export type Photo={url:string;caption:string};
export type DocumentState='draft'|'published'|'archived';
export type LibraryDocument={id:string;slug:string;type:DocumentType;title:string;summary:string;body:string;language:DocumentLanguage;author:string;credit:string;year:number|null;
 image:string;file:DocumentFile|null;photos:Photo[];rubrique:string;subjects:string[];keywords:string[];/** Careers and destinations of the catalogue. */fiches:string[];
 featured:boolean;rightsConfirmed:boolean;publishedAt:string|null;archivedAt:string|null;updatedAt:string;version:number};
export type DocumentStats={views:number;downloads:number;recentViews:number;recentDownloads:number};
export function documentState(document:Pick<LibraryDocument,'publishedAt'|'archivedAt'>):DocumentState{return document.publishedAt?'published':document.archivedAt?'archived':'draft'}
export function documentUrl(slug:string){return '/mediatheque/ressources/'+slug}
/** Counts the download, then gives the file. */
export function documentDownload(slug:string,photo?:string){return '/mediatheque/telecharger/'+slug+(photo?'?photo='+photo.split('/').pop():'')}
export function documentCover(document:Pick<LibraryDocument,'image'|'photos'>){return document.image||document.photos[0]?.url||''}
