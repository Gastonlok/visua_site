import type {Experience} from './models';
import {domainOf,domains,searchText} from './catalogue-metadata';
import {queryValue,type SearchParams} from './catalogue-query';
import {libraryPath,parseSelection} from './library-selection';

const pageSize=24;

const formats=[
 {id:'texte',label:'Texte',matches:()=>true},
 {id:'video',label:'Vidéo',matches:(e:Experience)=>e.format==='video'},
 {id:'360',label:'360°',matches:(e:Experience)=>e.format==='panorama'||e.format==='video360'},
 {id:'pdf',label:'PDF',matches:(e:Experience)=>!!e.attachments?.length},
];
const themes=[
 {id:'metiers',label:'Tous les métiers',matches:(e:Experience)=>e.kind==='metier'},
 ...domains.map(domain=>({id:domain.id as string,label:'Métiers : '+domain.label,matches:(e:Experience)=>domainOf(e)===domain.id})),
 {id:'destinations',label:'Le tourisme',matches:(e:Experience)=>e.kind==='destination'},
];

export function formatsOf(e:Experience){return formats.filter(format=>format.matches(e))}
/** Only choices that lead to at least one item are offered. */
export function libraryChoices(items:Experience[]){
 return {formats:formats.filter(f=>items.some(f.matches)),themes:themes.filter(theme=>items.some(theme.matches))};
}
export function filterLibrary(items:Experience[],params:SearchParams){
 const query=queryValue(params,'q').slice(0,200).trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const theme=themes.find(item=>item.id===queryValue(params,'theme')),format=formats.find(item=>item.id===queryValue(params,'format'));
 const selecting=typeof params.selection==='string',selection=new Set(parseSelection(queryValue(params,'selection')));
 const found=items.filter(e=>(!selecting||selection.has(e.slug))&&(!query||searchText(e).includes(query))&&(!theme||theme.matches(e))&&(!format||format.matches(e)));
 const pages=Math.max(1,Math.ceil(found.length/pageSize)),requested=Number(queryValue(params,'page')||1);
 const page=Number.isSafeInteger(requested)&&requested>0?Math.min(requested,pages):1;
 return {items:found.slice((page-1)*pageSize,page*pageSize),total:found.length,page,pages,selecting,
  view:queryValue(params,'vue')==='liste'?'liste' as const:'mosaique' as const};
}
/** Keeps the current search while changing one part of it. */
export function libraryHref(params:SearchParams,changes:Record<string,string>){
 const query=new URLSearchParams();
 for(const key of ['q','theme','format','selection','vue','page']){
  const value=changes[key]??queryValue(params,key);
  if(value||key==='selection'&&typeof params.selection==='string')query.set(key,value);
 }
 return libraryPath+(query.size?'?'+query:'');
}
