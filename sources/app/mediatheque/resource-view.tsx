import {Download} from 'lucide-react';
import Link from '@/components/site-link';
import {FavoriteButton} from '@/components/favorites';
import PdfViewer from '@/components/media/pdf-viewer';
import PhotoGallery from '@/components/media/photo-gallery';
import {ShareButton} from '@/components/media/resource-actions';
import Viewer from '@/app/viewer';
import type {Locale} from '@/lib/i18n/locale';
import {translateNode} from '@/lib/i18n/tree';
import {similarEntries,termLabel,termUrl,typeLabel,type LibraryEntry} from '@/lib/library';
import {documentDownload,documentLanguages,type LibraryDocument} from '@/lib/library-documents';
import type {LibraryTerm} from '@/lib/library-terms';
import {formatBytes,kindLabels,mediaAssetUrl,mediaCrossOrigin} from '@/lib/media-assets';
import {pageUrls} from '@/lib/seo';
import {LibraryCover,LibraryItems,LibraryTrail} from './library-ui';

function Player({document,preview}:{document:LibraryDocument;preview:boolean}){
 const {file,type,title,image}=document;
 if(type==='galerie')return document.photos.length?<PhotoGallery title={title} language={document.language} photos={document.photos.map(photo=>({...photo,download:preview?photo.url+'?telecharger=1':documentDownload(document.slug,photo.url)}))}/>:null;
 if(!file)return null;
 const url=mediaAssetUrl(file.id);
 if(file.kind==='audio')return <audio controls preload="metadata" src={url} crossOrigin={mediaCrossOrigin(url)} aria-label={title}/>;
 if(type==='panorama'||type==='video360')return <Viewer experience={{format:type,mediaUrl:url,image,isDemo:false,points:[]}}/>;
 if(file.kind==='video')return <video controls preload="metadata" playsInline poster={image||undefined} crossOrigin={mediaCrossOrigin(url)} src={url} aria-label={title}/>;
 return null;
}

/** The page of a resource. The administrator sees exactly the same one before publishing. */
export default function ResourceView({entry,entries,terms,locale,preview=false}:{entry:LibraryEntry;entries:LibraryEntry[];terms:LibraryTerm[];locale:Locale;preview?:boolean}){
 const document=entry.document!,{file,language}=document,pdf=file?.kind==='document',url=file?mediaAssetUrl(file.id):'';
 const path=terms.filter(term=>entry.rubriques.includes(term.id)).sort((a,b)=>entry.rubriques.indexOf(a.id)-entry.rubriques.indexOf(b.id));
 const topics=terms.filter(term=>term.kind==='sujet'&&entry.subjects.includes(term.id)),similar=similarEntries(entries,entry);
 const facts:[string,string][]=[
  ['Auteur',document.author],['Année',document.year?String(document.year):''],['Langue',documentLanguages[language]],
  ['Fichier',document.type==='galerie'?document.photos.length+(document.photos.length===1?' photo':' photos'):file?kindLabels[file.kind]+' · '+formatBytes(file.byteSize):''],
  ['Droits',document.credit],
 ];
 return translateNode(<>
  <LibraryTrail items={path.map(term=>({label:termLabel(term,locale),href:termUrl(term)}))} current={document.title} locale={locale}/>
  <article className={'resource resource-'+document.type}>
   <header className="resource-head">
    {(pdf||file?.kind==='audio')&&<LibraryCover entry={entry} size={64}/>}
    <div>
     <p className="library-kind"><span>{typeLabel(document.type)}</span>{language!==locale&&<span className="library-format">{documentLanguages[language]}</span>}</p>
     <h1 lang={language}>{document.title}</h1><p className="library-lead" lang={language}>{document.summary}</p>
     <div className="library-document-actions">
      {pdf&&<PdfViewer url={url} title={document.title} language={language}/>}
      {file&&<a className={'btn '+(pdf?'outline':'dark')} href={preview?url+'?telecharger=1':documentDownload(document.slug)} rel="nofollow"><Download size={18} aria-hidden="true"/><span><span>Télécharger</span> ({formatBytes(file.byteSize)})</span></a>}
      <FavoriteButton slug={entry.key} title={document.title}/>
      <ShareButton url={pageUrls(entry.href).fr} title={document.title}/>
     </div>
    </div>
   </header>
   <div className="resource-player"><Player document={document} preview={preview}/></div>
   <div className="resource-details">
    {document.body&&<section className="library-body" lang={language}>{document.body.split(/\n+/).filter(text=>text.trim()).map((text,index)=><p key={index}>{text}</p>)}</section>}
    <aside><dl>{facts.filter(([,value])=>value).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
     {entry.linked.length>0&&<section><h2>Métiers et destinations associés</h2><ul className="resource-links">{entry.linked.map(fiche=><li key={fiche.id}><Link href={'/experiences/'+fiche.slug}>{fiche.title}</Link></li>)}</ul></section>}
     {topics.length>0&&<section><h2>Sujets</h2><ul className="library-topics">{topics.map(term=><li key={term.id}><Link href={termUrl(term)}>{termLabel(term,locale)}</Link></li>)}</ul></section>}
     {document.keywords.length>0&&<section><h2>Mots-clés</h2><ul className="library-topics">{document.keywords.map(word=><li key={word}><Link href={'/mediatheque?q='+encodeURIComponent(word)}>{word}</Link></li>)}</ul></section>}
    </aside>
   </div>
  </article>
  {similar.length>0&&<section className="library-shelf"><div className="library-shelf-head"><h2>Ressources similaires</h2></div><LibraryItems items={similar} terms={terms} locale={locale} shelf/></section>}
 </>,locale);
}
