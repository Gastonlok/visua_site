import Link from '@/components/site-link';
import {FavoriteButton,FavoritesLink} from '@/components/favorites';
import {CategoryIcon,Unavailable} from '@/app/ui';
import {LayoutGrid,List} from 'lucide-react';
import {listExperiences} from '@/lib/content';
import {getLocale} from '@/lib/i18n/server';
import {translateNode} from '@/lib/i18n/tree';
import {pageMetadata} from '@/lib/seo';
import {categoryOf} from '@/lib/catalogue-groups';
import {domainLabel} from '@/lib/catalogue-metadata';
import {queryValue,type SearchParams} from '@/lib/catalogue-query';
import {filterLibrary,formatsOf,libraryChoices,libraryHref} from '@/lib/library';
import {libraryPath} from '@/lib/library-selection';
import './library.css';

export const dynamic='force-dynamic';
type Props={searchParams:Promise<SearchParams>};
export async function generateMetadata({searchParams}:Props){
 const params=await searchParams,filtered=Object.keys(params).some(key=>key!=='lang');
 return pageMetadata('/bibliotheque','Bibliothèque des métiers et des territoires','Lisez les fiches VISUA, gardez vos favoris et enregistrez une version légère en PDF pour la consulter sans connexion.',await getLocale(),{indexable:!filtered});
}

export default async function Page({searchParams}:Props){
 const params=await searchParams,locale=await getLocale(),{items,unavailable}=await listExperiences();
 const {formats,themes}=libraryChoices(items),result=filterLibrary(items,params),list=result.view==='liste';
 const empty=result.selecting&&!queryValue(params,'q')&&!queryValue(params,'theme')&&!queryValue(params,'format');
 return translateNode(<main id="main" className="page-main library-page">
  <header className="library-heading"><h1>Bibliothèque</h1><p>Lisez en ligne, gardez vos favoris ou enregistrez une version légère pour plus tard.</p></header>
  <form className="public-filters" method="get" action={libraryPath}>
   <input type="hidden" name="lang" value={locale}/>{list&&<input type="hidden" name="vue" value="liste"/>}
   {result.selecting&&<input type="hidden" name="selection" value={queryValue(params,'selection')}/>}
   <label>Rechercher<input name="q" defaultValue={queryValue(params,'q')} maxLength={200} placeholder="Un métier, un lieu, une compétence…"/></label>
   <label>Thème<select name="theme" defaultValue={queryValue(params,'theme')}><option value="">Tous les thèmes</option>{themes.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
   <label>Format<select name="format" defaultValue={queryValue(params,'format')}><option value="">Tous les formats</option>{formats.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
   <div className="filter-actions"><button className="btn dark" type="submit">Filtrer</button><Link className="under-link" href={libraryPath}>Réinitialiser</Link></div>
  </form>
  {unavailable?<Unavailable/>:<>
   <div className="library-toolbar">
    <p role="status">{result.total} {locale==='en'?(result.total===1?'guide':'guides'):(result.total===1?'fiche':'fiches')}</p>
    <FavoritesLink current={result.selecting} view={result.view}/>
    <nav className="library-views" aria-label="Affichage">
     <Link href={libraryHref(params,{vue:''})} aria-current={list?undefined:'true'}><LayoutGrid size={18} aria-hidden="true"/><span>Mosaïque</span></Link>
     <Link href={libraryHref(params,{vue:'liste'})} aria-current={list?'true':undefined}><List size={18} aria-hidden="true"/><span>Liste</span></Link>
    </nav>
   </div>
   {!result.total?<div className="notice">{empty?<><h2>Aucun favori pour le moment</h2><p>Utilisez le marque-page d’une fiche pour la retrouver ici. Vos favoris restent sur cet appareil.</p><Link className="under-link" href={libraryPath}>Voir toutes les fiches</Link></>:<><h2>Aucun résultat</h2><p>Essayez un autre mot-clé ou élargissez les filtres.</p></>}</div>:
   <ul className={'library-items '+(list?'is-list':'is-grid')}>{result.items.map(e=><li key={e.id}>
    {!list&&<div className={'library-cover'+(e.image?'':' no-photo')}>{e.image?<img src={e.image} alt="" loading="lazy" width="600" height="420"/>:<CategoryIcon category={categoryOf(e)} size={36}/>}</div>}
    <div className="library-text">
     <p className="library-kind"><span>{e.kind==='metier'?domainLabel(e):e.kind==='destination'?'Le tourisme':'Démonstration'}</span>{formatsOf(e).map(format=><span className="library-format" key={format.id}>{format.label}</span>)}</p>
     <h2><Link href={'/experiences/'+e.slug}>{e.title}</Link></h2><p>{e.description}</p>
    </div>
    <div className="library-actions"><Link href={libraryPath+'/'+e.slug}>Version légère</Link>{e.attachments?.map(file=><a key={file.assetId} href={file.url} target="_blank" rel="noreferrer">PDF</a>)}<FavoriteButton slug={e.slug} title={e.title} compact/></div>
   </li>)}</ul>}
   {result.pages>1&&<nav className="pagination" aria-label="Pagination">{result.page>1&&<Link className="btn dark" href={libraryHref(params,{page:String(result.page-1)})}>Précédent</Link>}<span>Page {result.page} / {result.pages}</span>{result.page<result.pages&&<Link className="btn dark" href={libraryHref(params,{page:String(result.page+1)})}>Suivant</Link>}</nav>}
  </>}
 </main>,locale);
}
