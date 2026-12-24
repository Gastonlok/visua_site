import type {Locale} from './i18n/locale';
import {type SearchParams,filterCatalogue,queryValue} from './catalogue-query';
import {careerHeroes,territoryHeroes} from './section-heroes';
import {pageMetadata} from './seo';
import {listExperiences} from './content';

type CataloguePath='/metiers'|'/destinations'|'/catalogue';
const sections={
 '/metiers':{
  kind:'metier',key:'domaine',image:'/images/metier.webp',
  fr:['Métiers en RDC et orientation professionnelle','Explorez les métiers des mines, de l’agriculture, du tourisme et de l’environnement en RDC. Comparez les missions, les compétences et les formations.'],
  en:['Careers and career guidance in the DRC','Explore mining, farming, tourism and environmental careers in the DRC. Compare day-to-day tasks, skills and training options.'],
 },
 '/destinations':{
  kind:'destination',key:'famille',image:'/images/hero.webp',
  fr:['Tourisme en RDC et lieux à visiter','Des Virunga aux chutes de Zongo, découvrez les parcs, les jardins, les musées et les sites du patrimoine congolais par province.'],
  en:['Tourism in the DRC and places to visit','From Virunga to Zongo Falls, explore parks, gardens, museums and Congolese heritage sites by province.'],
 },
 '/catalogue':{
  kind:'all',key:'',image:'/images/hero-motion-1440.webp',
  fr:['Catalogue des métiers et des destinations en RDC','Recherchez une destination, un métier ou une expérience à 360°. Parcourez les fiches VISUA par province, secteur et format.'],
  en:['Careers and destinations in the DRC','Find a place, career or 360° experience. Browse the VISUA catalogue by province, field and format.'],
 },
} as const;

// Only editorial categories get their own search result. Free-text searches and combinations stay out.
export const catalogueTopics=[
 {path:'/metiers',slug:'mines',fr:'Métiers des mines en RDC',en:'Mining careers in the DRC'},
 {path:'/metiers',slug:'agriculture',fr:'Métiers de l’agriculture en RDC',en:'Agricultural careers in the DRC'},
 {path:'/metiers',slug:'environnement',fr:'Métiers de l’environnement en RDC',en:'Environmental careers in the DRC'},
 {path:'/metiers',slug:'tourisme',fr:'Métiers du tourisme en RDC',en:'Tourism careers in the DRC'},
 {path:'/metiers',slug:'btp',fr:'Métiers du bâtiment et des travaux publics en RDC',en:'Construction careers in the DRC'},
 {path:'/destinations',slug:'parcs-reserves',fr:'Parcs nationaux et réserves de la RDC',en:'National parks and reserves in the DRC'},
 {path:'/destinations',slug:'jardins',fr:'Jardins botaniques de la RDC',en:'Botanical gardens in the DRC'},
 {path:'/destinations',slug:'eaux-paysages',fr:'Chutes, grottes et paysages de la RDC',en:'Waterfalls, caves and landscapes of the DRC'},
 {path:'/destinations',slug:'culture-musees',fr:'Culture et musées en RDC',en:'Culture and museums in the DRC'},
 {path:'/destinations',slug:'patrimoine',fr:'Villes et patrimoine de la RDC',en:'Cities and heritage in the DRC'},
] as const;

export function topicPath(topic:typeof catalogueTopics[number]){
 return topic.path+'?'+sections[topic.path].key+'='+topic.slug;
}

export async function catalogueMetadata(path:CataloguePath,params:SearchParams,locale:Locale){
 const section=sections[path];
 const active=(key:string)=>{const value=queryValue(params,key);return value==='all'?'':value};
 const slug=section.key?active(section.key):'';
 const topic=catalogueTopics.find(item=>item.path===path&&item.slug===slug);
 const hero=topic?(path==='/metiers'?careerHeroes:territoryHeroes)[topic.slug]:undefined;
 const filtered=!!queryValue(params,'q')||['domaine','famille','province','format','type'].some(key=>
  key!==section.key&&!!active(key)&&!(key==='type'&&active(key)===section.kind));
 const {items,unavailable}=await listExperiences();
 const page=Number(queryValue(params,'page')||1);
 const result=filterCatalogue(items,{page:String(page),...(topic?{[section.key]:topic.slug}:{})},section.kind);
 const indexable=!unavailable&&!filtered&&(!slug||!!topic)&&result.total>0&&result.page===page;
 const base=topic?topicPath(topic):path;
 const suffix=indexable&&page>1?' – Page '+page:'';
 const canonical=base+(suffix?(topic?'&':'?')+'page='+page:'');
 const [name,summary]=section[locale];
 return pageMetadata(canonical,(topic?.[locale]||name)+suffix,hero?.description||summary,locale,
  {indexable,image:hero?.image||section.image,imageAlt:hero?.alt});
}
