import {PageVisual} from './page-visual';
import {ArrowRight, ArrowUpRight, Compass, GraduationCap, HardHat, Headset, Leaf, Map, Monitor, Sprout} from 'lucide-react';
import Link from '@/components/site-link';
import {HeroMotion, HomeMotion} from '@/components/hero-motion';
import {translateNode} from '@/lib/i18n/tree';
import type {Locale} from '@/lib/i18n/locale';
import type {Experience} from '@/lib/models';
import {documentaryPhotos as photos} from '@/lib/documentary-photos';
import {QuestionCards} from '@/components/question-cards';
import {NewsSection} from './news-section';
import {DestinationGallery} from '@/components/destination-gallery';
import {destinationPhotos} from '@/lib/home-discoveries';
import {homeCareers, homeTopics} from '@/lib/page-visuals';
import {questions} from '@/lib/questions';

export function HomePage({items, unavailable, locale}: {items: Experience[]; unavailable: boolean; locale: Locale}) {
 const demo = items.find(item => item.slug === 'premiers-pas-en-360');
 return translateNode(<main id="main" className="immersive-home">
  <HomeMotion/>
  <section className="immersive-hero" aria-labelledby="home-title">
   <h1 id="home-title">Vivez le Congo.</h1>
   <HeroMotion locale={locale}/>
   <div className="hero-actions">
    <Link className="home-button primary" href="/destinations"><Compass size={19} aria-hidden="true"/>Explorer le tourisme</Link>
    <Link className="home-button light" href="/metiers"><HardHat size={19} aria-hidden="true"/>Découvrir les métiers</Link>
    {demo&&<Link className="hero-demo-link" href={'/experiences/'+demo.slug}><Headset size={18} aria-hidden="true"/>Découvrir la visite à 360°<ArrowRight size={16} aria-hidden="true"/></Link>}
   </div>
  </section>

  <section id="selection" className="selection-section" aria-labelledby="selection-title">
   <div className="selection-heading"><h2 id="selection-title">Notre sélection</h2><Link href="/questions" aria-label="Voir plus de questions">Voir plus</Link></div>
   <QuestionCards items={questions.slice(0,3)} locale={locale}/>
  </section>

  <section className="home-section universe-section" aria-labelledby="universes-title">
   <div className="home-section-heading" data-reveal><h2 id="universes-title">Deux univers à explorer</h2></div>
   <div className="universe-cards">
    <article className="universe-card" data-reveal>
     <PageVisual slot="home.tourism" src={photos.river.image} alt={photos.river.alt} width="1800" height="1350" loading="lazy"/>
     <div><h3>Le tourisme</h3><p>Parcs, villes, musées et paysages de la RDC.</p><Link className="home-button light" href="#tourisme">Explorer par région <ArrowRight size={17}/></Link></div>
    </article>
    <article className="universe-card" data-reveal>
     <PageVisual slot="home.careers" src={homeCareers.url} alt={homeCareers.alt} width="1536" height="1024" loading="lazy"/>
     <div><h3>Les métiers</h3><p>Des mines à l’agriculture, découvrez les savoir-faire.</p><Link className="home-button light" href="#metiers">Explorer par secteur <ArrowRight size={17}/></Link></div>
    </article>
   </div>
  </section>

  <DestinationGallery photos={destinationPhotos(items,locale)} locale={locale}/>

  <section className="home-section home-topics" id="rubriques" aria-labelledby="topics-title">
   <h2 id="topics-title">Choisissez la rubrique qui vous intéresse</h2>
   <ul className="topic-grid" data-reveal>
    {homeTopics.map(({id,label,href,visual})=><li key={id} data-topic={id}>
     <PageVisual slot={id} src={visual.url} alt="" width="810" height="266" loading="lazy"/>
     <Link href={href}><span>{label}</span><i className="topic-arrow" aria-hidden="true"><ArrowUpRight size={18}/></i></Link>
    </li>)}
   </ul>
  </section>

  <NewsSection locale={locale} home/>

  <section id="metiers" className="home-section careers-section" aria-labelledby="careers-title">
   <div className="career-feature" data-reveal>
    <div className="career-feature-image"><PageVisual slot="home.mines" src={photos.quarry.image} alt={photos.quarry.alt} width="780" height="520" loading="lazy"/><span>À LA UNE · LES MÉTIERS</span></div>
    <div className="career-feature-copy"><span className="home-eyebrow">LES MÉTIERS DES MINES</span><h2 id="careers-title">Un monde de<br/>savoir-faire<br/>à explorer.</h2><p>Géologie, conduite d’engins, maintenance : découvrez les femmes, les hommes et les compétences qui font vivre le secteur minier.</p><Link className="home-button primary" href="/metiers?domaine=mines">Explorer les métiers miniers <ArrowRight size={17}/></Link><Link className="home-text-link" href="/metiers">Voir tous les métiers <ArrowRight size={17}/></Link></div>
   </div>
   <nav className="career-fields" aria-label="Explorer les secteurs"><span>Et aussi</span>{[{id:'agriculture',title:'Agriculture',icon:Sprout},{id:'btp',title:'Bâtiment & travaux publics',icon:HardHat},{id:'tourisme',title:'Tourisme',icon:Map},{id:'environnement',title:'Environnement',icon:Leaf}].map(({icon:Icon,...field})=><Link key={field.id} href={'/metiers?domaine='+field.id}><Icon size={24} strokeWidth={1.5} aria-hidden="true"/>{field.title}<ArrowRight size={16} aria-hidden="true"/></Link>)}</nav>
  </section>

  {unavailable && <div className="home-catalogue-status" role="status"><p>Les fiches du catalogue sont momentanément indisponibles. <Link href="/contact">Contactez l’équipe</Link> pour préparer votre découverte.</p></div>}

  <section className="home-section possibility-section" aria-labelledby="possibility-title">
   <div className="home-section-heading" data-reveal><h2 id="possibility-title">La découverte,<br/>à votre façon.</h2></div>
   <div className="possibility-grid">
    {[{icon:Monitor,title:'Simplement, depuis chez vous.',text:'Un ordinateur ou un téléphone suffit pour commencer à explorer.'},{icon:Compass,title:'Suivez votre curiosité.',text:'Choisissez une destination, un métier ou un panorama à découvrir à votre rythme.'},{icon:GraduationCap,title:'Encore mieux, ensemble.',text:'Préparez une séance pour votre classe, votre groupe ou votre équipe.'}].map(({icon:Icon,title,text})=><article key={title} data-reveal><Icon size={32} strokeWidth={1.3}/><h3>{title}</h3><p>{text}</p></article>)}
   </div>
  </section>

  <section className="home-partners" aria-labelledby="partners-title">
   <PageVisual slot="home.partners" src="/images/hero-enfants-vr.webp" alt="Illustration d’enfants découvrant la réalité virtuelle avec une accompagnatrice" width="1536" height="1024" loading="lazy"/>
   <div data-reveal><span className="home-eyebrow">ÉCOLES · ENTREPRISES · GROUPES</span><h2 id="partners-title">De nouvelles<br/>perspectives.<br/>À partager.</h2><p>Faites entrer la découverte dans votre classe ou votre organisation.</p><Link className="home-button primary" href="/contact?objet=demonstration">Préparer une séance <ArrowRight size={17}/></Link><Link className="home-text-link" href="/organisations">Découvrir l’accompagnement</Link></div>
  </section>
 </main>,locale);
}
