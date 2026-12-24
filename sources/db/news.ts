import {randomUUID} from 'node:crypto';
import {cache} from 'react';
import {z} from 'zod';
import {database} from './client';
import {audit} from './repository';
import {publicCache} from '../lib/public-cache';
import {newsTopics,type NewsArticle,type NewsTeaser,type NewsTopic} from '../lib/news';
import {demand,HttpError,type User} from '../lib/permissions';

const columns = `id,title,topic,summary,coalesce('/media-images/'||image_id,'') AS image,
 image_alt AS "imageAlt",published_at AS "publishedAt"`;
const details = `${columns},body,image_credit AS "imageCredit",version,updated_at AS "updatedAt"`;

const readTeasers=publicCache('news-list',async(topic?:NewsTopic,limit?:number)=>(await (await database()).query<NewsTeaser>(
   `SELECT ${columns} FROM news_articles
    WHERE published_at IS NOT NULL AND ($1::text IS NULL OR topic=$1)
    ORDER BY published_at DESC,id DESC LIMIT $2`,[topic??null,limit??null])).rows);

export async function publishedNews(topic?:NewsTopic,limit?:number){
 try{
  return {items:await readTeasers(topic,limit),unavailable:false};
 }catch(error){
  console.error('[actualites]',error instanceof Error?error.message:'Erreur');
  return {items:[],unavailable:true};
 }
}

const readArticle=publicCache('news-article',async(id:string)=>(await (await database()).query<NewsArticle>(
 `SELECT ${details} FROM news_articles WHERE id=$1 AND published_at IS NOT NULL`,[id])).rows[0]??null);
export const publishedArticle=cache(async(id:string)=>z.string().uuid().safeParse(id).success?readArticle(id):null);

export const publishedNewsDates=publicCache('news-dates',async()=>(await (await database()).query<{id:string;updated_at:string}>(
 'SELECT id,updated_at FROM news_articles WHERE published_at IS NOT NULL ORDER BY published_at DESC')).rows);

export async function editorialNews(user:User){
 demand(user,'content:publish');
 return (await (await database()).query<NewsArticle>(
  `SELECT ${details} FROM news_articles ORDER BY updated_at DESC,id DESC`)).rows;
}

const input=z.object({
 id:z.string().uuid().optional(),
 version:z.number().int().nonnegative(),
 topic:z.enum(newsTopics),
 title:z.string().trim().min(1,'Indiquez le titre.').max(160),
 summary:z.string().trim().max(300),
 body:z.string().trim().max(12000),
 image:z.union([z.literal(''),z.string().regex(/^\/media-images\/[0-9a-f-]{36}$/i)]),
 imageAlt:z.string().trim().max(300),
 imageCredit:z.string().trim().max(180),
 publish:z.boolean(),
});
export async function saveNews(value:unknown,user:User){
 demand(user,'content:publish');
 const parsed=input.safeParse(value);
 if(!parsed.success)throw new HttpError(400,'Vérifiez les champs de l’actualité.');
 const article=parsed.data;
 if(article.publish&&!article.body)throw new HttpError(400,'Ajoutez le texte de l’article avant de publier.');
 if(article.publish&&article.image&&!article.imageAlt)throw new HttpError(400,'Décrivez la photo de couverture.');
 const id=article.id??randomUUID();
 const imageId=article.image.split('/')[2]||null;
 return (await database()).transaction(async tx=>{
  if(imageId){
   const image=await tx.query('SELECT id FROM uploaded_images WHERE id=$1 AND fiche_id IS NULL FOR UPDATE',[imageId]);
   if(!image.rows.length)throw new HttpError(400,'Importez à nouveau la photo de couverture.');
  }
  const values=[id,article.title,article.topic,article.summary,article.body,imageId,
   imageId?article.imageAlt:'',imageId?article.imageCredit:'',user.id,article.publish];
  const result=article.id
   ? await tx.query<NewsArticle>(`UPDATE news_articles SET title=$2,topic=$3,summary=$4,body=$5,
      image_id=$6,image_alt=$7,image_credit=$8,updated_by=$9,updated_at=now(),version=version+1,
      published_at=CASE WHEN $10 THEN coalesce(published_at,now()) END
      WHERE id=$1 AND version=$11 RETURNING ${details}`,[...values,article.version])
   : await tx.query<NewsArticle>(`INSERT INTO news_articles
      (id,title,topic,summary,body,image_id,image_alt,image_credit,updated_by,published_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,CASE WHEN $10 THEN now() END) RETURNING ${details}`,values);
  if(!result.rows.length)throw new HttpError(409,'Cette actualité a été modifiée ailleurs. Rechargez la liste avant de la modifier.');
  await audit(tx,user.id,article.publish?'news:publish':'news:draft',id);
  return result.rows[0];
 });
}
