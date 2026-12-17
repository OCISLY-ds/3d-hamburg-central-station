import {tunnelBank} from './platform-plan.js'
import {clock} from './masonry.js'
import {ridgeLengths} from './lod3-frame.js'
import * as T from 'three'
import {glazedVaults} from './northeast.js'
import {workshop} from './workshop.js'

// Looking west from Kirchenallee, south is on the left. All heights here are
// above street level. The first bay is registered to the existing S1/2 deck.
const centre=-56,pitch=150/9,bays=8,start=centre-pitch/2
export const eastEnd=start+bays*pitch
export const eastBays=Array.from({length:bays+1},(_,i)=>start+i*pitch)
const iron=0x32383b,edge=0x535c5b,bronze=0x6a645b,stone=0xaf9e85,cream=0xc6b7a0
const dark=0x23282c,blue=0x183059,red=0xb9302e,white=0xe6e1d6
const rod=new T.CylinderGeometry(1,1,1,16),globe=new T.SphereGeometry(1,12,8)
const pi=Math.PI
const cyl=(shop,x,y,z,r,h,c)=>shop.part(rod,[x,y,z],[r,h,r],c)

// Face signs toward the street. Text is drawn locally, including the small
// advertising panels, so the model needs no image files or remote assets.
export function graphics({root,part}){
 const cube=new T.BoxGeometry()
 const materials=new Map()
 return (x,y,z,w,h,text,bg=blue,fg=0xffffff,angle=pi/2)=>{
   part(cube,[x,y,z],[w,h,.09],bg,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle))
   if(typeof document==='undefined')return
   const key=[text,w,h,bg,fg].join('/')
   if(!materials.has(key)){
     const canvas=document.createElement('canvas')
     canvas.height=128;canvas.width=Math.ceil(128*w/h)
     const g=canvas.getContext('2d')
     g.fillStyle='#'+new T.Color(bg).getHexString()
     g.fillRect(0,0,canvas.width,128)
     g.fillStyle='#'+new T.Color(fg).getHexString()
     g.font='bold 92px Arial, sans-serif'
     g.textAlign='center';g.textBaseline='middle'
     g.fillText(text,canvas.width/2,69,canvas.width*.9)
     const map=new T.CanvasTexture(canvas)
     map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
     materials.set(key,new T.MeshBasicMaterial({map}))
   }
   const m=new T.Mesh(new T.PlaneGeometry(w,h),materials.get(key))
   m.position.set(x+.063*Math.sin(angle),y,z+.063*Math.cos(angle));m.rotation.y=angle;root.add(m)
 }
}

// High iron windows follow the pointed section of the transverse roofs.
// Use the same profile to terminate every glazing bar at the archivolt.
const half=[[0,13.25],[2.25,12.42],[4.3,11.55],[5.83,10.69],[6.88,9.78],[7.54,8.8],[7.88,7.77],[8.02,6.6]]
function height(u){
 u=Math.abs(u)
 const i=half.findIndex(([v])=>v>=u)
 if(i===0)return half[0][1]
 const [a,b]=half[i-1],[c,d]=half[i]
 return b+(d-b)*(u-a)/(c-a)
}
function wing(shop){
 const {box,beam,pane}=shop
 for(let k=0;k<bays;k++){
   const z=centre+pitch*k,base=k>0&&k<6?1.58:4.15
   // Paired frames inside each vaulted bay are visible through the glazing.
   for(const x of [44,52]){
     for(const side of [-1,1]){
       const q=(i,drop)=>[x,half[i][1]-drop,z+half[i][0]*side]
       for(let j=1;j<half.length;j++){
         beam(q(j-1,.21),q(j,.21),.16,iron)
         beam(q(j-1,1),q(j,1),.18,iron)
         beam(q(j-1,j%2?1:.21),q(j,j%2?.21:1),.088,edge)
       }
     }
     box(x,5.64,z,.19,.21,16.3,iron)
     box(x,6.12,z,.14,.12,16.3,iron)
     for(let j=-8;j<8;j++)beam([x,5.64+(j%2?.48:0),z+j],[x,5.64+(j%2?0:.48),z+j+1],.063,edge)
   }
   if(k&&k<6){
     box(57.34,base/2,z,1.15,base,pitch,stone)
     box(57.38,base,z,1.28,.17,pitch,cream)
     for(let j=0;j<4;j++)box(57.93,.36+j*.29,z,.04,.025,pitch,bronze)
   }
   for(const side of [-1,1]){
     for(let j=1;j<half.length;j++){
       const [u,h]=half[j-1],[v,t]=half[j]
       const a=(x,y=0)=>[x,h+y,z+side*u],b=(x,y=0)=>[x,t+y,z+side*v]
       // Folded roof sheets, raised seams and layered trim around the gable.
       beam(a(45.75,.39),b(45.75,.39),24.5,0x514f50,.22)
       for(const x of [37,43,49,55,57.94])beam(a(x,.52),b(x,.52),.091,edge,.077)
       beam(a(57.65),b(57.65),.9,0x474444,.65)
       for(const dy of [-.32,.16,.42])beam(a(58.14,dy),b(58.14,dy),.18,dy===.16?bronze:dark,.102)
       beam(a(57.94,-.57),b(57.94,-.57),.22,iron,.12)
       if(j===1){
         beam(a(46,1.12),b(46,.52),13,0x97a4a4,.1)
         for(let x=39.5;x<=52.5;x++)beam(a(x,1.2),b(x,.59),.075,iron,.064)
         for(const x of [39.5,52.5])beam(a(x,.43),b(x,.43),.12,edge,1.02)
       }
     }
   }
   for(let j=-12;j<=12;j++){
     const u=j*.65,h=height(u)-.42
     box(57.71,(base+h)/2,z+u,.14,h-base,j%4?.049:.14,iron)
     if(j===12)break
     const h2=height(u+.65)-.42
     pane([57.6,base,z+u],[57.6,h,z+u],[57.6,h2,z+u+.65],[57.6,base,z+u+.65],.22+.045*Math.sin(j*39+k))
   }
   for(let y=base+.92;y<12.62;y+=.92){
     let u=8
     while(u>0&&height(u)<y+.45)u-=.05
     if(u>0)box(57.74,y,z,.134,.043,2*u,iron)
   }
   for(const u of [-5.2,0,5.2]){
     const h=height(u)-.48
     box(57.84,(base+h)/2,z+u,.16,h-base,.088,edge)
     for(let y=base+.37;y<h;y+=1.84)box(57.88,y,z+u,.19,.12,.19,bronze)
   }
   box(46,14.48,z,13.1,.12,.16,edge)
   box(46,7.02,z+pitch/2,22,.45,1.32,edge)
   box(46,6.57,z+pitch/2,22,.64,.85,iron)
   // Carry the tie down to the platform edge, or to the deck where
   // it crosses the concourse. Never stop halfway above the train.
   const v=z+pitch/2,foot=v>=60||v< -32?0:.96-8
   box(foot===0?51.55:56.2,(6.57+foot)/2,v,.36,6.57-foot,.44,iron)
 }
 // The final two bays run past the open Südsteg entrance.
 for(const [z,d] of [[40.1,8.88],[68,2]]){
   box(57,2.1,z,1.56,4.2,d,stone)
   for(let j=1;j<d;j+=1.36)box(57.83,1.92,z-d/2+j,.13,2.79,1.12,0x35464b)
 }
 box(57.48,4.11,52.3,1.24,.34,33.3,bronze)
 // Stone return beside the southern passage.
 box(56.75,4.68,72.1,5.9,9.36,6.6,stone)
 box(57.64,-3.85,72.1,4.15,7.72,6.6,bronze)
 for(let j=0;j<23;j++){
   const h=.21+j*.404
   for(let i=0;i<6;i++)box(59.73,h,69.35+i*1.1,.12,.394,1.076,(i+2*j)%5?0x998770:0xa0927e)
   box(56.8,h,75.44,6,.39,.11,j%3?stone:0x9d8e78)
 }
 box(56.78,9.41,72.13,6.34,.29,6.98,bronze)
 for(let k=0;k<=bays;k++){
   const z=start+k*pitch
   box(57.25,3.54,z,1.45,7.08,1.12,stone)
   for(let j=0;j<20;j++)box(58,.175+j*.35,z,.12,.338,1.1,j%3?stone:0x9e8d77)
   for(const y of [.5,6.45,6.8,7.02])box(57.36,y,z,1.62,.16,1.45,y>6.5?bronze:cream)
 }
}

// Flat returns, each with a luminous fascia, a sloping glass top and paired
// diagonals. The long southern section shelters the S-Bahn stair opening.
function arcade(shop,x0,x1,z0,z1,count){
 const {box,beam,pane,part}=shop
 const span=(z1-z0)/count
 for(let i=0;i<count;i++){
   const a=z0+i*span,b=a+span
   pane([x0,4.93,a],[x1,4.33,a],[x1,4.33,b],[x0,4.93,b],1.07)
   box(x1,3.93,(a+b)/2,.12,.91,span,0xc0cfcb)
   for(const x of [x0,x1]){
     box(x,3.47,(a+b)/2,.2,.17,span,iron)
     box(x,x===x0?4.95:4.41,(a+b)/2,.15,.11,span,edge)
     box(x,3.95,a,.17,1,.072,iron)
   }
   beam([x0,4.95,a],[x1,4.39,a],.078,iron)
   if(i%4)continue
   for(let j=0;j<6;j++){
     const u=x0+(x1-x0)*j/6,v=x0+(x1-x0)*(j+1)/6
     for(const s of [-1,1])beam([u,4+s*.52,a],[v,4-s*.52,a],.082,iron)
   }
   box((x0+x1)/2,3.44,a,x1-x0,.18,.18,iron)
   if(i===0)continue
   const x=x1-.4
   box(x,1.78,a,.22,3.5,.22,iron)
   box(x,.34,a,.53,.6,.53,bronze)
   for(const s of [-1,1]){
     beam([x,2.77,a],[x,3.47,a+s*.87],.096,iron)
     part(globe,[x,2.98,a+s*.69],[.22,.22,.22],0xfff6df)
   }
 }
}
export function eastPortal(){
 const shop=workshop('Kirchenallee · lower S-Bahn entrance')
 const {box,pane,beam}=shop,sign=graphics(shop)
 // Recessed link beside the existing turret, crossing the Nordsteg aisle.
 box(48,9.15,-69.84,24,.5,11.02,bronze)
 beam([46.6,13.18,-75.5],[46.6,9.31,-64.25],25.6,0x514f50,.25)
 for(let j=0;j<12;j++){
   const z=-75.5+(j+.5)*.9375,h=3.78*(1-(j+.5)/12)
   box(59.27,9.27+h/2,z,.17,h,.93,0x525a5a)
   box(59.38,9.27+h/2,z-.45,.11,h,.08,iron)
 }
 beam([59.44,13.23,-75.5],[59.44,9.36,-64.26],.24,iron,.21)
 // The smaller porch opens straight into a glazed shopping aisle.
 // Keep the low soffit only at the door, clear of the vaulted crossing.
 box(56.48,3.61,centre,3.04,.47,8.05,iron)
 for(const z of [-59.5,-56,-52.5])box(56.48,3.35,z,1.7,.06,.22,0xffddb4)
 // The small clock divides the blue header over the lower doorway.
 sign(58.41,3.88,centre+1.94,3.62,.65,'Hamburg Hbf   S',blue)
 sign(58.41,3.88,centre-1.94,3.62,.65,'↑  Wandelhalle',blue)
 box(58.42,3.88,centre,.14,.67,.67,cream)
 clock(shop,58.51,3.88,centre,.27,pi/2)
 sign(54.9,3.72,centre,6.6,.56,'Kirchenallee   ↑       S   1 · 2   →',blue,0xffffff,-pi/2)
 for(const y of [4.1,7.7,8.91])box(59.3,y,-69.8,1.2,.43,11.2,stone)
 for(let j=0;j<12;j++){
   const z=-75.3+j*.92
   box(59.72,6.43,z,.18,4.7,.1,iron)
   pane([59.6,4.2,z],[59.6,9,z],[59.6,9,z+.92],[59.6,4.2,z+.92],.29)
 }
 for(const z of [-62,-50]){
   box(57.5,2.1,z,1.1,4.2,4,iron)
   for(let i=-1;i<=1;i++)box(58.1,1.95,z+1.24*i,.11,3.68,1.12,0x485656)
 }
 box(57.8,3.93,centre,1.1,.54,16,iron)
 for(const z of [-59.8,-52.2])box(58.3,1.78,z,.72,3.55,.6,bronze)
 glazedVaults(shop,{centre,x0:58,length:ridgeLengths.east,bay:10.6,rise:4.38,spans:14,columns:[2,8,13]})
 arcade(shop,58.4,64,-75.5,-61.3,12)
 arcade(shop,58,66.4,-50.7,-33.5,12)
 arcade(shop,66.4,73.85,-49.75,-38.5,8)
 sign(66.9,3.18,-56.9,4.9,.61,'↑  Hauptbahnhof')
 sign(66.92,3.18,-54.14,.63,.61,'S',0x008453)
 sign(66.92,3.18,-59.82,.93,.61,'DB',0xffffff,0xc51d22)
 for(const z of [-60,-52])sign(61,3.05,z,2.3,.52,'Wandelhalle  ↑',0xe8a635,dark)
 // IMG_8320 faces south. The direct stair and the westward turn
 // share a header over the landing, separate from the street signs.
 box(70,3.15,-53.25,4.52,.92,.16,iron)
 for(const u of [68.32,71.68])box(u,3.88,-53.25,.056,.73,.056,iron)
 sign(71.11,3.15,-53.37,2.16,.74,'↓  S  1 · 2',blue,white,pi)
 sign(68.89,3.15,-53.37,2.16,.74,'S  3 · 4  →',blue,white,pi)
 sign(70,3.15,-53.13,4.38,.74,'↑  Kirchenallee',blue,white,0)
 box(70,.035,-53.45,3.95,.025,.27,cream)
 for(const dz of [-1.6,1.6])box(66.9,4.12,-56.9+dz,.052,1.32,.052,iron)
 // Wrap only the outside and top of the lift. The walk model supplies
 // the car, its guides and the north-facing entry gap below the lintel.
 const {lift:x,z}=tunnelBank,r=1.19
 for(const s of [-1,1]){
   const u=z+s*r
   box(x+r,3,u,.155,6,.16,iron)
   box(x-r,4.26,u,.155,3.48,.16,iron)
   const low=2.54
   pane([x-r,low,u],[x+r,low,u],[x+r,6,u],[x-r,6,u],.54)
   beam([x-r,2.55,u],[x+r,6,u],.08,edge)
   for(const y of [2.54,4.57,5.92])box(x,y,u,r*2,.115,.11,iron)
 }
 for(let j=-2;j<=2;j++)box(x+r,3,z+j*r/2,.12,6,.068,edge)
 for(let j=0;j<=6;j++)box(x+r,.16+j*.96,z,.15,.092,r*2,edge)
 pane([x+r,0,z-r],[x+r,6,z-r],[x+r,6,z+r],[x+r,0,z+r],.58)
 box(x,6,z,2.55,.13,2.55,iron)
 return shop.finish()
}

// A small repeating strip of illustrated food posters fills the boarded
// shop windows. Only the colours and layout are taken from the photographs.
function posters(){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=256
 const g=canvas.getContext('2d')
 function disk(x,y,r,c){
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill()
 }
 const paper='#f4ead3',ink='#213c55'
 for(let i=0;i<8;i++){
   g.save();g.translate(i*128,0)
   g.fillStyle=['#a75549','#497989',paper,'#315981','#cc7356','#d6c9ac','#c1635b','#386886'][i]
   g.fillRect(0,0,128,256)
   const light=i===2||i===5
   g.fillStyle=light?ink:paper;g.font='bold 17px sans-serif';g.textAlign='center'
   g.fillText(['MOIN!','KAFFEE','PAUSE','GUTEN','HAMBURG','GENUSS','MOIN!','KAFFEE'][i],64,36,116)
   if(i===3)g.fillText('APPETIT',64,56)
   g.fillRect(39,233,50,3)
   if(i%3===0){
     g.translate(i===0?36:89,i===0?126:169)
     disk(0,0,72,paper);disk(0,0,61,'#bf873f')
     for(let j=0;j<20;j++){
       const r=16+j%5*9
       disk(Math.sin(j*2.39)*r,Math.cos(j*2.39)*r,10,['#9d3e2d','#f1cd7b','#829452'][j%3])
     }
   }else if(i%3===1){
     disk(65,125,55,paper);disk(65,125,43,'#703e2d')
     disk(65,125,35,'#c38d53');disk(65,125,19,paper)
     g.fillStyle=paper;g.fillRect(104,118,20,13)
   }else{
     g.translate(64,134);g.rotate(-.35)
     for(let j=0;j<4;j++){
       g.fillStyle=['#dea55f','#7d9d4b','#a6462c','#e7b770'][j]
       g.beginPath();g.roundRect(-51,-42+21*j,102,22,10);g.fill()
     }
   }
   g.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map})
}

function retail(shop,sign){
 const {box,part,pane}=shop
 const cube=new T.BoxGeometry()
 // Continuous projecting ribbon ending in a pair of cut-back facets.
 const corners=[[62,-47.6],[62,-18],[61.3,-16.15],[59.7,-14.85],[57.5,-14.5]]
 const ads=posters()
 let index=0
 for(let j=1;j<corners.length;j++){
   const [x,z]=corners[j-1],[u,v]=corners[j],dx=u-x,dz=v-z
   const len=Math.hypot(dx,dz),n=Math.round(len/1.26),step=len/n
   const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(dx,dz))
   const pos=(d,y,t)=>[x+(dx*t+dz*d)/len,y,z+(dz*t-dx*d)/len]
   const panel=(d,y,t,w,h,l,c,r=rot)=>part(cube,pos(d,y,t),[w,h,l],c,r)
   panel(-.43,1.51,len/2,.27,3.02,len,iron)
   panel(0,3.24,len/2,.5,.75,len+.08,bronze)
   panel(0,6.99,len/2,.5,.59,len+.1,stone)
   panel(-.03,7.63,len/2,.2,.96,len+.1,cream,
     rot.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.59)))
   for(let i=0;i<n;i++,index++){
     const a=i*step,b=a+step,t=(a+b)/2
     panel(-.15,5.13,t,.11,3.35,step,index%5?0x47483f:dark)
     pane(pos(.02,3.54,a),pos(.02,6.68,a),pos(.02,6.68,b),pos(.02,3.54,b),.21+.086*Math.cos(index*14))
     panel(.14,5.14,a,.23,3.15,.095,stone)
     panel(.12,4.52,t,.12,.08,step,stone)
     panel(.21,3.26,a,.09,.75,.027,bronze)
     panel(-.16,1.53,a,.18,2.95,.067,dark)
     if(index<8){
       panel(-.24,1.52,t,.07,2.57,step-.07,0x405052)
       panel(-.17,.92,t,.09,.055,step-.07,bronze)
       panel(-.18,2.32,t,.1,.047,step-.07,bronze)
       if(index%2===0)panel(-.14,1.24,t+.45,.15,.46,.04,cream)
     }else if(ads){
       const g=new T.PlaneGeometry(step-.07,2.57)
       const uv=g.attributes.uv
       for(let v=0;v<uv.count;v++)uv.setX(v,(index%8+uv.getX(v))/8)
       const ad=new T.Mesh(g,ads)
       ad.position.fromArray(pos(-.19,1.52,t))
       ad.quaternion.copy(rot);ad.rotateY(pi/2)
       shop.root.add(ad)
     }
   }
 }
 const lid=new T.Shape()
 lid.moveTo(57.4,47.6)
 for(const [x,z] of corners)lid.lineTo(x-.24,-z)
 lid.lineTo(57.4,14.55)
 lid.closePath()
 const roof=new T.Mesh(new T.ShapeGeometry(lid),new T.MeshStandardMaterial({color:bronze,side:T.DoubleSide}))
 roof.rotation.x=-pi/2;roof.position.y=8;roof.receiveShadow=true;shop.root.add(roof)
 box(59.55,3.37,-47.55,4.6,6.7,.16,edge)
 box(59.3,1.53,-14.88,2.7,2.94,.18,edge)
 box(62.03,2.64,-44.3,.09,.74,3.15,dark)
 sign(62,2.63,-41.84,.77,.77,'S',0x008453)
 box(59.17,1.94,3,2.9,3.88,16,0x697878)
 for(let z=-4;z<=10;z+=2)box(60.66,1.62,z,.13,2.76,1.82,0x384950)
 sign(60.71,3.52,3,10,.88,'POLIZEI    ·    Sicherheitswache')
}

function plaza(shop,sign,walk){
 const {box,part}=shop
 // The street slab already has the S-Bahn cutouts. Pave beyond their bounds.
 if(!walk)box(102.5,-4,-12,27,8,100,0xaba69e)
 box(99.5,.04,-12,33,.14,100,0x74716e)
 for(let x=76;x<83;x+=2)for(let z=-61;z<38;z+=2){
   if(x<=80&&z>=-41&&z<=-33)continue
   box(x,.07,z,1.99,.1,1.99,(x+z)%4===1?0xaa9f8f:0xa69d91)
 }
 for(const x of [90,95.3,100.6]){
   box(x,.122,-15,.095,.013,87,white)
   for(let j=0;j<=32;j++)box(x+2.65,.122,-58.5+j*2.7,5.3,.014,.078,white)
 }
 for(const z of [-64,-43,-27,-7,14,26]){
   cyl(shop,81,1.62,z,.049,3.24,edge)
   sign(81.05,2.94,z,.75,.81,'P',0x18448f)
   sign(81.05,2.33,z,.77,.32,z===14?'♿':'Parkschein',white,dark)
   for(const d of [1.1,2.75,4.4]){
     cyl(shop,81,.44,z+d,.087,.76,iron)
     cyl(shop,81,.74,z+d,.09,.05,stone)
   }
   if(z===14||z===-27)continue
   box(79.4,.74,z,.62,1.25,.62,red)
   box(79.72,1.11,z,.035,.23,.47,dark)
 }
 for(const z of [-61,-49,-39,-17]){
   const x=82.7
   cyl(shop,x,4.24,z,.061,8.48,white)
   part(globe,[x,8.52,z],[.084,.11,.084],bronze)
   // A narrow strip of cloth with a folded hem and a street-facing emblem.
   const hamburg=z===-49
   const cloth=new T.PlaneGeometry(1,1,16,24)
   const {position,uv}=cloth.attributes
   for(let j=0;j<position.count;j++){
     const u=uv.getX(j),v=1-uv.getY(j)
     const fold=.1*Math.sin(u*9+v*5)*u
     position.setXYZ(j,x+fold,8.36-.61*u-2.85*v+.12*Math.sin(6*u)*v,
       z+u*(1.12-.25*v)+.45*v*v)
   }
   cloth.computeVertexNormals()
   const flag=new T.Mesh(cloth,new T.MeshStandardMaterial({color:hamburg?red:0xe67830,side:T.DoubleSide}))
   flag.castShadow=true;shop.root.add(flag)
   if(hamburg){
     for(let j=0;j<3;j++)box(x+.101,6.85,z+.41+.17*j,.02,j===1?.54:.38,.11,white)
     box(x+.103,6.68,z+.58,.02,.15,.51,white)
   }else{
     for(let j=0;j<3;j++)box(x+.106,6.85-j*.13,z+.58,.024,.075,.53-j*.11,white)
   }
 }
 for(const z of [-38,-30,-16,-11,23]){
   cyl(shop,74,1.55,z,.059,3,bronze)
   part(globe,[74,3.15,z],[.26,.26,.26],0xfffae7)
 }
 cyl(shop,77,2.26,-22,.81,4.4,0x646363)
 for(const y of [.34,4.46])cyl(shop,77,y,-22,.91,.46,edge)
 sign(77.8,2.37,-22,1.05,3.33,'',0xe8dbc4)
 sign(77.88,3.65,-22,.9,.29,'Hamburg',0xe8dbc4,iron)
 for(let i=0;i<7;i++)box(77.9,1.22+i*.23,-22,.03,.19,.78,colorsPoster[i])
 // Parking machine on its own island, with a matching street sign.
 box(87,.145,-2,7.88,.045,2.12,0xa69d91)
 cyl(shop,86,2.6,-2,.047,1.4,edge)
 sign(86.05,3.01,-2,.81,.29,'AUTOMAT',0x18448f)
 sign(86.05,2.69,-2,.81,.37,'Parkschein',white,dark)
 box(86,1,-2,.54,1.93,.62,blue)
 box(86,1.91,-2,.57,.17,.64,red)
 box(86.32,1.01,-2,.08,.38,.42,dark)
 box(86.369,1.05,-2,.018,.12,.29,0x8cb59a)
 box(86,2.02,-2,.68,.12,.74,iron)
 sign(86.32,1.63,-2,.5,.37,'P')
 sign(86.32,1.18,-2,.53,.19,'Parkschein',dark)
}
const colorsPoster=[0x243b51,0x3e5768,0x386975,0x659798,0xb7b898,0xe3aa64,0xd97748]

export function eastFront(walk){
 const shop=workshop('Kirchenallee · eastern elevation')
 const sign=graphics(shop)
 wing(shop)
 retail(shop,sign)
 plaza(shop,sign,walk)
 return shop.finish()
}

// Temporary features seen in the last two frames. Kept separate so that
// hiding the site restores a clear view of the windows and their bases.
export function eastWorks(){
 const shop=workshop('Kirchenallee · construction site')
 const {box,beam,part}=shop
 function fence(x,z,u,v){
   const n=Math.ceil(Math.hypot(x-u,z-v)/3.3)
   const p=(t,h)=>[x+(u-x)*t/n,h,z+(v-z)*t/n]
   for(let i=0;i<=n;i++){
     beam(p(i,.13),p(i,2.08),.049,0x8c9191)
     box(...p(i,.19),.62,.17,.22,bronze)
   }
   for(const y of [.36,.84,1.32,1.8,2.05])beam(p(0,y),p(n,y),.027,0x909394)
   for(let i=0;i<n*12;i++)beam(p(i/12,.36),p(i/12,2.05),.012,0x969896)
 }
 fence(63,-9,77,-9);fence(77,-9,77,6);fence(77,6,80,8)
 fence(80,8,80,17);fence(80,17,75,17);fence(71,24,63,24)
 function container(x,y,z,siteOffice=false){
   const color=siteOffice?0xb5b7b2:0x225488
   box(x,y+1.32,z,2.55,2.56,6,color)
   if(!siteOffice){
     for(const side of [-1,1]){
       for(let j=-1;j<2;j++)box(x+1.34,y+1.32,z+side*2.26+j*.26,.08,2.38,.038,0x96a6a6)
       for(let j=0;j<4;j++)box(x+1.39,y+.37+j*.57,z+side*2.47,.05,.06,.36,edge)
     }
     box(x+1.319,y+1.87,z-1.42,.022,.18,.32,0xc3a352)
     for(const h of [2.28,2.14,2])box(x+1.319,y+h,z+1.26,.02,.034,.63,white)
   }
   for(let j=-14;j<=14;j++)box(x+1.28,y+1.33,z+j*.2,.069,2.42,.09,siteOffice?0xbabbb9:0x346799)
   for(const h of [.14,2.57])box(x,y+h,z,2.72,.13,6.17,siteOffice?0x787d81:blue)
   for(const s of [-1,1]){
     box(x+s*1.29,y+1.33,z-3,.12,2.56,.12,siteOffice?red:blue)
     for(const d of [.28,.9])box(x+s*d,y+1.32,z-3.04,.044,2.32,.082,0x999c99)
   }
   if(siteOffice){
     box(x+1.33,y+1.45,z,.1,1.34,2.21,cream)
     box(x+1.4,y+1.45,z,.08,1.2,2,0x404c57)
     for(let i=0;i<8;i++)box(x+1.46,y+1.99-i*.1,z,.05,.086,2.05,white)
   }
 }
 container(70,.14,-2,true);container(67,.14,5,true)
 container(77,.14,13);container(66,.14,20);container(66,2.73,20,true)
 for(const z of [-6.5,13.3]){
   cyl(shop,64,3,z,1.42,5.94,0x8ba9a4)
   for(let i=0;i<13;i++)cyl(shop,64,.28+i*.45,z,1.43+.06*Math.sin(i*8),.065,0xa9bbb1)
 }
 const axis=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi/2)
 for(const [x,z] of [[74,8],[70,-6]]){
   part(rod,[x,1.25,z],[.94,1.51,.94],0xc87945,axis)
   for(const s of [-1,1]){
     part(rod,[x,1.25,z+s*.82],[1.13,.14,1.13],0xc2986a,axis)
     part(rod,[x,1.25,z+s*.91],[.17,.06,.17],bronze,axis)
   }
 }
 return shop.finish()
}
