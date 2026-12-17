import {dammBanks} from '../plans/suedsteg-plan.js'
import * as T from 'three'
import {board,printArt,surface,chequerPlate,dammBoard,goldPanels,networkPrint,sectorTile} from '../core/finishes.js'
import {lines,platformFor,samples} from '../plans/platform-plan.js'
import {workshop} from '../core/workshop.js'

const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
const tread=new T.PlaneGeometry().rotateX(-Math.PI/2)
const up=new T.Vector3(0,1,0),yaw=a=>new T.Quaternion().setFromAxisAngle(up,a)
const steel=0x343e45,concrete=0x797875
const light=new T.MeshBasicMaterial({color:0xfff9e4})

// One chord of a longitudinal wall. Positive offsets are into the room.
// Re-use the same tangent for the tiles, cornice and fittings of each bay.
export function wallBay(shop,side,axis,a,b){
 const x=axis(a),u=axis(b),span=Math.hypot(u-x,b-a)
 const angle=Math.atan2(u-x,b-a),normal=angle-side*Math.PI/2
 const dx=Math.sin(normal),dz=Math.cos(normal)
 function at(y,d,t=0){
   return [(x+u)/2+d*dx+t*dz,y,(a+b)/2+d*dz-t*dx]
 }
 function band(y,h,depth,col,d=0,w=span+.012,t=0){
   shop.part(cube,at(y,d,t),[w,h,depth],col,yaw(normal))
 }
 function panel(y,h,mat,d,w=span,t=0){
   if(mat)shop.part(plane,at(y,d,t),[w,h,1],mat,yaw(normal))
 }
 return {band,panel,span}
}

// The long closed footprint behind the north bank on DB −1. Its
// ends and the distribution of notice cases are estimated. Keep a
// separate open aisle between each tiled face and the boarding edge.
function tunnelBlock(shop,p,labels){
 const a=p.start+1.68,b=-41.72,zs=samples(a,b,4.6)
 const left=z=>p.left(z)+2.64,right=z=>p.right(z)-2.64
 const tile=labels&&surface('#d6bd94',18,19)
 const trim=0x9ca5a7
 function lining({band,panel},index){
   band(3.79,5.68,.17,0x64645b,-.087)
   panel(3.36,4.8,tile,.014)
   band(1.11,.29,.12,0x696b69)
   for(const y of [1.32,4.12,4.49])band(y,.106,.046,0x985e43)
   band(5.43,.44,.29,steel)
   if(index%3===0){
     band(2.07,2.25,.075,steel,.06,1.14)
     band(2.07,2.17,.08,0x929999,.07,1.06)
     band(1.95,.072,.16,0x343e45,.14,.16,.32)
     for(let i=0;i<6;i++)band(2.87-i*.053,.032,.075,0x485156,.093,.65)
   }else{
     band(2.61,1.48,.126,trim,.066,3.55)
     band(2.61,1.36,.15,steel,.074,3.42)
     panel(2.61,1.29,labels&&networkPrint(index%2===0),.155,3.27)
     for(const x of [-1.12,1.12])band(2.61,1.42,.042,trim,.169,.04,x)
   }
 }
 for(const side of [-1,1]){
   const axis=side<0?left:right
   for(let j=1;j<zs.length;j++)lining(wallBay(shop,-side,axis,zs[j-1],zs[j]),j)
 }
 for(const z of [a,b]){
   const w=right(z)-left(z)
   shop.box(p.axis(z),3.79,z,w,5.68,.11,0x948775)
   for(const y of [1.3,4.1,4.48])shop.box(p.axis(z),y,z,w,.1,.152,0x875741)
   if(labels)shop.part(plane,[p.axis(z),3.36,z+(z===a?-.058:.058)],[w,4.8,1],tile,yaw(z===a?Math.PI:0))
 }
 // Close the plan at the ceiling for the open section views.
 for(let i=1;i<zs.length;i++){
   const a=zs[i-1],b=zs[i]
   const width=(right(b)+right(a)-left(b)-left(a))/2
   const x=p.axis(a),u=p.axis(b)
   shop.part(cube,[(x+u)/2,6.53,(a+b)/2],[width,.2,Math.hypot(u-x,b-a)+.17],steel,yaw(Math.atan2(u-x,b-a)))
 }
}

// The underground S-Bahn island curves underneath Kirchenallee. Its
// gold panel wall, name boards and lighting follow the two track axes.
// Keep the crown separate so section views can lift the roof off.
export function sBahnTunnel(wells){
 const shop=workshop('Gleis 1 / 2 · tunnel lining')
 const roof=workshop('Gleis 1 / 2 · tunnel ceiling')
 const labels=typeof document!=='undefined'
 const gold=labels&&[goldPanels(false),goldPanels(true)]
 const p=platformFor(1)
 tunnelBlock(shop,p,labels)
 const {start,end}=lines.get(1),zs=samples(start,end,5.3)
 const west=z=>lines.get(2).axis(z)-2.46,east=z=>lines.get(1).axis(z)+2.46
 const cuts=wells.filter(w=>w.level===8&&w.left>65&&w.right<85)
 for(const side of [-1,1]){
   const axis=side<0?west:east,edge=side<0?p.left:p.right
   for(let i=1;i<zs.length;i++){
     const a=zs[i-1],b=zs[i],z=(a+b)/2
     const {band,panel,span}=wallBay(shop,side,axis,a,b)
     band(3.2,7,.38,0x293036,-.19)
     band(.43,1.34,.14,steel)
     panel(2.71,3.22,labels&&gold[i%2],.02)
     for(const y of [1.1,4.32])band(y,.05,.1,0x282f34)
     band(4.79,.9,.27,0x363e43)
     if(i%2===0){
       band(2.62,1.89,.1,0x5e6367,.062,1.57)
       band(2.62,1.84,.12,0x1d2329,.07,1.52)
       if(i%6===0)panel(2.62,1.74,labels&&printArt(i/6%4),.135,1.39)
     }
     // The track side of the ceiling is lower and darker. The long
     // transverse beams stop short of the pierced part over the island.
     const edgeBay=wallBay(roof,side,v=>edge(v)+side*1.95,a,b)
     edgeBay.band(5.41,.63,4.49,0x333a41)
     edgeBay.band(4.92,.34,4.48,steel,0,.26)
     // Avoid threading the suspended fittings through stairwells.
     const rail=v=>edge(v)-side*1.12
     const x=rail(z)
     if(cuts.some(w=>w.near<b&&w.far>a&&x>w.left-.6&&x<w.right+.6))continue
     const strip=wallBay(roof,side,rail,a,b)
     strip.band(5.18,.15,.25,steel)
     strip.band(5.08,.085,.12,light,0,span-.37)
     for(const offset of [.31,.45,.6])strip.band(5.4,.061,.071,0x4d565c,offset)
     strip.band(5.32,.081,1.05,concrete,.25,.061)
     roof.box(x,6,z,.11,1.56,.11,steel)
     if(i%4===0){
       const face=side>0?'1':'2'
       roof.box(x,4.78,z,.61,.57,.126,0x162f57)
       roof.box(x,5.2,z,.05,.44,.07,steel)
       if(labels)for(const d of [-1,1])roof.part(plane,[x,4.78,z+d*.066],[.56,.53,1],sectorTile(face),yaw(d<0?Math.PI:0))
     }
   }
 }
 // Dark returns behind the platform ends suggest the continuing bore.
 for(const z of [start,end]){
   const left=west(z),right=east(z)
   shop.box((left+right)/2,3.2,z,right-left,7,.22,0x12161a)
   for(const n of [1,2]){
     const x=lines.get(n).axis(z)
     for(const s of [-1,1])shop.box(x+s*2.1,2.65,z,.35,5.9,.75,concrete)
     shop.box(x,5.67,z,4.55,.59,.78,concrete)
   }
 }
 return {walls:shop.finish(),crown:roof.finish()}
}

// Outside Steintordamm. The wind guards have dark sheet-metal backs,
// light linings, two heights of handrail and a shallow head canopy.
export function dammStairs(){
 const shop=workshop('Steintordamm · south platform stairs')
 const labels=typeof document!=='undefined'
 const trim=0x9ca5a7,navy=0x233d69
 for(const {n,lanes,profile,at,angle,width,len,h} of dammBanks){
   const half=width/2
   function box(u,y,v,w,t,d,col){
     shop.part(cube,at(u,y,v),[w,t,d],col,yaw(angle))
   }
   function beam(u,y,v,b,z,t,col){
     shop.beam(at(u,y,v),at(u,b,z),t,col)
   }
   function sign(y,v,text,side,lines=''){
     box(0,y,v,width,.68,.19,navy)
     if(labels)shop.part(plane,at(0,y,v+side*.098),[width-.12,.595,1],
       board(text,lines,'#183466'),yaw(angle+(side<0?Math.PI:0)))
   }
   // The extruded edge profile shares the exact two horizontal rests
   // of the walk surface. Use it for both sides and the centre wall.
   const shape=new T.Shape()
   shape.moveTo(0,h);shape.lineTo(len,h)
   for(const [v,y] of [...profile].reverse())shape.lineTo(v,y+1.23)
   shape.closePath()
   const wall=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false})
   function screen(x,t,col){
     shop.part(wall,at(x+t/2,0,0),[1,1,t],col,yaw(angle-Math.PI/2))
   }
   const edges=[-half,half]
   if(lanes.length===2)edges.push(0)
   for(const u of edges){
     screen(u,.26,steel)
     for(const side of u?[ -Math.sign(u) ]:[-1,1])screen(u+side*.14,.035,0xcccac4)
   }
   for(let i=1;i<profile.length;i++){
     const [a,y]=profile[i-1],[b,q]=profile[i]
     const count=i%2?13:1,d=(b-a)/count
     for(let j=0;j<count;j++){
       const top=y+(q-y)*j/count,z=a+j*d
       box(0,(h+top)/2,z+d/2,width-.18,top-h,d+.004,0x939698)
       if(labels)shop.part(tread,at(0,top+.004,z+d/2),[width-.19,1,d],chequerPlate(),yaw(angle))
       if(count>1)box(0,top-.008,z+d-.026,width-.2,.033,.052,0x353639)
     }
     for(const u of edges){
       beam(u,y+1.23,a,q+1.23,b,.31,0x55585a)
       for(const side of u?[-Math.sign(u)]:[-1,1]){
         for(const dy of [.74,.96]){
           beam(u+side*.255,y+dy,a,q+dy,b,.049,trim)
           for(let v=a+.26;v<b;v+=1.24){
             box(u+side*.195,y+(q-y)*(v-a)/(b-a)+dy,v,.14,.037,.046,steel)
           }
         }
       }
       if(u)for(let v=a+.64;v<b;v+=1.22){
         const top=y+(q-y)*(v-a)/(b-a)+1.2
         box(u+Math.sign(u)*.132,(h+top)/2,v,.016,top-h,.025,0x5b6266)
       }
     }
   }
   for(const s of [-1,1]){
     box(s*half,9.43,.67,.26,2.88,1.48,steel)
     box(s*(half-.15),9.48,.67,.055,2.75,1.41,0xcccac4)
     box(s*half,h+1.49,len,.32,2.98,.33,steel)
     box(s*half,h+1.48,len+.173,.23,2.93,.031,trim)
   }
   box(0,10.94,.67,width+.27,.22,1.55,steel)
   box(0,10.79,.67,width-.35,.096,1.46,0xd3d1c9)
   for(const u of lanes)box(u,10.74,.66,.08,.04,1.31,light)
   sign(10.43,0,'↓  Gleis '+n+' / '+(n+1),-1,n===3?'S':'')
   box(0,h+2.67,len,width,.68,.19,navy)
   if(labels)for(const side of [-1,1]){
     shop.part(plane,at(0,h+2.67,len+side*.098),[width-.1,.64,1],dammBoard(n,side>0),yaw(angle+(side<0?Math.PI:0)))
   }
   box(0,h+2.32,len,width-.27,.045,.12,light)
 }
 return shop.finish()
}
