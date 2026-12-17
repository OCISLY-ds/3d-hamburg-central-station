import {hallBank} from './wandelhalle-plan.js'
import {moe,dammStair} from './suedsteg-plan.js'
// The S-Bahn and rear Südsteg flights run along the platforms. Bound the upper part of each
// flight in plan, allowing for handrails, headroom and the slab above.
// The platform skin stays over the tunnel where the next stairs start.
// Recess its thicker support below, leaving headroom for the lower flight.
export function stairwells({nodes,edges},support=false){
 const wells=[]
 for(const {a,b,type,ref} of edges){
   if(type==='lift'){
     const [x,level,z]=nodes[b]
     if(level===8)wells.push({a,b,level,left:x-1.04,right:x+1.04,near:z-1.04,far:z+1.04,sideRails:true})
     continue
   }
   if(type==='ramp'){
     wells.push({a,b,level:8,left:moe.lintel,right:moe.head,near:moe.z-moe.half,far:moe.z+moe.half,sideRails:true})
     continue
   }
   if(type!=='stairs'&&type!=='escalator'&&type!=='reversible')continue
   const [lo,hi]=[nodes[a],nodes[b]].sort((u,v)=>u[1]-v[1])
   if(dammStair(ref))continue // Steintordamm stairs project outside the parapet.
   const overpass=lo[1]===nodes.p5[1]&&(hi[2]>0&&lo[2]>hi[2]||hallBank.flights.some(f=>f.ref===ref))
   if(hi[1]!==nodes.p1[1]&&lo[1]!==nodes.p1[1]&&!overpass)continue
   const slab=hi[1]===nodes.p1[1]&&!support?0:1.4
   const t=Math.min(1,(2.65+slab)/(hi[1]-lo[1]))
   const x=hi[0]+(lo[0]-hi[0])*t,z=hi[2]+(lo[2]-hi[2])*t
   wells.push({a,b,ref,level:hi[1],back:z,left:Math.min(x,hi[0])-1,right:Math.max(x,hi[0])+1,
     near:Math.min(z,hi[2]),far:Math.max(z,hi[2])})
 }
 // Paired flights sharing a landing get a single straight back edge.
 for(const a of wells)for(const b of wells){
   if(a.sideRails||b.sideRails||a.level!==b.level||a.right!==b.left)continue
   if(a.near===b.near&&a.back===a.far&&b.back===b.far){
     a.back=b.back=a.far=b.far=Math.max(a.far,b.far)
   }
   if(a.far===b.far&&a.back===a.near&&b.back===b.near){
     a.back=b.back=a.near=b.near=Math.min(a.near,b.near)
   }
 }
 return wells
}

// Split only the intersecting boxes so the cutaway can still instance its tiles.
export function deckBuilder(box,wells,level){
 const cuts=wells.filter(w=>w.level===level)
 return (x,y,z,width,height,depth,color)=>{
   function emit(left,right,near,far,start){
     if(right-left<.001||far-near<.001)return
     for(let i=start;i<cuts.length;i++){
       const w=cuts[i]
       if(w.right<=left||w.left>=right||w.far<=near||w.near>=far)continue
       emit(left,w.left,near,far,i+1)
       emit(w.right,right,near,far,i+1)
       const l=Math.max(left,w.left),r=Math.min(right,w.right)
       emit(l,r,near,w.near,i+1)
       emit(l,r,w.far,far,i+1)
       return
     }
     box((left+right)/2,y,(near+far)/2,right-left,height,far-near,color)
   }
   emit(x-width/2,x+width/2,z-depth/2,z+depth/2,0)
 }
}

// Protect the cut edges, leaving the level approach and paired flights open.
export function guardOpenings(box,wells,level,x0,x1,z0,z1,color){
 function rail(x,z,w,d){
   if(w+d<.12)return
   for(const h of [.48,1.05])box(x,level+h,z,w||.075,.075,d||.075,color)
   const n=Math.ceil((w+d)/1.8)
   for(let i=0;i<=n;i++)box(x+w*(i/n-.5),level+.55,z+d*(i/n-.5),.075,1.05,.075,color)
 }
 for(const well of wells){
   if(well.sideRails)continue // Ramps and shafts carry their own frames.
   const {left,right,near,far,back}=well
   const a=Math.max(near,z0),b=Math.min(far,z1)
   if(well.level!==level||b<=a||right<=x0||left>=x1)continue
   for(const x of [left,right]){
     if(x<=x0||x>=x1)continue
     if(wells.some(w=>w!==well&&w.level===level&&w.left<=x&&w.right>=x&&w.near<b&&w.far>a))continue
     rail(x,(a+b)/2,0,b-a)
   }
   if(back>z0&&back<z1){
     const l=Math.max(left,x0),r=Math.min(right,x1)
     rail((l+r)/2,back,r-l,0)
   }
 }
}
