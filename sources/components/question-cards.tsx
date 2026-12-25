import {languageHref,type Locale} from '@/lib/i18n/locale';
import {questionCopy,questionUrl,type Question} from '@/lib/questions';
import Link from './site-link';
import './questions.css';

export function QuestionCards({items,locale,heading:Heading='h3',summary=false}:{items:Question[];locale:Locale;heading?:'h2'|'h3';summary?:boolean}){
 return <ul className="question-cards">{items.map(question=>{
  const copy=questionCopy(question,locale),href=questionUrl(question.slug);
  return <li key={question.slug}><Link href={locale==='en'?languageHref(href,locale):href}>
   <img src={question.image} alt="" width="1280" height="640" loading="lazy"/>
   <Heading>{copy.title}</Heading>
   {summary&&<p>{copy.answer}</p>}
  </Link></li>;
 })}</ul>;
}
