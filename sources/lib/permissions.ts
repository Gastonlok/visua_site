export const roles = ['admin', 'support', 'content_manager', 'editor', 'viewer'] as const;
export type Role = typeof roles[number];
export type User = {id:string;email:string;name:string;role:Role;status:'active'|'disabled'};
export type Permission = 'content:write'|'content:publish'|'content:delete'|'users:manage'|'settings:manage'|'requests:manage'|'subscriptions:manage'|'visuals:manage'|'audit:read';
export const roleLabels:Record<Role,string>={admin:'Administrateur principal',support:'Abonnements et assistance',content_manager:'Contenus et médias',editor:'Éditeur',viewer:'Client / consultation'};
export const roleDescriptions:Record<Role,string>={admin:'Tous les accès, création des comptes et attribution des rôles.',support:'Suivi des abonnements, demandes d’information et assistance.',content_manager:'Gestion et publication des fiches, vidéos et visuels des pages.',editor:'Préparation des fiches en brouillon et envoi pour vérification.',viewer:'Consultation du catalogue et de ses propres demandes.'};
const grants:Record<Role,readonly Permission[]>={
 admin:['content:write','content:publish','content:delete','users:manage','settings:manage','requests:manage','subscriptions:manage','visuals:manage','audit:read'],
 support:['requests:manage','subscriptions:manage'],
 content_manager:['content:write','content:publish','content:delete','visuals:manage'],
 editor:['content:write'],viewer:[],
};
export function can(user:User|null,permission:Permission){return !!user&&user.status==='active'&&(grants[user.role]?.includes(permission)??false)}
export class HttpError extends Error {constructor(public status:number,message:string){super(message)}}
export function demand(user:User|null,permission?:Permission):asserts user is User{
 if(!user||user.status!=='active')throw new HttpError(401,'Veuillez vous connecter.');
 if(permission&&!can(user,permission))throw new HttpError(403,'Cette action ne vous est pas autorisée.');
}
