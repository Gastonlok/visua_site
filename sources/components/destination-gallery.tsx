'use client';

import {useRef, useState, useSyncExternalStore} from 'react';
import {ArrowUpRight, ChevronLeft, ChevronRight, Images, MapPin, Maximize2, X} from 'lucide-react';
import Link from './site-link';
import type {DestinationPhoto} from '@/lib/home-discoveries';
import {languageHref, type Locale} from '@/lib/i18n/locale';

const subscribe=()=>()=>{};

export function DestinationGallery({photos,locale}:{photos:DestinationPhoto[];locale:Locale}){
 const interactive=useSyncExternalStore(subscribe,()=>true,()=>false);
 const viewer=useRef<HTMLDialogElement>(null);
 const swipeStart=useRef<number|null>(null);
 const [index,setIndex]=useState<number|null>(null);
 const total=photos.length;
 if(!total)return null;

 const current=index===null?null:photos[index];
 const en=locale==='en';
 const title=en?'The DRC in pictures':'La RDC en images';
 const localize=(href:string)=>en?languageHref(href,locale):href;
 const destination=(photo:DestinationPhoto)=>localize('/experiences/'+photo.slug);
 function openPhoto(position:number){
  setIndex(position);
  viewer.current?.showModal();
 }
 function step(direction:number){
  setIndex(i=>i===null?null:(i+direction+total)%total);
 }

 return <section id="immersion" className="rdc-gallery" aria-labelledby="gallery-title">
  <div className="rdc-gallery-heading">
   <h2 id="gallery-title">{title}</h2>
   {interactive&&<button className="home-button primary" type="button" aria-haspopup="dialog" onClick={()=>openPhoto(0)}>
    <Images size={19} aria-hidden="true"/>
    {en?(total===1?'View photo':'View all '+total+' photos'):(total===1?'Voir la photo':'Voir les '+total+' photos')}
   </button>}
  </div>
  <ul className="rdc-mosaic" data-reveal>
   {photos.slice(0,5).map((photo,i)=><li key={photo.slug}>
    <img src={photo.image} alt="" loading="lazy" width="800" height="600"/>
    {interactive&&<button type="button" className="rdc-enlarge" aria-haspopup="dialog"
     aria-label={(en?'Enlarge photo of ':'Agrandir la photo de ')+photo.title} onClick={()=>openPhoto(i)}>
     <Maximize2 size={17} aria-hidden="true"/>
    </button>}
    <Link href={destination(photo)}><span>{photo.title}</span><ArrowUpRight aria-hidden="true" size={20}/></Link>
   </li>)}
  </ul>

  <nav id="tourisme" className="territory-links" aria-label={en?'Explore by province':'Explorer par province'}>
   {['Kinshasa','Haut-Katanga','Lualaba','Nord-Kivu','Ituri','Kasaï'].map(province=><Link key={province} href={localize('/destinations?province='+encodeURIComponent(province))}>{province}</Link>)}
  </nav>

  <dialog ref={viewer} className="rdc-viewer" aria-label={title} onClose={()=>setIndex(null)}
   onClick={event=>{if(event.target===event.currentTarget)viewer.current?.close()}}
   onKeyDown={event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
     event.preventDefault();
     step(event.key==='ArrowLeft'?-1:1);
    }
   }}>
   <div className="rdc-viewer-content">
    <div className="rdc-toolbar">
     <span>{index===null?'':(index+1)+' / '+total}</span>
     <button type="button" aria-label={en?'Close gallery':'Fermer la galerie'} onClick={()=>viewer.current?.close()}><X size={22}/></button>
    </div>
    {current&&<>
     <div className="rdc-slide"
      onTouchStart={event=>{swipeStart.current=event.touches.length===1?event.touches[0].clientX:null}}
      onTouchEnd={event=>{
       if(swipeStart.current===null)return;
       const distance=event.changedTouches[0].clientX-swipeStart.current;
       swipeStart.current=null;
       if(Math.abs(distance)>50)step(distance<0?1:-1);
      }}>
      <img key={current.slug} src={current.image} alt={current.alt}/>
      {total>1&&<>
       <button type="button" aria-label={en?'Previous photo':'Photo précédente'} onClick={()=>step(-1)}><ChevronLeft/></button>
       <button type="button" aria-label={en?'Next photo':'Photo suivante'} onClick={()=>step(1)}><ChevronRight/></button>
      </>}
     </div>
     <div className="rdc-caption">
      <div aria-live="polite" aria-atomic="true">
       <span><MapPin size={15} aria-hidden="true"/>{current.provinces}</span>
       <h3>{current.title}</h3>
      </div>
      <Link className="home-button primary" href={destination(current)}>
       {en?'Explore destination':'Découvrir la destination'} <ArrowUpRight size={18} aria-hidden="true"/>
      </Link>
     </div>
    </>}
   </div>
  </dialog>
 </section>
}
