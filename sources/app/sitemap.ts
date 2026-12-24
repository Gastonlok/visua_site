import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/config';
import { publicPaths } from '@/lib/settings';
import {database} from '@/db/client';
import {newsUrl} from '@/lib/news';
import { listContent } from '@/db/repository';
import {hasEnglishVersion,pageUrls} from '@/lib/seo';
import {catalogueTopics,topicPath} from '@/lib/catalogue-seo';
import {domainOf} from '@/lib/catalogue-metadata';
import {categoryOf} from '@/lib/catalogue-groups';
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
 const [items,news]=await Promise.all([
  listContent(),
  (await database()).query<{id:string;updated_at:string}>('SELECT id,updated_at FROM news_articles WHERE published_at IS NOT NULL ORDER BY published_at DESC'),
 ]);
 const careers=new Set(items.filter(item=>item.kind==='metier').map(domainOf));
 const destinations=new Set(items.filter(item=>item.kind==='destination').map(categoryOf));
 const topics=catalogueTopics.filter(topic=>(topic.path==='/metiers'?careers:destinations).has(topic.slug));
 // /experiences and /catalogue display the same collection.
 const pages=publicPaths.filter(path=>path!=='/experiences'&&
  (path!=='/metiers'||careers.size>0)&&(path!=='/destinations'||destinations.size>0)&&
  (path!=='/catalogue'||items.length>0));
 return [
  ...pages.flatMap(path=>entries(path)),
  ...news.rows.map(row=>({...entries(newsUrl(row.id),false)[0],lastModified:row.updated_at})),
  ...topics.flatMap(topic=>entries(topicPath(topic))),
  ...items.flatMap(item=>entries('/experiences/'+item.slug,hasEnglishVersion(item)).map(page=>({
   ...page,lastModified:item.updatedAt,
   ...(item.image?{images:[xmlUrl(new URL(item.image,siteUrl()).href)]}:{}),
  }))),
 ];
}
