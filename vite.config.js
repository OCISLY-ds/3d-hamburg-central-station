import {defineConfig} from 'vite'
import {rm} from 'node:fs/promises'
import {resolve} from 'node:path'

// `npm run build` makes the public site: no CityGML view and none of its data.
// The dev server and `npm run build:full` keep the view for modelling work.
// frontages.bin always ships, because the walk modes use it as the street backdrop.
const cityOnly=['district.bin','station.bin','ground.cm']

export default defineConfig(({command,mode})=>{
 const citygml=command==='serve'||mode==='full'
 let outDir
 return {
  define:{'import.meta.env.CITYGML':JSON.stringify(citygml)},
  plugins:[{
   name:'drop-citygml',
   apply:'build',
   configResolved(config){outDir=resolve(config.root,config.build.outDir)},
   async closeBundle(){
    if(citygml)return
    for(const file of cityOnly)await rm(resolve(outDir,'lod3',file),{force:true})
   }
  }]
 }
})
