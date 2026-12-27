'use client';

import {useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Download,X} from 'lucide-react';
import {useLocale} from '@/components/language-provider';
import {translateNode} from '@/lib/i18n/tree';

export type GalleryPhoto={url:string;caption:string;download:string};
export default function PhotoGallery({photos,title,language}:{photos:GalleryPhoto[];title:string;language:string}){
 const locale=useLocale(),dialog=useRef<HTMLDialogElement>(null),[index,setIndex]=useState(0),touch=useRef<number|null>(null);
 const photo=photos[index]??photos[0],turn=(step:number)=>setIndex(value=>(value+step+photos.length)%photos.length);
 const name=(position:number)=>photos[position].caption||title+' ('+(position+1)+')';
 return translateNode(<>
  <ul className="photo-grid" aria-label="Photos">{photos.map((item,position)=><li key={item.url}>
   <button type="button" aria-label={(locale==='en'?'Enlarge: ':'Agrandir : ')+name(position)} onClick={()=>{setIndex(position);dialog.current?.showModal()}}><img src={item.url} alt="" loading={position<6?'eager':'lazy'} width="600" height="450"/></button></li>)}</ul>
  <dialog ref={dialog} className="photo-dialog" aria-label={title} onKeyDown={event=>{if(event.key==='ArrowRight')turn(1);if(event.key==='ArrowLeft')turn(-1)}} onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}>
   <figure onTouchStart={event=>{touch.current=event.touches[0].clientX}} onTouchEnd={event=>{const moved=event.changedTouches[0].clientX-(touch.current??0);if(Math.abs(moved)>50)turn(moved<0?1:-1)}}>
    <img src={photo.url} alt={name(index)} lang={language}/><figcaption><span role="status">{index+1} / {photos.length}</span>{photo.caption&&<span lang={language}>{photo.caption}</span>}</figcaption></figure>
   <div className="photo-tools">
    {photos.length>1&&<><button type="button" aria-label="Photo précédente" onClick={()=>turn(-1)}><ChevronLeft aria-hidden="true"/></button><button type="button" aria-label="Photo suivante" onClick={()=>turn(1)}><ChevronRight aria-hidden="true"/></button></>}
    <a href={photo.download} download aria-label="Télécharger la photo"><Download size={20} aria-hidden="true"/></a>
    <button type="button" aria-label="Fermer" onClick={()=>dialog.current?.close()}><X aria-hidden="true"/></button>
   </div>
  </dialog>
 </>,locale);
}
