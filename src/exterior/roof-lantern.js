import {workshop} from '../core/workshop.js'
import {sheetMetal} from '../core/facade.js'

// Upper edge of the continuous lantern, in local station metres. The
// centre of the LGV roof ribbon bows east of the line joining its ends.
const eaves=[
 [-1.70,-68.81,1.57,-69.03],[-1.36,-63.63,1.91,-63.84],
 [-.76,-53.27,2.50,-53.44],[-.29,-42.92,2.98,-43.05],
 [.06,-32.54,3.33,-32.63],[.30,-22.16,3.57,-22.21],
 [.41,-11.78,3.69,-11.79],[.43,-6.58,3.70,-6.58],
 [.41,-1.39,3.68,-1.37],[.36,3.8,3.64,3.84],
 [.18,14.18,3.45,14.25],[.04,19.37,3.31,19.46],
 [-.32,29.74,2.95,29.87],[-.81,40.1,2.46,40.27],
 [-1.41,50.46,1.86,50.67],[-1.77,55.8,1.50,56.02]
]
const dark=0x34363c,trim=0x73787b,zinc=0x58555a

export function roofLantern(arc){
 const shop=workshop('Train shed · curved roof lantern')
 const finish=sheetMetal(shop)
 const {beam,sheet}=shop
 const top=38.652
 function section([x,z,u,v]){
   const high=[(x+u)/2,38.95,(z+v)/2]
   return [[x,36.57,z],[x,top,z],high,[u,top,v],[u,36.57,v]]
 }
 const rings=eaves.map(section)
 for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i]
   for(let j=0;j<4;j++)sheet(a[j],a[j+1],b[j+1],b[j],j===0||j===3?dark:zinc)
   for(const j of [1,2,3])beam(a[j],b[j],.09,trim)
   for(const j of [0,4]){
     const upper=j===0?1:3
     for(const y of [37.34,37.68,38.02,38.36]){
       beam([a[j][0],y,a[j][2]],[b[j][0],y,b[j][2]],.063,zinc)
     }
     beam(a[j],a[upper],.096,trim)
   }
 }
 for(const [a,b,c,d,e] of [rings[0],rings.at(-1)]){
   sheet(a,b,d,e,dark);sheet(b,c,d,d,zinc)
   beam(b,c,.085,trim);beam(c,d,.085,trim)
 }
 // Keep the 48 lights in each row. Follow the measured sweep in plan,
 // seating the frames on the regular truss profile used in the interior.
 const support=Array.from({length:6},(_,i)=>arc(i))
 function point(x,z,h){
   const u=Math.abs(x),i=support.findIndex((p,i)=>i>0&&p[0]>=u)
   const [a,b]=support[i-1],[c,d]=support[i]
   return [x,b+(d-b)*(u-a)/(c-a)+h,z]
 }
 for(let k=0;k<48;k++){
   const z=-67.12+k*2.568
   const x=2.06-.000558*(z+6.5)**2
   const angle=Math.atan(.001116*(z+6.5))
   const c=Math.cos(angle),s=Math.sin(angle)
   for(const offset of [-8.44,-4.25,4.25,8.44]){
     const p=(u,v,h)=>point(x+(offset+u)*c-v*s,z+(offset+u)*s+v*c,h)
     const corners=(w,d,h)=>[p(-w,-d,h),p(w,-d,h),p(w,d,h),p(-w,d,h)]
     const base=corners(1.48,.81,.065),rim=corners(1.48,.81,.35)
     for(let i=0;i<4;i++){
       const j=(i+1)%4
       sheet(base[i],base[j],rim[j],rim[i],dark)
     }
     sheet(...rim,dark)
     sheet(...corners(1.36,.71,.378),0xb6c4c6)
     beam(p(-1.39,0,.39),p(1.39,0,.39),.045,trim)
   }
 }
 finish()
 return shop.finish()
}
