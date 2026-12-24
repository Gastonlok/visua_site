import {ArrowRight,ArrowUpRight} from 'lucide-react';
import {publishedNews} from '@/db/news';
import {languageHref,type Locale} from '@/lib/i18n/locale';
import {newsDate,newsUrl,topicCovers,topicLabels,type NewsTopic} from '@/lib/news';
import Link from './site-link';
import './news.css';

type Story={id:string;title:string;topic:NewsTopic;image:string;href:string;publishedAt:string|null;summary?:string};

// While the journal is empty, link to real features without dating them as articles.
function highlights(en:boolean):Story[]{
 return [
  {id:'gallery',topic:'territoires',title:en?'Explore the DRC in pictures':'La RDC en images, des chutes de Zongo au parc de la Salonga',href:'/#immersion',image:'/images/anapi/salonga-bonobos.jpeg',publishedAt:null},
  {id:'mining',topic:'metiers',title:en?'Explore careers in mining':'De la géologie à la conduite d’engins, les métiers de la mine',href:'/metiers?domaine=mines',image:topicCovers.metiers,publishedAt:null},
  {id:'panorama',topic:'visua',title:en?'Try a 360° tour from your browser':'Une visite à 360° depuis votre navigateur',href:'/experiences/premiers-pas-en-360',image:'/images/panorama-poster.webp',publishedAt:null},
 ];
}

export async function NewsSection({locale,home=false,topic}:{locale:Locale;home?:boolean;topic?:NewsTopic}){
 const en=locale==='en';
 const local=(path:string)=>en?languageHref(path,locale):path;
 const {items,unavailable}=await publishedNews(topic,home?3:undefined);
 const stories:Story[]=items.map(item=>({...item,href:newsUrl(item.id)}));
 const empty=!stories.length;
 if(empty&&!unavailable)stories.push(...highlights(en).filter(item=>!topic||topic===item.topic));
 const Heading=home?'h3':'h2';
 return <section id="actualites" className={home?'home-section journal journal-home':'journal journal-index'} aria-labelledby="journal-title">
  <div className="journal-heading">
   <h2 id="journal-title">{home?(en?'Latest news':'Dernières actualités'):empty?(en?'Explore VISUA':'À découvrir sur VISUA'):(en?'All articles':'Les articles')}</h2>
   {home?<Link href={local('/actualite')}>{en?'All news':'Toutes les actualités'} <ArrowRight size={19} aria-hidden="true"/></Link>:
    <nav aria-label={en?'News categories':'Rubriques du journal'}>
     {([undefined,'territoires','metiers'] as const).map(key=><Link key={key||'all'} aria-current={topic===key?'page':undefined}
      href={local(key?'/actualite?theme='+key:'/actualite')}>{key?topicLabels[locale][key]:(en?'All':'Tout')}</Link>)}
    </nav>}
  </div>
  {unavailable?<p role="status">{en?'News is temporarily unavailable.':'Les actualités sont momentanément indisponibles.'}</p>:<>
   {empty&&!home&&<p>{en?'No news has been published here yet.':'Aucune actualité publiée dans cette rubrique pour le moment.'}</p>}
   <div className="journal-grid" data-count={stories.length}>
    {stories.map(({id,title,topic:category,image,href,publishedAt,summary})=><article key={id} data-reveal>
     <Link href={local(href)}>
      <div className="journal-photo"><img loading="lazy" src={image||topicCovers[category]} alt="" width="920" height="540"/></div>
      <div className="journal-copy">
       <div className="journal-meta"><span>{topicLabels[locale][category]}</span>
        {publishedAt&&<time dateTime={new Date(publishedAt).toISOString()}>{newsDate(publishedAt,locale)}</time>}
       </div>
       <Heading>{title}</Heading>
       {!home&&summary&&<p>{summary}</p>}
       <ArrowUpRight className="journal-arrow" size={23} aria-hidden="true"/>
      </div>
     </Link>
    </article>)}
   </div>
  </>}
 </section>;
}
