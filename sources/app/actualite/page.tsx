import {NewsSection} from '@/components/news-section';
import {SectionHero} from '@/components/section-hero';
import {queryValue,type SearchParams} from '@/lib/catalogue-query';
import {getLocale} from '@/lib/i18n/server';
import {translateNode} from '@/lib/i18n/tree';
import {pageMetadata} from '@/lib/seo';

export async function generateMetadata(){return pageMetadata('/actualite','Actualité','Suivez les nouvelles de VISUA, des métiers et des territoires de la RDC.',await getLocale());}
export default async function Page({searchParams}:{searchParams:Promise<SearchParams>}){
 const locale=await getLocale();
 const topic=queryValue(await searchParams,'theme'),careers=topic==='metiers',places=topic==='territoires';
 return translateNode(<main id="main" className="page-main">
  <SectionHero slot={careers?'news.careers':places?'news.places':'page.actualite'} locale={locale} eyebrow="LE JOURNAL VISUA" title={careers?'Actualité des métiers':places?'Actualité des territoires':'Actualité'} description={careers?'Les savoir-faire et les parcours professionnels à suivre.':places?'Les paysages, les cultures et le patrimoine à découvrir.':'Les nouvelles de VISUA, des métiers et des territoires de la RDC.'} image={careers?'/images/metier.webp':places?'/images/hero.webp':'/images/kinshasa.webp'} alt={careers?'Engins au travail dans une carrière près de Goma':places?'La rivière Lukenie au milieu de la forêt en RDC':'Kinshasa et ses espaces verts'} credit={careers?'Carrière près de Goma · MONUSCO / Abel Kavanagh':places?'Rivière Lukenie · Valerius Tygart':'Kinshasa · Irene2005'}/>
  <NewsSection locale={locale} topic={careers?'metiers':places?'territoires':undefined}/>
 </main>,locale);
}
