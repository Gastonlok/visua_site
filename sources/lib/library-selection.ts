/** Shared with the browser: keep free of catalogue data. */
export const libraryPath='/bibliotheque';
export const maxSelection=100;
export function parseSelection(value:string){
 return [...new Set(value.split(',').filter(slug=>/^[a-z0-9-]{1,120}$/.test(slug)))].slice(0,maxSelection);
}
