import {ArrowRight} from 'lucide-react';
import {publicQuestions} from '@/db/questions';
import {QuestionList} from '@/components/question-cards';
import {SectionHero} from '@/components/section-hero';
import Link from '@/components/site-link';
import {languageHref} from '@/lib/i18n/locale';
import {getLocale} from '@/lib/i18n/server';
import {questionsIn} from '@/lib/questions';
import {pageMetadata} from '@/lib/seo';

export async function generateMetadata(){return pageMetadata('/questions','Notre sélection de questions sur la RDC','Corridor de Lobito, prix du cobalt, okapi, fleuve Congo : des réponses courtes et sourcées pour mieux connaître la RDC.',await getLocale())}
export default async function Page(){
 const [locale,{items}]=await Promise.all([getLocale(),publicQuestions()]),en=locale==='en',contact='/contact?objet=information';
 return <main id="main" className="page-main questions-page">
  <SectionHero slot="page.questions" locale={locale} eyebrow="NOTRE SÉLECTION" title="La RDC en questions." description="Des réponses courtes, avec leurs sources." image="/images/kinshasa.webp" alt="Kinshasa et ses espaces verts" credit="Kinshasa · Irene2005"/>
  <QuestionList items={questionsIn(items,locale)} locale={locale}/>
  <section className="question-suggest" aria-labelledby="suggest-title">
   <div><h2 id="suggest-title">{en?'Do you have a question about the DRC?':'Vous avez une question sur la RDC\u00a0?'}</h2>
    <p>{en?'Send it to us. It may appear here with its answer.':'Envoyez-la-nous. Elle pourra paraître ici avec sa réponse.'}</p></div>
   <Link className="home-button primary" href={en?languageHref(contact,locale):contact}>{en?'Suggest a question':'Proposer une question'} <ArrowRight size={17} aria-hidden="true"/></Link>
  </section>
 </main>;
}
