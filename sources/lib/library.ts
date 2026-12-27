import type {Experience} from './models';
import {domainOf,searchText} from './catalogue-metadata';
import {categoryOf} from './catalogue-groups';
import {contentCategories} from './content-categories';
import {queryValue,type SearchParams} from './catalogue-query';
import {libraryPath,parseSelection} from './library-selection';
import {documentCover,documentType,documentTypes,documentUrl,type DocumentLanguage,type LibraryDocument} from './library-documents';
import {careerHeroes,territoryHeroes} from './section-heroes';
import {childTerms,defaultSubjects,sortTerms,termPath,type LibraryTerm,type TermKind} from './library-terms';
import {t} from './i18n/text';
import type {Locale} from './i18n/locale';

const pageSize=24;
/** A catalogue entry or a document, seen the same way by the library. */
export type LibraryEntry={
 key:string;href:string;title:string;summary:string;image:string;type:'fiche'|LibraryDocument['type'];
 formats:string[];language:DocumentLanguage;/** From the top section to the most precise one. */rubriques:string[];subjects:string[];
 fiche?:Experience;document?:LibraryDocument;/** Careers and destinations the resource is about. */linked:Experience[];
};

const formats=[{id:'texte',label:'Texte'},{id:'video',label:'Vidéo'},{id:'360',label:'360°'},{id:'pdf',label:'PDF'},{id:'audio',label:'Audio'},{id:'photo',label:'Photos'}];
const types=[{id:'fiche',label:'Fiche',plural:'Fiches'},...documentTypes];
export const formatLabel=(id:string)=>formats.find(format=>format.id===id)?.label??id;
export const typeLabel=(id:string)=>types.find(type=>type.id===id)?.label??id;

/** An entry without a chosen section follows its category, then its domain. */
export function rubriqueOf(e:Experience){
 const category=categoryOf(e);
 return e.rubrique||(contentCategories.some(item=>item.id===category)?category:e.kind==='metier'?domainOf(e):e.kind==='destination'?'territoires':e.kind==='projet'?'projets':'visites-360');
}
export function subjectsOf(e:Experience){return e.subjects??defaultSubjects(categoryOf(e))}

export function libraryEntries(fiches:Experience[],documents:LibraryDocument[],terms:LibraryTerm[]):LibraryEntry[]{
 const path=(id:string)=>termPath(terms,id).map(term=>term.id),byId=new Map(fiches.map(fiche=>[fiche.id,fiche]));
 return [
  ...documents.map(document=>({
   // Two hyphens cannot appear in the address of a catalogue entry: favourites never mix them up.
   key:'doc--'+document.slug,href:documentUrl(document.slug),title:document.title,summary:document.summary,image:documentCover(document),type:document.type,
   formats:[documentType(document.type).format],language:document.language,rubriques:path(document.rubrique),subjects:document.subjects,document,linked:document.fiches.flatMap(id=>byId.get(id)??[]),
  })),
  ...fiches.map(e=>({
   key:e.slug,href:'/experiences/'+e.slug,title:e.title,summary:e.description,image:e.image,type:'fiche' as const,
   formats:['texte',...(e.format==='video'?['video']:e.format==='text'?[]:['360']),...(e.attachments?.length?['pdf']:[])],
   language:'fr' as const,rubriques:path(rubriqueOf(e)),subjects:subjectsOf(e),fiche:e,linked:[],
  })),
 ];
}

export function termLabel(term:LibraryTerm,locale:Locale){return locale==='en'?term.labelEn||t(term.label,'en'):term.label}
export function termUrl(term:LibraryTerm){return libraryPath+(term.kind==='rubrique'?'/categories/':'/sujets/')+term.slug}
export const holds=(entry:LibraryEntry,term:LibraryTerm)=>(term.kind==='rubrique'?entry.rubriques:entry.subjects).includes(term.id);
/** Hiding a section also hides everything below it. Its contents stay available through the search. */
export function visibleTerms(terms:LibraryTerm[]){return terms.filter(term=>termPath(terms,term.id).every(item=>!item.hidden))}
export type TermCount={term:LibraryTerm;count:number};
/** Only terms that lead to something are offered. */
export function filledTerms(terms:LibraryTerm[],entries:LibraryEntry[],kind:TermKind,parentId?:string|null):TermCount[]{
 const list=parentId===undefined?sortTerms(terms.filter(term=>term.kind===kind)):childTerms(terms,kind,parentId);
 return list.map(term=>({term,count:entries.filter(entry=>holds(entry,term)).length})).filter(item=>item.count>0);
}
/** One shelf per section, except when a section only groups others (« Métiers » gives « Mines », « Agriculture »…). */
export function shelves(terms:LibraryTerm[],entries:LibraryEntry[]):TermCount[]{
 return filledTerms(terms,entries,'rubrique',null).flatMap(item=>{
  const children=filledTerms(terms,entries,'rubrique',item.term.id);
  return children.some(child=>terms.some(term=>term.parentId===child.term.id))?children:[item];
 });
}
/** Entries with a picture open the shelf. */
export function shelfEntries(entries:LibraryEntry[],limit=4){return [...entries.filter(entry=>entry.image),...entries.filter(entry=>!entry.image)].slice(0,limit)}

/** The picture of a category: the chosen one, a photo already used by the site for it, or the one of something it contains. */
export function termImage(term:LibraryTerm,entries:LibraryEntry[]){
 return term.image||(term.id==='metiers'?careerHeroes.agriculture:careerHeroes[term.id]??territoryHeroes[term.id])?.image||entries.find(entry=>entry.image&&holds(entry,term))?.image||'';
}
const byDate=(a:LibraryEntry,b:LibraryEntry)=>b.document!.publishedAt!.localeCompare(a.document!.publishedAt!);
export function recentEntries(entries:LibraryEntry[],limit=4){return entries.filter(entry=>entry.document?.publishedAt).sort(byDate).slice(0,limit)}
export function featuredEntries(entries:LibraryEntry[],limit=4){return entries.filter(entry=>entry.document?.featured&&entry.document.publishedAt).sort(byDate).slice(0,limit)}
/** Resources about a career or a destination: the ones linked to it, then the ones filed in the same category. */
export function resourcesFor(entries:LibraryEntry[],fiche:Experience,limit=4){
 const own=entries.find(entry=>entry.fiche?.id===fiche.id)?.rubriques.at(-1)??rubriqueOf(fiche);
 const resources=entries.filter(entry=>entry.document),linked=resources.filter(entry=>entry.linked.some(item=>item.id===fiche.id));
 return [...linked,...resources.filter(entry=>!linked.includes(entry)&&entry.rubriques.at(-1)===own)].slice(0,limit);
}
/** Common careers or destinations count most, then topics and keywords, then the category. */
export function similarEntries(entries:LibraryEntry[],entry:LibraryEntry,limit=4){
 const shared=(a:string[],b:string[])=>a.filter(item=>b.includes(item)).length,ids=(item:LibraryEntry)=>item.linked.map(fiche=>fiche.id);
 return entries.filter(item=>item!==entry).map(item=>({item,score:
  5*(shared(ids(entry),item.fiche?[item.fiche.id]:ids(item)))+2*shared(entry.subjects,item.subjects)+2*shared(entry.document?.keywords??[],item.document?.keywords??[])
  +(item.rubriques.at(-1)===entry.rubriques.at(-1)?3:item.rubriques[0]===entry.rubriques[0]?1:0)}))
  .filter(({item,score})=>score>=(item.document?1:2)).sort((a,b)=>b.score-a.score||Number(Boolean(b.item.document))-Number(Boolean(a.item.document))).slice(0,limit).map(({item})=>item);
}

export const filterNames=['q','rubrique','sujet','type','format','langue'] as const;
/** Addresses shared before sections existed used « theme ». */
export function libraryParams(params:SearchParams):SearchParams{
 const theme=queryValue(params,'theme');
 return theme&&!queryValue(params,'rubrique')?{...params,theme:undefined,rubrique:theme==='destinations'?'territoires':theme}:params;
}
export function isListing(params:SearchParams){return [...filterNames,'selection','vue','page'].some(name=>params[name]!==undefined)}

export function libraryChoices(entries:LibraryEntry[]){
 return {formats:formats.filter(format=>entries.some(entry=>entry.formats.includes(format.id))),
  types:types.filter(type=>entries.some(entry=>entry.type===type.id)),
  languages:[...new Set(entries.map(entry=>entry.language))]};
}
const fold=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function entryText(entry:LibraryEntry,terms:LibraryTerm[]){
 const filed=terms.filter(term=>holds(entry,term)).flatMap(term=>[term.label,termLabel(term,'en')]),{document}=entry;
 return (entry.fiche?searchText(entry.fiche):'')+' '+fold([entry.title,entry.summary,...(document?[document.author,...document.keywords,document.body]:[]),...entry.linked.flatMap(fiche=>[fiche.title,t(fiche.title,'en'),fiche.location]),...filed].join(' '));
}
const contains=(text:string,words:string[])=>words.every(word=>text.includes(word));
const titled=(entry:LibraryEntry,words:string[])=>contains(fold(entry.title+' '+t(entry.title,'en')),words);
export function filterLibrary(entries:LibraryEntry[],terms:LibraryTerm[],params:SearchParams){
 const words=fold(queryValue(params,'q').slice(0,200)).split(/\s+/).filter(Boolean);
 // A choice that no longer exists finds nothing, rather than silently showing everything.
 const term=(kind:TermKind,name:string)=>{const slug=queryValue(params,name);return slug?terms.find(item=>item.kind===kind&&item.slug===slug)??null:undefined};
 const wanted=[term('rubrique','rubrique'),term('sujet','sujet')],type=queryValue(params,'type'),format=queryValue(params,'format'),language=queryValue(params,'langue');
 const selecting=typeof params.selection==='string',selection=new Set(parseSelection(queryValue(params,'selection')));
 const matching=entries.filter(entry=>(!selecting||selection.has(entry.key))&&wanted.every(item=>item===undefined||item!==null&&holds(entry,item))
  &&(!type||entry.type===type)&&(!format||entry.formats.includes(format))&&(!language||entry.language===language)&&(!words.length||contains(entryText(entry,terms),words)));
 // Titles that answer the search come first; the others keep their order.
 const found=words.length?[...matching.filter(entry=>titled(entry,words)),...matching.filter(entry=>!titled(entry,words))]:matching;
 const pages=Math.max(1,Math.ceil(found.length/pageSize)),requested=Number(queryValue(params,'page')||1);
 const page=Number.isSafeInteger(requested)&&requested>0?Math.min(requested,pages):1;
 return {items:found.slice((page-1)*pageSize,page*pageSize),total:found.length,page,pages,selecting,
  view:queryValue(params,'vue')==='liste'?'liste' as const:'mosaique' as const};
}
/** Keeps the current search while changing one part of it. */
export function libraryHref(params:SearchParams,changes:Record<string,string>,base:string=libraryPath){
 const query=new URLSearchParams();
 for(const key of [...filterNames,'selection','vue','page']){
  const value=changes[key]??queryValue(params,key);
  if(value||key==='selection'&&typeof params.selection==='string')query.set(key,value);
 }
 return base+(query.size?'?'+query:'');
}
