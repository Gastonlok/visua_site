import type { NextConfig } from 'next';
const config: NextConfig = { distDir:process.env.VISUA_TEST_DATABASE&&process.env.NODE_ENV!=='production'?'.next-e2e'+(process.env.E2E_PORT?'/'+process.env.E2E_PORT:''):'.next', poweredByHeader: false, serverExternalPackages: ['pg','@electric-sql/pglite'], devIndicators: false,
 // The library became the media library: addresses already shared keep working.
 redirects:async()=>[{source:'/bibliotheque',destination:'/mediatheque',permanent:true},{source:'/bibliotheque/:path*',destination:'/mediatheque/:path*',permanent:true}] };
export default config;
