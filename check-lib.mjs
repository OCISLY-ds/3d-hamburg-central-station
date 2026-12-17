import {chromium} from 'playwright'

// Shared setup for the browser checks. They expect `npm run dev`; set
// BASE_URL to check another server, e.g. `vite preview` on port 4173.
export const base=(process.env.BASE_URL||'http://localhost:5173').replace(/\/$/,'')
export const launch=()=>chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
