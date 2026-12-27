import {notFound} from 'next/navigation';
import Link from '@/components/site-link';
import {getLocale} from '@/lib/i18n/server';
import type {Locale} from '@/lib/i18n/locale';
import {translateNode} from '@/lib/i18n/tree';
import {pageMetadata} from '@/lib/seo';
import type {SearchParams} from '@/lib/catalogue-query';
import {filledTerms,holds,termLabel,termUrl} from '@/lib/library';
import {termPath,type LibraryTerm,type TermKind} from '@/lib/library-terms';
import {loadLibrary} from './library-data';
import {LibraryFilters,LibraryListing,LibraryTrail,Unavailable} from './library-ui';
import './library.css';

export type TermPageProps={params:Promise<{slug:string}>;searchParams:Promise<SearchParams>};
async function find(kind:TermKind,slug:string){
 const library=await loadLibrary();
 return {...library,term:library.terms.find(term=>term.kind===kind&&term.slug===slug)};
}
function introduction(term:LibraryTerm,label:string,locale:Locale){
 if(locale==='fr'&&term.description)return term.description;
 return locale==='en'?`Guides, videos and documents from the VISUA media library about: ${label}.`:`Les fiches, les vidéos et les documents de la médiathèque VISUA : ${label}.`;
}
export async function termMetadata(kind:TermKind,{params,searchParams}:TermPageProps){
 const [{slug},query,locale]=await Promise.all([params,searchParams,getLocale()]),{term,entries}=await find(kind,slug);
 if(!term)return {title:'Page introuvable',robots:{index:false,follow:false}};
 const label=termLabel(term,locale),inside=entries.filter(entry=>holds(entry,term));
 // Without documents, a section repeats a page of the catalogue, which is the one to index.
 const own=kind==='sujet'?inside.length>0:inside.some(entry=>entry.document);
 return pageMetadata(termUrl(term),(locale==='en'?'Media library: ':'Médiathèque : ')+label,introduction(term,label,locale),locale,{indexable:own&&Object.keys(query).every(key=>key==='lang')});
}
export async function TermPage(kind:TermKind,{params,searchParams}:TermPageProps){
 const [{slug},query,locale]=await Promise.all([params,searchParams,getLocale()]),{term,entries,terms,unavailable}=await find(kind,slug);
 if(!term)notFound();
 const label=termLabel(term,locale),inside=entries.filter(entry=>holds(entry,term)),children=kind==='rubrique'?filledTerms(terms,inside,'rubrique',term.id):[];
 const shared={entries:inside,terms,params:query,locale,base:termUrl(term),scope:term};
 return translateNode(<main id="main" className="page-main library-page">
  <LibraryTrail items={termPath(terms,term.id).slice(0,-1).map(item=>({label:termLabel(item,locale),href:termUrl(item)}))} current={label} locale={locale}/>
  <header className="library-heading"><h1>{label}</h1><p>{introduction(term,label,locale)}</p></header>
  {children.length>0&&<ul className="library-topics" aria-label="Sous-catégories">{children.map(child=><li key={child.term.id}><Link href={termUrl(child.term)}>{termLabel(child.term,locale)} <span aria-hidden="true">{child.count}</span></Link></li>)}</ul>}
  {unavailable&&!inside.length?<Unavailable/>:<><LibraryFilters {...shared}/><LibraryListing {...shared}/></>}
 </main>,locale);
}
