'use client';

import {useEffect,useState,type FormEvent} from 'react';
import {ArrowUpRight,ImagePlus,Plus,Trash2} from 'lucide-react';
import SafeForm from '@/components/safe-form';
import {newsDate} from '@/lib/news';
import {prepareImageUpload} from '@/lib/prepare-image-upload';
import {homeQuestionCount,questionUrl,type EditorialQuestion,type QuestionCopy} from '@/lib/questions';
import './news-panel.css';
import './questions-panel.css';

const endpoint='/api/admin/questions';
const emptyCopy=():QuestionCopy=>({title:'',answer:'',alt:'',sections:[{heading:'',text:''}],next:{label:'',href:''}});
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kinshasa'}).format(new Date());
const blank=():EditorialQuestion=>({slug:'',version:0,image:'',credit:'',checked:today(),fr:emptyCopy(),en:null,sources:[{title:'',url:''}],publishedAt:null});
const pages=[['/metiers','Les métiers'],['/metiers?domaine=mines','Métiers des mines'],['/metiers?domaine=agriculture','Métiers de l’agriculture'],['/destinations','Le tourisme'],
 ['/destinations?famille=parcs-reserves','Parcs et réserves'],['/destinations?famille=eaux-paysages','Eaux et paysages'],['/bibliotheque','La Bibliothèque'],['/actualite','Les actualités'],['/contact','Nous contacter']];

async function send<T>(method:'POST'|'PUT',body:unknown):Promise<T>{
 const r=await fetch(endpoint,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();
 if(!r.ok)throw Error(data.error);
 return data;
}
const problem=(e:unknown,fallback:string)=>e instanceof Error?e.message:fallback;

function CopyFields({copy,change,english=false}:{copy:QuestionCopy;change:(fields:Partial<QuestionCopy>)=>void;english?:boolean}){
 const suffix=english?' (anglais)':'';
 const section=(index:number,fields:Partial<QuestionCopy['sections'][number]>)=>change({sections:copy.sections.map((item,i)=>i===index?{...item,...fields}:item)});
 return <>
  <label>{'Question'+suffix}<input value={copy.title} maxLength={160} required={!english} placeholder={english?'What is the Lobito Corridor?':'C’est quoi, le corridor de Lobito ?'} onChange={e=>change({title:e.target.value})}/></label>
  <label>{'Réponse courte'+suffix}<textarea rows={2} maxLength={400} value={copy.answer} placeholder={english?'':'La réponse en une ou deux phrases.'} onChange={e=>change({answer:e.target.value})}/></label>
  {copy.sections.map((item,index)=><fieldset className="question-part" key={index}>
   <legend>{`Partie ${index+1}`+suffix}</legend>
   <label>{'Titre de la partie'+suffix}<input value={item.heading} maxLength={160} onChange={e=>section(index,{heading:e.target.value})}/></label>
   <label>{'Texte de la partie'+suffix}<textarea rows={4} maxLength={3000} value={item.text} onChange={e=>section(index,{text:e.target.value})}/></label>
   <button type="button" className="btn outline" onClick={()=>change({sections:copy.sections.filter((_,i)=>i!==index)})}><Trash2 size={16} aria-hidden="true"/>{`Retirer la partie ${index+1}`+suffix}</button>
  </fieldset>)}
  {copy.sections.length<8&&<button type="button" className="btn outline question-add" onClick={()=>change({sections:[...copy.sections,{heading:'',text:''}]})}><Plus size={16} aria-hidden="true"/>{'Ajouter une partie'+suffix}</button>}
 </>;
}

export default function QuestionsPanel(){
 const [items,setItems]=useState<EditorialQuestion[]>([]),[home,setHome]=useState<string[]>([]);
 const [draft,setDraft]=useState<EditorialQuestion|null>(null);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false);
 const [message,setMessage]=useState(''),[error,setError]=useState('');
 useEffect(()=>{
  const controller=new AbortController();
  fetch(endpoint,{signal:controller.signal}).then(async r=>{
   const data=await r.json();
   if(!r.ok)throw Error(data.error);
   setItems(data.items);setHome(data.home);
  }).catch(e=>{if(!controller.signal.aborted)setError(problem(e,'Chargement impossible.'))})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return ()=>controller.abort();
 },[]);
 useEffect(()=>{
  if(!dirty)return;
  function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=''}
  window.addEventListener('beforeunload',warn);
  return ()=>window.removeEventListener('beforeunload',warn);
 },[dirty]);
 function edit(item:EditorialQuestion|null){
  if(dirty&&!confirm('Quitter sans enregistrer les modifications ?'))return;
  setDraft(item);setDirty(false);setError('');setMessage('');
 }
 function change(fields:Partial<EditorialQuestion>){
  setDraft(current=>current?{...current,...fields}:null);setDirty(true);setMessage('');
 }
 function changeCopy(language:'fr'|'en',fields:Partial<QuestionCopy>){
  setDraft(current=>current?{...current,[language]:{...(current[language]??emptyCopy()),...fields}}:null);setDirty(true);setMessage('');
 }
 async function upload(file:File){
  setBusy(true);setError('');
  try{
   const image=await prepareImageUpload(file);
   const r=await fetch('/api/admin/images',{method:'POST',headers:{'Content-Type':image.type},body:image});
   const data=await r.json();
   if(!r.ok)throw Error(data.error);
   // A new photo needs its own description and credit.
   change({image:data.url,credit:''});
   changeCopy('fr',{alt:''});
   if(draft?.en)changeCopy('en',{alt:''});
  }catch(e){setError(problem(e,'Import impossible.'))}finally{setBusy(false)}
 }
 async function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!draft||busy)return;
  const publish=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='publish';
  if(draft.publishedAt&&!publish&&!confirm('Retirer cette question du site et la conserver en brouillon ?'))return;
  setBusy(true);setError('');setMessage('');
  try{
   const {item}=await send<{item:EditorialQuestion}>('POST',{...draft,publish});
   setItems(current=>current.some(entry=>entry.slug===item.slug)?current.map(entry=>entry.slug===item.slug?item:entry):[item,...current]);
   setDirty(false);setDraft(null);
   setMessage(publish?'Question publiée.':draft.publishedAt?'Question retirée du site et conservée en brouillon.':'Brouillon enregistré.');
  }catch(e){setError(problem(e,'Enregistrement impossible.'))}finally{setBusy(false)}
 }
 async function saveHome(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  setBusy(true);setError('');setMessage('');
  try{
   setHome((await send<{home:string[]}>('PUT',places)).home);
   setMessage('Questions de l’accueil enregistrées.');
  }catch(e){setError(problem(e,'Enregistrement impossible.'))}finally{setBusy(false)}
 }
 const published=items.filter(item=>item.publishedAt);
 // A withdrawn question leaves its place to the automatic choice.
 const places=Array.from({length:homeQuestionCount},(_,i)=>published.some(item=>item.slug===home[i])?home[i]:'');

 return <section className="news-panel questions-panel">
  <div className="panel-heading">
   <div><h2>{draft?(draft.slug?'Modifier la question':'Nouvelle question'):'Notre sélection'}</h2>
    <p>Des questions courtes sur la RDC, avec une réponse et ses sources.</p></div>
   {!draft&&<button type="button" className="btn dark" disabled={loading} onClick={()=>edit(blank())}><Plus size={18}/>Nouvelle question</button>}
  </div>
  {message&&<p role="status" className="notice">{message}</p>}
  {draft?<SafeForm className="form-card" onSubmit={save}>
   <fieldset className="news-fields" disabled={busy}>
    <CopyFields copy={draft.fr} change={fields=>changeCopy('fr',fields)}/>
    <div className="news-picture">
     {draft.image?<img src={draft.image} alt={draft.fr.alt||'Aperçu de la photo'}/>:<div className="question-no-photo">Aucune photo</div>}
     <div><label><span><ImagePlus size={18} aria-hidden="true"/> Photo</span>
      <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={e=>{
       const file=e.target.files?.[0];e.target.value='';if(file)void upload(file);
      }}/></label><p>Choisissez une photo en largeur. Elle est nécessaire pour publier.</p></div>
    </div>
    {draft.image&&<>
     <label>Description de la photo<input maxLength={300} value={draft.fr.alt} onChange={e=>changeCopy('fr',{alt:e.target.value})}/></label>
     <label>Crédit photo (facultatif)<input maxLength={180} value={draft.credit} placeholder="Auteur · année · licence" onChange={e=>change({credit:e.target.value})}/></label>
    </>}
    <fieldset className="question-part"><legend>Sources</legend>
     <p>Citez une source dès que la réponse donne un chiffre, une date ou un prix.</p>
     {draft.sources.map((source,index)=><div className="question-source" key={index}>
      <label>{`Nom de la source ${index+1}`}<input maxLength={200} value={source.title} onChange={e=>change({sources:draft.sources.map((item,i)=>i===index?{...item,title:e.target.value}:item)})}/></label>
      <label>{`Adresse de la source ${index+1}`}<input type="url" maxLength={1000} placeholder="https://" value={source.url} onChange={e=>change({sources:draft.sources.map((item,i)=>i===index?{...item,url:e.target.value}:item)})}/></label>
      <button type="button" className="btn outline" aria-label={`Retirer la source ${index+1}`} onClick={()=>change({sources:draft.sources.filter((_,i)=>i!==index)})}><Trash2 size={16} aria-hidden="true"/></button>
     </div>)}
     {draft.sources.length<12&&<button type="button" className="btn outline question-add" onClick={()=>change({sources:[...draft.sources,{title:'',url:''}]})}><Plus size={16} aria-hidden="true"/>Ajouter une source</button>}
     <label>Informations vérifiées le<input type="date" required value={draft.checked} onChange={e=>change({checked:e.target.value})}/></label>
    </fieldset>
    <fieldset className="question-part"><legend>Bouton à la fin (facultatif)</legend>
     <label>Texte du bouton<input maxLength={80} placeholder="Découvrir les métiers des mines" value={draft.fr.next.label} onChange={e=>changeCopy('fr',{next:{...draft.fr.next,label:e.target.value}})}/></label>
     <label>Page à ouvrir<input maxLength={300} list="question-pages" placeholder="/metiers" value={draft.fr.next.href} onChange={e=>changeCopy('fr',{next:{...draft.fr.next,href:e.target.value}})}/></label>
     <datalist id="question-pages">{pages.map(([href,label])=><option key={href} value={href}>{label}</option>)}</datalist>
    </fieldset>
    {draft.en?<fieldset className="question-part"><legend>Version anglaise</legend>
     <CopyFields english copy={draft.en} change={fields=>changeCopy('en',fields)}/>
     {draft.image&&<label>Description de la photo (anglais)<input maxLength={300} value={draft.en.alt} onChange={e=>changeCopy('en',{alt:e.target.value})}/></label>}
     {(draft.fr.next.label||draft.fr.next.href)&&<label>Texte du bouton (anglais)<input maxLength={80} value={draft.en.next.label} onChange={e=>changeCopy('en',{next:{label:e.target.value,href:draft.fr.next.href}})}/></label>}
     <button type="button" className="btn outline question-add" onClick={()=>{if(confirm('Retirer la version anglaise ?'))change({en:null})}}>Retirer la version anglaise</button>
    </fieldset>:<div className="question-part"><p>Sans version anglaise, la question apparaît seulement sur le site en français.</p>
     <button type="button" className="btn outline question-add" onClick={()=>change({en:{...emptyCopy(),sections:draft.fr.sections.map(()=>({heading:'',text:''}))}})}><Plus size={16} aria-hidden="true"/>Ajouter la version anglaise</button></div>}
    <div className="admin-toolbar">
     <button type="submit" className="btn outline" value="draft">{draft.publishedAt?'Retirer du site':'Enregistrer le brouillon'}</button>
     <button type="submit" className="btn dark" value="publish">{draft.publishedAt?'Publier les modifications':'Publier'}</button>
     <button type="button" className="btn outline" onClick={()=>edit(null)}>Annuler</button>
    </div>
   </fieldset>
   {busy&&<p role="status">Enregistrement en cours…</p>}
  </SafeForm>:<>
   {loading&&<p role="status">Chargement…</p>}
   {items.length>0&&<SafeForm className="form-card question-home" onSubmit={saveHome}>
    <h3>À la page d’accueil</h3><p>« Automatique » affiche la question publiée la plus récente.</p>
    <div>{places.map((slug,index)=><label key={index}>{`Place ${index+1}`}<select value={slug} disabled={busy} onChange={e=>setHome(places.map((item,i)=>i===index?e.target.value:item))}>
     <option value="">Automatique</option>
     {published.map(item=><option key={item.slug} value={item.slug} disabled={item.slug!==slug&&places.includes(item.slug)}>{item.fr.title}</option>)}
    </select></label>)}</div>
    <button className="btn dark" disabled={busy}>Enregistrer l’accueil</button>
   </SafeForm>}
   <div className="news-list">{items.map(item=><article key={item.slug}>
    {item.image?<img src={item.image} alt="" loading="lazy"/>:<div className="question-no-photo small">Sans photo</div>}
    <div><span>{item.publishedAt?'Publié le '+newsDate(item.publishedAt,'fr'):'Brouillon'}{!item.en&&' · Français seulement'}</span><h3>{item.fr.title}</h3></div>
    {item.publishedAt&&<a href={questionUrl(item.slug)} target="_blank" rel="noreferrer">Voir <ArrowUpRight size={16}/></a>}
    <button type="button" className="btn outline" aria-label={'Modifier : '+item.fr.title} onClick={()=>edit(item)}>Modifier</button>
   </article>)}</div>
  </>}
  {error&&<p role="alert" className="error-message">{error}</p>}
 </section>;
}
