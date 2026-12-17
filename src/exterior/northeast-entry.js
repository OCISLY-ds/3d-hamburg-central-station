import * as T from 'three'
import {graphics} from './signs.js'
import {opal} from '../core/finishes.js'
import {workshop} from '../core/workshop.js'
import {hallPoint,hallRect,frontage,galleryY,eastSteps,hallAngle} from '../plans/wandelhalle-plan.js'

// Illustrative fit of images/map-highlighted/wandelhalle-north-east-entries-layout
// to the hall axis, the existing S-Bahn stair heads and the small east porch.
// The longitudinal passage is distinct from the four mainline lift passages.
const hall=(x,z)=>{
 const [u,,v]=hallPoint(x,z)
 return [u,v]
}
const door=-56, half=3.9, north=door-half, south=door+half
export const northeastTiles=[
 [hallRect(43,54,frontage,23)],
 [[[43,-66],[52,-66],[52,north],[57.8,north],[57.8,south],[51,south],[51,-44],[44,-44],[44,-58],[43,-58]]]
]
// Polygons in station x,z. The northern block has two different alignments,
// following the hall at the head and the straightened tracks at the foot.
const blocks=[
 [hall(52.5,frontage),hall(68,frontage),[68.65,-71.5],[58,-71.5],[58,north],[52.7,north],[50.6,north-1.6],[50.6,-71],[51.3,-72.4],[51.3,-77.4]],
 [[51.3,south+1.4],[53.1,south],[57.5,south],[57.5,-47.6],[51.3,-47.6]],
 [[36.8,-58.4],[42.2,-58.4],[44.2,-56.6],[44.2,-52],[43.2,-51],[36.8,-51]]
]
const iron=0x32383e, brass=0xb59664, metal=0x92979a, glass=0x485d66, stone=0xe6dac4
const cube=new T.BoxGeometry(),up=new T.Vector3(0,1,0)

export function northeastEntry(){
 const shop=workshop('Kirchenallee · Nordsteg and S-Bahn passages')
 const {box,part,pane,root}=shop
 const sign=graphics(shop)
 // Keep the continuous faceted fascia and the shop windows on the same
 // footprint. The opaque backing closes each block to free walking.
 for(const [index,ring] of blocks.entries()){
   const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))
   const roof=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:0x57595b,side:T.DoubleSide}))
   roof.rotation.x=-Math.PI/2;roof.position.y=12;root.add(roof)
   for(const [i,[x,z]] of ring.entries()){
     const [u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z)
     const rot=new T.Quaternion().setFromAxisAngle(up,Math.atan2(z-v,u-x))
     const p=(t,h,d)=>[x+((u-x)*t+(v-z)*d)/len,h,z+((v-z)*t-(u-x)*d)/len]
     const panel=(t,h,d,w,height,depth,col)=>part(cube,p(t,h,d),[w,height,depth],col,rot)
     panel(len/2,10,-.09,len,4,.2,iron)
     const plain=index===0&&i>=1&&i<=3 || index===1&&i>=2&&i<=3 || index===2&&i>=4
     if(plain)continue
     const count=Math.ceil(len/1.48),bay=len/count
     for(let j=0;j<count;j++){
       const t=bay*(j+.5)
       panel(t,9.62,.02,bay-.065,2.77,.06,j%3?glass:0x59676d)
       const a=j*bay,b=a+bay
       pane(p(a,8.33,.06),p(b,8.33,.06),p(b,10.96,.06),p(a,10.96,.06),.82)
       panel(a,9.55,.09,.08,3.1,.14,iron)
       panel(t,8.48,.08,bay-.09,.37,.09,index===0?brass:0x919a9b)
     }
     for(const [h,w,d,col] of [[8.18,.24,.21,iron],[10.78,.07,.17,iron],[11.16,.22,.52,iron],[11.55,.56,.45,opal],[11.91,.16,.52,iron]])
       panel(len/2,h,.11,len+.05,w,d,col)
   }
 }
 // The east stair photos show a short raised threshold against the
 // jamb. A solid return closes its landing below the high transom.
 const entry=workshop('Kirchenallee · raised threshold')
 entry.root.position.fromArray(hallPoint(0,0,0))
 entry.root.rotation.y=hallAngle
 const {foot,head,back,z,width,level}=eastSteps
 const run=head-foot,rise=level-8
 for(let j=1;j<=12;j++){
   const h=rise*j/12
   entry.box(foot+(j-.5)*run/12,8+h/2,z,run/12,h,width,metal)
   entry.box(foot+(j-1)*run/12+.026,8+h,z,.052,.022,width,stone)
 }
 entry.box((back+head)/2,8+rise/2,z,back-head,rise,width,metal)
 entry.box(back,10.22,z,.23,4.44,width,iron)
 entry.box(back-.13,11.15,z,.075,2.1,width-.17,glass)
 entry.box(back-.19,12.25,z,.15,.13,width,opal)
 for(const side of [-1,1]){
   const v=z+side*width/2
   entry.beam([foot,8.94,v],[head,level+.94,v],.085,iron)
   entry.pane([foot,8,v],[head,level,v],[head,level+.92,v],[foot,8.92,v],.56)
   for(let j=0;j<=5;j++)entry.box(foot+run*j/5,8.47+rise*j/5,v,.065,.94,.065,iron)
   entry.box((head+back)/2,8+(rise+.97)/2,v,back-head,rise+.97,.1,iron)
 }
 entry.box((head+back)/2,12.49,z,back-head,.21,width,stone)
 root.add(entry.finish())
 // The enclosed 1. OG block spans the north-south passage. The second
 // entrance opens straight to its south under the first cross-vault.
 box(50.5,(12+galleryY)/2,-69.15,15,galleryY-12,16.9,stone)
 box(50.5,galleryY+1.93,-69.15,15,3.86,16.9,iron)
 for(let i=0;i<13;i++){
   const x=43+(i+.5)*15/13
   box(x,galleryY+1.89,-60.65,1.08,3.59,.1,glass)
 }
 for(const h of [13.35,15.2,16.16])box(50.5,h,-60.54,15,.07,.09,iron)
 for(const x of [45.25,49.75])for(let i=0;i<7;i++)box(x,11.96,-76.3+i*2.35,.17,.08,1.92,opal)
 box(47.3,11.57,-77.4,7.85,.85,.37,iron)
 sign(47.3,11.57,-77.61,7.6,.59,'← 1 · 2      ↑ 3 · 4      5 – 14 →',undefined,undefined,Math.PI)
 sign(47.3,11.57,-77.19,7.6,.59,'← Wandelhalle       Kirchenallee →',undefined,undefined,0)
 box(47.6,11.58,-60.8,9,.85,.45,iron)
 sign(47.6,11.58,-60.55,8.6,.59,'← Gleis 5 – 14       ↑ Wandelhalle',undefined,undefined,0)
 sign(47.6,11.58,-61.05,8.6,.59,'← 1 · 2      ↑ Gleis 3 · 4',undefined,undefined,Math.PI)
 // The vaulted east-west crossing sits between two low, panelled
 // ceilings. IMG_8318 and IMG_8323 show the light grid and stair soffit.
 box(47.8,11.98,-49.9,7.5,.36,4.3,iron)
 for(const x of [45.25,50.35])box(x,11.77,-49.9,.095,.07,4.16,opal)
 for(let j=0;j<=7;j++)box(44.05+j*7.5/7,11.76,-49.9,.036,.08,4.3,metal)
 for(let j=0;j<=12;j++)box(47.3,11.98,-77.4+j*1.39,7.8,.055,.034,iron)
 for(let j=0;j<4;j++)for(let i=0;i<3;i++)
   box(45.65+j*1.1,11.89,-64.25+i*.85,1.055,.09,.8,opal)
 // Pale inlays turn around the clipped storefront corners.
 for(const [a,b] of [
   [[44.65,-59.2],[44.65,-48]],
   [[50.2,-69],[50.2,-61.3]],[[50.2,-61.3],[52.4,-59.1]],
   [[52.4,-59.1],[57.5,-59.1]],[[50.72,-48],[50.72,-51]],
   [[50.72,-51],[52.52,-52.8]],[[52.52,-52.8],[57.5,-52.8]]
 ]){
   const [x,z]=a,[u,v]=b
   part(cube,[(x+u)/2,8.025,(z+v)/2],[Math.hypot(u-x,v-z),.012,.15],stone,
     new T.Quaternion().setFromAxisAngle(up,Math.atan2(z-v,u-x)))
 }
 // The stair landing stays clear beyond the junction of the two aisles.
 box(47.8,11.5,-47.75,7.5,.4,.32,iron)
 sign(47.8,11.5,-47.94,3.3,.52,'S   3 · 4   ↓',0x008453,0xffffff,Math.PI)
 return shop.finish()
}
