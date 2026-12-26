import {publicQuestions} from '@/db/questions';
import {languageHref,type Locale} from '@/lib/i18n/locale';
import {homeQuestions,questionCopy,questionsIn,questionUrl,unbroken,type Question} from '@/lib/questions';
import {ArrowRight} from 'lucide-react';
import Link from './site-link';
import './questions.css';

function localUrl(question:Question,locale:Locale){
 const href=questionUrl(question.slug);
 return locale==='en'?languageHref(href,locale):href;
}
export async function HomeQuestions({locale}:{locale:Locale}){
 const {items,home}=await publicQuestions();
 return <QuestionCards items={homeQuestions(questionsIn(items,locale),home)} locale={locale}/>;
}
export function QuestionCards({items,locale}:{items:Question[];locale:Locale}){
 return <ul className="question-cards">{items.map(question=><li key={question.slug}><Link href={localUrl(question,locale)}>
  <img src={question.image} alt="" width="1280" height="640" loading="lazy"/>
  <h3>{unbroken(questionCopy(question,locale).title)}</h3>
 </Link></li>)}</ul>;
}
/** The first question is featured; the next ones read as a list, whatever their number. */
export function QuestionList({items,locale}:{items:Question[];locale:Locale}){
 return <ol className="question-list">{items.map((question,index)=>{
  const copy=questionCopy(question,locale);
  return <li key={question.slug}><Link href={localUrl(question,locale)}>
   <img src={question.image} alt="" width="1280" height="640" loading={index?'lazy':'eager'}/>
   <div><h2>{unbroken(copy.title)}</h2><p>{unbroken(copy.answer)}</p>
    <span className="question-read">{locale==='en'?'Read more':'En savoir plus'} <ArrowRight size={17} aria-hidden="true"/></span></div>
  </Link></li>;
 })}</ol>;
}
