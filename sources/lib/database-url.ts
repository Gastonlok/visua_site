import type {PoolConfig} from 'pg';

/**
 * Supabase signs its certificates with its own authority: DATABASE_CA_CERT holds that public
 * certificate, so the server identity is still verified instead of being ignored.
 */
export function connectionConfig(url:string,ca=process.env.DATABASE_CA_CERT):PoolConfig{
 if(!ca)return {connectionString:url};
 const target=new URL(url);
 // pg lets the URL's sslmode replace the ssl object below.
 for(const name of ['sslmode','sslrootcert','channel_binding'])target.searchParams.delete(name);
 return {connectionString:target.href,ssl:{ca:ca.replaceAll('\\n','\n'),rejectUnauthorized:true}};
}
