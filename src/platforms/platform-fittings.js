import {canopyAt} from './platform-canopies.js'
import * as T from 'three'
import {platforms,platformFor,pavilions,sectors} from '../plans/platform-plan.js'
import {southBank} from '../plans/suedsteg-plan.js'
import {workshop} from '../core/workshop.js'
import {board,dial,railDisplay,sectorTile,warningPlate,contactShade,networkPrint} from '../core/finishes.js'

const iron=0x303940,metal=0x869092,silver=0xb6b8b2,slate=0x41494b,navy=0x1b315e
const lamp=new T.MeshBasicMaterial({color:0xfff6d9})
const ground=new T.PlaneGeometry().rotateX(-Math.PI/2)
const plane=new T.PlaneGeometry(),disc=new T.CircleGeometry(1,36)
const cube=new T.BoxGeometry(),pi=Math.PI,up=new T.Vector3(0,1,0)
const yaw=a=>new T.Quaternion().setFromAxisAngle(up,a)

// Local X across the island, +Z along it. Heights relative to the tile.
function fitting(shop,p,z){
 const theta=Math.atan(p.axis(z+.5)-p.axis(z-.5))
 const c=Math.cos(theta),s=Math.sin(theta),x=p.axis(z)
 const at=(u,y,v)=>[x+u*c+v*s,p.h+y,z+v*c-u*s]
 function box(u,y,v,w,h,d,col,a=0){
   shop.part(cube,at(u,y,v),[w,h,d],col,yaw(theta+a))
 }
 function panel(u,y,v,w,h,mat,a=0,geo=plane){
   if(mat)shop.part(geo,at(u,y,v),[w,h,1],mat,yaw(theta+a))
 }
 function sign(u,y,v,w,h,mat,bg=navy,reverse=mat){
   box(u,y,v,w+.06,h+.06,.15,bg)
   for(const side of [-1,1])panel(u,y,v+.078*side,w,h,side<0?reverse:mat,side<0?pi:0)
 }
 function shade(u,v,w,d){
   if(typeof document!=='undefined')shop.part(ground,at(u,.004,v),[w,1,d],contactShade(),yaw(theta))
 }
 return {at,box,panel,sign,shade}
}

// Closed, chamfered glass kiosks with a shallow metal canopy and
// hipped roof lights. No retail interiors or branded graphics.
function pavilion(shop,{n,z,length,width,kind},labels){
 const {at,box,panel,shade}=fitting(shop,platformFor(n),z)
 shade(0,0,width+2.42,length+3.68)
 const a=width/2,b=length/2,k=Math.min(.91,a*.5),high=kind==='shelter'
 // The tunnel service block has square corners and a projecting
 // north end. Use its widest section for the walking bypass.
 const neck=1.55,cap=-b+1.65
 const outline=n===1?
   [[-a,-b],[a,-b],[a,cap],[neck,cap],[neck,b],[-neck,b],[-neck,cap],[-a,cap]]:
   [[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]]
 if(n===1){
   box(0,1.37,0,neck*2-.08,2.74,length-.08,slate)
   box(0,1.37,(cap-b)/2,width-.08,2.74,cap+b-.08,slate)
   box(0,2.8,0,neck*2+.57,.17,length+.57,metal)
   box(0,2.81,(cap-b)/2,width+.57,.17,cap+b+.57,metal)
 }else{
   box(0,1.37,0,width-.42,2.74,length-2*k,slate)
   box(0,1.37,0,width-2*k,2.74,length-.22,slate)
   box(0,2.75,0,width+.29,.15,length-1.08,silver)
   box(0,2.76,0,width-.94,.15,length+.21,silver)
 }
 for(let i=0;i<outline.length;i++){
   const [u,v]=outline[i],[x,y]=outline[(i+1)%outline.length]
   // Local +Z points away from the closed shell, towards the aisle.
   const span=Math.hypot(u-x,v-y),angle=Math.atan2(y-v,u-x)
   const pieces=Math.ceil(span/1.26)
   for(let j=0;j<pieces;j++){
     const t=(j+.5)/pieces,w=span/pieces
     const m=u+(x-u)*t,q=v+(y-v)*t
     box(m,1.39,q,w,2.78,.09,iron,angle)
     box(m,1.64,q,w-.081,1.82,.115,(i+j)%3?0x465b63:0x546c75,angle)
     for(const h of [.16,.7,2.47])box(m,h,q,w,.073,.13,metal,angle)
     box(m,.43,q,w-.045,.46,.115,slate,angle)
     // Recessed glass in a narrow metal frame. Use a single pane
     // batch for the varying reflections around the chamfered ends.
     const face=(offset,h)=>at(m+offset*Math.cos(angle)+.061*Math.sin(angle),h,
       q-offset*Math.sin(angle)+.061*Math.cos(angle))
     const paneWidth=w/2-.063
     shop.pane(face(-paneWidth,.746),face(paneWidth,.746),face(paneWidth,2.42),face(-paneWidth,2.42),.63)
     box(m+.068*Math.sin(angle),1.05,q+.068*Math.cos(angle),w-.07,.044,.019,metal,angle)
     const edge=.12
     box(m+edge*Math.sin(angle),2.73,q+edge*Math.cos(angle),w+.08,.16,.53,iron,angle)
     box(m+edge*Math.sin(angle),2.64,q+edge*Math.cos(angle),w-.12,.048,.3,lamp,angle)
   }
   if(n===1)continue
   const cornice=(x,z)=>[x*(1+.35/a),z*(1+.35/b)]
   const [x0,z0]=cornice(u,v),[x1,z1]=cornice(x,y)
   shop.beam(at(x0,2.84,z0),at(x1,2.84,z1),.115,metal)
   shop.pane(at(x0,2.82,z0),at(x1,2.82,z1),at(x1*.44,2.98,z1*.77),at(x0*.44,2.98,z0*.77),.95)
 }
 if(high){
   const rise=.8,run=1.13,d=b-1.3
   for(const side of [-1,1]){
     for(let j=0;j<5;j++){
       const v=-d+2*d*j/5,w=2*d/5
       const a=at(0,3.8,v),b=at(side*run,3,v)
       shop.pane(a,b,at(side*run,3,v+w),at(0,3.8,v+w),1.27)
       shop.beam(a,b,.085,metal)
       if(j===4)shop.beam(at(0,3.8,d),at(side*run,3,d),.085,metal)
     }
     box(side*run,2.98,0,.15,.13,2*d+.18,metal)
     const gable=new T.BufferGeometry()
     gable.setAttribute('position',new T.Float32BufferAttribute([
       ...at(-side*run,3,side*d),...at(side*run,3,side*d),...at(0,3+rise,side*d)
     ],3))
     gable.computeVertexNormals()
     shop.part(gable,[0,0,0],[1,1,1],silver)
   }
   box(0,3.81,0,.16,.12,2*d+.15,metal)
 }
 for(const side of [-1,1]){
   const label=kind==='service'?'Hamburg Hbf':'← '+(n+(side>0))+'       '+(n+(side<0))+' →'
   box(0,2.41,side*(b+.07),1.78,.33,.09,navy)
   panel(0,2.41,side*(b+.118),1.72,.29,labels&&board(label,'','#162e5c'),side<0?pi:0)
 }
}

function indicator(shop,p,z,labels){
 const {n}=p,{at,box,sign,panel,shade}=fitting(shop,p,z)
 const main=n>=5
 const clockX=main?-.61:0,clockY=main?5.06:3.14
 const span=main?1.44:Math.min(2.96,(p.right(z)-p.left(z))/2-1.22)
 const top=main?3.62:3.79
 // The mainline screens flank one tall mast. Along the narrower
 // S-Bahn platforms the clock sits between two low indicators.
 if(main){
   shade(0,0,1.42,1.26)
   box(0,2.77,0,.135,5.54,.15,metal)
   box(0,.27,0,.28,.54,.32,iron)
   box(0,.04,0,.45,.08,.51,slate)
   box(clockX/2,clockY,0,-clockX,.15,.13,iron)
   box(0,4.35,0,1.56,.055,.063,iron)
 }else box(0,3.35,0,.063,.95,.17,iron)
 for(const side of [-1,1]){
   if(main){
     box(side*.61,4.3,0,.045,.32,.052,metal)
     shop.beam(at(side*.13,3.93,0),at(side*.53,top,0),.056,metal)
   }else{
     const u=side*1.48
     shade(u,0,1.13,1.12)
     box(u,1.89,0,.115,3.78,.15,metal)
     box(u,.18,0,.22,.36,.25,iron)
     box(u,.025,0,.43,.05,.49,slate)
   }
   const track=n+(side<0)
   sign(side*span,main?2.89:3.22,0,main?2.35:2.24,main?.92:.56,
     labels&&railDisplay(track),iron,labels&&railDisplay(track,true))
   for(const u of [-.7,.7])box(side*span+u,top-.16,0,.055,.33,.065,iron)
 }
 box(0,top,0,2*span+2.42,.12,.15,iron)
 box(0,top-.075,0,2*span+2.16,.037,.13,lamp)
 for(const side of [-1,1]){
   const a=side<0?pi:0
   panel(clockX,clockY,side*.13,.47,.47,labels&&dial(),a,disc)
   if(main&&labels)for(const x of [-.61,.61])panel(x,4.08,side*.061,.58,.51,warningPlate(),a)
   for(let i=0;i<24;i++){
     const point=j=>[clockX+.5*Math.sin(j*pi/12),clockY+.5*Math.cos(j*pi/12),side*.084]
     shop.beam(at(...point(i)),at(...point(i+1)),.075,iron,.15)
   }
 }
}

function seat(shop,p,z,bin=true){
 const {box,shade}=fitting(shop,p,z)
 shade(0,0,2.55,4.62)
 for(const v of [-1.03,1.03]){
   shade(0,v,2.36,.74)
   box(0,.23,v,1.17,.43,.11,iron)
   box(0,.05,v,1.3,.1,.21,slate)
 }
 for(const s of [-1,1]){
   for(let j=0;j<5;j++)box(s*(.19+j*.105),.48,0,.088,.07,2.78,0xa0704d)
   for(let j=0;j<4;j++)box(s*.093,.64+j*.094,0,.07,.07,2.78,0xb1845b)
   for(const v of [-1.36,0,1.36]){
     box(s*.32,.56,v,.075,.29,.052,metal)
     box(s*.32,.725,v,.46,.053,.052,metal)
   }
 }
 if(!bin)return
 shade(0,2.1,1.37,1.27)
 box(0,.44,2.1,.64,.88,.57,metal)
 box(0,.83,2.1,.67,.24,.62,iron)
 box(0,1,2.1,.71,.12,.66,silver)
}

// Bench stations from OSM level −1, snapped to the local island axis.
// Some have been shifted to the next gap between the canopy supports.
// No benches inside the enclosed footprints or the bridge stairs.
const benches={
 1:[39],3:[14],5:[-168.9,-146.5,-110.1,-68.2,-12.1,7],
 7:[-283.9,-193.9,-167.7,-140.6,-111.4,7,107.3,135.2,162.1],
 11:[7,10.7,135.1,147.2,155.5],13:[7]
}

// OSM 343003112, an 8.07 × 2.21 m shelter beyond the north roof.
// Model the footprint as an open-sided waiting area with a glazed
// windbreak, two banks of seats and a thin cantilevered roof.
function shelter(shop,p,labels){
 const z=-251.4
 const {box,at,panel}=fitting(shop,p,z)
 for(const dz of [-1.89,1.89])seat(shop,p,z+dz,false)
 for(const v of [-3.98,-1.89,0,1.89,3.98]){
   box(0,1.34,v,.101,2.68,.112,iron)
   box(0,2.63,v,2.16,.11,.13,metal)
   for(const side of [-1,1])shop.beam(at(0,2.15,v),at(side*.83,2.62,v),.069,iron)
 }
 box(0,2.72,0,2.21,.13,8.07,iron)
 box(0,2.8,0,2.09,.046,7.99,metal)
 for(const side of [-1,1]){
   const v=side*3.97
   for(const u of [-1.01,1.01])box(u,1.33,v,.066,2.66,.08,metal)
   for(const h of [.19,1.28,1.38,2.41])box(0,h,v,2.02,.04,.05,silver)
   shop.pane(at(-1,.18,v),at(1,.18,v),at(1,2.55,v),at(-1,2.55,v),.65)
   box(side*.69,2.54,0,.127,.072,7.72,lamp)
   box(side*1.1,2.65,0,.09,.38,2.59,navy)
   panel(side*1.151,2.65,0,2.54,.35,labels&&board('Hamburg Hbf'),side*pi/2)
 }
 for(const v of [-3.98,-1.89,0,1.89]){
   const b=v+(v===-3.98||v===1.89?2.09:1.89)
   shop.pane(at(0,.17,v),at(0,.17,b),at(0,2.54,b),at(0,2.54,v),.68)
 }
}

function endRail(shop,p,side,labels){
 // The terminal cut is square to world Z, even where the tracks curve.
 const z=(side<0?p.start:p.end)-side*.58
 const x=p.axis(z),w=p.right(z)-p.left(z)-.47
 const count=Math.ceil(w/1.26)
 for(let i=0;i<=count;i++)shop.box(x-w/2+i*w/count,p.h+.58,z,.062,1.16,.075,metal)
 for(const y of [.14,.58,1.14])shop.box(x,p.h+y,z,w+.055,.065,.076,metal)
 const width=Math.min(w-.06,1.21)
 shop.box(x,p.h+.86,z,width,.41,.091,navy)
 if(labels)shop.part(plane,[x,p.h+.86,z-side*.049],[width-.06,.35,1],
   board('Kein Durchgang','','#172e56'),yaw(side>0?pi:0))
}

// Low information cases stand on the island axis. The wide faces look
// out onto the two aisles and a thin strip lights the frame from above.
function noticeCase(shop,p,z,labels){
 const {box,shade,panel}=fitting(shop,p,z)
 shade(0,0,1.56,3.54)
 for(const v of [-1.04,1.04]){
   box(0,1.04,v,.18,2.08,.085,metal)
   box(0,.05,v,.37,.1,.24,iron)
 }
 box(0,1.33,0,.19,1.43,2.14,silver)
 box(0,1.33,0,.207,1.29,1.99,iron)
 box(0,2.09,0,.36,.1,2.26,metal)
 for(const s of [-1,1]){
   box(.135*s,2.028,0,.069,.021,1.96,lamp)
   panel(.107*s,1.33,0,1.93,1.22,labels&&networkPrint(s>0),s*pi/2)
 }
}

// Small, local paving details visible in the public platform views.
// The blue edge tile on 1/2 is distinct from the mainline sector boards.
function suburbanMarks(shop,p,labels){
 if(p.n===1){
   if(!labels)return
   for(const side of [-1,1]){
     const edge=side>0?p.right:p.left,z=-55
     const angle=Math.atan(edge(z+.5)-edge(z-.5))-side*pi/2
     shop.part(ground,[edge(z)-side*.274,p.h+.014,z],[.47,1,.48],sectorTile('E'),yaw(angle))
   }
   return
 }
 const {front}=southBank(3)
 const z=front.foot-2.52
 const a=p.left(z)+.69,b=p.right(z)-.69
 shop.part(ground,[(a+b)/2,p.h+.012,z],[b-a,1,.25],0x635e58)
 for(const side of [-1,1]){
   for(let j=-1;j<=1;j++)for(let i=0;i<3;i++){
     const x=side<0?a+.125+i*.25:b-.125-i*.25
     shop.part(ground,[x,p.h+.014,z+j*.25],[.249,1,.249],(i+j)%2?0xd4cdc1:0x393a3b)
   }
 }
}

// Number and sector signs read from both directions. The number
// is always on the rail side of the assembly.
function sections(shop,p,labels){
 const {n}=p
 for(const [letter,z] of sectors[n]||[]){
   const {box,sign,panel,shade}=fitting(shop,p,z)
   const canopy=canopyAt(n,z)
   const covered=canopy||z<=110&&z>=-135
   const ceiling=canopy?canopy[1][1]-p.h-.21:covered?(z>=90?6.32:z< -110?6.09:5.9):5.35
   const kiosk=pavilions.some(b=>b.n===n&&Math.abs(z-b.z)<b.length/2+1.6)
   const rise=kiosk?4.47:3.74
   if(!covered){
     shade(0,0,1.02,1.09)
     box(0,2.68,0,.13,5.36,.16,metal)
     box(0,5.34,0,2.24,.17,.63,iron)
     for(const dx of [-.55,.55])box(dx,5.23,0,.79,.07,.5,lamp)
     box(0,.48,0,.33,.96,.35,slate)
   }
   const dx=covered&&!canopy?1.75:.76
   box(0,ceiling,0,dx*2+.54,.11,.14,iron)
   for(const side of [-1,1]){
     const u=side*dx
     box(u,(ceiling+rise)/2,0,.069,ceiling-rise,.075,metal)
     sign(u-side*.33,rise,0,.615,.625,labels&&sectorTile(letter))
     sign(u+side*.33,rise,0,.615,.625,labels&&sectorTile(String(n+(side<0))))
     // The thin end cap remains legible from the windows of a train.
     box(u+side*.673,rise,0,.046,.68,.51,navy)
     panel(u+side*.698,rise,0,.495,.625,labels&&sectorTile(letter),side*pi/2)
   }
 }
}

export function platformFittings(){
 const shop=workshop('Bahnsteige · shelters, clocks and section signs')
 const labels=typeof document!=='undefined'
 for(const span of pavilions)pavilion(shop,span,labels)
 for(const p of platforms){
   const {n}=p
   const displays=({1:[-12,32],3:[-10,19],5:[-20,16],7:[-8,14],11:[-8,14],13:[-16,14]})[n]
   for(const z of displays)indicator(shop,p,z,labels)
   if(n<5)suburbanMarks(shop,p,labels)
   if(n===3)noticeCase(shop,p,39.2,labels)
   if(n===7||n===11)noticeCase(shop,p,-10.65,labels)
   for(const [i,z] of benches[n].entries())seat(shop,p,z,i%2===0&&!(n===11&&z===7))
   if(n===7)shelter(shop,p,labels)
   for(const side of [-1,1])endRail(shop,p,side,labels)
   sections(shop,p,labels)
 }
 const group=shop.finish()
 for(const mesh of group.children)if(mesh.geometry===ground&&mesh.material.transparent){
   mesh.castShadow=mesh.receiveShadow=false
   mesh.renderOrder=-1
 }
 return group
}
