import {database} from '@/db/client';
import {publicCache} from './public-cache';
import {pageVisualInput,visualSlotById,type VisualMap} from './page-visuals';
export async function readPageVisuals():Promise<VisualMap>{
 const rows=(await (await database()).query<{slot:string;value:unknown;version:number}>('SELECT slot,value,version FROM page_visuals')).rows;
 const result:VisualMap={};for(const row of rows){if(!Object.hasOwn(visualSlotById,row.slot))continue;const parsed=pageVisualInput.safeParse(row.value);result[row.slot]={value:parsed.success?parsed.data:null,version:row.version}}return result;
}
const cachedPageVisuals=publicCache('page-visuals',readPageVisuals);
export async function publicPageVisuals():Promise<VisualMap>{try{return await cachedPageVisuals()}catch{return {}}}
