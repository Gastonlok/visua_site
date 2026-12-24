import {ArrowLeft} from 'lucide-react';
import {notFound} from 'next/navigation';
import {publishedArticle} from '@/db/news';
import {getLocale} from '@/lib/i18n/server';
import {newsDate,newsExcerpt,newsUrl,topicCovers,topicLabels} from '@/lib/news';
import {pageMetadata} from '@/lib/seo';
import './article.css';

type ArticleProps={params:Promise<{id:string}>};
export async function generateMetadata({params}:ArticleProps){
 const article=await publishedArticle((await params).id);
 if(!article)notFound();
 return pageMetadata(newsUrl(article.id),article.title,newsExcerpt(article),await getLocale(),{
  translated:false,image:article.image||topicCovers[article.topic],imageAlt:article.imageAlt||article.title,
 });
}
export default async function Article({params}:ArticleProps){
 const locale=await getLocale(),article=await publishedArticle((await params).id);
 if(!article?.publishedAt)notFound();
 const en=locale==='en';
 return <main id="main" className="page-main journal-article">
  <a className="home-text-link" href={en?'/actualite?lang=en':'/actualite'}><ArrowLeft size={19} aria-hidden="true"/> {en?'All news':'Toutes les actualités'}</a>
  <article>
   <header>
    <div className="article-meta"><span>{topicLabels[locale][article.topic]}</span>
     <time dateTime={new Date(article.publishedAt).toISOString()}>{newsDate(article.publishedAt,locale)}</time>
    </div>
    <h1>{article.title}</h1>
    {article.summary&&<p>{article.summary}</p>}
   </header>
   <figure>
    <img src={article.image||topicCovers[article.topic]} alt={article.imageAlt} width="1280" height="680" fetchPriority="high"/>
    {article.imageCredit&&<figcaption>{article.imageCredit}</figcaption>}
   </figure>
   <div className="article-body">{article.body.split(/\n\s*\n/).map((text,i)=><p key={i}>{text}</p>)}</div>
  </article>
 </main>;
}
