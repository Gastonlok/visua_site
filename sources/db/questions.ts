import {randomUUID} from 'node:crypto';
import {cache} from 'react';
import {z} from 'zod';
import {database} from './client';
import {audit} from './repository';
import {publicCache} from '../lib/public-cache';
import {demand,HttpError,type User} from '../lib/permissions';
import {findQuestion,homeQuestionCount,questions as builtIn,type EditorialQuestion,type Question} from '../lib/questions';

type Row={slug:string;content:Omit<Question,'slug'>;image:string;version:number;publishedAt:string|null};
const columns=`slug,content,coalesce('/media-images/'||image_id,content->>'image','') AS image,version,published_at AS "publishedAt"`;
const homeKey='home-questions';

const readQuestions=publicCache('questions',async()=>(await (await database()).query<Row>(
 `SELECT ${columns} FROM questions ORDER BY published_at DESC NULLS FIRST,slug`)).rows);
const readHome=publicCache('home-questions',async()=>(await (await database()).query<{value:string[]}>(
 'SELECT value FROM settings WHERE key=$1',[homeKey])).rows[0]?.value??[]);

function editorial(row:Row):EditorialQuestion{
 return {...row.content,slug:row.slug,image:row.image,version:row.version,publishedAt:row.publishedAt};
}
/** Questions written in the dashboard come first, then the built-in ones, replaced by their edited version if any. */
function merge(rows:Row[]):EditorialQuestion[]{
 const saved=new Map(rows.map(row=>[row.slug,editorial(row)]));
 return [
  ...[...saved.values()].filter(question=>!findQuestion(question.slug)),
  ...builtIn.map(question=>saved.get(question.slug)??{...question,version:0,publishedAt:question.checked}),
 ];
}

export const publicQuestions=cache(async():Promise<{items:Question[];home:string[];unavailable:boolean}>=>{
 try{
  const [rows,home]=await Promise.all([readQuestions(),readHome()]);
  return {items:merge(rows).filter(question=>question.publishedAt),home,unavailable:false};
 }catch(error){
  console.error('[questions]',error instanceof Error?error.message:'Erreur');
  return {items:builtIn,home:[],unavailable:true};
 }
});
export async function publicQuestion(slug:string){
 const {items,unavailable}=await publicQuestions(),question=items.find(item=>item.slug===slug);
 // A question missing only because the database is down must not be reported as deleted.
 if(!question&&unavailable)throw new Error('Questions momentanément indisponibles.');
 return question;
}

export async function editorialQuestions(user:User){
 demand(user,'content:publish');
 const db=await database();
 const [rows,home]=await Promise.all([
  db.query<Row>(`SELECT ${columns} FROM questions ORDER BY published_at DESC NULLS FIRST,slug`),
  db.query<{value:string[]}>('SELECT value FROM settings WHERE key=$1',[homeKey]),
 ]);
 return {items:merge(rows.rows),home:home.rows[0]?.value??[]};
}

const line=(max:number)=>z.string().trim().max(max);
const copyInput=z.object({
 title:line(160),answer:line(400),alt:line(300),
 sections:z.array(z.object({heading:line(160),text:line(3000)})).max(8).transform(list=>list.filter(item=>item.heading||item.text)),
 next:z.object({label:line(80),href:z.union([z.literal(''),line(300).regex(/^\/(?![/\\])[^\s\\]*$/)])}),
});
const input=z.object({
 slug:z.string().max(120),
 version:z.number().int().nonnegative(),
 image:line(300),
 credit:line(180),
 checked:z.string().date(),
 fr:copyInput,
 en:copyInput.nullable(),
 sources:z.array(z.object({title:line(200),url:z.union([z.literal(''),line(1000).url().regex(/^https?:\/\//i)])})).max(12)
  .transform(list=>list.filter(item=>item.title||item.url)),
 publish:z.boolean(),
});
type Copy=z.infer<typeof copyInput>;

function missing(copy:Copy,language:string){
 if(!copy.title)return `Indiquez la question${language}.`;
 if(!copy.answer)return `Écrivez la réponse courte${language}.`;
 if(!copy.alt)return `Décrivez la photo${language}.`;
 if(copy.sections.some(item=>!item.heading||!item.text))return `Chaque partie a besoin d’un titre et d’un texte${language}.`;
 if(Boolean(copy.next.href)!==Boolean(copy.next.label))return `Complétez le bouton de fin : un texte et une page${language}.`;
}
function slugFrom(title:string){
 return title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,80).replace(/^-|-$/g,'')||'question';
}

export async function saveQuestion(value:unknown,user:User){
 demand(user,'content:publish');
 const parsed=input.safeParse(value);
 if(!parsed.success){
  const field=parsed.error.issues[0].path.join('.');
  throw new HttpError(400,field.startsWith('sources')?'Vérifiez l’adresse des sources : elle commence par https://.'
   :field.endsWith('href')?'La page du bouton de fin commence par /, par exemple /metiers.'
   :field==='checked'?'Indiquez la date de vérification.':'Vérifiez les champs de la question.');
 }
 const {slug,version,publish,image,...content}=parsed.data;
 const original=findQuestion(slug);
 if(!content.fr.title)throw new HttpError(400,'Indiquez la question.');
 const imageId=/^\/media-images\/([0-9a-f-]{36})$/i.exec(image)?.[1]??null;
 if(image&&!imageId&&image!==original?.image)throw new HttpError(400,'Importez à nouveau la photo.');
 if(content.en){
  // The page opened by the button is the same in both languages.
  content.en.next.href=content.en.next.label?content.fr.next.href:'';
  if(!content.en.title&&!content.en.answer&&!content.en.alt&&!content.en.sections.length&&!content.en.next.label)content.en=null;
  else if(content.fr.next.href&&!content.en.next.label&&publish)throw new HttpError(400,'Complétez le bouton de fin : un texte et une page (version anglaise).');
 }
 if(publish){
  if(!image)throw new HttpError(400,'Ajoutez une photo avant de publier.');
  const problem=missing(content.fr,'')??(content.en?missing(content.en,' (version anglaise)'):undefined);
  if(problem)throw new HttpError(400,problem);
  if(content.sources.some(source=>!source.title||!source.url))throw new HttpError(400,'Chaque source a besoin d’un nom et d’une adresse.');
 }
 const saved=await (await database()).transaction(async tx=>{
  if(imageId){
   const found=await tx.query('SELECT id FROM uploaded_images WHERE id=$1 AND fiche_id IS NULL FOR UPDATE',[imageId]);
   if(!found.rows.length)throw new HttpError(400,'Importez à nouveau la photo.');
  }
  const values=[JSON.stringify({...content,image:imageId?'':image}),imageId,user.id,publish];
  const insert=async(name:string)=>(await tx.query<Row>(`INSERT INTO questions (slug,content,image_id,updated_by,published_at)
   VALUES ($1,$2,$3,$4,CASE WHEN $5 THEN now() END) ON CONFLICT (slug) DO NOTHING RETURNING ${columns}`,[name,...values])).rows[0];
  let row:Row|undefined;
  if(!slug){
   // The address is chosen once and never changes, so shared links keep working.
   const name=slugFrom(content.fr.title);
   if(!findQuestion(name))row=await insert(name);
   row??=await insert(name+'-'+randomUUID().slice(0,8));
  }else if(original&&version===0)row=await insert(slug);
  else row=(await tx.query<Row>(`UPDATE questions SET content=$2,image_id=$3,updated_by=$4,updated_at=now(),version=version+1,
   published_at=CASE WHEN $5 THEN coalesce(published_at,now()) END
   WHERE slug=$1 AND version=$6 RETURNING ${columns}`,[slug,...values,version])).rows[0];
  if(!row)throw new HttpError(409,'Cette question a été modifiée ailleurs. Rechargez la liste avant de la modifier.');
  await audit(tx,user.id,publish?'question:publish':'question:draft',row.slug);
  return row;
 });
 return editorial(saved);
}

const homeInput=z.array(z.string().max(120)).length(homeQuestionCount);
export async function saveHomeQuestions(value:unknown,user:User){
 demand(user,'content:publish');
 const parsed=homeInput.safeParse(value);
 if(!parsed.success)throw new HttpError(400,'Vérifiez les questions choisies.');
 const chosen=parsed.data.filter(Boolean);
 if(new Set(chosen).size!==chosen.length)throw new HttpError(400,'Choisissez trois questions différentes.');
 const {items}=await editorialQuestions(user);
 if(chosen.some(slug=>!items.some(item=>item.slug===slug&&item.publishedAt)))throw new HttpError(400,'Seule une question publiée peut apparaître à l’accueil.');
 await (await database()).transaction(async tx=>{
  await tx.query('INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=now()',[homeKey,JSON.stringify(parsed.data)]);
  await audit(tx,user.id,'question:home',homeKey);
 });
 return parsed.data;
}
