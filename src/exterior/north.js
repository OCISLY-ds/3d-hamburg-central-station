import {lines} from '../plans/platform-plan.js'
import {parked} from './vehicles.js'
import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {section,masonry,sash,cap} from '../core/masonry.js'
import {face,limestone,sheetMetal} from '../core/facade.js'

const iron=0x32353a,lead=0x545156,copper=0x565e58,white=0xe6e1d7
const stone=0xb19c80,trim=0xc6b399,bronze=0x675a4f,pi=Math.PI

// Ends of the three high lights, between the two stair gables and
// octagonal turrets. Coordinates in plan from DEHHALKAJ0000zKy.
const bays=[
 [[-12.65,-123.04],[-26.05,-122.16]],
 [[3.07,-124.11],[-10.49,-123.26]],
 [[18.77,-125.1],[5.49,-124.32]]
]

function highLight(shop,w,side){
 const {box,beam,pane,sheet}=shop
 const r=4.96,spring=5.55,rise=4.34
 const arch=(i,k,z)=>[-(r+k)*Math.cos(i*pi/40),spring+(rise+k)*Math.sin(i*pi/40),z]
 for(const d of [-1,1]){
   const t=w/2-r
   masonry(shop,d*(r+t/2),0,0,t,11.23,1.08)
   box(d*(r+.18),spring/2,.055,.35,spring,.34,trim)
   box(d*(r+.21),spring,.14,.71,.24,.49,bronze)
 }
 box(0,5.5,-.88,2*r,11,.17,0x1d2123)
 for(let i=0;i<40;i++){
   const a=arch(i,0,0),b=arch(i+1,0,0)
   sheet(a,b,[b[0],11.23,0],[a[0],11.23,0],stone)
   sheet(a,b,arch(i+1,0,-.8),arch(i,0,-.8),bronze)
   beam(arch(i,.22,.07),arch(i+1,.22,.07),.45,i%4?trim:stone,.32)
   for(const k of [.03,.48])beam(arch(i,k,.23),arch(i+1,k,.23),.083,bronze)
   if(i%5===2)box(a[0],a[1]+.17,.24,.21,.23,.22,bronze)
 }
 box(0,10.22,.21,.58,.64,.34,trim)
 const h=x=>spring+rise*Math.sqrt(Math.max(0,1-(x/r)**2))
 for(let i=0;i<12;i++){
   const a=r*(i/6-1),b=r*((i+1)/6-1)
   pane([a,.52,-.37],[b,.52,-.37],[b,h(b),-.37],[a,h(a),-.37],-.67-.12*Math.sin(i*9))
   for(const u of [a,(a+b)/2]){
     const heavy=u===a&&i%2===0
     beam([u,.5,-.21],[u,h(u),-.21],heavy?.157:.044,heavy?white:0xbab9ad,heavy?.34:.084)
   }
 }
 for(const y of [.7,1.78,2.77,3.8,4,5.51,6.45,7.37,8.28,9.12]){
   const l=r*Math.sqrt(1-(Math.max(0,y-spring)/rise)**2)
   box(0,y,-.19,2*l,y===5.51||y===3.8?.138:.059,.19,white)
 }
 // Dark metal returns above the loading doors visible from Hachmannplatz.
 sheet([-r,2.77,.41],[r,2.77,.41],[r,3.8,-.01],[-r,3.8,-.01],lead)
 for(let j=-6;j<=6;j++)beam([j*.81,2.77,.43],[j*.81,3.8,.01],.075,iron)
 box(0,2.77,.23,2*r,.14,.49,iron)
 for(let j=-2;j<=2;j++){
   const x=j*1.87
   box(x,1.51,-.029,1.8,2.39,.068,0x353c3e)
   pane([x-.76,.44,.03],[x+.76,.44,.03],[x+.76,2.54,.03],[x-.76,2.54,.03],-.48)
   for(const d of [-1,1])box(x+d*.082,1.44,.079,.04,.57,.084,trim)
 }
 box(0,.35,-.28,2*r,.7,.83,bronze)
 box(0,.71,-.18,2*r,.126,.98,trim)
 for(const y of [10.96,11.22])box(0,y,.04,w,.14,.26,bronze)
 // Recessed top storey and two pitches of the standing-seam roof.
 masonry(shop,0,11.23,-.76,w,2.82,1.25)
 for(let j=-3;j<=3;j++)sash(shop,j*1.63,12.58,-.76,1.18,1.94)
 const eaves=[[0,11.23],[-.76,11.92],[-.76,14.01],[-3.23,17.19],[-5.94,18.58]]
 for(const j of [1,3,4]){
   // The end bays turn into hips at the two lanterns.
   const p=(x,i,h=0)=>{
     const inset=i===4?3.2:i===3?.48:0
     return [x-side*inset*(.5+side*x/w),eaves[i][1]+h,eaves[i][0]]
   }
   sheet(p(-w/2,j-1),p(w/2,j-1),p(w/2,j),p(-w/2,j),j===4?0x777572:copper)
   for(let i=-9;i<=9;i++)beam(p(i*w/18,j-1,.04),p(i*w/18,j,.04),.056,iron)
 }
 box(0,14.03,-.74,w,.164,.22,iron)
 for(let i=-4;i<=4;i++){
   const x=i*1.28
   const p=(d,t,h)=>[x+d*.5,14.08+3.18*t+h,-.76-2.47*t]
   sheet(p(-1,.31,0),p(1,.31,0),p(1,.86,0),p(-1,.86,0),0x92a6ac)
   for(const d of [-1,1])beam(p(d,.31,.05),p(d,.86,.05),.074,iron)
   for(const t of [.31,.86])beam(p(-1,t,.05),p(1,t,.05),.084,iron)
 }
}

function dormer(shop,w){
 const {box,beam,sheet}=shop
 masonry(shop,0,0,0,w,14.03,1.4)
 for(const h of [.48,5,10.93,14])box(0,h,.02,w+.16,.17,.35,bronze)
 sash(shop,0,6.59,.07,1.12,2.87,false)
 for(let j=-1;j<=1;j++)sash(shop,j*.75,12.56,.14,.58,2.38)
 masonry(shop,0,14,-.47,3.24,3.12,4.52)
 for(const d of [-1,1]){
   const a=[0,18.18,-.44],b=[1.78*d,17.1,-.44]
   sheet(a,b,[b[0],17,-.44],[0,17,-.44],stone)
   sheet(a,b,[b[0],17.1,-5.43],[0,18.18,-5.43],lead)
   beam(a,b,.19,bronze)
   box(d*1.49,15.59,-.34,.19,3.11,.36,trim)
   sash(shop,d*.436,15.62,-.43,.57,1.76,false)
   beam([0,17.92,-.34],[d*1.47,17.04,-.34],.083,trim)
   box(d*1.53,17.08,-.28,.32,.32,.38,bronze)
   box(d*1.53,17.32,-.28,.13,.32,.14,trim)
   box(d*.62,14.48,-.17,1.23,.118,.56,bronze)
 }
 box(0,18.32,-.44,.14,.58,.14,bronze)
}

function turret(shop,x,z,h){
 const {box,beam,pane}=shop
 cap(shop,x,z,[[0,1.96,1.96,1.11],[h,1.96,1.96,1.11]],stone)
 for(const y of [.39,3.31,7.29,h-.25])cap(shop,x,z,[[y,2,2,1.14],[y+.14,2,2,1.14]],bronze)
 cap(shop,x,z,[[h,2.06,2.06,1.21],[h+.25,2.05,2.05,1.2],[12.79,1.51,1.51,.89]],lead)
 cap(shop,x,z,[[12.79,1.51,1.51,.89],[14.65,1.51,1.51,.89]],stone)
 cap(shop,x,z,[[14.65,1.66,1.66,.97],[15.03,1.43,1.43,.84],[15.9,.87,.87,.51],
  [17.41,.87,.87,.51],[17.52,.98,.98,.57],[17.84,.44,.44,.26],[18,.05]],copper)
 for(let i=0;i<8;i++){
   const a=i*pi/4,s=Math.sin(a),c=Math.cos(a)
   const p=(u,v,r)=>[x+r*s+u*c,v,z+r*c-u*s]
   // The masonry lantern stems are octagonal in plan. Split the
   // faces into staggered courses below the sill of the upper windows.
   const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a)
   for(let j=0;j<30;j++){
     const count=1+(j+i)%2,w=(i%2?1.56:1.69)/count
     for(let k=0;k<count;k++){
       shop.part(face,p((k-(count-1)/2)*w,(j+.5)*h/30,i%2?1.994:1.968),
         [w-.012,h/30-.012,1],(i+j+k)%3?stone:0xa7937b,rotation)
     }
   }
   for(const [r,y,w,height] of [[1.54,12.99,.64,1.42],[.89,16.21,.43,.93]]){
     const col=r>1?white:iron
     pane(p(-w/2,y,r),p(w/2,y,r),p(w/2,y+height,r),p(-w/2,y+height,r),-.73)
     for(const u of [-w/2,0,w/2])beam(p(u,y,r),p(u,y+height,r),.058,col)
     for(const v of [y,y+.61*height,y+height])beam(p(-w/2,v,r),p(w/2,v,r),.058,col)
   }
 }
 box(x,18.31,z,.088,.71,.088,iron)
 cap(shop,x,z,[[18.33,.06],[18.44,.15],[18.55,.059],[18.93,.014]],bronze)
}

// North wall of the train shed (LGV WallSurface), read west to east.
// Corresponding points on the last regular truss need not be equally spaced.
const outline=[[-38.63,15.74],[-37.68,18.02],[-36.47,19.75],[-34.58,21.25],[-30.82,22.75],
 [-26.4,24.05],[-22.1,25.14],[-16.7,26.35],[-11.12,27.47],[-7.07,28.14],[-4.68,28.44],
 [-1.85,28.93],[.28,28.44],[3.8,27.83],[7.45,27.23],[13.57,26.18],[18.5,25.11],[22.73,24],
 [23.09,23.91],[26.94,22.69],[29.47,21.28],[31.55,20.13],[32.43,19.38],[33.71,17.88],[34.5,16.42],[35.14,15.44]]
// Set the foot of the first western truss behind the upper rooms.
// Only the interior return changes. Keep the surveyed roof edge intact.
export const westReturn={z:-67,stop:-10}
function shed(shop,arc){
 const {sheet,beam,pane}=shop
 const z=x=>-96.246-.0689*x
 const edge=outline.map(([x,h])=>[x,h,z(x)])
 // Join the two polylines at their combined arc-length fractions to
 // preserve every vertex on both boundaries without stretching the ends.
 const truss=[]
 for(let i=-14;i<=14;i++){
   const [x,y]=arc(i)
   if(i<=westReturn.stop)truss.push([x,y-8,westReturn.z])
   if(i>=westReturn.stop)truss.push([x,y-8,-75])
 }
 function sample(line){
   const lengths=[0]
   for(let i=1;i<line.length;i++)lengths.push(lengths[i-1]+Math.hypot(...line[i].map((x,k)=>x-line[i-1][k])))
   const stops=lengths.map(d=>d/lengths.at(-1))
   function at(t){
     const j=stops.findIndex((f,i)=>i>0&&f>=t)
     const u=(t-stops[j-1])/(stops[j]-stops[j-1])
     return line[j].map((v,k)=>v*u+line[j-1][k]*(1-u))
   }
   return {stops,at}
 }
 const a=sample(edge),b=sample(truss)
 const steps=[...new Set([...a.stops,...b.stops])].sort((x,y)=>x-y)
 for(let i=1;i<steps.length;i++){
   const u=steps[i-1],v=steps[i],p=a.at(u),q=a.at(v)
   const band=Math.abs((u+v)/2-.5)
   // The straight loft cut across the entrance vaults from inside.
   // Return the underside over their lining between the original edges.
   const col=band>.213&&band<.36?0x858d90:lead
   const span=(base,end,t)=>{
     const [x,h,z]=base.map((v,i)=>v+(end[i]-v)*t)
     const offset=Math.abs(z+82+.0689*x)
     const crown=x<0?17.6:15.3
     return [x,Math.max(h,crown-.31*offset,0),z]
   }
   const count=Math.max(Math.abs(p[0]),Math.abs(q[0]))>27?16:1
   let left=p,right=q
   for(let j=1;j<=count;j++){
     const l=j===count?b.at(u):span(p,b.at(u),j/count)
     const r=j===count?b.at(v):span(q,b.at(v),j/count)
     sheet(left,right,r,l,col)
     if(a.stops.includes(u))beam(left,l,.129,iron)
     left=l;right=r
   }
   const drop=([x,h,z],d)=>[x,h-d,z]
   sheet(p,q,drop(q,1.44),drop(p,1.44),lead)
   for(const d of [0,1.44])beam(drop(p,d),drop(q,d),.19,iron)
 }
 for(let i=1;i<edge.length;i++){
   const [x,h]=edge[i-1],[u,v]=edge[i],n=Math.ceil((u-x)/.84)
   const p=(j,d)=>{const t=j/n,r=x+(u-x)*t;return [r,d??h+(v-h)*t-1.42,z(r)]}
   for(let j=0;j<n;j++){
     pane(p(j,11.62),p(j+1,11.62),p(j+1),p(j),-.55)
     beam(p(j,11.62),p(j),j?.058:.157,iron)
     for(let y=13;y<Math.min(p(j)[1],p(j+1)[1]);y+=1.38)beam(p(j,y),p(j+1,y),.078,iron)
   }
 }
 // The west vault carries its own north return in west.js.
 const p=(x,y)=>[x,y,z(x)]
 sheet(p(35.14,11.4),p(60.16,11.4),p(60.16,15.44),p(35.14,15.44),lead)
 sheet(p(35.14,15.44),p(60.16,15.44),[60.16,15.44,-75],[35.14,15.44,-75],lead)
 for(let j=35.14;j<60.16;j+=1.3)beam(p(j,11.4),p(j,15.44),.091,iron)
}

// Approximate the north edge of OSM bridge 370466212. Keep the deck at
// concourse level, independent of the DGM interpolation over the tracks.
const bridgeEdge=[[-64,-135.38],[-52.09,-136.31],[-11.43,-138.8],[-2.88,-139.32],[40.33,-142.04],[40.71,-140]]
// Follow the turning lane, keeping a narrow shoulder at the edge.
export const apron=[[44,-140.2],[47.1,-145.9],[38,-164.6],[21,-198]]
export const northDeck=[[...bridgeEdge,...apron.slice(0,3),
 [54,-173],[60.25,-167.07],[78.9,-165.17],[81,-165],[81,-108],[-65,-108]]]

function yard(shop){
 const {box,beam,sheet}=shop
 const rim=[...bridgeEdge,...apron]
 for(let j=1;j<rim.length;j++){
   const [x,z]=rim[j-1],[u,v]=rim[j]
   const p=(t,y)=>[x+(u-x)*t,y,z+(v-z)*t]
   const apronWall=j>=bridgeEdge.length
   // The edge of the apron bridges the outbound S-Bahn track.
   const bottom=-1.23
   sheet(p(0,bottom),p(1,bottom),p(1,0),p(0,0),0x777673)
   if(apronWall)beam(p(0,-.21),p(1,-.21),.48,0x938e86)
   const tall=x< -11
   for(const h of tall?[.17,.98,2.54]:[.17,.98])beam(p(0,h),p(1,h),.097,iron)
   const n=Math.ceil(Math.hypot(u-x,v-z)/2.4)
   for(let k=0;k<n;k++){
     if(apronWall&&k%2===0){
       const foot=p(k/n,-8.4)
       if([3,4].every(n=>Math.abs(lines.get(n).axis(foot[2])-foot[0])>2.12))
         beam(foot,p(k/n,0),.44,0x696460)
     }
     beam(p(k/n,0),p(k/n,tall?2.56:1.01),.126,iron)
     for(let l=1;l<10;l++)beam(p((k+l/10)/n,.12),p((k+l/10)/n,tall?2.55:.98),.024,iron)
   }
   if(tall)for(let k=1;k<15;k++)beam(p(0,.16*k),p(1,.16*k),.018,iron)
 }
 for(let i=-9;i<=7;i++){
   const x=5.5*i,z=-135.46-.066*x
   box(x,.07,z,.091,.022,4.77,white)
   if(i%4===0||i===-9)continue
   const a=x+2.55,c=[0x263443,0xb7babe,0x4f5659,0x35373a,0xe2e1da][(i+10)%5]
   parked(shop,a,z,c,i===-4||i===3?2:Math.abs(i)%2)
 }
}

// The flat roof inside the coping steps down into a three-sided well
// against the shed. LGV RoofSurface levels 31.748 and 25.258 m DHHN2016.
function upperRoof(shop){
 const {sheet,beam,box}=shop
 const left=[-22.65,18.58,-116.22],right=[16.09,18.58,-118.86]
 const backL=[-21.18,18.58,-94.79],backR=[17.55,18.58,-97.46]
 const at=(p,h)=>[p[0],h,p[2]]
 const rim=[left,right,backR,[8.66,18.58,-96.84],[7.98,18.58,-107.69],
   [-13.13,18.58,-106.38],[-12.27,18.58,-95.4],backL]
 const roof=0x6a6967
 for(const [a,b,c,d] of [[0,1,4,5],[1,2,3,4],[0,5,6,7]]){
   sheet(...[a,b,c,d].map(i=>at(rim[i],18.28)),roof)
 }
 for(let i=0;i<8;i++){
   const a=rim[i],b=rim[(i+1)%8]
   const h=i>=3&&i<=5?11.79:18.28
   sheet(a,b,at(b,h),at(a,h),0x897e70)
   beam(a,b,.31,0x535152)
 }
 sheet(...rim.slice(3,7).map(p=>at(p,11.79)),0x514f4d)
 box(2.46,12.11,-105.27,.79,.66,3.27,lead)
 // The two flanks have distinct opening widths and slightly different
 // eaves. Entries are the high north corners along the slope in local Z.
 const west=[-117.7,-116.77,-115.32,-114.35,-113.41,-112,-111,-110.07,-108.62,-107.66,
   -106.68,-105.31,-104.33,-103.4,-101.99,-101.02,-100.07,-98.7,-97.69,-96.76]
 const east=[-120.62,-119.62,-118.26,-117.27,-116.3,-114.89,-113.9,-112.93,-111.52,-110.57,
   -109.6,-108.17,-107.26,-106.32,-104.91,-103.91,-102.99,-101.59,-100.65,-99.62]
 for(const [a,b,c,e,u,v,lights] of [
   [left,backL,[-25.64,17.19,-118.77],[-24.01,17.19,-94.59],[-28.08,14.23,-118.71],[-26.4,14.23,-94.43],west],
   [right,backR,[18.71,17.19,-121.76],[20.33,17.19,-97.65],[21.21,14.1,-121.91],[22.73,14.23,-97.81],east]
 ]){
   sheet(a,b,e,c,0x777572)
   sheet(c,e,v,u,copper)
   sheet(u,v,at(v,11.34),at(u,11.34),stone)
   beam(c,e,.12,lead)
   beam(u,v,.17,iron)
   const d=lights===west?-1:1
   const lerp=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x))
   for(let j=1;j<26;j++)beam(lerp(a,b,j/26),lerp(c,e,j/26),.052,lead)
   for(let j=1;j<8;j++){
     const l=lerp(u,v,j/8)
     beam(l,at(l,11.4),.15,trim)
   }
   for(const z of lights){
     const x=d<0?-25.69+.069*(z+117.7):19+.069*(z+120.62)
     const h=d<0?17.14+.002*(z+117.7):17.02-.002*(z+120.62)
     const w=d<0?.86:.73
     const p=(s,t)=>[x+.069*s+d*1.08*t,h-1.32*t,z+s-.074*d*t]
     sheet(p(0,0),p(w,0),p(w,1),p(0,1),0x92a6ac)
     for(const t of [0,1]){
       beam(p(0,t),p(w,t),.085,iron)
       beam(p(w*t,0),p(w*t,1),.093,iron)
     }
   }
 }
}

// Small raised structures on the two service roofs. The low rims
// and rectangular covers follow installation faces of the hall solid.
function wingRoofs({beam,sheet}){
 const at=(p,h)=>[p[0],h,p[1]]
 const covers=[
   [12.58,[[39.94,-99.3],[39.85,-100.85],[38.34,-100.75],[38.44,-99.2]]],
   [13.44,[[54.6,-108.41],[53.35,-108.31],[53.53,-106.24],[54.77,-106.35]]],
   [13.44,[[56.72,-108.59],[55.47,-108.49],[55.65,-106.42],[56.89,-106.52]]],
   [12.13,[[26.53,-119.97],[26.71,-117.14],[28.06,-117.22],[27.87,-120.05]]],
   [12.15,[[-34.4,-115.9],[-34.21,-113.06],[-32.91,-113.15],[-33.10,-115.99]]],
   [13.1,[[-41.91,-110.26],[-41.82,-108.85],[-40.91,-108.91],[-41,-110.32]]]
 ]
 for(const [h,ring] of covers){
   sheet(...ring.map(p=>at(p,h)),0x888888)
   for(let j=0;j<4;j++){
     const a=ring[j],b=ring[(j+1)%4]
     sheet(at(a,11.38),at(b,11.38),at(b,h),at(a,h),lead)
     beam(at(a,h),at(b,h),.066,iron)
   }
 }
 for(const [h,plan] of [
   [11.96,[[-57.47,-103.08],[-44.95,-103.91],[-44.51,-97.84],[-57.01,-97.23]]],
   [11.6,[[41.05,-115.02],[48.87,-115.55],[49.49,-106.65],[41.66,-106.11]]]
 ]){
   for(let i=0;i<4;i++){
     const p=plan[i],q=plan[(i+1)%4]
     sheet(at(p,11.4),at(q,11.4),at(q,h),at(p,h),lead)
     beam(at(p,h),at(q,h),.16,iron)
   }
 }
 beam([33.84,11.73,-121.84],[35.42,11.73,-98.7],.42,0x646363)
}

export function northFront(arc){
 const root=new T.Group()
 root.name='Wandelhalle · north elevation'
 bays.forEach(([a,b],i)=>section(root,'Wandelhalle · high light',a,b,(shop,w)=>highLight(shop,w,1-i)))
 for(const [a,b] of [[[5.4,-124.4],[3.18,-124.28]],[[-10.49,-123.26],[-12.56,-123.16]]])
   section(root,'Wandelhalle · gabled pier',a,b,dormer)
 const shop=workshop('North shed and bridge'),finish=sheetMetal(shop)
 turret(shop,-27.52,-120.87,11.75)
 turret(shop,20.37,-124.01,11.83)
 shed(shop,arc)
 yard(shop)
 upperRoof(shop)
 wingRoofs(shop)
 const {sheet}=shop
 for(const [x,u] of [[-64,-23],[20,60]]){
   const z=t=>-96.246-.0689*t
   sheet([x,11.46,z(x)],[u,11.46,z(u)],[u,11.46,z(u)-21],[x,11.46,z(x)-21],0x77726c)
 }
 finish()
 root.add(shop.finish())
 limestone(root)
 return root
}
