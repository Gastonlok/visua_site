import {ArrowLeft,ArrowRight} from 'lucide-react';
import {notFound} from 'next/navigation';
import {publicQuestion,publicQuestions} from '@/db/questions';
import {QuestionCards} from '@/components/question-cards';
import Link from '@/components/site-link';
import {languageHref} from '@/lib/i18n/locale';
import {getLocale} from '@/lib/i18n/server';
import {t} from '@/lib/i18n/text';
import {newsDate} from '@/lib/news';
import {otherQuestions,questionCopy,questionsIn,questionUrl,unbroken} from '@/lib/questions';
import {pageMetadata,questionJsonLd,safeJsonLd} from '@/lib/seo';

type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){
 const question=await publicQuestion((await params).slug);
 if(!question)notFound();
 const locale=await getLocale(),copy=questionCopy(question,locale);
 return pageMetadata(questionUrl(question.slug),copy.title,copy.answer,locale,{image:question.image,imageAlt:copy.alt,translated:Boolean(question.en)});
}
export default async function Page({params}:Props){
 const question=await publicQuestion((await params).slug);
 if(!question)notFound();
 const locale=await getLocale(),en=locale==='en',copy=questionCopy(question,locale);
 const others=otherQuestions(questionsIn((await publicQuestions()).items,locale),question.slug),contentLang=en&&!question.en?'fr':undefined;
 const local=(href:string)=>en?languageHref(href,locale):href;
 return <main id="main" className="page-main question-page">
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(questionJsonLd(question,contentLang||locale))}}/>
  <Link className="home-text-link" href={local('/questions')}><ArrowLeft size={19} aria-hidden="true"/> {en?'All questions':'Toutes les questions'}</Link>
  {contentLang&&<p className="notice">This answer is only available in French.</p>}
  <article lang={contentLang}>
   <header className="question-intro">
    <div><h1>{unbroken(copy.title)}</h1><p>{unbroken(copy.answer)}</p></div>
    <figure><img src={question.image} alt={copy.alt} width="1280" height="853" fetchPriority="high"/>{question.credit&&<figcaption>{t(question.credit,locale)}</figcaption>}</figure>
   </header>
   <div className="question-body">
    <div className="question-text">
     {copy.sections.map((section,index)=><section key={index} className="question-section"><h2>{unbroken(section.heading)}</h2><p>{unbroken(section.text)}</p></section>)}
     {copy.next.href&&<p className="question-actions"><Link className="home-button primary" href={local(copy.next.href)}>{copy.next.label} <ArrowRight size={17} aria-hidden="true"/></Link></p>}
    </div>
    {question.sources.length>0&&<aside className="question-sources" aria-labelledby="sources-title"><h2 id="sources-title">Sources</h2>
     <ul>{question.sources.map((source,index)=><li key={index}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul>
     <p>{en&&!contentLang?'Information checked on ':'Informations vérifiées le '}<time dateTime={question.checked}>{newsDate(question.checked,contentLang||locale)}</time>.</p>
    </aside>}
   </div>
  </article>
  {others.length>0&&<section className="question-more" aria-labelledby="more-title">
   <div className="selection-heading"><h2 id="more-title">{en?'More questions':'D’autres questions'}</h2><Link href={local('/questions')}>{en?'See all':'Tout voir'}</Link></div>
   <QuestionCards items={others} locale={locale}/>
  </section>}
 </main>;
}
