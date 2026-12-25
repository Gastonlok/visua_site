import {ArrowLeft,ArrowRight} from 'lucide-react';
import {notFound} from 'next/navigation';
import {QuestionCards} from '@/components/question-cards';
import Link from '@/components/site-link';
import {languageHref} from '@/lib/i18n/locale';
import {getLocale} from '@/lib/i18n/server';
import {t} from '@/lib/i18n/text';
import {newsDate} from '@/lib/news';
import {findQuestion,otherQuestions,questionCopy,questionUrl} from '@/lib/questions';
import {pageMetadata,questionJsonLd,safeJsonLd} from '@/lib/seo';
import '../../actualite/[id]/article.css';

type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){
 const question=findQuestion((await params).slug);
 if(!question)notFound();
 const locale=await getLocale(),copy=questionCopy(question,locale);
 return pageMetadata(questionUrl(question.slug),copy.title,copy.answer,locale,{image:question.image,imageAlt:copy.alt});
}
export default async function Page({params}:Props){
 const question=findQuestion((await params).slug);
 if(!question)notFound();
 const locale=await getLocale(),en=locale==='en',copy=questionCopy(question,locale);
 const local=(href:string)=>en?languageHref(href,locale):href;
 return <main id="main" className="page-main journal-article">
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(questionJsonLd(question,locale))}}/>
  <Link className="home-text-link" href={local('/questions')}><ArrowLeft size={19} aria-hidden="true"/> {en?'All questions':'Toutes les questions'}</Link>
  <article>
   <header><h1>{copy.title}</h1><p>{copy.answer}</p></header>
   <figure><img src={question.image} alt={copy.alt} width="1280" height="680" fetchPriority="high"/><figcaption>{t(question.credit,locale)}</figcaption></figure>
   <div className="article-body">
    {copy.sections.map(section=><section key={section.heading} className="question-section"><h2>{section.heading}</h2><p>{section.text}</p></section>)}
    <p className="question-actions"><Link className="home-button primary" href={local(copy.next.href)}>{copy.next.label} <ArrowRight size={17} aria-hidden="true"/></Link></p>
    {question.sources.length>0&&<section className="question-sources"><h2>Sources</h2>
     <ul>{question.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul>
     <p>{en?'Information checked on ':'Informations vérifiées le '}<time dateTime={question.checked}>{newsDate(question.checked,locale)}</time>.</p>
    </section>}
   </div>
  </article>
  <section className="question-more" aria-labelledby="more-title">
   <div className="selection-heading"><h2 id="more-title">{en?'More questions':'D’autres questions'}</h2></div>
   <QuestionCards items={otherQuestions(question.slug)} locale={locale}/>
  </section>
 </main>;
}
