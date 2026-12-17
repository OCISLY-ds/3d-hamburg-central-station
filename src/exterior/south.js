import {dammBanks} from '../plans/suedsteg-plan.js'
import {sheetMetal,face,limestone} from '../core/facade.js'
import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {graphics} from './signs.js'

// LGV DEHHALKAJ0000zKy, street datum. The bridge is skew to the roof
// lantern. Local u runs east along the wall, v south over the roadway.
const width=Math.hypot(74.39,6.32),c=74.39/width,s=6.32/width
const originX=-1.875,originZ=77.53
const southPoint=(u,v)=>[originX+c*u-s*v,originZ+s*u+c*v]
// The far railing diverges slightly from the wall. Extend the straight
// edge of OSM bridge 370466206 to meet the forecourts on either side.
const parapet=u=>35.466-.0135*u
export const southDeck=[[[-64,-1],[64,-1],[64,parapet(64)],[-64,parapet(-64)]].map(([u,v])=>southPoint(u,v))]
const iron=0x34383d,steel=0x51555a,edge=0x717579,black=0x212429
const zinc=0x797977,patina=0x6a8076,stone=0xa59379,white=0xe6e1d8
const copper=[0x554f49,0x645b51,0x59544e,0x6b6053,0x514f4c]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const disc=new T.CircleGeometry(1,8)
const bolt=(shop,x,y,z)=>shop.part(disc,[x,y,z],[.025,.025,1],0x292a2b)

// Sampled outer wall vertices (station X, height above pavement). Keep
// the different shoulder curves on the west and east ends.
const outline=[[-39.07,8],[-39.07,12.88],[-38.68,15.91],[-37.72,17.86],
 [-36.37,19.41],[-34.48,21.25],[-30.73,22.75],[-26.18,24.1],[-22.02,25.14],
 [-16.63,26.35],[-11.06,27.47],[-7.02,28.14],[-4.63,28.44],[-1.8,28.48],
 [.32,28.44],[3.84,27.83],[9.67,26.85],[14.92,25.88],[20.04,24.7],
 [23.1,23.91],[26.94,22.69],[30.55,20.93],[32.11,19.63],[33.7,17.87],
 [34.61,15.9],[35.32,13.3],[35.32,8]].map(([x,y])=>[(x-originX)/c,y,0])
const span=34.55
const inner=outline.map(([x,y])=>[x*span*2/width,8+(y-8)*.89,0])
function top(x){
 // Ignore the vertical ends when interpolating along the arch.
 const i=inner.findIndex(([u],i)=>i>1&&u>=x-.00001)
 const [a,b]=inner[i-1],[d,e]=inner[i]
 return b+(e-b)*(x-a)/(d-a)
}

function arch(shop,arc){
 const {sheet,beam,box}=shop
 const back=Array.from({length:29},(_,i)=>{
   const [x,y]=arc(i-14)
   const z=65-originZ
   return [c*(x-originX)+z*s,y-8,-s*(x-originX)+z*c]
 })
 // Match both polygonal sections at all their original vertices.
 const n=outline.length-1
 const knots=[...new Set([...outline.map((_,i)=>i/n),...back.map((_,i)=>i/28)])].sort((a,b)=>a-b)
 const sample=(pts,t)=>{
   const u=t*(pts.length-1),i=Math.min(Math.floor(u),pts.length-2)
   return mix(pts[i],pts[i+1],u-i)
 }
 for(let i=1;i<knots.length;i++){
   const a=sample(outline,knots[i-1]),b=sample(outline,knots[i])
   const p=sample(back,knots[i-1]),q=sample(back,knots[i])
   const end=(v,t)=>[v[0],v[1],t]
   sheet(a,b,end(b,-1.45),end(a,-1.45),steel)
   sheet(end(a,-1.45),end(b,-1.45),q,p,copper[i%5])
   beam(end(a,-1.45),end(b,-1.45),.12,iron)
   beam(end(a,-1.45),p,.068,iron)
   for(let j=1;j<12;j++)beam(mix(end(a,-1.45),p,j/12),mix(end(b,-1.45),q,j/12),.043,iron)
 }
 for(let i=1;i<=n;i++){
   const a=outline[i-1],b=outline[i],p=inner[i-1],q=inner[i]
   sheet(a,b,q,p,zinc)
   sheet(p,q,[q[0],q[1],-1.6],[p[0],p[1],-1.6],iron)
   for(const [t,col,w] of [[0,patina,.21],[.08,steel,.1],[.91,steel,.085],[1,iron,.15]]){
     beam(mix(a,p,t),mix(b,q,t),w,col,.32)
   }
   const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.3)
   for(let j=0;j<count;j++){
     const l=mix(a,b,j/count),r=mix(p,q,j/count)
     beam(l,r,.068,iron,.17)
   }
 }
 for(const side of [-1,1]){
   const x=side*(width/2+span)/2,w=width/2-span
   // Close the junction between the skew return and the two wing roofs.
   const corner=back[side<0?0:28]
   const u=side*width/2
   sheet([u,8,0],corner,[u+side*.12,7,corner[2]],[u+side*.12,6,0],iron)
   box(x,4,-.78,w,8,1.56,0x646468)
   box(x,4,.02,w-.77,8,.052,zinc)
   for(const d of [-1,1])box(x+d*(w/2-.41),4,.073,.085,8,.16,iron)
   for(let j=1;j<48;j++){
     for(const f of [.07,.94]){
       const [a,y]=mix(side<0?outline[0]:outline[n],side<0?outline[1]:outline[n-1],j/48)
       bolt(shop,a-side*w*f,y,.172)
     }
   }
   for(const d of [-1,1]){
     box(x+d*(w/2-.13),4,.047,.26,8,.23,edge)
     for(let j=1;j<50;j++)bolt(shop,x+d*(w/2-.13),j*.16,.165)
   }
   for(const y of [.26,2.4,4.7,6.8])box(x,y,.06,w,.096,.16,iron)
 }
}

// Hall-facing PHILIPS sign. The letters occupy about 111 × 21 pixels of
// the 368 px glazed span in the view from the Wandelhalle (photo 122850).
function philips({box,part}){
 const scale=2*span/368
 const polygon=points=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 function p(x){
   const shape=new T.Shape()
   shape.moveTo(x,0).lineTo(x,20.6)
   shape.bezierCurveTo(x+10,22,x+16.5,20.8,x+16.5,13.7)
   shape.bezierCurveTo(x+16.5,8,x+12,5.6,x+5.5,6.2)
   shape.lineTo(x+5.5,0)
   const hole=new T.Path()
   hole.moveTo(x+5.5,10.1).bezierCurveTo(x+9,9.7,x+11,10.7,x+11,13.6)
   hole.bezierCurveTo(x+11,16.3,x+9.4,17.4,x+5.5,17)
   shape.holes.push(hole)
   return shape
 }
 const h=polygon([[19.5,0],[19.5,21],[25,21],[25,13],[31,13],[31,21],
   [36.5,21],[36.5,0],[31,0],[31,8],[25,8],[25,0]])
 const i=x=>polygon([[x,0],[x,21],[x+5.5,21],[x+5.5,0]])
 const l=polygon([[52,0],[52,21],[57.5,21],[57.5,4.3],[64.5,4.3],[63.7,0]])
 const s=new T.Shape()
 s.moveTo(110,20.3).lineTo(109.5,16)
 s.bezierCurveTo(106,17.5,102,17.4,102,15.4)
 s.bezierCurveTo(102,12.4,111,13.3,111,6.5)
 s.bezierCurveTo(111,.2,104,-1.4,96.5,.7).lineTo(97,5.2)
 s.bezierCurveTo(101,3.5,105.5,3.6,105.5,5.9)
 s.bezierCurveTo(105.5,9.1,96.5,8.1,96.5,15)
 s.bezierCurveTo(96.5,20.7,103,22.3,110,20.3)

 // Light only the inward faces. The metal backs show through the glass.
 const letters=new T.ExtrudeGeometry([p(0),h,i(41.5),l,i(67),p(77),s],
   {depth:.32,bevelEnabled:false,curveSegments:8})
 const {normal}=letters.attributes,colors=[]
 const blue=new T.Color(0x00b8ed),caseColor=new T.Color(iron)
 for(let j=0;j<normal.count;j++)colors.push(...(normal.getZ(j)>.99?blue:caseColor))
 letters.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 letters.translate(-55.5,-10.5,0).rotateY(Math.PI)
 part(letters,[0,16.1,-1.75],[scale,scale,1],new T.MeshBasicMaterial({vertexColors:true,fog:false}))
 for(const y of [15,17.3])box(0,y,-1.62,110*scale,.09,.26,steel)
}

function screen(shop){
 const {box,beam,pane}=shop
 philips(shop)
 const pitch=2*span/22
 for(let i=0;i<22;i++){
   const x=(i-11)*pitch
   for(let j=0;j<5;j++){
     const a=x+j*pitch/5,b=a+pitch/5,h=top(a)
     pane([a,7.44,-1.48],[b,7.44,-1.48],[b,top(b),-1.48],[a,h,-1.48],.52+.049*Math.sin(i*37+j*3))
     box(a,(7.44+h)/2,-1.43,.042,h-7.44,.084,iron)
   }
   for(let j=0;j<22;j++){
     const y=7.49+j*.91
     // Shorten the top transoms at the curved soffit.
     if(y>=top(x+pitch/2))break
     const heavy=j%3===0
     box(x+pitch/2,y,-1.42,pitch,heavy?.128:.049,.129,iron)
     if(heavy){
       box(x+pitch/2,y+.04,-.66,pitch,.15,.15,steel)
       box(x+pitch/2,y+.37,-.66,pitch,.045,.055,iron)
     }
   }
 }
 for(let i=-11;i<=11;i++){
   const x=i*pitch,h=top(x)
   for(const z of [-1.34,-.39])box(x,(h+7.13)/2,z,.17,h-7.13,.16,steel)
   box(x,(h+7.13)/2,-.29,.21,h-7.13,.065,edge)
   for(let j=0;j<25;j++){
     const y=7.42+j*.78
     if(y>=h)break
     const [a,b]=j%2?[-1.34,-.39]:[-.39,-1.34]
     beam([x,y,a],[x,Math.min(y+.78,h),b],.067,iron)
     if(j%3===0){
       box(x,y,-.86,.18,.1,1.1,steel)
       box(x,y,-.24,.232,.21,.062,steel)
     }
   }
 }
 // Maintenance walkway, mesh guard, suspended floodlights and ladder.
 box(0,7.6,-.32,69,.108,1.72,iron)
 for(let j=0;j<7;j++)box(0,7.62,.525+.051*j,69,.04,.021,steel)
 for(const y of [7.64,8.05,8.55])box(0,y,.84,69,.043,.045,iron)
 for(let i=-44;i<=44;i++){
   const x=i*pitch/4
   box(x,8.08,.84,.042,.97,.05,iron)
   if(i%4===0)beam([x,7.62,.02],[x,8.55,.84],.062,steel)
 }
 for(const x of [-16,-12,6,10,14])for(let i=0;i<5;i++){
   box(x+i*.49,8,-.25,.34,.29,.45,steel)
   box(x+i*.49,8,-.014,.29,.23,.04,0xcac7ad)
 }
 const x=2*pitch
 for(const d of [-.36,.36])box(x+d,16.58,.44,.074,17.87,.083,edge)
 for(let i=0;i<57;i++)box(x,7.77+i*.31,.44,.72,.041,.045,zinc)
 for(let j=0;j<10;j++){
   const y=8.86+j*1.73
   for(const d of [-.36,.36])box(x+d,y,.76,.045,.04,.68,edge)
   box(x,y,1.09,.77,.04,.053,edge)
 }
 for(const d of [-.36,0,.36])box(x+d,16.66,1.09,.039,15.64,.041,edge)
}

function bay(shop,x,w,count,i){
 const {box,part,pane}=shop
 const post=x-w/2
 box(x,3.18,-.56,w,6.36,.62,iron)
 box(x,1.35,-.144,w,2.51,.24,0x514b48)
 box(x,2.78,-.056,w,.39,.2,steel)
 const col=count===2?0xdbc2b8:i%3?0xc0a999:0xbba398
 for(const d of count===2?[0]:[-1,1])for(const y of [.744,1.936]){
   const u=x+d*(w-.24)/4,b=count===2?w-.444:w/2-.229
   box(u,y,-.023,b,1.086,.16,0x887563)
   part(face,[u,y,.065],[b-.039,1.035,1],col)
 }
 box(x,.18,.01,w,.15,.25,0x797267)
 for(const y of [3.27,5.46]){
   box(x,y,-.106,w,.62,.22,0x513f38)
   for(let j=-3;j<=3;j++)box(x,y+j*.087,.02,w,.05,.077,j%3?0x79594b:0x68544d)
 }
 const pitch=(w-.21)/count
 for(let j=0;j<count;j++){
   const u=x+pitch*(j+.5-count/2),r=pitch/2-.118
   box(u,4.36,-.16,pitch-.032,1.58,.31,steel)
   box(u,4.36,.002,2*r+.09,1.353,.04,black)
   pane([u-r,3.73,.027],[u+r,3.73,.027],[u+r,4.99,.027],[u-r,4.99,.027],-1.11-.24*Math.cos(23*i+j*14))
   box(u,3.66,.044,2*r+.12,.068,.14,zinc)
 }
 box(post,3.25,.04,.235,6.32,.206,steel)
 box(post,1.41,.1,.405,2.56,.116,steel)
 for(const d of [-1,1]){
   for(let j=0;j<35;j++)bolt(shop,post+d*(j<14?.126:.066),.234+j*.162,.166)
   for(let j=0;j<w/.176;j++)bolt(shop,post+j*.176,2.78+d*.129,.052)
 }
}

function wing(shop,side){
 const {box,beam,pane,sheet}=shop
 const x=side*47.25,w=19.84
 for(let j=0;j<4;j++){
   const u=side*(width/2+(j+.5)*w/4)
   if(side>0||j!==3)bay(shop,u,w/4,3,side*(15+j))
 }
 if(side<0){
   // Western service entrance interrupts the last run of triple lights.
   box(-54.67,3,-.47,5.04,6,.86,steel)
   box(-55.34,1.4,.015,3.53,2.8,.12,black)
   for(const u of [-56.95,-56.6,-55.34,-54.08,-53.73])box(u,1.44,.115,.071,2.77,.164,zinc)
   for(const y of [.19,2.23,2.8])box(-55.34,y,.16,3.35,.065,.09,zinc)
   pane([-57,.18,.1],[-53.7,.18,.1],[-53.7,2.8,.1],[-57,2.8,.1],-.66)
   box(-55.34,2.94,.39,3.72,.224,1.06,patina)
   box(-52.99,4.37,.037,1.34,1.31,.09,iron)
   pane([-53.57,3.83,.09],[-52.41,3.83,.09],[-52.41,4.91,.09],[-53.57,4.91,.09],-.81)
 }
 // Rolled eaves and standing seams over the glazed ridge.
 // The west return stops at the Südsteg vault. Its roof light belongs
 // on that higher ridge, not on a second roof underneath it.
 const roof=[[.17,6.13],[.12,6.54],[-.18,7.1],[-.78,7.52],[-2.2,7.85]]
 if(side<0)roof.push([-6.31,8.57],[-7.2,8.7])
 else roof.push([-6.74,10.55],[-13.2,7.25],[-15.6,7])
 for(let j=1;j<roof.length;j++){
   const [v,y]=roof[j-1],[u,h]=roof[j]
   const p=(a,z,t)=>[a,t,z]
   for(let k=0;k<32;k++){
     const a=x+w*(k/32-.5),b=a+w/32
     sheet(p(a,v,y),p(b,v,y),p(b,u,h),p(a,u,h),copper[k%5])
     beam(p(a,v,y),p(a,u,h),.052,iron)
   }
   for(const a of [x-w/2,x+w/2])sheet([a,5,v],[a,y,v],[a,h,u],[a,5,u],iron)
 }
 box(x,6.06,-.2,w,.36,.83,iron)
 box(x,6.34,.186,w,.269,.13,0x716b60)
 if(side>0){
   box(x,9.89,-6.74,11.42,1.04,3.54,iron)
   for(const d of [-1,1]){
     const point=(a,t)=>[a,12.36-Math.abs(t)*1.98,-6.74+d*t*1.74]
     pane(point(x-5.7,0),point(x+5.7,0),point(x+5.7,1),point(x-5.7,1),.87)
     for(let i=-8;i<=8;i++)beam(point(x+i*.71,0),point(x+i*.71,1),.078,steel)
     pane(point(x+d*5.7,0),point(x+d*5.7,1),point(x+d*5.7,-1),point(x+d*5.7,0),.69)
   }
   box(x,12.4,-6.74,11.63,.15,.24,iron)
 }
 box(side*37.68,3,.23,.15,6,.17,patina)
 beam([side*37.68,5.96,.23],[side*38,6.34,.23],.147,patina)
}

function returns(shop){
 const {box,part,pane}=shop
 for(const d of [-1,1]){
   const h=d>0?7.65:10.74,w=d>0?8.5:5.86,x=d*(57.06+w/2)
   const courses=d>0?22:31
   box(x,h/2,-3.84,w,h,7.48,0x88765f)
   for(let i=0;i<courses;i++){
     const y=(i+.5)*h/courses
     for(let j=0;j<6;j++){
       const u=x+(j-2.5)*w/6
       const color=(i+j*3)%5?stone:0xb5a184
       box(u,y,-.06,w/6-.017,h/courses-.012,.15,color)
       part(face,[u,y,.019],[w/6-.024,h/courses-.02,1],color)
     }
   }
   box(x,h-.16,.06,w+.1,.33,.31,0xb9a788)
   box(x,h,-3.86,w+.23,.127,8.24,patina)
   const a=x+(d>0?1.26:0),b=d>0?1.06:3.74
   box(a,1.34,.061,b+.22,2.61,.12,0x655f59)
   box(a,1.31,.13,b,2.4,.05,0xb3b4ad)
   box(a,2.11,.16,.41,.42,.045,iron)
   for(let j=0;j<(d>0?5:21);j++){
     const u=a+Math.sin(j*3.94)*b*.39,y=.45+(j%4)*.35
     box(u,y,.19+j*.002,Math.min(.5,b*.2),.28,.006,[0xd6cdac,0x586776,0xd1d68e,white][j%4])
     box(u,y+.023,.195+j*.002,.161,.05,.006,steel)
   }
   if(d<0){
     for(const i of [-1,0,1]){
       const u=x+1.66*i,y=i?7.09:6.68,r=i?.42:.72
       box(u,y,.06,2*r+.32,2*r+.32,.284,0xc0ac8d)
       box(u,y,.21,2*r,2*r,.052,black)
       pane([u-r,y-r,.24],[u+r,y-r,.24],[u+r,y+r,.24],[u-r,y+r,.24],-.81)
     }
     for(let i=0;i<5;i++){
       box(-57.38,8.48+i*.422,.09,.75,.405,.48,stone)
       box(x,9.65+i*.15,.12,w+.035*i,.136,.07*i+.05,stone)
     }
     box(-57.72,5.36,.185,.115,10.7,.126,iron)
     box(x,h+.22,-3.9,w-.41,.42,7.65,0x57534c)
     box(x,h+.59,-3.9,w-1.2,.36,7.08,0x504f4c)
     box(x+.97,h+.94,-2.36,.98,.44,1.05,iron)
     box(x+.97,h+1.24,-2.36,1.18,.18,1.24,patina)
   }
 }
}

function bridge(shop){
 const {box,beam,sheet}=shop,sign=graphics(shop)
 const far=(x,h)=>[x,h,parapet(x)]
 for(const [h,start,color] of [[-.92,-1,0x807d76],[.08,-1,0x807d76],[.134,5,0x99938c]]){
   sheet([-64,h,start],far(-64,h),far(64,h),[64,h,start],color)
 }
 for(const x of [-64,64])sheet([x,-.92,-1],far(x,-.92),far(x,.1),[x,.1,-1],0x807d76)
 sheet(far(-64,-.92),far(64,-.92),far(64,.13),far(-64,.13),0x6a6865)
 // Open the south parapet exactly at each stair. Convert the OSM
 // deck coordinates to the local wall frame, preserving its skew.
 const gaps=dammBanks.map(({x,z,width})=>{
   const u=(x-originX)*c+(z-originZ)*s
   return [u-width/2-.12,u+width/2+.12]
 })
 let start=-64
 for(const [a,b] of [...gaps,[64,64]]){
   for(const h of [.36,.74,1.16])beam(far(start,h),far(a,h),.085,steel)
   for(const u of [start,a])box(u,.62,parapet(u),.09,1.11,.09,iron)
   start=b
 }
 const cycleEdge=u=>parapet(u)-4.21
 for(const dist of [0,2.1])beam([-64,.161,cycleEdge(-64)+dist],
   [64,.161,cycleEdge(64)+dist],.064,white)
 for(let i=-32;i<32;i++){
   box(i*2+1,.116,2.1,1.99,.084,6.2,i%4?0x99938c:0x958f88)
   box(i*2+1,.125,5.08,1.99,.095,.24,0xb5aca0)
   if(!gaps.some(([a,b])=>i*2>a&&i*2<b))box(i*2,.62,parapet(i*2),.076,1.11,.082,iron)
 }
 const cycle=[[-64,7.3],[-60,7.3],[-58,7.12],[-56,6.63],[-54,5.84],[-53,5.15],[-52.6,4.53],[-52.1,4.14],[-51.6,4],[63,4]]
 for(let i=1;i<cycle.length;i++){
   const [x,z]=cycle[i-1],[u,v]=cycle[i]
   sheet([x,.181,2.46],[u,.181,2.46],[u,.181,v],[x,.181,z],0x955853)
   if(x< -51.6)beam([x,.187,z],[u,.187,v],.071,white)
 }
 for(let i=-63;i<=62;i+=2)box(i,.183,i< -54?4.1:2.42,.84,.009,.06,white)
 // Paint bicycle pictograms on the lane.
 for(const x of [-47,-12,21,52]){
   const line=(u,v,a,b)=>beam([x+u,.188,3.23+v],[x+a,.188,3.23+b],.035,white)
   for(const u of [-.48,.48])for(let i=0;i<16;i++){
     const t=i*Math.PI/8,p=t+Math.PI/8
     line(u+.258*Math.cos(t),.13+.258*Math.sin(t),u+.258*Math.cos(p),.13+.258*Math.sin(p))
   }
   line(-.48,.13,-.23,-.27);line(-.23,-.27,0,.13);line(0,.13,-.48,.13)
   line(0,.13,.31,-.23);line(.31,-.23,-.21,-.23);line(.48,.13,.26,-.37)
 }
 box(58.83,5.34,.89,.16,10.6,.19,edge)
 box(58.83,10.63,3.74,.117,.127,5.85,steel)
 box(58.83,10.57,6.68,.64,.14,1.04,zinc)
 for(const x of [41.38,-8.25]){
   box(x,1.52,4.62,.068,2.84,.069,edge)
   sign(x,2.77,4.62,.58,.68,'P',0x20539c,0xffffff,0)
   sign(x,2.25,4.62,.77,.24,'Parkschein',white,iron,0)
 }
 const circle=new T.CircleGeometry(1,32)
 box(42.22,1.52,4.62,.057,2.77,.065,zinc)
 shop.part(circle,[42.22,2.75,4.67],[.318,.318,1],0xb62731)
 shop.part(circle,[42.22,2.75,4.68],[.252,.252,1],0x194887)
 beam([42.06,2.98,4.7],[42.38,2.52,4.7],.069,0xb62731,.018)
 sign(42.22,2.25,4.62,.67,.205,'auf dem Seitenstreifen',white,iron,0)
 box(-7.81,1.06,4.54,.48,1.83,.41,0x203965)
 box(-7.81,1.51,4.76,.39,.39,.054,black)
 box(-7.81,1.51,4.8,.26,.138,.04,0xa3b999)
 box(-7.17,.63,4.53,.61,.96,.53,0xb62b30)
 box(-7.17,.99,4.53,.63,.142,.54,iron)
}

// Abstract paint marks on the bridge.
// Use a shared material per stroke pattern so the walk mesh can batch them.
function paint(shop){
 if(typeof document==='undefined')return
 const plane=new T.PlaneGeometry()
 const inks=['#93404b','#dcd5c9','#273e8c','#685365','#588774','#af7335']
 inks.forEach((ink,i)=>{
   const canvas=document.createElement('canvas')
   canvas.width=256;canvas.height=112
   const ctx=canvas.getContext('2d')
   ctx.strokeStyle=ink
   ctx.globalAlpha=.83
   ctx.lineWidth=i===2?10:4
   ctx.lineJoin='round'
   ctx.beginPath()
   for(let j=0;j<4;j++){
     const x=12+j*53,y=51+Math.sin(j*25+i*6)*11
     ctx.moveTo(x,y+21)
     ctx.bezierCurveTo(x+37,8,x+48,5+(i*j%3)*17,x+23,87)
     ctx.lineTo(x+15+i*4,y)
     ctx.quadraticCurveTo(x-23,14,x+70,104-i*8)
     ctx.lineTo(x+53,y-20)
   }
   ctx.moveTo(6,87);ctx.lineTo(244,73);ctx.lineTo(201,93)
   ctx.stroke()
   const map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.72,depthWrite:false})
   function mark(x,y,z,w,h){
     const m=new T.Mesh(plane,mat)
     m.scale.set(w,h,1);m.position.set(x,y,z)
     shop.root.add(m)
   }
   for(let j=-11;j<11;j++){
     const x=j*span/11
     if(i===2&&j%3)mark(x,1.66,.183,.39,.78)
     if((j+11)%7===i)mark(x+1.49+(j%3)*.249,1.91,.083,1.36+(j%3)*.213,.73)
     if(i===1&&j%2)mark(x+.7,2.77,.066,.72,.24)
   }
   if(i===2){
     for(let j=1;j<=3;j++)mark(width/2+j*4.96,1.68,.183,.41,.88)
     mark(62.57,.79,.217,.85,.82)
   }
   if(i===3||i===1)mark(i===3?-49.84:-44.86,1.97,.086,1.88,.8)
 })
}

export function southFront(arc){
 const shop=workshop('Steintordamm · south arch and bridge')
 const finishMetal=sheetMetal(shop)
 arch(shop,arc)
 screen(shop)
 for(let i=0;i<22;i++)bay(shop,(i-10.5)*span/11,span/11,2,i)
 for(const side of [-1,1])wing(shop,side)
 shop.box(0,6.58,-.67,span*2,1.83,1.54,0x544e49)
 for(let j=-55;j<=55;j++)shop.box(j*.625,6.61,.12,.038,1.74,.096,iron)
 for(const h of [5.81,7.44])shop.box(0,h,.14,69,.114,.21,edge)
 returns(shop)
 bridge(shop)
 paint(shop)
 finishMetal()
 const root=shop.finish()
 limestone(root)
 root.rotation.y=-Math.atan2(s,c)
 root.position.set(originX,0,originZ)
 return root
}
