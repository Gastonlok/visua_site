'use client';
import {useEffect,useState} from 'react';
import {rubriqueOf,subjectsOf} from '@/lib/library';
import {sortTerms,termOption,termPath,termTree,type LibraryTerm} from '@/lib/library-terms';
import type {Experience} from '@/lib/models';
import './library-panel.css';

export function SubjectChoice({terms,value,change}:{terms:LibraryTerm[];value:string[];change:(value:string[])=>void}){
 return <div className="library-subjects">{sortTerms(terms.filter(term=>term.kind==='sujet'&&(!term.hidden||value.includes(term.id)))).map(term=><label className="check-label" key={term.id}>
  <input type="checkbox" checked={value.includes(term.id)} onChange={event=>change(event.target.checked?[...value,term.id]:value.filter(id=>id!==term.id))}/>{termOption(term,0)}</label>)}</div>;
}

/** Where a catalogue entry appears in the library. Nothing is stored until someone makes a choice. */
export default function LibraryPlace({fiche,change}:{fiche:Experience;change:(fields:Partial<Pick<Experience,'rubrique'|'subjects'>>)=>void}){
 const [terms,setTerms]=useState<LibraryTerm[]>([]),[error,setError]=useState('');
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/admin/library/terms',{signal:controller.signal}).then(async response=>{const value=await response.json();if(!response.ok)throw new Error(value.error);setTerms(value.terms)})
   .catch(reason=>{if(!controller.signal.aborted)setError(reason instanceof Error?reason.message:'Chargement impossible.')});
  return ()=>controller.abort();
 },[]);
 const automatic=termPath(terms,rubriqueOf({...fiche,rubrique:undefined})).map(term=>term.label).join(' › ');
 return <fieldset className="library-place"><legend>Classement dans la médiathèque</legend>
  {error?<p role="alert" className="error-message">{error}</p>:!terms.length?<p role="status">Chargement…</p>:<>
   <label>Catégorie de la médiathèque<select value={fiche.rubrique??''} onChange={event=>change({rubrique:event.target.value||undefined})}><option value="">Automatique : {automatic}</option>{termTree(terms,'rubrique').map(({term,depth})=><option key={term.id} value={term.id}>{termOption(term,depth)}</option>)}</select></label>
   <div><strong>Sujets</strong><p className="small">{fiche.subjects?'Choisis pour cette fiche.':'Proposés d’après la catégorie. Cochez ou décochez pour les changer.'}</p><SubjectChoice terms={terms} value={subjectsOf(fiche)} change={subjects=>change({subjects})}/></div>
  </>}
 </fieldset>;
}
