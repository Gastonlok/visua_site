import {ArrowRight} from 'lucide-react';
import Link from '@/components/site-link';
import {CategoryIcon} from '@/app/ui';
import {categoryOf} from '@/lib/catalogue-groups';
import {domainOf} from '@/lib/catalogue-metadata';
import {translateNode} from '@/lib/i18n/tree';
import type {Locale} from '@/lib/i18n/locale';
import type {Experience} from '@/lib/models';

const formatLabels: Record<Experience['format'], string> = {text: 'Fiche à lire', panorama: 'Panorama 360°', video360: 'Vidéo 360°', video: 'Vidéo classique'};

/** Illustrated entries first, so each rail opens on photographs rather than placeholders. */
export function railSelection(items: Experience[], limit = 10) {
 return [...items.filter(item => item.image), ...items.filter(item => !item.image)].slice(0, limit);
}

/** One horizontally scrollable row of media cards, in the manner of a video library shelf. */
export function MediaRail({id, title, href, items, locale}: {id: string; title: string; href: string; items: Experience[]; locale: Locale}) {
 if (!items.length) return null;
 return translateNode(<section className="media-rail" aria-labelledby={id}>
  <div className="media-rail-head">
   <h3 id={id}>{title}</h3>
   <Link className="media-rail-more" href={href}>Tout voir <ArrowRight size={16} aria-hidden="true"/></Link>
  </div>
  <ul className="media-rail-track" role="list">
   {items.map(item => <li key={item.id}>
    <Link className="media-card" href={'/experiences/' + item.slug}>
     <span className="media-thumb">
      {item.image
       ? <img src={item.image} alt="" loading="lazy" width="480" height="270"/>
       : <span className="media-art" data-domain={domainOf(item) || 'territoire'} aria-hidden="true"><CategoryIcon category={categoryOf(item)} size={46}/></span>}
      <span className="media-badge">{formatLabels[item.format]}</span>
      {item.duration && <span className="media-duration">{item.duration}</span>}
     </span>
     <span className="media-kicker">{item.sector}</span>
     <strong>{item.title}</strong>
    </Link>
   </li>)}
  </ul>
 </section>, locale);
}
