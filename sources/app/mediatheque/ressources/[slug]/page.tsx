import {notFound} from 'next/navigation';
import {CountView} from '@/components/media/resource-actions';
import {getLocale} from '@/lib/i18n/server';
import {pageMetadata,resourceJsonLd,safeJsonLd} from '@/lib/seo';
import {loadLibrary} from '../../library-data';
import ResourceView from '../../resource-view';
import '../../library.css';

export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>};
async function find(slug:string){
 const library=await loadLibrary(),entry=library.entries.find(item=>item.document?.slug===slug);
 // A resource missing only because the database is down must not be reported as deleted.
 if(!entry&&library.missingDocuments)throw new Error('Médiathèque momentanément indisponible.');
 return {...library,entry};
}
export async function generateMetadata({params}:Props){
 const {entry}=await find((await params).slug);
 if(!entry?.document)return {title:'Ressource introuvable',robots:{index:false,follow:false}};
 return pageMetadata(entry.href,entry.title,entry.summary,await getLocale(),{translated:false,...(entry.image?{image:entry.image}:{})});
}
export default async function Page({params}:Props){
 const {entry,entries,terms}=await find((await params).slug);
 if(!entry?.document)notFound();
 const locale=await getLocale();
 return <main id="main" className="page-main library-page">
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(resourceJsonLd(entry.document,entry.image))}}/>
  <ResourceView entry={entry} entries={entries} terms={terms} locale={locale}/><CountView slug={entry.document.slug}/>
 </main>;
}
