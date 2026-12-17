// Estimated from DB's EG and 1. OG plans and the entrance photos. Use
// the slope of the LoD3 north shed wall (north.js) and an axis 14.25 m
// inside it, connecting the Spitalerstraße and Kirchenallee portals.
export const hallAngle=Math.atan(.0689), galleryY=12.43
const c=Math.cos(hallAngle),s=Math.sin(hallAngle)
export function hallPoint(x,z,y=8){
 return [c*x+s*z,y,-82-s*x+c*z]
}
export function hallRect(a,b,l,r){
 return [[a,l],[b,l],[b,r],[a,r]].map(([x,z])=>{
   const [u,,v]=hallPoint(x,z)
   return [u,v]
 })
}

// Separate bank behind the north storefronts, not one of the four
// passages to Nordsteg. The OSM way ends line up with the hall mouth.
// Extend the run north to meet the stair shown on DB levels EG and −1.
export const hallBank={
  left:.95,right:6.62,top:-89.6,foot:-100.5,
  flights:[{ref:343467799,x:4.7,base:3.05},{ref:44646029,x:2.86,base:1.21,moving:true}]
}

// The westernmost passage passes west of the Gleis 13/14 lift.
// The other three pass east of their lift on the Nordsteg side.
// Passage length is estimated from the photos, not a surveyed distance.
export const frontage=6.6, passageLength=14.4, rear=frontage+passageLength
// The EG map puts the platform edge roughly 28.5 m from the hall axis.
// Keep the stair mouths square to their flights. Between them
// the edge follows the arcade, leaving a continuous aisle beside the lifts.
export const nordAisle=23.5
const worldZ=(x,depth)=>-82+(depth-s*x)/c
export const nordsteg=x=>worldZ(x,nordAisle)
export const northEdge=x=>worldZ(x,28.5)
// The single moving stairs are on the east side. At 11/12 they
// flank the fixed flight. OSM pairs give a common Z for the landing
// and foot of each bank. Keep the two lines parallel at each opening.
// Rows are centre X, top Z, foot Z, fixed way, escalator ways west to east.
const northLandings={
 13:[-46.25,-52.1,-42.7,343244063,343244075],
 11:[-27.25,-53,-43.4,343244044,28686971,343244060],
 7:[6.1,-54.55,-44.7,343244070,343244080],
 5:[25.85,-55.45,-45.35,343244086,343244047]
}
export function northBank(n){
 const [center,top,foot,stairRef,...movingRefs]=northLandings[n]
 const stairHalf=1.18,both=n===11,half=stairHalf+(both?1.52:.76)
 const steps=center-(both?0:.76)
 const moving=both?[center-1.94,center+1.94]:[center+1.24]
 return {center,half,moving,steps,stairHalf,top,foot,stairRef,movingRefs}
}
export function nordDeck(islands,back=-62){
 const edge=[[-62,northEdge(-62)]],rails=[]
 for(const [n] of islands.slice().reverse()){
   if(n<5)continue
   const {top:z,half,center:x}=northBank(n)
   rails.push([edge.at(-1),[x-half,z]])
   edge.push([x-half,z],[x+half,z])
 }
 rails.push([edge.at(-1),[36.8,northEdge(36.8)]])
 edge.push([36.8,northEdge(36.8)],[36.8,-51],[42,-51])
 rails.push(edge.slice(-3,-1),edge.slice(-2))
 return {outline:[[-62,back],...edge,[42,back]],rails}
}
export const liftRecess=3.8, liftHalfWidth=1.95
export const hallLifts=[
 [13,-46.1,733736729],[11,-26.4,733736699],[7,6.1,733736682],[5,24.7,733736737]
].map(([n,x,ref])=>{
 const depth=rear-liftRecess/2
 const u=(x-s*depth)/c
 return {n,x,ref,u,z:hallPoint(u,depth)[2]}
})
export const passages=hallLifts.map(({u,n})=>{
 const width=4.4
 const left=n===13?u-liftHalfWidth-width:u+liftHalfWidth
 return [left,left+width,left+width/2]
})
// 1. OG, estimated from the marked plan. Only the centre passage
// connects the arcade gallery to the balcony overlooking the platforms.
// Rectangles use [west, east, north, south] in the local hall frame.
export const upperRooms=[
 [-60,-53,11.7,25.3],[-53,-35,11.7,25.3],[-35,-30.5,9.6,23],
 [-30.5,-3.5,9.6,25.3],[3.5,35,9.6,25.3]
]
// Follow the narrow return around the west recess. The centre flares
// out into a rounded lookout, traced from 1. OG and looking-west.jpeg.
function corner(x,start){
 return Array.from({length:9},(_,i)=>{
   const a=start-i*Math.PI/16
   return [x+1.3*Math.cos(a),28.4+1.3*Math.sin(a)]
 })
}
export const balconyRail=[
 [-53,25.3],[-53,27.8],[-35,27.8],[-35,26.8],[-30.5,26.8],[-30.5,27.8],
 [-6,27.8],...corner(-4.7,Math.PI),...corner(4.7,Math.PI/2),[6,27.8],
 [35,27.8],[35,25.3]
]
export const balcony=[...balconyRail,[-30.5,25.3],[-30.5,23],[-35,23],[-35,25.3]]
// Two long voids with square corners at the central bridge and
// rounded corners at the stairheads (DB 1. OG and IMG_8305).
export const galleryLink=[-3.5,3.5,9.6,25.3]
export const galleryVoids=[-1,1].map(side=>{
 const end=sign=>Array.from({length:9},(_,i)=>{
   const a=(sign<0?i-8:i)*Math.PI/16
   return [side*(28.6+2.4*Math.cos(a)),sign*2.8+2.4*Math.sin(a)]
 })
 return [[side*1.4,-5.2],...end(-1),...end(1),[side*1.4,5.2]]
})
export const galleryFloor=[
 [[-35,-9.6],[35,-9.6],[35,9.6],[-35,9.6]],...galleryVoids
]
export const flights=[-1,1].flatMap(end=>[
 {end,z:.8,width:3.1},{end,z:-1.6,width:1.55,escalator:true}
].map(f=>({...f,foot:end*44,head:end*35})))
// Small raised threshold beside the east door. Wege identifies this
// as access to a closed unit, separate from the public gallery.
export const eastSteps={foot:55.8,head:59.7,back:61.2,z:5.25,width:2.3,level:10.04}
