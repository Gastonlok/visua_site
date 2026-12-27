'use client';

import {useEffect,useRef,useState} from 'react';
import {BookOpen,ChevronLeft,ChevronRight,Maximize2,Minus,Plus} from 'lucide-react';
import type {PDFDocumentProxy} from 'pdfjs-dist';
import {useLocale} from '@/components/language-provider';
import {translateNode} from '@/lib/i18n/tree';
import {openPdf} from '@/lib/open-pdf';

type Reader={file:PDFDocumentProxy;pdfjs:typeof import('pdfjs-dist')};
const zooms=[1,1.25,1.5,2,3];

export default function PdfViewer({url,title,language}:{url:string;title:string;language:string}){
 const locale=useLocale(),[open,setOpen]=useState(false),[reader,setReader]=useState<Reader|null>(null),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 const [page,setPage]=useState(1),[zoom,setZoom]=useState(0),[width,setWidth]=useState(0);
 const frame=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null),sheet=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!open)return;
  let active=true,task:{destroy:()=>Promise<void>}|undefined;
  (async()=>{
   const response=await fetch(url+'?lecture=1');if(!response.ok)throw new Error('Lecture impossible');
   const data=new Uint8Array(await response.arrayBuffer());if(!active)return;
   const opened=await openPdf(data);task=opened.task;
   if(!active){void task.destroy();return}
   const file=await opened.task.promise;if(active)setReader({file,pdfjs:opened.pdfjs});
  })().catch(()=>{if(active)setFailed(true)});
  return ()=>{active=false;setReader(null);void task?.destroy()};
 },[open,url,attempt]);
 useEffect(()=>{
  const element=stage.current;if(!element||!reader)return;
  const observer=new ResizeObserver(()=>setWidth(element.clientWidth));observer.observe(element);
  return ()=>observer.disconnect();
 },[reader]);
 useEffect(()=>{
  const host=sheet.current;if(!reader||!host||!width)return;
  let active=true,cancel=()=>{};
  (async()=>{
   const current=await reader.file.getPage(page);if(!active)return;
   const natural=current.getViewport({scale:1}),viewport=current.getViewport({scale:Math.min(width/natural.width,1.6)*zooms[zoom]});
   // Phones refuse very large drawings.
   const density=Math.min(window.devicePixelRatio||1,2,Math.sqrt(16_000_000/(viewport.width*viewport.height)));
   const canvas=document.createElement('canvas');canvas.width=Math.floor(viewport.width*density);canvas.height=Math.floor(viewport.height*density);canvas.setAttribute('aria-hidden','true');
   const drawing=current.render({canvas,viewport,transform:[density,0,0,density,0,0]});cancel=()=>drawing.cancel();
   await drawing.promise;if(!active)return;
   const text=document.createElement('div');text.className='pdf-text';text.lang=language;
   host.style.width=viewport.width+'px';host.style.height=viewport.height+'px';host.style.setProperty('--total-scale-factor',String(viewport.scale));
   host.replaceChildren(canvas,text);
   // The text can be selected, and read by a screen reader.
   await new reader.pdfjs.TextLayer({textContentSource:current.streamTextContent(),container:text,viewport}).render();
  })().catch(error=>{if(active&&error?.name!=='RenderingCancelledException')setFailed(true)});
  return ()=>{active=false;cancel()};
 },[reader,page,zoom,width,language]);
 if(!open)return translateNode(<button type="button" className="btn dark" onClick={()=>setOpen(true)}><BookOpen size={18} aria-hidden="true"/>Lire en ligne</button>,locale);
 const pages=reader?.file.numPages??0,turn=(step:number)=>{setPage(value=>Math.min(pages,Math.max(1,value+step)));stage.current?.scrollTo(0,0)};
 return translateNode(<div className="pdf-viewer" ref={frame} role="region" aria-label="Lecture du document">
  <div className="pdf-bar">
   <button type="button" aria-label="Page précédente" disabled={page<=1} onClick={()=>turn(-1)}><ChevronLeft size={20} aria-hidden="true"/></button>
   <span role="status">{reader?'Page '+page+' / '+pages:'Ouverture…'}</span>
   <button type="button" aria-label="Page suivante" disabled={page>=pages} onClick={()=>turn(1)}><ChevronRight size={20} aria-hidden="true"/></button>
   <button type="button" aria-label="Réduire" disabled={!reader||zoom===0} onClick={()=>setZoom(zoom-1)}><Minus size={20} aria-hidden="true"/></button>
   <button type="button" aria-label="Agrandir" disabled={!reader||zoom===zooms.length-1} onClick={()=>setZoom(zoom+1)}><Plus size={20} aria-hidden="true"/></button>
   <button type="button" aria-label="Plein écran" className="pdf-full" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void frame.current?.requestFullscreen?.().catch(()=>{})}}><Maximize2 size={18} aria-hidden="true"/></button>
  </div>
  {failed?<div className="pdf-failed" role="alert"><p>Ce document n’a pas pu s’ouvrir ici.</p><button type="button" className="btn dark" onClick={()=>{setFailed(false);setAttempt(attempt+1)}}>Réessayer</button> <a className="btn outline" href={url} target="_blank" rel="noreferrer">Ouvrir dans un autre onglet</a></div>
   :<div className="pdf-stage" ref={stage} tabIndex={0} role="group" aria-label={title} onKeyDown={event=>{if(event.key==='ArrowRight'||event.key==='PageDown'){event.preventDefault();turn(1)}if(event.key==='ArrowLeft'||event.key==='PageUp'){event.preventDefault();turn(-1)}}}><div className="pdf-sheet" ref={sheet}/></div>}
 </div>,locale);
}
