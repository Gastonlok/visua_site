import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/config';
import { publicPaths } from '@/lib/settings';
import {newsUrl} from '@/lib/news';
import {publishedNewsDates} from '@/db/news';
import {listExperiences} from '@/lib/content';
import {hasEnglishVersion,pageUrls} from '@/lib/seo';
import {catalogueTopics,topicPath} from '@/lib/catalogue-seo';
import {domainOf} from '@/lib/catalogue-metadata';
import {categoryOf} from '@/lib/catalogue-groups';
import {publicQuestions} from '@/db/questions';
import {questionUrl} from '@/lib/questions';
import {publicDocuments} from '@/db/library';
import {publicTerms} from '@/db/library-terms';
import {filledTerms,libraryEntries,termUrl,visibleTerms} from '@/lib/library';
import {documentCover,documentUrl} from '@/lib/library-documents';
export const dynamic='force-dynamic';

// Next writes sitemap URL strings directly into the XML, including query separators.
const xmlUrl=(url:string)=>url.replaceAll('&','&amp;');
function entries(path:string,translated=true):MetadataRoute.Sitemap{
 const urls=pageUrls(path);
 if(!translated)return [{url:xmlUrl(urls.fr)}];
 const languages={fr:xmlUrl(urls.fr),en:xmlUrl(urls.en),'x-default':xmlUrl(urls.fr)};
 return [languages.fr,languages.en].map(url=>({url,alternates:{languages}}));
}

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 // During a database outage, the fixed pages are still listed.
 const [{items,unavailable},news,{items:questions},{documents},terms]=await Promise.all([
  listExperiences(),
  publishedNewsDates().catch(error=>{console.error('[sitemap]',error instanceof Error?error.message:'Erreur');return []}),
  publicQuestions(),publicDocuments(),publicTerms(),
 ]);
 const careers=new Set(items.filter(item=>item.kind==='metier').map(domainOf));
 const destinations=new Set(items.filter(item=>item.kind==='destination').map(categoryOf));
 const topics=catalogueTopics.filter(topic=>(topic.path==='/metiers'?careers:destinations).has(topic.slug));
 const library=libraryEntries(items,documents,terms),filed=library.filter(entry=>entry.document),shown=visibleTerms(terms);
 // As on their own pages: a section without documents repeats a page of the catalogue.
 const libraryTerms=[...filledTerms(shown,filed,'rubrique'),...filledTerms(shown,library,'sujet')];
 // /experiences and /catalogue display the same collection.
 const pages=publicPaths.filter(path=>path!=='/experiences'&&(unavailable||
  (path!=='/metiers'||careers.size>0)&&(path!=='/destinations'||destinations.size>0)&&
  (!['/catalogue','/mediatheque'].includes(path)||items.length>0)));
 return [
  ...pages.flatMap(path=>entries(path)),
  ...news.map(row=>({...entries(newsUrl(row.id),false)[0],lastModified:row.updated_at})),
  ...questions.flatMap(question=>entries(questionUrl(question.slug),Boolean(question.en)).map(page=>({...page,lastModified:question.checked,images:[xmlUrl(new URL(question.image,siteUrl()).href)]}))),
  ...libraryTerms.flatMap(({term})=>entries(termUrl(term))),
  ...documents.map(document=>({...entries(documentUrl(document.slug),false)[0],lastModified:document.updatedAt,...(documentCover(document)?{images:[xmlUrl(new URL(documentCover(document),siteUrl()).href)]}:{})})),
  ...topics.flatMap(topic=>entries(topicPath(topic))),
  ...items.flatMap(item=>entries('/experiences/'+item.slug,hasEnglishVersion(item)).map(page=>({
   ...page,lastModified:item.updatedAt,
   ...(item.image?{images:[xmlUrl(new URL(item.image,siteUrl()).href)]}:{}),
  }))),
 ];
}
