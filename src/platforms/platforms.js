import * as T from 'three'
import clip from 'polygon-clipping'
import {rect} from '../plans/access-plan.js'
import {platforms,lines,samples,junctions} from '../plans/platform-plan.js'
import {guardOpenings,stairwells} from '../plans/stairwells.js'
import {paving,edgeStone} from '../core/finishes.js'

// The skin stays over the S-Bahn transfer tunnel longer than the thick
// retaining slab. Both use the same apertures as the landing guardrails.
export function platformFloor(p,wells){
 const cuts=wells.filter(w=>w.level===p.h).map(({left,right,near,far})=>
   rect((left+right)/2,(near+far)/2,right-left,far-near))
 return clip.difference([p.ring],...cuts)
}

const points=ring=>ring.map(([x,z])=>new T.Vector2(x,-z))
function slab(polys,depth){
 const shapes=polys.map(([ring,...inner])=>{
   const shape=new T.Shape(points(ring))
   for(const hole of inner)shape.holes.push(new T.Path(points(hole)))
   return shape
 })
 const g=depth?new T.ExtrudeGeometry(shapes,{depth,bevelEnabled:false}):new T.ShapeGeometry(shapes)
 const uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/3)
 return g.rotateX(-Math.PI/2)
}

// The gauge is measured between the inner head faces (EBO §5).
// Use the transverse direction at each sample. A fixed world X offset
// would narrow the gauge on the curves outside the shed.
export const railHalfHead=.037,railOffset=1.435/2+railHalfHead
export function trackSection(axis,z){
 const x=axis(z),angle=Math.atan(axis(z+.5)-axis(z-.5))
 const c=Math.cos(angle),s=Math.sin(angle)
 return u=>[x+c*u,z-s*u]
}

// Straight runs can share a longer chord. Subdivide inside curves
// until both rail heads stay within 4 mm of the fitted track profile.
export function railSamples({start,end,axis}){
 const zs=[start]
 function segment(a,b){
   const pa=trackSection(axis,a),pb=trackSection(axis,b)
   if(b-a>.5)for(const t of [.25,.5,.75]){
     const pm=trackSection(axis,a+(b-a)*t)
     for(const side of [-railOffset,railOffset]){
       const [x,z]=pa(side),[u,v]=pb(side),[p,q]=pm(side)
       if(Math.hypot(x+(u-x)*t-p,z+(v-z)*t-q)<.004)continue
       const m=(a+b)/2
       segment(a,m);segment(m,b)
       return
     }
   }
   zs.push(b)
 }
 const cuts=samples(start,end,10)
 for(let i=1;i<cuts.length;i++)segment(cuts[i-1],cuts[i])
 return zs
}

// Sweep a cross section over the sampled edge. Independent strips share
// vertices along their length and hard normals across the profile. Batch
// all strips of the same finish for the whole layer.
function profiles(box){
 const batches=new Map()
 function run(zs,axis,section,material,repeat=1,cross){
   if(!batches.has(material))batches.set(material,{pos:[],uv:[],tri:[]})
   const {pos,uv,tri}=batches.get(material)
   for(let j=1;j<section.length;j++){
     let along=0
     for(let i=0;i<zs.length;i++){
       const z=zs[i],x=axis(z),u=pos.length/3
       if(i)along+=Math.hypot(z-zs[i-1],x-axis(zs[i-1]))
       for(const [dx,y] of [section[j-1],section[j]]){
         const [u,v]=cross?cross[i](dx):[x+dx,z]
         pos.push(u,y,v)
       }
       uv.push(0,along/repeat,1,along/repeat)
       if(i)tri.push(u-2,u,u+1,u-2,u+1,u-1)
     }
   }
 }
 function finish(){
   for(const [material,{pos,uv,tri}] of batches){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     g.setIndex(tri);g.computeVertexNormals()
     box(0,0,0,1,1,1,material,0,0,g)
   }
 }
 return {run,finish}
}

// Each island has its own envelope so the two diverging approaches
// remain separated. Extend the ballast over the two through tracks.
export function trackBeds(){
 const spans=[]
 for(const {n} of platforms){
   const {start,end,axis:east}=lines.get(n),west=lines.get(n+1).axis
   const zs=samples(start,end,4)
   spans.push([[...zs.map(z=>[west(z)-2.15,z]),...zs.reverse().map(z=>[east(z)+2.15,z])]])
 }
 for(const n of [9,10]){
   const {start,end,axis}=lines.get(n),zs=samples(start,end,4)
   const far=n===10?z=>lines.get(11).axis(z):z=>axis(z)-2.6
   spans.push([[...zs.map(z=>[far(z),z]),...zs.reverse().map(z=>[axis(z)+2.6,z])]])
 }
 // Fill the formation between running lines. Beyond the southern
 // bridge the two fans diverge. Leave the space between them open.
 spans.push([[[-114,-344],[-36,-344],[7,-256],[32,-199],[52,-150],[54,-116],[57,-88],
   [66,-82],[65,153],[51,165],[60,193],[62,220],[58,248],[20,248],
   [-3,185],[-9,144],[-32,219],[-55,292],[-85,292],
   [-77,234],[-65,149],[-60,110],[-57,-113],[-57,-159],[-68,-212],[-82,-255],[-98,-300]]])
 return clip.union(...spans)
}

export function trackHighlight(number){
 const {start,end,axis}=lines.get(number)
 const zs=samples(start,end),pos=[],tri=[]
 for(const z of zs){
   const x=axis(z),i=pos.length/3
   pos.push(x-1.6,.048,z,x+1.6,.048,z)
   if(i)tri.push(i-2,i,i+1,i-2,i+1,i-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(tri)
 return g
}

// Hamburg's S-Bahn takes power from the side. Model the protective
// hood and its vertical contact face opposite each boarding edge.
// The offset and support spacing are illustrative. Keep the low
// brackets separate from the body of the train above rail level.
function conductorRail(n,axis,zs,cross,run){
 const side=n%2?1:-1
 function strip(points,material){
   if(side<0)points.reverse()
   run(zs,axis,points.map(([d,y])=>[d*side,y]),material,1,cross)
 }
 strip([[1.63,.045],[1.63,.242],[1.72,.242],[1.72,.045]],0x625044)
 strip([[1.62,.088],[1.62,.216]],0x766e60)
 strip([[1.59,.204],[1.59,.269],[1.738,.269]],0x928977)
 strip([[1.738,.269],[1.864,.012],[1.864,-.065]],0x514b43)
}

export function railPlatforms({use,box,paths,wells,steel}){
 const under=stairwells(paths,true)
 const textured=typeof document!=='undefined'
 for(const tunnel of [true,false]){
   use(tunnel?'sub':'base')
   const {run,finish}=profiles(box)
   for(const p of platforms){
     const {n,start,end,left,right,h}=p
     if((n===1)!==tunnel)continue
     const floor=platformFloor(p,wells),tiled=textured?paving(n):0xc4bfb8
     box(0,-.31,0,1,1,1,0x777571,0,0,slab(platformFloor(p,under),h+.21))
     box(0,h-.1,0,1,1,1,0xb7b4ab,0,0,slab(floor,.096))
     box(0,h,0,1,1,1,tiled,0,0,slab(floor))
     if(n<5)guardOpenings(box,wells,h,Math.min(...p.ring.map(v=>v[0])),Math.max(...p.ring.map(v=>v[0])),start,end,steel)
     const zs=samples(start,end)
     for(const side of [-1,1]){
       const edge=side<0?left:right
       const band=(a,b,y,mat,cuts=zs,repeat=1)=>
         run(cuts,edge,side<0?[[a,h+y],[b,h+y]]:[[-b,h+y],[-a,h+y]],mat,repeat)
       band(0,.16,.006,0xe6e1d7)
       band(.16,.18,.007,0x77756d)
       const joint=n===1?.54:.69
       const outside=n>3?zs.findIndex(z=>z>108):zs.length-1
       const apron=(cuts,marked)=>band(.18,joint,.006,textured?edgeStone(marked):0xe9e6d9,cuts,1.78)
       apron(zs.slice(0,outside+1),false)
       if(n>3){
         apron(zs.slice(outside),true)
         band(joint,.98,.008,0x484645)
         for(let k=0;k<6;k++)band(.71+k*.046,.731+k*.046,.012,0x686663)
       }else if(n===1){
         // Rose tiles continue to the pale edge stones. A fine white
         // line marks the inner side of the border on both tracks.
         band(.88,.961,.008,0xf5f2e7)
       }else{
         band(joint,joint+.25,.008,0x635e58)
         band(joint+.25,joint+.318,.008,0xdedacc)
       }
       const fascia=[[.016,h-.25],[.016,h-.16],[.056,h-.16],[.056,h+.006],[0,h+.006]]
       // Walk along the section from bottom to top on the west side.
       run(zs,edge,(side>0?fascia.reverse():fascia).map(([d,y])=>[d*side,y]),0xbcbab1)
     }
   }
   for(const [n,{axis,start,end}] of lines){
     if((n<3)!==tunnel)continue
     const zs=railSamples({start,end,axis}),cross=zs.map(z=>trackSection(axis,z))
     if(n<5)conductorRail(n,axis,zs,cross,run)
     for(const side of [-1,1]){
       const x=side*railOffset
       run(zs,axis,[[x-.076,-.155],[x-.076,-.12],[x-.013,-.106],[x-.013,-.055],
         [x-railHalfHead,-.046],[x-railHalfHead,-.008],[x+railHalfHead,-.008],[x+railHalfHead,-.046],[x+.013,-.055],
         [x+.013,-.106],[x+.076,-.12],[x+.076,-.155]],0x684d40,1,cross)
       run(zs,axis,[[x-.036,0],[x+.036,0]],0xbec1bd,1,cross)
     }
     // Share the neighbour's sleepers at the tip of a turnout.
     const junction=junctions.find(j=>j.n===n)
     for(let z=start+.32,i=0;z<end;i++){
       const angle=Math.atan(axis(z+.5)-axis(z-.5))
       if(n<5&&i%5===0){
         const side=n%2?1:-1,at=trackSection(axis,z)
         const [x,v]=at(side*1.67),[a,b]=at(side*1.38)
         box(x,-.072,v,.16,.26,.13,0x443b32,0,0,undefined,angle)
         box(a,-.127,b,.67,.085,.11,0x574439,0,0,undefined,angle)
       }
       if(!junction||z>junction.open||Math.abs(axis(z)-lines.get(junction.into).axis(z))>1.82)
         box(axis(z),-.225,z,2.52,.15,.25,0x514b47,0,0,undefined,angle)
       z+=.66*Math.cos(angle)
     }
   }
   finish()
 }
}
