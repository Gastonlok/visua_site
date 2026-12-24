import CataloguePage from '../catalogue/catalogue-page';
import type { SearchParams } from '@/lib/catalogue-query';
import { catalogueMetadata } from '@/lib/catalogue-seo';
import { getLocale } from '@/lib/i18n/server';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<SearchParams>}){
 return catalogueMetadata('/destinations',await searchParams,await getLocale());
}
export default async function Page({searchParams}:{searchParams:Promise<SearchParams>}){return <CataloguePage params={await searchParams} kind="destination" path="/destinations"/>;}
