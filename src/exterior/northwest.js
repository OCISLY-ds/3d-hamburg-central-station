import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {graphics} from './signs.js'
import {bike} from './southeast.js'
import {limestone} from '../core/facade.js'
import {northwestWing} from './north-wing.js'

const iron=0x30383e,steel=0x626568,edge=0x909597,white=0xf5f2e8,blue=0x16478a
const tube=new T.CylinderGeometry(1,1,1,16),flared=new T.CylinderGeometry(1,.48,1,12)
const post=(shop,x,y,z,r,h,c)=>shop.part(tube,[x,y,z],[r,h,r],c)

// LGV DEHHALKAJ00059eE. The pitched ridge joins the two measured ends.
// Keep the stair below open, omitting the closed solid under the LGV roof.
function shelter(){
 const shop=workshop('Hauptbahnhof Nord · west stair canopy')
 const {beam,part,pane,box}=shop,sign=graphics(shop)
 const half=[[0,7.41],[1.2,7.26],[2.98,6.96],[4.51,6.51],[6.34,5.53]]
 const p=(j,d,z,dy=0)=>[d*half[j][0],half[j][1]+.076*(z/16.16+.5)+dy,z]
 for(const d of [-1,1]){
   for(let j=1;j<=4;j++){
     for(let k=0;k<16;k++){
       const z=-8.08+k*1.01
       pane(p(j-1,d,z),p(j,d,z),p(j,d,z+1.01),p(j-1,d,z+1.01),k%2?.79:.85)
       beam(p(j-1,d,z),p(j,d,z),.065,steel)
     }
     beam(p(j-1,d,8.08),p(j,d,8.08),.09,steel)
     for(const z of [-8.08,-6,-2,2,6,8.08]){
       beam(p(j-1,d,z,-.11),p(j,d,z,-.11),.16,iron)
       beam(p(j-1,d,z,-.61),p(j,d,z,-.61),.106,iron)
       beam(p(j-1,d,z,-.61),p(j,d,z,-.11),.071,iron)
     }
     beam(p(j,d,-8.08,-.06),p(j,d,8.08,-.06),.124,iron)
   }
   for(const z of [-6,-2,2,6]){
     const x=d*3.48
     post(shop,x,1.66,z,.237,3.32,steel)
     post(shop,x,.22,z,.296,.44,iron)
     part(flared,[x,3.31,z],[.454,.42,.454],steel)
     for(const j of [0,2,4])beam([x,3.4,z],p(j,d,z,-.58),.184,iron)
     for(const s of [-1,1])beam([x,3.4,z],p(2,d,z+2*s,-.22),.153,iron)
     box(x,5.93,z,.41,.13,.86,white)
   }
   for(const z of [-6.25,6.25]){
     sign(d*3.48,4.52,z,.96,.96,'U',blue,white,z>0?0:Math.PI)
     sign(d*3.76,4.52,z,.96,.96,'U',blue,white,d*Math.PI/2)
   }
   // Tubular rails at pavement height, outside the two inclined handrails.
   for(const y of [.23,.93,1.01])box(d*2.08,y,-.04,.061,.061,9.12,steel)
   for(let j=0;j<57;j++)box(d*2.08,.54,-4.56+j*.16,.028,.89,.028,steel)
 }
 for(const y of [.24,.99])box(0,y,-4.6,4.2,.067,.067,steel)
 for(let j=-13;j<=13;j++)box(j*.156,.54,-4.6,.03,.87,.03,steel)
 box(0,4.06,5.41,4.44,.72,.26,iron)
 sign(0,4.06,5.58,4.36,.62,'Hauptbahnhof Nord',blue,white,0)
 for(const d of [-1,1])box(d*1.8,5.57,5.41,.054,2.38,.054,iron)
 const g=shop.finish()
 g.position.set(-86.88,0,-92.965)
 g.rotation.y=Math.atan2(9.38,13.17)
 return g
}

function furniture(){
 const shop=workshop('Glockengießerwall · forecourt')
 const {box,beam,part}=shop,sign=graphics(shop)
 for(const x of [-85.7,-81.4]){
   for(let i=0;i<6;i++){
     const z=-108.7+1.42*i
     for(const d of [-1,1])post(shop,x+d*.64,.49,z,.037,.97,steel)
     box(x,.96,z,1.31,.069,.069,steel)
     bike(shop,x+.13*i,z+.38)
     bike(shop,x-.16*i,z-.38)
   }
 }
 for(const [x,z] of [[-94.3,-99.2],[-76,-113.8]]){
   post(shop,x,1.68,z,.044,3.36,steel)
   sign(x,2.91,z,.73,.77,'P',blue,white,-Math.PI/2)
   sign(x,2.36,z,.74,.29,'TAXI',white,iron,-Math.PI/2)
 }
 for(const [x,z] of [[-96.9,-88.9],[-106.7,-106.5]]){
   post(shop,x,1.9,z,.84,3.8,iron)
   post(shop,x,2,z,.86,3.16,0xccc6bc)
   for(const h of [.46,3.58])post(shop,x,h,z,.91,.14,steel)
   for(const [h,label,c] of [[2.74,'HAMBURG',iron],[2.28,'kreativ.',0xb22e2d],[1.18,'HANDWERK',iron]])
     sign(x-.87,h,z,1.25,.36,label,c,white,-Math.PI/2)
 }
 const leaves=new T.DodecahedronGeometry(1)
 for(const [x,z] of [[-100,-92],[-104,-102],[-108,-112]]){
   post(shop,x,2.45,z,.17,4.9,0x645346)
   for(let i=0;i<21;i++){
     const a=i*2.4,r=2.14*Math.sqrt(i/21),end=[x+r*Math.cos(a),6.65-r+.63*Math.sin(i*17),z+r*Math.sin(a)]
     beam([x,2.96,z],end,.088,0x645346)
     part(leaves,end,[1.08,1.31,1.17],[0x716e36,0x768247,0x5c733d][i%3])
   }
   box(x,.018,z,2.41,.033,2.41,steel)
   for(let i=-9;i<=9;i++)box(x+i*.12,.047,z,.045,.02,2.28,iron)
 }
 for(let j=0;j<12;j++)post(shop,-74+j*1.48,.5,-121.4-j*.087,.087,1,edge)
 post(shop,-63.3,17.41,-116.26,.051,6.19,iron)
 // Service barrier and the turn into the yard, clear of the north footway.
 box(-59.2,.59,-121.7,.53,1.18,.61,steel)
 box(-59.2,1.02,-124.69,.105,.156,6.06,white)
 for(let j=0;j<9;j++)box(-59.2,1.02,-122-j*.658,.114,.16,.29,0xb02a23)
 post(shop,-59.2,1.4,-121.62,.054,2.81,steel)
 sign(-59.2,2.52,-121.62,1.23,.31,'Einbahnstraße →',blue,white,-Math.PI/2)
 return shop.finish()
}

export function northwest(){
 const root=new T.Group()
 root.name='Glockengießerwall · northwest corner'
 northwestWing(root)
 root.add(shelter(),furniture())
 limestone(root)
 return root
}
