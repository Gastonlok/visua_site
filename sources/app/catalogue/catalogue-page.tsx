import {SectionHero} from '@/components/section-hero';
import {careerHeroes,territoryHeroes} from '@/lib/section-heroes';
import Link from '@/components/site-link';
import { Card,Unavailable } from '@/app/ui';
import { listExperiences } from '@/lib/content';
import { getLocale } from '@/lib/i18n/server';
import { translateNode } from '@/lib/i18n/tree';
import { domains,provinces,domainOf } from '@/lib/catalogue-metadata';
import {Pickaxe,Sprout,Compass,Leaf,HardHat} from 'lucide-react';
import { filterCatalogue,queryValue,type SearchParams } from '@/lib/catalogue-query';
import { catalogueGroups } from '@/lib/catalogue-groups';
import {sectionResources} from '../mediatheque/resources-block';
import './catalogue.css';

const formatOptions = [
 ['text','Fiche à lire'],['panorama','Panorama 360°'],['video360','Vidéo 360°'],['video','Vidéo classique'],
] as const;

export default async function CataloguePage({params,kind='all',path='/catalogue'}:{params:SearchParams;kind?:string;path?:string}){
 const locale=await getLocale(),result=await listExperiences();
 const tourism=kind==='destination';
 const scopedParams=tourism?{...params,type:'destination',domaine:''}:kind==='metier'?{...params,type:'metier'}:params;
 const filtered=filterCatalogue(result.items,scopedParams,kind);
 const scope=result.items.filter(item=>kind==='all'||item.kind===kind);
 const families=tourism?catalogueGroups(kind,scope):[];
 const formats=formatOptions.filter(([value])=>kind==='all'||scope.some(item=>item.format===value)||queryValue(params,'format')===value);
 const showFormat=formats.length>1||!!queryValue(params,'format');
 const placeholder=tourism?'Un parc, une ville, un musée…':kind==='metier'?'Un métier, une compétence…':'Un métier, un lieu, une compétence…';
 const careers=result.items.filter(e=>e.kind==='metier');
 const activeDomain=queryValue(params,'domaine');
 const domainIcons={btp:HardHat,mines:Pickaxe,agriculture:Sprout,tourisme:Compass,environnement:Leaf};
 const domainHref=(domain:string)=>{const q=new URLSearchParams();for(const [key,value]of Object.entries(params))if(typeof value==='string'&&!['page','domaine','famille','type'].includes(key))q.set(key,value);q.set('lang',locale);if(domain)q.set('domaine',domain);return path+'?'+q.toString()};
 const themedHero=kind==='metier'?careerHeroes[activeDomain]:kind==='destination'?territoryHeroes[queryValue(params,'famille')]:undefined;
 const title=kind==='metier'?'Découvrez les métiers.':kind==='destination'?'Explorez le tourisme en RDC.':'Toutes les découvertes.';
 const visual=kind==='metier'?{src:'/images/metier.webp',alt:'Engins au travail dans une carrière près de Goma',caption:'Carrière près de Goma · MONUSCO / Abel Kavanagh'}:{src:'/images/hero.webp',alt:'La rivière Lukenie au milieu de la forêt en RDC',caption:'Rivière Lukenie · Valerius Tygart'};
 const pagination=(page:number)=>{const q=new URLSearchParams();for(const [key,value]of Object.entries(scopedParams))if(typeof value==='string'&&value)q.set(key,value);q.set('page',String(page));q.set('lang',locale);return path+'?'+q.toString()+'#catalogue-results'};
 return translateNode(<main id="main" className={'page-main catalogue-page'+(kind==='metier'?' career-catalogue':'')}>{kind==='metier'||kind==='destination'?<>
 <SectionHero slot={themedHero?(kind==='metier'?'career.'+activeDomain:'territory.'+queryValue(params,'famille')):kind==='metier'?'page.metiers':'page.destinations'} locale={locale} {...(themedHero||{title,description:kind==='metier'?'Mines, agriculture, BTP, tourisme et environnement : explorez les missions, les savoir-faire et les environnements de travail.':'Des forêts aux rivières, des villes aux grands espaces : découvrez la richesse des territoires de la RDC.',image:visual.src,alt:visual.alt,credit:visual.caption,eyebrow:kind==='metier'?'MÉTIERS & SAVOIR-FAIRE':'TOURISME · RÉPUBLIQUE DÉMOCRATIQUE DU CONGO'})} action={{label:kind==='metier'?'Explorer les métiers':'Explorer les destinations',href:'#catalogue-filters'}}/>
 {kind==='metier'&&(!activeDomain||activeDomain==='all')&&!queryValue(params,'q')&&<section className="career-spotlight" aria-labelledby="mining-spotlight-title"><div><span className="eyebrow">À LA UNE DANS LES MÉTIERS</span><h2 id="mining-spotlight-title">Les métiers des mines</h2><p>Géologie, maintenance, conduite et sécurité : explorez les missions et les savoir-faire du secteur minier.</p></div><Link className="documentary-button yellow" href={domainHref('mines')}>Explorer les métiers miniers</Link></section>}
 {kind==='metier'&&<nav className="career-domain-nav" aria-label="Domaines des métiers"><Link href={domainHref('')} aria-current={!activeDomain||activeDomain==='all'?'page':undefined}>Tous les métiers <span>{result.unavailable?'—':careers.length}</span></Link>{domains.map(d=>{const Icon=domainIcons[d.id];return <Link key={d.id} href={domainHref(d.id)} aria-current={activeDomain===d.id?'page':undefined}><Icon size={19} aria-hidden="true"/>{d.label}<span>{result.unavailable?'—':careers.filter(e=>domainOf(e)===d.id).length}</span></Link>})}</nav>}
 </>:<SectionHero slot={path==='/experiences'?'page.experiences':'page.catalogue'} locale={locale} title={title} description="Des fiches documentées pour découvrir la RDC et une démonstration pour essayer le panorama 360°." image="/images/hero.webp" alt="La rivière Lukenie au milieu de la forêt en RDC" eyebrow="MÉTIERS · TERRITOIRES · PROJETS" credit="Rivière Lukenie · Valerius Tygart" action={{label:'Explorer le catalogue',href:'#catalogue-filters'}}/>}
 <form id="catalogue-filters" className="public-filters" method="get" action={path+'#catalogue-filters'}>
 <input type="hidden" name="lang" value={locale}/>{!tourism&&queryValue(params,'famille')&&<input type="hidden" name="famille" value={queryValue(params,'famille')}/>}
 <label>Rechercher<input name="q" defaultValue={queryValue(params,'q')} maxLength={200} placeholder={placeholder}/></label>
 {kind==='all'&&<label>Type<select name="type" defaultValue={queryValue(params,'type')||kind}><option value="all">Tous les types</option><option value="metier">Métier</option><option value="destination">Territoire</option><option value="projet">Projet</option><option value="demo">Démonstration</option></select></label>}
 <label>Province<select name="province" defaultValue={queryValue(params,'province')}><option value="">Toutes les provinces</option>{provinces.map(p=><option key={p}>{p}</option>)}</select></label>
 {tourism?<label>Type de lieu<select name="famille" defaultValue={queryValue(params,'famille')||'all'}>{families.map(group=><option key={group.id} value={group.id}>{group.label}</option>)}</select></label>:
 <label>Domaine<select name="domaine" defaultValue={queryValue(params,'domaine')}><option value="">Tous les domaines</option>{domains.map(d=><option key={d.id} value={d.id}>{d.label}</option>)}</select></label>}
 {showFormat&&<label>Format<select name="format" defaultValue={queryValue(params,'format')}><option value="">Tous les formats</option>{formats.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
 <div className="filter-actions"><button className="btn dark" type="submit">Filtrer</button><Link className="under-link" href={path+'#catalogue-filters'}>Réinitialiser</Link></div>
 </form>
 {result.unavailable?<Unavailable/>:<><p id="catalogue-results" className="catalogue-summary" role="status">{filtered.total} {locale==='en'?(filtered.total===1?'result':'results'):(filtered.total===1?'résultat':'résultats')}</p>
 {!filtered.total?<div className="notice"><h2>Aucun résultat</h2><p>Essayez un autre mot-clé ou élargissez les filtres.</p></div>:<div className="card-grid">{filtered.items.map(e=><Card key={e.id} item={e}/>)}</div>}
 <nav className="pagination" aria-label="Pagination">{filtered.page>1&&<Link className="btn dark" href={pagination(filtered.page-1)}>Précédent</Link>}<span>Page {filtered.page} / {filtered.pages}</span>{filtered.page<filtered.pages&&<Link className="btn dark" href={pagination(filtered.page+1)}>Suivant</Link>}</nav></>}
 {(kind==='metier'||kind==='destination')&&filtered.page===1&&await sectionResources(kind,queryValue(params,tourism?'famille':'domaine'),locale)}
 <div className="catalogue-note"><p>Un métier à faire découvrir ou un territoire à valoriser ?</p><Link className="under-link" href="/contact">Parlons de votre projet</Link></div>
 </main>,locale);
}
