import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode} from './lod3.js'
import {hallId} from './lod3-frame.js'
import {station,paths} from './model.js'
import {Scene,Vector3,Raycaster} from 'three'

// Check the actual masonry and roof corners against the registered hall.
const raw=readFileSync('public/lod3/station.bin')
const {mesh,keys,meta}=decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
const pos=mesh.geometry.attributes.position
const {westFront,southFront}=station(new Scene())
westFront.updateMatrixWorld()
const points=[]
westFront.traverse(m=>{
 if(!m.material?.vertexColors)return
 const attr=m.geometry.attributes.position
 for(let i=0;i<attr.count;i++)points.push(new Vector3().fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld))
})
for(const [x,z,height,tol] of [[-65.4,50.34,13.55,.8],[-56.15,-43,12.55,.13],
 [-55.66,-28.37,12.55,.13],[-55.41,-13.88,12.62,.13],[-55.41,.73,12.55,.13],
 [-55.64,15.3,12.55,.13],[-56.12,29.84,12.62,.13],[-56.85,44.38,12.55,.13],[-56.93,54.15,11.05,.025],
 [-57.32,58.95,12.62,.025],[-37.93,60.35,12.62,.025],[-38.51,67.79,8.66,.025],
 [-51.88,59.37,14.47,.025],[-62.13,-63.7,15.55,.025],[-37.52,-65.38,15.58,.025],[-31.78,-79.69,21.93,.025],
 [-69.25,-77.11,21.55,.25],[-68.01,-92.82,44.96,.28]]){
 const vertex=new Vector3()
 let error=Infinity
 for(let i=0;i<pos.count;i++){
   if(meta.ids[keys[Math.floor(i/3)]>>2]!==hallId)continue
   vertex.fromBufferAttribute(pos,i)
   if(Math.hypot(vertex.x-x,vertex.z-z,vertex.y-8-height)>.65)continue
   for(const p of points)error=Math.min(error,p.distanceTo(vertex))
 }
 assert.ok(error<tol,'West profile at '+z+' off by '+error+' m')
}
// The entrance bay must stay covered all the way from the last visible
// arch to the skew south wing. Test the sheets alone, excluding lamps and ribs.
southFront.updateMatrixWorld()
const panels=[]
for(const group of [westFront,southFront])group.traverse(m=>{
 if(m.isMesh&&m.material.vertexColors)panels.push(m)
})
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,24)
for(let x=-56.5;x<=-38.75;x+=.5)for(let z=50;z<=69;z+=.25){
 ray.ray.origin.set(x,38,z)
 assert.ok(ray.intersectObjects(panels,false).length,'Roof opening at '+x+', '+z)
}
// A vertical check alone misses a floating side wall. Look north from
// above the low wing as well as down towards the entrance and lantern.
for(let x=-65.75;x<=-37;x+=.5)for(let z=-88;z<=-52;z+=.5){
 ray.ray.origin.set(x,38,z)
 const hit=ray.intersectObjects(panels,false)[0]
 assert.ok(hit&&hit.point.y>=(z<=-68?23:15.9),'West entrance roof at '+x+', '+z)
}
ray.ray.direction.set(0,0,-1)
for(let x=-64;x<=-38;x+=.5)for(let y=16.5;y<23.5;y+=.5){
 ray.ray.origin.set(x,y,-59)
 const hit=ray.intersectObjects(panels,false)[0]
 assert.ok(hit&&hit.point.z>-66,'Missing south clerestory at '+x+', '+y)
}
assert.deepEqual(paths.route('city','west'),['city','westDoor','westPlaza','westWalk','west'])
assert.ok(paths.route('west','hall').includes('westInside'))
assert.ok(paths.route('city','south').includes('cityInside'))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1120,height:710}})
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const shot=async label=>{
   await page.waitForTimeout(150)
   await page.screenshot({path:'/tmp/west-'+label+'.jpg',quality:94,style:'#roam {visibility:hidden}'})
 }
 await page.goto('http://localhost:5173/#exterior/west')
 await page.waitForSelector('#exteriorTools[data-preset=west]',{timeout:8000})
 await shot('roof')
 await page.click('#entryWalk')
 assert.equal(await page.inputValue('#spawn'),'westCornerView')
 for(const id of ['westBend','westCornerView','westClock','westArcade','westGlass','westCafe','westBus','westDome','westGate']){
   await page.selectOption('#spawn',id)
   assert.ok(page.url().endsWith('#free/'+id))
   await shot(id)
 }
 await page.click('#exitRoam')
 assert.ok(page.url().endsWith('#exterior/west'))
 await page.setViewportSize({width:390,height:844})
 await shot('phone')
 const bounds=await page.locator('#exteriorTools').boundingBox()
 assert.ok(bounds.x>=0&&bounds.x+bounds.width<=390&&bounds.y+bounds.height<=844)
 await page.goto('http://localhost:5173/#exterior/east')
 await page.waitForSelector('#exteriorTools[data-preset=east]')
 await page.goto('http://localhost:5173/#exterior/west')
 await page.waitForSelector('#exteriorTools[data-preset=west]')
 await page.click('#entryWalk')
 await shot('mobile')
 await page.goto('http://localhost:5173/#free/westGate')
 await page.waitForSelector('#spawn')
 await page.click('#exitRoam')
 assert.ok(page.url().endsWith('#exterior/west'))
 assert.deepEqual(errors,[])
 console.log('West LGV profile, controls and viewpoints passed')
}finally{await browser.close()}
