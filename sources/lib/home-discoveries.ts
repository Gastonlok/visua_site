import type {Locale} from './i18n/locale';
import {t} from './i18n/text';
import type {Experience} from './models';

function select(items:Experience[],picks:string[],limit=picks.length){
 const order=new Map(picks.map((slug,index)=>[slug,index]));
 return items.sort((a,b)=>(order.get(a.slug)??picks.length)-(order.get(b.slug)??picks.length)).slice(0,limit);
}

const featuredPhotos=['pont-marechal-matadi','parc-salonga','musee-national-rdc','jardin-kinshasa','chutes-zongo'];

export function destinationPhotos(items:Experience[],locale:Locale){
 const places=items.filter(item=>item.status==='published'&&item.kind==='destination'&&item.image);
 return select(places,featuredPhotos,places.length).map(place=>({
  slug:place.slug,
  image:place.image,
  title:t(place.title,locale),
  alt:t(place.imageAlt||place.title,locale),
  provinces:place.provinces?.join(' · ')||t(place.location,locale),
 }));
}

export type DestinationPhoto=ReturnType<typeof destinationPhotos>[number];
