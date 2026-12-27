import {cache} from 'react';
import {database,type SqlConnection} from './client';
import {publicCache} from '../lib/public-cache';
import {builtInTerms,type LibraryTerm,type TermKind} from '../lib/library-terms';
import {HttpError} from '../lib/permissions';

type Row=Omit<LibraryTerm,'builtIn'>;
const columns=`id,kind,slug,parent_id AS "parentId",label,label_en AS "labelEn",description,coalesce('/media-images/'||image_id,'') AS image,position,hidden,version`;
const builtIn=new Set(builtInTerms.map(term=>term.id));

export async function readTerms(db:SqlConnection):Promise<LibraryTerm[]>{
 const rows=new Map((await db.query<Row>(`SELECT ${columns} FROM library_terms`)).rows.map(row=>[row.id,{...row,builtIn:builtIn.has(row.id)}]));
 return [...builtInTerms.map(term=>rows.get(term.id)??term),...[...rows.values()].filter(term=>!term.builtIn)];
}
const cachedTerms=publicCache('library-terms',async()=>readTerms(await database()));
export const publicTerms=cache(async()=>{
 try{return await cachedTerms()}
 catch(error){console.error('[mediatheque]',error instanceof Error?error.message:'Erreur');return builtInTerms}
});

/** Locks the chosen terms, so that none can be deleted while something is being filed under it. */
export async function demandTerms(tx:SqlConnection,kind:TermKind,ids:string[]){
 const missing=ids.filter(id=>builtInTerms.find(term=>term.id===id)?.kind!==kind);
 if(!missing.length)return;
 const found=new Set((await tx.query<{id:string}>('SELECT id FROM library_terms WHERE kind=$1 AND id=ANY($2::text[]) FOR SHARE',[kind,missing])).rows.map(row=>row.id));
 if(missing.some(id=>!found.has(id)))throw new HttpError(400,kind==='rubrique'?'Cette catégorie n’existe plus. Choisissez-en une autre.':'Un des sujets n’existe plus. Rechargez la page.');
}
