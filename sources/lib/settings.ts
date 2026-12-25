import { z } from 'zod';
import { database } from '../db/client';
import { publicCache } from './public-cache';
export const publicPaths=['/','/catalogue','/bibliotheque','/metiers','/metiers/enfants','/destinations','/destinations/enfants','/actualite','/questions','/experiences','/organisations','/qui-sommes-nous','/offres','/contact','/ressources','/mentions-legales','/confidentialite','/cookies','/accessibilite','/credits'];
export const settingsInput=z.object({
 brand:z.string().trim().min(2).max(40), seoTitle:z.string().trim().min(5).max(120), seoDescription:z.string().trim().min(20).max(300),
 redirects:z.array(z.object({source:z.string().regex(/^\/[a-zA-Z0-9/_-]+$/).max(300),destination:z.string().regex(/^\/[a-zA-Z0-9/_-]*$/).max(300)})).max(200),
});
export type SiteSettings=z.infer<typeof settingsInput>;
export const defaultSettings: SiteSettings={brand:'VISUA',seoTitle:'VISUA — Métiers & territoires de la RDC',seoDescription:'Découvrez les métiers et les territoires de la RDC. Explorez des fiches documentées, essayez le panorama 360° et préparez une démonstration.',redirects:[]};
const readSettings=publicCache('settings',async()=>(await (await database()).query<{value:unknown}>("SELECT value FROM settings WHERE key='site'")).rows[0]??null);
export async function getSettings():Promise<SiteSettings> {
 try {const row=await readSettings();return row?settingsInput.parse(row.value):defaultSettings;}
 catch {return defaultSettings;}
}
export function redirectDestination(path:string,settings:SiteSettings) { return settings.redirects.find(r=>r.source.replace(/\/$/,'')===path.replace(/\/$/,''))?.destination || null; }
