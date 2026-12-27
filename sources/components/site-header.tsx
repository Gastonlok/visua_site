'use client';

import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {usePathname} from 'next/navigation';
import {ArrowUpRight,BriefcaseBusiness,ChevronDown,Compass,Globe2,Rotate3d,HardHat,Home,Landmark,Leaf,LibraryBig,Menu,Newspaper,Pickaxe,Sprout,Users,Waves,X,Smile,type LucideIcon} from 'lucide-react';
import Link from './site-link';
import {VisuaLogo} from './visua-logo';
import {HeaderUtilities} from './header-utilities';
import {useLocale} from './language-provider';
import {translateNode} from '@/lib/i18n/tree';

type Entry={label:string;href:string;icon:LucideIcon};
const subscribeHydration=()=>()=>{};
const clientReady=()=>true;
const serverReady=()=>false;
const sections:{label:string;href:string;icon:LucideIcon;description:string;items:Entry[]}[]=[
 {label:'Accueil',href:'/',icon:Home,description:'Un métier, un territoire, une nouvelle perspective.',items:[{label:'Découvrir VISUA',href:'/',icon:Home},{label:'Toutes les découvertes',href:'/catalogue',icon:Compass},{label:'Aide & confort VR',href:'/ressources',icon:Globe2}]},
 {label:'Le tourisme',href:'/destinations',icon:Globe2,description:'Partez à la rencontre des paysages et des cultures de la RDC.',items:[{label:'Parcs et réserves',href:'/destinations?famille=parcs-reserves',icon:Leaf},{label:'Jardins botaniques',href:'/destinations?famille=jardins',icon:Sprout},{label:'Eaux et paysages',href:'/destinations?famille=eaux-paysages',icon:Waves},{label:'Culture et musées',href:'/destinations?famille=culture-musees',icon:Landmark},{label:'Villes et patrimoine',href:'/destinations?famille=patrimoine',icon:Home},{label:'Enfants',href:'/destinations/enfants',icon:Smile},{label:'Toutes les destinations',href:'/destinations',icon:Globe2}]},
 {label:'Les métiers',href:'/metiers',icon:BriefcaseBusiness,description:'Explorez les savoir-faire et trouvez votre voie.',items:[{label:'Mines',href:'/metiers?domaine=mines',icon:Pickaxe},{label:'Agriculture',href:'/metiers?domaine=agriculture',icon:Sprout},{label:'BTP',href:'/metiers?domaine=btp',icon:HardHat},{label:'Métiers du tourisme',href:'/metiers?domaine=tourisme',icon:Compass},{label:'Environnement',href:'/metiers?domaine=environnement',icon:Leaf},{label:'Enfants',href:'/metiers/enfants',icon:Smile},{label:'Tous les métiers',href:'/metiers',icon:BriefcaseBusiness}]},
 {label:'Médiathèque',href:'/mediatheque',icon:LibraryBig,description:'Lire, regarder, écouter et télécharger librement.',items:[{label:'Toute la médiathèque',href:'/mediatheque',icon:LibraryBig},{label:'Ressources sur les métiers',href:'/mediatheque/categories/metiers',icon:BriefcaseBusiness},{label:'Ressources sur le tourisme',href:'/mediatheque/categories/territoires',icon:Compass},{label:'Visites à 360°',href:'/mediatheque?format=360',icon:Rotate3d}]},
 {label:'Actualité',href:'/actualite',icon:Newspaper,description:'Les nouvelles de VISUA et les découvertes à suivre.',items:[{label:'Toute l’actualité',href:'/actualite',icon:Newspaper},{label:'Actualité des métiers',href:'/actualite?theme=metiers',icon:BriefcaseBusiness},{label:'Actualité des territoires',href:'/actualite?theme=territoires',icon:Globe2}]},
 {label:'Qui sommes-nous',href:'/qui-sommes-nous',icon:Users,description:'Découvrez notre démarche et construisons la suite ensemble.',items:[{label:'Notre mission',href:'/qui-sommes-nous',icon:Users},{label:'Écoles & entreprises',href:'/organisations',icon:Landmark},{label:'Nos offres',href:'/offres',icon:Compass},{label:'Nous contacter',href:'/contact',icon:ArrowUpRight}]},
];

export function Header({brand='VISUA'}:{brand?:string}){
 const locale=useLocale(),path=usePathname();
 const sectionLabel=(entry:typeof sections[number])=>locale==='en'&&entry.href==='/'?'Home':entry.label;
 const ready=useSyncExternalStore(subscribeHydration,clientReady,serverReady);
 const [active,setActive]=useState<number|null>(null),[mobile,setMobile]=useState(false);
 const root=useRef<HTMLElement>(null),triggers=useRef<(HTMLButtonElement|null)[]>([]);
 const hoverTimer=useRef<number|undefined>(undefined);
 const openedBy=useRef<'hover'|'mouse'|'manual'>('manual');
 const section=active===null?null:sections[active];
 function cancelHover(){window.clearTimeout(hoverTimer.current)}
 function close(restoreFocus=false){
  cancelHover();
  if(restoreFocus&&active!==null)triggers.current[active]?.focus();
  setActive(null);
 }
 function hoverSection(index:number,event:React.PointerEvent){
  if(event.pointerType!=='mouse'||!window.matchMedia('(min-width:961px) and (any-hover:hover)').matches)return;
  cancelHover();
  if(active===index)return;
  hoverTimer.current=window.setTimeout(()=>{
   const language=root.current?.querySelector<HTMLDetailsElement>('details.utility-language');
   if(language)language.open=false;
   openedBy.current='hover';
   setActive(index);
  },active===null?140:90);
 }
 function leaveSection(event:React.PointerEvent){
  if(event.pointerType!=='mouse')return;
  cancelHover();
  if(active===null||openedBy.current==='manual')return;
  hoverTimer.current=window.setTimeout(()=>{
   if(!root.current?.querySelector('#navigation-panel :focus-visible'))setActive(null);
  },200);
 }
 function toggleSection(index:number,event:React.MouseEvent){
  cancelHover();
  const mouse=event.detail>0&&window.matchMedia('(min-width:961px) and (hover:hover)').matches;
  const alreadyOpen=active===index&&openedBy.current!=='hover';
  openedBy.current=mouse?'mouse':'manual';
  setActive(alreadyOpen?null:index);
 }
 useEffect(()=>{
  const desktop=window.matchMedia('(min-width:961px)');
  function reset(){window.clearTimeout(hoverTimer.current);setActive(null);setMobile(false)}
  function outside(event:PointerEvent){if(!root.current?.contains(event.target as Node))reset()}
  function escape(event:KeyboardEvent){
   if(event.key==='Escape'&&!root.current?.contains(event.target as Node))reset();
  }
  document.addEventListener('pointerdown',outside);
  document.addEventListener('keydown',escape);
  desktop.addEventListener('change',reset);
  return ()=>{
   window.clearTimeout(hoverTimer.current);
   document.removeEventListener('pointerdown',outside);
   document.removeEventListener('keydown',escape);
   desktop.removeEventListener('change',reset);
  };
 },[]);
 return translateNode(<header ref={root} className="header editorial-header" onKeyDown={event=>{if(event.key==='Escape'){cancelHover();if(active!==null)close(true);else if(mobile){setMobile(false);root.current?.querySelector<HTMLButtonElement>('.editorial-menu-toggle')?.focus();}}}} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget)){close();setMobile(false);}}}>
  <div className="masthead" onPointerDown={()=>close()}>
   <Link href="/" className="brand official-brand" aria-label={brand+', accueil'}><VisuaLogo/></Link>
   <div className="masthead-signature"><span>Tourisme & métiers de la RDC</span></div>
   <div className="header-actions"><HeaderUtilities/><button className="editorial-menu-toggle" disabled={!ready} aria-label={mobile?'Fermer le menu':'Ouvrir le menu'} aria-expanded={mobile} aria-controls="primary-navigation" onClick={()=>{setMobile(!mobile);setActive(null);}}>{mobile?<X/>:<Menu/>}</button></div>
  </div>
  <nav id="primary-navigation" className={'editorial-navigation'+(mobile?' is-open':'')} aria-label="Navigation principale">
   {sections.map((item,index)=>{
    const Icon=item.icon;
    const current=path===item.href||(item.href!=='/'&&path.startsWith(item.href+'/'));
    return <button key={item.href} ref={node=>{triggers.current[index]=node;}} id={'nav-trigger-'+index}
     type="button" disabled={!ready} aria-expanded={active===index} aria-controls="navigation-panel"
     className={(current?'is-current ':'')+(active===index?'is-expanded':'')}
     onPointerEnter={event=>hoverSection(index,event)} onPointerLeave={leaveSection}
     onClick={event=>toggleSection(index,event)}>
     <Icon size={21} strokeWidth={1.6}/><span>{sectionLabel(item)}</span><ChevronDown className="nav-chevron" size={14}/>
    </button>;
   })}
  </nav>
  <div id="navigation-panel" className="navigation-panel" hidden={!section} onPointerEnter={cancelHover} onPointerLeave={leaveSection}>
   {section&&<section aria-labelledby={'nav-trigger-'+active}>
    <div className="navigation-panel-heading"><div><Link href={section.href} onClick={()=>{close();setMobile(false);}}><section.icon size={26} strokeWidth={1.5}/>{sectionLabel(section)}<ArrowUpRight size={19}/></Link><p>{section.description}</p></div><button type="button" className="navigation-close" aria-label="Fermer le sous-menu" onClick={()=>close(true)}><X size={24}/></button></div>
    <div className="navigation-panel-grid">{section.items.map(item=><Link key={item.href} href={item.href} onClick={()=>{close();setMobile(false);}}><item.icon size={25} strokeWidth={1.5}/><span>{item.label}</span><ArrowUpRight className="navigation-item-arrow" size={16}/></Link>)}</div>
   </section>}
  </div>
 </header>,locale);
}
