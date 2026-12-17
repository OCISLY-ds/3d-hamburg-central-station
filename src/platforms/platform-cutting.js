import {ballast} from '../core/finishes.js'
import * as T from 'three'
import {lines} from '../plans/platform-plan.js'
import {bridgePlans} from '../core/terrain-grid.js'

// Local coordinates in the street workshop. As at Steintordamm the
// crossings are street slabs, not part of the measured ground mesh.
const north=bridgePlans['370466221'],south=bridgePlans['370466210']
const banks=[
 [[-68,114],[-72,144],[-78,201],[-83,240],[-91,300],[-95,333]],
 [[57,117.28],[57,154],[63,188],[69,211],[77,235],[84,264],[90,274]],
 [[-60.4,-180],[-67.82,-196.1],[-73.49,-222.21],[-82,-255],[-98,-300],[-115,-344]],
 [[54.8,-175],[43,-198],[38.26,-214.33],[25.48,-244.87],[17,-270],[-4,-309],[-31,-344]]
]
export const approachRims=[
 [north],[south],
 [[...banks[0],[-114,333],[-171,240],[-171,114]]],
 [[...banks[1],[94,273],[167,273],[167,113]]],
 [[...banks[2],[-121,-344],[-171,-210],[-171,-180]]],
 [[...banks[3],[-14,-344],[54,-280],[162,-232],[162,-175]]]
]

// Extend the formation below the approaches to the toes of the
// retaining walls. The underground lines remain visible in section.
export function approachWalls(shop){
 const {root,box,sheet,beam}=shop
 const shape=ring=>new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))
 const stone=0x938777,cap=0xae9f90,metal=0x4c575c
 const ground=typeof document==='undefined'?new T.MeshStandardMaterial({color:0x736a5d}):ballast()
 for(const ring of [[[-66,103],...banks[0],...banks[1].slice().reverse(),[57,104]],
   [[-60.4,-110],...banks[2],...banks[3].slice().reverse(),[54.8,-110]]]){
   const bed=new T.Mesh(new T.ShapeGeometry(shape(ring)).rotateX(-Math.PI/2),ground)
   const uv=bed.geometry.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3.2,uv.getY(i)/3.2)
   bed.position.y=-8.52;bed.receiveShadow=true;root.add(bed)
 }
 function rail(a,b,base){
   const [x,z]=a,[u,v]=b
   const span=Math.hypot(u-x,v-z)
   const p=(t,h)=>[x+(u-x)*t,h,z+(v-z)*t]
   for(const [h,w,color] of [[-.12,.4,cap],[.54,.064,metal],[1.14,.093,metal]])
     beam(p(0,h),p(1,h),w,color)
   const count=Math.ceil(span/2)
   for(let j=0;j<count;j++){
     const [a,,b]=p(j/count,0)
     box(a,.55,b,.075,1.14,.075,metal)
     if(j%3===0)box(a,base/2,b,.45,-base,.45,stone)
   }
 }
 for(const bank of banks)for(let i=1;i<bank.length;i++){
   const [x,z]=bank[i-1],[u,v]=bank[i]
   sheet([x,0,z],[x,-8.66,z],[u,-8.66,v],[u,0,v],stone)
   rail(bank[i-1],bank[i],-8.6)
 }
 // The two street crossings close the long approaches as seen from
 // platform level. Their plan boundaries come from street-context.json.
 for(const ring of [north,south]){
   bridgeFrame(shop,ring)
   const g=new T.ExtrudeGeometry(shape(ring),{depth:1.04,bevelEnabled:false})
   const slab=new T.Mesh(g.rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x706963}))
   slab.position.y=-1.05;slab.castShadow=slab.receiveShadow=true;root.add(slab)
   const edges=ring===north?[[2,8],[9,12]]:[[6,8],[14,18]]
   for(const [a,b] of edges)for(let j=a;j<b;j++)rail(ring[j],ring[j+1],-1)
 }
}

// Illustrative riveted girders under the outer road bridges. Intersect
// the measured parapets at each running line instead of projecting a
// rectangular ceiling beyond the skew ends.
function bridgeFrame({box,beam},ring){
 const iron=0x46525b,edge=0x717777,stone=0x88857d
 const northEnd=ring===north
 // Cross-girders follow nearly parallel cuts of the deck. Carry the
 // road on the strips of ballast between the pairs of tracks.
 const slope=northEnd?-.18:0,levels=northEnd?[-226,-220,-214]:[252,259,266,273]
 for(const level of levels){
   const spans=[]
   for(let j=1;j<ring.length;j++){
     const [a,b]=ring[j-1],[u,v]=ring[j]
     const h=b-a*slope,k=v-u*slope
     if((h<level)===(k<level))continue
     spans.push(a+(u-a)*(level-h)/(k-h))
   }
   const l=Math.min(...spans)+.8,r=Math.max(...spans)-.8
   if(!(r>l))continue
   const at=(x,y)=>[x,y,level+x*slope]
   beam(at(l,-1.34),at(r,-1.34),.6,iron,.25)
   for(const y of [-1.12,-1.66])beam(at(l,y),at(r,y),.1,edge,.57)
   for(const n of northEnd?[3,4,6,8,12]:[4,6,8]){
     const a=lines.get(n).axis,b=lines.get(n===8&&northEnd?11:n+1).axis
     let z=level,x
     for(let i=0;i<5;i++){
       x=(a(z)+b(z))/2
       z=level+slope*x
     }
     if(x<=l+.94||x>=r-.94)continue
     box(x,-5,z,.44,6.75,.61,iron)
     box(x,-7.95,z,.74,.93,.84,stone)
     box(x,-1.95,z,1.09,.57,.79,edge)
     for(const side of [-1,1]){
       box(x+side*.219,-4.88,z,.04,5.63,.69,edge)
       beam(at(x,-3.18),at(x+side*1.41,-1.68),.16,iron)
     }
   }
 }
}
