import {opal} from '../core/finishes.js'
import {clockCrown} from '../core/masonry.js'
import {sheetMetal} from '../core/facade.js'
import {workshop,mid} from '../core/workshop.js'
import {ridgeLengths} from '../core/lod3-frame.js'
import * as T from 'three'

// Kirchenallee. X runs outwards from the Wandelhalle, Z across the three
// vaults. Local Y is measured from the forecourt, 8 m above the track datum.
// Photo proportions from images/from_above.png and northeastentry/, with
// ridge lengths from the LGV Kirchenallee canopy object.
const pi=Math.PI
const centre=-91.5
const spring=4.08
const half=[[1,0],[.985,.27],[.86,.55],[.66,.78],[.37,.93],[0,1]]
const profile=half.concat(half.slice(0,-1).reverse().map(([u,v])=>[-u,v]))
const iron=0x303b43,edge=0x49555a,dark=0x192329,cap=0x74807d
const stone=0x988977,limestone=0xb9a892,copper=0x495750,bronze=0x59645f
const up=new T.Vector3(0,1,0)
const cube=new T.BoxGeometry()
const globe=new T.SphereGeometry(1,14,10)
const oct=new T.CylinderGeometry(1,1,1,8).rotateY(pi/8)
const taper=new T.CylinderGeometry(.68,1,1,8).rotateY(pi/8)
const cone=new T.CylinderGeometry(.05,1,1,8).rotateY(pi/8)
const rod=new T.CylinderGeometry(1,1,1,10)
const disc=new T.CylinderGeometry(1,1,1,48)

export function canopy(){
 const shop=workshop('Kirchenallee · glazed canopies')
 glazedVaults(shop,{centre:0,x0:0,length:ridgeLengths.northeast,bay:11.60,rise:4.18,spans:30,columns:[3,11,19,27],triple:true})
 const g=shop.finish()
 g.position.set(73.63,0,-86.94)
 g.rotation.y=Math.atan2(2.13,32.48)
 return g
}

// The single porch farther south shares the folded glazing and lamp brackets.
export function glazedVaults({part,beam,box,pane},{centre,x0,length,bay,rise,spans,columns,triple=false}){
 const step=length/spans,front=x0+length,outerBay=triple?1:0
 for(let k=-outerBay;k<=outerBay;k++){
   const z=centre+bay*k
   const radius=bay/2
   const arch=(x,r=1)=>profile.map(([u,v])=>[x,spring+v*(triple&&k?3.5:rise)*r,z+radius*u*r])
   function rib(points,w,col){
     for(let j=1;j<points.length;j++)beam(points[j-1],points[j],w,col)
   }
   // The glass is flat between the folds of the barrel. Eight narrow lights
   // fit in each span between columns in the side elevation.
   for(let i=0;i<=spans;i++){
     const x=x0+i*step
     const heavy=columns.includes(i)||i===0||i===spans
     const a=arch(x)
     rib(a,heavy?.105:.043,heavy?iron:edge)
     if(i===spans)break
     const b=arch(x+step)
     for(let j=1;j<a.length;j++){
       pane(a[j-1],a[j],b[j],b[j-1],.93+.065*Math.sin(i*17+j*31))
     }
     if(heavy){
       const inside=arch(x,.92)
       rib(inside,.092,dark)
       a.forEach((v,j)=>beam(v,inside[j],.065))
       for(let j=1;j<a.length;j++)beam(a[j-1],inside[j],.041,edge)
     }
   }
   const end=arch(front),start=arch(x0)
   start.forEach((p,i)=>beam(p,end[i],i===5?.12:.061,iron))
   box(x0+length/2,spring+(triple&&k?3.5:rise)+.15,z,length+.22,.094,.145,cap)
   if(triple){
     const peak=spring+(k?3.5:rise),h=k?8.11:9.12
     for(const d of [-1,1]){
       const a=[1.1,h,z],b=[length-.97,h,z]
       const c=[length-.97,peak+.04,z+d*1.23],e=[1.1,peak+.04,z+d*1.23]
       pane(a,b,c,e,.82)
       beam(a,b,.079,iron);beam(c,e,.093,iron)
       for(let j=0;j<=28;j++)beam(mid(a,b,j/28),mid(e,c,j/28),.056,iron)
     }
   }
   // Radial glazing over the entrances has a wide centre opening and deep
   // annular panels over the outer aisles. Stagger the end face behind the rim.
   const inner=triple&&k===0?.765:.355
   const bands=triple&&k===0?[1,inner]:[1,.785,.57,inner]
   const rings=bands.map(r=>arch(front-(1-r)*.44,r))
   for(const [i,ring] of rings.entries()){
     rib(ring,i===0||i===rings.length-1?.115:.055,i?iron:dark)
     if(!i)continue
     const outer=rings[i-1]
     for(let j=1;j<ring.length;j++){
       pane(outer[j-1],outer[j],ring[j],ring[j-1],.85+.08*(j%2))
       beam(mid(outer[j-1],outer[j]),mid(ring[j-1],ring[j]),.033,iron)
     }
   }
   end.forEach((p,j)=>beam(p,rings.at(-1)[j],.072,iron))
   // Transverse tie and triangulated fascia under the fan.
   for(const x of triple?[front,x0]:[x0]){
     box(x,3.54,z,.18,.16,bay,iron)
     box(x,4.07,z,.14,.12,bay,iron)
     for(let i=0;i<12;i++){
       const z1=z-radius+i*bay/12
       beam([x,i%2?4.07:3.54,z1],[x,i%2?3.54:4.07,z1+bay/12],.059)
     }
   }
 }
 for(let row=-outerBay;row<=outerBay+1;row++){
   const z=centre+(row-.5)*bay
   const xc=x0+length/2
   // Longitudinal I-girders and continuous Warren lattice at the valleys.
   box(xc,3.65,z,length,.36,.15,iron)
   for(const h of [3.45,3.86,5.33])box(xc,h,z,length+.12,.085,.38,edge)
   box(xc,4.03,z,length,.12,.32,dark)
   for(let i=0;i<spans;i++){
     const x=x0+i*step
     for(const side of [-.138,.138]){
       beam([x,i%2?5.31:4,z+side],[x+step,i%2?4:5.31,z+side],.085,iron)
     }
     if(i%2===1)box(x,4.69,z,.1,1.35,.35,iron)
     box(x,3.65,z,.046,.36,.32,edge)
   }
   for(const i of columns){
     // The southern corner is carried by the lift frame above the stair opening.
     if(!triple&&row===1&&i===columns.at(-1))continue
     const x=x0+i*step-.55
     box(x,.215,z,.98,.43,.98,stone)
     box(x,.45,z,.84,.075,.84,limestone)
     box(x,.54,z,.64,.12,.64,dark)
     box(x,2,z,.33,2.93,.33,iron)
     for(const s of [-1,1]){
       for(const t of [-1,1]){
         box(x+s*.19,2,z+t*.19,.095,2.88,.095,edge)
         beam([x+s*.2,.92,z+t*.2],[x+s*.29,.58,z+t*.29],.07)
       }
       for(const axis of [0,2]){
         const a=[x,2.65,z],b=[x,3.45,z]
         b[axis]+=s*.93
         beam(a,b,.136,iron)
       }
       const lz=z+s*.91
       beam([x,3.31,z],[x,3.12,lz],.052)
       part(globe,[x,3,lz],[.27,.23,.27],opal)
       part(taper,[x,3.19,lz],[.28,.105,.28],edge)
       part(rod,[x,2.99,lz],[.275,.033,.275],dark)
       part(rod,[x,2.755,lz],[.062,.07,.062],iron)
     }
     for(const h of [.65,1.22,2.57,3.32,3.44])box(x,h,z,.56,.065,.56,edge)
   }
 }
 if(!triple)return
 // The southern taxi lane has a pair of small circular stopping restrictions.
 for(const i of [19,27]){
   const x=x0+i*step-.55,z=centre+1.5*bay+.37
   const normal=new T.Vector3(.55,0,.835).normalize()
   const rot=new T.Quaternion().setFromUnitVectors(up,normal)
   for(const [r,offset,c] of [[.33,0,0xbab9af],[.31,.025,0xb6332e],[.25,.05,0x16518b]]){
     part(disc,[x+offset*.55,2.12,z+offset*.835],[r,.03,r],c,rot)
   }
   beam([x-.132,2.33,z+.18],[x+.22,1.91,z-.045],.065,0xc13832)
 }
 // The low bollards mark the two outer rows, clear of the pedestrian routes.
 for(const s of [-1,1])for(let i=0;i<=14;i++){
   const x=x0+1.6+i*2.08,z=centre+s*(bay*1.5+1.05)
   // Local offsets, before the rotation into the station frame.
   if(x>6&&x<19.5)continue
   part(taper,[x,.42,z],[.105,.84,.105],iron)
   part(rod,[x,.75,z],[.082,.04,.082],cap)
 }
}

// The masonry portal is part of the end of the east-west hall. Keep the
// floor and the main walking axis below the high window unobstructed.
export function gateway(){
 const shop=workshop('Kirchenallee · Wandelhalle portal')
 const {part,beam,box,finish}=shop,finishMetal=sheetMetal(shop)
 const x=61.35
 const glass=0x465659,frame=0x363f40
 // Jointed ashlar piers, cornices and splayed jambs.
 function masonry(cx,z,width,depth,base,h){
   box(cx,base+h/2,z,width,h,depth,stone)
   const courses=Math.round(h/.38)
   for(let j=0;j<courses;j++){
     const y=base+h*(j+.5)/courses
     const m=Math.ceil(depth/.87)
     for(let i=0;i<m;i++){
       const t=(Math.sin(j*47.7+i*19.7+cx)*.5+.5)
       const col=new T.Color(0x95836b).lerp(new T.Color(0xb7a58d),t)
       box(cx+width/2+.011,y,z+((i+.5)/m-.5)*depth,.035,h/courses-.022,depth/m-.02,col)
     }
   }
 }
 const z0=centre
 // Keep the vault open above the entrance stairs. Line the returns
 // below the high windows without filling the volume behind the arch.
 for(const side of [-1,1])box(50.1,7.86,z0+side*12.89,20.2,6.8,.22,glass)
 box(x,4.52,z0,.48,.56,25.6,frame)
 // Recessed transom lights and paired, open entrance bays.
 for(let i=-9;i<=9;i++){
   box(x,3.83,z0+i,.12,.87,.94,0x4d6265)
   box(x+.12,3.83,z0+i+.49,.12,.95,.056,dark)
 }
 for(const h of [3.36,4.29])box(x,h,z0,.29,.12,19.5,iron)
 for(const s of [-1,1]){
   for(const offset of [2.91,6.65,8.56,9.52]){
     const z=z0+offset*s
     box(x,1.71,z,.18,3.34,.9,glass)
     for(const side of [-.445,.445])box(x+.09,1.71,z+side,.12,3.34,.072,iron)
     for(const h of [.22,1.21,2.85])box(x+.09,h,z,.1,.095,.92,edge)
   }
   for(const offset of [3.8,7.6]){
     const z=z0+offset*s
     box(x+.18,3.22,z,.79,.19,.76,bronze)
     box(x+.18,.32,z,.79,.64,.76,stone)
     part(globe,[x+.63,2.89,z],[.18,.18,.18],opal)
   }
 }
 for(let i=-12;i<=12;i++){
   const height=12.3+Math.sqrt(1-(i/13)**2)*7.2
   box(x-.35,(height+5)*.5,z0+i,.48,height-5,1.02,i%3?glass:0x516063)
   box(x-.035,(height+5)*.5,z0+i,.09,height-5,.068,0x899190)
 }
 for(let y=5;y<19.55;y+=1.46){
   const w=y<=12.3?25.7:Math.sqrt(1-((y-12.3)/7.2)**2)*25.9
   box(x,y,z0,.105,.068,w,0x818982)
 }
 // The inside face seen from the gallery stair has a broad low band
 // of glazing set into a deep return below the high gridded window.
 // Keep the transom above the three open bays and the raised threshold.
 box(x-.8,6.74,z0,.48,4.14,20.2,0x645c54)
 for(let i=-7;i<=7;i++){
   const v=z0+i*1.1
   box(x-1.07,6.13,v,.09,2.24,1.05,0x5d747d)
   shop.pane([x-1.13,5,v-.52],[x-1.13,5,v+.52],[x-1.13,7.23,v+.52],[x-1.13,7.23,v-.52],.68)
   box(x-1.17,6.1,v-.55,.16,2.3,.06,frame)
   box(x-1.2,5.32,v,.18,.48,1.04,i%4?0x374658:0x62615e)
 }
 for(const h of [4.9,5.63,7.28,8.75])box(x-1.15,h,z0,.21,.12,20.2,frame)
 for(let i=-9;i<=9;i++)box(x-1.05,8.01,z0+i*1.08,.04,1.34,.04,bronze)
 for(const s of [-1,1]){
   for(let j=0;j<10;j++)
     box(x-.42,.19+j*.38,z0+s*3.83,.48,.355,.78,j%2?stone:0x95836b)
 }
 for(const s of [-1,1]){
   masonry(x-1,z0+11.25*s,2.4,2.7,0,10.75)
   for(const dz of [3.8,7.6])box(x-.22,2.25,z0+dz*s,.64,4.5,.51,frame)
   // Broad station arch, with a shallower pointed sheet-metal gable above.
   const curve=t=>[x,9.3+10.55*Math.cos(t),z0+s*12.54*Math.sin(t)]
   for(let i=0;i<20;i++){
     const a=curve(i*pi/40),b=curve((i+1)*pi/40)
     beam(a,b,.72,bronze,.83)
     beam([x+.38,a[1]+.3,a[2]],[x+.38,b[1]+.3,b[2]],.115,dark)
   }
   const ridge=[x,21.65,z0],eave=[x,16.3,z0+s*13.4]
   beam(ridge,eave,1.08,copper,.75)
   beam([x+.55,ridge[1]+.4,ridge[2]],[x+.55,eave[1]+.4,eave[2]],.19,dark)
   // Close the side of the pitched roof above the old arcade.
   box(50.6,13.83,z0+s*13.02,21.5,5.25,.44,copper)
   for(let j=0;j<13;j++){
     box(40.9+j*1.6,13.9,z0+s*13.27,1.48,3.78,.09,glass)
     box(41.7+j*1.6,13.9,z0+s*13.34,.1,3.85,.08,cap)
   }
   for(const h of [11.77,14.4,15.92])box(50.6,h,z0+s*13.34,21.55,.12,.17,edge)
   const roof=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),s*Math.atan2(5.35,13.4))
   part(cube,[50.6,18.96,z0+s*6.7],[21.5,.34,14.55],0x514f50,roof)
   for(let i=0;i<27;i++){
     const u=(i+.5)/27
     const top=21.55-u*5.35
     const bottom=9.27+10.45*Math.sqrt(1-u*u)
     if(top>bottom)box(x-.18,(top+bottom)/2,z0+s*u*13.15,.84,top-bottom,.5,bronze)
   }
 }
 // Small south lantern and the open clock belfry to the north.
 for(const s of [-1,1]){
   const big=s<0,z=z0+(big?-15.21:13.9),cx=big?58.63:59.9,r=big?3.16:1.76
   const h=big?24.39:19.2
   if(big){
     masonry(cx,z,2*r,2*r,0,9.6)
     for(const i of [-1,1])for(const j of [-1,1]){
       masonry(cx+i*2.15,z+j*2.15,2.02,2.02,9.6,h-9.6)
       box(cx+i*3.13,17.95,z+j*3.13,.22,16.85,.22,limestone)
     }
     // The belfry is open above its sill. Narrow lights flank the upper arch.
     for(const side of [-1,1]){
       box(cx+side*2.35,11.35,z,1.58,3.54,2.31,stone)
       box(cx,11.35,z+side*2.35,2.31,3.54,1.58,stone)
       box(cx,21.42,z+side*2.64,2.31,1.25,1.04,stone)
       for(const dx of [-.38,.38])box(cx+dx,22.94,z+side*2.63,.19,2.02,.92,limestone)
       for(const dx of [-1.12,1.12])box(cx+dx,17.1,z+side*3.16,.13,7.88,.21,limestone)
       for(let j=0;j<12;j++){
         const pt=t=>[cx+1.12*Math.cos(t),19.94+1.03*Math.sin(t),z+side*2.9]
         beam(pt(j*pi/12),pt((j+1)*pi/12),.23,limestone,.55)
       }
     }
     box(cx,23.74,z,6.32,1.3,6.32,stone)
     for(const side of [-1,1])for(let i=0;i<12;i++){
       const pt=t=>[cx+side*2.3,21.89+1.3*Math.sin(t),z+1.49*Math.cos(t)]
       beam(pt(i*pi/12),pt((i+1)*pi/12),1.68,stone,.72)
     }
     for(const y of [.42,8.92,9.32,13.04,24.39])box(cx,y,z,6.67,.27,6.67,limestone)
     for(const dx of [-1,1])for(const dz of [-1,1]){
       for(let j=0;j<47;j++)box(cx+dx*3.04,.268+j*.518,z+dz*3.04,.49,.5,.49,j%3?limestone:stone)
       box(cx+dx*3.11,18,z+dz*1.14,.36,9.6,.31,limestone)
     }
     clockCrown(shop,cx,z,true)
     continue
   }
   masonry(cx,z,3.55,3.55,0,h)
   for(const y of [.35,9.4,18.6,19.2])box(cx,y,z,3.8,.22,3.8,limestone)
   const base=19.3,size=1.97
   part(oct,[cx,base+1.48,z],[size,3,size],copper)
   part(oct,[cx,base+2.05,z],[size+.015,1.48,size+.015],dark)
   for(let j=0;j<16;j++){
     const theta=j*pi/8
     box(cx+.975*size*Math.cos(theta),base+1.76,z+.975*size*Math.sin(theta),.125,2.25,.125,bronze)
   }
   for(const dy of [0,.28,1.29,2.94])part(oct,[cx,base+dy,z],[size+.13,.15,size+.13],bronze)
   part(taper,[cx,base+3.46,z],[size+.12,1.05,size+.12],copper)
   part(cone,[cx,base+4.49,z],[size*.75,1,size*.75],bronze)
   const top=base+5
   part(rod,[cx,top+.51,z],[.066,1.32,.066],dark)
   part(globe,[cx,top+.96,z],[.16,.2,.16],dark)
 }
 // Register the portal axis and the belfry to the LGV ground ring.
 finishMetal()
 const g=finish()
 g.rotation.y=Math.atan2(2.13,32.48)
 g.position.set(67.8,0,-86.55).sub(new T.Vector3(x,0,z0).applyQuaternion(g.quaternion))
 return g
}

export function forecourt(walk=false){
 const {box,beam,finish}=workshop('Kirchenallee · paving')
 // The shared pierced deck carries the paving under the two escalators.
 const grey=new T.Color(0x98948c),warm=new T.Color(0xc8c3b9)
 for(let i=0;i<28;i++)for(let j=0;j<31;j++){
   const x=61+i*2,z=-123+j*2
   // The walking model carries the arcade tiles up to the portal.
   if(walk&&x<68&&z>=-97&&z<=-77)continue
   if(z<=-97&&z>=-107&&x>=83&&x<=91)continue
   const checker=z< -107||x>99
   const color=grey.clone().lerp(warm,.43+.09*Math.sin(i*17+j*53)+(checker?((i+j)%2?.29:-.21):0))
   const shade=T.MathUtils.smoothstep(Math.max(Math.abs(x-87)-18.9,Math.abs(z+88)-17.3),-2,2)
   color.multiplyScalar(.53+.47*shade)
   if(z> -74&&x<99)color.copy(new T.Color(0x918e8a)).multiplyScalar(.95+.04*Math.sin(i+3*j))
   box(x,.04,z,1.994,.14,1.994,color)
 }
 // Curb at the taxi approach. Leave pedestrian gaps on each end.
 box(76.5,.13,-74.18,30,.14,.245,0xb2aa9c)
 for(let x=62;x<92;x+=1.2)box(x,.185,-74.18,.019,.04,.244,stone)
 for(const x of [68,79,90]){
   box(x,.122,-70.05,2,.02,.28,0xd7d4c8)
   for(const s of [-1,1])beam([x+.94,.135,-70.05],[x+.43,.135,-70.05+s*.48],.12,0xd7d4c8)
 }
 return finish()
}
