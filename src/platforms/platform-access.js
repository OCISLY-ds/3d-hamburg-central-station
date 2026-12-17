import * as T from 'three'
import {workshop} from '../core/workshop.js'
import {flightWidth} from '../plans/paths.js'
import {board,studdedTile} from '../core/finishes.js'
import {northBank,hallBank,hallLifts} from '../plans/wandelhalle-plan.js'
import {platforms,tunnelBank,suburbanBank} from '../plans/platform-plan.js'
import {southBank,dammBanks,dammStair} from '../plans/suedsteg-plan.js'

const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
const steel=0x46525a,aluminium=0x9ca5a6,chrome=0xc6cbca,black=0x202830
const stone=0xa3a59f,ivory=0xf1eddd,yellow=0xe8b244
const light=new T.MeshBasicMaterial({color:0xfff4d6})
const green=new T.MeshBasicMaterial({color:0x72e7ae})

// These OSM step counts include the exposed portion of moving stairs.
// Elsewhere the pitch and trim are visual estimates.
const treads={
 44646029:38,28686969:28,319601448:28,319601451:32,343003124:33,
 343003129:29,343003137:28,343244055:35,
 28686971:38,343244060:38,343244075:38,343244080:38,343244047:38,
 28686956:32,343003150:34,343003138:34,343003143:34,
 343003144:32,343003147:32,343003148:31,343003135:32
}

// This includes the upper flight of the stacked S-Bahn accesses.
// Leave the lower tunnel and outdoor bridge stairs to their own builders.
export function platformFlight(y,v,type,ref){
 return (y===.76||y===.96)&&v===8&&type!=='lift'&&!dammStair(ref)
}

export function platformAccess({edges,nodes}){
 const shop=workshop('Bahnsteige · fixed and moving stairs')
 landings(shop)
 for(const {a,b,type,halfWidth,ref} of edges){
   const [lo,hi]=[nodes[a],nodes[b]].sort((p,q)=>p[1]-q[1])
   if(!platformFlight(lo[1],hi[1],type,ref))continue
   const [x,y,z]=lo,dx=hi[0]-x,dz=hi[2]-z,rise=hi[1]-y
   const run=Math.hypot(dx,dz),length=Math.hypot(run,rise)
   const theta=Math.atan2(dx,dz)
   const horizontal=new T.Quaternion().setFromEuler(new T.Euler(0,theta,0))
   const inclined=new T.Quaternion().setFromEuler(new T.Euler(-Math.atan2(rise,run),theta,0,'YXZ'))
   const moving=type==='escalator'||type==='reversible'
   const width=halfWidth?2*halfWidth:flightWidth(ref,type)
   const count=treads[ref]??Math.ceil(rise/.19)
   const step=run/count,up=rise/count
   function at(u,h,v){
     return [x+(dx*v+dz*u)/run,y+h,z+(dz*v-dx*u)/run]
   }
   function box(u,h,v,w,t,d,col){
     shop.part(cube,at(u,h,v),[w,t,d],col,horizontal)
   }
   function slope(u,h,w,t,col,trim=0){
     shop.part(cube,at(u,rise/2+h,run/2),[w,t,length-trim],col,inclined)
   }
   // The soffit follows the rise. The open space below the high end
   // remains usable where there is another flight directly beneath.
   slope(0,-.215,width,.38,moving?steel:0x797e7e,.26)
   const usable=width-(moving?.31:.1)
   for(let j=0;j<count;j++){
     // Centre each tread on the walking incline, keeping the route
     // ribbon clear even where the risers are over 20 cm high.
     const v=j*step,h=(j+.5)*up
     box(0,h-up/2-.022,v+step/2,usable,up+.044,step+.003,moving?0x4b5155:stone)
     const end=j===0||j===count-1
     box(0,h+.004,v+.03,usable,.012,.055,moving?yellow:end?ivory:0xc9cbc5)
     if(moving){
       box(0,h-up/2,v-.003,usable-.05,up-.023,.012,black)
       for(const side of [-1,1])box(side*(usable/2-.035),h+.006,v+step/2,.034,.013,step,yellow)
     }
   }
   for(const side of [-1,1]){
     const u=side*width/2
     if(moving){
       // Brushed side plate, dark rubber belt and inset glass above
       // the skirt. The balustrade returns at both comb plates.
       slope(u-side*.065,-.065,.24,.55,aluminium,.25)
       slope(u-side*.065,.262,.245,.07,steel,.17)
       slope(u-side*.07,.3,.135,.032,chrome,.15)
       const f=u-side*.065
       const edge=(v,h)=>at(f,h+rise*v/run,v)
       shop.pane(edge(0,.27),edge(run,.27),edge(run,1),edge(0,1),.98)
       slope(f,1,.128,.091,black)
       slope(f,.92,.07,.033,chrome)
       for(const end of [0,1]){
         const h=rise*end,v=run*end,dir=end?1:-1
         box(f,h+.43,v+dir*.155,.165,.86,.33,aluminium)
         box(f,h+.98,v+dir*.1,.13,.09,.25,black)
         for(let j=0;j<7;j++){
           const p=i=>at(f,h+.672+.31*Math.cos(i*Math.PI/7),v+dir*(.2+.31*Math.sin(i*Math.PI/7)))
           shop.beam(p(j),p(j+1),.091,black,.116)
         }
         box(f,h+.56,v+dir*.326,.098,.105,.018,green)
       }
     }else{
       // Stainless handrails on closely spaced vertical pickets.
       slope(u,.035,.126,.39,steel,.14)
       slope(u,1.04,.086,.073,chrome)
       slope(u,.94,.062,.047,steel)
       const bars=Math.ceil(run/.15)
       for(let j=0;j<=bars;j++){
         const t=j/bars,w=j%8===0?.062:.028
         box(u,rise*t+.568,run*t,w,.87,w,steel)
       }
       for(const h of [.72,.94])slope(u-side*.1,h,.046,.048,chrome)
       for(let j=0;j<=bars;j+=8)for(const h of [.72,.94])
         box(u-side*.05,rise*j/bars+h,run*j/bars,.1,.036,.038,steel)
       for(const v of [0,run])box(u,v?rise+.51:.51,v,.095,1.02,.089,aluminium)
     }
   }
   for(const end of [0,1]){
     const h=rise*end,v=run*end,dir=end?1:-1
     if(moving){
       box(0,h+.014,v+dir*.3,usable+.16,.035,.59,aluminium)
       box(0,h+.037,v+dir*.081,usable,.015,.15,yellow)
       for(let i=1;i<=5;i++)box(0,h+.035,v+dir*(.15+.073*i),usable,.011,.014,steel)
       for(const s of [-1,1])box(s*(usable/2+.033),h+.034,v+dir*.34,.044,.024,.44,light)
     }else{
       box(0,h+.014,v+dir*.067,usable,.023,.134,ivory)
     }
   }
 }
 return shop.finish()
}

// Both modes use the same fixed enclosure. The walk model adds the
// moving floor and gates. S-Bahn lifts have opposite upper and lower
// approaches. Mainline lifts open south on both levels.
const glass=new T.MeshBasicMaterial({color:0x6799ab,transparent:true,opacity:.27,depthWrite:false})
const back=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)
const blue=0x20385d
function label(shop,x,y,z,side,w,text,lines=''){
 if(typeof document==='undefined')return
 shop.part(plane,[x,y,z],[w,.47,1],board(text,lines,'#163364'),side<0?back:undefined)
}
function shaft(shop,n,h,x,z){
 const {box}=shop,top=10.72,mid=(top+h)/2,r=n<5?1.07:1.13
 const streetSide=n<5?-1:1
 for(const s of [-1,1]){
   const u=x+s*r
   box(u,mid,z,.052,top-h,2*r,glass)
   box(u,mid,z,.067,top-h,.14,steel)
   for(const v of [-r,r])box(u,mid,z+v,.082,top-h,.082,steel)
   for(const y of [h+.21,h+2.55,5.2,6.54,8.16,10.58]){
     box(u,y,z,.095,.105,2*r,steel)
     if(y!==8.16&&y!==h+.21)box(x,y,z+s*r,2*r,.105,.093,steel)
   }
   const low=s===1?h+2.43:h,high=s===streetSide?8:top
   box(x,(low+high)/2,z+s*r,2*r,high-low,.048,glass)
 }
 for(const [side,y] of [[1,h],[streetSide,8]]){
   for(const s of [-1,1])box(x+s*(r-.11),y+1.19,z+side*r,.19,2.38,.114,aluminium)
   box(x+r-.13,y+1.24,z+side*(r+.062),.13,.37,.036,black)
   box(x+r-.13,y+1.25,z+side*(r+.085),.075,.064,.022,green)
   box(x,y+2.57,z+side*r,2*r,.51,.123,blue)
   const destination=y===8?'↓ Gleis '+n+' / '+(n+1):n===1?'↑ Kirchenallee':'↑ Nordsteg'
   label(shop,x,y+2.57,z+side*(r+.065),side,2*r-.06,destination,n<5?'S':'')
 }
 box(x,top,z,r*2+.18,.15,r*2+.18,steel)
}

function landings(shop){
 const {box}=shop
 for(const platform of platforms){
   const {n,h}=platform
   const south=southBank(n),name='Gleis '+n+' / '+(n+1)
   const lift=n===1?tunnelBank:n===3?suburbanBank:hallLifts.find(l=>l.n===n)
   shaft(shop,n,h,lift.x??lift.lift,lift.z)
   // Signs face the person approaching the foot. The upright pair
   // sits on the fixed stair's stringers, clear of the two edge aisles.
   function lower(x,z,side,half,destination,suspended=false){
     const y=h+3.08,w=3.24
     box(x,y,z,w,.57,.17,blue)
     label(shop,x,y,z+side*.088,side,w-.06,'↑  '+destination)
     label(shop,x,y,z-side*.088,-side,w-.06,name,n<5?'S':'')
     box(x,y-.294,z,w-.19,.035,.092,light)
     for(const s of [-1,1]){
       const top=n===1?6.67:6.7
       if(suspended)box(x+s*half,(y+top)/2,z,.06,top-y,.065,steel)
       else box(x+s*half,(h+y)/2,z,.083,y-h,.09,steel)
     }
   }
   // The platform numbers belong on the aisle side, above the lip
   // of the deck. Both directions remain readable from the stairs.
   function upper(x,z,side,half,exit){
     const post=half+.42,w=2*post+.24
     for(const s of [-1,1])box(x+s*post,9.5,z,.15,3,.15,steel)
     box(x,11,z,w,.7,.25,blue)
     label(shop,x,11,z+side*.128,side,Math.min(w-.08,3.54),name+'   ↓',n<5?'S':'')
     label(shop,x,11,z-side*.128,-side,3.54,'↑  '+exit)
   }
   if(n>=5){
     const {steps,top,foot,stairHalf,half,center}=northBank(n)
     lower(steps,foot-.15,1,stairHalf,'Nordsteg')
     upper(center,top-1,-1,half,'Nordsteg')
   }else{
     const x=(lift.steps+lift.moving)/2
     const exit=n===1?'Kirchenallee':'Nordsteg'
     lower(x,lift.foot+.76,1,1.1,exit,n===1)
     upper(x,lift.top-.46,-1,(lift.moving-lift.steps)/2+.56,exit)
   }
   if(n===1){
     lower(73,52.4,-1,1.14,'Südsteg',true)
     lower(72.5,82.6,1,1.14,'Südsteg',true)
   }else{
     const {front,x,foot}=south
     lower(front.steps,front.foot+.17,-1,front.stairHalf,'Südsteg')
     upper(front.center,front.top+1,1,2,'Südsteg')
     lower(x,foot+.63,1,1.12,'Südsteg',true)
   }
   if(n===7)lower(2.17,hallBank.foot-.33,-1,1.15,'Wandelhalle',true)
   if(n>=5)thresholds(shop,platform,lift,south)
 }
}

// Estimated transverse strips on the mainline islands. Join the two
// longitudinal inlays even on a skewed landing. Ribs run in the travel
// direction, with a studded field where a path turns toward a flight.
const tile=new T.PlaneGeometry().rotateX(-Math.PI/2)
function thresholds(shop,{n,h,left,right},lift,south){
 const textured=typeof document!=='undefined'
 const field=textured?studdedTile():0x575551
 function cross(x,z,sign,lanes=[0],angle=0){
   const c=Math.cos(angle),s=Math.sin(angle)
   const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle)
   const put=(u,v,w,d,y,col)=>shop.part(tile,[x+c*u+s*v,h+y,z+c*v-s*u],[w,1,d],col,rot)
   const v=1.15*sign
   function inset(edge,side){
     let u=0
     for(let i=0;i<4;i++)u=(edge(z+c*v-s*u)+side*.84-x-s*v)/c
     return u
   }
   const a=inset(left,1),b=inset(right,-1)
   put((a+b)/2,v,b-a,.3,.013,0x4c4946)
   for(let i=-2;i<=2;i++)put((a+b)/2,v+i*.058,b-a,.03,.015,0x6a6862)
   for(const u of lanes){
     put(u,v/2,.32,Math.abs(v),.014,0x514f4c)
     for(let i=-2;i<=2;i++)put(u+i*.06,v/2,.032,Math.abs(v),.016,0x696963)
     put(u,v,.6,.6,.019,field)
     put(u,sign*.29,.83,.57,.018,field)
   }
 }
 const north=northBank(n)
 cross(north.steps,north.foot,1)
 cross(lift.x,lift.z+1.14,1)
 cross(south.front.steps,south.front.foot,-1)
 cross(south.steps,south.foot,1)
 if(n===7)cross(hallBank.flights[0].base,hallBank.foot,-1)
 const damm=dammBanks.find(row=>row.n===n)
 cross(damm.footX,damm.footZ,1,damm.lanes,damm.angle)
}
