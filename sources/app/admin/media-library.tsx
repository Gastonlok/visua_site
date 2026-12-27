'use client';
import {useEffect,useMemo,useState} from 'react';
import {categoryLabel,contentCategories} from '@/lib/content-categories';
import {acceptFiles,formatBytes,kindLabels,type MediaAsset,type MediaLimits} from '@/lib/media-assets';
import {uploadMedia} from '@/lib/upload-media';
import type {ContentAttachment} from '@/lib/models';

type Props={
 category?:string;
 selectedVideoUrl?:string;
 attachedIds?:string[];
 onSelectVideo?:(asset:MediaAsset)=>void;
 onAttachDocument?:(attachment:ContentAttachment)=>void;
};

const groups=Array.from(new Set(contentCategories.map(category=>category.group)));
export default function MediaLibrary({category,selectedVideoUrl='',attachedIds=[],onSelectVideo,onAttachDocument}:Props){
 const [items,setItems]=useState<MediaAsset[]>([]),[limits,setLimits]=useState<MediaLimits|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [query,setQuery]=useState(''),[kind,setKind]=useState(''),[categoryFilter,setCategoryFilter]=useState(''),[uploadCategory,setUploadCategory]=useState(category&&contentCategories.some(item=>item.id===category)?category:contentCategories[0].id),[progress,setProgress]=useState<number|null>(null);
 async function load(){try{const response=await fetch('/api/admin/media-assets'),value=await response.json();if(!response.ok)throw Error(value.error);setItems(value.items);setLimits(value.limits);setError('')}catch(reason){setError(reason instanceof Error?reason.message:'Chargement des fichiers impossible.')}finally{setLoading(false)}}
 useEffect(()=>{let active=true;fetch('/api/admin/media-assets').then(async response=>{const value=await response.json();if(!response.ok)throw Error(value.error);return value as {items:MediaAsset[];limits:MediaLimits}}).then(value=>{if(active){setItems(value.items);setLimits(value.limits);setError('')}}).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Chargement des fichiers impossible.')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
 const filtered=useMemo(()=>items.filter(item=>(!kind||item.kind===kind)&&(!categoryFilter||item.category===categoryFilter)&&item.name.toLowerCase().includes(query.trim().toLowerCase())),[items,kind,categoryFilter,query]);
 async function upload(file:File){
  setError('');setMessage('');
  try{await uploadMedia(file,uploadCategory,setProgress);setMessage('Fichier importé et classé.');await load()}
  catch(reason){setError(reason instanceof Error?reason.message:'Import impossible.')}finally{setProgress(null)}
 }
 async function remove(asset:MediaAsset){
  if(!confirm('Supprimer définitivement « '+asset.name+' » des fichiers importés ?'))return;setError('');setMessage('');
  try{const response=await fetch('/api/admin/media-assets/'+asset.id,{method:'DELETE',headers:{'Content-Type':'application/json'},body:'{}'}),value=await response.json();if(!response.ok)throw Error(value.error);setMessage('Fichier supprimé.');await load()}catch(reason){setError(reason instanceof Error?reason.message:'Suppression impossible.')}
 }
 return <section className="media-library" aria-label="Fichiers importés">
  <div className="panel-heading"><div><h3>Fichiers importés</h3>{limits&&<p>Vidéos MP4 ou WebM jusqu’à {formatBytes(limits.video)} · PDF jusqu’à {formatBytes(limits.document)} · sons MP3, M4A, OGG ou WAV jusqu’à {formatBytes(limits.audio)}.</p>}</div><span className="pill">{items.length} fichiers</span></div>
  {message&&<p role="status" className="admin-msg">{message}</p>}{error&&<p role="alert" className="error-message">{error}</p>}
  <div className="media-upload-box"><label>Catégorie du fichier<select value={uploadCategory} onChange={event=>setUploadCategory(event.target.value)}>{groups.map(group=><optgroup label={group} key={group}>{contentCategories.filter(category=>category.group===group).map(category=><option value={category.id} key={category.id}>{category.label}</option>)}</optgroup>)}</select></label>
  <label className="media-file-input">Importer une vidéo, un PDF ou un son<input type="file" accept={acceptFiles('video','document','audio')} disabled={progress!==null} onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(file)void upload(file)}}/></label>
  {progress!==null&&<div className="upload-progress" role="status"><progress max="100" value={progress}/><span>Import : {progress} %</span></div>}</div>
  <div className="media-filters"><label>Rechercher<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nom du fichier"/></label><label>Type de fichier<select value={kind} onChange={event=>setKind(event.target.value)}><option value="">Tous</option>{Object.entries(kindLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Catégorie des fichiers<select value={categoryFilter} onChange={event=>setCategoryFilter(event.target.value)}><option value="">Toutes</option>{groups.map(group=><optgroup label={group} key={group}>{contentCategories.filter(category=>category.group===group).map(category=><option value={category.id} key={category.id}>{category.label}</option>)}</optgroup>)}</select></label></div>
  {loading?<p role="status">Chargement des fichiers…</p>:filtered.length===0?<div className="notice">Aucun fichier ne correspond aux filtres.</div>:<div className="media-asset-grid">{filtered.map(asset=>{
   const selected=selectedVideoUrl===asset.url||attachedIds.includes(asset.id);return <article className={'media-asset '+(selected?'selected':'')} key={asset.id}>
    {asset.kind==='video'?<video controls preload="metadata" src={asset.previewUrl}/>:asset.kind==='audio'?<audio controls preload="none" src={asset.previewUrl}/>:asset.kind==='panorama'?<a href={asset.previewUrl} target="_blank" rel="noreferrer"><img src={asset.previewUrl} alt={asset.name} loading="lazy"/></a>:<a className="document-preview" href={asset.previewUrl} target="_blank" rel="noreferrer">PDF</a>}
    <div><span className="pill">{kindLabels[asset.kind]}</span><h4>{asset.name}</h4><p>{categoryLabel(asset.category)} · {formatBytes(asset.byteSize)}</p></div>
    <div className="admin-toolbar">{asset.kind==='video'&&onSelectVideo&&<button type="button" className="btn outline" disabled={selectedVideoUrl===asset.url} onClick={()=>onSelectVideo(asset)}>{selectedVideoUrl===asset.url?'Vidéo sélectionnée':'Utiliser cette vidéo'}</button>}{asset.kind==='document'&&onAttachDocument&&<button type="button" className="btn outline" disabled={attachedIds.includes(asset.id)} onClick={()=>onAttachDocument({assetId:asset.id,title:asset.name,url:asset.url,mimeType:asset.mimeType,size:asset.byteSize})}>{attachedIds.includes(asset.id)?'Document joint':'Joindre à la fiche'}</button>}<button type="button" className="btn danger" disabled={!asset.canDelete} title={!asset.canDelete?'Seul le propriétaire ou un responsable des médias peut supprimer ce fichier.':undefined} onClick={()=>void remove(asset)}>Supprimer</button></div>
   </article>})}</div>}
 </section>
}
