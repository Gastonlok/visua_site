'use client';

import {useEffect,useState,type FormEvent} from 'react';
import {ArrowUpRight,ImagePlus,Plus} from 'lucide-react';
import SafeForm from '@/components/safe-form';
import {prepareImageUpload} from '@/lib/prepare-image-upload';
import {newsDate,newsTopics,newsUrl,topicCovers,topicLabels,type NewsArticle,type NewsTopic} from '@/lib/news';
import './news-panel.css';

const endpoint='/api/admin/actualites';
const blank:NewsArticle={id:'',version:0,title:'',topic:'visua',body:'',summary:'',image:'',imageAlt:'',imageCredit:'',publishedAt:null,updatedAt:''};

export default function NewsPanel(){
 const [items,setItems]=useState<NewsArticle[]>([]);
 const [draft,setDraft]=useState<NewsArticle|null>(null);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [message,setMessage]=useState(''),[error,setError]=useState('');
 const [dirty,setDirty]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  fetch(endpoint,{signal:controller.signal}).then(async r=>{
   const data=await r.json();
   if(!r.ok)throw Error(data.error);
   setItems(data.items);
  }).catch(e=>{if(!controller.signal.aborted)setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return ()=>controller.abort();
 },[]);
 useEffect(()=>{
  if(!dirty)return;
  function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=''}
  window.addEventListener('beforeunload',warn);
  return ()=>window.removeEventListener('beforeunload',warn);
 },[dirty]);
 function edit(item:NewsArticle|null){
  if(dirty&&!confirm('Quitter sans enregistrer les modifications ?'))return;
  setDraft(item);setDirty(false);setError('');setMessage('');
 }
 function change(fields:Partial<NewsArticle>){
  setDraft(current=>current?{...current,...fields}:null);setDirty(true);setMessage('');
 }
 async function upload(file:File){
  setBusy(true);setError('');
  try{
   const image=await prepareImageUpload(file);
   const r=await fetch('/api/admin/images',{method:'POST',headers:{'Content-Type':image.type},body:image});
   const data=await r.json();
   if(!r.ok)throw Error(data.error);
   change({image:data.url,imageAlt:'',imageCredit:''});
  }catch(e){setError(e instanceof Error?e.message:'Import impossible.')}finally{setBusy(false)}
 }
 async function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!draft||busy)return;
  const button=(event.nativeEvent as SubmitEvent).submitter;
  const publish=button?.getAttribute('value')==='publish';
  if(draft.publishedAt&&!publish&&!confirm('Retirer cette actualité du site et la conserver en brouillon ?'))return;
  setBusy(true);setError('');setMessage('');
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...draft,id:draft.id||undefined,publish})});
   const data=await r.json();
   if(!r.ok)throw Error(data.error);
   const item:NewsArticle=data.item;
   setItems(current=>[item,...current.filter(entry=>entry.id!==item.id)]);
   setDirty(false);setDraft(null);
   setMessage(publish?'Actualité publiée.':draft.publishedAt?'Actualité retirée du site et conservée en brouillon.':'Brouillon enregistré.');
  }catch(e){setError(e instanceof Error?e.message:'Enregistrement impossible.')}finally{setBusy(false)}
 }

 return <section className="news-panel">
  <div className="panel-heading">
   <div><h2>{draft?(draft.id?'Modifier l’actualité':'Nouvelle actualité'):'Actualités'}</h2>
    <p>Les trois dernières publications apparaissent sur la page d’accueil.</p></div>
   {!draft&&<button type="button" className="btn dark" onClick={()=>edit(blank)}><Plus size={18}/>Nouvelle actualité</button>}
  </div>
  {message&&<p role="status" className="notice">{message}</p>}
  {draft?<SafeForm className="form-card" onSubmit={save}>
   <fieldset className="news-fields" disabled={busy}>
    <label>Titre<input value={draft.title} maxLength={160} required onChange={e=>change({title:e.target.value})}/></label>
    <label>Rubrique<select value={draft.topic} onChange={e=>change({topic:e.target.value as NewsTopic})}>
     {newsTopics.map(topic=><option key={topic} value={topic}>{topicLabels.fr[topic]}</option>)}
    </select></label>
    <label>Résumé (facultatif)<textarea rows={2} maxLength={300} value={draft.summary} onChange={e=>change({summary:e.target.value})}/></label>
    <label>Texte de l’article<textarea rows={10} maxLength={12000} value={draft.body} onChange={e=>change({body:e.target.value})}/></label>
    <div className="news-picture">
     <img src={draft.image||topicCovers[draft.topic]} alt={draft.imageAlt||'Aperçu de la couverture'}/>
     <div>
      <label><span><ImagePlus size={18} aria-hidden="true"/> Photo de couverture</span>
       <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={e=>{
        const file=e.target.files?.[0];e.target.value='';if(file)void upload(file);
       }}/>
      </label>
      {draft.image?<button className="btn outline" type="button" onClick={()=>change({image:'',imageAlt:'',imageCredit:''})}>Utiliser l’image par défaut</button>:
       <p>L’image de la rubrique s’affiche si vous ne choisissez pas de photo.</p>}
     </div>
    </div>
    {draft.image&&<>
     <label>Description de la photo<input maxLength={300} value={draft.imageAlt} onChange={e=>change({imageAlt:e.target.value})}/></label>
     <label>Crédit photo (facultatif)<input maxLength={180} value={draft.imageCredit} onChange={e=>change({imageCredit:e.target.value})}/></label>
    </>}
    <div className="admin-toolbar">
     <button type="submit" className="btn outline" value="draft">{draft.publishedAt?'Retirer du site':'Enregistrer le brouillon'}</button>
     <button type="submit" className="btn dark" value="publish">{draft.publishedAt?'Publier les modifications':'Publier'}</button>
     <button type="button" className="btn outline" onClick={()=>edit(null)}>Annuler</button>
    </div>
   </fieldset>
   {busy&&<p role="status">Enregistrement en cours…</p>}
  </SafeForm>:<>
   {loading?<p role="status">Chargement…</p>:!error&&!items.length&&<p className="notice">Aucune actualité pour le moment. Créez votre premier article.</p>}
   <div className="news-list">{items.map(item=><article key={item.id}>
    <img src={item.image||topicCovers[item.topic]} alt="" loading="lazy"/>
    <div><span>{topicLabels.fr[item.topic]} · {item.publishedAt?'Publié le '+newsDate(item.publishedAt,'fr'):'Brouillon'}</span><h3>{item.title}</h3></div>
    {item.publishedAt&&<a href={newsUrl(item.id)} target="_blank" rel="noreferrer">Voir <ArrowUpRight size={16}/></a>}
    <button type="button" className="btn outline" onClick={()=>edit(item)}>Modifier</button>
   </article>)}</div>
  </>}
  {error&&<p role="alert" className="error-message">{error}</p>}
 </section>;
}
