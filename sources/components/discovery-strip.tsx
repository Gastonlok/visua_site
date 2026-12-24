'use client';

import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ArrowUpRight, BriefcaseBusiness, ChevronLeft, ChevronRight, MapPin} from 'lucide-react';
import Link from './site-link';
import {languageHref, type Locale} from '@/lib/i18n/locale';

export type Discovery = {
 kind: 'destination' | 'metier';
 slug: string;
 title: string;
 image: string;
 caption: string;
};
type Filter = 'all' | Discovery['kind'];
const subscribe = () => () => {};
const filters = [
 {id:'all',fr:'Sélection',en:'Featured'},
 {id:'destination',fr:'Tourisme',en:'Tourism'},
 {id:'metier',fr:'Métiers',en:'Careers'},
] as const;

export function DiscoveryStrip({cards,locale}:{cards:Discovery[];locale:Locale}){
 const interactive=useSyncExternalStore(subscribe,()=>true,()=>false);
 const [filter,setFilter]=useState<Filter>('all');
 const [edges,setEdges]=useState({start:true,end:false});
 const track=useRef<HTMLUListElement>(null);
 const visible=cards.filter(card=>filter==='all'||card.kind===filter);
 const english=locale==='en';
 const hasBoth=cards.some(c=>c.kind==='destination')&&cards.some(c=>c.kind==='metier');

 useEffect(()=>{
  const list=track.current;
  if(!list)return;
  function measure(){
   if(!list)return;
   const start=list.scrollLeft<=2,end=list.scrollLeft+list.clientWidth>=list.scrollWidth-2;
   setEdges(prev=>prev.start===start&&prev.end===end?prev:{start,end});
  }
  const observer=new ResizeObserver(measure);
  observer.observe(list);
  list.addEventListener('scroll',measure,{passive:true});
  return ()=>{observer.disconnect();list.removeEventListener('scroll',measure)};
 },[filter]);

 function move(direction:number){
  const list=track.current;
  if(!list||list.children.length<2)return;
  const step=list.children[1].getBoundingClientRect().left-list.children[0].getBoundingClientRect().left;
  const count=Math.max(1,Math.round(list.clientWidth/step));
  list.scrollBy({left:direction*count*step,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 if(!cards.length)return null;
 return <section id="videotheque" className="discovery-strip" aria-labelledby="discovery-title">
  <div className="discovery-heading" data-filterable={hasBoth}>
   <h2 id="discovery-title">{english?'Discover VISUA':'À découvrir'}</h2>
   {interactive&&hasBoth&&<div className="discovery-filters" role="group" aria-label={english?'Filter discoveries':'Filtrer les découvertes'}>
    {filters.map(option=><button key={option.id} type="button" aria-pressed={option.id===filter}
     aria-controls="discovery-list" onClick={()=>setFilter(option.id)}>{option[locale]}</button>)}
   </div>}
   {interactive&&!(edges.start&&edges.end)&&<div className="discovery-arrows">
    <button type="button" disabled={edges.start} aria-label={english?'Previous discoveries':'Découvertes précédentes'} aria-controls="discovery-list" onClick={()=>move(-1)}><ChevronLeft size={20}/></button>
    <button type="button" disabled={edges.end} aria-label={english?'Next discoveries':'Découvertes suivantes'} aria-controls="discovery-list" onClick={()=>move(1)}><ChevronRight size={20}/></button>
   </div>}
  </div>
  <ul key={filter} ref={track} className="discovery-list" id="discovery-list" aria-labelledby="discovery-title">
   {visible.map(card=>{
    const PlaceIcon=card.kind==='destination'?MapPin:BriefcaseBusiness;
    const href='/experiences/'+card.slug;
    return <li key={card.slug}>
     <Link className="discovery-card" href={english?languageHref(href,locale):href}>
      <img src={card.image} alt="" width="480" height="360" loading="lazy"/>
      <span className="discovery-caption"><PlaceIcon size={15} aria-hidden="true"/>{card.caption}</span>
      <span className="discovery-name">{card.title}<ArrowUpRight size={21} aria-hidden="true"/></span>
     </Link>
    </li>;
   })}
  </ul>
 </section>
}
