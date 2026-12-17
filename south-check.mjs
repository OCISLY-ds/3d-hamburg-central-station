import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode} from './lod3.js'
import {hallId} from './lod3-frame.js'
import {station} from './model.js'
import {Scene,Vector3} from 'three'

// Compare the built shell to the registered LGV south wall, including
// the two spring points, both shoulders and the slightly asymmetric crown.
const raw=readFileSync('public/lod3/station.bin')
const {mesh,keys,meta}=decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
const pos=mesh.geometry.attributes.position
const {southFront}=station(new Scene())
southFront.updateMatrixWorld()
const sheet=southFront.children.find(m=>m.material?.vertexColors)
const metal=sheet.geometry.attributes.position
const points=Array.from({length:metal.count},(_,i)=>new Vector3().fromBufferAttribute(metal,i).applyMatrix4(sheet.matrixWorld))
for(const x of [-39.07,-34.48,-11.06,-1.8,14.92,30.55,35.32]){
 const vertex=new Vector3()
 let error=Infinity
 for(let i=0;i<pos.count;i++){
   if(meta.ids[keys[Math.floor(i/3)]>>2]!==hallId)continue
   vertex.fromBufferAttribute(pos,i)
   if(Math.abs(vertex.x-x)>.025||vertex.z<74||vertex.y<20)continue
   for(const p of points)error=Math.min(error,p.distanceTo(vertex))
 }
 assert.ok(error<.032,'South profile at '+x+' off by '+error+' m')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1120,height:710}})
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const shot=async label=>{
   await page.waitForTimeout(150)
   await page.screenshot({path:'/tmp/south-'+label+'.jpg',quality:94,style:'#roam {visibility:hidden}'})
 }
 await page.goto('http://localhost:5173/#exterior/southside')
 await page.waitForSelector('#exteriorTools[data-preset=southside]',{timeout:8000})
 await shot('roof')
 await page.click('#entryWalk')
 assert.equal(await page.inputValue('#spawn'),'wallGlass')
 for(const id of ['wallEast','wallArch','wallGlass','wallCentre','wallWest']){
   await page.selectOption('#spawn',id)
   assert.ok(page.url().endsWith('#free/'+id))
   await shot(id)
 }
 await page.click('#exitRoam')
 assert.ok(page.url().endsWith('#exterior/southside'))
 await page.setViewportSize({width:390,height:844})
 await shot('phone')
 await page.goto('http://localhost:5173/#exterior/east')
 await page.waitForSelector('#exteriorTools[data-preset=east]')
 await page.goto('http://localhost:5173/#exterior/southside')
 await page.waitForSelector('#exteriorTools[data-preset=southside]')
 await page.click('#entryWalk')
 await shot('mobile')
 await page.goto('http://localhost:5173/#free/wallWest')
 await page.waitForSelector('#spawn')
 await page.click('#exitRoam')
 assert.ok(page.url().endsWith('#exterior/southside'))
 assert.deepEqual(errors,[])
 console.log('South LGV profile, controls and viewpoints passed')
}finally{await browser.close()}
