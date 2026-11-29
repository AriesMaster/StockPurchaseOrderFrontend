import { writeFileSync } from 'node:fs';
const origin=process.env.STOCKFLOW_DEMO_API_ORIGIN;
if(!origin)throw new Error('STOCKFLOW_DEMO_API_ORIGIN must point to the dedicated demo API');
const url=new URL(origin);
if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash||
   url.hostname==='stockflow-backend-5cke.onrender.com')
 throw new Error('Use the HTTPS origin of a separate demo API, never the development service');
writeFileSync('dist/stock-purchase-order-frontend/browser/_redirects',
 `/api/* ${url.origin}/api/:splat 200!\n/* /index.html 200\n`);
