import clip from 'polygon-clipping'
import * as T from 'three'
import {frame} from '../core/lod3-frame.js'
import {grid,bridgePlans} from '../core/terrain-grid.js'
import context from './street-context.json' with {type:'json'}
import streets from './streets.json' with {type:'json'}

// Paint the same OSM centre lines on the measured mesh. Geometry, including
// the pick surface, stays at the original DGM samples throughout.
function surfaceMap(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
 canvas.width=canvas.height=2048
 g.fillStyle='#b8bfb0';g.fillRect(0,0,2048,2048)
 const k=canvas.width/(grid.size-1)
 g.scale(k,k)
 g.translate(frame.east-grid.x0,grid.y0-frame.north)
 g.transform(c,-s,s,c,0,0)
 g.translate(0,-frame.zOffset)
 g.lineJoin=g.lineCap='round'
 for(const extra of [1.8,0]){
   g.strokeStyle=extra?'#d8d6ca':'#7a8084'
   for(const {points,width,lanes} of [...context.streets,...streets]){
     g.lineWidth=width*lanes+extra
     g.beginPath()
     for(const p of points)g.lineTo(...p)
     g.stroke()
   }
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}

export function terrainGeometry(buffer){
 const {size:n,x0,y0,missing}=grid
 const h=new Int16Array(buffer)
 if(h.length!==n*n)throw Error('Unexpected terrain dimensions')
 const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
 const pos=[],uv=[],indices=[],ids=new Int32Array(n*n).fill(-1)
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
   const i=row*n+col
   if(h[i]===missing)continue
   const x=x0+col-frame.east,y=y0-row-frame.north
   ids[i]=pos.length/3
   pos.push(c*x+s*y,h[i]/100-frame.datum+8,s*x-c*y+frame.zOffset)
   uv.push(col/(n-1),1-row/(n-1))
   // A triangle may never span a masked cell.
   if(!row||!col||ids[i-1]<0||ids[i-n]<0||ids[i-n-1]<0)continue
   indices.push(ids[i-n-1],ids[i-1],ids[i],ids[i],ids[i-n],ids[i-n-1])
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.setIndex(indices);geom.computeVertexNormals()
 return geom
}

// Continue the road texture across the spans without interpolating
// missing samples. These are separate meshes, excluded from elevation picks.
function bridgeSurfaces(map){
 const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
 const group=new T.Group()
 const mat=new T.MeshLambertMaterial({map,color:0xffd5a5})
 const span=grid.size-1
 const bounds=[[0,0],[span,0],[span,span],[0,span]].map(([i,j])=>{
   const dx=grid.x0+i-frame.east,dy=grid.y0-j-frame.north
   return [c*dx+s*dy,s*dx-c*dy+frame.zOffset]
 })
 // Extend the two central decks across the excluded verge to meet the
 // street texture. The outer two stop exactly at the terrain boundary.
 const plans=Object.values(bridgePlans).map(ring=>[ring])
 const north=[[[-77,-135],[-64,-135],[-64,-126],[69,-130],[83,-141],[83,-113],[-77,-113]]]
 const south=[[[-77,71],[83,83],[83,112],[52,112],[52,115],[-77,105]]]
 const spans=clip.intersection([bounds],clip.union(...plans,north,south))
 for(const [outline] of spans){
   const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
   const geometry=new T.ShapeGeometry(shape).rotateX(-Math.PI/2)
   const {position,uv}=geometry.attributes
   for(let i=0;i<position.count;i++){
     const x=position.getX(i),z=position.getZ(i)-frame.zOffset
     const e=frame.east+c*x+s*z,n=frame.north+s*x-c*z
     uv.setXY(i,(e-grid.x0)/(grid.size-1),1-(grid.y0-n)/(grid.size-1))
   }
   const deck=new T.Mesh(geometry,mat)
   deck.position.y=7.98
   deck.name='Model bridge · no ground measurement'
   deck.userData.modelBridge=true
   group.add(deck)
 }
 return group
}

export async function loadGround(){
 const r=await fetch(new URL('lod3/ground.cm',document.baseURI))
 if(!r.ok)throw Error(r.statusText)
 const geometry=terrainGeometry(await r.arrayBuffer())
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map:surfaceMap()}))
 mesh.receiveShadow=true
 mesh.name='LGV · DGM1 2022'
 mesh.add(bridgeSurfaces(mesh.material.map))
 return mesh
}
