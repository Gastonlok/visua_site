import {homeHeroVisual} from './hero-default';
import {z} from 'zod';
import {careerHeroes,territoryHeroes} from './section-heroes';
export type PageVisual={kind:'image'|'video';url:string;poster:string;alt:string;credit:string;source:string;rightsConfirmed:boolean};
export type VisualEntry={value:PageVisual|null;version:number};
export type VisualMap=Record<string,VisualEntry>;
export type VisualSlot={id:string;page:string;label:string;href:string;fallback:PageVisual};
const river={url:'/images/hero.webp',alt:'La rivière Lukenie au milieu de la forêt en RDC',credit:'Rivière Lukenie · Valerius Tygart'};
const quarry={url:'/images/metier.webp',alt:'Engins au travail dans une carrière près de Goma',credit:'Carrière près de Goma · MONUSCO / Abel Kavanagh'};
const city={url:'/images/kinshasa.webp',alt:'Kinshasa et ses espaces verts',credit:'Kinshasa · Irene2005'};
const students={url:'/images/students-kinshasa.webp',alt:'Rencontre étudiante à Kinshasa en 2015',credit:'Rencontre étudiante, Kinshasa · Wouter / The EITI · 2015'};
const panorama={url:'/images/panorama-poster.webp',alt:'Passerelle de la Forest Tower au Danemark, panorama de démonstration',credit:'Forest Tower · Danemark · Stig Nygaard'};
const childrenVR={url:'/images/hero-enfants-vr.webp',alt:'Illustration d’enfants découvrant la réalité virtuelle avec une accompagnatrice',credit:'Illustration'};
export const homeCareers={url:'/images/hero-btp.webp',alt:'Deux professionnels du bâtiment examinent des plans sur un chantier',credit:'Illustration'};
export const homeTopics=[
 {id:'home.topic-parks',label:'Parcs et réserves',href:'/destinations?famille=parcs-reserves',
  visual:{url:'/images/anapi/virunga-gorilles.jpeg',alt:'Gorilles du parc des Virunga',credit:'Document touristique ANAPI'}},
 {id:'home.topic-culture',label:'Culture et musées',href:'/destinations?famille=culture-musees',
  visual:{url:'/images/anapi/ccapac.jpeg',alt:'Centre culturel et artistique des pays de l’Afrique centrale',credit:'Document touristique ANAPI'}},
 {id:'home.topic-heritage',label:'Villes et patrimoine',href:'/destinations?famille=patrimoine',
  visual:{url:'/images/anapi/mausolee-lumumba.jpeg',alt:'Mausolée Patrice-Emery Lumumba à Kinshasa',credit:'Document touristique ANAPI'}},
 {id:'home.topic-mines',label:'Métiers des mines',href:'/metiers?domaine=mines',visual:quarry},
 {id:'home.topic-agriculture',label:'Métiers de l’agriculture',href:'/metiers?domaine=agriculture',
  visual:{url:'/images/hero-agriculture.webp',alt:'Deux personnes examinent les cultures dans un champ',credit:'Illustration'}},
 {id:'home.topic-environment',label:'Métiers de l’environnement',href:'/metiers?domaine=environnement',
  visual:{url:'/images/anapi/mangroves.jpeg',alt:'Palétuviers du parc marin des Mangroves',credit:'Document touristique ANAPI'}},
 {id:'home.topic-places-kids',label:'La RDC pour les enfants',href:'/destinations/enfants',visual:childrenVR},
 {id:'home.topic-jobs-kids',label:'Les métiers pour les enfants',href:'/metiers/enfants',
  visual:{url:'/images/hero-btp.webp',alt:'Deux professionnels consultent les plans d’un chantier',credit:'Illustration'}},
 {id:'home.topic-schools',label:'Écoles & entreprises',href:'/organisations',visual:students},
];
function slot(id:string,page:string,label:string,href:string,visual:Partial<PageVisual>&{url:string;alt:string}):VisualSlot{return {id,page,label,href,fallback:{kind:'image',poster:'',credit:'',source:'',rightsConfirmed:true,...visual}}}
export const visualSlots:VisualSlot[]=[
 slot('home.hero','Accueil','Bannière principale','/',homeHeroVisual),
 slot('home.tourism','Accueil','Univers tourisme','/#tourisme',river),slot('home.careers','Accueil','Univers métiers','/#metiers',homeCareers),
 slot('home.mines','Accueil','Les métiers des mines','/#metiers',quarry),
 slot('home.partners','Accueil','Écoles, entreprises et groupes','/',childrenVR),
 ...homeTopics.map(topic=>slot(topic.id,'Accueil · Rubriques',topic.label,'/#rubriques',topic.visual)),
 slot('page.metiers','Métiers','Bannière','/metiers',quarry),slot('page.destinations','Tourisme','Bannière','/destinations',river),slot('page.catalogue','Catalogue','Bannière','/catalogue',river),slot('page.experiences','Expériences','Bannière','/experiences',river),
 ...Object.entries(careerHeroes).map(([key,h])=>slot('career.'+key,'Métiers',h.eyebrow||key,'/metiers?domaine='+key,{url:h.image,alt:h.alt,credit:h.credit})),
 ...Object.entries(territoryHeroes).map(([key,h])=>slot('territory.'+key,'Tourisme',h.eyebrow||key,'/destinations?famille='+key,{url:h.image,alt:h.alt,credit:h.credit})),
 slot('page.actualite','Actualité','Bannière générale','/actualite',city),slot('news.careers','Actualité','Métiers','/actualite?theme=metiers',quarry),slot('news.places','Actualité','Territoires','/actualite?theme=territoires',river),
 slot('page.questions','Notre sélection','Bannière','/questions',city),
 slot('page.organisations','Organisations','Bannière','/organisations',students),slot('page.offres','Offres','Bannière','/offres',students),slot('page.contact','Contact','Bannière','/contact',city),slot('page.ressources','Aide','Bannière','/ressources',panorama),slot('page.about','À propos','Bannière','/qui-sommes-nous',city),
 slot('page.legal','Mentions légales','Bannière','/mentions-legales',city),slot('page.privacy','Confidentialité','Bannière','/confidentialite',river),slot('page.cookies','Cookies','Bannière','/cookies',river),
 slot('page.accessibility','Accessibilité','Bannière','/accessibilite',panorama),slot('page.credits','Crédits','Bannière','/credits',city),
 slot('page.login','Connexion','Bannière','/connexion',river),slot('page.register','Inscription','Bannière','/inscription',river),slot('page.notfound','Page introuvable','Bannière','/page-introuvable',river),
 slot('children.metiers','Enfants','Métiers','/metiers/enfants',river),slot('children.territoires','Enfants','Tourisme','/destinations/enfants',river),
];
export const visualSlotById=Object.fromEntries(visualSlots.map(s=>[s.id,s]));
const uuid='[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
export function visualImageId(url:string){return new RegExp('^/media-images/('+uuid+')$','i').exec(url)?.[1]||null}
export function visualVideoId(url:string){return new RegExp('^/media-files/('+uuid+')$','i').exec(url)?.[1]||null}
const knownImages=new Set(['/images/anapi/garamba-girafes.jpeg',...visualSlots.flatMap(s=>s.fallback.kind==='image'?[s.fallback.url]:[s.fallback.poster])]);
const knownVideos=new Set(visualSlots.filter(s=>s.fallback.kind==='video').map(s=>s.fallback.url));
const imageUrl=z.string().max(600).refine(url=>knownImages.has(url)||!!visualImageId(url),'Importez une image ou conservez l’image d’origine.');
const source=z.string().trim().max(600).refine(value=>{if(!value)return true;try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password}catch{return false}},'La source doit être une adresse HTTPS.');
export const pageVisualInput=z.object({kind:z.enum(['image','video']),url:z.string().max(600),poster:z.string().max(600),alt:z.string().trim().min(3).max(300),credit:z.string().trim().min(2).max(300),source,rightsConfirmed:z.literal(true)}).superRefine((v,ctx)=>{
 if(v.kind==='image'&&!imageUrl.safeParse(v.url).success)ctx.addIssue({code:'custom',path:['url'],message:'Importez une image valide.'});
 if(v.kind==='video'&&(!knownVideos.has(v.url)&&!visualVideoId(v.url)))ctx.addIssue({code:'custom',path:['url'],message:'Choisissez une vidéo dans la médiathèque.'});
 if(v.kind==='video'&&!imageUrl.safeParse(v.poster).success)ctx.addIssue({code:'custom',path:['poster'],message:'Une image de couverture est nécessaire pour la vidéo.'});
}).transform(v=>({...v,poster:v.kind==='image'?'':v.poster}));
export const pageVisualSaveInput=z.object({slot:z.string().refine(id=>Object.hasOwn(visualSlotById,id),'Emplacement inconnu.'),version:z.number().int().min(0),value:pageVisualInput.nullable()});
