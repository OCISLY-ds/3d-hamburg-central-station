import {platformFor} from './platform-plan.js'
import {bridgePlans} from '../core/terrain-grid.js'

// DB EG/−1 and OSM stair axes in the LoD3 frame. The two rows run
// roughly parallel to the south wall. Keep the mouths square to the
// stairs and link the intervening sections of rail at the deck skew.
export const southEdge=x=>57.55+.085*x
export const southAisle=x=>63+.085*x
export const southFront=x=>69.6+.085*x
export const southBack=x=>76.6+.085*x
export const southBanks=[
 // Island, front stair X, rear centre X, front and rear feet Z,
 // then OSM ways (fixed, moving) on the front and back of the bridge.
 [13,-46.34,-48.4,42.35,74.15,28686956,343003150,343003144,343003147],
 [11,-25.5,-28.3,44,75.8,343003152,343003138,343003139,343003148],
 [7,6.65,4.35,46.55,78.5,343003121,343003142,343003140,343003135],
 [5,25.32,23.65,47.5,80.2,343003127,343003143,343003141,null],
 [3,46,43.9,49.7,83.35,343003149,343003124,343003125,343003129]
].map(([n,steps,x,frontFoot,foot,frontRef,frontMovingRef,stairRef,movingRef])=>{
 const stairHalf=n===3?.875:1.24,center=steps-(n===3?1:.76)
 const moving=n===3?steps-2:steps-stairHalf-.76
 const left=moving-(n===3?1:.76),right=steps+(n===3?1:stairHalf)
 const top=southEdge(center),rear=southFront(x)
 // 7/8 has its fixed rear stair to the east. At 3/4, 11/12 and
 // 13/14 it is the western flight. The rear of 5/6 has stairs only.
 const dx=n===5?0:n===7?1:-1
 return {n,x,steps:x+dx,moving:dx?x-dx:null,stairRef,movingRef,
   half:n===5?1:2,rear,foot,
   front:{steps,stairHalf,moving,center,left,right,top,foot:frontFoot,stairRef:frontRef,movingRef:frontMovingRef}}
})
export const southBank=n=>southBanks.find(bank=>bank.n===n)
export const southRails=[]
const rim=[[-62,43.5],[-49.5,43.5],[-49.5,southEdge(-49.5)]]
for(const {front:{left,right,top}} of southBanks){
 southRails.push([rim.at(-1),[left,top]])
 rim.push([left,top],[right,top])
}
southRails.push([rim.at(-1),[57,southEdge(57)]])
export const southSlab=[...rim,[57,southEdge(57)],[57,southBack(57)],[-62,southBack(-62)]]

// The south parapet of OSM bridge 370466206 has vertices at all five
// stairheads (ways 963178649/647/651/653/655). Extend the upper landing
// a few centimetres to meet the straight fascia of the model bridge.
export const dammBanks=bridgePlans['370466206'].slice(8,13).map(([x,z],i)=>{
 const [n,ref,dx,run,width]=[
   [13,963178649,-1.82,13.46,4.2],[11,963178647,-2.16,13.9,4.2],
   [7,963178651,-.23,15.96,4.2],[5,963178653,.11,14,2.65],[3,963178655,-.22,12.08,2.65]
 ][i]
 // The three broad staircases have two runs side by side, with
 // a solid central divider. Distribute 39 treads over three flights
 // with two short level rests. Division and rest lengths are estimates.
 const angle=Math.atan2(dx,run),len=Math.hypot(dx,run)
 const at=(u,y,v)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,y,z+Math.cos(angle)*v-Math.sin(angle)*u]
 const h=platformFor(n).h,rest=1.28,d=(len-2*rest)/3
 const profile=[[0,8],[d,8-(8-h)/3],[d+rest,8-(8-h)/3],[2*d+rest,h+(8-h)/3],
   [2*d+rest*2,h+(8-h)/3],[len,h]]
 const split=width>4,lanes=split?[-1.11,1.11]:[0],halfWidth=split?.87:1.16
 return {n,ref,x,z,footX:x+dx,footZ:z+run,width,halfWidth,lanes,profile,at,angle,h,len}
})

export const dammStair=ref=>dammBanks.find(b=>b.ref===ref)

// Mö-Passage starts beside the narrow surface door. The Barrierefrei
// map indicates a ramp. Its grade and the extent beneath the street
// are illustrative. Stop in the passage before the next junction.
export const moe={z:46,half:1.88,head:-51.4,lintel:-64,foot:-68.5,level:4.48,end:-86}
