import {randomUUID} from 'node:crypto';
import {cache} from 'react';
import {z} from 'zod';
import {database,type SqlConnection} from './client';
import {demandTerms,readTerms} from './library-terms';
import {audit,listContent} from './repository';
import {publicCache} from '../lib/public-cache';
import {rubriqueOf,subjectsOf} from '../lib/library';
import {builtInTerms,childTerms,maxTermDepth,slugFrom,termHeight,termPath,type LibraryTerm} from '../lib/library-terms';
import {documentLanguages,documentType,documentTypes,maxPhotos,type DocumentLanguage,type DocumentStats,type DocumentType,type LibraryDocument} from '../lib/library-documents';
import {kindLabels,type MediaAssetKind} from '../lib/media-assets';
import {demand,HttpError,type User} from '../lib/permissions';

type Row=Omit<LibraryDocument,'updatedAt'|'publishedAt'|'archivedAt'>&Record<'publishedAt'|'archivedAt',string|Date|null>&{updatedAt:string|Date};
const select=`SELECT i.id,i.slug,i.type,i.title,i.summary,i.body,i.language,i.author,i.credit,i.year,i.rubrique,i.subjects,i.keywords,i.featured,i.version,
 i.rights_confirmed AS "rightsConfirmed",i.published_at AS "publishedAt",i.archived_at AS "archivedAt",i.updated_at AS "updatedAt",coalesce('/media-images/'||i.image_id,'') AS image,
 CASE WHEN a.id IS NULL THEN NULL ELSE jsonb_build_object('id',a.id,'name',a.name,'kind',a.kind,'mimeType',a.mime_type,'byteSize',a.byte_size) END AS file,
 coalesce((SELECT jsonb_agg(jsonb_build_object('url','/media-images/'||g.image_id,'caption',g.caption) ORDER BY g.position) FROM library_item_images g WHERE g.item_id=i.id),'[]'::jsonb) AS photos,
 coalesce((SELECT jsonb_agg(l.fiche_id ORDER BY l.fiche_id) FROM library_item_fiches l WHERE l.item_id=i.id),'[]'::jsonb) AS fiches
 FROM library_items i LEFT JOIN media_assets a ON a.id=i.media_id`;
const iso=(value:string|Date)=>new Date(value).toISOString();
const document=(row:Row):LibraryDocument=>({...row,updatedAt:iso(row.updatedAt),publishedAt:row.publishedAt&&iso(row.publishedAt),archivedAt:row.archivedAt&&iso(row.archivedAt)});

const readPublished=publicCache('library-documents',async()=>(await (await database()).query<Row>(
 select+' WHERE i.published_at IS NOT NULL ORDER BY i.published_at DESC,i.id')).rows.map(document));
export const publicDocuments=cache(async():Promise<{documents:LibraryDocument[];unavailable:boolean}>=>{
 try{return {documents:await readPublished(),unavailable:false}}
 catch(error){console.error('[mediatheque]',error instanceof Error?error.message:'Erreur');return {documents:[],unavailable:true}}
});

/** A resource that is not published yet, for the people who can publish it. */
export async function previewDocument(id:string,user:User){
 demand(user,'content:publish');
 const row=(await (await database()).query<Row>(select+' WHERE i.id=$1',[id])).rows[0];
 return row?document(row):null;
}

/** Adds one to today's total. Nothing about the visitor is kept. */
export async function countUse(slug:string,use:'views'|'downloads'){
 await (await database()).query(`INSERT INTO library_stats (item_id,day,${use}) SELECT id,(now() AT TIME ZONE 'UTC')::date,1 FROM library_items WHERE slug=$1 AND published_at IS NOT NULL
  ON CONFLICT (item_id,day) DO UPDATE SET ${use}=library_stats.${use}+1`,[slug]);
}

/** How many entries, drafts included, are filed directly under each term. */
export async function editorialLibrary(user:User){
 demand(user,'content:publish');
 const db=await database();
 const [rows,terms,fiches,totals]=await Promise.all([db.query<Row>(select+' ORDER BY i.updated_at DESC,i.id'),readTerms(db),listContent(true),
  db.query<DocumentStats&{id:string}>(`SELECT item_id AS id,sum(views)::int AS views,sum(downloads)::int AS downloads,
   coalesce(sum(views) FILTER (WHERE day>current_date-30),0)::int AS "recentViews",coalesce(sum(downloads) FILTER (WHERE day>current_date-30),0)::int AS "recentDownloads" FROM library_stats GROUP BY item_id`)]);
 const documents=rows.rows.map(document),usage:Record<string,number>={};
 for(const id of [...documents.flatMap(item=>[item.rubrique,...item.subjects]),...fiches.flatMap(item=>[rubriqueOf(item),...subjectsOf(item)])])usage[id]=(usage[id]??0)+1;
 const stats:Record<string,DocumentStats>=Object.fromEntries(totals.rows.map(({id,...counts})=>[id,counts]));
 const choices=fiches.filter(item=>item.kind==='metier'||item.kind==='destination').map(item=>({id:item.id,title:item.title,kind:item.kind})).sort((a,b)=>a.title.localeCompare(b.title,'fr'));
 return {documents,terms,usage,stats,fiches:choices};
}

const line=(max:number)=>z.string().trim().max(max);
const picture=/^\/media-images\/([0-9a-f-]{36})$/i;
const documentInput=z.object({
 id:z.union([z.literal(''),z.string().uuid()]),version:z.number().int().nonnegative(),
 type:z.enum(documentTypes.map(type=>type.id) as [DocumentType,...DocumentType[]]),
 language:z.enum(Object.keys(documentLanguages) as [DocumentLanguage,...DocumentLanguage[]]),
 title:line(160),summary:line(400),body:line(12000),author:line(160),credit:line(300),
 year:z.number().int().min(1800).max(2100).nullable(),
 image:line(300),fileId:z.union([z.literal(''),z.string().uuid()]),
 rubrique:line(80),subjects:z.array(line(80)).max(12).transform(list=>[...new Set(list)]),
 keywords:z.array(line(40).min(1)).max(20).transform(list=>[...new Map(list.map(word=>[word.toLocaleLowerCase('fr'),word])).values()]),
 fiches:z.array(line(120)).max(30).transform(list=>[...new Set(list)]),
 photos:z.array(z.object({url:z.string().regex(picture),caption:line(160)})).max(maxPhotos),
 featured:z.boolean(),rightsConfirmed:z.boolean(),state:z.enum(['draft','published','archived']),
});

export async function saveDocument(value:unknown,user:User){
 demand(user,'content:publish');
 const parsed=documentInput.safeParse(value);
 if(!parsed.success){
  const field=parsed.error.issues[0].path[0];
  throw new HttpError(400,field==='year'?'Indiquez une année entre 1800 et 2100, ou laissez vide.':field==='subjects'?'Choisissez 12 sujets au maximum.':field==='keywords'?'Indiquez 20 mots-clés au maximum, de 40 caractères chacun.':field==='fiches'?'Associez 30 métiers et destinations au maximum.':field==='photos'?`Une galerie compte ${maxPhotos} photos au maximum, avec des légendes de 160 caractères.`:'Vérifiez les champs de la ressource.');
 }
 const {id,version,state,...content}=parsed.data,publish=state==='published',type=documentType(content.type),gallery=type.file===null;
 if(!content.title)throw new HttpError(400,'Indiquez le titre.');
 if(!content.rubrique)throw new HttpError(400,'Choisissez une catégorie.');
 const imageId=picture.exec(content.image)?.[1]??null,photos=content.photos.map(photo=>({id:picture.exec(photo.url)![1],caption:photo.caption}));
 if(content.image&&!imageId)throw new HttpError(400,'Importez à nouveau la couverture.');
 if(new Set(photos.map(photo=>photo.id)).size!==photos.length)throw new HttpError(400,'La même photo est présente deux fois.');
 if(gallery?content.fileId:photos.length)throw new HttpError(400,gallery?'Une galerie contient seulement des photos : retirez l’autre fichier.':'Seule une galerie contient des photos : retirez-les ou choisissez le type Galerie photo.');
 if(publish){
  if(gallery&&!photos.length)throw new HttpError(400,'Ajoutez au moins une photo avant de publier.');
  if(!gallery&&!content.fileId)throw new HttpError(400,'Ajoutez un fichier avant de publier.');
  if(content.summary.length<10)throw new HttpError(400,'Écrivez un résumé d’au moins 10 caractères avant de publier.');
  if((type.file==='video'||type.file==='audio')&&!content.body)throw new HttpError(400,'Ajoutez une description ou une transcription avant de publier.');
  if(!content.rightsConfirmed)throw new HttpError(400,'Confirmez les droits de diffusion avant de publier.');
 }
 return (await database()).transaction(async tx=>{
  await demandTerms(tx,'rubrique',[content.rubrique]);await demandTerms(tx,'sujet',content.subjects);
  if(content.fileId){
   const file=(await tx.query<{kind:string}>("SELECT kind FROM media_assets WHERE id=$1 AND status='ready' FOR SHARE",[content.fileId])).rows[0];
   if(!file)throw new HttpError(400,'Ce fichier est introuvable. Importez-le à nouveau.');
   if(file.kind!==type.file)throw new HttpError(400,`Le type « ${type.label} » ne convient pas à ce fichier (${kindLabels[file.kind as MediaAssetKind]}).`);
  }
  if(imageId&&!(await tx.query('SELECT id FROM uploaded_images WHERE id=$1 AND fiche_id IS NULL FOR UPDATE',[imageId])).rows.length)throw new HttpError(400,'Importez à nouveau la couverture.');
  if(photos.length&&(await tx.query('SELECT id FROM uploaded_images WHERE id=ANY($1::text[]) AND fiche_id IS NULL ORDER BY id FOR UPDATE',[photos.map(photo=>photo.id)])).rows.length!==photos.length)throw new HttpError(400,'Une photo est introuvable. Importez-la à nouveau.');
  if(content.fiches.length&&(await tx.query('SELECT id FROM fiches WHERE id=ANY($1::text[]) ORDER BY id FOR KEY SHARE',[content.fiches])).rows.length!==content.fiches.length)throw new HttpError(400,'Un métier ou une destination associé n’existe plus. Rechargez la page.');
  const values=[content.type,content.title,content.summary,content.body,content.language,content.author,content.year,content.fileId||null,imageId,content.rubrique,JSON.stringify(content.subjects),content.rightsConfirmed,user.id,state,JSON.stringify(content.keywords),content.credit,content.featured];
  let saved:string|undefined;
  if(!id){
   // The address is chosen once and never changes, so shared links keep working.
   const insert=async(slug:string)=>(await tx.query<{id:string}>(`INSERT INTO library_items (id,slug,type,title,summary,body,language,author,year,media_id,image_id,rubrique,subjects,rights_confirmed,updated_by,published_at,archived_at,keywords,credit,featured)
    VALUES ($18,$19,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,CASE WHEN $14='published' THEN now() END,CASE WHEN $14='archived' THEN now() END,$15,$16,$17) ON CONFLICT (slug) DO NOTHING RETURNING id`,[...values,randomUUID(),slug])).rows[0]?.id;
   const slug=slugFrom(content.title,'ressource');
   saved=await insert(slug)??await insert(slug+'-'+randomUUID().slice(0,8));
  }else saved=(await tx.query<{id:string}>(`UPDATE library_items SET type=$1,title=$2,summary=$3,body=$4,language=$5,author=$6,year=$7,media_id=$8,image_id=$9,rubrique=$10,subjects=$11,
   rights_confirmed=$12,updated_by=$13,updated_at=now(),version=version+1,published_at=CASE WHEN $14='published' THEN coalesce(published_at,now()) END,
   archived_at=CASE WHEN $14='archived' THEN coalesce(archived_at,now()) END,keywords=$15,credit=$16,featured=$17 WHERE id=$18 AND version=$19 RETURNING id`,[...values,id,version])).rows[0]?.id;
  if(!saved)throw new HttpError(409,'Cette ressource a été modifiée ailleurs. Rechargez la liste avant de la modifier.');
  await tx.query('DELETE FROM library_item_images WHERE item_id=$1',[saved]);await tx.query('DELETE FROM library_item_fiches WHERE item_id=$1',[saved]);
  if(photos.length)await tx.query('INSERT INTO library_item_images (item_id,image_id,position,caption) SELECT $1,p.id,p.position,p.caption FROM unnest($2::text[],$3::text[]) WITH ORDINALITY AS p(id,caption,position)',[saved,photos.map(photo=>photo.id),photos.map(photo=>photo.caption)]);
  if(content.fiches.length)await tx.query('INSERT INTO library_item_fiches (item_id,fiche_id) SELECT $1,unnest($2::text[])',[saved,content.fiches]);
  await audit(tx,user.id,'library:'+state,saved);
  return document((await tx.query<Row>(select+' WHERE i.id=$1',[saved])).rows[0]);
 });
}

/** The file itself stays among the imported files. */
export async function deleteDocument(value:unknown,user:User){
 demand(user,'content:delete');
 const parsed=z.object({id:z.string().uuid(),version:z.number().int()}).safeParse(value);
 if(!parsed.success)throw new HttpError(400,'Ressource introuvable.');
 await (await database()).transaction(async tx=>{
  const removed=await tx.query('DELETE FROM library_items WHERE id=$1 AND version=$2 AND published_at IS NULL RETURNING id',[parsed.data.id,parsed.data.version]);
  if(!removed.rows.length)throw new HttpError(409,'Retirez d’abord cette ressource du site, puis rechargez la liste.');
  await audit(tx,user.id,'library:delete',parsed.data.id);
 });
}

const termInput=z.object({
 id:line(80),version:z.number().int().nonnegative(),kind:z.enum(['rubrique','sujet']),parentId:line(80).nullable(),
 label:line(80),labelEn:line(80),description:line(300),image:line(300),hidden:z.boolean(),
});
/** One change at a time: the tree is checked as a whole. */
async function lockedTerms(tx:SqlConnection){await tx.query('LOCK TABLE library_terms IN SHARE ROW EXCLUSIVE MODE');return readTerms(tx)}
async function writeTerm(tx:SqlConnection,term:LibraryTerm,user:User){
 await tx.query(`INSERT INTO library_terms (id,kind,slug,parent_id,label,label_en,description,position,hidden,updated_by,image_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
  ON CONFLICT (id) DO UPDATE SET parent_id=EXCLUDED.parent_id,label=EXCLUDED.label,label_en=EXCLUDED.label_en,description=EXCLUDED.description,position=EXCLUDED.position,
  hidden=EXCLUDED.hidden,image_id=EXCLUDED.image_id,updated_by=EXCLUDED.updated_by,updated_at=now(),version=library_terms.version+1`,
  [term.id,term.kind,term.slug,term.parentId,term.label,term.labelEn,term.description,term.position,term.hidden,user.id,picture.exec(term.image)?.[1]??null]);
}

export async function saveTerm(value:unknown,user:User){
 demand(user,'content:publish');
 const parsed=termInput.safeParse(value);
 if(!parsed.success)throw new HttpError(400,'Vérifiez les champs : le nom compte 80 caractères au maximum.');
 const input=parsed.data,feminine=input.kind==='rubrique';
 if(input.label.length<2)throw new HttpError(400,feminine?'Indiquez le nom de la catégorie.':'Indiquez le nom du sujet.');
 const imageId=picture.exec(input.image)?.[1];
 if(input.image&&!imageId)throw new HttpError(400,'Importez à nouveau l’image.');
 return (await database()).transaction(async tx=>{
  if(imageId&&!(await tx.query('SELECT id FROM uploaded_images WHERE id=$1 AND fiche_id IS NULL FOR UPDATE',[imageId])).rows.length)throw new HttpError(400,'Importez à nouveau l’image.');
  const terms=await lockedTerms(tx),old=terms.find(term=>term.id===input.id&&term.kind===input.kind),parentId=feminine?input.parentId||null:null;
  if(input.id&&(!old||old.version!==input.version))throw new HttpError(409,'Le classement a été modifié ailleurs. Rechargez la page.');
  if(parentId){
   if(!terms.some(term=>term.id===parentId&&term.kind==='rubrique'))throw new HttpError(400,'La catégorie principale n’existe plus. Rechargez la page.');
   const path=termPath(terms,parentId);
   if(old&&path.some(term=>term.id===old.id))throw new HttpError(400,'Une catégorie ne peut pas être rangée dans elle-même.');
   if(path.length+(old?termHeight(terms,old.id):1)>maxTermDepth)throw new HttpError(400,'Le classement compte trois niveaux au maximum.');
  }
  const siblings=childTerms(terms,input.kind,parentId).filter(term=>term.id!==old?.id),name=input.label.toLocaleLowerCase('fr');
  if(siblings.some(term=>term.label.toLocaleLowerCase('fr')===name))throw new HttpError(409,feminine?'Une catégorie porte déjà ce nom à cet endroit.':'Un sujet porte déjà ce nom.');
  let slug=old?.slug??slugFrom(input.label,input.kind);
  if(!old&&terms.some(term=>term.kind===input.kind&&term.slug===slug))slug+='-'+randomUUID().slice(0,8);
  const position=old&&old.parentId===parentId?old.position:Math.max(0,...siblings.map(term=>term.position))+10;
  const id=old?.id??randomUUID();
  await writeTerm(tx,{...input,id,parentId,slug,position,builtIn:false},user);
  await audit(tx,user.id,'library:'+input.kind,id);
  return readTerms(tx);
 });
}

export async function orderTerms(value:unknown,user:User){
 demand(user,'content:publish');
 const parsed=z.object({ids:z.array(line(80)).min(1).max(200)}).safeParse(value);
 if(!parsed.success)throw new HttpError(400,'Ordre invalide.');
 const {ids}=parsed.data;
 return (await database()).transaction(async tx=>{
  const terms=await lockedTerms(tx),first=terms.find(term=>term.id===ids[0]),siblings=first?childTerms(terms,first.kind,first.parentId):[];
  if(siblings.length!==ids.length||new Set(ids).size!==ids.length||siblings.some(term=>!ids.includes(term.id)))throw new HttpError(409,'Le classement a été modifié ailleurs. Rechargez la page.');
  for(const term of siblings){
   const position=(ids.indexOf(term.id)+1)*10;
   if(position!==term.position)await writeTerm(tx,{...term,position},user);
  }
  await audit(tx,user.id,'library:order',first!.parentId??first!.kind);
  return readTerms(tx);
 });
}

export async function deleteTerm(value:unknown,user:User){
 demand(user,'content:delete');
 const parsed=z.object({id:line(80),version:z.number().int()}).safeParse(value);
 if(!parsed.success)throw new HttpError(400,'Élément introuvable.');
 const {id,version}=parsed.data;
 if(builtInTerms.some(term=>term.id===id))throw new HttpError(409,'Cet élément fait partie du classement d’origine : masquez-le au lieu de le supprimer.');
 return (await database()).transaction(async tx=>{
  const terms=await lockedTerms(tx),old=terms.find(term=>term.id===id);
  if(!old||old.version!==version)throw new HttpError(409,'Le classement a été modifié ailleurs. Rechargez la page.');
  if(terms.some(term=>term.parentId===id))throw new HttpError(409,'Déplacez ou supprimez d’abord ses sous-catégories.');
  // Waits for anyone filing something here, so the next check sees it.
  await tx.query('SELECT id FROM library_terms WHERE id=$1 FOR UPDATE',[id]);
  const used=await tx.query(`SELECT id FROM library_items WHERE rubrique=$1 OR subjects @> $2::jsonb
   UNION ALL SELECT id FROM fiches WHERE metadata @> $3::jsonb OR metadata @> $4::jsonb LIMIT 1`,[id,JSON.stringify([id]),JSON.stringify({rubrique:id}),JSON.stringify({subjects:[id]})]);
  if(used.rows.length)throw new HttpError(409,'Des contenus y sont encore rangés. Classez-les ailleurs, ou masquez cet élément.');
  await tx.query('DELETE FROM library_terms WHERE id=$1',[id]);await audit(tx,user.id,'library:delete-term',id);
  return readTerms(tx);
 });
}
