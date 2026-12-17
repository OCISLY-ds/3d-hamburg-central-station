import {moe,southBanks,southFront,southBack} from './suedsteg-plan.js'
import {opal} from './sunset.js'
import {board} from './finishes.js'
import {PlaneGeometry} from 'three'

// IMG_8270, 8275–8284. A continuous dark fascia bridges the stair
// openings. Glazing is backed by closed, anonymous shop footprints.
export function suedsteg({box:part}){
 const dark=0x32383e,metal=0x92979a,stone=0xe6dac4
 // Shear the storefront line to follow the registered south wall.
 // Landings stay square to the flights. The short jambs cover the
 // transition between the two bearings at each end of a block.
 const depth=southBack(0)-southFront(0),mid=depth/2
 const slope=.085,angle=-Math.atan(slope)
 function block(a,b){
   function box(x,y,z,w,h,d,col){
     part(x,y,z+southFront(x),w*Math.hypot(1,slope),h,d,col,0,0,undefined,angle)
   }
   const x=(a+b)/2,w=b-a
   box(x,10,mid,w,4,depth,dark)
   const count=Math.ceil(w/1.53),step=w/count
   for(let i=0;i<count;i++){
     const u=a+(i+.5)*step
     box(u,9.52,-.04,step-.085,2.7,.1,i%3?0x435b68:0x536874)
     box(u,8.34,-.08,step-.08,.4,.11,metal)
     box(u-step/2,9.52,-.12,.072,3,.12,dark)
     box(u,11.06,-.11,step-.14,.065,.09,opal)
   }
   for(const u of [a,b]){
     box(u,9.86,mid,.13,3.72,depth,stone)
     for(const y of [8.14,10.86])box(u,y,mid,.18,.16,depth,metal)
   }
   if(b===63.5){
     // The eastern end turns the corner toward the S1/2 approach.
     for(let i=0;i<5;i++){
       const z=(i+.5)*depth/5
       box(b+.09,9.61,z,.08,2.7,depth/5-.085,0x435b68)
       box(b+.11,10.98,z,.08,.07,depth/5-.12,opal)
     }
   }
   box(x,11.38,-.13,w,.59,.32,0x444749)
 }
 const face=new PlaneGeometry()
 function portal(a,b,n,southFront,back){
   const box=part
   const depth=back-southFront,mid=(southFront+back)/2
   box((a+b)/2,11.82,mid,b-a,.36,depth,stone)
   box((a+b)/2,9.89,back-.06,b-a,3.8,.12,0x646264)
   for(const y of [8.44,10.94])box((a+b)/2,y,back-.16,b-a,.11,.08,metal)
   // Suspend the header from the portal slab, also in the overview.
   box((a+b)/2,11.26,southFront-.24,b-a-.48,.55,.09,0x1b2b40)
   if(typeof document!=='undefined'){
     const label=board('Gleis '+n+' / '+(n+1)+'  ↓',n===3?'S':'')
     box((a+b)/2,11.26,southFront-.29,b-a-.56,.49,1,label,0,0,face,Math.PI)
   }
   for(const x of [a+.35,b-.35]){
     box(x,11.62,southFront-.24,.055,.42,.055,dark)
     box(x,11.82,southFront-.12,.06,.06,.32,dark)
   }
   for(let j=0;j<3;j++)box((a+b)/2,11.61,southFront+1+j*2.35,b-a-.55,.07,.22,opal)
 }
 let start=-57
 for(const {x,half,n,rear} of southBanks){
   const a=x-half-.43,b=x+half+.43
   block(start,a)
   portal(a,b,n,rear,southBack(x))
   start=b
 }
 block(start,63.5)
 const a=-57,b=63.5,x=(a+b)/2,span=(b-a)*Math.hypot(1,slope)
 const bar=(u,y,v,w,h,d,col)=>part(u,y,southFront(u)+v,w,h,d,col,0,0,undefined,angle)
 bar(x,13.13,-.05,span,2.26,.46,dark)
 for(const h of [11.99,13.95,14.24])bar(x,h,-.29,span,.085,.12,metal)
 for(let u=a;u<b;u+=2.2)bar(u,13.13,-.29,.045,2.2,.06,0x535456)
}

export function moePassage(box,walk){
 const {head,foot,z,half,level,lintel}=moe
 const run=head-foot,rise=8-level,angle=Math.atan2(rise,run)
 const mid=(head+foot)/2,h=(level+8)/2
 const iron=0x32383e,wall=0xc6b7a0
 // Match the top face, including its thickness, to the walking incline.
 box(mid+.09*Math.sin(angle),h-.09*Math.cos(angle),z,Math.hypot(run,rise),.18,half*2,0xa69d91,angle)
 for(const side of [-1,1]){
   const edge=z+side*half
   // Follow the underside of the ramp over track 14. A full skirt
   // down to the distant passage level would clip the carriage roofs.
   for(let j=0;j<12;j++){
     const y=level+rise*j/12-.16
     box(foot+run*(j+.5)/12,(y+9.1)/2,edge,run/12,9.1-y,.12,wall)
   }
   box(mid,h+.95,edge-side*.13,Math.hypot(run,rise),.075,.075,iron,angle)
   box((head+lintel)/2,9.1,edge,head-lintel,.09,.16,iron)
 }
 // Entrance frame faces back along Südsteg.
 for(const side of [-1,1])box(head,9.74,z+side*half,.32,3.48,.26,iron)
 box(head,11.24,z,.34,.54,2*half,iron)
 if(walk){
   box((head+lintel)/2,11.57,z,head-lintel,.22,half*2,wall)
   for(let i=0;i<5;i++)box(head-1.6-i*2.35,11.43,z,.22,.07,1.21,opal)
   // Below the last bay of the west arcade the ceiling drops to
   // street level. The lower corridor continues beyond the ramp.
   box((foot+lintel)/2,7.77,z,lintel-foot,.23,half*2,wall)
   box(-65.75,7.62,z,.22,.07,1.21,opal)
   box(lintel+.025,9.66,z,.18,3.6,half*2,wall)
   box(lintel+.025,7.88,z,.29,.12,half*2,iron)
   for(const side of [-1,1]){
     for(let j=0;j<8;j++)box(head-(j+.5)*(head-lintel)/8,9.58,z+side*(half-.085),.036,3.76,.048,0x9c9081)
     for(const y of [8.75,10,11.25])box((head+lintel)/2,y,z+side*(half-.085),head-lintel,.027,.038,0x9c9081)
   }
   for(const side of [-1,1])box((head+lintel)/2,10.3,z+side*half,head-lintel,2.4,.15,wall)
 }
}
