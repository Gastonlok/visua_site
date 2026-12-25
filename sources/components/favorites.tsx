'use client';

import {useSyncExternalStore} from 'react';
import {Bookmark,Printer} from 'lucide-react';
import {useLocale} from './language-provider';
import {t} from '@/lib/i18n/text';
import {languageHref} from '@/lib/i18n/locale';
import {libraryPath,maxSelection,parseSelection} from '@/lib/library-selection';

// Favourites stay on the visitor's device: no account and no data sent.
const storageKey='visua-favoris',changed='visua-favoris-change';
let memory='';
function read(){try{return window.localStorage.getItem(storageKey)??''}catch{return memory}}
function subscribe(notify:()=>void){
 window.addEventListener('storage',notify);window.addEventListener(changed,notify);
 return ()=>{window.removeEventListener('storage',notify);window.removeEventListener(changed,notify)};
}
function useFavorites(){return parseSelection(useSyncExternalStore(subscribe,read,()=>''))}
function toggle(slug:string){
 const current=parseSelection(read());
 memory=(current.includes(slug)?current.filter(item=>item!==slug):[slug,...current].slice(0,maxSelection)).join(',');
 try{window.localStorage.setItem(storageKey,memory)}catch{/* Private browsing: kept until the page closes. */}
 window.dispatchEvent(new Event(changed));
}

export function FavoriteButton({slug,title,compact=false}:{slug:string;title:string;compact?:boolean}){
 const locale=useLocale(),saved=useFavorites().includes(slug),label=t(saved?'Retirer des favoris':'Ajouter aux favoris',locale);
 return <button type="button" className={'favorite-button'+(compact?' is-compact':'')} aria-pressed={saved} aria-label={t('Favori',locale)+' : '+t(title,locale)} title={label} onClick={()=>toggle(slug)}>
  <Bookmark size={18} fill={saved?'currentColor':'none'} aria-hidden="true"/>{!compact&&<span>{label}</span>}
 </button>;
}
export function FavoritesLink({current,view}:{current:boolean;view:string}){
 const locale=useLocale(),slugs=useFavorites();
 const query=new URLSearchParams({selection:slugs.join(',')});if(view==='liste')query.set('vue',view);
 return <a className="library-favorites" href={languageHref(libraryPath+'?'+query,locale)} aria-current={current?'page':undefined}><Bookmark size={18} aria-hidden="true"/>{t('Mes favoris',locale)} <span>{slugs.length}</span></a>;
}
export function PrintButton(){
 const locale=useLocale();
 return <button type="button" className="btn dark" onClick={()=>window.print()}><Printer size={18} aria-hidden="true"/>{t('Imprimer ou enregistrer en PDF',locale)}</button>;
}
