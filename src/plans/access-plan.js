import clip from 'polygon-clipping'
import {moe} from './suedsteg-plan.js'
import {floors,shops} from './hall-map.js'

// All footprints are in station metres. A polygon is an outer ring followed
// by optional holes, in the same format as polygon-clipping.
export const undergroundLevels=[4.48,2,-3.6,-7,-11.2,-1.3,-2.2]
export const rect=(x,z,w,d)=>[[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]]
export function strip([x,,z],[u,,v],radius,extra=0){
 const len=Math.hypot(u-x,v-z)
 if(!len)return rect(x,z,radius*2,radius*2)
 const a=(u-x)/len,b=(v-z)/len
 return [[[x-a*extra+b*radius,z-b*extra-a*radius],[u+a*extra+b*radius,v+b*extra-a*radius],
   [u+a*extra-b*radius,v+b*extra+a*radius],[x-a*extra-b*radius,z-b*extra+a*radius]]]
}
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function accessPlan({nodes,edges},wells){
 const vertical=edges.filter(e=>nodes[e.a][1]!==nodes[e.b][1]).map(e=>{
  let a=nodes[e.a],b=nodes[e.b]
  if(a[1]>b[1])[a,b]=[b,a]
  return {...e,lo:a,hi:b,halfWidth:e.type==='ramp'?moe.half:e.halfWidth}
 })
 // Clip only the portion of a stair run intersecting the floor or ceiling.
 function holes(y,level,depth=0){
  const cuts=wells.filter(w=>w.level===level).map(({left,right,near,far})=>
    rect((left+right)/2,(near+far)/2,right-left,far-near))
  for(const {a,b,lo,hi,type,halfWidth} of vertical){
    if(hi[1]===level&&wells.some(w=>w.a===a&&w.b===b))continue
    const rise=hi[1]-lo[1]
    if(y<lo[1]+.2||y>hi[1]+2.35)continue
    if(type==='lift'){cuts.push(rect(lo[0],lo[2],2.08,2.08));continue}
    const start=Math.max(0,(y-depth-lo[1]-2.65)/rise),end=Math.min(1,(y-lo[1]+.32)/rise)
    cuts.push(strip(mix(lo,hi,start),mix(lo,hi,end),halfWidth??1))
  }
  return cuts
 }
 function underground(y,overview=false){
   const pieces=floors.filter(f=>f[1]===y).map(f=>[f[2]])
   // Include the closed storefront footprints in the overview slab so
   // even the detached row east of Steintorplatz has a base.
   if(overview){
     for(const [,level,ring] of shops)if(level===y)pieces.push([ring])
     // Estimated continuation from the U1 lift lobby to the last unit.
     if(y===2)pieces.push([[[141,117],[156,123],[155,130],[142,126]]])
   }
   const openings=[]
   for(const {a,b,type} of edges){
     const p=nodes[a],q=nodes[b]
     if(p[1]!==y||q[1]!==y)continue
     if(type==='walk'&&Math.abs(q[0]-p[0])>16&&y<-1)continue
     pieces.push(strip(p,q,2.45,1.7))
   }
   if(y===-11.2){
     for(const [a,b] of [['uEastEnd','eastboundEntry'],['uWestEnd','westboundEntry']]){
       const p=nodes[a],q=nodes[b]
       for(const [t,u] of [[-.015,.085],[.92,1.02]])pieces.push(strip(mix(p,q,t),mix(p,q,u),3.4))
     }
   }
   if(y===-1.3)pieces.push(rect(131,92,12,17))
   if(y===-2.2)pieces.push(rect(134,126,32,14))
   for(const {lo,hi,type} of vertical){
     if(type==='lift')continue
     if(hi[1]===y||lo[1]===y){
       const end=hi[1]===y?hi:lo
       pieces.push(rect(end[0],end[2],4,4))
       openings.push(strip(lo,hi,type==='ramp'?moe.half:1.22))
     }
   }
   return {shell:clip.union(...pieces),openings}
 }
 return {vertical,holes,underground}
}

// The overview keeps the full island length. Walk rooms stop short of the
// junctions where their walls would otherwise close the landings.
export function metroPlatforms(n){
 return [
   [n.eastboundEntry,n.uEastEnd,-1,0x029c98],
   [n.westboundEntry,n.uWestEnd,1,0xda3451],
   [n.entry3a,[221,-1.3,103],-1,0xffbd30],
   [n.entry3b,[220,-1.3,113],1,0xffbd30],
   [n.entry1,[220,-2.2,142],0,0x1966bc]
 ]
}
