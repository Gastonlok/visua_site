import {revalidateTag,unstable_cache} from 'next/cache.js';

const tag='public-data';
// Tests and one-off scripts run outside a Next.js request, where no shared cache exists.
const disabled=()=>process.env.NODE_ENV==='test'||Boolean(process.env.VISUA_TEST_DATABASE);

/** Shares a public read between visitors. A failed read is never stored. Dates come back as strings. */
export function publicCache<A extends (string|number|undefined)[],T>(name:string,read:(...args:A)=>Promise<T>){
 const cached=unstable_cache(read,['visua',name],{tags:[tag],revalidate:3600});
 return (...args:A):Promise<T>=>disabled()?read(...args):cached(...args);
}

/** Call after any administration change that is visible on the public site. */
export function refreshPublicData(){
 if(!disabled())revalidateTag(tag,{expire:0});
}
