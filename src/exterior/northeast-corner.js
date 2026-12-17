import {wheels} from './vehicles.js'
import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {section,masonry,sash,cap} from '../core/masonry.js'
import {sheetMetal,limestone} from '../core/facade.js'
import {serviceWing,endGable,rolled} from './north-wing.js'
import {graphics} from './signs.js'
import {bike} from './southeast.js'

const iron=0x343a3e,zinc=0x737572,stone=0xaf9a81,cream=0xe6e1d7,bronze=0x595450
const globe=new T.SphereGeometry(1,10,7)

// The LGV roof behind the narrow glazed gallery is only 4.18 m high.
// Keep the two window rows on the recessed wall above that roof.
function returns(root){
 section(root,'Kirchenallee · north attic',[61.08,-106.49],[60.19,-121.68],(shop,w)=>{
   masonry(shop,0,3.8,0,w,5.78,10)
   rolled(shop,w,9.58,0,8.34)
   for(let j=-3;j<=3;j++){
     sash(shop,j*2.08,8.42,.022,1.15,1.63)
     sash(shop,j*2.08,5.74,.022,1.12,1.76)
   }
   for(const y of [4.23,7.15])shop.box(0,y,.07,w,.19,.28,bronze)
   cap(shop,-w/2+.63,.24,[[4.1,1.16],[10.49,1.16],[10.95,1.22]],stone)
   cap(shop,-w/2+.63,.24,[[10.95,1.21],[11.68,.98],[12.68,.21]],bronze)
   for(const x of [-.38,.38])sash(shop,-w/2+.63+x,9.92,1.41,.46,1.25)
 })
 section(root,'Kirchenallee · stair return',[60.36,-121.68],[59.98,-126.76],(shop,w)=>{
   const {box,beam}=shop
   masonry(shop,0,0,0,w,10.29,1.19)
   masonry(shop,0,3.63,.18,2.38,7.46)
   for(const d of [-1,1])sash(shop,d*.446,7.4,.21,.69,4.52)
   for(const h of [4.94,10.85])box(0,h,.28,2.45,.17,.35,bronze)
   for(let j=0;j<16;j++){
     const p=i=>[1.14*Math.cos(i*Math.PI/16),9.48+1.13*Math.sin(i*Math.PI/16),.32]
     beam(p(j),p(j+1),.18,stone)
   }
 })
 section(root,'Kirchenallee · arcade shops',[71.88,-105.12],[70.68,-123.56],(shop,w)=>{
   const {box,beam,pane,sheet}=shop
   box(0,1.6,-5.52,w,3.2,10.63,0x31383c)
   box(0,3.31,-5.47,w,.21,10.93,iron)
   box(0,4.04,-6.11,w,.28,9.88,zinc)
   for(let j=0;j<18;j++){
     const x=-w/2+j*w/18,u=x+w/18
     pane([x,.32,-.11],[u,.32,-.11],[u,2.78,-.11],[x,2.78,-.11],-.77)
     box(x,1.55,-.024,.08,3.05,.14,iron)
     beam([x,3.23,.04],[x,4.19,-1.13],.063,bronze)
   }
   for(const h of [.3,2.81,3.18])box(0,h,.055,w,.148,.22,bronze)
   for(let j=0;j<4;j++)box(-w/2+j*w/3,1.56,.047,.71,3.12,.46,stone)
   sheet([-w/2,3.21,.021],[w/2,3.21,.021],[w/2,4.18,-1.17],[-w/2,4.18,-1.17],zinc)
 })
 section(root,'Kirchenallee · low north gallery',[69.53,-124.61],[60.19,-124],(shop,w)=>{
   const {box,beam,sheet}=shop
   box(0,1.59,0,w,3.18,.32,0x42494d)
   for(let j=-4;j<=4;j++)box(j*1.04,1.55,.18,.089,3.1,.12,iron)
   for(const h of [.4,2.41,3.19])box(0,h,.19,w,.14,.23,bronze)
   sheet([-w/2,3.2,.23],[w/2,3.2,.23],[w/2,4.18,-1.24],[-w/2,4.18,-1.24],zinc)
   for(let j=-5;j<=5;j++)beam([j*.9,3.24,.27],[j*.9,4.21,-1.22],.05,bronze)
 })
 section(root,'Hachmannplatz · glazed walk',[71.9,-104.12],[70.8,-129.13],(shop,w)=>{
   const {box,beam,pane,part}=shop
   for(let j=0;j<24;j++){
     const a=-w/2+j*w/24,b=a+w/24
     for(const z of [.04,4.1]){
       pane([a,3.32,z],[b,3.32,z],[b,3.32,z+4.06],[a,3.32,z+4.06],.78)
       box(a,3.31,z+2.03,.073,.12,4.09,iron)
     }
   }
   for(const z of [0,4.1,8.18]){
     box(0,3.22,z,w,.21,.14,iron)
     box(0,2.91,z,w,.09,.13,iron)
     for(let j=0;j<40;j++)beam([-w/2+j*w/40,j%2?2.91:3.18,z],[-w/2+(j+1)*w/40,j%2?3.18:2.91,z],.05,iron)
   }
   for(let j=-2;j<=2;j++){
     const x=j*6.14
     box(x,1.55,7.91,.236,3.1,.236,iron)
     box(x,.31,7.91,.52,.62,.52,stone)
     for(const d of [-1,1]){
       beam([x,2.27,7.91],[x+d*.92,3.1,7.91],.123,iron)
       beam([x+d*.78,2.97,7.91],[x+d*.78,2.91,7.56],.061,iron)
       part(globe,[x+d*.78,2.79,7.56],[.21,.21,.21],0xfff6df)
     }
   }
   for(const d of [-1,1]){
     const p=(u,v)=>[1.46*d*u,4.33-.96*u,v]
     pane(p(0,0),p(1,0),p(1,8.77),p(0,8.77),.74)
     for(let j=0;j<=8;j++)beam(p(0,j*1.095),p(1,j*1.095),.08,iron)
   }
 })
 // Connect the high portal to the three individual glazed vaults.
 section(root,'Wandelhalle · canopy link',[68.6,-70.09],[66.36,-104.27],(shop,w)=>{
   const {box,pane}=shop
   for(let j=0;j<32;j++){
     const a=-w/2+j*w/32,b=a+w/32
     pane([a,4,0],[b,4,0],[b,4,7.18],[a,4,7.18],.74)
     box(a,3.98,3.59,.074,.115,7.18,iron)
   }
   for(let j=-1;j<=1;j++)box(0,3.86,3.59+j*3.43,w,.19,.17,iron)
 })
}

// Temporary delivery activity from the corner photos, off the through lane.
function delivery(shop){
 const {box,beam}=shop,sign=graphics(shop)
 for(const x of [64.3,70.37]){
   box(x,1.46,-131.08,6.03,2.79,2.51,0xcac0a6)
   for(const y of [.22,2.77])box(x,y,-131.08,6.11,.16,2.6,cream)
   for(let j=-21;j<=21;j++)box(x+j*.135,1.48,-132.36,.018,2.45,.052,0xb6ab95)
   for(const d of [-1,1])box(x+d*2.87,1.46,-132.36,.18,2.76,.11,cream)
   box(x-1.6,1.32,-132.42,1.14,2.29,.072,zinc)
   box(x-1.6,1.87,-132.49,.78,.44,.063,0x3e4548)
 }
 for(const [x,z,height] of [[48,-137,3.29],[31.5,-131,3.52],[76.3,-137,2.48]]){
   box(x,height/2+.34,z,2.34,height-.66,4.9,cream)
   for(const d of [-1,1]){
     box(x+d*.567,height/2+.34,z-2.49,1.11,height-.77,.081,0xd1cdc0)
     box(x+d*.12,height/2+.34,z-2.57,.047,height-.8,.064,zinc)
     box(x+d*.92,.8,z-2.55,.28,.24,.062,0xab312b)
     for(const y of [.72,height-.04])box(x+d*1.17,y,z,.045,.099,4.91,zinc)
     for(const t of [-1,1])box(x+d*1.17,height/2+.34,z+t*2.4,.046,height-.67,.102,zinc)
     box(x+d*1.142,1.72,z+3.18,.043,.66,1.21,0x344653)
     box(x+d*1.18,1.27,z+2.86,.049,.067,.25,iron)
     box(x+d*1.24,1.73,z+3.75,.174,.32,.187,iron)
     box(x+d*.839,.81,z+3.98,.44,.22,.072,cream)
     box(x+d*1.09,.477,z+.47,.089,.147,2.94,zinc)
   }
   box(x,1.3,z+3.19,2.27,1.84,1.53,cream)
   box(x,1.76,z+3.99,1.99,.74,.071,0x37434e)
   box(x,.846,z+4,1.16,.47,.074,iron)
   box(x,.44,z+3.92,2.26,.24,.29,zinc)
   box(x,.48,z-2.734,.55,.173,.046,cream)
   wheels(shop,x,z,1.072,[-1.52,3.04],.403,.034)
   box(x,.44,z,2.13,.25,5.42,iron)
   box(x,.49,z-2.64,2.38,.17,.14,zinc)
 }
 for(let j=0;j<9;j++){
   const x=81.56+j*1.39,z=-141.48
   for(const d of [-1,1])box(x+d*.56,.49,z,.063,.95,.06,zinc)
   box(x,.93,z,1.19,.06,.06,zinc)
   bike(shop,x,z-.36)
 }
 box(85.66,.47,-139.97,16,.91,.35,0xaca297)
 for(let j=0;j<=16;j++)box(77.66+j,1.13,-139.97,.049,.79,.052,iron)
 box(85.66,1.5,-139.97,16,.063,.063,iron)
 for(const x of [43.25,59.6]){
   box(x,2.1,-139,.113,4.2,.113,zinc)
   sign(x,3.03,-139,.84,.79,'P',0x1d548c,cream,Math.PI)
   sign(x,2.43,-139,.91,.29,'Lieferverkehr',cream,iron,Math.PI)
   beam([x,4.06,-139],[x-.58,4.52,-138.44],.076,iron)
   box(x-.58,4.53,-138.44,.55,.09,.42,cream)
 }
}

export function northeastCorner(){
 const root=new T.Group()
 root.name='Hachmannplatz · northeast corner'
 serviceWing(root,'Northeast · delivery arches',[52.46,-126],[22.3,-123.99],9.58)
 endGable(root,'Northeast · stair gable',[59.98,-126.76],[52.45,-126.26],14.41)
 returns(root)
 const shop=workshop('Hachmannplatz · service yard')
 delivery(shop)
 root.add(shop.finish())
 limestone(root)
 return root
}
