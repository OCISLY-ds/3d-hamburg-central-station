import {fileURLToPath} from 'node:url'

// Shared setup for the checks. Browser checks expect `npm run dev`; set
// BASE_URL to check another server, e.g. `vite preview` on port 4173.
export const base=(process.env.BASE_URL||'http://localhost:5173').replace(/\/$/,'')
// Repository root with a trailing slash, so checks run from any directory.
export const repo=fileURLToPath(new URL('../',import.meta.url))
export const launch=async()=>(await import('playwright')).chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
