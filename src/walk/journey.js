import {Vector3,MathUtils} from 'three'
import {paths} from '../model.js'

const {nodes,edge,places}=paths
export function journey(ids){
 const legs=[]
 let length=0
 for(let i=1;i<ids.length;i++){
   const a=ids[i-1],b=ids[i]
   const start=new Vector3(...nodes[a]),end=new Vector3(...nodes[b])
   const distance=start.distanceTo(end)
   if(distance<.001)continue
   const {type}=edge(a,b)
   const direction=end.clone().sub(start).normalize()
   legs.push({a,b,start,end,distance,type,direction,at:length,until:length+distance})
   length+=distance
 }
 const segment=d=>legs.find(l=>d<l.until)??legs.at(-1)
 function point(d){
   const l=segment(d)
   return l.start.clone().lerp(l.end,MathUtils.clamp((d-l.at)/l.distance,0,1))
 }
 // Keep positions on the physical centreline. Blend only the view direction
 // across bends. Facing stays horizontal in the lift, even when reversing.
 const headings=legs.map(l=>l.type==='lift'?null:Math.atan2(-l.direction.x,-l.direction.z))
 for(let i=0;i<legs.length;i++){
   if(headings[i]===null)headings[i]=headings[i-1]??headings.find(h=>h!==null)??0
   if(i){
     const delta=headings[i]-headings[i-1]
     headings[i]=headings[i-1]+Math.atan2(Math.sin(delta),Math.cos(delta))
   }
 }
 function pose(d){
   const eye=point(d);eye.y+=1.65
   let yaw=headings[0],pitch=0
   for(let i=1;i<legs.length;i++){
     const l=legs[i],r=l.type==='lift'?1.1:1.75
     yaw+=(headings[i]-headings[i-1])*MathUtils.smoothstep(d,l.at-r,l.at+r)
   }
   for(const l of legs){
     if(l.type==='lift'||!l.direction.y)continue
     pitch+=Math.asin(l.direction.y)*.85*MathUtils.smoothstep(d,l.at-1.6,l.at+.8)*(1-MathUtils.smoothstep(d,l.until-1,l.until+1))
   }
   return {eye,yaw,pitch:pitch-.12}
 }
 // Call out distinct turns between aisles, ignoring small landing offsets.
 const turns=[]
 for(let i=1;i<legs.length;i++){
   const prev=legs[i-1],leg=legs[i],angle=headings[i]-headings[i-1]
   if(prev.direction.y||leg.direction.y||Math.min(prev.distance,leg.distance)<3)continue
   if(Math.abs(angle)>Math.PI/4)turns.push({at:leg.at,left:angle>0})
 }
 const stops=legs.filter((l,i)=>l.direction.y!==0&&!(l.type==='lift'&&legs[i-1]?.type==='lift'))
 return {ids,legs,length,segment,point,pose,turns,stops,from:places[ids[0]],to:places[ids.at(-1)]}
}
