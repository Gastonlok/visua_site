import type {Locale} from '@/lib/i18n/locale';
import {translateNode} from '@/lib/i18n/tree';
import {resourcesFor} from '@/lib/library';
import {libraryPath} from '@/lib/library-selection';
import type {Experience} from '@/lib/models';
import {loadLibrary} from './library-data';
import {LibraryItems} from './library-ui';
import {ArrowRight} from 'lucide-react';
import Link from '@/components/site-link';
import './library.css';

type Entries=Awaited<ReturnType<typeof loadLibrary>>['entries'];
/** Resources of the media library on another page of the site. Nothing is shown while there is none. */
async function block(title:string,href:string,locale:Locale,pick:(entries:Entries)=>Entries){
 const {entries,terms}=await loadLibrary(),items=pick(entries);
 if(!items.length)return null;
 return translateNode(<section className="library-shelf resources-block" aria-labelledby="resources-title">
  <div className="library-shelf-head"><h2 id="resources-title">{title}</h2><Link className="under-link" href={href}>Voir la médiathèque <ArrowRight size={16} aria-hidden="true"/></Link></div>
  <LibraryItems items={items} terms={terms} locale={locale} shelf/>
 </section>,locale);
}
export function ficheResources(fiche:Experience,locale:Locale){
 return block('Ressources à consulter',libraryPath,locale,entries=>resourcesFor(entries,fiche));
}
/** « filter » is the field or the kind of place being looked at, whose id is also the one of a category. */
export function sectionResources(kind:'metier'|'destination',filter:string,locale:Locale){
 const root=kind==='metier'?'metiers':'territoires',wanted=filter&&filter!=='all'?filter:root;
 return block(kind==='metier'?'Ressources sur les métiers':'Ressources sur le tourisme',libraryPath+'/categories/'+root,locale,
  entries=>entries.filter(entry=>entry.document&&(entry.rubriques.includes(wanted)||wanted===root&&(entry.linked.some(fiche=>fiche.kind===kind)||kind==='destination'&&entry.rubriques.includes('tourisme')))).slice(0,4));
}
