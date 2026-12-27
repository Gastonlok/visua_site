import type { Metadata } from 'next';
import { siteUrl,isPublic } from './config';
import { publicPaths } from './settings';
import type { Experience } from './models';
import {questionCopy,questionUrl,type Question} from './questions';
import {documentLanguages,documentUrl,type LibraryDocument} from './library-documents';
import {mediaAssetUrl} from './media-assets';
import { t } from './i18n/text';
import type { Locale } from './i18n/locale';
const brand='VISUA';
type PageOptions={indexable?:boolean;translated?:boolean;image?:string;imageAlt?:string};

export function pageUrls(path:string){
 const url=new URL(path,siteUrl());
 url.searchParams.delete('lang');
 const fr=url.href;
 url.searchParams.set('lang','en');
 return {fr,en:url.href,'x-default':fr};
}

export function pageMetadata(path:string,title:string,description:string,locale:Locale='fr',options:PageOptions={}):Metadata{
 const urls=pageUrls(path);
 const canonical=options.translated===false?urls.fr:urls[locale];
 const privatePage=/^\/(api|admin|dashboard|connexion|inscription)(\/|$)/.test(path);
 const indexable=isPublic()&&!privatePage&&options.indexable!==false;
 const name=t(title,locale),summary=t(description,locale);
 const image=new URL(options.image||'/images/hero-motion-1440.webp',siteUrl()).href;
 const alt=options.imageAlt?t(options.imageAlt,locale):name;
 return {
  title:name,description:summary,
  alternates:privatePage||options.indexable===false?null:{canonical,languages:options.translated===false?undefined:urls},
  robots:{index:indexable,follow:!privatePage,...(indexable?{'max-image-preview':'large' as const}:{})},
  openGraph:{type:'website',url:canonical,title:name,description:summary,locale:locale==='en'?'en_GB':'fr_CD',siteName:brand,images:[{url:image,alt}]},
  twitter:{card:'summary_large_image',title:name,description:summary,images:[{url:image,alt}]},
 };
}

export function websiteJsonLd(){
 const url=pageUrls('/').fr;
 return {'@context':'https://schema.org','@type':'WebSite','@id':url+'#website',name:brand,url,
  inLanguage:['fr','en'],publisher:{'@type':'Organization','@id':url+'#organization',name:brand,url,
   logo:new URL('/images/visua-logo-officiel.png',siteUrl()).href}};
}

export function hasEnglishVersion(e:Experience){
 return t(e.body,'en')!==e.body;
}

export function ficheJsonLd(e:Experience,locale:Locale='fr'){
 const url=pageUrls('/experiences/'+e.slug)[locale];
 const section=e.kind==='metier'?'/metiers':e.kind==='destination'?'/destinations':'/catalogue';
 const label=e.kind==='metier'?'Les métiers':e.kind==='destination'?'Le tourisme':'Catalogue';
 const trail=[
  {name:locale==='fr'?'Accueil':'Home',item:pageUrls('/')[locale]},
  {name:t(label,locale),item:pageUrls(section)[locale]},
  {name:t(e.title,locale),item:url},
 ];
 return {'@context':'https://schema.org','@type':'Article',headline:t(e.title,locale),description:t(e.description,locale),
  url,inLanguage:locale,dateModified:e.updatedAt,
  mainEntityOfPage:{'@type':'WebPage','@id':url,breadcrumb:{'@type':'BreadcrumbList',
   itemListElement:trail.map((entry,i)=>({'@type':'ListItem',position:i+1,...entry}))}},
  ...(e.image?{image:new URL(e.image,siteUrl()).href}:{}),
  publisher:{'@type':'Organization','@id':pageUrls('/').fr+'#organization',name:brand}};
}
export function questionJsonLd(question:Question,locale:Locale='fr'){
 const copy=questionCopy(question,locale),url=pageUrls(questionUrl(question.slug))[locale];
 return {'@context':'https://schema.org','@type':'Article',headline:copy.title,description:copy.answer,url,mainEntityOfPage:url,
  inLanguage:locale,dateModified:question.checked,image:new URL(question.image,siteUrl()).href,
  publisher:{'@type':'Organization','@id':pageUrls('/').fr+'#organization',name:brand}};
}
const resourceTypes:Partial<Record<LibraryDocument['type'],string>>={video:'VideoObject',video360:'VideoObject',audio:'AudioObject',galerie:'ImageGallery',panorama:'ImageObject',livre:'Book',rapport:'Report'};
export function resourceJsonLd(document:LibraryDocument,cover:string){
 const url=pageUrls(documentUrl(document.slug)).fr,absolute=(path:string)=>new URL(path,siteUrl()).href,media=['video','video360','audio','panorama'].includes(document.type);
 return {'@context':'https://schema.org','@type':resourceTypes[document.type]??'DigitalDocument',name:document.title,description:document.summary,url,
  inLanguage:document.language in documentLanguages?document.language:'fr',datePublished:document.publishedAt,dateModified:document.updatedAt,isAccessibleForFree:true,
  ...(cover?{image:absolute(cover),thumbnailUrl:absolute(cover)}:{}),...(document.author?{author:{'@type':'Organization',name:document.author}}:{}),
  ...(document.keywords.length?{keywords:document.keywords.join(', ')}:{}),...(document.credit?{creditText:document.credit}:{}),
  ...(media&&document.file?{uploadDate:document.publishedAt,contentUrl:absolute(mediaAssetUrl(document.file.id)),encodingFormat:document.file.mimeType}:{}),
  publisher:{'@type':'Organization','@id':pageUrls('/').fr+'#organization',name:brand}};
}
export function safeJsonLd(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')}
export { publicPaths };
