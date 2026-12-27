import {ArrowRight,BookOpen,Headphones,Images,LayoutGrid,List,Play,Rotate3d} from 'lucide-react';
import Link from '@/components/site-link';
import {FavoriteButton,FavoritesLink} from '@/components/favorites';
import {CategoryIcon,Unavailable} from '@/app/ui';
import type {Locale} from '@/lib/i18n/locale';
import {translateNode} from '@/lib/i18n/tree';
import {queryValue,type SearchParams} from '@/lib/catalogue-query';
import {filledTerms,filterLibrary,filterNames,formatLabel,libraryChoices,libraryHref,termLabel,typeLabel,type LibraryEntry} from '@/lib/library';
import {documentDownload,documentLanguages} from '@/lib/library-documents';
import {libraryPath} from '@/lib/library-selection';
import {termTree,type LibraryTerm} from '@/lib/library-terms';

const coverIcons:Partial<Record<LibraryEntry['type'],typeof Play>>={video:Play,video360:Rotate3d,panorama:Rotate3d,galerie:Images,audio:Headphones};
export const itemCount=(count:number,locale:Locale)=>count+' '+(locale==='en'?(count===1?'item':'items'):(count===1?'contenu':'contenus'));

export function LibraryCover({entry,size=36}:{entry:Pick<LibraryEntry,'image'|'type'|'rubriques'>;size?:number}){
 const Icon=coverIcons[entry.type]??BookOpen;
 return <div className={'library-cover'+(entry.image?'':' no-photo')}>{entry.image?<img src={entry.image} alt="" loading="lazy" width="600" height="420"/>
  :entry.type==='fiche'?<CategoryIcon category={entry.rubriques.at(-1)??''} size={size}/>:<Icon size={size} aria-hidden="true"/>}</div>;
}

export function LibraryItems({items,terms,locale,view='mosaique',shelf=false}:{items:LibraryEntry[];terms:LibraryTerm[];locale:Locale;view?:'liste'|'mosaique';shelf?:boolean}){
 return translateNode(<ul className={'library-items '+(shelf?'is-grid is-shelf':view==='liste'?'is-list':'is-grid')}>{items.map(entry=>{
  const section=terms.find(term=>term.id===entry.rubriques.at(-1)),written=entry.document?entry.language:undefined;
  return <li key={entry.key}>
   {view!=='liste'&&<LibraryCover entry={entry}/>}
   <div className="library-text">
    <p className="library-kind"><span>{entry.type==='fiche'?section?termLabel(section,locale):'Fiche':typeLabel(entry.type)}</span>{entry.formats.map(format=><span className="library-format" key={format}>{formatLabel(format)}</span>)}
     {entry.document&&entry.language!==locale&&<span className="library-format">{documentLanguages[entry.language]}</span>}</p>
    <h3><Link href={entry.href} lang={written}>{entry.title}</Link></h3><p lang={written}>{entry.summary}</p>
   </div>
   <div className="library-actions">
    {entry.fiche?<><Link href={libraryPath+'/'+entry.fiche.slug}>Version légère</Link>{entry.fiche.attachments?.map(file=><a key={file.assetId} href={file.url} target="_blank" rel="noreferrer">PDF</a>)}</>
     :entry.document?.file&&<a href={documentDownload(entry.document.slug)} rel="nofollow">Télécharger<span className="sr-only"> : {entry.title}</span></a>}
    <FavoriteButton slug={entry.key} title={entry.title} compact/>
   </div>
  </li>})}</ul>,locale);
}

type ListingProps={entries:LibraryEntry[];terms:LibraryTerm[];params:SearchParams;locale:Locale;base?:string;/** The section or topic whose page this is. */scope?:LibraryTerm};
export function LibraryFilters({entries,terms,params,locale,base=libraryPath,scope}:ListingProps){
 const {formats,types,languages}=libraryChoices(entries),choice=(name:string)=>queryValue(params,name);
 const sections=scope?.kind==='rubrique'?[]:termTree(terms,'rubrique').filter(({term})=>filledTerms([term],entries,'rubrique').length);
 const topics=scope?.kind==='sujet'?[]:filledTerms(terms,entries,'sujet');
 return translateNode(<form className="public-filters library-filters" method="get" action={base} role="search" aria-label="Rechercher dans la médiathèque">
  <input type="hidden" name="lang" value={locale}/>{choice('vue')&&<input type="hidden" name="vue" value={choice('vue')}/>}
  {typeof params.selection==='string'&&<input type="hidden" name="selection" value={choice('selection')}/>}
  <label>Rechercher<input name="q" defaultValue={choice('q')} maxLength={200} placeholder="Un métier, un lieu, une compétence…"/></label>
  {sections.length>1&&<label>Catégorie<select name="rubrique" defaultValue={choice('rubrique')}><option value="">Toutes les catégories</option>{sections.map(({term,depth})=><option key={term.id} value={term.slug}>{'\u00a0\u00a0\u00a0'.repeat(depth)+termLabel(term,locale)}</option>)}</select></label>}
  {topics.length>1&&<label>Sujet<select name="sujet" defaultValue={choice('sujet')}><option value="">Tous les sujets</option>{topics.map(({term})=><option key={term.id} value={term.slug}>{termLabel(term,locale)}</option>)}</select></label>}
  {types.length>1&&<label>Type<select name="type" defaultValue={choice('type')}><option value="">Tous les types</option>{types.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>}
  {formats.length>1&&<label>Format<select name="format" defaultValue={choice('format')}><option value="">Tous les formats</option>{formats.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>}
  {languages.length>1&&<label>Langue<select name="langue" defaultValue={choice('langue')}><option value="">Toutes les langues</option>{languages.map(id=><option key={id} value={id}>{documentLanguages[id]}</option>)}</select></label>}
  <div className="filter-actions"><button className="btn dark" type="submit">Filtrer</button><Link className="under-link" href={base}>Réinitialiser</Link></div>
 </form>,locale);
}

export function LibraryListing({entries,terms,params,locale,base=libraryPath}:ListingProps){
 const result=filterLibrary(entries,terms,params),list=result.view==='liste';
 const empty=result.selecting&&filterNames.every(name=>!queryValue(params,name));
 return translateNode(<>
  <div className="library-toolbar">
   <p role="status">{itemCount(result.total,locale)}</p>
   <FavoritesLink current={result.selecting} view={result.view}/>
   <nav className="library-views" aria-label="Affichage">
    <Link href={libraryHref(params,{vue:'mosaique'},base)} aria-current={list?undefined:'true'}><LayoutGrid size={18} aria-hidden="true"/><span>Mosaïque</span></Link>
    <Link href={libraryHref(params,{vue:'liste'},base)} aria-current={list?'true':undefined}><List size={18} aria-hidden="true"/><span>Liste</span></Link>
   </nav>
  </div>
  {result.total?<LibraryItems items={result.items} terms={terms} locale={locale} view={result.view}/>
   :<div className="notice">{empty?<><h2>Aucun favori pour le moment</h2><p>Utilisez le marque-page d’une fiche ou d’une ressource pour la retrouver ici. Vos favoris restent sur cet appareil.</p><Link className="under-link" href={libraryPath}>Voir la médiathèque</Link></>
    :<><h2>Aucun résultat</h2><p>Essayez un autre mot-clé ou élargissez les filtres.</p></>}</div>}
  {result.pages>1&&<nav className="pagination" aria-label="Pagination">{result.page>1&&<Link className="btn dark" href={libraryHref(params,{page:String(result.page-1)},base)}>Précédent</Link>}<span>Page {result.page} / {result.pages}</span>{result.page<result.pages&&<Link className="btn dark" href={libraryHref(params,{page:String(result.page+1)},base)}>Suivant</Link>}</nav>}
 </>,locale);
}

export function LibraryTrail({items,current,locale}:{items:{label:string;href:string}[];current:string;locale:Locale}){
 return translateNode(<nav className="library-trail" aria-label="Fil d’Ariane"><ol><li><Link href={libraryPath}>Médiathèque</Link></li>{items.map(item=><li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}<li aria-current="page">{current}</li></ol></nav>,locale);
}
export function Shelf({id,title,href,entries,terms,locale}:{id:string;title:string;href:string;entries:LibraryEntry[];terms:LibraryTerm[];locale:Locale}){
 return translateNode(<section className="library-shelf" aria-labelledby={'rayon-'+id}>
  <div className="library-shelf-head"><h2 id={'rayon-'+id}>{title}</h2><Link className="under-link" href={href}>Tout voir<span className="sr-only"> : {title}</span> <ArrowRight size={16} aria-hidden="true"/></Link></div>
  <LibraryItems items={entries} terms={terms} locale={locale} shelf/>
 </section>,locale);
}
export {Unavailable};
