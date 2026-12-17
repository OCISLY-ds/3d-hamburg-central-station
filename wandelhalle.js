import {sheetMetal} from './facade.js'
import * as T from 'three'
import {workshop} from './workshop.js'
import {opal} from './sunset.js'
import {board} from './finishes.js'
import {hallBank,upperRooms,balcony,balconyRail,hallLifts,liftHalfWidth,frontage,rear,liftRecess,passageLength,flights,galleryLink,galleryFloor,galleryVoids,galleryY as upper,hallAngle,hallPoint,passages} from './wandelhalle-plan.js'

const iron=0x32383e,brass=0xb59664,stone=0xe6dac4,metal=0x92979a
const downlight=new T.CylinderGeometry(1,1,1,16)
const dial=new T.CylinderGeometry(1,1,1,48).rotateZ(Math.PI/2)
const pi=Math.PI

// Local x runs along the arcade. Heights here are absolute rail datum.
export function wandelhalle(){
 const hall=workshop('Wandelhalle · arcade and gallery')
 const high=workshop('Wandelhalle · entrance ribs and clock bridges')
 const finishLining=sheetMetal(high)
 const {box,beam}=hall
 for(const {root} of [hall,high]){
   root.rotation.y=hallAngle
   root.position.fromArray(hallPoint(0,0,0))
 }
 // Simple opaque shop shells, with recessed bays and plain transoms.
 function row(a,b,front,back,y=8){
   const side=Math.sign(front-back),x=(a+b)/2,w=b-a,d=Math.abs(front-back)
   const top=y===8?upper-.06:y+4
   box(x,(y+top)/2,(front+back)/2,w,top-y,d,0x535456)
   const count=Math.ceil(w/1.65)
   for(let i=0;i<count;i++){
     const u=a+w*(i+.5)/count
     box(u,y+1.65,front+side*.04,w/count-.08,2.95,.1,[0x485d66,0x566871,0x52636c][i%3])
     // Closed display glass and a lit sill suggest depth without interiors.
     const edge=front+side*.135,p=(dx,h)=>[u+dx*w/count,y+h,edge]
     hall.pane(p(-.48,.31),p(.48,.31),p(.48,2.64),p(-.48,2.64),.8)
     box(u,y+.48,front+side*.12,w/count-.08,.37,.11,i%5<2?brass:metal)
     box(u,y+1.02,front+side*.13,w/count-.06,.06,.12,stone)
     box(u-w/count/2,y+1.72,front+side*.14,.072,3.38,.12,iron)
     if(i%4===0){
       box(u,y+1.74,front+side*.16,.16,3.46,.21,iron)
       box(u,y+1.77,front+side*.28,.052,3.28,.03,brass)
     }
     box(u,y+2.72,front+side*.1,w/count,.075,.08,iron)
     box(u,y+3.18,front+side*.14,w/count-.14,.065,.09,opal)
   }
   for(const [h,t,col] of [[.13,.26,iron],[3.58,.7,iron],[3.96,.07,brass]])
     box(x,y+h,front+side*.1,w,t,.26,col)
   for(const u of [a,b]){
     box(u,y+1.94,(front+back)/2,.1,3.88,d,0x42545e)
     for(let i=0;i<d;i+=1.35)box(u,y+2,back+side*i,.18,4,.09,iron)
   }
 }
 // The end shops turn back into the masonry jambs. Keep both portals
 // clear and close off the non-public space behind the frontages.
 for(const [a,b,z] of [[-69.5,-58,-5.6],[-58,-44,-10],[-44,-28,-8.6],[-28,-9,-8],[-9,hallBank.left,-9],[hallBank.right,9,-9],[9,30,-8],[30,46,-8.75],[46,59,-10],[59,68,-6.8]])
   row(a,b,z,-14)
 // Recessed entrance to 7/8 on EG. The 1. OG frontage runs across it.
 const openingWidth=hallBank.right-hallBank.left,mid=hallBank.left+openingWidth/2
 box(mid,11.86,-11.55,openingWidth,1.08,5.12,iron)
 box(mid,11.36,-8.92,openingWidth,.08,.28,brass)
 // Back the recess at the shop line. The stair continues underneath
 // this wall towards the north end of the island.
 box(mid,9.65,-14.08,openingWidth,3.3,.16,iron)
 const panelWidth=openingWidth/5
 for(let i=-2;i<=2;i++){
   const x=mid+i*panelWidth
   box(x,9.72,-13.97,panelWidth-.05,3.12,.08,0xb6b8af)
   box(x,10.96,-13.91,panelWidth-.06,.09,.045,opal)
 }
 box(mid,9.23,-13.92,openingWidth,.075,.08,brass)
 box(mid,10.96,-8.84,4.14,.66,.17,iron)
 if(typeof document!=='undefined')hall.part(new T.PlaneGeometry(),[mid,10.96,-8.75],[4,.56,1],board('↓  Gleis 7 / 8'))
 for(const x of [hallBank.left+.07,hallBank.right-.07]){
   box(x,9.78,-9,.19,3.56,.36,brass)
   box(x,9.78,-8.79,.06,3.31,.08,opal)
 }
 for(let z=-9.5;z> -14;z-=1.5)box(mid,11.27,z,openingWidth-.72,.07,.13,opal)
 row(-69.5,-58,5.6,12)
 // The same shell also has a platform-facing window line. Stop the
 // glazing at the passage jambs and leave the full lift recess open.
 function nordFront(a,b){
   const count=Math.ceil((b-a)/1.45),w=(b-a)/count
   for(let j=0;j<count;j++){
     const x=a+(j+.5)*w
     const p=(s,h)=>[x+s*(w-.08)/2,h,rear+.09]
     box(x,9.52,rear+.03,w-.06,2.86,.075,j%4?0x4e6067:0x756955)
     hall.pane(p(-1,8.29),p(1,8.29),p(1,10.73),p(-1,10.73),.74)
     box(x-w/2,9.62,rear+.12,.07,3.24,.13,iron)
     box(x,10.97,rear+.1,w-.09,.25,.11,j%5===0?metal:0x394751)
   }
   for(const [h,t,col] of [[8.16,.29,iron],[10.78,.07,iron],[11.18,.065,opal],[11.32,.19,iron]])
     box((a+b)/2,h,rear+.13,b-a,t,.19,col)
 }
 // Each shop block wraps the lift on the side facing Nordsteg.
 // Leave the entire arcade side solid, including above each shaft.
 const [westEdge,westJamb]=passages[0]
 row(-58,westEdge,frontage,rear)
 nordFront(-58,westEdge)
 let start=westJamb
 for(const [i,{u}] of hallLifts.entries()){
   const b=u+liftHalfWidth
   row(start,b,frontage,rear-liftRecess)
   const left=u-liftHalfWidth
   if(left>start){
     nordFront(start,left)
     box((start+left)/2,10.18,rear-liftRecess/2,left-start,4.36,liftRecess,0x535456)
   }
   // Keep the lift jambs on the aisle side.
   for(const side of [-1,1]){
     box(u+side*1.63,9.51,rear,.6,3.02,.16,metal)
     box(u+side*1.31,9.51,rear+.08,.075,3.02,.14,iron)
   }
   box(u,11.16,rear,3.88,.42,.18,iron)
   box(u,11.87,rear-liftRecess/2,2*liftHalfWidth,1,liftRecess,stone)
   start=i===0?b:passages[i][1]
 }
 row(start,43,frontage,rear)
 nordFront(start,43)
 // The steel underside of the gallery projects past the lit fascia.
 const bays=45,span=101/bays
 box(-7.5,11.72,22.07,101,.57,2.14,stone)
 for(let i=0;i<bays;i++){
   const x=-58+i*span
   hall.part(downlight,[x+span/2,11.418,22.16],[.23,.035,.23],opal)
   beam([x,11.46,23.14],[x,11.99,23.72],.085,iron)
   hall.pane([x,11.46,23.14],[x+span,11.46,23.14],[x+span,11.99,23.72],[x,11.99,23.72],.65)
 }
 for(const [h,z] of [[11.44,23.14],[11.98,23.72]])box(-7.5,h,z,101,.1,.12,iron)
 for(let x=-52;x<35;x+=2.75){
   const z=x>=-35&&x<=-30.5?26.65:27.7
   box(x,upper-.39,(z+23.65)/2,.14,.24,z-23.65,iron)
   box(x,upper-.53,(z+23.65)/2,.24,.055,z-23.65,metal)
 }
 for(const [a,b] of [[-58,-53],[35,43]])box((a+b)/2,12.17,22.35,b-a,.34,2.7,stone)
 box(-7.5,8.024,22.96,101,.012,.14,stone)
 for(const [a,b] of passages)for(const x of [a+.35,b-.35])
   box(x,8.024,(rear+22.96)/2,.13,.012,22.96-rear,stone)
 // Double-sided concourse clock suspended below the balcony beams.
 const clockX=-12.25
 box(clockX,11.76,24.7,.075,.52,.085,metal)
 stationClock(hall,clockX,11,24.7,.42)
 row(-35,35,-9.6,-13,upper)
 // Keep the west entrance open up to the lining. Its upper frontage
 // sits behind the shop line below, away from the head of the stairs.
 for(const [a,b,l,r] of upperRooms){
   row(a,b,l,r-.8,upper)
   box((a+b)/2,upper+1.24,r-.4,b-a,2.48,.8,0x535456)
   box((a+b)/2,upper-.22,(l+r)/2,b-a,.44,r-l,stone)
   box((a+b)/2,upper+3.7,r-.72,b-a,.16,.17,iron)
   // Cantilevered outriggers above the platform-side balcony.
   for(let x=a+1.5;x<b;x+=3.8){
     beam([x,upper+3.68,r-.7],[x,upper+4.25,r+2.55],.13,iron)
     beam([x,upper+3.7,r-.67],[x,upper+3.98,r+1.1],.21,metal)
   }
   const bays=Math.ceil((b-a)/1.6)
   for(let j=0;j<bays;j++){
     const x=a+(j+.5)*(b-a)/bays
     // Vertical display panes turn inward above the transom.
     const w=(b-a)/bays
     box(x,upper+1.3,r+.04,w-.09,2.52,.09,0x485d66)
     const p=(side,y,d)=>[x+side*w*.47,upper+y,r+d]
     hall.pane(p(-1,.18,.1),p(1,.18,.1),p(1,2.42,.1),p(-1,2.42,.1),.68)
     hall.pane(p(-1,2.42,.1),p(1,2.42,.1),p(1,3.67,-.72),p(-1,3.67,-.72),.86)
     beam(p(-1,2.42,.13),p(-1,3.67,-.69),.09,iron)
     box(x-w/2,upper+1.24,r+.12,.09,2.48,.12,iron)
     box(x,upper+3.46,r-.64,(b-a)/bays-.18,.06,.12,opal)
   }
   for(const h of [.28,1.08,2.42])box((a+b)/2,upper+h,r+.12,b-a,.1,.11,iron)
 }
 for(const side of [-1,1]){
   // Island directly beneath the top landing, clear aisles either side.
   row(side<0?-35:31,side<0?-31:35,-2.36,2.36)
   box(side*31,9.65,0,.24,3.16,4.7,0x596970)
   for(let j=-2;j<=2;j++)box(side*30.85,9.65,j,.1,3.17,.085,iron)
   box(side*30.84,8.4,0,.1,.65,4.75,brass)
   box(side*30.84,11.06,0,.1,.075,4.75,opal)
   box(side*33,9.7,2.4,4,3.15,.1,0x47616d)
   box(side*33,11.22,2.48,4,.07,.14,opal)
 }
 const [,,east]=passages.at(-1)
 box(east,16.9,9.6,8,1,.26,iron)
 for(let i=0;i<8;i++)box(east-3.5+i,16.9,9.43,.93,.91,.1,0x607583)
 // Low, shop-lined cross-passages. End the ceiling over the open
 // concourse and carry the pale floor inlays up to that threshold.
 for(const [a,b,x] of passages){
   const mid=(frontage+rear)/2
   box(x,11.58,mid,b-a,.86,passageLength,stone)
   for(const dx of [-1.12,1.12])for(let j=0;j<6;j++)
     hall.part(downlight,[x+dx,11.13,frontage+(j+.5)*passageLength/6],[.21,.05,.21],opal)
   for(const side of [-1,1]){
     const edge=side<0?a:b
     box(edge,9.57,mid,.22,3.15,passageLength,iron)
     box(edge-side*.35,8.024,mid,.13,.012,passageLength,stone)
     for(let j=0;j<9;j++){
       const z=frontage+(j+.5)*passageLength/9
       box(edge-side*.12,9.56,z,.045,2.52,passageLength/9-.08,0x51656c)
       const p=(h,d)=>[edge-side*.15,h,z+d]
       hall.pane(p(8.34,-.67),p(8.34,.67),p(10.78,.67),p(10.78,-.67),.74)
     }
   }
 }
 // IMG_8311 looks through a covered link between two closed rooms.
 const [west,eastLink,near,far]=galleryLink,length=far-near
 box(0,upper+3.42,(near+far)/2,eastLink-west,.54,length,stone)
 for(const x of [west,eastLink]){
   const side=Math.sign(x)
   for(let j=0;j<10;j++){
     const z=near+length*(j+.5)/10
     const p=(h,d)=>[x-side*.16,upper+h,z+d]
     box(x-side*.09,upper+1.56,z,.1,3.09,length/10-.06,0x41545d)
     hall.pane(p(.22,-.74),p(.22,.74),p(2.84,.74),p(2.84,-.74),.73)
     box(x-side*.17,upper+1.57,z-length/20,.07,3.14,.064,iron)
   }
   for(let j=0;j<6;j++)
     hall.part(downlight,[x*.48,upper+3.13,near+(j+.5)*length/6],[.21,.05,.21],opal)
 }
 // The visible slabs and collision floors share the same curved edges.
 function slab([outline,...holes],depth,color){
   const points=ring=>ring.map(([x,z])=>new T.Vector2(x,-z))
   const shape=new T.Shape(points(outline))
   for(const ring of holes)shape.holes.push(new T.Path(points(ring)))
   hall.part(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).rotateX(-pi/2),
     [0,upper-depth,0],[1,1,1],color)
 }
 slab([balcony],.28,iron)
 slab(galleryFloor,.44,stone)
 box(0,upper-.22,(near+far)/2,eastLink-west,.44,length,stone)
 function rail(x,z,u,v,glass=false){
   const length=Math.hypot(u-x,v-z),n=Math.ceil(length/(glass?1.3:.24))
   for(const [h,t,col] of [[-.24,.37,iron],[-.045,.06,brass],[.18,.06,iron],[1,.055,iron],[1.09,.075,brass]])
     beam([x,upper+h,z],[u,upper+h,v],t,col)
   if(glass)hall.pane([x,upper+.18,z],[u,upper+.18,v],[u,upper+1,v],[x,upper+1,z],.41)
   for(let i=0;i<=n;i++)box(x+(u-x)*i/n,upper+.52,z+(v-z)*i/n,.045,1.05,.045,iron)
 }
 for(let i=1;i<balconyRail.length;i++)rail(...balconyRail[i-1],...balconyRail[i])
 // The two wings end against closed returns.
 for(const x of [-53,35])box(x,upper+1.15,26.55,.16,2.3,2.5,iron)
 for(const ring of galleryVoids){
   for(let j=1;j<ring.length;j++)rail(...ring[j-1],...ring[j])
   rail(...ring.at(-1),...ring[0],true)
 }
 for(const side of [-1,1]){
   for(const z of [-9.6,2.4])rail(side*35,z,side*35,z<0?-2.4:9.6)
   for(let x=-33;x<=33;x+=3)box(x,11.96,side*6.1,1.15,.08,.19,opal)
 }
 for(const {foot,head,z,width,escalator} of flights){
   const n=escalator?23:26,run=head-foot,rise=upper-8
   for(let i=1;i<=n;i++){
     const x=foot+run*(i-.5)/n,h=rise*i/n
     box(x,8+h/2,z,Math.abs(run)/n,h,width,escalator?iron:metal)
     box(x-run*.43/n,8+h,z,.047,.018,width,escalator?brass:stone)
   }
   for(const side of [-1,1]){
     const v=z+side*width/2
     for(const [h,t,col] of [[.07,.23,metal],[.94,.09,iron]])
       beam([foot,8+h,v],[head,upper+h,v],t,col,.095)
     if(escalator)hall.pane([foot,8,v],[head,upper,v],[head,upper+.91,v],[foot,8.91,v])
     for(let i=0;i<=8;i++)box(foot+run*i/8,8.47+rise*i/8,v,.065,.94,.065,iron)
   }
 }
 // The tall, framed glazing above the upper storefronts is visible
 // across both voids. Keep it with the roof in cutaway views.
 for(const side of [-1,1]){
   const z=side*9.85,base=upper+4
   for(let j=0;j<40;j++){
     const x=-32+j*1.6
     const top=u=>Math.min(25.5,16+20*Math.sqrt(1-(u/36.5)**2))
     const h=top(x),k=top(x+1.6)
     high.pane([x,base,z],[x+1.6,base,z],[x+1.6,k,z],[x,h,z],.41)
     high.box(x,(base+h)/2,z,j%5?.07:.31,h-base,.2,iron)
     high.beam([x,h,z],[x+1.6,k,z],.18,iron)
     for(let y=base+.2;y<Math.min(h,k);y+=1.46)high.box(x+.8,y,z,1.6,.076,.15,iron)
   }
 }
 // Pale inlaid bands follow the terracotta floor up to the two portals.
 for(const side of [-1,1]){
   box(0,8.024,side*6.05,125,.012,.16,stone)
   for(const x of [side*29,side*51,side*60])box(x,8.024,0,.16,.012,11.94,stone)
   // Glazed returns above the entrance shops.
   const x=side*48
   high.box(x,15.2,-11.65,25.9,5.75,.28,iron)
   for(let j=0;j<20;j++){
     const u=x+(j-9.5)*1.28
     high.box(u,15.2,-11.46,1.19,5.45,.12,0x59707a)
     for(const h of [13.35,15.2,17])high.box(u,h,-11.36,1.23,.085,.09,iron)
   }
   entrance(high,side)
   // At the west end the clerestory sits directly over the recessed
   // shop wall. There is no projecting slab or room in the entrance.
   if(side<0){
     const sill=upper+4,z=11.4,height=liningHeight(side,z)-sill
     high.box(-46,sill+height/2,z,28,height,.16,iron)
     for(let i=0;i<24;i++)
       high.box(-60+(i+.5)*28/24,sill+height/2,z-.1,1.08,height-.25,.08,0x59707a)
     for(const h of [sill,sill+height/2])high.box(-46,h,z-.17,28,.12,.12,iron)
     continue
   }
   const z=6.7
   const height=liningHeight(side,z)-12.1
   const mid=side*46.5
   high.box(mid,12.25,(z+11.4)/2,23,.42,11.4-z,stone)
   high.box(mid,12.1+height/2,z,23,height,.22,iron)
   for(let j=0;j<20;j++){
     const u=mid+(j-9.5)*1.15
     high.box(u,12.1+height/2,z-.14,1.06,height-.26,.1,0x546776)
   }
   for(let h=12.4;h<12.1+height;h+=1.55)
     high.box(mid,h,z-.22,23,.1,.09,iron)
   high.box(mid,12.68,z-.21,23,.41,.13,brass)
 }
 finishLining()
 return {arcade:hall.finish(),structure:high.finish()}
}

function liningHeight(end,z){
 return (end<0?24.55:22.45)-.32*Math.abs(z)
}

function entrance({box,beam,part,sheet},end){
 // Pitched lining and ribs follow the two different portal heights.
 const crown=liningHeight(end,0)
 const point=(d,z)=>[d*end,liningHeight(end,z),z]
 for(const side of [-1,1]){
   const edge=11.4*side
   sheet(point(31,0),point(67,0),point(67,edge),point(31,edge),0xc4a47b)
   for(let i=0;i<9;i++){
     const v=edge*i/9
     beam(point(31,v),point(67,v),.13,iron)
   }
   for(const dist of [32,42,51,60,66]){
     const foot=point(dist,edge)
     beam([dist*end,12,edge],foot,.49,iron)
     beam(foot,point(dist,0),.48,iron)
   }
   // The pointed frame masks the transition into the taller train shed.
   const x=end*32
   const arch=t=>[x,17.1+(crown-17.35)*Math.cos(t),side*8.15*Math.sin(t)]
   box(x,14.75,side*8.15,.66,4.7,.65,iron)
   for(let j=0;j<16;j++){
     const a=arch(j*pi/32),b=arch((j+1)*pi/32)
     beam(a,b,.58,iron)
     sheet(a,b,point(32,b[2]),point(32,a[2]),0xac8d69)
   }
   for(let i=0;i<5;i++){
     const v=side*(8.55+i*.68),h=point(32,v)[1]-12.4
     box(x,12.4+h/2,v,.15,h,.69,0xb29973)
     box(x,12.4+h/2,v,.19,h,.055,iron)
   }
 }
 // The clock hangs above a steel crossbeam, clear of the stair head.
 const x=end*32,y=18.35
 box(x,15.95,0,1.1,.94,22.8,iron)
 for(const h of [15.45,16.46])box(x,h,0,1.28,.11,23,brass)
 for(let z=-11;z<=11;z+=.85)box(x,15.95,z,1.18,1,.085,metal)
 for(const z of [-.47,.47])box(x,(crown+19.7)/2,z,.09,crown-19.7,.09,iron)
 stationClock({part,beam},x,y,0,1.47)
}

function stationClock({part,beam},x,y,z,r){
 part(dial,[x,y,z],[.3*r,r,r],iron)
 part(dial,[x,y,z],[.33*r,.91*r,.91*r],stone)
 for(const face of [-1,1]){
   const u=x+face*r*.18
   for(let i=0;i<60;i++){
     const t=i*pi/30,p=d=>[u,y+r*d*Math.cos(t),z+r*d*Math.sin(t)]
     beam(p(i%5?.8:.67),p(.86),r*(i%5?.017:.043),iron)
   }
   beam([u,y,z],[u,y+.31*r,z+.44*r*face],.071*r,iron)
   beam([u,y,z],[u,y+.41*r,z-.64*r*face],.051*r,iron)
 }
}
