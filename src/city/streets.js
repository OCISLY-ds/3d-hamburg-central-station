import {approachRims,approachWalls} from '../platforms/platform-cutting.js'
import context from './street-context.json' with {type:'json'}
import * as T from 'three'
import clip from 'polygon-clipping'
import roads from './streets.json' with {type:'json'}
import {workshop} from '../core/workshop.js'
import {sheetMetal} from '../core/facade.js'
import {northDeck,apron} from '../exterior/north.js'

// Level approaches for the walk model. Heights for the separate DGM view
// are never used as track, concourse or overpass elevations.
export const approaches=[
 ...approachRims,
 [[[-171,-212],[-61,-212],[-61,-138],[-64,-135.38],[-64,-118],[-56,-108],[-56,116],[-68,116],[-68,162],[-132,162],[-146,75],[-126,-28],[-152,-147]]],
 [[apron[3],[50,-198],[68,-177],[122,-177],[132,-225],[151,-225],[151,77],[188,93],[188,142],[109,142],[79,130],[57,113],[57,82],[78,70],[78,-88],[79,-155],apron[2]]]
]

// Place each stair cut on the actual upper flight. The walk world's
// clipped slab uses the same dimensions, and supplies its own underside.
function stairCuts(paths){
 const cuts=[]
 for(const ref of [43317352,409697004,343656012,43317359]){
   const [x,y,z]=paths.nodes['t'+ref],[u,v,w]=paths.nodes['f'+ref]
   const length=Math.hypot(u-x,w-z)
   const point=(t,d)=>[x+t*(u-x)+d*(z-w)/length,z+t*(w-z)+d*(u-x)/length]
   const t=Math.min(1,2.65/(y-v))
   cuts.push([[point(0,-1),point(t,-1),point(t,1),point(0,1)]])
 }
 for(const {a,b,type} of paths.edges){
   if(type!=='lift')continue
   const [x,y,z]=paths.nodes[b]
   if(y!==8)continue
   const d=1.04
   cuts.push([[[x-d,z-d],[x+d,z-d],[x+d,z+d],[x-d,z+d]]])
 }
 return cuts
}

function paving(root,paths,walk){
 const west=[[[-121,-136],[-65,-136],[-65,-81],[-121,-81]]]
 const east=[[[58,-125],[117,-125],[117,-94],[58,-94]]]
 const site=clip.union(northDeck,west,east,...(walk?[]:approaches))
 // Keep the existing detailed paving and shaft cuts at both south portals.
 const keepOut=[[[[-78,-80],[-56,-80],[-56,70],[-78,70]]],
   [[[58,-93],[100,-93],[100,72],[76,72],[76,81],[69,81],[69,72],[58,72]]]]
 const toPath=r=>r.map(([x,z])=>new T.Vector2(x,-z))
 const material=new T.MeshStandardMaterial({color:0xaba598,roughness:.92})
 for(const [outline,...holes] of clip.difference(site,...stairCuts(paths),...keepOut)){
   const shape=new T.Shape(toPath(outline))
   for(const ring of holes)shape.holes.push(new T.Path(toPath(ring)))
   const m=new T.Mesh(new T.ShapeGeometry(shape),material)
   m.rotation.x=-Math.PI/2
   m.position.y=.017
   m.receiveShadow=true
   root.add(m)
 }
 if(!walk){
   const underside=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(toPath(northDeck[0])),{depth:1.15,bevelEnabled:false}),
     new T.MeshStandardMaterial({color:0x706f6d}))
   underside.rotation.x=-Math.PI/2;underside.position.y=-1.16
   root.add(underside)
 }
}

// Marker housings over the four street shafts. The walk scene already
// provides open frames and moving cabins, so keep its door zones clear.
function streetLifts(shop,paths,walk){
 const {box,pane}=shop
 for(const {b,ref,type} of paths.edges){
   if(type!=='lift'||![1000963,1000964,951436,2789].includes(ref))continue
   const [x,y,z]=paths.nodes[b]
   if(y!==8)continue
   box(x,2.78,z,2.68,.22,2.7,0x596168)
   box(x,2.97,z,2.44,.18,2.46,0x87979f)
   if(walk)continue
   for(let j=0;j<4;j++){
     // Both western shafts and the U1 shaft face west. Steintorplatz
     // is approached from the north, continuing east to the U1 lift.
     if(ref===951436?j===2||j===1:j===3)continue
     const a=j*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
     const p=(u,v)=>[x+1.16*s+c*u,v,z+1.16*c-s*u]
     pane(p(-1.16,.19),p(1.16,.19),p(1.16,2.59),p(-1.16,2.59),-.82)
     for(const h of [.21,1.13,2.51])shop.beam(p(-1.16,h),p(1.16,h),h===1.13?.07:.26,0x506075)
     for(const u of [-1.16,0])shop.beam(p(u,0),p(u,2.78),u?.14:.052,0x344354)
   }
 }
}

function markings(shop){
 const {sheet,beam}=shop
 const white=0xe0ded3,asphalt=0x5b5c5e
 // Keep junctions free of lane paint. Rounded joins hide small changes
 // of bearing at the original OSM nodes without offsetting the centre line.
 // Continue the existing street centrelines only over the approach
 // shelves. Keep the rest of the city outside this reconstruction.
 const extensions=[143586184,1135854789,143586317,186821031,186821033,
   187761805,188376941,188376942,252715699]
 const crossings=context.streets.filter(r=>r.name==='Altmannbrücke'||r.name==='Ernst-Merck-Straße'||extensions.includes(r.id))
 const holzdamm=context.streets.find(r=>r.id===3994312)
 crossings.push({...holzdamm,points:holzdamm.points.slice(0,4)})
 for(const {points,width,lanes,name} of [...roads,...crossings]){
   const r=width*lanes/2,local=name==='Service',y=local?.047:.158
   const color=local?0x767472:asphalt
   let run=0
   for(let j=0;j<points.length;j++){
     const [x,z]=points[j],p=(t)=>[x+Math.sin(t)*r,y,z+Math.cos(t)*r]
     for(let k=0;k<16;k+=2)sheet([x,y,z],p(k*Math.PI/8),p((k+1)*Math.PI/8),p((k+2)*Math.PI/8),color)
     if(!j)continue
     const [u,v]=points[j-1],len=Math.hypot(x-u,z-v),c=(x-u)/len,s=(z-v)/len
     const at=(t,d,h=0)=>[u+c*t-s*d,y+h,v+s*t+c*d]
     sheet(at(0,r),at(len,r),at(len,-r),at(0,-r),color)
     for(let lane=1;lane<lanes;lane++){
       const d=lane*width-r
       for(let start=-(run%6);start<len;start+=6){
         const a=Math.max(0,start,j===1?2:0),b=Math.min(start+2.7,len-(j===points.length-1?2:0))
         if(b>a)sheet(at(a,d-.063,.013),at(a,d+.063,.013),at(b,d+.063,.013),at(b,d-.063,.013),white)
       }
     }
     if(lanes>=2&&len>13)for(const d of [-1,1]){
       const a=j===1?4:0,b=j===points.length-1?len-4:len
       beam(at(a,d*(r-.22),.011),at(b,d*(r-.22),.011),.062,0xbfbeb6)
     }
     run+=len
   }
 }
 // Repeated service-yard bays, plus a paved cycle track past the U stair.
 for(const x of [-85.3,-77.7]){
   for(let i=0;i<15;i++){
     const z=-141.5-i*2.7
     shop.box(x-i*.19,.043,z,4.52,.019,.082,white)
   }
 }
 const cycle=[[-80,-81],[-87.4,-81.8],[-95.8,-86.6],[-100.3,-94.5],[-107.7,-115.3],[-114.8,-134.1]]
 for(let j=1;j<cycle.length;j++){
   const [x,z]=cycle[j-1],[u,v]=cycle[j]
   const l=Math.hypot(u-x,v-z)
   const p=(a,b,d)=>[a+d*(z-v)/l,.13,b+d*(u-x)/l]
   sheet(p(x,z,-1),p(x,z,1),p(u,v,1),p(u,v,-1),0x897c70)
   for(const d of [-1,1])beam(p(x,z,d),p(u,v,d),.049,white)
 }
}

// The platforms module supplies the full-length curved rails and bed.
function cutting(shop){
 const {box}=shop
 for(const x of [-60.4,54.8]){
   const end=x<0?-180:-175
   box(x,-4.21,(end-114)/2,1,8.52,-end-114,0x827b71)
   for(let z=-114;z>end;z-=4.74)box(x,-4.21,z,1.76,8.52,.29,0x67625c)
 }
}

export function streets(paths,walk){
 const shop=workshop('Station approaches · OSM'),finish=sheetMetal(shop)
 paving(shop.root,paths,walk)
 streetLifts(shop,paths,walk)
 markings(shop)
 cutting(shop)
 approachWalls(shop)
 finish()
 return shop.finish()
}
