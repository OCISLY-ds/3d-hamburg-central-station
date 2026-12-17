import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {moe,southBanks,southBank,southAisle} from './suedsteg-plan.js'
import {station,paths} from './model.js'
import {Scene,Raycaster,Vector3} from 'three'

// Test the displayed overview independently of free walking. Include
// the floor lines and rear deck extension in the clearance check.
const scene=new Scene()
const {bridges,street}=station(scene)
scene.updateMatrixWorld()
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.42)
function floor(x,z){
 ray.ray.origin.set(x,8.2,z)
 return ray.intersectObjects([bridges,street]).length>0
}
for(const {n,steps,moving,front,foot,rear} of southBanks){
 for(const x of [steps,moving]){
   if(x===null)continue
   for(const dx of [-.54,0,.54]){
     assert.ok(floor(x+dx,rear-.34),'missing landing '+n)
     for(const drop of [.35,1.4,2.4,3.8]){
       const z=rear+(foot-rear)*drop/(8-paths.nodes['p'+n][1])
       assert.ok(!floor(x+dx,z),'covered flight '+n)
     }
   }
 }
 for(const u of [front.steps,front.moving]){
   assert.ok(floor(u,front.top+.42),'missing front landing '+n)
   assert.ok(!floor(u,front.top-.38),'covered front flight '+n)
 }
 assert.ok(paths.route(n===3?'end3':'rearS'+n,'south').includes('s'+n))
}
assert.ok(paths.route('moe','south').includes('moeTop'))
assert.ok(paths.route('city','south').includes('cityInside'))
assert.ok(!floor(moe.head-3,moe.z))
assert.ok(floor(moe.head+.5,moe.z))
const bank=southBank(11)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const [width,height] of [[1200,760],[390,800]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width===390})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route(/\/free-walk\.js(\?|$)/,async route=>{
     const response=await route.fetch()
     const body=(await response.text()).replace(' function reset(){',`
       window.southPose=(x,y,z,heading,tilt)=>{
         feet.set(x,y,z);yaw=heading;pitch=tilt;draw()
       }
       function reset(){`)
     await route.fulfill({response,body})
   })
   await page.goto('http://localhost:5173/#free/moe')
   await page.waitForSelector('#spawn')
   assert.equal(await page.inputValue('#spawn'),'moe')
   const pi=Math.PI
   for(const [label,...pose] of [
     ['moe',moe.end+2,moe.level,moe.z,-pi/2,.01],
     ['ramp',moe.head-9,6.15,moe.z,-pi/2,.13],
     ['west',-48.5,8,49,1.19,.04],
     ['aisle',-41,8,southAisle(-41),-1.49,.08],
     ['departures',-2,8,southAisle(-2),1.69,.15],
     ['rear',bank.x,8,southAisle(bank.x),pi,-.12],
     ['stairs',bank.steps,4.38,(bank.foot+bank.rear)/2,0,.22],
     ['below',4.35,.76,88,0,.1],
     ['east',81,8,54,1.43,.04],
     ['s3',49,8,southAisle(49),2.18,-.07]
   ]){
     await page.evaluate(p=>window.southPose(...p),pose)
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
     await page.screenshot({path:'/tmp/suedsteg-'+width+'-'+label+'.jpg',quality:90})
   }
   assert.deepEqual(errors,[])
   await page.close()
 }
}finally{await browser.close()}
