import {SectionHero} from '@/components/section-hero';
import {careerHeroes} from '@/lib/section-heroes';
import {notFound} from 'next/navigation';
import Link from '@/components/site-link';
import {getExperience} from '@/lib/content';
import {getLocale} from '@/lib/i18n/server';
import {translateNode} from '@/lib/i18n/tree';
import {t} from '@/lib/i18n/text';
import {pageMetadata, ficheJsonLd, hasEnglishVersion, safeJsonLd} from '@/lib/seo';
import {domainOf} from '@/lib/catalogue-metadata';
import {documentaryPhotos} from '@/lib/documentary-photos';
import Viewer from '@/app/viewer';
import {FavoriteButton} from '@/components/favorites';
import {formatBytes} from '@/lib/media-assets';
import {ficheResources} from '@/app/mediatheque/resources-block';

export const dynamic = 'force-dynamic';
export async function generateMetadata({params}: {params: Promise<{slug: string}>}) {
 const {slug} = await params, e = await getExperience(slug);
 if (!e) return {title: 'Fiche introuvable', robots: {index: false, follow: false}};
 const locale=await getLocale(),translated=hasEnglishVersion(e);
 const fallback=e.kind==='metier'?careerHeroes[domainOf(e)]:undefined;
 const title=t(e.title,locale);
 const suffix=e.kind==='metier'&&title.length<48?(locale==='en'?' in the DRC':' en RDC'):'';
 const customTitle=e.seoTitle&&t(e.seoTitle,locale);
 const customDescription=e.seoDescription&&t(e.seoDescription,locale);
 return pageMetadata('/experiences/'+slug,
  customTitle&&(locale==='fr'||customTitle!==e.seoTitle)?customTitle:title+suffix,
  customDescription&&(locale==='fr'||customDescription!==e.seoDescription)?customDescription:e.description,
  locale,{translated,image:e.image||fallback?.image||documentaryPhotos.river.image,
   imageAlt:e.image?e.imageAlt||e.title:fallback?.alt||documentaryPhotos.river.alt});
}
export default async function Page({params}: {params: Promise<{slug: string}>}) {
 const {slug} = await params, e = await getExperience(slug);
 if (!e) notFound();
 const locale = await getLocale(), contentLocale = locale === 'en' && !hasEnglishVersion(e) ? 'fr' : locale;
 const career = e.kind === 'metier', hasMedia = e.format !== 'text';
 // An explicitly captioned context photo never substitutes for a claimed recording of this profession.
 const contextPhoto = career && domainOf(e) === 'mines' && !e.image ? documentaryPhotos.quarry : undefined;
 const contextHero=career?careerHeroes[domainOf(e)]:undefined;
 const fallback=contextPhoto|| (contextHero?{image:contextHero.image,alt:contextHero.alt,credit:contextHero.credit||''}:documentaryPhotos.river);
 const poster=e.image||fallback.image;
 const heroAlt=e.image?(e.imageAlt||e.title):fallback.alt;
 const heroCredit=e.image?e.imageCredit:'Photographie de contexte : '+fallback.credit;

 return translateNode(<main id="main" className="page-main experience-detail">
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html: safeJsonLd(ficheJsonLd(e, contentLocale))}}/>
  <SectionHero slot={'fiche.'+e.id} locale={locale} title={e.title} description={e.description} eyebrow={e.location} image={poster} alt={heroAlt} credit={heroCredit} source={e.image?e.imageSource:undefined}>
    <div className="detail-badges"><span className="pill">{e.format === 'text' ? 'Fiche à lire' : e.format === 'panorama' ? 'Panorama 360°' : e.format === 'video360' ? 'Vidéo 360°' : 'Vidéo classique'}</span><span className="pill">{e.duration}</span><span className="pill">{contentLocale === 'en' ? 'English' : 'Français'}</span></div>
    <div className="detail-keep"><FavoriteButton slug={e.slug} title={e.title}/><Link className="favorite-button" href={'/mediatheque/' + e.slug}>Version légère à imprimer</Link></div>
    {career && <div className="detail-actions"><a className="documentary-button copper" href="#formations">Préparer sa formation</a><Link className="documentary-button outline" href={'/contact?objet=demonstration&fiche=' + encodeURIComponent(e.id)}>Réserver une séance</Link></div>}
  </SectionHero>
  <nav className="bread" aria-label="Fil d’Ariane"><Link href="/">Accueil</Link><span>/</span><Link href={career ? '/metiers' : e.kind === 'destination' ? '/destinations' : '/experiences'}>{career ? 'Métiers' : e.kind === 'destination' ? 'Territoires' : 'Expériences'}</Link><span>/</span><span>{e.title}</span></nav>
  {hasMedia && <>
   <Viewer experience={e}/>
   {e.image && (e.imageCredit || e.imageSource) && <p className="credits-line">Image : {e.imageCredit} {e.imageSource && <a href={e.imageSource} target="_blank" rel="noreferrer">Source et droits</a>}</p>}
   <section className="visit-outline" aria-labelledby="visit-title"><h2 id="visit-title">Comment explorer cette expérience</h2>
    {e.slug === 'premiers-pas-en-360' && <p>Panorama de démonstration : Forest Tower, Danemark. Une prise en main du lecteur, hors RDC.</p>}
    <ol><li><strong>Observer</strong><span>{(e.format === 'video' || e.format === 'video360') ? 'Lancez la vidéo à votre rythme avec les commandes du lecteur.' : 'Lancez le panorama, puis regardez autour de vous avec la souris, le doigt ou les flèches.'}</span></li><li><strong>Repérer</strong><span>{e.points.length > 0 ? 'Ouvrez les points d’intérêt pour découvrir les repères proposés.' : 'Repérez les éléments du lieu et les détails qui vous intéressent.'}</span></li><li><strong>Échanger</strong><span>Revenez à la fiche pour discuter de vos observations et préparer vos questions.</span></li></ol>
   </section>
  </>}
  <nav className="detail-jump" aria-label="Dans cette fiche"><a href="#role">{career ? 'Son rôle' : 'La découverte'}</a>{e.skills.length > 0 && <a href="#competences">{career ? 'Compétences' : 'Repères'}</a>}{career && <a href="#formations">Formations</a>}{hasMedia && <a href="#alternative">Version textuelle</a>}</nav>
  <div className="detail-body">
   <article lang={contentLocale}>
    <section id="role"><h2>{career ? 'Son rôle' : e.kind === 'destination' ? 'Découvrir le territoire' : 'Découvrir cette expérience'}</h2>
     {contentLocale !== locale && <p className="notice">This content is currently available in French.</p>}
     {e.body.split(/\n\s*\n|\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
    </section>
    {e.skills.length > 0 && <section id="competences"><h2>{career ? 'Compétences' : 'Les repères à retenir'}</h2><ul className="detail-competencies">{e.skills.map(skill => <li key={skill}>{skill}</li>)}</ul></section>}
    {career && <section id="formations"><h2>Formations : préparer son parcours</h2><p>La découverte du métier aide à préciser ton projet. Pour choisir une formation, prépare ces questions avec un établissement ou un conseiller d’orientation.</p>
     <ul className="training-questions"><li>Quel diplôme est demandé et quelles sont les conditions d’admission ?</li><li>Quelles compétences pratiques développe-t-on pendant la formation ?</li><li>Quels stages, équipements et enseignements de sécurité sont prévus ?</li><li>Quelle reconnaissance du diplôme et quels débouchés peut-on vérifier ?</li></ul>
     <p>Les cursus disponibles en RDC restent à documenter pour cette fiche. Les sources ci-dessous donnent des repères sur le métier ; elles ne constituent pas une offre de formation locale.</p>
    </section>}
    {!!e.provinces?.length && <section className="detail-provinces"><h2>Provinces</h2>{e.provinces.map(province => <Link className="province-link" key={province} href={'/destinations?province=' + encodeURIComponent(province)}>{province}</Link>)}{e.provinceNote && <p>{e.provinceNote}</p>}</section>}
    {!!e.sources?.length && <section className="detail-sources"><h2>Pour approfondir</h2><ul>{e.sources.map((source, i) => <li key={i}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>{source.page && ' · ' + source.page}</li>)}</ul></section>}
    {!!e.attachments?.length && <section className="detail-sources detail-downloads"><h2>Documents à consulter</h2><ul>{e.attachments.map(attachment => <li key={attachment.assetId}><a href={attachment.url} target="_blank" rel="noreferrer">{attachment.title}</a><span>PDF · {formatBytes(attachment.size)}</span></li>)}</ul></section>}
    {!!e.provinceSources?.length && <section className="detail-sources"><h2>Références géographiques</h2><ul>{e.provinceSources.map((source, i) => <li key={i}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul></section>}
    {hasMedia && <section id="alternative" className="detail-sources"><h2>Alternative textuelle</h2>{(e.transcript || e.body).split(/\n\s*\n|\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}<p className="small">Média : {e.mediaCredit}. {e.mediaSource && <a href={e.mediaSource}>Source</a>} · {e.capturedAt}</p></section>}
   </article>
   <aside className="detail-aside"><span className="eyebrow">POUR VOTRE PUBLIC</span><h2>Comprendre ensemble.</h2><p>École, centre de formation ou entreprise : préparons une séance autour de vos questions et de votre public.</p><Link className="documentary-button copper" href={'/contact?objet=demonstration&fiche=' + encodeURIComponent(e.id)}>Réserver une séance</Link><p className="small">La date, le format et les conditions sont confirmés après échange avec l’équipe.</p><dl className="info-list"><div><dt>Lecture des fiches</dt><dd>Accès libre</dd></div><div><dt>Casque</dt><dd>Non obligatoire</dd></div></dl>{hasMedia && <><p>Le média se charge à votre demande. La description reste disponible sans 3D.</p><a className="under-link" href="#alternative">Lire l’alternative textuelle</a><p className="small">Faites une pause au moindre inconfort. La compatibilité casque doit être validée sur l’appareil utilisé.</p></>}</aside>
  </div>
  {await ficheResources(e,locale)}
 </main>, locale);
}
