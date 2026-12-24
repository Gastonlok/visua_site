'use client';

import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {CircleUserRound, Search, X} from 'lucide-react';
import Link from './site-link';
import {LanguageSwitch, useLocale} from './language-provider';
import {translateNode} from '@/lib/i18n/tree';

const subscribeHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function HeaderUtilities() {
 const ready = useSyncExternalStore(subscribeHydration, clientReady, serverReady);
 const locale = useLocale();
 const [searchOpen, setSearchOpen] = useState(false);
 const root = useRef<HTMLDivElement>(null);
 const input = useRef<HTMLInputElement>(null);
 const searchToggle = useRef<HTMLButtonElement>(null);

 useEffect(() => {
  const closeOutside = (event: PointerEvent) => {
   if (root.current?.contains(event.target as Node)) return;
   setSearchOpen(false);
   const language = root.current?.querySelector('details');
   if (language) language.open = false;
  };
  document.addEventListener('pointerdown', closeOutside);
  return () => document.removeEventListener('pointerdown', closeOutside);
 }, []);

 useEffect(() => {if (searchOpen) input.current?.focus();}, [searchOpen]);

 return translateNode(<div className="header-utilities" ref={root}
  onClickCapture={event => {if ((event.target as Element).closest('.utility-language summary')) setSearchOpen(false);}}
  onBlur={event => {
   if (!event.relatedTarget || event.currentTarget.contains(event.relatedTarget)) return;
   setSearchOpen(false);
   const language = root.current?.querySelector('details');
   if (language) language.open = false;
  }}
  onKeyDown={event => {
   if (event.key !== 'Escape') return;
   const language = root.current?.querySelector('details');
   if (language?.open) {
    language.open = false;
    language.querySelector('summary')?.focus();
    event.stopPropagation();
   } else if (searchOpen) {
    setSearchOpen(false);
    searchToggle.current?.focus();
    event.stopPropagation();
   }
  }}>
  <LanguageSwitch variant="menu"/>
  <Link className="utility-login" href="/connexion" title="Se connecter" aria-label="Se connecter">
   <CircleUserRound size={26} strokeWidth={1.25} aria-hidden="true"/>
   <span>Se connecter</span>
  </Link>
  <button ref={searchToggle} type="button" className="utility-search-toggle" disabled={!ready} aria-label="Ouvrir la recherche" aria-expanded={searchOpen} aria-controls="header-search" onClick={() => {
   const language = root.current?.querySelector('details');
   if (language) language.open = false;
   setSearchOpen(!searchOpen);
  }}><Search size={25} strokeWidth={1.4} aria-hidden="true"/></button>
  <form id="header-search" className={'utility-search'+(searchOpen?' is-open':'')} action="/experiences" method="get" role="search" aria-label="Rechercher dans le catalogue">
   <input type="hidden" name="lang" value={locale}/>
   <input ref={input} type="search" name="q" placeholder="Rechercher" aria-label="Rechercher dans le catalogue" maxLength={200}/>
   <button type="submit" aria-label="Lancer la recherche"><Search size={27} strokeWidth={1.25} aria-hidden="true"/></button>
   <button type="button" className="utility-search-close" aria-label="Fermer la recherche" onClick={() => {setSearchOpen(false); searchToggle.current?.focus();}}><X size={22} aria-hidden="true"/></button>
  </form>
 </div>, locale);
}
