import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {board,platformBrick,printArt} from '../core/finishes.js'
import {eastBays} from '../exterior/east.js'
import {westBays} from '../exterior/west.js'
import {lines,samples} from '../plans/platform-plan.js'
import {wallBay} from './platform-structures.js'
import {moe,southEdge} from '../plans/suedsteg-plan.js'

const iron=0x343b3e,edge=0x657073,stone=0xb6a284,sill=0x877b68
const plane=new T.PlaneGeometry()
const outward=new T.Vector3(0,1,0)

// The glazed side roofs have a different pitch from the great shed.
// Take their bay boundaries from the respective façade models. Interior
// trusses and arches are estimates based on platform views.
function truss(shop,side,z){
 const {beam,box}=shop
 const a=36.5,b=56.35,span=b-a
 const at=(x,y,d=0)=>[x*side,y,z+d]
 const bar=(x,y,u,v,t,col=iron)=>beam(at(x,y),at(u,v),t,col)
 // Riveted box piers with an open cross-braced web.
 for(const x of [a,b]){
   const foot=x===a?0:6.7
   box(side*x,(foot+13.55)/2,z,.33,13.55-foot,.34,iron)
   for(const s of [-1,1]){
     box(side*x,(foot+13.55)/2,z+s*.404,.6,13.55-foot,.08,iron)
     for(let i=foot+.3;i<13.2;i+=.8){
       beam(at(x+.23*s,i,-.37),at(x+.23*s,i+.74,.37),.064,edge)
       beam(at(x+.23*s,i,.37),at(x+.23*s,i+.74,-.37),.064,edge)
     }
   }
   for(const y of [foot+.18,foot+.62,6.94,12.35])box(side*x,y,z,.73,.24,.98,iron)
 }
 // Curved knees, with a bright rolled edge to either side of the web.
 const r=4.75,spring=7.39,top=spring+r
 for(const sign of [-1,1]){
   const x=sign>0?a:b
   const arc=(j,d,t)=>at(x+sign*(r-(r-t)*Math.cos(j*Math.PI/28)),spring+(r-t)*Math.sin(j*Math.PI/28),d)
   for(let i=0;i<14;i++){
     beam(arc(i,0,0),arc(i+1,0,0),.44,iron)
     for(const d of [-.224,.224])for(const offset of [-.196,.196])
       beam(arc(i,d,offset),arc(i+1,d,offset),.075,edge)
   }
 }
 bar(a+r,top,b-r,top,.43)
 for(const x of [a+r,b-r])box(x*side,top,z,.3,.49,.5,edge)
 bar(a,13.62,b,13.62,.24)
 for(let i=0;i<12;i++){
   const x=a+span*i/12,y=top-(i<2||i>10?.9:0)
   bar(x,y,x,13.62,.156)
   bar(x,i%2?13.62:y,x+span/12,i%2?y:13.62,.132,edge)
 }
}

// Closed arched recesses beneath the windows. The brick bays are
// independent of the platform curves, which run at a slight angle to them.
function bay(shop,side,a,b,index){
 const {box,beam,part}=shop
 const labels=typeof document!=='undefined'
 const x=56.68*side,z=(a+b)/2,w=b-a
 const rotation=new T.Quaternion().setFromAxisAngle(outward,-side*Math.PI/2)
 function panel(d,h,v,width,height,material){
   if(labels)part(plane,[x-d*side,h,v],[width,height,1],material,rotation)
 }
 const top=side===1?9.58:12.98
 box(x+side*.22,(top-.29)/2,z,.44,top+.29,w,stone)
 const count=w>12?2:1
 for(let i=0;i<count;i++)panel(.011,top/2,a+w*(i+.5)/count,w/count,top,labels&&platformBrick())
 box(x,top-.12,z,.54,.24,w,stone)
 box(x,.49,z,.33,1.34,w,sill)
 const radius=w*.374,spring=side===1?2.55:3.55
 const point=(j,r,d)=>[x-d*side,spring+r*Math.sin(j*Math.PI/32),z+r*Math.cos(j*Math.PI/32)]
 for(let i=0;i<32;i++){
   beam(point(i,radius,.14),point(i+1,radius,.14),.36,stone)
   beam(point(i,radius-.19,.06),point(i+1,radius-.19,.06),.11,sill)
 }
 for(const s of [-1,1]){
   box(x-side*.15,spring/2,z+s*radius,.34,spring,.36,stone)
   box(x-side*.15,spring,z+s*radius,.47,.29,.63,sill)
   box(x-side*.05,3.61,z+s*(radius-.86),.077,.85,.86,0x243650)
   panel(.096,3.61,z+s*(radius-.86),.75,.73,labels&&board(side>0?'3':'14','','#183260'))
 }
 const width=Math.min(4.27,2*radius-3.1)
 box(x-side*.09,3.18,z,.12,.58,width,0x18263a)
 panel(.16,3.18,z,width-.09,.5,labels&&board('Hamburg Hbf','','#192e60'))
 if(w>12)for(const s of [-1,1]){
   const v=z+s*3.44
   box(x-side*.09,2.52,v,.12,2.4,1.65,iron)
   panel(.16,2.52,v,1.55,2.29,labels&&printArt((index+(s>0))%4))
 }
 for(const h of [1.01,5.32])box(x-side*.22,h,z,.064,.054,w,iron)
}

// Follow the outside track around the curve below each bridge. The
// joint, base and cable runs use the same local normal as the wall.
function retainingWall(shop,side,start,end){
 const rail=lines.get(side>0?3:14).axis
 const axis=z=>side*Math.max(56.55,Math.abs(rail(z))+2.89)
 const gap=[moe.z-moe.half-.12,moe.z+moe.half+.12]
 const spans=[start,...gap.filter(z=>side<0&&z>start&&z<end),end]
 for(let j=1;j<spans.length;j++){
   const cuts=samples(spans[j-1],spans[j],3.72)
   for(let i=1;i<cuts.length;i++){
     const a=cuts[i-1],b=cuts[i],x=axis((a+b)/2)
     // Meet the ramp soffit at the retaining wall. Using the far
     // passage level here would leave a hole beneath the incline.
     const incline=moe.level+(8-moe.level)*(x-moe.foot)/(moe.head-moe.foot)
     const top=side<0&&a>=gap[0]&&b<=gap[1]?incline-.13:7.94
     const {band,span}=wallBay(shop,side,axis,a,b)
     band((top-.31)/2,top+.31,.48,i%2?0x87827a:0x817d76,-.22)
     band(top-.45,.45,.69,0x64625d,-.22)
     band(.43,1.48,.57,0x605e58,-.2)
     band((top-.61)/2,top-.61,.19,edge,.017,.24,-span/2)
     band(1.05,.18,.23,iron,.12)
     for(const y of [1.32,1.44,4.91])band(y,.065,.07,iron,.16)
     band(1.27,.55,.18,edge,.12,.068)
     band(4.91,.39,.18,edge,.12,.058)
   }
 }
}

export function platformAisles(){
 const ribs=workshop('Side aisles · ironwork')
 const walls=workshop('Gleis 3 and 14 · masonry arcades')
 for(const side of [-1,1]){
   const bays=side>0?eastBays.slice(1,-1):westBays.slice(1,-1)
   for(const [i,z] of bays.entries()){
     truss(ribs,side,z)
     if(i)bay(walls,side,bays[i-1],z,i)
   }
   // The short eastern return is backed by the enclosed EG footprint
   // beside the tower. Terminate it before the open Südsteg passage.
   const endWall=side>0?southEdge(57):bays.at(-1)
   if(side>0)bay(walls,side,bays.at(-1),endWall,bays.length)
   retainingWall(walls,side,-114,bays[0])
   retainingWall(walls,side,endWall,114)
 }
 return {ribs:ribs.finish(),walls:walls.finish()}
}
