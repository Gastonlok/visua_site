import {getLocale} from '@/lib/i18n/server';
import {HomePage} from '@/components/home-page';
import {listExperiences} from '@/lib/content';
import {pageMetadata,safeJsonLd,websiteJsonLd} from '@/lib/seo';
export const dynamic = 'force-dynamic';
export async function generateMetadata(){
 const locale=await getLocale();
 return pageMetadata('/',
  locale==='en'?'VISUA | Tourism and careers in the DRC':'VISUA | Tourisme et découverte des métiers en RDC',
  locale==='en'?'Explore the parks, museums and heritage of the Democratic Republic of the Congo. Discover careers in mining, agriculture and the environment.':
   'Explorez les parcs, les musées et le patrimoine de la République démocratique du Congo. Découvrez les métiers des mines, de l’agriculture et de l’environnement.',
  locale);
}
export default async function Home(){
 const locale=await getLocale(),{items,unavailable}=await listExperiences();
 return <>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(websiteJsonLd())}}/>
  <HomePage items={items} unavailable={unavailable} locale={locale}/>
 </>;
}
