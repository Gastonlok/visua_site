import {contentCategories} from './content-categories';

export type TermKind='rubrique'|'sujet';
export type LibraryTerm={id:string;kind:TermKind;slug:string;parentId:string|null;label:string;labelEn:string;description:string;/** Chosen in the dashboard; empty: a photo of the site is used. */image:string;position:number;hidden:boolean;version:number;builtIn:boolean};
export const maxTermDepth=3;

const section=(id:string,parentId:string|null,label:string,description='')=>({id,parentId,label,description,kind:'rubrique' as const});
const domains:Record<string,string>={Mines:'mines',Agriculture:'agriculture',Tourisme:'tourisme',Environnement:'environnement',BTP:'btp'};
const groups:Record<string,string>={...domains,Territoires:'territoires',Projets:'projets',Démonstrations:'visites-360'};
const sections=[
 section('metiers',null,'Métiers','Les missions, les lieux de travail et les savoir-faire, domaine par domaine.'),
 ...Object.entries(domains).map(([label,id])=>section(id,'metiers',label)),
 section('autre','metiers','Autres métiers'),
 section('territoires',null,'Territoires','Parcs, paysages, villes et patrimoine de la RDC.'),
 section('projets',null,'Projets','Les projets éducatifs, culturels et d’entreprise.'),
 section('visites-360',null,'Visites à 360°','Des visites à explorer sur un écran ou avec un casque.'),
 // The categories of the catalogue become the most precise sections, under the same id.
 ...contentCategories.filter(category=>groups[category.group]).map(category=>section(category.id,groups[category.group],category.label)),
];

/** Topics cut across sections. The categories give a first set to entries nobody has tagged yet. */
const topics:{id:string;label:string;categories:string[]}[]=[
 {id:'securite-prevention',label:'Sécurité et prévention',categories:['securite','btp-securite-gestion','env-pollution-hse']},
 {id:'eau',label:'Eau',categories:['eaux-paysages','env-eau-assainissement','agri-peche']},
 {id:'nature-biodiversite',label:'Nature et biodiversité',categories:['parcs-reserves','jardins','env-conservation','env-forets']},
 {id:'culture-patrimoine',label:'Culture et patrimoine',categories:['culture-musees','patrimoine','tour-guides-patrimoine','projet-culturel']},
 {id:'energie-climat',label:'Énergie et climat',categories:['env-energie-climat']},
 {id:'machines-equipements',label:'Machines et équipements',categories:['extraction','maintenance','agri-equipements','btp-equipements']},
 {id:'etudes-recherche',label:'Études et recherche',categories:['exploration','agri-agronomie','env-etudes-gouvernance','btp-conception']},
 {id:'accueil-voyages',label:'Accueil et voyages',categories:['tour-hebergement','tour-voyages','tour-restauration','tour-animation-evenementiel']},
 {id:'gestion-commerce',label:'Gestion et commerce',categories:['agri-gestion','logistique','tour-developpement-promotion']},
];

export const builtInTerms:LibraryTerm[]=[...sections,...topics.map(topic=>({id:topic.id,parentId:null,label:topic.label,description:'',kind:'sujet' as const}))]
 .map((term,index)=>({...term,slug:term.id,labelEn:'',image:'',position:(index+1)*10,hidden:false,version:0,builtIn:true}));
export function defaultSubjects(category:string){return topics.filter(topic=>topic.categories.includes(category)).map(topic=>topic.id)}

export function sortTerms(terms:LibraryTerm[]){return [...terms].sort((a,b)=>a.position-b.position||a.label.localeCompare(b.label,'fr'))}
export function childTerms(terms:LibraryTerm[],kind:TermKind,parentId:string|null){return sortTerms(terms.filter(term=>term.kind===kind&&term.parentId===parentId))}
/** From the top section down to the term itself. */
export function termPath(terms:LibraryTerm[],id:string):LibraryTerm[]{
 const path:LibraryTerm[]=[];
 for(let term=terms.find(item=>item.id===id);term&&!path.includes(term);){path.unshift(term);const parent:string|null=term.parentId;term=terms.find(item=>item.id===parent)}
 return path;
}
export function termHeight(terms:LibraryTerm[],id:string):number{return 1+Math.max(0,...terms.filter(term=>term.parentId===id).map(term=>termHeight(terms,term.id)))}
/** The whole tree in reading order, for menus. */
export function termTree(terms:LibraryTerm[],kind:TermKind,parentId:string|null=null,depth=0):{term:LibraryTerm;depth:number}[]{
 return childTerms(terms,kind,parentId).flatMap(term=>[{term,depth},...termTree(terms,kind,term.id,depth+1)]);
}
export function termOption(term:LibraryTerm,depth:number){return '\u00a0\u00a0\u00a0'.repeat(depth)+term.label+(term.hidden?' (masqué)':'')}
export function slugFrom(text:string,fallback:string){
 return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,'-').slice(0,80).replace(/^-|-$/g,'')||fallback;
}
