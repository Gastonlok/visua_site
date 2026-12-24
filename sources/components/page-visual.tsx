'use client';
import {usePageVisualOverride} from './page-visuals-provider';
import {HeroMotion} from './hero-motion';
import {useLocale} from './language-provider';
import {t} from '@/lib/i18n/text';
export function PageVisual({slot,...props}:{slot:string}&React.ImgHTMLAttributes<HTMLImageElement>){
 const override=usePageVisualOverride(slot),locale=useLocale();
 if(override?.kind==='video')return <HeroMotion key={override.url} locale={locale} visual={override} hero={false} priority={props.fetchPriority==='high'}/>;
 return <img {...props} src={override?.url||props.src} srcSet={override?undefined:props.srcSet} alt={override?.alt||props.alt}/>;
}
export function VisualCredit({slot,fallback}:{slot:string;fallback:string}){
 const visual=usePageVisualOverride(slot),locale=useLocale(),credit=visual?.credit||t(fallback,locale);
 return visual?.source?<a href={visual.source} target="_blank" rel="noreferrer">{credit}</a>:<>{credit}</>;
}
