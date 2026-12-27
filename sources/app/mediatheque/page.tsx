import Link from '@/components/site-link';
import {FavoritesLink} from '@/components/favorites';
import {getLocale} from '@/lib/i18n/server';
import {translateNode} from '@/lib/i18n/tree';
import {pageMetadata} from '@/lib/seo';
import type {SearchParams} from '@/lib/catalogue-query';
import {featuredEntries,filledTerms,holds,isListing,libraryChoices,libraryParams,recentEntries,shelfEntries,shelves,termImage,termLabel,termUrl} from '@/lib/library';
import {libraryPath} from '@/lib/library-selection';
import {loadLibrary} from './library-data';
import {itemCount,LibraryFilters,LibraryListing,Shelf,Unavailable} from './library-ui';
import './library.css';

export const dynamic='force-dynamic';
type Props={searchParams:Promise<SearchParams>};
export async function generateMetadata({searchParams}:Props){
 const params=await searchParams,filtered=Object.keys(params).some(key=>key!=='lang');
 return pageMetadata('/mediatheque','Médiathèque des métiers et du tourisme en RDC','Guides, vidéos, photos, sons et visites à 360° sur les métiers et les destinations de la RDC, à consulter et télécharger librement.',await getLocale(),{indexable:!filtered});
}

export default async function Page({searchParams}:Props){
 const params=libraryParams(await searchParams),locale=await getLocale(),{entries,terms,unavailable}=await loadLibrary();
 const listing=isListing(params),shared={entries,terms,params,locale},topics=filledTerms(terms,entries,'sujet'),{formats}=libraryChoices(entries);
 const shelf=(id:string,title:string,href:string,items:typeof entries)=>items.length>0&&<Shelf id={id} title={title} href={href} entries={items} terms={terms} locale={locale}/>;
 return translateNode(<main id="main" className="page-main library-page">
  <header className="library-heading"><h1>Médiathèque</h1><p>Explorez les métiers et les destinations de la RDC : à lire, à regarder, à écouter et à télécharger librement.</p></header>
  {unavailable&&!entries.length?<Unavailable/>:<>
   <LibraryFilters {...shared}/>
   {listing?<LibraryListing {...shared}/>:<>
    <div className="library-toolbar"><p>{itemCount(entries.length,locale)}</p><FavoritesLink current={false} view="mosaique"/><Link className="under-link" href={libraryPath+'?vue=mosaique'}>Voir toute la médiathèque</Link></div>
    {formats.length>1&&<ul className="library-topics library-formats" aria-label="Types de fichiers">{formats.map(format=><li key={format.id}><Link href={libraryPath+'?format='+format.id}>{format.label}</Link></li>)}</ul>}
    {shelf('recommandees','Ressources recommandées',libraryPath+'?vue=mosaique',featuredEntries(entries))}
    {shelf('recentes','Ajouts récents',libraryPath+'?vue=mosaique',recentEntries(entries))}
    <section aria-labelledby="library-sections"><h2 id="library-sections" className="library-subtitle">Catégories</h2>
     <ul className="library-sections">{filledTerms(terms,entries,'rubrique',null).map(({term,count})=>{const image=termImage(term,entries),children=filledTerms(terms,entries,'rubrique',term.id);return <li key={term.id}>
      {image&&<img src={image} alt="" loading="lazy" width="600" height="340"/>}
      <h3><Link href={termUrl(term)}>{termLabel(term,locale)}</Link></h3><p className="small">{itemCount(count,locale)}</p>
      {children.length>0&&<ul>{children.map(child=><li key={child.term.id}><Link href={termUrl(child.term)}>{termLabel(child.term,locale)}</Link></li>)}</ul>}
     </li>})}</ul>
    </section>
    {topics.length>0&&<section aria-labelledby="library-topics"><h2 id="library-topics" className="library-subtitle">Sujets</h2>
     <ul className="library-topics">{topics.map(({term,count})=><li key={term.id}><Link href={termUrl(term)}>{termLabel(term,locale)} <span aria-hidden="true">{count}</span></Link></li>)}</ul></section>}
    {shelves(terms,entries).map(({term})=><Shelf key={term.id} id={'rubrique-'+term.id} title={termLabel(term,locale)} href={termUrl(term)} entries={shelfEntries(entries.filter(entry=>holds(entry,term)))} terms={terms} locale={locale}/>)}
   </>}
  </>}
 </main>,locale);
}
