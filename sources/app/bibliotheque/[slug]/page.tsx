import {notFound} from 'next/navigation';
import Link from '@/components/site-link';
import {FavoriteButton,PrintButton} from '@/components/favorites';
import {getExperience} from '@/lib/content';
import {getLocale} from '@/lib/i18n/server';
import {translateNode} from '@/lib/i18n/tree';
import {hasEnglishVersion,pageMetadata,pageUrls} from '@/lib/seo';
import {formatBytes} from '@/lib/media-assets';
import {libraryPath} from '@/lib/library-selection';
import '../library.css';

export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>};
// The full page is the one to index; this is a lighter copy to read, print or save.
export async function generateMetadata({params}:Props){
 const {slug}=await params,e=await getExperience(slug);
 if(!e)return {title:'Fiche introuvable',robots:{index:false,follow:false}};
 return pageMetadata(libraryPath+'/'+slug,e.title,e.description,await getLocale(),{indexable:false});
}
export default async function Page({params}:Props){
 const {slug}=await params,e=await getExperience(slug);
 if(!e)notFound();
 const locale=await getLocale(),contentLocale=locale==='en'&&!hasEnglishVersion(e)?'fr':locale;
 return translateNode(<main id="main" className="page-main light-page">
  <nav className="light-actions" aria-label="Actions de la fiche"><Link className="under-link" href={libraryPath}>Retour à la bibliothèque</Link><PrintButton/><FavoriteButton slug={e.slug} title={e.title}/><Link className="under-link" href={'/experiences/'+e.slug}>Fiche complète</Link></nav>
  <article lang={contentLocale}>
   <p className="light-brand">VISUA</p>
   <h1>{e.title}</h1><p className="light-summary">{e.description}</p>
   {e.location&&<p className="light-place">{e.location}</p>}
   {e.body.split(/\n\s*\n|\n/).filter(Boolean).map((text,i)=><p key={i}>{text}</p>)}
   {e.skills.length>0&&<section><h2>{e.kind==='metier'?'Compétences':'Les repères à retenir'}</h2><ul>{e.skills.map(skill=><li key={skill}>{skill}</li>)}</ul></section>}
   {!!e.provinces?.length&&<section><h2>Provinces</h2><p>{e.provinces.join(', ')}</p>{e.provinceNote&&<p>{e.provinceNote}</p>}</section>}
   {!!e.attachments?.length&&<section><h2>Documents à consulter</h2><ul>{e.attachments.map(file=><li key={file.assetId}><a href={file.url}>{file.title}</a> PDF · {formatBytes(file.size)}</li>)}</ul></section>}
   {!!e.sources?.length&&<section className="light-sources"><h2>Pour approfondir</h2><ul>{e.sources.map((source,i)=><li key={i}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>{source.page&&' · '+source.page}</li>)}</ul></section>}
   <p className="light-origin">{pageUrls('/experiences/'+e.slug)[locale]}</p>
  </article>
 </main>,locale);
}
