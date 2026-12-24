import type {Discovery} from '@/components/discovery-strip';
import {domainOf, domainLabel} from './catalogue-metadata';
import type {Locale} from './i18n/locale';
import {t} from './i18n/text';
import type {Experience} from './models';
import {careerHeroes} from './section-heroes';

const places=['parc-virunga','chutes-zongo','kinshasa-au-fil-du-congo','parc-garamba','jardin-kisantu','pont-marechal-matadi','musee-national-rdc','parc-salonga'];
const careers=['dans-les-pas-du-geologue','agronome','env-ecogarde','tour-guide-conferencier','ingenieur-planification-miniere','maraicher'];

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

// Only send card fields to the browser. Missing or unpublished picks are replaced from the live catalogue.
export function homeDiscoveries(items:Experience[],locale:Locale):Discovery[]{
 const published=items.filter(item=>item.status==='published');
 const destinations=select(published.filter(item=>item.kind==='destination'&&item.image),places);
 const jobs=select(published.filter(item=>item.kind==='metier'&&(item.image||careerHeroes[domainOf(item)])),careers);
 const cards:Discovery[]=[];
 for(let i=0;i<Math.max(destinations.length,jobs.length);i++){
  const place=destinations[i],job=jobs[i];
  if(place)cards.push({kind:'destination',slug:place.slug,image:place.image,title:t(place.title,locale),
   caption:place.provinces?.[0]||t('Tourisme',locale)});
  if(job){
   const domain=domainOf(job);
   const illustration=domain==='agriculture'?'/images/hero-agriculture.webp':domain==='btp'?'/images/hero-btp.webp':careerHeroes[domain]?.image;
   cards.push({kind:'metier',slug:job.slug,image:job.image||illustration,title:t(job.title,locale),
    caption:t('Métiers',locale)+' · '+t(domainLabel(job),locale)});
  }
 }
 return cards;
}
