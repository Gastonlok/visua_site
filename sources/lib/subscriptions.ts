import {z} from 'zod';
export const subscriptionStatuses={pending:'À confirmer',active:'Actif',paused:'Suspendu',ended:'Terminé',cancelled:'Annulé'} as const;
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>{const date=new Date(value+'T00:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value},'Date invalide.');
export const subscriptionInput=z.object({
 id:z.string().uuid(),version:z.number().int().min(0),name:z.string().trim().min(2).max(100),
 email:z.string().trim().toLowerCase().email().max(200),organization:z.string().trim().max(160).default(''),
 offer:z.string().trim().min(2).max(160),startsOn:day,endsOn:z.union([day,z.literal('')]),
 status:z.enum(['pending','active','paused','ended','cancelled']),notes:z.string().trim().max(3000).default(''),
}).refine(value=>!value.endsOn||value.endsOn>=value.startsOn,{message:'La fin doit suivre le début.',path:['endsOn']});
export type Subscription=z.infer<typeof subscriptionInput>;
