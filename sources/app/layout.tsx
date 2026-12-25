import type { Metadata } from 'next';
import { LanguageProvider } from '@/components/language-provider';
import { getLanguageContext } from '@/lib/i18n/server';
import { t } from '@/lib/i18n/text';
import { pageMetadata } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { siteUrl } from '@/lib/config';
import './globals.css';
import {PageVisualsProvider} from '@/components/page-visuals-provider';
import {publicPageVisuals} from '@/lib/page-visuals-server';
import { Header,Footer } from './ui';
export const dynamic='force-dynamic';
export async function generateMetadata():Promise<Metadata>{
 const {locale,path}=await getLanguageContext(),settings=await getSettings();
 return {...pageMetadata(path.split('?')[0],settings.seoTitle,settings.seoDescription,locale),metadataBase:new URL(siteUrl()),title:{default:settings.seoTitle,template:'%s | '+settings.brand},verification:{google:'3KaRbzPQZhLXVsWieG542KagHo4GViHvtwr9qSZKSTg'},icons:{icon:{url:'/images/visua-logo-officiel.png',type:'image/png'},apple:'/images/visua-logo-officiel.png'}};
}
export default async function RootLayout({children}:{children:React.ReactNode}){
 const {locale,path}=await getLanguageContext();const settings=await getSettings();
 const visuals=await publicPageVisuals();
 const pathname=path.split('?')[0],workspace=pathname==='/dashboard'||pathname.startsWith('/dashboard/')||pathname==='/admin'||pathname.startsWith('/admin/');
 return <html lang={locale}><body><LanguageProvider locale={locale} path={path}><PageVisualsProvider values={visuals}><a className="skip" href="#main">{t('Aller au contenu',locale)}</a>{!workspace&&<Header brand={settings.brand}/ >}{children}{!workspace&&<Footer brand={settings.brand}/>}</PageVisualsProvider></LanguageProvider></body></html>;
}

import './workspace.css';
import './typography.css';
import './brand.css';

import './navigation.css';
import './home.css';
import './workspace-theme.css';

import './header-utilities.css';

import './page-visuals.css';

import './section-hero.css';
import './spatial.css';
import './refresh.css';
