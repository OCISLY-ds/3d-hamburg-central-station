import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:1100,height:740}})
 await page.addInitScript(()=>localStorage.setItem('hbf.language','en'))
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.log(err.stack)})
 await page.goto('http://localhost:5173/#cutaway')
 const result=await page.evaluate(async()=>{
   const {walkWorld}=await import('/walk-world.js')
   const {paths}=await import('/model.js')
   const {navigation}=await import('/navigation.js')
   const {Vector3,Raycaster}=await import('/node_modules/three/build/three.module.js')
   const world=walkWorld()
   const nav=navigation(world),hits=[]
   // The additional street walls arrive after the initial navigation index.
   const {loadFrontages}=await import('/frontages.js')
   world.frontages=await loadFrontages()
   world.scene.add(world.frontages)
   if(!Array.from({length:101},(_,i)=>133+.1*i).some(x=>nav.blocked(x,8,38)))hits.push('missing district walls')
   // Walk from the car park into the porch, turn for Nordsteg, then
   // check the entire street approach alongside the temporary fence.
   // The through route skirts the loading barrier, passes the three
   // central windows and turns south outside the glazed gallery.
   const {hallPoint,flights,eastSteps,galleryY,hallLifts,passages,frontage,rear}=await import('/wandelhalle-plan.js')
   const perimeter=[[-78,-77.2],[-78,-124],[-72,-129],[-55,-129],[-50,-123],
     [-28,-124.8],[0,-126.5],[19,-127.6],[25,-126.3],[35,-126.3],[57,-128],
     [82.4,-128],[82.4,-95.7],[82,-87.5],[67.8,-86.55],[57,-92]]
   for(const route of [
     perimeter,[...perimeter].reverse(),
     [[97,-57],[48,-57],[48,-68]],
     // From the main arcade, turn down the passage and through the
     // second portal. The two S-Bahn landings branch off this route.
     [[48,-56],[48,-68],[47.19,-80.85],[52,-85.58],[67.8,-86.55],[82,-87.5]],
     [[82,-87.5],[67.8,-86.55],[52,-85.58],[47.19,-80.85],[48,-68],[48,-56],[97,-56]],
     [[82,-92],[85,-54],[83,22]],
     [[97,-56],[70,-56],[71,-53]],
     [[97,-56],[70,-56],[73,-54],[72.45,-51]],
     // Steindamm crossing, florist side and south passage into the station.
     [[110,49.9],[88,51.4],[82,51.4],[82,51],[74,54],[68,54]],
     [[88,88],[88,54],[90,55]],
     [[66,96],[66,58.4],[69,58.4],[70,60]],
     // Along the skew pavement of Steintordamm in both directions.
     [[66,86],[58,84.6],[-65,74.15],[58,84.6],[66,86]],
     // Round the southwest corner, continue past the terraces and turn
     // through the west arch into Wandelhalle. Also enter at Südsteg.
     [[-65,74.15],[-74,74.15],[-74,49.12],[-74,-58],[-78,-77.2],[-60,-77.2],[-60,-82]],
     [[-74,49.12],[-57,49.12],[-55.6,52],[-53,58.5],[-47,59]]
   ]){
     const feet=new Vector3(route[0][0],8,route[0][1])
     for(const [x,z] of route.slice(1)){
       nav.move(feet,x-feet.x,z-feet.z)
       if(Math.hypot(feet.x-x,feet.z-z)>.12)hits.push(['street approach',x,z,feet.toArray()])
     }
   }
   const {streetViews}=await import('/free-walk.js')
   for(const {title,x,z} of Object.values(streetViews)){
     if(nav.blocked(x,8,z)||nav.floor(x,8,z)!==8)hits.push(['viewpoint',title])
   }
   // The front fence is solid only while the site layer is shown.
   if(!nav.blocked(80,8,11))hits.push('missing fence')
   world.eastWorks.visible=false
   if(navigation(world).blocked(80,8,11))hits.push('invisible fence')
   world.eastWorks.visible=true
   for(const {a,b,type} of paths.edges){
     if(type==='lift')continue
     const u=new Vector3(...paths.nodes[a]),v=new Vector3(...paths.nodes[b])
     for(const [from,to] of [[u,v],[v,u]]){
       const feet=from.clone()
       nav.move(feet,to.x-from.x,to.z-from.z)
       if(feet.distanceTo(to)>.12)hits.push([a,b,'travel',feet.distanceTo(to).toFixed(2),...feet.toArray().map(n=>n.toFixed(2))].join(' '))
     }
     const count=Math.ceil(u.distanceTo(v)/.1)
     for(let i=0;i<=count;i++){
       const {x,y,z}=u.clone().lerp(v,i/(count||1))
       const ground=nav.floor(x,y,z),blocked=nav.blocked(x,y,z)
       if(!blocked&&ground!==undefined&&Math.abs(ground-y)<.14)continue
       hits.push([a,b,blocked?'collision':'floor',x.toFixed(2),y.toFixed(2),z.toFixed(2)].join(' '));break
     }
   }
   // Follow each edge around the curves, including the long outdoor
   // ends beyond the route network. Ease inward where the tips taper.
   const {platforms,samples,tunnelBank,suburbanBank}=await import('/platform-plan.js')
   // The S-Bahn shafts have through cars. Enter on the south side
   // at platform level and on the north side from the street deck.
   for(const [n,{lift:x,z}] of [[1,tunnelBank],[3,suburbanBank]]){
     for(const [y,side] of [[.96,1],[8,-1]]){
       for(const [dx,dz] of [[-1.07,0],[1.07,0],[0,-side*1.07]]){
         if(!nav.blocked(x+dx,y,z+dz))hits.push(['S-Bahn lift wall',n,y,dx,dz])
       }
       const outside=new Vector3(x,y,z+side*2),feet=outside.clone()
       nav.move(feet,0,-side*2)
       if(!nav.cabin(feet.x,feet.y,feet.z)||Math.abs(feet.z-z)>.01)
         hits.push(['S-Bahn lift entry',n,y,feet.toArray()])
       nav.move(feet,0,side*2)
       if(feet.distanceTo(outside)>.01)hits.push(['S-Bahn lift exit',n,y,feet.toArray()])
     }
   }
   for(const {n,h,left,right,start,end} of platforms)for(const side of [-1,1]){
     const lane=samples(start+2,end-2,.5).map(z=>{
       const inset=Math.min(1.34,(right(z)-left(z))/2-.13)
       return new Vector3(side<0?left(z)+inset:right(z)-inset,h,z)
     })
     for(const direction of [1,-1]){
       if(direction<0)lane.reverse()
       const feet=lane[0].clone()
       for(const to of lane){
         nav.move(feet,to.x-feet.x,to.z-feet.z)
         if(feet.distanceTo(to)<.015)continue
         hits.push(['platform aisle',n+(side<0),direction,to.toArray(),feet.toArray()])
         break
       }
     }
   }
   // Cross the forecourt under each vault and enter the central doorway.
   // The north aisle contains the two open escalators. Pass them on
   // the north, then turn back to the middle of the bay.
   for(const route of [
     [[105,-100.57],[91,-101],[91,-103.7],[82,-103.7],[73,-98.44]],
     [[106,-89.07],[67.8,-86.55],[54,-92]],
     [[106,-77.42],[74.33,-75.29]]
   ]){
     const feet=new Vector3(route[0][0],8,route[0][1])
     for(const [x,z] of route.slice(1)){
       nav.move(feet,x-feet.x,z-feet.z)
       if(Math.hypot(feet.x-x,feet.z-z)>.1)hits.push(['canopy',x,z,feet.toArray()])
     }
   }
   // Turn left from each portal. Previously both walks went behind the shops.
   for(const [x,side] of [[-60,-1],[63,1],[54,1],[-47,1]]){
     const feet=new Vector3(...hallPoint(x,0))
     const target=new Vector3(...hallPoint(x,side*14))
     nav.move(feet,target.x-feet.x,target.z-feet.z)
     const depth=feet.distanceTo(new Vector3(...hallPoint(x,0)))
     if(depth<4||depth>7)hits.push(['storefront',x,depth])
   }
   if(passages.length!==4||!paths.route('west','p13').includes('westInsideExit'))hits.push('missing western Nordsteg link')
   for(const [,,x] of passages){
     const feet=new Vector3(...hallPoint(x,frontage))
     const exit=new Vector3(...hallPoint(x,rear))
     if(feet.distanceTo(exit)<12||feet.distanceTo(exit)>15)hits.push(['length',x])
     nav.move(feet,exit.x-feet.x,exit.z-feet.z)
     if(feet.distanceTo(exit)>.1)hits.push(['passage',x,feet.toArray()])
   }
   if(!paths.route('east','p3').includes('northReturn'))hits.push('missing east passage')
   for(const {n,u,x,z} of hallLifts){
     const feet=new Vector3(...hallPoint(u,0))
     nav.move(feet,x-feet.x,z-feet.z)
     // Both shaft doors face south. Side and rear panels stay solid.
     for(const y of [8,.76]){
       for(const [dx,dz] of [[-1.13,0],[1.13,0],[0,-1.13]]){
         if(!nav.blocked(x+dx,y,z+dz))hits.push(['lift wall',n,y,dx,dz])
       }
       if(nav.blocked(x,y,z+1.13))hits.push(['lift door',n,y])
     }
     if(!nav.cabin(x,8,z)||!nav.cabin(x,.76,z)||feet.distanceTo(new Vector3(x,8,z))<10)hits.push(['lift recess',n])
   }
   // The short stair at the east portal has its own closed landing.
   {
     const {foot,head,back,z,level}=eastSteps
     const feet=new Vector3(...hallPoint(foot-.5,z))
     for(const [x,y] of [[head+.6,level],[foot-.5,8]]){
       const target=new Vector3(...hallPoint(x,z,y))
       nav.move(feet,target.x-feet.x,target.z-feet.z)
       if(feet.distanceTo(target)>.1)hits.push(['east threshold',x,feet.toArray()])
     }
     if(!nav.blocked(...hallPoint(back,z,level)))hits.push('open east threshold')
   }
   // Use both entrance aisles, both types of flight and both gallery
   // edges. Check the cross-bridge and the voids on either side.
   for(const {foot,head,z,end} of flights){
     const feet=new Vector3(...hallPoint(foot+end,z))
     const go=(x,v,y=galleryY)=>{
       const target=new Vector3(...hallPoint(x,v,y))
       nav.move(feet,target.x-feet.x,target.z-feet.z)
       if(feet.distanceTo(target)>.1)hits.push(['gallery',x,v,feet.toArray()])
     }
     go(head-end,z)
     go(head-end,-7)
     go(0,-7)
     go(0,7)
     go(0,29)
     go(0,26.6)
     go(34,26.6)
     go(-29,26.6)
     go(-29,26.05)
     go(-33,26.05)
     go(-33,23.6)
     go(-33,26.05)
     go(-37,26.05)
     go(-37,26.6)
     go(-52,26.6)
     go(-37,26.6)
     go(-37,26.05)
     go(-29,26.05)
     go(0,26.6)
     go(0,7)
     go(head-end,7)
     go(head-end,z)
     go(foot+end,z,8)
   }
   for(const [x,z] of [[-16,0],[16,0],[-47,6],[-47,10],[-16,15],[16,15],[16,28],[-32,27.2],[5.9,29.6],[0,30],[-54,26],[36,26],[16,24]]){
     const [u,,v]=hallPoint(x,z)
     if(nav.floor(u,galleryY,v)!==undefined)hits.push(['outside gallery',x,z])
   }
   // The end corners of the gallery curve around the void. Check
   // inside and outside each radius, independently of the guardrail.
   for(const side of [-1,1])for(const end of [-1,1]){
     for(const [x,expected] of [[30.85,galleryY],[29.2,undefined]]){
       const [u,,v]=hallPoint(side*x,end*4.6)
       if(nav.floor(u,galleryY,v)!==expected)hits.push(['gallery corner',side,end,x])
     }
   }
   // A non-walkable overhang would pass the floor test. Also check
   // that the entrance stays open above the ground-floor aisle.
   for(const x of [-55,-48,-40]){
     const ray=new Raycaster(new Vector3(...hallPoint(x,5,10)),new Vector3(0,1,0),0,8)
     if(ray.intersectObject(world.scene).length)hits.push(['west entrance headroom',x])
   }
   const pos=new Vector3(...paths.nodes.p7)
   const stairs=paths.route('p7','s7').map(id=>new Vector3(...paths.nodes[id]))
   for(const to of stairs.slice(1))nav.move(pos,to.x-pos.x,to.z-pos.z)
   const climb=pos.toArray()
   for(const to of stairs.reverse().slice(1))nav.move(pos,to.x-pos.x,to.z-pos.z)
   const down=pos.toArray()
   nav.move(pos,10,0)
   return {hits,climb,down,edge:pos.toArray()}
 })
 console.log(result)
 assert.deepEqual(result.hits,[])
 assert.ok(Math.abs(result.climb[1]-8)<.001)
 assert.ok(Math.abs(result.down[1]-.76)<.001)
 assert.ok(result.edge[0]>11.5&&result.edge[0]<=11.72)
 await page.click('#entryWalk')
 await page.waitForSelector('#spawn',{timeout:6000})
 assert.equal(await page.inputValue('#spawn'),'hall')
 await page.selectOption('#spawn','p7')
 await page.screenshot({path:'/tmp/free7.jpg'})
 await page.keyboard.down('w')
 await page.waitForTimeout(600)
 await page.keyboard.up('w')
 await page.keyboard.down('d')
 await page.waitForTimeout(450)
 await page.keyboard.up('d')
 await page.screenshot({path:'/tmp/freeMoved.jpg'})
 await page.selectOption('#spawn','u1Street')
 await page.click('#liftChoices button:has-text("U1")',{timeout:3000})
 await page.waitForSelector('#liftChoices button:has-text("Street")',{timeout:12000})
 await page.screenshot({path:'/tmp/freeLift.jpg'})
 await page.keyboard.press('Escape')
 await page.click('.linePin.nord')
 assert.equal(await page.inputValue('#spawn'),'uEast')
 await page.screenshot({path:'/tmp/freeNord.jpg'})
 await page.setViewportSize({width:390,height:844})
 await page.selectOption('#spawn','u3b')
 await page.waitForTimeout(300)
 await page.screenshot({path:'/tmp/freePhone.jpg'})
 await page.click('#exitRoam')
 await page.goto('http://localhost:5173/#walk/p7/u3b')
 await page.click('#nextStop')
 const at=await page.inputValue('#distance')
 await page.click('#breakAway')
 const stick=await page.locator('#walkStick').boundingBox()
 assert.ok(stick&&await page.isHidden('#movePad'))
 await page.click('#sprint')
 assert.equal(await page.getAttribute('#sprint','aria-pressed'),'true')
 const x=stick.x+stick.width/2,y=stick.y+stick.height/2
 const cdp=await page.context().newCDPSession(page)
 const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 await touch('touchStart',[x,y],[240,370])
 await touch('touchMove',[x,y-60],[170,370])
 const offset=()=>page.locator('#walkStick span').evaluate(el=>el.style.transform)
 assert.ok(await offset())
 await page.waitForTimeout(180)
 await touch('touchEnd')
 await page.waitForFunction(()=>!document.querySelector('#walkStick span').style.transform)
 await page.click('#resume')
 assert.equal(await page.inputValue('#distance'),at)
 await page.click('#exitWalk')
 await page.goto('http://localhost:5173/#free/u1')
 await page.waitForSelector('#spawn')
 assert.equal(await page.inputValue('#spawn'),'u1')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
