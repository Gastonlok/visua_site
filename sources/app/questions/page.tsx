import {QuestionCards} from '@/components/question-cards';
import {SectionHero} from '@/components/section-hero';
import {getLocale} from '@/lib/i18n/server';
import {questions} from '@/lib/questions';
import {pageMetadata} from '@/lib/seo';

export async function generateMetadata(){return pageMetadata('/questions','Notre sélection de questions sur la RDC','Corridor de Lobito, prix du cobalt, okapi, fleuve Congo : des réponses courtes et sourcées pour mieux connaître la RDC.',await getLocale())}
export default async function Page(){
 const locale=await getLocale();
 return <main id="main" className="page-main questions-page">
  <SectionHero slot="page.questions" locale={locale} eyebrow="NOTRE SÉLECTION" title="La RDC en questions." description="Des réponses courtes, avec leurs sources." image="/images/kinshasa.webp" alt="Kinshasa et ses espaces verts" credit="Kinshasa · Irene2005"/>
  <QuestionCards items={questions} locale={locale} heading="h2" summary/>
 </main>;
}
