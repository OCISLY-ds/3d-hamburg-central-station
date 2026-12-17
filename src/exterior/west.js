import {moe} from '../plans/suedsteg-plan.js'
import * as T from 'three'
import {workshop,mid} from '../core/workshop.js'
import {sheetMetal,limestone} from '../core/facade.js'
import {section,masonry,sash,arcade,cap,clock,clockCrown} from '../core/masonry.js'
import {graphics} from './signs.js'
import {bike} from './southeast.js'

// Viewed from Steintorwall, local X runs south, local Z projects west.
// The LGV shop wall and upper glazing follow different curves and pitches.
// Coordinates below are pairs of station Z and distance west of the axis.
const wall=[[-50.55,63.14],[-34.12,62.41],[-17.68,62.02],[-1.22,61.98],
 [15.23,62.27],[31.67,62.89],[48.08,63.86]]
const vaultDepth=21,ribSpacing=2.26
const windows=[[-50.95,56.54],[-35.97,55.89],[-21.32,55.52],[-6.65,55.39],
 [7.82,55.49],[22.49,55.85],[36.97,56.45],[50.96,57.26]]
export const westBays=windows.map(([z])=>z)
// Surveyed apex Z and height. The apices are slightly off centre.
const peaks=[[-43,12.55],[-28.37,12.55],[-13.88,12.62],[.73,12.55],[15.3,12.55],[29.84,12.62],[44.38,12.55]]
const stone=0xae987a,trim=0xb9a588,ochre=0x93806a,cream=0xe0d5c1,iron=0x36393c
const bronze=0x60534a,edge=0x57595b,slate=0x49454a,black=0x212429,green=0x739788
const pi=Math.PI,up=new T.Vector3(0,1,0),yaw=a=>new T.Quaternion().setFromAxisAngle(up,a)
const cylinder=new T.CylinderGeometry(1,1,1,16),round=new T.CircleGeometry(1,40)
const post=(shop,x,y,z,r,h,col)=>shop.part(cylinder,[x,y,z],[r,h,r],col)

// Pointed upper light. A single section defines the reveal, back ribs,
// glazing and roof sheets so all mullions terminate on the same curve.
const curve=[[0,1],[.18,.922],[.38,.798],[.57,.65],[.74,.47],[.87,.29],[.956,.085],[1,0]]
function pointed(shop,r,base,spring,crown,depth,band,topColor,offset=0){
 const {box,beam,pane,sheet}=shop
 const point=(i,d,k=0,z=0)=>[offset+(d*(r-k)-offset)*curve[i][0],spring+curve[i][1]*(crown-spring-k),z]
 for(const d of [-1,1]){
   box(d*(r-band/2),(base+spring)/2,-.25,band,spring-base,.71,bronze)
   for(let i=1;i<curve.length;i++){
     const a=point(i-1,d),b=point(i,d),p=point(i-1,d,band),q=point(i,d,band)
     sheet(a,b,q,p,topColor)
     sheet(p,q,point(i,d,band,-.69),point(i-1,d,band,-.69),iron)
     if(depth)sheet(a,b,point(i,d,0,-depth),point(i-1,d,0,-depth),slate)
     for(const k of [0,.16*band,.86*band,band])beam(point(i-1,d,k,.043),point(i,d,k,.043),.089,k===0?iron:bronze,.14)
     for(let j=0;j<depth;j+=ribSpacing)beam(point(i-1,d,0,-j),point(i,d,0,-j),.107,edge)
     for(const z of [-4,-10,-15])if(-z<depth){
       beam(point(i-1,d,band,z),point(i,d,band,z),.16,iron)
       beam(point(i-1,d,band+.65,z),point(i,d,band+.65,z),.129,iron)
       beam(point(i-1,d,band,z),point(i,d,band+.65,z),.08,iron)
     }
     if(i===1&&depth){
       const end=Math.min(depth-1,15)
       const light=(k,z)=>{const a=point(k,d,0,z);a[1]+=k?.12:.56;return a}
       sheet(light(0,-2),light(1,-2),light(1,-end),light(0,-end),0x92a0a4)
       for(let j=2;j<=end;j+=.81)beam(light(0,-j),light(1,-j),.078,iron)
     }
   }
 }
 const radius=r-band
 function h(u){
   const t=Math.min(1,Math.abs(u-offset)/(radius-Math.sign(u-offset)*offset))
   const j=curve.findIndex(([p],i)=>i&&p>=t)
   const [a,b]=curve[j-1],[e,f]=curve[j]
   return spring+(b+(t-a)*(f-b)/(e-a))*(crown-spring-band)
 }
 const count=Math.ceil(radius/.55)
 for(let i=-count;i<=count;i++){
   const x=i*radius/count,t=h(x)
   box(x,(base+t)/2,-.43,i%4?.049:.14,t-base,.165,iron)
   if(i===count)break
   const u=x+radius/count
   pane([x,base,-.54],[u,base,-.54],[u,h(u),-.54],[x,t,-.54],-.48-.072*Math.cos(i*17))
 }
 for(let y=base+.058;y<crown-band;y+=1.02){
   let left=-radius,right=radius
   while(left<offset&&h(left)<y)left+=.05
   while(right>offset&&h(right)<y)right-=.05
   if(right>left)box((left+right)/2,y,-.4,right-left,.056,.134,iron)
 }
 box(0,base,-.01,2*r,.22,.38,bronze)
}

function shops(root){
 for(let i=1;i<wall.length;i++)section(root,'Steintorwall · shop arcade',wall[i-1],wall[i],(shop,w)=>{
   const {box}=shop,sign=graphics(shop)
   const end=i===6
   for(let j=-1;j<=1;j++){
     const x=j*w/3
     arcade(shop,x,0,w/3,4.78,1.72,2.52)
   }
   box(0,4.74,-3.69,w+.09,.31,8.35,0x646264)
   box(0,4.97,-3.77,w+.094,.15,8.71,0x859089)
   for(const y of [.315,4.31,4.6])box(0,y,.07,w,.143,.205,y===.315?ochre:trim)
   if(i===2||i===5){
     const x=-w/2
     arcade(shop,x,.64,3.56,5.46,.97,2.53)
     box(x,5.49,.21,3.72,.21,1.21,trim)
     for(const d of [-1,1])box(x+d*1.72,2.72,.68,.246,5.38,.38,trim)
   }
   if(end){
     box(w/2+1.01,5.65,-.103,2.94,.18,.16,iron)
     box(w/2-.23,5.31,-.103,.14,.76,.16,iron)
     for(const [x,text,bg] of [[w/2+.6,'S',0x00875c],[w/2+1.86,'U',0x194677]])sign(x,5.65,0,1.13,1.12,text,bg,0xffffff,0)
   }
 })
 for(let i=1;i<windows.length;i++)section(root,'Steintorwall · pointed vault',windows[i-1],windows[i],(shop,w)=>{
   const [apex,h]=peaks[i-1]
   const offset=(apex-(windows[i][0]+windows[i-1][0])/2)*w/(windows[i][0]-windows[i-1][0])
   pointed(shop,w/2,5.1,8.05,h,vaultDepth,.78,0x50484a,offset)
   for(const d of [-1,1])shop.box(d*w/2,5.66,0,.28,2.22,.54,bronze)
   shop.box(0,5.54,.6,1.93,1.04,1.36,iron)
   for(let j=0;j<7;j++)shop.box(0,5.16+j*.13,1.31,2,.07,.104,edge)
 })
}

// The eighth vault is concealed behind the small clock tower. Each LGV
// section runs from the tower to the shed, skew to the preceding window.
// Coordinates are south Z, height above street, then distance west.
function cityVault(root){
 const shop=workshop('Mönckebergstraße · Südsteg vault')
 const finish=sheetMetal(shop)
 const {sheet,beam}=shop
 const [z,x]=windows.at(-1),[prevZ,prevX]=windows.at(-2)
 const depth=vaultDepth/Math.hypot(z-prevZ,x-prevX)
 const ribs=[
   [[z,8.05,x],[z+depth*(x-prevX),8.05,x-depth*(z-prevZ)]],
   [[51.81,9.1,56.74],[53.2,9.1,37.44]],
   [[52.39,10.15,56.79],[53.79,10.15,37.48]],
   [[54.15,11.05,56.93],[55.56,11.05,37.6]],
   [[56.42,11.95,57.12],[57.82,11.95,37.75]],
   [[57.82,12.47,57.23],[59.22,12.47,37.85]],
   [[58.95,12.62,57.32],[60.35,12.62,37.93]],
   [[60.13,12.47,57.41],[61.54,12.47,38.02]],
   [[61.48,11.95,57.52],[62.89,11.95,38.13]],
   [[62.89,11.42,57.64],[64.29,11.42,38.23]],
   [[64.72,10.6,57.78],[66.13,10.6,38.38]],
   [[65.77,9.85,57.87],[67.18,9.85,38.46]],
   [[66.23,8.66,57.9],[67.79,8.66,38.51]]
 ]
 const at=([a,b],t)=>a.map((v,i)=>v+(b[i]-v)*t)
 // Turn the roof up to the main hall spring line and close the narrow
 // return between the survey line and the straight model truss.
 const shoulder=([u,,v])=>[u,12.88,v]
 const truss=([u])=>[u,8,36.48]
 for(let i=1;i<ribs.length;i++){
   const prev=ribs[i-1],next=ribs[i]
   const [a,b]=prev,[c,d]=next
   sheet(a,b,d,c,slate)
   sheet(b,d,shoulder(d),shoulder(b),edge)
   sheet(shoulder(b),shoulder(d),truss(d),truss(b),slate)
   for(let j=ribSpacing;j<20;j+=ribSpacing){
     const t=j/vaultDepth
     beam(at(prev,t),at(next,t),.105,edge)
   }
 }
 // Fold the south edge down into the sloped copper roof.
 const [outer,inner]=ribs.at(-1)
 const lip=([u,h,v])=>[u,h-.22,v]
 sheet(outer,inner,lip(inner),lip(outer),edge)
 // Raised roof light on the surveyed ridge, behind the street-facing roof.
 const crest=t=>[59.37+.71*t,14.47,51.88-9.34*t]
 const eave=(t,side,h=14.2)=>[59.29+.82*t+side*(.71-.10*t),h,52.53-10.57*t]
 for(const side of [-1,1]){
   sheet(crest(0),crest(1),eave(1,side),eave(0,side),0x92a0a4)
   for(let i=0;i<=14;i++){
     const t=i/14
     beam(crest(t),eave((.65+9.34*t)/10.57,side),.064,iron)
   }
   sheet(eave(0,side),eave(1,side),eave(1,side,12.56),eave(0,side,12.56),edge)
 }
 for(const t of [0,1]){
   sheet(eave(t,-1,12.56),eave(t,1,12.56),eave(t,1),eave(t,-1),edge)
   sheet(eave(t,-1),eave(t,1),crest(t),crest(t),edge)
 }
 finish()
 root.add(shop.finish())
}

function southwest(root){
 section(root,'Steintordamm · west return',[66.09,64.43],[71.11,64.83],(shop,w)=>{
   masonry(shop,0,0,.07,w,10.79,1)
   shop.box(0,1.56,.14,3.54,3.12,.12,black)
   for(let i=-2;i<=2;i++)shop.box(i*.824,1.54,.22,.083,2.77,.12,edge)
   for(const y of [.23,2.52,3.08])shop.box(0,y,.226,3.46,.079,.13,edge)
   for(const d of [-1,0,1])sash(shop,d*1.14,9.33,.07,.83,.54,false)
   for(const h of [8.78,10.67])shop.box(0,h,.046,w,.2,.26,trim)
 })
 section(root,'Steintorwall · small clock',[50.34,64.89],[65.95,66.15],(shop,w)=>{
   const {box,beam}=shop
   masonry(shop,0,0,0,w,13.51,8.24)
   box(0,9.84,-4.12,w+.27,.25,8.47,bronze)
   for(const side of [-1,1]){
     box(side*4.93,11.67,.092,.35,3.6,.24,trim)
     for(const y of [6.94,11.64]){
       sash(shop,side*3.23,y,0,1.17,2.15)
       const end=y<9?.77:1.55
       box(side*(w/2+.033),y,-1.35,.124,end,.87,cream)
       box(side*(w/2+.099),y,-1.35,.045,end-.11,.76,iron)
       for(let j=-1;j<=1;j++)box(side*(w/2+.13),y,-1.35+j*.21,.043,end,.047,cream)
     }
   }
   box(0,13.49,-4.1,w+.42,.29,8.69,bronze)
   cap(shop,0,-4.11,[[13.5,7.96,4.23,.54],[14.54,7.24,3.6,.49],[15.77,6.42,2.73,.45],[16,5.64,2.49,.46]],slate)
   for(let j=-9;j<=9;j++)beam([j*.77,13.55,.14],[j*.61,15.99,-1.63],.05,iron)
   for(const j of [-1,1]){
     box(j*3.2,14.57,-.46,1.58,1.27,1.61,slate)
     sash(shop,j*3.2,14.59,.36,1.08,.82)
     box(j*3.2,15.23,-.33,1.74,.147,1.59,edge)
   }
   for(const x of [-3.23,0,3.23])sash(shop,x,2.94,0,1.14,1.89,false)
   // Projecting centre oriel above the corbel.
   for(let i=0;i<4;i++)box(0,4.62+i*.189,.099+i*.048,1.85+i*.21,.2,.23+i*.17,trim)
   masonry(shop,0,5.31,.61,2.63,8.26,.84)
   for(const y of [6.94,11.64])sash(shop,0,y,.61,1.24,2.15)
   cap(shop,0,-1.39,[[13.49,1.94,2.03,.62],[16,1.94,2.03,.62],[16.18,2,2.07,.64],
     [16.89,1.31],[18.01,1.31],[18.43,.97],[20.26,.93],[20.83,.72],[21.03,.21]],slate)
   clock(shop,0,14.83,.66,.72)
   post(shop,0,21.21,-1.39,.047,.51,bronze)
   // Return into the Südsteg entrance, just north of the building.
   box(-w/2-.05,2.42,-3.96,.14,4.82,7.94,ochre)
   // One soffit spans both angled jambs, flush with the shop roof above.
   box(-w/2-1.49,4.744,-4.08,3.04,.59,8.32,trim)
   for(let j=1;j<=4;j++)box(-w/2-1.24,4.4,-j*1.62,1.95,.104,.18,0xfff3cd)
 })
}

function highClock(root){
 // The tower has its own bearing and a much taller lantern than the one
 // on Steintordamm. Heights come from the successive LGV roof rings.
 section(root,'Wandelhalle · clock tower',[-95.77,72],[-89.2,71.61],(shop,w)=>{
   const {box,beam}=shop
   const z=-3.81
   // The narrow arched light is open all the way through the tower.
   masonry(shop,0,0,0,w,13.3,7.76)
   masonry(shop,0,21.08,0,w,3.31,7.76)
   const r=.93
   for(const d of [-1,1]){
     masonry(shop,d*(w/4+r/2),13.3,0,w/2-r,7.78,2.94)
     box(d*(w/4+r/2),17.19,-6.29,w/2-r,7.78,2.94,stone)
     for(const t of [-1.47,-6.29])box(d*r,17.19,t,.048,7.78,2.92,bronze)
   }
   for(let j=0;j<16;j++){
     const p=(i,t)=>[r*Math.cos(i*pi/16),20.15+r*Math.sin(i*pi/16),t]
     const a=p(j,0),b=p(j+1,0)
     shop.sheet(a,b,[b[0],21.08,0],[a[0],21.08,0],stone)
     shop.sheet(a,b,p(j+1,-7.75),p(j,-7.75),ochre)
     beam(a,b,.19,trim,.29)
   }
   for(let j=-4;j<=4;j++)box(j*.207,13.71,.12,.038,.86,.074,bronze)
   box(0,14.14,.13,1.94,.075,.09,bronze)
   for(const side of [-1,1]){
     const x=side*(w/2+.246)
     box(x,6.65,z,.546,13.3,6.4,stone)
     box(x,22.69,z,.546,3.4,6.4,stone)
     for(const d of [-1,1]){
       box(x,17.15,z+d*2.08,.546,7.7,2.24,stone)
       box(x+side*.31,17.13,z+d*.99,.129,7.87,.183,trim)
       for(let j=0;j<47;j++)box(x+side*.273,.27+j*.514,z+d*2.96,.14,.493,.5,j%3?trim:ochre)
     }
     for(const t of [-.59,0,.59])box(x+side*.318,21.88,z+t,.14,1.21,.38,black)
     for(let j=0;j<16;j++){
       const p=k=>[x+side*.29,20.05+.96*Math.sin(k*pi/16),z+.96*Math.cos(k*pi/16)]
       const a=p(j),b=p(j+1)
       shop.sheet(a,b,[b[0],21.05,b[2]],[a[0],21.05,a[2]],stone)
       beam(a,b,.15,trim)
     }
     for(let i=0;i<48;i++)box(side*(w/2-.176),.267+i*.505,.094,.44,.49,.32,i%3?trim:ochre)
     for(const y of [2.26,6.3,10.51])sash(shop,side*.84,y,.02,1.08,1.74)
     box(side*.536,21.59,.12,.43,1.75,.086,black)
     box(side*3.34,24.86,z,.094,.92,6.58,iron)
   }
   box(0,21.94,.12,.43,1.19,.086,black)
   for(const d of [-1,1])box(d*.99,16.73,.11,.148,6.86,.225,trim)
   for(const h of [.59,4.54,8.19,12,24.39])box(0,h,z,7.97,.24,8.04,h===24.39?slate:trim)
   for(let j=-13;j<=13;j++)box(j*.25,24.84,.098,.039,.85,.047,iron)
   box(0,25.26,.098,6.89,.089,.092,iron)
   clockCrown(shop,0,z,false)
 })
}

// The west portal fans out towards the shed. Work in the west elevation's
// axes [south, height above street, west] to retain the skew of both eaves.
const portalEnds=[[-88.7,70.07],[-65.82,68.44]]
function wandelhalleRoof(root){
 const shop=workshop('Wandelhalle · west vault and south clerestory')
 const finish=sheetMetal(shop),{sheet,beam,pane}=shop
 const [[z0,x0],[z1,x1]]=portalEnds
 const w=Math.hypot(z1-z0,x1-x0)
 // Reuse the portal's pointed arch at the front. Behind the lantern
 // the LGV south eave slopes from 15.55 to 15.58 above the forecourt.
 const section=(north,ridge,south)=>[-1,1].map(d=>curve.map(([u,rise])=>{
   const end=d<0?north:south
   const p=mid(ridge,end,u)
   p[1]=end[1]+rise*(ridge[1]-end[1])
   return p
 }))
 const front=section([z0,16.47,x0],[(z0+z1)/2+.15*(z1-z0)/w,21.55,(x0+x1)/2+.15*(x1-x0)/w],[z1,16.47,x1])
 const spans=[front,
   section([-91.84,15.1,63.96],[-77.53,21.61,63],[-63.7,15.55,62.13]),
   section([-93.58,15.74,38.63],[-79.69,21.93,31.78],[-65.38,15.58,37.52])]
 // Tuck the inner edge under the curved shed, which is straightened
 // in the model. Leave the underside open between the two halls.
 const inner=spans.at(-1).map(side=>side.map(([z,h,x])=>[z,h,Math.min(x-1,36.5*Math.sqrt(1-((h-8)/21)**2)-.45)]))
 spans.push(inner)
 for(let j=1;j<spans.length;j++){
   const prev=spans[j-1],next=spans[j]
   const count=[0,3,13,1][j]
   for(let d=0;d<2;d++)for(let i=1;i<curve.length;i++){
     const a=prev[d][i-1],b=prev[d][i],c=next[d][i],e=next[d][i-1]
     sheet(a,b,c,e,slate)
     for(let k=0;k<count;k++)beam(mid(a,e,k/count),mid(b,c,k/count),.106,edge)
   }
 }
 const at=([z,,x],h)=>[z,h,x]
 // Panel the south return and recess the dark backing behind the glazing.
 for(let j=1;j<spans.length;j++){
   const a=spans[j-1][1].at(-1),b=spans[j][1].at(-1)
   const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.34)
   sheet(at(a,7.7),at(b,7.7),at(b,12.05),at(a,12.05),trim)
   sheet(at(a,12.05),at(b,12.05),b,a,0x40515a)
   for(let k=0;k<count;k++){
     const p=mid(a,b,k/count),q=mid(a,b,(k+1)/count)
     beam(at(p,8.22),p,.115,iron)
     const glass=(v,h)=>[v[0]+.035,h,v[2]]
     pane(glass(p,12.1),glass(q,12.1),glass(q,q[1]-.23),glass(p,p[1]-.23),-.66)
   }
   for(const h of [8.36,12.05,13.07])beam(at(a,h),at(b,h),.15,iron)
   beam(a,b,.25,bronze)
 }
 const [a,b,c]=spans.map(s=>s[0].at(-1))
 sheet(a,b,at(b,11.4),at(a,11.4),iron)
 sheet(b,c,at(c,11.4),at(b,11.4),edge)
 for(let j=0;j<20;j++){
   const p=mid(b,c,j/20)
   beam(at(p,11.4),p,.091,iron)
 }
 // Follow the actual first vault's angled edge at the south end.
 const [[z,x],[u,v]]=windows
 const t=vaultDepth/Math.hypot(u-z,v-x)
 const outer=[z,8.05,x],back=[z+t*(v-x),8.05,x-t*(u-z)]
 const left=at(spans[1][1].at(-1),8.28),right=at(spans[2][1].at(-1),8.28)
 const eave=[-55.86,8.28,62.89],corner=[-55.86,8.28,56.54]
 const innerEdge=[-55.86,8.28,36.45]
 sheet(left,right,innerEdge,eave,edge)
 sheet(corner,innerEdge,back,outer,edge)
 // Wrap the shallow roof around the lantern up to the splayed wall.
 const lantern=[-63.15,8.28,66.1]
 sheet(left,lantern,[-55.86,8.28,66.1],eave,edge)
 sheet(left,at(front[1].at(-1),8.28),[-65.82,8.28,66.1],lantern,edge)
 sheet(lantern,[-55.86,8.28,66.1],[-55.86,7.77,66.1],at(lantern,7.77),bronze)
 sheet(right,[-65.38,8,36.45],innerEdge,innerEdge,edge)
 for(let i=1;i<18;i++)beam(mid(left,right,i/18),mid(eave,innerEdge,i/18),.055,iron)
 finish()
 root.add(shop.finish())
}

// Tall north entrance and the lower pointed stone porch in front. Keep
// both portals open from the plaza into the shopping arcade.
function entrance(root){
 wandelhalleRoof(root)
 section(root,'Wandelhalle · west portal',...portalEnds,(shop,w)=>{
   const {box,beam,sheet,pane}=shop,sign=graphics(shop)
   pointed(shop,w/2,9.63,16.47,21.55,0,1.48,0x514b49,.15)
   for(const d of [-1,1]){
     masonry(shop,d*9.38,0,0,4.14,9.64,3.81)
     sash(shop,d*8.62,2.52,.038,1,1.66)
     box(d*9.38,4.93,.079,4.35,.17,.26,bronze)
     // Recessed arched side doorway through each return.
     for(const z of [.277,4.17])box(d*5.96,2.01,z,2.56,4.02,.92,stone)
     box(d*5.96,6.03,2.1,2.54,4.1,4.92,stone)
     for(let j=0;j<16;j++){
       const point=(k,x)=>[d*x,2.56+1.49*Math.sin(k*pi/16),2.21+1.49*Math.cos(k*pi/16)]
       const a=point(j,7.26),b=point(j+1,7.26)
       sheet(a,b,[b[0],4.15,b[2]],[a[0],4.15,a[2]],stone)
       sheet(a,b,point(j+1,4.71),point(j,4.71),ochre)
       beam(a,b,.137,trim)
     }
     masonry(shop,d*5.96,0,4.69,2.53,8.05)
     box(d*5.96,5.94,4.72,2.69,.13,.21,bronze)
     box(d*6.86,7.09,4.72,.35,1.87,.29,trim)
     box(d*3.47,1.66,1.2,2.32,3.1,.07,iron)
     pane([d*2.35,.17,1.25],[d*4.58,.17,1.25],[d*4.58,3.12,1.25],[d*2.35,3.12,1.25],-.86)
     for(const dx of [2.35,3.42,4.58])box(d*dx,1.67,1.34,.082,3.07,.15,bronze)
     shop.box(d*5.38,.65,5.22,.58,1.03,.56,0xbe3429)
     box(d*5.38,.933,5.22,.59,.185,.57,iron)
     // Deep portal jambs, with a window strip above the pointed arch.
     for(let i=0;i<4;i++)sash(shop,d*(.63+i*1.12),7.65,4.59,.66,1.12,false)
   }
   box(0,8.23,2.03,10.27,1.83,4.76,stone)
   box(0,8.46,2.05,14.46,.34,5.39,bronze)
   box(0,8.81,-.27,15.14,1.91,.54,iron)
   for(let j=-13;j<=13;j++)box(j*.53,8.88,.059,.079,1.91,.08,edge)
   cap(shop,0,2.14,[[8.62,7.38,2.6,.96],[9.4,5.43,2.19,.46],[9.91,5.28,1.73,.5]],green)
   for(let i=-9;i<=9;i++)beam([i*.694,8.62,4.78],[i*.55,9.86,3.91],.057,bronze)
   // Recessed fanlight above the clear opening.
   for(const d of [-1,1])for(let i=1;i<curve.length;i++){
     const point=(j,k=0,z=4.83)=>[d*(5.34-k)*curve[j][0],3.64+curve[j][1]*(3.57-k),z]
     const a=point(i-1),b=point(i),p=point(i-1,.71),q=point(i,.71)
     sheet(a,b,q,p,trim)
     sheet(a,b,[b[0],7.27,4.48],[a[0],7.27,4.48],stone)
     sheet(p,q,point(i,.71,3.98),point(i-1,.71,3.98),ochre)
     beam(a,b,.148,bronze)
     const u=point(i-1,.71,4.1),v=point(i,.71,4.1)
     pane([u[0],3.64,4.1],[v[0],3.64,4.1],v,u,-.64)
     beam([v[0],3.64,4.16],[v[0],v[1],4.16],.076,iron)
   }
   box(0,3.41,-1.6,9.6,.19,12.65,0x8e8372)
   for(const z of [-6,-3,0,3])box(0,3.29,z,6.38,.074,.22,0xfff4cd)
   sign(0,3.48,4.82,9.46,.67,'Hauptbahnhof',cream,iron,0)
   sign(-4.11,3.48,4.96,.63,.46,'DB',0xc72534,0xffffff,0)
   sign(4.08,3.48,4.96,.46,.46,'S',0x00875c,0xffffff,0)
   sign(0,4.29,4.69,5.59,.794,'WANDELHALLE',black,0xffffff,0)
   for(const d of [-1,1]){
     beam([0,5.97,4.74],[1.42*d,5.52,4.74],.122,0xcd2d35)
     beam([1.42*d,5.52,4.74],[2*d,4.87,4.74],.112,0xcd2d35)
     for(let i=0;i<3;i++)box(d*(2.13+i*.143),5.37,4.74,.115,1.36-i*.23,.11,cream)
   }
 })
 highClock(root)
 section(root,'Wandelhalle · copper lantern',[-64.72,69.44],[-62.22,68.27],(shop)=>{
   cap(shop,0,-1.33,[[0,1.74],[15.4,1.74],[16.05,1.83]],stone)
   for(let i=0;i<4;i++)shop.box(0,3.15+i*3.36,.435,.169,1.13,.077,iron)
   for(let j=0;j<38;j++)shop.box(0,.27+j*.395,.416,2.45,.021,.036,ochre)
   cap(shop,0,-1.33,[[16,1.9],[18.12,1.67],[19.81,1.51]],green)
   cap(shop,0,-1.33,[[19.78,1.51],[20.54,1.48],[21.04,.21],[21.38,.045]],bronze)
   for(let i=-2;i<=2;i++)shop.box(i*.443,20.13,.18,.346,.526,.054,iron)
 })
 section(root,'Steintorwall · connecting wing',[-62.54,66.53],[-50.95,66.09],(shop,w)=>{
   const {box}=shop
   for(const x of [-5.08,-1.68])arcade(shop,x,0,3.4,4.73,1.33,2.48,true)
   masonry(shop,-3.4,4.73,-.22,6.8,2.91,7.84)
   for(const x of [-4.84,-3.73,-1.34,-.23])sash(shop,x,6.02,-.22,.81,1.49)
   box(-3.4,4.69,-.15,7.13,.324,1.14,bronze)
   box(-3.4,7.67,-4.78,7.14,.36,9.84,slate)
   masonry(shop,w/4,0,.06,w/2,8.72,10.85)
   for(const d of [-1,1])sash(shop,w/4+d*.68,6.4,.07,.91,1.64)
   for(const y of [4.57,8.07,8.7])box(w/4,y,-5.17,w/2+.23,.185,10.94,bronze)
   cap(shop,w/4,-5.12,[[8.72,3.07,5.39,.63],[9.71,2.79,5.19,.82],[10.61,2.14,4.67,1],[11.16,.41,3.58,.27]],green)
 })

}

const umbrella=new T.CylinderGeometry(.104,1,1,8)
const leaves=new T.DodecahedronGeometry(1)
function cafe(shop){
 const {box,part}=shop,sign=graphics(shop)
 for(let j=0;j<35;j++){
   const x=-47+j*2.52
   if(Math.abs(x+34)<2||Math.abs(x-15)<2)continue
   const wood=x>14?0x60564a:0xb28b60
   for(const z of [64.69,67.17]){
     box(x,.88,z,1.14,.073,.68,wood)
     post(shop,x,.53,z,.053,.68,iron)
     box(x,.181,z,.48,.06,.47,iron)
     for(const d of [-1,1]){
       box(x+d*.72,.57,z,.389,.072,.46,wood)
       for(const y of [.805,.904,1.003])box(x+d*.91,y,z,.044,.083,.46,wood)
       for(const a of [-1,1]){
         box(x+d*.784,.38,z+a*.181,.057,.52,.049,iron)
         box(x+d*.91,.768,z+a*.181,.037,.5,.039,iron)
       }
     }
   }
 }
 for(const x of [-47,-39,-31,-25,-19,-13,-7,-1,5,11,18,24,30,36]){
   const open=x>=-31&&x<=-7
   const col=x< -15?0xd4c4ae:0x343538
   post(shop,x,1.77,66.1,.052,3.33,iron)
   if(open){
     part(umbrella,[x,3.02,66.1],[2.98,.83,2.98],col)
     part(umbrella,[x,3.46,66.1],[.85,.29,.85],col)
     post(shop,x,2.57,66.1,2.73,.11,col)
     sign(x,2.63,68.79,2.18,.216,x<-15?'NUR HIER':'HOLZKOHLEGRILL',col,x<-15?iron:cream,0)
   }else{
     part(umbrella,[x,2.21,66.1],[.33,2.43,.33],col)
     post(shop,x,2.09,66.1,.213,.148,bronze)
   }
 }
 for(const x of [-43,-34,-23,-10,2,13,39]){
   box(x,.44,68.12,1.43,.63,.66,edge)
   for(let j=-2;j<=2;j++)part(leaves,[x+.26*j,.94,68.12],[.36,.41+.166*Math.sin(j),.37],0x758248)
 }
}

function plaza(shop,walk){
 const {box,beam,part,pane,sheet}=shop,sign=graphics(shop)
 // Keep paving south of the Nord stairwell and flush with the south deck.
 if(!walk)box(-3.5,-.19,80,155,.42,10,0xa69e92)
 box(-3.5,.078,73,155,.056,24,0x948e84)
 for(let i=-40;i<37;i++)for(let j=0;j<10;j++){
   box(i*2+1,.116,62+j*2,1.98,.024,1.977,(i+j)%5?0xaca599:0xa69d91)
 }
 box(-3.5,.09,83.5,155,.06,3,0x696663)
 // Cobblestone roadway wraps into the southeast end of the bridge.
 box(79,.066,74.4,10,.072,21.2,0x696663)
 box(77.8,.107,69.96,7.76,.036,10.06,0xaaa297)
 for(let j=0;j<11;j++)box(78.75,.132,66+j*.119,4.75,.012,.07,cream)
 for(let j=0;j<6;j++)box(82.57,.138,67.1+j*.81,1.25,.011,.44,cream)
 box(-3.5,.135,81.89,155,.044,.22,trim)
 for(let i=-81;i<=72;i+=.8)box(i,.129,78,.019,.009,7.53,0x8c867c)
 const cycle=[[-96,80],[-76,77],[-58,75],[-33,71.2],[11,71.2],[39,71.8],[58,75.2],[65,75.2],
   [68,74.9],[70.5,73.75],[72.3,72],[73.82,69.5],[74.46,66],[74.65,63]]
 for(let j=1;j<cycle.length;j++){
   const [x,z]=cycle[j-1],[u,v]=cycle[j],l=Math.hypot(u-x,v-z)
   const p=(a,d)=>[a-(v-z)*d/l,.143,(a===x?z:v)+(u-x)*d/l]
   const a=p(x,-.86),b=p(x,.86),e=p(u,.86),f=p(u,-.86)
   sheet(a,b,e,f,j<7?0x867869:0x854d45)
   beam(a,f,.038,cream);beam(b,e,.038,cream)
 }
 // Street furniture, advertising column and cycle racks.
 for(let i=0;i<15;i++)post(shop,42+i*1.94,.595,78,.057,.94,edge)
 for(const x of [51.83,55,59.42,62.2]){
   for(const d of [-.61,.61])post(shop,x+d,.58,67.76,.031,.89,iron)
   box(x,1,67.76,1.22,.059,.059,iron)
   for(const d of [-.56,0,.56])bike(shop,x+d,68.32+d*.64)
 }
 post(shop,54.1,1.98,76.21,.88,3.78,edge)
 for(const y of [.31,3.82])post(shop,54.1,y,76.21,.935,.338,iron)
 for(let i=0;i<12;i++){
   const angle=i*pi/6
   part(newspaper,[54.1+.884*Math.sin(angle),2.02,76.21+.884*Math.cos(angle)],[.462,3.17,.03],
     [cream,0xe2dac3,iron,0xba742e,iron,ochre][i%6],yaw(angle))
 }
 sign(54.1,2.62,77.13,1.04,.43,'KUNST',cream,iron,0)
 sign(54.1,2.22,77.13,1.04,.37,'HALLE',cream,iron,0)
 sign(54.1,1.42,77.13,1.04,1.17,'HH',0xc67729,cream,0)
 for(const x of [-30.3,-4.2,9.21,45.4,64.22]){
   box(x,.598,69.85,.62,.94,.52,0xc8352f)
   box(x,.968,69.85,.49,.117,.55,iron)
 }
 for(const x of [-43,-26,-.77,20.22,43.44,65.6]){
   post(shop,x,2.13,68.52,.055,4,iron)
   post(shop,x,4.21,68.52,.156,.43,cream)
   post(shop,x,4.48,68.52,.24,.135,iron)
 }
 // Bus stop and glazed shelter set back from the walking line.
 for(const x of [-20.25,-.52]){
   post(shop,x,1.69,78.92,.048,3.17,0xb51e26)
   sign(x,2.78,78.92,.69,1.02,'',cream,iron,0)
   sign(x,2.99,79.02,.52,.51,'H',0xe8c948,0x177041,0)
   sign(x,2.54,79.02,.58,.164,'STADTRUNDFAHRT',cream,iron,0)
 }
 for(const x of [-18.52,-12.32]){
   for(const z of [76.32,78.28])box(x,1.58,z,.1,2.95,.112,iron)
   pane([x,.32,76.3],[x,.32,78.26],[x,2.97,78.26],[x,2.97,76.3],.38)
 }
 box(-15.42,3.02,77.3,6.6,.15,2.49,iron)
 box(-15.42,.51,77.4,4.1,.33,.68,edge)
 box(-20.69,.655,78.79,.58,1.04,.55,0xb9252a)
 post(shop,2.75,4.1,78.76,.128,8,edge)
 box(-17.51,.18,78.38,1.84,.13,.18,iron)
 sign(-17.51,1.56,78.38,1.83,2.72,'',0xae612e,cream,0)
 sign(-17.51,2.22,78.48,1.68,.37,'Hamburg',0xae612e,cream,0)
 for(let j=0;j<8;j++){
   const h=.61+.34*Math.cos(23*j)
   box(-18.21+j*.2,.68+h/2,78.46,.18,h,.044,0x733e27)
 }
 // Wooden stepped seating and mobile planters beside the copper dome.
 for(let j=0;j<6;j++){
   const h=.38+j*.257
   box(-54.52,h/2+.116,71.49-j*.51,3.18,h,.512,0xba6834)
   box(-54.52,h+.131,71.49-j*.51,3.27,.063,.527,0xd78c51)
 }
 for(const d of [-1,1]){
   const x=-54.52+d*1.55
   for(let j=0;j<6;j++)box(x,1+j*.246,71.49-j*.51,.061,.966,.061,0xb05f29)
   beam([x,1.47,71.49],[x,2.75,68.94],.071,0xbc6c2f)
 }
 for(const [x,z] of [[-60.33,71.27],[-50.63,71.7],[-46.55,70.54],[-41.31,70.6]]){
   for(let j=0;j<5;j++)box(x,.189+j*.136,z,1.32,.128,1.33,j%2?0xa58060:0xb89673)
   post(shop,x,1.82,z,.068,2.38,bronze)
   for(let j=0;j<12;j++)part(leaves,[x+.52*Math.sin(5*j),2.79+.134*j,z+.5*Math.cos(j*2)],[.62,.76,.58],j%2?0x6d8145:0x829554)
 }
 // A row of parked scooters and a wayfinding panel at the entrance.
 for(const x of [-73.4,-72.87,-72.29,-71.66,-71.02,-70.35]){
   const z=80.26+.26*Math.sin(x*11)
   box(x,.31,z,.141,.09,.82,iron)
   for(const d of [-1,1])part(round,[x,.255,z+d*.421],[.116,.116,1],black,yaw(pi/2))
   beam([x,.32,z-.41],[x,1.32,z-.26],.052,x< -72?0x7dab53:iron)
   box(x,1.36,z-.26,.424,.057,.068,black)
 }
 box(-75.1,1.24,80.8,1.17,2.3,.192,edge)
 sign(-75.1,1.4,80.91,1.11,1.86,'',cream,iron,0)
 sign(-75.1,1.98,81,1.04,.19,'Hauptbahnhof',cream,iron,0)
 for(let j=0;j<7;j++)box(-75.1,.81+j*.144,80.966,.76,.024,.027,edge)
 // Traffic lights at the rounded corner.
 for(const [x,z] of [[76.21,59.32],[74.99,73.82]]){
   post(shop,x,1.91,z,.084,3.69,edge)
   box(x,2.69,z,.495,1.29,.49,0x354039)
   for(const a of [0,pi/2])for(let i=-1;i<=1;i++)part(round,[x+.26*Math.sin(a),2.69+.38*i,z+.26*Math.cos(a)],[.146,.146,1],i===1?0xc73829:0x192a29,yaw(a))
 }
 box(78.33,.67,66.09,.62,1,.56,0xc7312b)
 box(78.33,.91,66.09,.636,.12,.58,iron)
 const mast=[[74.99,3.54,73.82],[75.2,4.6,73.82],[75.73,5.32,73.82],[76.72,5.93,73.82],[78.03,6.11,73.82],[80.18,6.11,73.82]]
 for(let i=1;i<mast.length;i++)beam(mast[i-1],mast[i],.147,edge)
 box(79.85,5.48,73.82,.448,1.23,.38,0x30433f)
 for(const x of [51.83,55,59.42])for(const d of [-1,1])box(x+d*.68,.285,67.76,.11,.34,.12,edge)
}
const newspaper=new T.BoxGeometry()

export function westFront(walk){
 const root=new T.Group()
 root.name='Steintorwall · west elevation'
 root.rotation.y=-pi/2
 shops(root)
 southwest(root)
 cityVault(root)
 entrance(root)
 const site=workshop('Steintorwall · plaza')
 const finish=sheetMetal(site)
 plaza(site,walk)
 cafe(site)
 for(const [a,b] of [[-69.5,moe.z-moe.half],[moe.z+moe.half,69.5]])
   site.box((a+b)/2,-3.96,56.92,b-a,7.85,.47,0x767572)
 finish()
 root.add(site.finish())
 limestone(root)
 return root
}
