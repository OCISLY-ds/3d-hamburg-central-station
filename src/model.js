import {platformAccess} from './platforms/platform-access.js'
import {platformCanopies} from './platforms/platform-canopies.js'
import {overhead} from './platforms/platform-overhead.js'
import {platformAisles} from './platforms/platform-aisles.js'
import {sBahnTunnel,dammStairs} from './platforms/platform-structures.js'
import {platformFittings} from './platforms/platform-fittings.js'
import {islands,rails} from './plans/platform-plan.js'
import {railPlatforms} from './platforms/platforms.js'
import {rollingStock} from './platforms/rolling-stock.js'
import {moe} from './plans/suedsteg-plan.js'
import {northeastEntry} from './exterior/northeast-entry.js'
import {wandelhalle} from './interior/wandelhalle.js'
import {roofLantern} from './exterior/roof-lantern.js'
import {streets} from './city/streets.js'
import {northFront,westReturn} from './exterior/north.js'
import {northeastCorner} from './exterior/northeast-corner.js'
import {northwest} from './exterior/northwest.js'
import {westFront} from './exterior/west.js'
import {southFront} from './exterior/south.js'
import {southeast} from './exterior/southeast.js'
import {eastEnd,eastFront,eastWorks,eastPortal} from './exterior/east.js'
import {canopy,gateway,forecourt} from './exterior/northeast.js'
import {stairwells,deckBuilder} from './plans/stairwells.js'
import {concourses} from './interior/concourses.js'
import {network} from './plans/paths.js'
import * as T from 'three'

// Local metres. +x toward Kirchenallee, +z toward Südsteg.
export {islands,rails}
export const paths=network(islands)
export function station(scene,walk=false){
 const groups={}, batches=new Map(), dummy=new T.Object3D()
 let layer
 function use(name){
   if(!groups[name]) scene.add(groups[name]=new T.Group())
   layer=groups[name]
 }
 const cube=new T.BoxGeometry(), tree=new T.DodecahedronGeometry(1)
 function box(x,y,z,w,h,d,color,rz=0,rx=0,geo=cube,ry=0){
   if(walk){
     // The walk model builds pierced floors and shafts after placing the platforms.
     if(layer===groups.metro)return
     if(layer===groups.bridges&&h<2&&x>79)return
     if((layer===groups.uFlights||layer===groups.southFlights)&&w<.2)return
     if(layer===groups.street&&(w>10||x>75||Math.abs(z+102)<4))return
   }
   const material=color.isMaterial?color:null
   const key=layer.id+'-'+geo.id+'-'+(material?.id??'default')
   if(!batches.has(key)) batches.set(key,{layer,geo,material,parts:[]})
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz)
   dummy.updateMatrix()
   batches.get(key).parts.push([dummy.matrix.clone(),new T.Color(material?0xffffff:color)])
 }
 const steel=0x30475a, trim=0xe6cfab,stone=0xc9976d,brick=0xb46a4b,glass=0x426479,white=0xfaf8ef
 const wells=stairwells(paths)
 // Walk mode builds the floors separately from the same openings.
 const skip=()=>{}
 const deck=walk?skip:deckBuilder(box,wells,paths.nodes.s1[1])
 railPlatforms({use,box,paths,wells,steel})
 const {walls,crown}=sBahnTunnel(wells)
 groups.sub.add(walls)
 groups.base.add(platformFittings())
 use('sFlights')
 groups.sFlights.add(dammStairs(),platformAccess(paths))
 use('trains')
 groups.trains.add(rollingStock())
 use('street')
 for(const [x,w] of [[-66,18],[73,32]]){
   if(x>0){
     deck(x,7.35,9,w,1.3,206,0xc6cacf)
     deck(68,7.31,133,22,1.22,42,0x545659)
     deck(x,8,9,w,.2,206,0xdddcd5)
   }else{
     // Leave the underground passage clear underneath the west
     // pavement. The two retaining walls flank its ramp opening.
     deck(x,7.88,0,w,.2,224,0xdddcd5)
     for(const [a,b] of [[-112,moe.z-2.45],[moe.z+2.45,112]])
       box(-68.5,3.38,(a+b)/2,13,8.8,b-a,0xc6cacf)
   }
   for(let z=-102;z<=105;z+=11){
     if(x<0&&z<97||x>0&&z<95)continue
     const tx=x+(x<0?-5:10)
     box(tx,10,z,.45,4,.45,0x735b49)
     box(tx,13,z,2.6,3.4,2.6,z%2?0x74996d:0x93af71,0,0,tree)
   }
 }
 concourses({box,walk,deck,wells,use,islands,network:paths,steel,white})
 function beam(a,b,c,d,z,t=.35,col=steel,depth=.46){
   box((a+c)/2,(b+d)/2,z,Math.hypot(c-a,d-b),t,depth,col,Math.atan2(d-b,c-a))
 }
 // Elliptical roof with lattice trusses
 const arc=(i,r=0)=>[ (36.5-r)*Math.sin(i*Math.PI/28),16+(21-r)*Math.cos(i*Math.PI/28)]
 for(let k=0;k<=15;k++){
   const bay=-75+k*10,returnWest=k===0
   if(walk&&k===15)continue
   use(k===15?'southCut':k<=4?'north':'ribs')
   for(const x of [-36.5,36.5]){
     const z=returnWest&&x<0?westReturn.z:bay
     // At the south end the lines converge under the deck. Carry
     // the truss on the bridge rather than down through the trains.
     const foot=z>60?6.7:0
     box(x,8+foot/2,z,.85,16-foot,.85,steel)
     beam(x,11,x-Math.sign(x)*5,19,z,.55)
   }
   for(let i=-14;i<14;i++){
     const z=returnWest&&i<westReturn.stop?westReturn.z:bay
     let a=arc(i),b=arc(i+1),c=arc(i,1.85),d=arc(i+1,1.85)
     beam(...a,...b,z);beam(...c,...d,z)
     beam(...a,...c,z,.18);beam(...c,...b,z,.18)
     if(k===15){
       const h=(a[1]+b[1])/2-17
       if(h>0)box((a[0]+b[0])/2,15+h/2,z,b[0]-a[0],h,.23,glass)
       box(a[0],(a[1]+14)/2,z,.24,a[1]-14,.55,trim)
     }
     if(k<14){
       use(k<4?'north':'roof')
       const clerestory=Math.abs(i+.5)>=6&&Math.abs(i+.5)<=10
       const span=bay+10-z,mid=z+span/2
       beam(...a,...b,mid,.2,clerestory?0x8c9497:Math.abs(i+.5)<12?0x514f53:0x45454a,span+.01)
       if(clerestory){
         for(let j=0;j<10;j++)beam(...a,...b,z+j,.29,steel,.052)
         beam(...a,...b,z,.52,0x49494b,.73)
       }
       box(...a,mid,.24,.34,span,steel)
       beam(...a,...b,mid,.32,steel,.14)
       use(k<=4?'north':'ribs')
     }
   }
 }
 // The north truss is inside the Wandelhalle. Only the south end has a cutaway wall.
 if(!walk){
   use('southCut')
   const z=75
   box(0,14.6,z,74,1.6,1,stone)
   box(0,13.7,z,74,.35,1.2,trim)
   for(const x of [-28,-18,-8,2,12,22,32])box(x,14.6,z,7,.48,1.1,brick)
 }
 use('roof')
 const {arcade,structure}=wandelhalle()
 groups.shops.add(arcade,northeastEntry())
 const aisles=platformAisles()
 groups.base.add(aisles.walls)
 groups.roof.add(roofLantern(arc),structure,crown,aisles.ribs,overhead(),platformCanopies())
 // The west vaults and the lower roof between them are part of westFront.
 box(47,15,(75+eastEnd)/2,21,.55,75-eastEnd,0x45464a)
 // Keep section walls between the running lines. The former solid
 // towers at x=±57 extended down through trains and stair approaches.
 if(!walk){
   use('facade')
   for(const side of [-1,1]){
     const x=side*57
     for(const [a,b] of side<0?[[-70,43.5],[56,69]]:[[-48,60],[67,69]]){
       box(x,7.25,(a+b)/2,1.25,15.1,b-a,brick)
       box(x,14.95,(a+b)/2,1.55,.32,b-a,trim)
       const bays=Math.floor((b-a)/4),pitch=(b-a)/bays
       for(let j=0;j<bays;j++){
         const z=a+(j+.5)*pitch
         box(x,11.46,z,1.38,4.84,pitch-.62,glass)
         box(x,11.46,z,1.45,.1,pitch-.62,trim)
         box(x,11.46,z,1.45,4.84,.1,trim)
       }
     }
   }
 }
 for(const {layer,geo,material,parts} of batches.values()){
   const mesh=new T.InstancedMesh(geo,material??new T.MeshStandardMaterial({roughness:.82}),parts.length)
   parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
   mesh.castShadow=mesh.receiveShadow=true
   layer.add(mesh)
 }
 for(const [name,build] of Object.entries({streets:()=>streets(paths,walk),canopy,gateway,forecourt,eastFront,eastPortal,eastWorks,southeast,westFront,northwest,northeastCorner,northFront:()=>northFront(arc),southFront:()=>southFront(arc)})){
   const group=build(walk)
   group.position.y=8
   groups[name]=group
   scene.add(group)
 }
 return groups
}
