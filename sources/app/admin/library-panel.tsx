'use client';

import {useEffect,useState,type FormEvent} from 'react';
import {ArrowDown,ArrowUp,ArrowUpRight,Eye,ImagePlus,Plus,Upload,X} from 'lucide-react';
import SafeForm from '@/components/safe-form';
import {defaultTypes,documentCover,documentLanguages,documentState,documentType,documentTypes,documentUrl,maxPhotos,type DocumentFile,type DocumentLanguage,type DocumentState,type DocumentStats,type DocumentType,type LibraryDocument} from '@/lib/library-documents';
import {childTerms,maxTermDepth,sortTerms,termHeight,termOption,termPath,termTree,type LibraryTerm,type TermKind} from '@/lib/library-terms';
import {acceptFiles,formatBytes,kindLabels,type MediaAsset,type MediaLimits} from '@/lib/media-assets';
import {newsDate} from '@/lib/news';
import {coverFrom,uploadImage} from '@/lib/upload-image';
import {uploadMedia} from '@/lib/upload-media';
import {SubjectChoice} from './library-place';
import './news-panel.css';
import './library-panel.css';

const endpoint='/api/admin/library',termsEndpoint=endpoint+'/terms';
type FicheChoice={id:string;title:string;kind:string};
type Library={documents:LibraryDocument[];terms:LibraryTerm[];usage:Record<string,number>;stats:Record<string,DocumentStats>;fiches:FicheChoice[]};
type Draft=Omit<LibraryDocument,'updatedAt'|'slug'>;
const blank=():Draft=>({id:'',version:0,type:'guide',title:'',summary:'',body:'',language:'fr',author:'',credit:'',year:null,image:'',file:null,photos:[],rubrique:'',subjects:[],keywords:[],fiches:[],featured:false,rightsConfirmed:false,publishedAt:null,archivedAt:null});
const blankTerm=(kind:TermKind,parentId:string|null=null):LibraryTerm=>({id:'',kind,slug:'',parentId,label:'',labelEn:'',description:'',image:'',position:0,hidden:false,version:0,builtIn:false});
const problem=(reason:unknown,fallback='Enregistrement impossible.')=>reason instanceof Error?reason.message:fallback;
const typeName=(id:DocumentType)=>documentType(id).label;
const nameOf=(file:string)=>file.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim();
/** What the server expects: the fields it computes itself are left out. */
const payload=({file,publishedAt:_published,archivedAt:_archived,...content}:Draft,state:DocumentState)=>({...content,fileId:file?.id??'',state});
const stateNames:Record<DocumentState,string>={draft:'Brouillon',published:'Publiée',archived:'Archivée'};

async function request<T>(url:string,method='GET',body?:unknown):Promise<T>{
 const response=await fetch(url,method==='GET'?undefined:{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),value=await response.json();
 if(!response.ok)throw new Error(value.error);
 return value;
}
function useUnsavedWarning(dirty:boolean){
 useEffect(()=>{
  if(!dirty)return;
  function warn(event:BeforeUnloadEvent){event.preventDefault();event.returnValue=''}
  window.addEventListener('beforeunload',warn);
  return ()=>window.removeEventListener('beforeunload',warn);
 },[dirty]);
}
const leave=(dirty:boolean)=>!dirty||confirm('Quitter sans enregistrer les modifications ?');

const imageTypes='image/png,image/jpeg,image/webp,image/avif';
function Usage({stats}:{stats?:DocumentStats}){
 if(!stats)return null;
 return <span className="library-usage">{stats.views} {stats.views>1?'consultations':'consultation'} · {stats.downloads} {stats.downloads>1?'téléchargements':'téléchargement'} <small>(30 derniers jours : {stats.recentViews} et {stats.recentDownloads})</small></span>;
}

function FichesChoice({fiches,value,change}:{fiches:FicheChoice[];value:string[];change:(value:string[])=>void}){
 const [query,setQuery]=useState(''),fold=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),needle=fold(query.trim());
 const found=needle.length>1?fiches.filter(fiche=>!value.includes(fiche.id)&&fold(fiche.title).includes(needle)).slice(0,8):[];
 return <div className="library-fiches"><label>Métiers et destinations associés<input value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')event.preventDefault()}} placeholder="Tapez un nom : géologue, Virunga…"/></label>
  {found.length>0&&<ul>{found.map(fiche=><li key={fiche.id}><button type="button" onClick={()=>{change([...value,fiche.id]);setQuery('')}}><Plus size={16} aria-hidden="true"/>{fiche.title} <small>{fiche.kind==='metier'?'Métier':'Destination'}</small></button></li>)}</ul>}
  {needle.length>1&&!found.length&&<p className="small">Aucun autre métier ni destination à ce nom.</p>}
  {value.length>0&&<ul className="is-chosen">{value.map(id=>{const title=fiches.find(fiche=>fiche.id===id)?.title??id;return <li key={id}><button type="button" aria-label={'Retirer : '+title} onClick={()=>change(value.filter(item=>item!==id))}>{title}<X size={16} aria-hidden="true"/></button></li>})}</ul>}
 </div>;
}

function CategorySelect({terms,value,change}:{terms:LibraryTerm[];value:string;change:(value:string)=>void}){
 return <label>Catégorie<select required value={value} onChange={event=>change(event.target.value)}><option value="">Choisir une catégorie</option>{termTree(terms,'rubrique').map(({term,depth})=><option key={term.id} value={term.id}>{termOption(term,depth)}</option>)}</select></label>;
}

/** Each file becomes a draft to complete; photos chosen together become one gallery. Nothing is published. */
function BulkImport({terms,done,cancel}:{terms:LibraryTerm[];done:(message:string)=>Promise<void>;cancel:()=>void}){
 const [rubrique,setRubrique]=useState(''),[files,setFiles]=useState<File[]>([]),[progress,setProgress]=useState(''),[problems,setProblems]=useState<string[]>([]),[created,setCreated]=useState(0);
 const busy=Boolean(progress);
 useUnsavedWarning(busy);
 async function run(event:FormEvent){
  event.preventDefault();if(busy||!files.length)return;
  const photos=files.filter(file=>file.type.startsWith('image/')),others=files.filter(file=>!photos.includes(file)),failed:string[]=[];let count=0;
  setProblems([]);
  for(const [index,file] of others.entries())try{
   const label=file.name+' ('+(index+1)+' sur '+others.length+')';setProgress(label);
   const asset=await uploadMedia(file,'mediatheque',percent=>setProgress(label+' : '+percent+' %')),image=await coverFrom(file);
   await request(endpoint,'POST',payload({...blank(),type:defaultTypes[asset.kind],title:nameOf(file.name).slice(0,160)||'Sans titre',file:asset,image,rubrique},'draft'));count++;
  }catch(reason){failed.push(file.name+' : '+problem(reason,'Import impossible.'))}
  for(let start=0;start<photos.length;start+=maxPhotos){
   const group=photos.slice(start,start+maxPhotos),uploaded:string[]=[];
   for(const [index,file] of group.entries())try{setProgress('Photo '+(start+index+1)+' sur '+photos.length);uploaded.push(await uploadImage(file))}catch(reason){failed.push(file.name+' : '+problem(reason,'Import impossible.'))}
   if(uploaded.length)try{await request(endpoint,'POST',payload({...blank(),type:'galerie',title:nameOf(group[0].name).slice(0,160)||'Galerie',photos:uploaded.map(url=>({url,caption:''})),rubrique},'draft'));count++}catch(reason){failed.push('Galerie : '+problem(reason))}
  }
  setProgress('');setFiles([]);
  const summary=count+(count>1?' brouillons créés. Complétez-les, puis publiez-les.':' brouillon créé. Complétez-le, puis publiez-le.');
  if(failed.length){setProblems(failed);setCreated(current=>current+count)}else await done(summary);
 }
 return <SafeForm className="form-card" onSubmit={event=>void run(event)}><fieldset className="news-fields" disabled={busy}>
  <p>Chaque PDF, vidéo ou son devient un brouillon à compléter. Les photos choisies ensemble forment une seule galerie. Ajoutez les panoramas et les vidéos 360° un par un, avec « Ajouter une ressource ».</p>
  <CategorySelect terms={terms} value={rubrique} change={setRubrique}/>
  <label>Fichiers<input type="file" multiple required={!files.length} accept={acceptFiles('document','video','audio')+','+imageTypes} onChange={event=>setFiles([...event.target.files??[]])}/></label>
  {files.length>0&&<p className="small">{files.length} {files.length>1?'fichiers choisis':'fichier choisi'} · {formatBytes(files.reduce((total,file)=>total+file.size,0))}</p>}
  <div className="admin-toolbar"><button className="btn dark">Importer</button><button type="button" className="btn outline" onClick={()=>{if(created)void done(created+(created>1?' brouillons créés.':' brouillon créé.'));else cancel()}}>{created?'Terminer':'Annuler'}</button></div>
 </fieldset>
  {progress&&<p role="status" className="notice">Import en cours : {progress}. Gardez cette page ouverte.</p>}
  {problems.length>0&&<div role="alert" className="error-message"><strong>{created} {created>1?'brouillons créés':'brouillon créé'}, mais ces fichiers n’ont pas été importés :</strong><ul>{problems.map(text=><li key={text}>{text}</li>)}</ul></div>}
 </SafeForm>;
}

function DocumentEditor({initial,terms,fiches,done,cancel}:{initial:Draft;terms:LibraryTerm[];fiches:FicheChoice[];done:(message:string)=>Promise<void>;cancel:()=>void}){
 const [draft,setDraft]=useState(initial),[words,setWords]=useState(initial.keywords.join(', ')),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[progress,setProgress]=useState<string|null>(null),[error,setError]=useState('');
 const [assets,setAssets]=useState<MediaAsset[]>([]),[limits,setLimits]=useState<MediaLimits|null>(null);
 useUnsavedWarning(dirty);
 useEffect(()=>{let active=true;request<{items:MediaAsset[];limits:MediaLimits}>('/api/admin/media-assets').then(value=>{if(active){setAssets(value.items);setLimits(value.limits)}}).catch(()=>{});return()=>{active=false}},[]);
 const type=documentType(draft.type),gallery=type.file===null,state=documentState(draft),filled=Boolean(draft.file||draft.photos.length);
 function change(fields:Partial<Draft>){setDraft(current=>({...current,...fields}));setDirty(true)}
 function chooseFile(file:DocumentFile,cover=''){
  setDraft(current=>({...current,file,type:documentType(current.type).file===file.kind?current.type:defaultTypes[file.kind],title:current.title||nameOf(file.name),image:current.image||cover}));setDirty(true);
 }
 async function work(action:()=>Promise<void>,fallback:string){setBusy(true);setError('');try{await action()}catch(reason){setError(problem(reason,fallback))}finally{setBusy(false);setProgress(null)}}
 const uploadFile=(file:File)=>work(async()=>{
  const asset=await uploadMedia(file,'mediatheque',percent=>setProgress(percent+' %'));
  chooseFile(asset,draft.image?'':await coverFrom(file));
 },'Import impossible.');
 const uploadPhotos=(files:File[])=>work(async()=>{
  if(draft.photos.length+files.length>maxPhotos)throw new Error('Une galerie compte '+maxPhotos+' photos au maximum.');
  for(const [index,file] of files.entries()){setProgress('photo '+(index+1)+' sur '+files.length);const url=await uploadImage(file);setDraft(current=>({...current,photos:[...current.photos,{url,caption:''}]}));setDirty(true)}
 },'Import impossible.');
 function movePhoto(index:number,step:number){const photos=[...draft.photos];[photos[index],photos[index+step]]=[photos[index+step],photos[index]];change({photos})}
 const content=():Draft=>({...draft,keywords:words.split(',').map(word=>word.trim()).filter(Boolean)});
 function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  const next=((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')??'draft') as DocumentState;
  if(state==='published'&&next!=='published'&&!confirm(next==='archived'?'Retirer cette ressource du site et l’archiver ?':'Retirer cette ressource du site et la conserver en brouillon ?'))return;
  void work(async()=>{
   await request(endpoint,'POST',payload(content(),next));setDirty(false);
   await done(next==='published'?'Ressource publiée dans la médiathèque.':next==='archived'?'Ressource archivée.':state==='published'?'Ressource retirée du site et conservée en brouillon.':'Brouillon enregistré.');
  },'Enregistrement impossible.');
 }
 /** Saves first, so that the page shows what is on the screen. The tab opens at once, or the browser would block it. */
 function preview(){
  const tab=window.open('','_blank');
  void work(async()=>{
   try{
    let {id}=draft;
    if(dirty||!id){
     const {item}=await request<{item:LibraryDocument}>(endpoint,'POST',payload(content(),state));
     id=item.id;setDraft(current=>({...current,id:item.id,version:item.version}));setDirty(false);
    }
    if(tab)tab.location.href='/mediatheque/apercu/'+id;
   }catch(reason){tab?.close();throw reason}
  },'Aperçu impossible.');
 }
 function remove(){
  if(!confirm('Supprimer définitivement cette ressource et ses statistiques ? Le fichier importé reste dans « Médias et panoramas ».'))return;
  void work(async()=>{await request(endpoint,'DELETE',{id:draft.id,version:draft.version});setDirty(false);await done('Ressource supprimée.')},'Suppression impossible.');
 }
 const available=assets.filter(asset=>filled?asset.kind===type.file:draft.type==='panorama'?asset.kind==='panorama':asset.kind!=='panorama');
 const played=type.file==='video'||type.file==='audio';
 return <SafeForm className="form-card" onSubmit={save}>
  <fieldset className="news-fields" disabled={busy}>
   <label>Type de ressource<select value={draft.type} onChange={event=>change({type:event.target.value as DocumentType})}>{documentTypes.filter(item=>!filled||item.file===(draft.file?.kind??null)).map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
   <fieldset className="library-group"><legend>{gallery?'Photos':'Fichier'}</legend>
    {gallery?<>
     {draft.photos.length>0&&<ol className="library-photos">{draft.photos.map((photo,index)=><li key={photo.url}><img src={photo.url} alt={photo.caption||'Photo '+(index+1)} loading="lazy"/>
      <label>Légende de la photo {index+1}<input maxLength={160} value={photo.caption} onChange={event=>change({photos:draft.photos.map(item=>item.url===photo.url?{...item,caption:event.target.value}:item)})}/></label>
      <div><button type="button" className="library-move" aria-label={'Avancer la photo '+(index+1)} disabled={index===0} onClick={()=>movePhoto(index,-1)}><ArrowUp size={18} aria-hidden="true"/></button><button type="button" className="library-move" aria-label={'Reculer la photo '+(index+1)} disabled={index===draft.photos.length-1} onClick={()=>movePhoto(index,1)}><ArrowDown size={18} aria-hidden="true"/></button><button type="button" className="library-move" aria-label={'Retirer la photo '+(index+1)} onClick={()=>change({photos:draft.photos.filter(item=>item.url!==photo.url)})}><X size={18} aria-hidden="true"/></button></div></li>)}</ol>}
     <label>Ajouter des photos<input type="file" multiple accept={imageTypes} onChange={event=>{const files=[...event.target.files??[]];event.target.value='';if(files.length)void uploadPhotos(files)}}/></label>
     <p className="small">{draft.photos.length} sur {maxPhotos} photos.</p>
    </>:<>
     {draft.file&&<div className="library-file"><strong>{draft.file.name}</strong><span>{kindLabels[draft.file.kind]} · {formatBytes(draft.file.byteSize)}</span><a className="under-link" href={'/api/admin/media-assets/'+draft.file.id+'/content'} target="_blank" rel="noreferrer">Vérifier le fichier</a><button type="button" className="btn outline" onClick={()=>change({file:null})}>Retirer le fichier</button></div>}
     {limits&&!draft.file&&<p className="small">{draft.type==='panorama'?'Image JPEG, PNG ou WebP, deux fois plus large que haute, jusqu’à '+formatBytes(limits.panorama)+'.':'PDF jusqu’à '+formatBytes(limits.document)+' · vidéo MP4 ou WebM jusqu’à '+formatBytes(limits.video)+' · son MP3, M4A, OGG ou WAV jusqu’à '+formatBytes(limits.audio)+'.'}</p>}
     <label>{draft.file?'Remplacer le fichier':'Importer un fichier'}<input type="file" accept={filled?acceptFiles(type.file!):draft.type==='panorama'?acceptFiles('panorama'):acceptFiles('document','video','audio')} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void uploadFile(file)}}/></label>
     {available.length>0&&<label>Ou choisir un fichier déjà importé<select value={draft.file?.id??''} onChange={event=>{const file=assets.find(item=>item.id===event.target.value);if(file)chooseFile(file)}}>
      <option value="">Choisir un fichier</option>{draft.file&&!available.some(item=>item.id===draft.file?.id)&&<option value={draft.file.id}>{draft.file.name}</option>}{available.map(item=><option key={item.id} value={item.id}>{item.name} ({kindLabels[item.kind]})</option>)}</select></label>}
    </>}
    {progress!==null&&<p role="status">Import : {progress}</p>}
   </fieldset>
   <label>Titre<input required maxLength={160} value={draft.title} onChange={event=>change({title:event.target.value})}/></label>
   <label>Résumé<textarea rows={3} maxLength={400} value={draft.summary} onChange={event=>change({summary:event.target.value})}/></label>
   <fieldset className="library-group"><legend>Classement</legend>
    <div className="library-pair"><CategorySelect terms={terms} value={draft.rubrique} change={rubrique=>change({rubrique})}/>
     <label>Langue de la ressource<select value={draft.language} onChange={event=>change({language:event.target.value as DocumentLanguage})}>{Object.entries(documentLanguages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
    <div><strong>Sujets</strong><SubjectChoice terms={terms} value={draft.subjects} change={subjects=>change({subjects})}/></div>
    <label>Mots-clés, séparés par des virgules (facultatif)<input value={words} onChange={event=>{setWords(event.target.value);setDirty(true)}}/></label>
    <FichesChoice fiches={fiches} value={draft.fiches} change={value=>change({fiches:value})}/>
   </fieldset>
   <div className="news-picture">
    {draft.image?<img src={draft.image} alt="Aperçu de la couverture"/>:null}
    <div><label><span><ImagePlus size={18} aria-hidden="true"/> Couverture (facultative)</span><input type="file" accept={imageTypes} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void work(async()=>change({image:await uploadImage(file)}),'Import impossible.')}}/></label>
     {gallery&&!draft.image&&<p className="small">Sans couverture, la première photo est utilisée.</p>}
     {draft.image&&<button type="button" className="btn outline" onClick={()=>change({image:''})}>Retirer la couverture</button>}</div>
   </div>
   <label>{played?'Description ou transcription':'Présentation détaillée (facultative)'}<textarea rows={6} maxLength={12000} value={draft.body} onChange={event=>change({body:event.target.value})}/></label>
   <div className="form-row"><label>Auteur ou organisme (facultatif)<input maxLength={160} value={draft.author} onChange={event=>change({author:event.target.value})}/></label>
    <label>Année (facultative)<input type="number" min={1800} max={2100} value={draft.year??''} onChange={event=>change({year:event.target.value?Number(event.target.value):null})}/></label></div>
   <label>Crédits et droits (facultatif)<input maxLength={300} value={draft.credit} onChange={event=>change({credit:event.target.value})} placeholder="Exemple : © VISUA, reproduction autorisée pour l’enseignement"/></label>
   <label className="check-label"><input type="checkbox" checked={draft.rightsConfirmed} onChange={event=>change({rightsConfirmed:event.target.checked})}/>VISUA a le droit de diffuser cette ressource</label>
   <label className="check-label"><input type="checkbox" checked={draft.featured} onChange={event=>change({featured:event.target.checked})}/>Recommander cette ressource à l’accueil de la médiathèque</label>
   <div className="admin-toolbar">
    <button type="submit" className="btn outline" value="draft">{state==='published'?'Retirer du site':state==='archived'?'Remettre en brouillon':'Enregistrer le brouillon'}</button>
    <button type="submit" className="btn dark" value="published">{state==='published'?'Publier les modifications':'Publier'}</button>
    {state!=='published'&&<button type="button" className="btn outline" onClick={preview}><Eye size={18} aria-hidden="true"/>Aperçu</button>}
    {draft.id&&state!=='archived'&&<button type="submit" className="btn outline" value="archived">Archiver</button>}
    <button type="button" className="btn outline" onClick={()=>{if(leave(dirty))cancel()}}>Annuler</button>
    {draft.id&&state!=='published'&&<button type="button" className="btn danger" onClick={remove}>Supprimer</button>}
   </div>
  </fieldset>
  {error&&<p role="alert" className="error-message">{error}</p>}
 </SafeForm>;
}

function TermEditor({initial,terms,used,done,cancel}:{initial:LibraryTerm;terms:LibraryTerm[];used:number;done:(terms:LibraryTerm[],message:string)=>void;cancel:()=>void}){
 const [draft,setDraft]=useState(initial),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const section=draft.kind==='rubrique',height=draft.id?termHeight(terms,draft.id):1;
 useUnsavedWarning(dirty);
 function change(fields:Partial<LibraryTerm>){setDraft(current=>({...current,...fields}));setDirty(true)}
 async function send(method:'POST'|'DELETE',body:unknown,message:string){
  setBusy(true);setError('');
  try{const value=await request<{terms:LibraryTerm[]}>(termsEndpoint,method,body);setDirty(false);done(value.terms,message)}catch(reason){setError(problem(reason));setBusy(false)}
 }
 function save(event:FormEvent){
  event.preventDefault();const {id,version,kind,parentId,label,labelEn,description,image,hidden}=draft;
  void send('POST',{id,version,kind,parentId,label,labelEn,description,image,hidden},section?'Catégorie enregistrée.':'Sujet enregistré.');
 }
 // Neither the section itself, nor anything below it, nor a place that would make the tree too deep.
 const parents=termTree(terms,'rubrique').filter(({term,depth})=>depth+1+height<=maxTermDepth&&!(draft.id&&termPath(terms,term.id).some(item=>item.id===draft.id)));
 return <SafeForm className="form-card" onSubmit={save}><fieldset className="news-fields" disabled={busy}>
  <label>Nom<input required minLength={2} maxLength={80} value={draft.label} onChange={event=>change({label:event.target.value})}/></label>
  <label>Nom en anglais (facultatif)<input maxLength={80} value={draft.labelEn} onChange={event=>change({labelEn:event.target.value})}/></label>
  {section&&<label>Rangée dans<select value={draft.parentId??''} onChange={event=>change({parentId:event.target.value||null})}><option value="">Aucune : catégorie principale</option>{parents.map(({term,depth})=><option key={term.id} value={term.id}>{termOption(term,depth)}</option>)}</select></label>}
  <label>Présentation (facultative)<textarea rows={2} maxLength={300} value={draft.description} onChange={event=>change({description:event.target.value})}/></label>
  {section&&<div className="news-picture">{draft.image&&<img src={draft.image} alt="Aperçu de l’image"/>}<div><label><span><ImagePlus size={18} aria-hidden="true"/> Image de la catégorie (facultative)</span><input type="file" accept={imageTypes} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;setBusy(true);setError('');uploadImage(file).then(image=>change({image})).catch(reason=>setError(problem(reason,'Import impossible.'))).finally(()=>setBusy(false))}}/></label>{draft.image&&<button type="button" className="btn outline" onClick={()=>change({image:''})}>Retirer l’image</button>}</div></div>}
  <label className="check-label"><input type="checkbox" checked={draft.hidden} onChange={event=>change({hidden:event.target.checked})}/>{section?'Masquer cette catégorie et ses sous-catégories sur le site':'Masquer ce sujet sur le site'}</label>
  <div className="admin-toolbar"><button className="btn dark">Enregistrer</button><button type="button" className="btn outline" onClick={()=>{if(leave(dirty))cancel()}}>Annuler</button>
   {draft.id&&!draft.builtIn&&<button type="button" className="btn danger" disabled={used>0||height>1} onClick={()=>{if(confirm('Supprimer « '+initial.label+' » ?'))void send('DELETE',{id:draft.id,version:draft.version},section?'Catégorie supprimée.':'Sujet supprimé.')}}>Supprimer</button>}</div>
  {draft.builtIn&&<p className="small">Cet élément fait partie du classement d’origine : il peut être renommé, déplacé ou masqué, mais pas supprimé.</p>}
  {draft.id&&!draft.builtIn&&(used>0||height>1)&&<p className="small">Pour le supprimer, classez d’abord ailleurs ce qu’il contient.</p>}
 </fieldset>{error&&<p role="alert" className="error-message">{error}</p>}</SafeForm>;
}

function TermList({kind,library,edit,move,busy}:{kind:TermKind;library:Library;edit:(term:LibraryTerm)=>void;move:(term:LibraryTerm,step:number)=>void;busy:boolean}){
 const {terms,usage}=library;
 return <ul className="library-terms">{termTree(terms,kind).map(({term,depth})=>{
  const siblings=childTerms(terms,kind,term.parentId),index=siblings.findIndex(item=>item.id===term.id),count=usage[term.id]??0;
  return <li key={term.id} data-depth={depth}>
   <button type="button" className="library-move" aria-label={'Monter : '+term.label} disabled={busy||index===0} onClick={()=>move(term,-1)}><ArrowUp size={18} aria-hidden="true"/></button>
   <button type="button" className="library-move" aria-label={'Descendre : '+term.label} disabled={busy||index===siblings.length-1} onClick={()=>move(term,1)}><ArrowDown size={18} aria-hidden="true"/></button>
   <div><strong>{term.label}</strong><small>{count} {count>1?'contenus rangés':'contenu rangé'} ici{term.hidden&&' · Masqué'}</small></div>
   {kind==='rubrique'&&depth<maxTermDepth-1&&<button type="button" className="btn outline" aria-label={'Ajouter une sous-catégorie dans '+term.label} onClick={()=>edit(blankTerm('rubrique',term.id))}><Plus size={16} aria-hidden="true"/>Sous-catégorie</button>}
   <button type="button" className="btn outline" aria-label={'Modifier : '+term.label} onClick={()=>edit(term)}>Modifier</button>
  </li>})}</ul>;
}

export default function LibraryPanel(){
 const [library,setLibrary]=useState<Library|null>(null),[view,setView]=useState<'documents'|'terms'>('documents');
 const [draft,setDraft]=useState<Draft|null>(null),[bulk,setBulk]=useState(false),[term,setTerm]=useState<LibraryTerm|null>(null);
 const [message,setMessage]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [query,setQuery]=useState(''),[state,setState]=useState(''),[section,setSection]=useState('');
 async function load(){try{setLibrary(await request<Library>(endpoint));setError('')}catch(reason){setError(problem(reason,'Chargement impossible.'))}}
 useEffect(()=>{let active=true;request<Library>(endpoint).then(value=>{if(active)setLibrary(value)}).catch(reason=>{if(active)setError(problem(reason,'Chargement impossible.'))});return()=>{active=false}},[]);
 function open(next:{draft?:Draft;term?:LibraryTerm;bulk?:boolean}){setMessage('');setError('');setBulk(Boolean(next.bulk));setDraft(next.draft??null);setTerm(next.term??null)}
 const updateTerms=(terms:LibraryTerm[])=>setLibrary(current=>current&&{...current,terms});
 async function move(item:LibraryTerm,step:number){
  if(!library)return;
  const ids=childTerms(library.terms,item.kind,item.parentId).map(entry=>entry.id),index=ids.indexOf(item.id);
  [ids[index],ids[index+step]]=[ids[index+step],ids[index]];setBusy(true);setError('');setMessage('');
  try{updateTerms((await request<{terms:LibraryTerm[]}>(termsEndpoint,'PUT',{ids})).terms);setMessage('Ordre enregistré.')}catch(reason){setError(problem(reason))}finally{setBusy(false)}
 }
 const terms=library?.terms??[],needle=query.trim().toLocaleLowerCase('fr');
 const shown=(library?.documents??[]).filter(item=>item.title.toLocaleLowerCase('fr').includes(needle)&&(!state||documentState(item)===state)&&(!section||termPath(terms,item.rubrique).some(entry=>entry.id===section)));
 const title=draft?(draft.id?'Modifier la ressource':'Ajouter une ressource'):term?(term.id?'Modifier : '+term.label:term.kind==='rubrique'?'Nouvelle catégorie':'Nouveau sujet'):bulk?'Importer plusieurs fichiers':'Médiathèque';
 return <section className="news-panel library-panel">
  <div className="panel-heading"><div><h2>{title}</h2><p>Les fiches du catalogue y apparaissent d’elles-mêmes. Ajoutez ici les documents, vidéos, sons, photos et visites à 360°.</p></div>
   {!draft&&!term&&!bulk&&view==='documents'&&<div className="admin-toolbar"><button type="button" className="btn outline" disabled={!library} onClick={()=>open({bulk:true})}><Upload size={18} aria-hidden="true"/>Importer plusieurs fichiers</button><button type="button" className="btn dark" disabled={!library} onClick={()=>open({draft:blank()})}><Plus size={18} aria-hidden="true"/>Ajouter une ressource</button></div>}</div>
  {message&&<p role="status" className="notice">{message}</p>}{error&&<p role="alert" className="error-message">{error}</p>}
  {bulk?<BulkImport terms={terms} cancel={()=>open({})} done={async text=>{open({});setMessage(text);await load()}}/>
   :draft?<DocumentEditor key={draft.id} initial={draft} terms={terms} fiches={library?.fiches??[]} cancel={()=>{open({});void load()}} done={async text=>{open({});setMessage(text);await load()}}/>
   :term?<TermEditor key={term.kind+term.id} initial={term} terms={terms} used={library?.usage[term.id]??0} cancel={()=>open({})} done={(next,text)=>{open({});updateTerms(next);setMessage(text)}}/>
   :<>
    <div className="library-tabs" role="group" aria-label="Partie de la médiathèque"><button type="button" disabled={!library} aria-pressed={view==='documents'} onClick={()=>{setView('documents');open({})}}>Ressources</button><button type="button" disabled={!library} aria-pressed={view==='terms'} onClick={()=>{setView('terms');open({})}}>Catégories et sujets</button></div>
    {!library?!error&&<p role="status">Chargement…</p>:view==='documents'?<>
     {library.documents.length>0&&<div className="library-find"><label>Rechercher une ressource<input value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <label>Catégorie<select value={section} onChange={event=>setSection(event.target.value)}><option value="">Toutes</option>{termTree(terms,'rubrique').map(({term:item,depth})=><option key={item.id} value={item.id}>{termOption(item,depth)}</option>)}</select></label>
      <label>État<select value={state} onChange={event=>setState(event.target.value)}><option value="">Tous</option><option value="published">Publiées</option><option value="draft">Brouillons</option><option value="archived">Archivées</option></select></label></div>}
     {!library.documents.length?<div className="notice">Aucune ressource pour le moment. Ajoutez un premier document, une photo ou une vidéo.</div>:!shown.length&&<div className="notice">Aucune ressource ne correspond à la recherche.</div>}
     <div className="news-list">{shown.map(item=><article key={item.id}>
      {documentCover(item)?<img src={documentCover(item)} alt="" loading="lazy"/>:<div className="library-no-cover">{typeName(item.type)}</div>}
      <div><span>{item.publishedAt?'Publiée le '+newsDate(item.publishedAt,'fr'):stateNames[documentState(item)]} · {typeName(item.type)}{item.featured&&' · Recommandée'}</span><h3>{item.title}</h3><span>{termPath(terms,item.rubrique).map(entry=>entry.label).join(' › ')}{item.subjects.length>0&&' · '+sortTerms(terms.filter(entry=>item.subjects.includes(entry.id))).map(entry=>entry.label).join(', ')}</span><Usage stats={library.stats[item.id]}/></div>
      {!item.publishedAt?<a href={'/mediatheque/apercu/'+item.id} target="_blank" rel="noreferrer">Aperçu <Eye size={16} aria-hidden="true"/></a>:<a href={documentUrl(item.slug)} target="_blank" rel="noreferrer">Voir <ArrowUpRight size={16} aria-hidden="true"/></a>}
      <button type="button" className="btn outline" aria-label={'Modifier : '+item.title} onClick={()=>open({draft:item})}>Modifier</button>
     </article>)}</div>
    </>:<>
     <div className="panel-heading"><h3>Catégories</h3><button type="button" className="btn dark" onClick={()=>open({term:blankTerm('rubrique')})}><Plus size={16} aria-hidden="true"/>Nouvelle catégorie</button></div>
     <p className="small">Trois niveaux au maximum. Une catégorie vide n’apparaît pas sur le site.</p>
     <TermList kind="rubrique" library={library} busy={busy} edit={item=>open({term:item})} move={(item,step)=>void move(item,step)}/>
     <div className="panel-heading"><h3>Sujets</h3><button type="button" className="btn dark" onClick={()=>open({term:blankTerm('sujet')})}><Plus size={16} aria-hidden="true"/>Nouveau sujet</button></div>
     <TermList kind="sujet" library={library} busy={busy} edit={item=>open({term:item})} move={(item,step)=>void move(item,step)}/>
    </>}
   </>}
 </section>;
}
