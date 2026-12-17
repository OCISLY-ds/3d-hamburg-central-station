import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode} from './lod3.js'
import {frame} from './lod3-frame.js'
import {southeast,towerFrame} from './southeast.js'
import {Box3} from 'three'

// Compare the upper walls to the LGV eaves, independent of site furniture.
const raw=readFileSync('public/lod3/station.bin')
const {mesh,keys,meta}=decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
const positions=mesh.geometry.attributes.position
const roof=[]
for(let i=0;i<positions.count;i++){
 if(meta.ids[keys[Math.floor(i/3)]>>2]!=='DEHHALKAJ0000zCm')continue
 roof.push([positions.getX(i),positions.getY(i),positions.getZ(i)])
}
const {x,z,angle,radius,halfFace}=towerFrame
const c=Math.cos(angle),s=Math.sin(angle)
for(const i of [-1,1])for(const j of [-1,1])for(const [a,b] of [[radius,halfFace],[halfFace,radius]]){
 const u=x+c*i*a+s*j*b,v=z-s*i*a+c*j*b
 assert.ok(roof.some(([p,,q])=>Math.hypot(u-p,v-q)<.09),'octagon corner')
}
const extent=new Box3().setFromObject(southeast(false))
assert.ok(Math.abs(extent.max.y-(Math.max(...roof.map(p=>p[1]))+frame.datum-8-14.75))<.1)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1120,height:710}})
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const shot=async label=>{
   await page.waitForTimeout(150)
   await page.screenshot({path:'/tmp/se-'+label+'.jpg',quality:94,style:'#roam {visibility:hidden}'})
 }
 await page.goto('http://localhost:5173/#exterior/southeast')
 await page.waitForSelector('#exteriorTools[data-preset=southeast]',{timeout:8000})
 await shot('roof')
 await page.click('#entryWalk')
 assert.equal(await page.inputValue('#spawn'),'setower')
 for(const id of ['setaxi','seiron','setower','seentry','secorner','sebikes','seflowers','sesouth']){
   await page.selectOption('#spawn',id)
   assert.ok(page.url().endsWith('#free/'+id))
   await shot(id)
 }
 await page.click('#exitRoam')
 assert.ok(page.url().endsWith('#exterior/southeast'))
 await page.setViewportSize({width:390,height:844})
 await shot('phone')
 await page.goto('http://localhost:5173/#exterior/east')
 await page.waitForSelector('#exteriorTools[data-preset=east]')
 await page.goto('http://localhost:5173/#exterior/southeast')
 await page.waitForSelector('#exteriorTools[data-preset=southeast]')
 await page.click('#entryWalk')
 await shot('mobile')
 await page.goto('http://localhost:5173/#free/seflowers')
 await page.waitForSelector('#spawn')
 await page.click('#exitRoam')
 assert.ok(page.url().endsWith('#exterior/southeast'))
 assert.deepEqual(errors,[])
 console.log('Southeast LGV footprint, height, controls and viewpoints passed')
}finally{await browser.close()}
