import type {Locale} from './i18n/locale';

export const newsTopics = ['visua','territoires','metiers'] as const;
export type NewsTopic = typeof newsTopics[number];
export const topicLabels = {
 fr:{visua:'VISUA',territoires:'Tourisme',metiers:'Métiers'},
 en:{visua:'VISUA',territoires:'Tourism',metiers:'Careers'},
};
export const topicCovers = {
 visua:'/images/visua-vr.webp',
 territoires:'/images/hero.webp',
 metiers:'/images/metier.webp',
};
export type NewsTeaser = {
 id:string; title:string; topic:NewsTopic; summary:string;
 image:string; imageAlt:string; publishedAt:string|null;
};
export type NewsArticle = NewsTeaser & {
 body:string; imageCredit:string; version:number; updatedAt:string;
};
export function newsDate(date:string,locale:Locale){
 return new Intl.DateTimeFormat(locale==='en'?'en-GB':'fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Kinshasa'}).format(new Date(date));
}
export function newsUrl(id:string){return '/actualite/'+id}
export function newsExcerpt(article:Pick<NewsArticle,'body'|'summary'>){
 const text=article.body.replace(/\s+/g,' ').trim();
 return article.summary||(text.length<=160?text:text.slice(0,157).replace(/\s+\S*$/,'')+'…');
}
