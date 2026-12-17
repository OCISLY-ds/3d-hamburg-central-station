import * as T from 'three'
import {workshop,mid} from '../core/workshop.js'
import {sheetMetal} from '../core/facade.js'
import {platformFor} from '../plans/platform-plan.js'

// Roof sections in the LoD3 frame, west to east. Each row crosses
// the low central gutter between the two wings. Coordinates in XYZ.
// At Steintordamm the older roof solids continue under the bridge.
// Trim the first section at the new stairs (OSM 343243988/343244032).
// Only the roof references are measured. Framing, posts and lamps
// below are estimates. The GML ground faces would enclose the platforms.
// 13/14 has continuous outer and valley edges. Only its east wing
// has intermediate survey vertices. Intersect the other three edges
// with each of those cross sections, keeping the small transverse skew.
const westHead=[[-55.537,6.868,105.091],[-51.345,6.484,105.698],[-50.212,6.480,105.869],[-45.686,6.868,106.536]]
const westTail=[[-73.132,7.243,235.288],[-70.874,6.934,235.672],[-69.745,6.930,235.865],[-67.658,7.243,236.219]]
function westRow(east){
 const t=(east[2]-westHead[3][2])/(westTail[3][2]-westHead[3][2])
 return [...westHead.slice(0,3).map((v,j)=>mid(v,westTail[j],t)),east]
}
const southRow=[[-37.715,7.151,129.188],[-35.525,6.727,129.554],[-30.531,6.711,130.441],[-28.514,7.155,130.800]]
export const platformRoofs=[
 {n:7,id:'DEHHALKAJ00059g6',sections:[
   [[-35.592,6.208,-203.762],[-31.666,5.833,-204.508],[-27.920,6.208,-205.220]],
   [[-23.275,6.208,-170.717],[-18.680,5.833,-170.522],[-14.850,6.208,-172.120]],
   [[-21.028,6.208,-164.962],[-16.369,5.833,-164.880],[-12.513,6.208,-166.414]],
   [[-18.149,6.208,-157.246],[-13.473,5.833,-157.303],[-9.576,6.208,-158.732]],
   [[-15.406,6.208,-149.479],[-10.782,5.833,-149.650],[-6.848,6.208,-150.974]],
   [[-13.437,6.208,-143.624],[-8.895,5.833,-143.853],[-4.940,6.208,-145.111]],
   [[-11.845,6.208,-138.253],[-7.263,5.833,-138.553],[-2.823,6.208,-138.843]]
 ]},
 {n:11,id:'DEHHALKA5fR0007x',sections:[
   [[-36.005,7.151,115.588],[-33.425,6.727,115.951],[-28.149,6.711,116.743],[-26.127,7.155,117.073]]
     .map((v,j)=>mid(v,southRow[j],.82)),
   southRow,
   [[-39.672,7.151,141.815],[-37.625,6.727,142.166],[-32.812,6.711,142.937],[-30.796,7.155,143.308]],
   [[-40.977,7.151,149.701],[-39.111,6.727,150.051],[-34.290,6.711,150.905],[-32.278,7.155,151.289]],
   [[-43.555,7.301,163.520],[-41.689,6.877,163.873],[-36.984,6.861,164.716],[-34.974,7.305,165.109]],
   [[-46.142,7.301,176.952],[-44.278,6.877,177.314],[-39.621,6.861,178.138],[-37.610,7.305,178.530]],
   [[-49.181,7.301,192.499],[-47.318,6.877,192.863],[-42.639,6.861,193.696],[-40.629,7.305,194.092]],
   [[-52.321,7.451,208.544],[-50.457,7.027,208.904],[-45.873,7.011,209.82],[-43.864,7.455,210.222]],
   [[-55.290,7.451,224.180],[-53.430,7.027,224.563],[-49.015,7.011,225.498],[-47.010,7.455,225.923]],
   [[-58.420,7.386,237.184],[-56.344,7.103,237.627],[-51.930,7.086,238.568],[-49.725,7.386,239.038]]
 ]},
 {n:13,id:'DEHHALKA5fR0007w',sections:[
   westRow([-48.68,6.94,125.2]),
   westRow([-50.595,7.041,136.285]),
   westRow([-50.852,7.011,141.786]),
   westRow([-53.375,7.011,156.058]),
   westTail
 ]}
]
export function canopyAt(n,z){
 const roof=platformRoofs.find(r=>r.n===n)
 if(!roof)return
 const {sections}=roof
 if(z<sections[0][1][2]||z>sections.at(-1)[1][2])return
 const i=Math.max(1,sections.findIndex(row=>row[1][2]>=z))
 const [a,b]=[sections[i-1],sections[i]]
 const t=(z-a[1][2])/(b[1][2]-a[1][2])
 return a.map((v,j)=>mid(v,b[j],t))
}

const dark=0x343f46,zinc=0x818786,fascia=0xb3b6b0
const lamp=new T.MeshBasicMaterial({color:0xfff6d5})
const drop=([x,y,z],h)=>[x,y-h,z]
export function platformCanopies(){
 const shop=workshop('Outer platform roofs · LoD3 sections')
 const {box,beam}=shop,finish=sheetMetal(shop)
 for(const {n,sections} of platformRoofs){
   const {h,axis}=platformFor(n)
   const start=sections[0][1][2],end=sections.at(-1)[1][2]
   const count=Math.ceil((end-start)/10.5)
   for(let j=1;j<sections.length;j++){
     const a=sections[j-1],b=sections[j]
     for(let k=1;k<a.length;k++){
       const p=a[k-1],q=a[k],u=b[k-1],v=b[k]
       shop.sheet(p,u,v,q,zinc)
       shop.sheet(drop(p,.21),drop(q,.21),drop(v,.21),drop(u,.21),0xabaea8)
       const seams=Math.ceil(Math.abs(q[0]-p[0])/.62)
       for(let i=0;i<seams;i++)beam(mid(p,q,i/seams),mid(u,v,i/seams),.033,0x646e6d)
       if(j===1)shop.sheet(p,q,drop(q,.21),drop(p,.21),fascia)
       if(j===sections.length-1)shop.sheet(u,v,drop(v,.21),drop(u,.21),fascia)
     }
     for(const k of [0,a.length-1]){
       shop.sheet(a[k],b[k],drop(b[k],.26),drop(a[k],.26),fascia)
       beam(drop(a[k],.25),drop(b[k],.25),.086,dark)
       const t=k?.76:.24
       const u=mid(a[0],a.at(-1),t),v=mid(b[0],b.at(-1),t)
       beam(drop(u,.85),drop(v,.85),.17,dark)
       beam(drop(u,.96),drop(v,.96),.092,lamp)
     }
   }
   for(let j=0;j<count;j++){
     const z=start+(j+.5)*(end-start)/count
     const row=canopyAt(n,z)
     const x=axis(z),y=row[1][1]-.42
     box(x,(h+y)/2,z,.24,y-h,.37,dark)
     for(const side of [-1,1])box(x+side*.124,(h+y)/2,z,.048,y-h,.49,zinc)
     box(x,h+.19,z,.51,.38,.65,0x777775)
     for(let k=1;k<row.length;k++)beam(drop(row[k-1],.32),drop(row[k],.32),.25,dark)
     for(const t of [.24,.76]){
       const u=mid(row[0],row.at(-1),t)
       beam([x,y-1.42,z],drop(u,.81),.14,dark)
       beam(drop(u,.49),drop(u,.85),.091,zinc)
     }
   }
 }
 finish()
 return shop.finish()
}
