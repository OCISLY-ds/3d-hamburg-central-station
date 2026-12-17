// Centimetres on the LGV pixel-centre grid, with the station and both
// bridge decks excluded before writing the browser asset. No resampling.
import {readFileSync,writeFileSync} from 'node:fs'
import {frame} from '../src/core/lod3-frame.js'
import {grid,excluded} from '../src/core/terrain-grid.js'

const {x0,y0,size,missing}=grid
const source=process.argv[2]||'data/hauptbahnhof/hbf_dgm1_2022_800m.xyz'
const heights=new Int16Array(size*size).fill(missing)
const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
let masked=0,count=0
for(const line of readFileSync(source,'utf8').trim().split(/\r?\n/)){
 const [e,n,h]=line.trim().split(/\s+/).map(Number)
 const col=e-x0,row=y0-n
 if(col<0||row<0||col>=size||row>=size)continue
 if(!Number.isInteger(col)||!Number.isInteger(row)||!Number.isFinite(h))throw Error('Unexpected DGM grid')
 count++
 const x=e-frame.east,y=n-frame.north
 if(h===-9999||excluded(c*x+s*y,s*x-c*y+frame.zOffset)){masked++;continue}
 heights[row*size+col]=Math.round(h*100)
}
if(count!==size*size||masked<30000)throw Error('Check DGM extent and registration')
writeFileSync('public/lod3/ground.cm',heights)
console.log(count,'DGM pixels,',masked,'excluded')
