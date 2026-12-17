import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode} from './lod3.js'
import {frame,stationIds,canopyId,ridgeLengths} from './lod3-frame.js'

const stats=[]
for(const name of ['station','district','frontages']){
 const data=readFileSync('public/lod3/'+name+'.bin')
 const {meta,mesh,keys}=decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),name!=='station')
 const geo=mesh.geometry
 geo.computeBoundingBox()
 assert.equal(geo.attributes.position.count,3*meta.triangles)
 assert.ok(geo.attributes.position.array.every(Number.isFinite))
 assert.ok(keys.every(k=>(k>>2)<meta.ids.length))
 assert.equal(meta.degenerate,0)
 if(name==='station'){
   assert.deepEqual(new Set(meta.ids),new Set(stationIds))
   // Check both porch corrections against the transformed LGV ridge vertices.
   for(const [height,length] of [[21.726,ridgeLengths.northeast],[20.976,ridgeLengths.east]]){
     const positions=geo.attributes.position,points=[]
     for(let i=0;i<positions.count;i++){
       if(meta.ids[keys[Math.floor(i/3)]>>2]!==canopyId)continue
       if(Math.abs(positions.getY(i)+frame.datum-8-height)<.0006)points.push([positions.getX(i),positions.getZ(i)])
     }
     points.sort((a,b)=>a[0]-b[0])
     assert.ok(points.length>=2)
     const [a,b]=points[0],[c,d]=points.at(-1)
     assert.ok(Math.abs(Math.hypot(a-c,b-d)-length)<.005)
   }
   assert.ok(Math.abs(geo.boundingBox.max.y+frame.datum-8-58.45)<.01)
 }
 stats.push(meta)
}
assert.equal(stats[0].polygons+stats[1].polygons,80657)
assert.equal(stats[0].ids.length+stats[1].ids.length,443)
assert.equal(stats[2].ids.length,22)
assert.ok(stats[2].ids.every(id=>stats[1].ids.includes(id)))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:840}})
 await page.addInitScript(()=>localStorage.setItem('hbf.language','en'))
 const errors=[],requests=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',req=>{if(req.url().endsWith('.bin'))requests.push(req.url())})
 const shot=async label=>{
   await page.waitForTimeout(250)
   await page.screenshot({path:'/tmp/lod3-'+label+'.jpg',quality:94})
 }
 await page.goto('http://localhost:5173/#cutaway')
 await page.waitForSelector('canvas')
 assert.equal(requests.length,0)
 await page.goto('http://localhost:5173/#exterior/lod3')
 await page.waitForSelector('#lodPanel[data-station="9"]',{timeout:8000})
 assert.equal(requests.length,1)
 await shot('station')
 await page.mouse.click(600,415)
 assert.match(await page.textContent('#lodNote'),/Pick endpoint/)
 await page.mouse.click(630,430)
 assert.match(await page.textContent('#lodNote'),/m horizontal/)
 await shot('measure')
 await page.click('#settings')
 for(const view of ['entrance','east','south','plan']){
   await page.selectOption('#lodFocus',view)
   await shot(view)
 }
 await page.click('[data-layer=overlay]')
 await shot('overlay')
 await page.click('[data-layer=model]')
 await shot('photo')
 await page.click('[data-layer=city]')
 await page.selectOption('#lodFocus','district')
 await page.waitForSelector('#lodPanel[data-district="434"]')
 await shot('district')
 await page.selectOption('#lodFocus','station')
 await shot('surroundings')
 await page.uncheck('#nearby')
 await page.setViewportSize({width:390,height:844})
 await shot('phone')
 const gear=await page.locator('#settings').boundingBox()
 const credit=await page.locator('#lodCredit').boundingBox()
 assert.ok(credit.x>=gear.x+gear.width+10,'CityGML credits must clear the gear and its shadow')
 await page.goto('http://localhost:5173/#exterior/east')
 await page.waitForSelector('#exteriorTools[data-preset=east]')
 assert.equal(await page.isVisible('#lodPanel'),false)
 assert.equal(requests.length,2)
 await page.click('#entryWalk')
 assert.equal(await page.inputValue('#spawn'),'eastfront')
 await page.click('#exitRoam')
 await page.click('#settings')
 await page.click('#cityView')
 assert.equal(requests.length,3)
 assert.ok(requests.at(-1).endsWith('/frontages.bin'))
 await page.click('[data-view=Cutaway]')
 assert.ok(await page.isHidden('#lodPanel'))
 assert.deepEqual(errors,[])
 console.log('CityGML import, measurement, layer switching, desktop and mobile passed')
}finally{await browser.close()}
