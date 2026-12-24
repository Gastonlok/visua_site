import { cache } from 'react';
import { listContent } from '../db/repository';
import { publicCache } from './public-cache';
const publishedContent=publicCache('fiches',()=>listContent());
export const listExperiences=cache(async function listExperiences(all = false) {
 try { return { items: all ? await listContent(true) : await publishedContent(), unavailable: false }; }
 catch (error) { console.error('[catalogue]', error instanceof Error ? error.message : 'Erreur'); return { items: [], unavailable: true }; }
});
export const getExperience = cache(async (slug: string) => (await publishedContent()).find(e => e.slug === slug) || null);
