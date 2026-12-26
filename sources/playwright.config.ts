import { defineConfig,devices } from '@playwright/test';
// A second run can work at the same time on its own port, database and build folder.
const port=process.env.E2E_PORT||'3100',origin='http://127.0.0.1:'+port;
export default defineConfig({
 testDir:'./tests/browser',outputDir:'test-results/'+port,timeout:60000,expect:{timeout:15000},workers:1,fullyParallel:false,
 use:{baseURL:origin,trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[{name:'desktop',use:{...devices['Desktop Chrome'],channel:process.platform==='win32'?'msedge':undefined}}],
 webServer:{command:'node --import ./scripts/register.mjs scripts/e2e-server.ts',url:origin+'/connexion',timeout:180000,reuseExistingServer:false},
});
