'use client';

import {useEffect,useState} from 'react';
import {Share2} from 'lucide-react';
import {useLocale} from '@/components/language-provider';
import {t} from '@/lib/i18n/text';

/** The share menu of the phone when there is one, otherwise the address is copied. */
export function ShareButton({url,title}:{url:string;title:string}){
 const locale=useLocale(),[message,setMessage]=useState('');
 async function share(){
  if(navigator.share){
   try{await navigator.share({title,url});return}
   catch(error){if(error instanceof DOMException&&error.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(url);setMessage('Lien copié.')}catch{setMessage('Copiez l’adresse de cette page pour la partager.')}
 }
 return <span className="share-action"><button type="button" className="favorite-button" onClick={()=>void share()}><Share2 size={18} aria-hidden="true"/><span>{t('Partager',locale)}</span></button><span role="status" className="small">{t(message,locale)}</span></span>;
}

/** Counted once per visit, without a cookie and without anything about the visitor. */
export function CountView({slug}:{slug:string}){
 useEffect(()=>{
  const key='visua-vue-'+slug;
  try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1')}catch{/* Private browsing: counted at each opening. */}
  void fetch('/api/mediatheque/vues',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug}),keepalive:true}).catch(()=>{});
 },[slug]);
 return null;
}
