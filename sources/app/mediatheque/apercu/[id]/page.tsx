import {notFound} from 'next/navigation';
import {previewDocument} from '@/db/library';
import {getUser} from '@/lib/auth';
import {listExperiences} from '@/lib/content';
import {getLocale} from '@/lib/i18n/server';
import {libraryEntries} from '@/lib/library';
import {documentState} from '@/lib/library-documents';
import {can} from '@/lib/permissions';
import {loadLibrary} from '../../library-data';
import ResourceView from '../../resource-view';
import '../../library.css';

export const dynamic='force-dynamic';
export const metadata={title:'Aperçu avant publication',robots:{index:false,follow:false}};
const states={draft:'Brouillon',published:'Publiée',archived:'Archivée'};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const user=await getUser();
 if(!user||!can(user,'content:publish'))notFound();
 const document=await previewDocument((await params).id,user);
 if(!document)notFound();
 const [{entries,terms},{items}]=await Promise.all([loadLibrary(),listExperiences()]),entry=libraryEntries(items,[document],terms)[0];
 return <main id="main" className="page-main library-page">
  <p className="notice resource-preview"><strong>Aperçu réservé à l’équipe</strong> · {states[documentState(document)]} <a className="under-link" href="/dashboard?tab=library">Retour à l’administration</a></p>
  <ResourceView entry={entry} entries={entries.filter(item=>item.document?.id!==document.id)} terms={terms} locale={await getLocale()} preview/>
 </main>;
}
