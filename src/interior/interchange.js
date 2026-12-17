import {platformFlight} from '../platforms/platform-access.js'
import {dammStair} from '../plans/suedsteg-plan.js'
import {ballast} from '../core/finishes.js'
import {trackBeds} from '../platforms/platforms.js'
import * as T from 'three'
import clip from 'polygon-clipping'
import {accessPlan,undergroundLevels,metroPlatforms,strip,rect} from '../plans/access-plan.js'
import {flightWidth} from '../plans/paths.js'
// Access equipment and route edges share their landing coordinates.
export function interchange({box,use,network,steel,white,tile,walk,wells}){
 const {nodes,edges}=network
 // OSM step_count where present, including visible escalator steps.
 const steps={
   43317352:22,43317359:30,44328092:23,98820835:27,
   131836778:19,131836780:18,319601452:29,
   343244072:34,
   343656012:30,409696994:50,409696995:27,409697000:26,409697001:26,
   409697003:26,409697004:22,409697006:26,409697010:25,409697012:25,
   409697016:25,409697019:25,409697021:50,410232432:59,410232433:59,
   413291888:72,413291903:72,753404320:18,753422406:25,753422407:23,864145338:23
 }
 const teal=0x008877, yellow=0xffbd30, violet=0x6944cf
 for(const {a,b,type,ref} of edges){
   if(['walk','fixed','ramp','outside'].includes(type)||dammStair(ref))continue
   const [x,y,z]=nodes[a],[u,v,w]=nodes[b]
   const dx=u-x,dz=w-z,dy=v-y,len=Math.hypot(dx,dz)
   const angle=Math.atan2(dx,dz)
   // Only rail platform banks belong in Platforms. The western U-Bahn
   // approach also sits above rail height, but needs its mezzanine.
   const station=v!==y&&[nodes.p1[1],nodes.p7[1]].includes(Math.min(y,v))
   if(station&&type==='lift')continue
   use('metro')
   if(type==='lift'){
     // Open guide frames follow the walking cabins. Large solid symbols
     // used to fill the S-Bahn stairs and both Nord platform approaches.
     const street=v===8&&[1000963,1000964,951436,2789].includes(ref)
     const through=edges.some(e=>e.type==='lift'&&e.a===b)
     const height=dy+(through?0:street?2.7:2.6)
     for(const i of [-1,1])for(const j of [-1,1]){
       if(i===-1&&[1000963,1000964].includes(ref))continue
       box(x+i*1.03,y+height/2,z+j*1.03,.095,height,.095,steel)
     }
     if(!through){
       box(x,v+2.64,z,2.28,.16,2.28,violet)
       for(const i of [-1,1]){
         box(x+i*.38,v+2.74,z,.14,.05,1.44,white)
         box(x+i*.38,v+2.74,z+i*.66,.53,.05,.14,white)
       }
     }
     continue
   }
   if(!len||platformFlight(Math.min(y,v),Math.max(y,v),type,ref))continue
   function part(t,side,h,width,height,length,color){
     box(x+dx*t+side*Math.cos(angle),y+dy*t+h,z+dz*t-side*Math.sin(angle),width,height,length,color,0,0,undefined,angle)
   }
   if(!dy){
     if(type==='passage'&&!['split','turn','fork','upper3','fork3','bend','bend1','underTurn','halleA','westFork'].includes(a)){
       // Leave junctions open at both ends of a corridor.
       const span=len-6
       if(span>0)for(const s of [-1,1]){
         part(.5,s*2.35,.55,.16,1.15,span,steel)
         part(.5,s*2.35,1.15,.2,.15,span,teal)
       }
       for(let j=3;j<len-2;j+=3)part(j/len,0,.01,4.6,.035,.06,0x7890a0)
     }
     continue
   }
   use(ref===343244072||ref===41891870?'southFlights':'uFlights')
   const moving=type==='escalator'||type==='reversible'
   const count=steps[ref]??Math.ceil(Math.abs(dy)/.19),width=flightWidth(ref,type)
   for(let j=0;j<count;j++){
     const t=(j+.5)/count,d=len/count+.015
     part(t,0,-.32,width,.65,d,moving?0x495d6d:0x9caab2)
     if(moving)part(t,0,.017,width-.4,.035,.05,yellow)
     for(const s of [-1,1]){
       part(t,s*width/2,.32,.15,1.2,d,moving?0x91c6c7:0x6a8292)
       part(t,s*width/2,1,.19,.16,d,moving?teal:steel)
     }
   }
   if(moving)for(const t of [0,1])part(t,0,.05,width,.12,.55,yellow)
 }
 const {holes,underground}=accessPlan(network,wells)
 // Merge the route buffers, ticket halls and platforms before punching
 // apertures. Otherwise a landing or second floor can plug a stairwell.
 function slab(polys,level,depth,color,top=level){
   const points=ring=>ring.map(([x,z])=>new T.Vector2(x,-z))
   const shapes=clip.difference(polys,...holes(level,level,depth)).map(([ring,...inner])=>{
     const shape=new T.Shape(points(ring))
     for(const hole of inner)shape.holes.push(new T.Path(points(hole)))
     return shape
   })
   const geo=new T.ExtrudeGeometry(shapes,{depth,bevelEnabled:false})
   if(color.isMaterial){
     const uv=geo.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.75,uv.getY(i)/2.75)
   }
   box(0,top-depth,0,1,1,1,color,0,0,geo.rotateX(-Math.PI/2))
 }
 // Sleeper bottoms are at -0.30 m. Cut the bed independently of
 // the higher platform skin so the tunnel's eastern rise stays open.
 use('cutBed')
 slab(trackBeds(),-.3,.42,typeof document==='undefined'?0x706963:ballast())
 if(walk)return
 use('exteriorPath')
 // Keep just the street approaches in section, exposing the tunnels
 // between them. The full view has its own continuous street paving.
 const paths=edges.filter(e=>e.type==='outside'||e.type==='landing'&&nodes[e.a][1]===8)
   .map(({a,b})=>strip(nodes[a],nodes[b],2.45,1.7))
 paths.push(strip(nodes.west,nodes.westInside,4),strip(nodes.city,nodes.cityInside,1.4),
   // Both glazed approaches keep their own deck. Stop the section
   // at the porch edges, leaving the central length of 1/2 exposed.
   rect(69,-49,24,27),rect(70,-55,31,9),rect(73,71,32,52),
   rect(-68.5,-81,14,32),rect(-68,49,13,2.2))
 slab(clip.union(...paths),8,.35,0xcad3d6,7.99)
 use('metro')
 const platforms=metroPlatforms(nodes)
 for(const y of undergroundLevels){
   const {shell}=underground(y,true)
   const islands=platforms.filter(([a])=>a[1]===y).map(([a,b,side])=>strip(a,b,side?3.5:5.5,6))
   slab(clip.union(shell,...islands),y,.36,islands.length?tile:0xb1c3cc)
 }
 // Slanted platform axes preserve both distant Nord lift positions.
 for(const [[x,y,z],end,side,tint] of platforms){
   const dx=end[0]-x,dz=end[2]-z
   const angle=-Math.atan(dz/dx),len=Math.hypot(dx,dz)+12
   const cx=x+dx/2,cz=z+dz/2
   function strip(offset,h,width,depth,col){
     box(cx+offset*Math.sin(angle),y+h,cz+offset*Math.cos(angle),len,depth,width,col,0,0,undefined,angle)
   }
   const half=side?3.5:5.5
   for(const s of side?[side]:[-1,1]){
     strip(s*(half-.4),.06,.55,.12,tint)
     strip(s*(half+1.65),-1.18,3.3,.68,steel)
     strip(s*(half-.09),-.59,.18,1.18,steel)
     strip(s*(half+3.4),-.69,.22,1.36,steel)
     for(const d of [1,2.4])strip(s*(half+d),-.75,.16,.2,white)
   }
   for(let j=15;j<len-10;j+=10){
     const offset=side?-side*2:2
     const px=cx+(j-len/2)*Math.cos(angle)+offset*Math.sin(angle)
     const pz=cz-(j-len/2)*Math.sin(angle)+offset*Math.cos(angle)
     box(px,y+1.7,pz,.4,3.4,.4,steel)
     box(px,y+3.5,pz,4,1,.25,tint,0,0,undefined,angle)
   }
 }
}
