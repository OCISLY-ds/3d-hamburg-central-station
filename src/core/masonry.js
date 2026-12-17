import * as T from 'three'
import {workshop} from './workshop.js'
import {sheetMetal,face} from './facade.js'

const stone=0xae987a,trim=0xb9a588,ochre=0x93806a,cream=0xe0d5c1,iron=0x36393c
const bronze=0x60534a,black=0x212429,pi=Math.PI
const up=new T.Vector3(0,1,0),yaw=a=>new T.Quaternion().setFromAxisAngle(up,a)
const round=new T.CircleGeometry(1,40)
export {section,masonry,sash,arcade,cap,clock}

// Place a flat workshop on a chord of the façade, sharing its exact ends.
function section(root,name,[a,b],[u,v],draw){
 const shop=workshop(name),finish=sheetMetal(shop)
 const w=Math.hypot(u-a,v-b)
 draw(shop,w)
 finish()
 const g=shop.finish()
 g.position.set((a+u)/2,0,(b+v)/2)
 g.rotation.y=-Math.atan2(v-b,u-a)
 root.add(g)
}

// Rusticated courses with alternating vertical joints. Keep the texture
// on instanced front faces and use solid returns at the reveals.
function masonry(shop,x,y,z,w,h,d=.54){
 const {part,box}=shop
 box(x,y+h/2,z-d/2-.021,w,h,d,ochre)
 const rows=Math.ceil(h/.39),step=h/rows,count=Math.ceil(w/1.26),width=w/count
 for(let j=0;j<rows;j++){
   for(let i=0;i<count+(j%2);i++){
     const a=Math.max(0,i-(j%2)/2),b=Math.min(count,i+1-(j%2)/2)
     const color=new T.Color(stone).multiplyScalar(1.06+.19*Math.sin((i+27*j+x)*81))
     part(face,[x+width*((a+b)/2-count/2),y+(j+.5)*step,z],
       [width*(b-a)-.013,step-.012,1],color)
   }
 }
}
function sash({box,pane},x,y,z,w,h,light=true){
 const col=light?0xd4cfc1:iron
 box(x,y,z+.016,w+.21,h+.22,.094,ochre)
 box(x,y,z+.084,w+.05,h+.05,.083,black)
 pane([x-w/2,y-h/2,z+.132],[x+w/2,y-h/2,z+.132],[x+w/2,y+h/2,z+.132],[x-w/2,y+h/2,z+.132],-.52)
 for(let i=-2;i<=2;i++)box(x+i*w/4,y,z+.16,i%2?.025:.063,h,.055,col)
 for(const d of [-.5,0,.19,.5])box(x,y+h*d,z+.162,w,.053,.058,col)
 box(x,y-h/2-.064,z+.161,w+.28,.125,.23,trim)
 box(x,y+h/2+.094,z+.109,w+.32,.172,.252,trim)
}

// Semicircular shop windows, including solid spandrels above the arches.
function arcade(shop,x,z,w,top,r,spring,light=false,open=false){
 const {box,beam,sheet,pane}=shop,col=light?cream:iron
 const pier=w/2-r
 for(const d of [-1,1]){
   masonry(shop,x+d*(r+pier/2),0,z,pier,top)
   box(x+d*(r+.09),spring/2,z+.024,.18,spring,.18,trim)
 }
 const point=(i,radius,depth)=>[x-radius*Math.cos(i*pi/18),spring+radius*.8*Math.sin(i*pi/18),z+depth]
 for(let j=0;j<18;j++){
   const a=point(j,r,0),b=point(j+1,r,0)
   sheet(a,b,[b[0],top,z],[a[0],top,z],stone)
   sheet(a,b,point(j+1,r,-.54),point(j,r,-.54),ochre)
   beam(point(j,r+.086,.026),point(j+1,r+.086,.026),.18,j%4?trim:stone,.185)
   if(!open){
     const u=point(j,r,-.14),v=point(j+1,r,-.14)
     pane([u[0],spring,z-.14],[v[0],spring,z-.14],v,u,-.72)
     if(j%3===0)beam([u[0],spring,z-.078],point(j,r,-.078),.063,col)
   }
 }
 box(x,spring+.8*r+.076,z+.105,.266,.32,.2,cream)
 if(open)return
 box(x,spring/2,z-.39,2*r,spring,.14,black)
 pane([x-r,0,z-.14],[x+r,0,z-.14],[x+r,spring,z-.14],[x-r,spring,z-.14],-.69)
 for(let i=-2;i<=2;i++)box(x+i*r*.48,spring/2,z-.073,.092,spring,.116,col)
 for(const y of [.22,1.22,spring])box(x,y,z-.076,2*r,.118,.123,col)
 if(!light)box(x,.42,z-.128,2*r,.51,.1,iron)
}

// Tapered bands with clipped corners. Sections are height, half-width,
// half-depth and corner cut, in the local coordinates of each building.
function cap(shop,x,z,levels,color){
 const ring=([y,a,b=a,k=a*.29])=>[[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k],[-a+k,-b],[a-k,-b],[a,-b+k]].map(([u,v])=>[x+u,y,z+v])
 let a=ring(levels[0])
 for(let i=1;i<levels.length;i++){
   const b=ring(levels[i])
   for(let j=0;j<8;j++){
     const n=(j+1)%8
     shop.sheet(a[j],a[n],b[n],b[j],color)
     shop.beam(a[j],b[j],.047,iron)
     if(i===1||i===levels.length-1)shop.beam(a[j],a[n],.068,bronze)
   }
   a=b
 }
 for(let i=1;i<7;i++)shop.sheet(a[0],a[i],a[i+1],a[0],color)
}

function clock(shop,x,y,z,r,angle=0){
 const {part,beam}=shop,rot=yaw(angle)
 const p=(u,v,t)=>[x+u*Math.cos(angle)+t*Math.sin(angle),y+v,z-u*Math.sin(angle)+t*Math.cos(angle)]
 const dial=(d,t,col)=>part(round,p(0,0,t),[r*d,r*d,1],col,rot)
 dial(1.09,.025,iron);dial(1,.044,0xe3decc)
 for(let i=0;i<60;i++){
   const a=i*pi/30
   const tick=d=>p(Math.sin(a)*r*d,Math.cos(a)*r*d,.054)
   beam(tick(.95),tick(i%5?.91:.79),r*(i%5?.012:.031),iron)
 }
 for(const [a,d] of [[-.91,.54],[1.04,.78]])beam(p(0,0,.086),p(Math.sin(a)*r*d,Math.cos(a)*r*d,.086),r*.062,iron)
 dial(.071,.113,bronze)
}

// Both belfries have a square dial stage, a stepped shoulder and a slim
// lantern. Retain the distinct changes of slope in the two LGV roof rings.
export function clockCrown(shop,x,z,east){
 const {box,beam}=shop
 const rings=east?
   [[24.39,3.98],[24.58,3.86],[25.29,3.61],[26.42,3.56],[28.44,3.29],
    [28.7,3.19],[32.15,3.19],[32.38,3.32],[33.28,2.93],[34.52,2.4],[35.53,1.57],
    [36.88,1.57],[37.01,1.43],[38,1.43],[38.57,.91],[41.81,.91],[42.3,.62],[44.55,.62],[44.98,.036]]:
   [[24.39,3.75],[26.53,3.65],[28.33,3.22],[32,3.22],[32.18,3.44],[32.94,2.93],
    [34.7,2.41],[35.38,1.8],[37.03,1.73],[38.6,1.06],[41.75,.91],[42.17,.54],[44.45,.54],[44.96,.043]]
 cap(shop,x,z,rings,0x444147)
 const base=east?28.7:28.33,top=east?32.15:32
 for(const y of [26.4,base,top,35.42,37.05,41.8]){
   const w=y>40?1.96:y>36?3.53:y>33?3.8:6.84
   box(x,y,z,w,.16,w,iron)
 }
 for(const a of [0,pi/2,pi,-pi/2]){
   const p=(u,v,d)=>[x+u*Math.cos(a)+d*Math.sin(a),v,z-u*Math.sin(a)+d*Math.cos(a)]
   clock(shop,x+3.25*Math.sin(a),(top+base)/2,z+3.25*Math.cos(a),1.54,a)
   for(let j=-3;j<=3;j++)beam(p(j*.51,top+.23,3.36),p(j*.26,35.4,1.82),.065,iron)
   for(let j=-4;j<=4;j++)beam(p(j*.59,26.55,3.58),p(j*.56,base-.12,3.3),.076,bronze)
   for(const d of [-.45,0,.45])beam(p(d,38.85,.997),p(d,41.33,.943),.193,black)
   for(let j=-11;j<=11;j++)beam(p(j*.299,24.48,3.83),p(j*.299,25.23,3.83),.045,iron)
   beam(p(-3.46,25.25,3.83),p(3.46,25.25,3.83),.091,iron)
 }
}
