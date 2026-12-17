import {flightWidth} from '../plans/paths.js'
import {Matrix4,Vector3,Triangle} from 'three'
import {contains} from './walk-world.js'

// Index vertical faces in small horizontal cells. Instance matrices matter for
// e.g. train shed columns, shop windows and handrails. Skip moving lift cars.
function obstacles(world){
 const {scene,cars}=world
 const grid=new Map(),moving=new Set(cars.map(c=>c.car))
 const cell=n=>Math.floor(n/3),key=(i,j)=>i*1000+j
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3()
 const matrix=new Matrix4()
 // Store the world-space triangles in blocks. Long sweeps, railings
 // and stair banks otherwise retain several objects per face, including
 // three Vector3 objects. Cells store only offsets into the shared data.
 // Use doubles to keep the same contact threshold at substep boundaries.
 const blocks=[],stride=15,blockSize=4096*stride
 let next=0
 function addFace(min,max){
   const x0=Math.min(a.x,b.x,c.x)-.14,x1=Math.max(a.x,b.x,c.x)+.14
   const z0=Math.min(a.z,b.z,c.z)-.14,z1=Math.max(a.z,b.z,c.z)+.14
   const i=next%blockSize
   if(!i)blocks.push(new Float64Array(blockSize))
   const data=blocks[blocks.length-1]
   data[i]=min;data[i+1]=max
   data[i+2]=x0;data[i+3]=x1;data[i+4]=z0;data[i+5]=z1
   a.toArray(data,i+6);b.toArray(data,i+9);c.toArray(data,i+12)
   for(let x=cell(x0);x<=cell(x1);x++)for(let z=cell(z0);z<=cell(z1);z++){
     const id=key(x,z)
     if(!grid.has(id))grid.set(id,[])
     grid.get(id).push(next)
   }
   next+=stride
 }
 scene.updateMatrixWorld()
 function index(mesh){
   if(!mesh.visible)return
   if(moving.has(mesh))return
   for(const child of mesh.children)index(child)
   if(!mesh.isMesh||mesh.geometry.type==='ShapeGeometry')return
   const {attributes:{position},index:indices}=mesh.geometry
   function vertex(v,i){
     return v.fromBufferAttribute(position,indices?indices.getX(i):i).applyMatrix4(matrix)
   }
   for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
     if(mesh.isInstancedMesh){mesh.getMatrixAt(j,matrix);matrix.premultiply(mesh.matrixWorld)}
     else matrix.copy(mesh.matrixWorld)
     for(let i=0;i<(indices||position).count;i+=3){
       vertex(a,i);vertex(b,i+1);vertex(c,i+2)
       const min=Math.min(a.y,b.y,c.y),max=Math.max(a.y,b.y,c.y)
       if(min>14.4||max< -11||max-min<.08)continue
       if(Math.abs(Triangle.getNormal(a,b,c,n).y)>.85)continue
       addFace(min,max)
     }
   }
 }
 index(scene)
 let hasFrontages=!!world.frontages
 const p=new Vector3(),q=new Vector3(),tri=new Triangle()
 return (x,y,z)=>{
   if(!hasFrontages&&world.frontages){
     world.frontages.updateMatrixWorld()
     index(world.frontages)
     hasFrontages=true
   }
   const nearby=grid.get(key(cell(x),cell(z)))
   if(!nearby)return false
   for(const offset of nearby){
     const data=blocks[Math.floor(offset/blockSize)],i=offset%blockSize
     if(data[i+1]<y+.46||data[i]>y+1.83)continue
     if(x<data[i+2]||x>data[i+3]||z<data[i+4]||z>data[i+5])continue
     tri.a.fromArray(data,i+6);tri.b.fromArray(data,i+9);tri.c.fromArray(data,i+12)
     for(let h=.6;h<1.78;h+=.26){
       p.set(x,y+h,z)
       if(tri.closestPointToPoint(p,q).distanceToSquared(p)<.14**2)return true
     }
   }
   return false
 }
}

export function navigation(world){
 const {surfaces,vertical}=world
 const blocked=obstacles(world)
 const ramps=[],lifts=new Map()
 for(const {lo,hi,type,ref,halfWidth} of vertical){
   const [x,y,z]=lo
   if(type==='lift'){
     if(!lifts.has(ref))lifts.set(ref,{x,z,levels:new Set()})
     const lift=lifts.get(ref)
     lift.levels.add(y);lift.levels.add(hi[1])
   }else{
     const dx=hi[0]-x,dz=hi[2]-z,len=Math.hypot(dx,dz)
     ramps.push({x,y,z,dx:dx/len,dz:dz/len,len,rise:hi[1]-y,width:halfWidth??Math.min(.86,flightWidth(ref,type)/2+.1)})
   }
 }
 function cabin(x,y,z){
   for(const lift of lifts.values()){
     if(Math.abs(x-lift.x)<=1.085&&Math.abs(z-lift.z)<=1.085&&lift.levels.has(y))return lift
   }
 }
 function floor(x,y,z){
   // Test inclines first where the bottom treads overlap a landing.
   for(const r of ramps){
     const u=x-r.x,v=z-r.z
     if(Math.abs(u*r.dz-v*r.dx)>r.width)continue
     const t=(u*r.dx+v*r.dz)/r.len
     if(t< -1e-6||t>1.000001)continue
     const height=r.y+r.rise*Math.min(1,Math.max(0,t))
     if(Math.abs(height-y)<.15)return height
   }
   for(const {level,polys} of surfaces){
     if(Math.abs(level-y)>.15)continue
     for(const [outer,...inner] of polys){
       if(contains(outer,x,z)&&!inner.some(r=>contains(r,x,z)))return level
     }
   }
   if(cabin(x,y,z))return y
 }
 function step(pos,dx,dz){
   const x=pos.x+dx,z=pos.z+dz,y=floor(x,pos.y,z)
   if(y===undefined||blocked(x,y,z))return false
   pos.set(x,y,z)
   return true
 }
 function move(pos,dx,dz){
   // Short substeps keep a fast or low-frame-rate walk from crossing walls.
   const count=Math.ceil(Math.hypot(dx,dz)/.08)
   for(let i=0;i<count;i++){
     if(step(pos,dx/count,dz/count))continue
     if(dx)step(pos,dx/count,0)
     if(dz)step(pos,0,dz/count)
   }
 }
 return {move,cabin,floor,blocked}
}
