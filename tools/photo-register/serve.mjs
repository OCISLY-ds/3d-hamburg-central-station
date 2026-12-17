// Photo registration tool: a Vite dev server for the project root with a small
// local API for listing photos, saving registrations and storing model renders.
// Run with `npm run register`. Nothing here is part of the public explorer build.
import {createServer} from 'vite'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdir,readdir,readFile,stat,writeFile} from 'node:fs/promises'
import {basename,dirname,extname,join,relative,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const run=promisify(execFile)
const here=dirname(fileURLToPath(import.meta.url))
const root=resolve(here,'../..')
const images=join(root,'images')
const converted=join(images,'.converted')
const store=join(here,'registrations.json')
const renders=join(here,'renders')
const shown=new Set(['.jpg','.jpeg','.png','.webp'])
const port=Number(process.env.PORT)||5174

const posix=p=>p.split(sep).join('/')
const inside=(base,p)=>{const r=relative(base,p);return r&&!r.startsWith('..')&&!r.startsWith(sep)}

// iPhone photos arrive as HEIC, which Chrome cannot display. macOS `sips`
// converts them once into images/.converted and keeps the EXIF focal length.
async function viewable(file){
 if(extname(file).toLowerCase()!=='.heic')return file
 const out=join(converted,relative(images,file)).replace(/\.heic$/i,'.jpg')
 const [src,dst]=await Promise.all([stat(file),stat(out).catch(()=>null)])
 if(dst&&dst.mtimeMs>=src.mtimeMs)return out
 await mkdir(dirname(out),{recursive:true})
 try{await run('sips',['-s','format','jpeg','-s','formatOptions','90',file,'--out',out])}
 catch(error){console.warn('Cannot convert',file,error.message);return null}
 return out
}
async function scan(dir,list=[]){
 for(const entry of await readdir(dir,{withFileTypes:true})){
   if(entry.name.startsWith('.'))continue
   const file=join(dir,entry.name)
   if(entry.isDirectory()){await scan(file,list);continue}
   const ext=extname(entry.name).toLowerCase()
   if(!shown.has(ext)&&ext!=='.heic')continue
   const view=await viewable(file)
   if(view)list.push({photo:posix(relative(root,file)),url:encodeURI('/'+posix(relative(root,view)))})
 }
 return list
}
async function body(req){
 const chunks=[]
 for await(const chunk of req)chunks.push(chunk)
 return Buffer.concat(chunks)
}
const safeName=name=>basename(String(name||'')).replace(/[^\w.\- ]+/g,'_').replace(/^\.+/,'')

function api(){
 return {name:'photo-register-api',configureServer(server){
   server.middlewares.use(async(req,res,next)=>{
     if(!req.url.startsWith('/__photos/'))return next()
     const url=new URL(req.url,'http://localhost')
     const reply=(code,data)=>{res.statusCode=code;res.setHeader('content-type','application/json');res.end(JSON.stringify(data))}
     try{
       if(req.method==='GET'&&url.pathname==='/__photos/list'){
         await mkdir(images,{recursive:true})
         const saved=JSON.parse(await readFile(store,'utf8').catch(()=>'null'))
         return reply(200,{photos:await scan(images),saved})
       }
       if(req.method==='POST'&&url.pathname==='/__photos/save'){
         const data=JSON.parse((await body(req)).toString('utf8'))
         if(!Array.isArray(data?.photos))return reply(400,{error:'Expected {photos:[…]}'})
         // One entry field per line, short number arrays kept inline for diffs and reading.
         const text=JSON.stringify(data,null,1).replace(/\[\s+([-\d.,\s]+?)\s+\]/g,(_,n)=>'['+n.replace(/\s+/g,'')+']')
         await writeFile(store,text+'\n')
         return reply(200,{ok:true,file:posix(relative(root,store))})
       }
       if(req.method==='POST'&&url.pathname==='/__photos/render'){
         const name=safeName(url.searchParams.get('id'))
         if(!name)return reply(400,{error:'Missing id'})
         await mkdir(renders,{recursive:true})
         const file=join(renders,name+'.jpg')
         await writeFile(file,await body(req))
         return reply(200,{ok:true,file:posix(relative(root,file))})
       }
       if(req.method==='POST'&&url.pathname==='/__photos/upload'){
         const name=safeName(url.searchParams.get('name'))
         const ext=extname(name).toLowerCase()
         if(!name||!shown.has(ext)&&ext!=='.heic')return reply(400,{error:'Use JPEG, PNG, WebP or HEIC'})
         const folder=join(images,'interior')
         await mkdir(folder,{recursive:true})
         const file=join(folder,name)
         if(!inside(images,file))return reply(400,{error:'Bad name'})
         await writeFile(file,await body(req))
         const view=await viewable(file)
         return reply(200,{photo:posix(relative(root,file)),url:view&&encodeURI('/'+posix(relative(root,view)))})
       }
       reply(404,{error:'Unknown endpoint'})
     }catch(error){
       console.error(error)
       reply(500,{error:error.message})
     }
   })
 }}
}

const server=await createServer({
 root,configFile:false,plugins:[api()],
 // Separate optimizer cache, so switching to npm run dev does not re-bundle.
 cacheDir:'node_modules/.vite-register',
 server:{port,strictPort:false,open:'/tools/photo-register/'}
})
await server.listen()
server.printUrls()
console.log('  Photos: images/ (drops go to images/interior/)\n  Output: tools/photo-register/registrations.json')
