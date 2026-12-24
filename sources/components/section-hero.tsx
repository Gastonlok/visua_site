import {PageVisual,VisualCredit} from './page-visual';
import Link from '@/components/site-link';
import {translateNode} from '@/lib/i18n/tree';
import type {Locale} from '@/lib/i18n/locale';
export type HeroContent={title:string;description:string;image:string;alt:string;eyebrow?:string;credit?:string};
export function SectionHero({slot='page.catalogue',title,description,image,alt,eyebrow,credit,locale='fr',action,children,source}:{
 slot?:string;locale?:Locale;action?:{label:string;href:string};children?:React.ReactNode;source?:string;
}&HeroContent){
 return translateNode(<section className="catalogue-hero section-hero" aria-label={title}>
  <figure className="section-hero-visual">
   <PageVisual slot={slot} className="catalogue-hero-image" src={image} alt={alt} width={1800} height={1000} sizes="100vw" fetchPriority="high"/>
   {credit&&<figcaption className="catalogue-hero-credit"><VisualCredit slot={slot} fallback={credit}/> · {source?<a href={source} target="_blank" rel="noreferrer">Source et droits</a>:<Link href="/credits">Crédits</Link>}</figcaption>}
  </figure>
  <div className="section-hero-shade" aria-hidden="true"/>
  <div className="catalogue-hero-copy">
   {eyebrow&&<span className="eyebrow">{eyebrow}</span>}
   <h1>{title}</h1>{description&&<p>{description}</p>}
   {action&&<Link className="btn catalogue-hero-action" href={action.href}>{action.label}</Link>}
   {children}
  </div>
 </section>,locale);
}
