import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {graphics} from './signs.js'
import {southEdge} from '../plans/suedsteg-plan.js'

// LGV DEHHALKAJ0000zCm and DEHHALKAJ00059c8 in the shared station frame.
// Within the tower's own grid +X points out to the crossing, +Z to the
// flower kiosk. Heights are relative to the local, flattened street level.
export const towerFrame={x:75.58,z:56.48,angle:-Math.asin(.0662),radius:11.2,halfFace:6.65}
const pi=Math.PI,up=new T.Vector3(0,1,0)
const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,16)
const ball=new T.SphereGeometry(1,16,10)
const concrete=0xb2ab9e,light=0xc4bcad,shadow=0x6e6c65,iron=0x333e49,rim=0x52606c
const dark=0x202832,steel=0x869092,white=0xf2eee3,blue=0x153366,red=0xc32928
const rotate=a=>new T.Quaternion().setFromAxisAngle(up,a)
const post=(shop,x,y,z,r,h,c)=>shop.part(cylinder,[x,y,z],[r,h,r],c)
const lamp=(shop,x,y,z,r)=>shop.part(ball,[x,y,z],[r,r*.9,r],0xfffaea)
const {radius:r,halfFace:w}=towerFrame

// Make a closed band, including the inclined soffit under the cantilever.
// Top and bottom rings share the same 45-degree corner cuts.
function band(shop,a,b,bottom,c,d,top,color){
 const ring=(x,z)=>[[x,z],[z,x],[-z,x],[-x,z],[-x,-z],[-z,-x],[z,-x],[x,-z]]
 const verts=[...ring(a,b).map(([x,z])=>[x,bottom,z]),...ring(c,d).map(([x,z])=>[x,top,z])]
 const faces=[]
 for(let i=0;i<8;i++){
   const j=(i+1)%8
   faces.push(i,j,i+8,j,j+8,i+8)
   if(i>0&&i<7)faces.push(0,i+1,i,8,i+8,j+8)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(faces.reverse().flatMap(i=>verts[i]),3))
 geometry.computeVertexNormals()
 shop.part(geometry,[0,0,0],[1,1,1],color)
}

function precast(){
 // A real opening, with radiused upper corners and a deeper head recess.
 const outline=new T.Shape()
 outline.moveTo(-.5,0);outline.lineTo(.5,0);outline.lineTo(.5,1);outline.lineTo(-.5,1);outline.closePath()
 const hole=new T.Path()
 hole.moveTo(-.426,.245);hole.lineTo(-.426,.832)
 hole.quadraticCurveTo(-.426,.88,-.303,.88)
 hole.lineTo(.303,.88);hole.quadraticCurveTo(.426,.88,.426,.832)
 hole.lineTo(.426,.245);hole.closePath()
 outline.holes.push(hole)
 return new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:4})
}

function tower(shop){
 const {part,box,pane,beam}=shop,frame=precast()
 const base=6.9,level=3.63,top=base+5*level
 band(shop,r-1.42,w-.59,5.08,r,w,base,0x848078)
 band(shop,r-.22,w-.09,base,r-.22,w-.09,top,0x444648)
 band(shop,r,w,top,r,w,25.32,concrete)
 band(shop,r,w,25.32,9.55,5.96,26.86,0x7d807c)
 band(shop,9.55,5.96,26.86,9.55,5.96,26.95,0xbab5a8)
 band(shop,8.99,5.72,26.96,8.99,5.72,26.99,0x545c5c)
 band(shop,5.67,2.4,26.99,5.67,2.4,28.11,0x858984)
 band(shop,5.79,2.43,28.11,5.79,2.43,28.36,0x545c5c)
 // Recessed upper plant room, ventilation grilles and a slim aerial.
 box(.5,29,0,5.1,1.3,4.2,shadow)
 for(let j=0;j<7;j++)box(.5,28.45+.18*j,0,5.25,.075,4.32,iron)
 box(.5,29.72,0,5.38,.2,4.5,steel)
 post(shop,2,29.1,-1.7,.046,2.2,steel)
 for(let k=0;k<8;k++){
   const a=k*pi/4,s=Math.sin(a),c=Math.cos(a),q=rotate(a)
   const broad=k%2===0,dist=broad?r:(r+w)/Math.SQRT2
   const span=broad?w*2:(r-w)*Math.SQRT2
   const p=(u,y,v=0)=>[s*(dist+v)+c*u,y,c*(dist+v)-s*u]
   const panel=(u,y,v,width,h,d,col)=>part(cube,p(u,y,v),[width,h,d],col,q)
   const width=broad?(span-1.6)/9:span/5
   const offsets=broad?[-4,-3,-2,-1,0,1,2,3,4]:[-2,-1,0,1,2]
   for(const i of offsets){
     const u=i*width+(broad&&Math.abs(i)>2?Math.sign(i)*.8:0)
     for(let j=0;j<5;j++){
       const y=base+j*level
       const v=Math.sin(47*i+17*j+k*11)
       const col=new T.Color(0x9e9a94).lerp(new T.Color(light),.55+.18*v)
       part(frame,p(u,y+.018,-.214),[width-.028,level-.035,.242],col,q)
       panel(u,y+2,-.188,width*.927,2.59,.055,v>.65?0x4d565f:v<-.53?0x29343e:0x374554)
       panel(u,y+3.065,-.113,width*.85,.235,.093,dark)
       panel(u,y+.9,-.055,width*.865,.052,.21,steel)
       // Occasional closed blinds, behind the reflected sky.
       if(v>.83)for(let l=-4;l<=4;l++)panel(u+l*width*.09,y+1.94,-.136,.069,2,.027,0x93908a)
       const glass=(t,h)=>p(u+t*width,y+h,-.104)
       pane(glass(-.433,.93),glass(.433,.93),glass(.433,3.04),glass(-.433,3.04),-.83-.21*v)
     }
     beam(p(u,base,.012),p(u*.89,5.12,-1.42),.023,shadow)
   }
   if(!broad)continue
   for(const side of [-1,1]){
     const u=side*(width*2.5+.4)
     panel(u,(top+base)/2,-.04,.8,top-base,.14,shadow)
     post(shop,...p(u,(top+5.1)/2,-.035),.325,top-5.1,concrete)
     for(let j=0;j<=5;j++)post(shop,...p(u,base+level*j,-.035),.33,.038,shadow)
     // Base supports straddle the existing S-Bahn wells and the path to U Süd.
     const foot=k===2&&side===1?u+.96:k===6?side*5.7:u
     post(shop,...p(foot,2.65,-.4),.37,5.26,concrete)
     post(shop,...p(foot,.38,-.4),.413,.65,shadow)
     post(shop,...p(foot,5.06,-.4),.47,.26,steel)
     beam(p(foot,4.85,-.4),p(u,6.65,-.08),.315,concrete,.315,cylinder)
   }
 }
}

// The canopy is an array of shallow folded glass roofs. A triangular valley
// truss runs down each grid line. The crossing side has a frosted fascia.
function arcade(shop,sign){
 const {box,beam,pane,part}=shop
 const levels=[-10.88,-3.55,3.6,10.81]
 function bay(x0,x1,z0,z1,axis,front=false){
   const south=axis==='z'
   const span=south?x1-x0:z1-z0,run=south?z1-z0:x1-x0
   const at=(u,h,t)=>south?[x0+u,h,z0+t]:[x0+t,h,z0+u]
   const n=Math.round(span/1.76)*2
   for(let j=0;j<n;j++){
     const a=span*j/n,b=span*(j+1)/n,y=j%2?3.77:2.99,h=j%2?2.99:3.77
     const A=at(a,y,0),B=at(b,h,0),C=at(b,h,run),D=at(a,y,run)
     pane(A,B,C,D,.94+.06*(j%3))
     beam(A,D,.066,rim)
     for(let t=0;t<=4;t++)beam(at(a,y,t*run/4),at(b,h,t*run/4),t%4?.04:.079,iron)
     if(front){
       box(x1+.073,3.39,z0+(a+b)/2,.084,.79,b-a,0xc9d5d3)
       box(x1+.13,3.37,z0+a,.079,.99,.058,iron)
     }
   }
   for(const t of [0,run]){
     for(const y of [2.83,3,3.82])beam(at(0,y,t),at(span,y,t),.107,iron)
     if(front&&t===run)continue
     for(let i=0;i<n;i++)beam(at(i*span/n,i%2?3.8:3,t),at((i+1)*span/n,i%2?3:3.8,t),.108,iron)
   }
   if(front){
     for(const y of [2.91,3.83])box(x1+.115,y,(z0+z1)/2,.13,.088,span,rim)
     for(const z of [z0,z1]){
       for(const side of [-1,1])beam([x1+.14,2.95,z+side*.31],[x1+.14,3.8,z-side*.31],.084,iron)
       box(x1+.13,2.9,z,.29,.12,.79,iron)
     }
   }
   for(const u of [0,span]){
     for(const d of [-.21,.21])beam(at(u+d,3.78,0),at(u+d,3.78,run),.083,iron)
     beam(at(u,2.88,0),at(u,2.88,run),.21,iron)
     for(let j=0;j<=5;j++){
       const t=run*j/5
       for(const d of [-.21,.21])beam(at(u,2.95,t),at(u+d,3.78,t),.067,rim)
       beam(at(u-.21,3.78,t),at(u+.21,3.78,t),.071,iron)
     }
   }
   // A narrow carrier below the folds ties the lamps to both valleys.
   beam(at(0,2.9,run-.29),at(span,2.9,run-.29),.092,iron)
   for(let j=1;j<=3;j++){
     const [x,,z]=at(span*j/4,2.78,run-.29)
     post(shop,x,2.74,z,.095,.32,steel)
     post(shop,x,2.57,z,.085,.025,white)
   }
 }
 const north=[-9.28,-3.61,3.6,10.88]
 for(let i=0;i<3;i++){
   bay(11.2,18.05,levels[i],levels[i+1],'x')
   bay(18.05,23.7,levels[i],levels[i+1],'x',true)
   bay(north[i],north[i+1],-18,-11.18,'z')
   bay(north[i],north[i+1],11.18,18,'z')
   if(i<2)bay(north[i],north[i+1],18,25.25,'z')
 }
 // Clipped southeast corner above the curved kiosk.
 for(const [a,b,c,d] of [[3.6,10.88,18,25.25],[10.88,18.05,10.81,18]]){
   for(let j=0;j<8;j++){
     const at=i=>[a+(b-a)*i/8,i%2?3.77:3,c+(d-c)*(1-i/8)]
     const A=at(j),B=at(j+1),C=[A[0],A[1],c],D=[B[0],B[1],c]
     pane(C,A,B,D,.94)
     beam(A,C,.074,iron);beam(A,B,.086,iron)
   }
   for(const h of [2.88,3.81])beam([a,h,d],[b,h,c],.148,iron)
 }
 // The folded bays meet only at the two eastern corners. Mirroring
 // these gussets west left glass triangles projecting into open air
 // over the stairs. Frame all three edges between the actual girders.
 for(const side of [-1,1]){
   const A=[w,3,side*11.18],B=[11.2,3,side*w]
   const C=[11.2,3,side*11.18]
   pane(A,B,C,C)
   for(const [a,b] of [[A,B],[B,C],[C,A]])beam(a,b,.112,iron)
 }
 function column(x,z,logo){
   box(x,.21,z,.64,.42,.64,shadow)
   box(x,.44,z,.52,.08,.52,dark)
   box(x,1.62,z,.24,2.41,.24,iron)
   for(const s of [-1,1]){
     box(x+s*.132,1.62,z,.055,2.4,.32,rim)
     for(const [dx,dz] of [[s,0],[0,s]]){
       if(!(x>23&&dx>0||z< -17&&dz<0||z>25&&dz>0))
         beam([x,2.26,z],[x+dx*.52,2.89,z+dz*.52],.104,iron)
       beam([x+dx*.12,.91,z+dz*.12],[x+dx*.244,.47,z+dz*.244],.075,iron)
     }
   }
   for(const h of [.49,1.25,2.33,2.79])box(x,h,z,.375,.047,.375,rim)
   if(logo){
     box(x,2.15,z,.445,.339,.445,white)
     for(const angle of [0,pi/2,pi,-pi/2]){
       const s=Math.sin(angle),c=Math.cos(angle)
       part(cube,[x+.218*s,2.15,z+.218*c],[.324,.226,.03],red,rotate(angle))
       sign(x+.194*s,2.15,z+.194*c,.279,.182,'DB',white,red,angle)
     }
   }
 }
 for(const z of levels){
   column(23.7,z,true)
   if(z!==-3.55)column(18.05,z,false)
 }
 for(const x of north){
   column(x,-18,true)
   column(x,x>4?18:25.25,false)
 }
 for(const x of [-9.28,3.6])column(x,18,true)
}

// Low rounded florist seen from the last three approaches. The small
// curved ground polygon in the arcade object locates the outside railing.
function florist(shop){
 const {part,beam,pane}=shop
 const cx=82.73,cz=71.55,R=4.08
 const at=(a,h,r)=>[cx+r*Math.sin(a),h,cz+r*Math.cos(a)]
 const yellow=0xf5c54e
 post(shop,cx,.74,cz,R,1.48,0x405253)
 post(shop,cx,2.4,cz,R,.22,rim)
 post(shop,cx,2.95,cz,R-.95,.12,rim)
 for(let j=0;j<20;j++){
   const a=j*pi/10,b=a+pi/10,t=(a+b)/2
   const slice=(y,r,h,d,color)=>part(cube,at(t,y,r),[r*.319,h,d],color,rotate(t))
   slice(1.47,R-.41,1.83,.18,0x254244)
   slice(.82,R,.63,.1,0x6a807f)
   slice(.54,R,.13,.14,rim)
   slice(2.16,R,.076,.085,yellow)
   slice(1.19,R,.05,.11,steel)
   beam(at(a,.31,R),at(a,2.44,R),.088,rim)
   pane(at(a,1.1,R),at(b,1.1,R),at(b,2.35,R),at(a,2.35,R),.36)
   pane(at(a,2.43,R+.16),at(b,2.43,R+.16),at(b,3.01,R-.93),at(a,3.01,R-.93),.48)
   beam(at(a,2.43,R+.16),at(a,3.04,R-.93),.07,rim)
 }
 for(let j=-7;j<13;j++){
   const a=j*pi/20,b=(j+1)*pi/20
   const t=(a+b)/2
   part(cube,at(t,.358,4.76),[.76,.56,.42],0x948979,rotate(t))
   for(const [h,r,d,col] of [[.64,4.76,.1,shadow],[.91,4.76,.047,steel],[1.35,4.76,.067,steel]]){
     beam(at(a,h,r),at(b,h,r),d,col)
   }
   for(let i=0;i<4;i++)beam(at(a+i*pi/80,.68,4.76),at(a+i*pi/80,1.35,4.76),.022,steel)
 }
}

// Roof against the last two east vaults, LGV DEHHALKAJ0000zKy.
// The eaves meet the chamfered tower on its west side. Only the upper
// part follows the roof outline. On DB EG the frontage stops short,
// leaving the passage around the tower to the stairs for 1/2.
function platformReturn(shop){
 const {box,beam,part}=shop
 const ring=[[58.08,42.54],[66.35,43.07],[66.92,43.73],[66.65,47.54],
   [64.84,49.12],[63.95,62.39],[65.48,64.12],[56.55,66.1],[57.12,58.29]]
 const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))
 const cornice=new T.ExtrudeGeometry(shape,{depth:3.38,bevelEnabled:false}).rotateX(-pi/2)
 part(cornice,[0,4.04,0],[1,1,1],shadow)
 for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
   beam([x,7.53,z],[u,7.53,v],.24,rim)
 }
 box(60.66,2.03,52.3,7.05,4.06,17.4,iron)
 const lip=southEdge(57)
 box(57.16,2.09,(43.6+lip)/2,.72,4.18,lip-43.6,concrete)
 box(57.3,1.98,lip-.13,1.19,3.96,.28,iron)
 for(let i=0;i<5;i++){
   const x=57.85+1.41*i
   box(x,1.63,61.06,1.33,2.71,.14,0x40525b)
   box(x,1.11,61.14,1.33,.056,.055,steel)
   box(x+.67,1.6,61.14,.065,2.79,.084,rim)
   box(x,2.96,61.14,1.33,.08,.08,steel)
   box(x,3.21,61.16,1.27,.065,.09,0xffebc3)
 }
 for(let i=0;i<11;i++){
   const z=44.4+i*1.58
   box(64.25,1.63,z,.14,2.71,1.49,0x415766)
   box(64.33,1.11,z,.05,.056,1.49,steel)
   box(64.33,1.6,z+.74,.083,2.79,.065,rim)
   box(64.34,3.21,z,.08,.065,1.42,0xffebc3)
 }
}

function lowerHall(shop,sign){
 const {box,beam,pane}=shop
 // The upper floors cantilever over the public passage. Keep the existing
 // paired stair mouths clear on both sides of the Südsteg axis.
 box(75.5,4.92,56.5,18.5,.34,18.6,shadow)
 for(let x=66;x<86;x+=2){
   box(x,4.69,56,1.98,.14,18.1,0x756f65)
   for(const z of [49,55,61])box(x,4.56,z,.14,.074,2.73,0xffe6af)
 }
 for(const [x,z,n] of [[77.6,47.06,5],[81,64.42,4]]){
   box(x,2.38,z,n*1.65,4.76,.32,0x68594e)
   for(let i=0;i<n;i++){
     const u=x+(i-(n-1)/2)*1.65
     box(u,1.61,z,1.52,3,.44,0x384343)
     box(u,2.95,z,1.58,.13,.48,0xe6b270)
     box(u,1.45,z,.05,2.7,.52,iron)
     box(u,.31,z,1.52,.42,.53,steel)
   }
 }
 for(const [z,d] of [[49.45,3.17],[61.5,4.7]]){
   box(84.61,2.34,z,.65,4.65,d,0x786357)
   for(let j=0;j<3;j++){
     const u=z+(j-1)*d/3
     box(84.97,1.56,u,.11,2.94,d/3-.16,0x3c4748)
     box(85.04,2.83,u,.14,.115,d/3-.12,0xecc88a)
     box(85.05,.5,u,.1,.76,d/3-.16,shadow)
     box(85.04,1.65,u,.1,.06,d/3-.12,steel)
   }
 }
 for(const x of [65.5,79,84.6]){
   box(x,4,55,.21,.65,14.4,iron)
   for(let j=0;j<9;j++){
     const z=48.2+1.6*j
     pane([x,3.54,z],[x,4.67,z],[x,4.67,z+1.55],[x,3.54,z+1.55],.32)
   }
 }
 sign(85.2,3.23,54.89,6.65,.57,'↑  Südsteg     Gleis 1 – 14')
 sign(85.21,3.23,58.56,.65,.57,'S',0x008455)
 sign(85.21,3.23,51.12,.84,.57,'DB',white,red)
 sign(83.94,3.09,53.35,4.68,.56,'Hauptbahnhof Süd   ↑',blue,white,-pi/2)
 for(const z of [51.97,55.25])beam([84,3.36,z],[84,4.68,z],.05,rim)
 sign(75.58,2.58,67.37,3.76,.48,'S   1 · 2   ↑',0x087552,white,0)
 sign(78.13,2.58,67.37,1.29,.48,'U  →',blue,white,0)
 box(76,4.27,67.34,4.64,.12,.15,iron)
 for(const x of [74.18,77.57]){
   box(x,3.56,67.34,.055,1.54,.055,iron)
   beam([x,4.27,67.34],[x,4.98,65.1],.093,iron)
 }
 // Suspended light boxes above the east U-Bahn entrance.
 for(const [x,z,text,bg,ink] of [[93.4,56.82,'U',0x134981,white],[93.4,57.59,'U1',white,blue],[93.4,58.37,'U3',0xf3cb26,dark],[98.1,56.9,'↘',white,blue]]){
   box(x,2.56,z,.66,.68,.71,iron)
   for(const angle of [0,pi/2,-pi/2])sign(x+.301*Math.sin(angle),2.56,z+.32*Math.cos(angle),.57,.54,text,bg,ink,angle)
   box(x,3.08,z,.055,.43,.055,iron)
 }
 // Crossbars terminate on the two trusses beside the U-Bahn stairs.
 for(const x of [93.4,98.1])box(x,3.26,58,.091,.092,7.44,iron)
 // Protect the outside of the existing descending opening, open at x=90.
 for(const z of [51.78,56.86]){
   box(93.87,.33,z,7.76,.56,.28,0x948a7b)
   for(const h of [.65,1,1.32])box(93.87,h,z,7.76,.056,.067,steel)
   for(let i=0;i<=12;i++)box(90+i*.64,.96,z,.045,.78,.046,steel)
 }
 box(97.73,.34,54.32,.27,.54,5.25,0x948a7b)
 for(const h of [.66,1.32])box(97.73,h,54.32,.06,.062,5.25,steel)
 for(let i=0;i<=8;i++)box(97.73,.96,51.8+i*.63,.045,.78,.045,steel)
}

function plaza(shop,sign,walk){
 const {box,part,beam}=shop
 if(!walk){
   // Only the paving spans the ticket hall. A solid to rail level
   // would close the U1/U3 stairs and the S-Bahn underpass below.
   box(102.5,-.19,44.94,27,.56,13.88,0xb7afa2)
   box(102.5,-.19,77.38,27,.56,41.24,0xb7afa2)
   box(89.46,-.19,54.32,.92,.56,4.88,0xb7afa2)
   box(106.91,-.19,54.32,18.18,.56,4.88,0xb7afa2)
 }
 // Alternating stone and small dark pavers. Stop at all existing shafts.
 for(let x=60;x<110;x+=2)for(let z=39;z<91;z+=2){
   if(x<77&&z<80||x>=89&&x<=98&&z>=51&&z<=57)continue
   const path=(x%8===0||z%8===1)
   const lightness=.94+.055*Math.sin(x*11+z*13)
   const col=new T.Color(path?0x918c84:0xaca59a).multiplyScalar(lightness)
   box(x,.064,z,1.988,.099,1.988,col)
   if(path&&x>85&&z<80)for(const d of [-.5,0,.5]){
     box(x+d,.115,z,.011,.004,1.98,shadow)
     box(x,.115,z+d,1.98,.004,.011,shadow)
   }
 }
 for(const [z,d] of [[50.89,1.77],[57.44,1.11]])box(94,.064,z,9.94,.1,d,0x99958a)
 box(89.45,.065,54.32,.9,.097,5.08,0x99958a)
 box(98.39,.065,54.32,1.16,.097,5.08,0x99958a)
 for(let i=0;i<5;i++)box(106,.123,49.12+.065*i,6.3,.014,.042,white)
 for(let i=0;i<7;i++)box(112.5,.097,48+i*.96,.54,.016,.54,white)
 for(const [x,z] of [[101.5,62.9],[102,70],[97.5,77.7],[82,83.5],[71,85.5],[62,83.57]]){
   post(shop,x,1.62,z,.069,3.22,steel)
   post(shop,x,.53,z,.103,.98,shadow)
   lamp(shop,x,3.24,z,.254)
 }
 for(const [x,z] of [[103,48.5],[91.8,85.4]]){
   post(shop,x,1.96,z,.093,3.88,steel)
   box(x,2.68,z,.49,1.04,.45,0x32423b)
   for(const s of [-1,1]){
     const col=s===1?0xd13f34:0x1d3c34
     for(const a of [0,pi/2]){
       const q=rotate(a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi/2))
       part(cylinder,[x+.26*Math.sin(a),2.68+s*.238,z+.26*Math.cos(a)],[.169,.067,.169],col,q)
       part(cube,[x+.35*Math.sin(a),2.88+s*.238,z+.35*Math.cos(a)],[.43,.04,.32],iron,rotate(a))
     }
   }
   box(x,1.24,z,.23,.31,.25,0xb7a058)
 }
 for(const [x,z] of [[85.7,41.1],[87.4,77.6],[100.75,64],[64.38,83.5]]){
   box(x,.61,z,.58,1.08,.54,red)
   box(x,.96,z,.59,.19,.56,dark)
   box(x,1.12,z,.62,.15,.57,red)
 }
 // Dark street cabinet and steel bollards on the south approach.
 box(74.8,1.29,84.6,3.94,2.51,1.74,0x4d5b62)
 box(74.8,2.61,84.6,4.07,.19,1.87,iron)
 for(let i=-1;i<=1;i++){
   box(74.8+i*1.25,1.21,85.5,1.22,2.06,.08,0x566873)
   box(74.8+i*1.25,2.09,85.56,1.09,.24,.05,dark)
   box(75.31+i*1.25,1.26,85.56,.04,.16,.07,steel)
 }
 for(const x of [60.2,62.2,72.3,78.6,80.8]){
   post(shop,x,.53,87.46,.089,.88,steel)
   post(shop,x,.93,87.46,.098,.1,iron)
 }
 // Advertising column by the taxi lane.
 post(shop,96,2.23,40.5,.84,4.37,0x9ba4a7)
 for(let j=0;j<12;j++){
   const a=j*pi/6
   for(let i=0;i<4;i++){
     const col=[0x305384,0xc59567,0x853a3f,0x407371,0xddc99d][(j+2*i)%5]
     const panel=(h,r,w,d,c)=>part(cube,[96+r*Math.sin(a),h,40.5+r*Math.cos(a)],[w,d,.04],c,rotate(a))
     panel(.76+.96*i,.826,.44,.92,col)
     panel(1.03+.96*i,.85,.39,.09,white)
     panel(.89+.96*i,.85,.32,.042,white)
   }
 }
 post(shop,96,4.31,40.5,.91,.33,blue)
 sign(96.86,4.31,40.5,1.09,.22,'Kultur in Hamburg')
 // Directional sign and a short pedestrian rail beside the taxi lane.
 sign(99.1,2.25,36.85,.69,.32,'TAXI',blue,white,pi*.78)
 post(shop,99.1,1.23,36.85,.048,2.45,steel)
 const plate=rotate(pi*.78).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi/2))
 part(cylinder,[99.1,2.79,36.85],[.35,.055,.35],red,plate)
 part(cylinder,[99.134,2.79,36.81],[.284,.026,.284],blue,plate)
 for(const s of [-1,1])beam([99.19-s*.16,3,36.77-s*.135],[99.19+s*.16,2.58,36.77+s*.135],.052,red)
 for(let j=0;j<7;j++){
   const z=62.3+j*2
   post(shop,109.53,.5,z,.037,.81,rim)
   if(j<6)box(109.53,.89,z+1,.069,.069,2,rim)
 }
 for(const x of [90,93.1,95.3,97.1])bike(shop,x,69.65+.54*(x-90))
 for(const x of [80,83.5])bike(shop,x,80.3)
 for(let j=0;j<5;j++){
   const z=64.7+j*1.51
   beam([97,.12,z],[97,.84,z],.053,steel)
   beam([97,.84,z],[97,.84,z+1.02],.053,steel)
   beam([97,.84,z+1.02],[97,.12,z+1.02],.053,steel)
 }
}
const tyre=new T.TorusGeometry(.343,.029,5,23)
export function bike(shop,x,z){
 const {part,beam}=shop
 const a=x*.81,c=Math.cos(a),s=Math.sin(a)
 const p=(u,y,v=0)=>[x+c*u+s*v,y+.12,z-s*u+c*v]
 for(const u of [-.55,.55]){
   part(tyre,p(u,.36),[1,1,1],dark,rotate(a))
   for(let i=0;i<6;i++)beam(p(u,.36),p(u+.32*Math.cos(i*pi/3),.36+.32*Math.sin(i*pi/3)),.008,steel)
 }
 const pts=[p(-.55,.36),p(-.17,.87),p(0,.35),p(.39,.84),p(.55,.36)]
 for(const [i,j] of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4]])beam(pts[i],pts[j],.041,x%2?blue:rim)
 beam(pts[3],p(.39,1.04),.037,steel)
 beam(p(.39,1.04,-.24),p(.39,1.04,.24),.03,steel)
 beam(p(-.28,.9),p(-.07,.9),.088,dark)
}

// Trees on the approach to Steintorplatz.
function streetBackdrop(shop){
 const {part,beam}=shop
 const tree=new T.DodecahedronGeometry(1,0)
 for(const [x,z,r] of [[123,66,4],[126,78,5],[131,85,5.3],[125,95,5],[106,121,5],[94,128,5.7],[73,131,5.1],[62,123,4.7]]){
   post(shop,x,3.8,z,.23,7.6,0x645346)
   for(let j=0;j<11;j++){
     const a=j*2.39,b=r*Math.sqrt(j/10)
     const end=[x+b*Math.cos(a),8.9-1.6*j/10+Math.sin(j*19),z+b*Math.sin(a)]
     beam([x,3.9,z],end,.105,0x665c4a,.105,cylinder)
     part(tree,end,[r*.57,r*.43,r*.6],[0x51653e,0x657a43,0x778452,0x4a653e][j%4])
   }
 }
}

export function southeast(walk){
 const structure=workshop('Steindamm · octagonal tower and folded glass arcade')
 tower(structure)
 arcade(structure,graphics(structure))
 const site=workshop('Steindamm · street, U-Bahn and florist')
 const sign=graphics(site)
 platformReturn(site)
 lowerHall(site,sign)
 florist(site)
 plaza(site,sign,walk)
 if(walk)streetBackdrop(site)
 const building=structure.finish()
 building.rotation.y=towerFrame.angle
 building.position.set(towerFrame.x,0,towerFrame.z)
 const group=site.finish()
 group.add(building)
 return group
}
