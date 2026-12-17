import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {passages} from './wandelhalle-plan.js'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const [width,height] of [[1200,760],[390,800]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width===390})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const shot=async label=>{
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
     await page.screenshot({path:'/tmp/wandel-'+width+'-'+label+'.jpg',quality:90})
   }
   // Check the open space beside the west stairs in the main model too.
   await page.route(/\/main\.js(\?|$)/,async route=>{
     const response=await route.fetch()
     await route.fulfill({response,body:await response.text()+`
       window.westStairs=async()=>{
         const {hallPoint}=await import('/wandelhalle-plan.js')
         const camera=inspect.current
         camera.position.set(...hallPoint(-51,0,10.5))
         camera.lookAt(...hallPoint(-32,0,15))
         draw()
         const visible=[]
         model.traverseVisible(obj=>{if(obj.isMesh)visible.push(obj)})
         // The old first truss foot and cutaway lintel crossed this aisle.
         return [-36.5,-34].map(x=>{
           const ray=new T.Raycaster(new T.Vector3(x,13,-75),new T.Vector3(0,1,0),0,8)
           return ray.intersectObjects(visible,false).length
         })
       }
     `})
   })
   // Additional eye-level poses are only available inside this check.
   await page.route(/\/free-walk\.js(\?|$)/,async route=>{
     const response=await route.fetch()
     const body=(await response.text()).replace(' function reset(){',`
       window.hallPose=(x,y,z,heading,tilt)=>{
         feet.set(x,y,z);yaw=heading;pitch=tilt;draw()
       }
       function reset(){`)
     await route.fulfill({response,body})
   })
   await page.goto('http://localhost:5173/#cutaway')
   for(const view of ['Exterior','Cutaway','Platforms','Transfers']){
     await page.click('[data-view='+view+']')
     await shot(view)
     if(view==='Exterior'){
       await page.click('#settings')
       await shot('menu')
       await page.click('#settings')
     }
   }
   await page.click('#slice')
   await shot('slice')
   for(const view of ['Exterior','Cutaway']){
     await page.click('[data-view='+view+']')
     const hits=await page.evaluate(()=>window.westStairs())
     await shot('west-stairs-'+view)
     assert.deepEqual(hits,[0,0],view+' obstructs the west entrance vault')
   }
   await page.goto('http://localhost:5173/#walk/west/east')
   await page.waitForSelector('#distance')
   for(const at of [0,14,39,92,139]){
     await page.locator('#distance').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},at)
     await shot('walk'+at)
   }
   await page.goto('http://localhost:5173/#walk/west/p13')
   await page.waitForFunction(()=>document.querySelector('#walkEnds').innerText.includes('13'))
   await page.locator('#distance').evaluate(el=>{el.value=33;el.dispatchEvent(new Event('input'))})
   await shot('walk-west-passage')
   await page.goto('http://localhost:5173/#free/hall')
   await page.waitForSelector('#spawn')
   for(const id of ['hall','west','east']){
     await page.selectOption('#spawn',id)
     await shot(id)
   }
   for(const [label,x,y,z,yaw,tilt] of [
     ['spitaler',-59,8,0,-Math.PI/2,.22],['kirchenallee',60,8,0,Math.PI/2,.22],
     ['gallery',-29,12.43,-6.5,-1.85,-.13],['passage',passages[2][2],8,5,Math.PI,0],
     ['west-open',-58,8,0,-1.96,.29],['upper-link',0,12.43,6,Math.PI,0],
     ['balcony',-26,12.43,26.6,-1.81,-.14],['balcony-east',30,12.43,26.6,1.77,-.15],
     ['crossing',0,12.43,-6,Math.PI,-.02],['curve',-32,12.43,-3.6,-2.14,-.27],
     ['lookout',0,12.43,28.8,1.34,-.32],['west-return',-51,12.43,26.6,-1.62,-.09],
     ['nord-west',19,8,24.7,1.62,.08],['nord-east',-21,8,25,-1.6,.04],
     ['east-steps',51,8,2.6,-1.92,.1],
     ['upper-east',38,10.95,.8,-1.68,-.19],['east-turn',51,8,1,2.54,.06],
     ['west-passage',passages[0][2],8,2,Math.PI,0],
     ['hall7',4.4,8,-2,0,-.24],
     ['west-left',-60,8,-.4,-.54,0],['east-left',63,8,.4,2.52,0],
     ...passages.map(([,,x],i)=>['exit'+i,x,8,24,i===0?-.47:.47,0])
   ]){
     await page.evaluate(async({x,y,z,yaw,tilt})=>{
       const {hallPoint,hallAngle}=await import('/wandelhalle-plan.js')
       window.hallPose(...hallPoint(x,z,y),yaw+hallAngle,tilt)
     },{x,y,z,yaw,tilt})
     await shot(label)
   }
   for(const [label,x,y,z,yaw,tilt] of [
     ['east-lower',65,8,-56,Math.PI/2,.08],['east-out',47,8,-56,-Math.PI/2,.1],
     ['east-cross',48,8,-52,0,.03],['east-down',48,8,-68,Math.PI,0],
     ['hall7-foot',2,.76,-105,Math.PI,.31],
     ['platform-up',-27.25,.76,-32,0,.37],['platform-landing',-27.25,8,-56.5,Math.PI,-.36],
     ['platform-below',6,.76,-60,2.85,.29],['lift-below',-26.4,.76,-56,0,.12],['edge-above',-7,18,-41,0,-.63]
   ]){
     await page.evaluate(args=>window.hallPose(...args),[x,y,z,yaw,tilt])
     await shot(label)
   }
   assert.deepEqual(errors,[])
   await page.close()
 }
}finally{await browser.close()}
