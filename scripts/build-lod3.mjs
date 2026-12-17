// Run from the repository root with npm run lod3 [-- path/to/clip.gml].
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {ShapeUtils,Vector2,Vector3} from 'three'
import {frame,stationIds} from '../src/core/lod3-frame.js'

const source=process.argv[2]||'data/hauptbahnhof/hbf_lod3_2025_800m.gml'
const rows=execFileSync('python3',['scripts/read_lod3.py',source],{maxBuffer:128*1024*1024,encoding:'utf8'}).trim().split('\n')
const targets=new Set(stationIds)
const {east,north,angle,datum,zOffset}=frame
const c=Math.cos(angle),s=Math.sin(angle)
function point(e,n,h){
 const x=e-east,y=n-north
 return new Vector3(c*x+s*y,h-datum+8,s*x-c*y+zOffset)
}

// Newell normal and dominant-plane projection handle upright and sloping
// polygons. Retain the original heights even on nonplanar roof rings.
function triangles(rings){
 const outer=rings[0],normal=new Vector3()
 for(let i=0;i<outer.length;i++){
   const a=outer[i],b=outer[(i+1)%outer.length]
   normal.x+=(a.y-b.y)*(a.z+b.z)
   normal.y+=(a.z-b.z)*(a.x+b.x)
   normal.z+=(a.x-b.x)*(a.y+b.y)
 }
 const [x,y,z]=normal.toArray().map(Math.abs)
 const project=x>=y&&x>=z?v=>new Vector2(v.y,v.z):y>=z?v=>new Vector2(v.x,v.z):v=>new Vector2(v.x,v.y)
 const [boundary,...holes]=rings.map(r=>r.map(project))
 // ShapeUtils mutates closed rings. Remove projected endpoint duplicates
 // from both representations so interior-ring indices stay aligned.
 for(const [i,ring] of [boundary,...holes].entries()){
   while(ring.length>2&&ring[0].equals(ring.at(-1))){ring.pop();rings[i].pop()}
 }
 return ShapeUtils.triangulateShape(boundary,holes)
}

function chunk(){return {ids:[],vertices:[],lookup:new Map(),faces:[],polygons:0,holes:0,degenerate:0}}
// First row across the streets. Export a small walk-only copy so that the
// full district and its original survey elevations stay independently usable.
const frontIds=new Set([
 ...'0z6o 0z8c 0z9C 0zAw 0zu0 0zyq 100z 11e6 0z5s 0z7t 0zCs 0zId 0zLB 0zNC 0zRE 0za9 0zvt 0zz4 0zxO'.split(' ').map(id=>'DEHHALKAJ000'+id),
 'DEHHALKA10006MLt','DEHHALKA4Yl0000J','DEHHALKA5ae000IT'
])
const station=chunk(),district=chunk(),frontages=chunk()
function vertex(group,v){
 const xyz=v.toArray().map(t=>Math.round(t*1000))
 const key=xyz.join(',')
 if(!group.lookup.has(key)){
   group.lookup.set(key,group.vertices.length/3)
   group.vertices.push(...xyz)
 }
 return group.lookup.get(key)
}
function append(group,id,faces){
 const building=group.ids.push(id)-1
 for(const [type,...raw] of faces){
   const rings=raw.map(coords=>{
     const list=[]
     for(let i=0;i<coords.length;i+=3)list.push(point(coords[i],coords[i+1],coords[i+2]))
     return list
   })
   const tris=triangles(rings)
   const points=rings.flat().map(v=>vertex(group,v))
   group.polygons++;group.holes+=rings.length-1
   if(!tris.length)group.degenerate++
   const kind=type==='RoofSurface'?1:type==='WallSurface'?2:3
   for(const [a,b,c] of tris)group.faces.push(points[a],points[b],points[c],(building<<2)|kind)
 }
}
for(const row of rows){
 const [id,faces]=JSON.parse(row)
 append(targets.has(id)?station:district,id,faces)
 if(frontIds.has(id))append(frontages,id,faces)
}
if(station.ids.length!==targets.size||!station.faces.length)throw Error('Missing station features in clip')
mkdirSync('public/lod3',{recursive:true})
for(const [name,group] of Object.entries({station,district,frontages})){
 const {ids,vertices,faces,polygons,holes,degenerate}=group
 const metadata={ids,vertices:vertices.length/3,triangles:faces.length/4,polygons,holes,degenerate,frame}
 const header=Buffer.from(JSON.stringify(metadata))
 // Length, padded UTF-8 header, XYZ millimetres, then indexed triangles
 // with a packed building number and surface class.
 const bytes=Buffer.alloc(4+Math.ceil(header.length/4)*4,32)
 bytes.writeUInt32LE(bytes.length-4)
 header.copy(bytes,4)
 const file=Buffer.concat([bytes,Buffer.from(new Int32Array(vertices).buffer),Buffer.from(new Uint32Array(faces).buffer)])
 writeFileSync('public/lod3/'+name+'.bin',file)
 console.log(name,ids.length,'objects,',polygons,'polygons,',holes,'holes,',degenerate,'empty faces,',metadata.triangles,'triangles,',file.length,'bytes')
}
