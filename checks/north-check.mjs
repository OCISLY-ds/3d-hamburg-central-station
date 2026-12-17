import {launch,base,repo} from './lib.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Matrix4,Vector3} from 'three'
import {station} from '../src/model.js'
import {decode} from '../src/city/lod3.js'
import {hallId,canopyId,frame} from '../src/core/lod3-frame.js'
import {terrainGeometry} from '../src/city/terrain.js'
import {excluded,grid} from '../src/core/terrain-grid.js'
import {streetViews} from '../src/walk/free-walk.js'

const read=name=>{
 const b=readFileSync(repo+'public/lod3/'+name)
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const {mesh,meta,keys}=decode(read('station.bin'))
const source=mesh.geometry.attributes.position
const groups=station(new Scene())
const westId='DEHHALKAJ00059eE'
// Independent control points on the registered source. Test geometry in
// world space, including the transforms of instanced trim and stonework.
const controls=[
 ['northwest',westId,.025,[[-91.57,-99.55,7.41],[-82.19,-86.38,7.48],[-96.73,-95.87,5.53],[-77.02,-90.07,5.6]]],
 ['northwest',hallId,.03,[[-73.16,-117.47,6.8],[-71.61,-96.21,6.8],[-59.97,-118.71,7.29],[-29.44,-120.71,7.29]]],
 ['northFront',hallId,.025,[[-38.63,-93.58,15.74],[-30.82,-94.12,22.75],[-16.7,-95.09,26.35],[-1.85,-96.12,28.93],[13.57,-97.18,26.18],[26.94,-98.1,22.69],[35.14,-98.67,15.44],[-22.65,-116.22,18.58],[16.09,-118.86,18.58]]],
 ['northFront',hallId,.04,[[-13.13,-106.38,11.79],[8.66,-96.84,11.79],[-26.78,-117.62,15.82],[19,-120.62,17.02],[21.57,-98.96,15.66]]],
 ['northFront',hallId,.05,[[54.6,-108.41,13.44],[39.94,-99.3,12.58],[-41.91,-110.26,13.1]]],
 ['roof',hallId,.022,[[-1.7,-68.81,30.65],[1.57,-69.03,30.65],[.43,-6.58,30.65],[3.7,-6.58,30.65],[-1.77,55.8,30.65],[1.5,56.02,30.65]]],
 ['northFront',hallId,.06,[[-26.05,-122.16,11.23],[3.07,-124.11,11.23],[18.77,-125.1,11.23]]],
 ['northeastCorner',hallId,.10,[[22.3,-123.99,9.58],[52.46,-126,9.58],[59.98,-126.76,10.29]]],
 ['gateway',hallId,.06,[[64.09,-101.55,44.98]]],
 ['canopy',canopyId,.07,[[73.63,-86.94,8.26],[106.11,-89.07,8.26],[72.94,-98.44,7.58],[106.81,-77.42,7.58],[74.73,-87.01,9.12],[105.15,-89.01,9.12]]]
]
let n=0,worst=0
for(const [group,id,tol,points] of controls){
 const refs=points.map(([x,z,y])=>{
   const target=new Vector3(x,y+8,z)
   const best=new Vector3(),p=new Vector3()
   let min=Infinity
   for(let i=0;i<source.count;i++){
     if(meta.ids[keys[Math.floor(i/3)]>>2]!==id)continue
     p.fromBufferAttribute(source,i)
     if(p.distanceTo(target)<min){min=p.distanceTo(target);best.copy(p)}
   }
   assert.ok(min<.08,'No LGV vertex near '+target.toArray())
   return {best,error:Infinity}
 })
 const root=groups[group],matrix=new Matrix4(),v=new Vector3()
 root.updateMatrixWorld()
 root.traverse(m=>{
   if(!m.isMesh)return
   const attr=m.geometry.attributes.position
   for(let j=0;j<(m.isInstancedMesh?m.count:1);j++){
     if(m.isInstancedMesh){m.getMatrixAt(j,matrix);matrix.premultiply(m.matrixWorld)}
     else matrix.copy(m.matrixWorld)
     for(let i=0;i<attr.count;i++){
       v.fromBufferAttribute(attr,i).applyMatrix4(matrix)
       for(const r of refs)r.error=Math.min(r.error,v.distanceTo(r.best))
     }
   }
 })
 for(const {best,error} of refs){
   assert.ok(error<tol,group+' '+best.toArray()+' off by '+error+' m')
   worst=Math.max(worst,error)
   n++
 }
}
console.log(n,'registered building and canopy vertices passed, maximum offset',worst.toFixed(4),'m')

const buffer=read('ground.cm'),height=new Int16Array(buffer)
const terrain=terrainGeometry(buffer),pos=terrain.attributes.position
const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
// Every station feature, including the small east porch, lies inside
// the exclusion. Check both ends of each bridge independently as well.
for(let i=0;i<source.count;i++)assert.ok(excluded(source.getX(i),source.getZ(i)))
for(const [x,z] of [[-64,-135.38],[40.33,-142.04],[-68,101],[59.45,111.84],[45,116],[0,-222],[45,254]])assert.ok(excluded(x,z))
let masked=0
for(let i=0;i<height.length;i++){
 const u=grid.x0+i%grid.size-frame.east,v=grid.y0-Math.floor(i/grid.size)-frame.north
 const x=c*u+s*v,z=s*u-c*v+frame.zOffset
 if(excluded(x,z)){assert.equal(height[i],grid.missing);masked++;continue}
 const j=i-masked
 assert.ok(height[i]>0&&height[i]<1600)
 assert.ok(Math.abs(pos.getY(j)+frame.datum-8-height[i]/100)<.00001)
 assert.ok(Math.hypot(pos.getX(j)-x,pos.getZ(j)-z)<.0001)
}
assert.equal(pos.count,height.length-masked)
assert.ok(masked>40000)
console.log(pos.count,'terrain samples checked,',masked,'excluded')
if(process.argv.includes('--geometry'))process.exit(0)

const browser=await launch()
try{
 const errors=[],page=await browser.newPage({viewport:{width:1180,height:760}})
 await page.addInitScript(()=>localStorage.setItem('hbf.language','en'))
 page.setDefaultTimeout(10000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const shot=async label=>{
   await page.waitForTimeout(170)
   await page.screenshot({path:'/tmp/hbf-'+label+'.jpg',quality:94,style:'#roam {visibility:hidden}'})
 }
 const url=base+'/#'
 for(const [focus,start,prefix,lod] of [
   ['northwest','nwArcade','nw','northwest'],
   ['northside','northFence','north','north'],
   ['northeastcorner','neClock','ne','northeastcorner']
 ]){
   await page.goto(url+'exterior/'+focus)
   await page.waitForSelector('#exteriorTools[data-preset='+focus+']')
   await shot(focus)
   await page.click('#entryWalk')
   assert.equal(await page.inputValue('#spawn'),start)
   for(const id of Object.keys(streetViews).filter(k=>k.startsWith(prefix))){
     await page.selectOption('#spawn',id)
     assert.equal(page.url(),url+'free/'+id)
     await shot(id)
   }
   await page.click('#exitRoam')
   assert.equal(page.url(),url+'exterior/'+focus)
   await page.goto(url+'exterior/lod3/'+lod)
   await page.waitForSelector('#lodPanel[data-station="9"]')
   assert.equal(await page.inputValue('#lodFocus'),lod)
   await page.click('[data-layer=overlay]')
   await shot(lod+'-overlay')
 }
 await page.selectOption('#lodFocus','terrain')
 await page.waitForSelector('#lodPanel[data-terrain=ready]')
 assert.ok(await page.isChecked('#groundLayer'))
 await shot('terrain')
 await page.mouse.click(540,545)
 assert.match(await page.textContent('#lodNote'),/Model bridge · No DGM1/)
 await page.mouse.click(403,380)
 assert.match(await page.textContent('#lodNote'),/DGM1 2022 · ground · .* DHHN2016/)
 await page.mouse.click(420,384)
 assert.match(await page.textContent('#lodNote'),/horizontal/)
 await page.click('#settings')
 for(const width of [320,390,768,1024]){
   await page.setViewportSize({width,height:844})
   for(const selector of ['#lodBar','#exteriorTools','#lodCredit','#lodNote']){
     const b=await page.locator(selector).boundingBox()
     assert.ok(b.x>=0&&b.x+b.width<=width+.5&&b.y+b.height<=844,selector+' overflows at '+width)
   }
   if(width<=740){
     // Phones dock the tools on the right. The open menu must fit the screen
     // and leave every dock button reachable; the credit clears gear and dock.
     const apart=(a,b)=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y
     const menu=await page.locator('#settingsMenu').boundingBox()
     assert.ok(menu.x>=0&&menu.x+menu.width<=width&&menu.y>=0,'Settings menu overflows at '+width)
     for(const button of await page.locator('aside button:visible').all())
       assert.ok(apart(menu,await button.boundingBox()),'Settings menu covers the tool dock at '+width)
     const credit=await page.locator('#lodCredit').boundingBox()
     for(const selector of ['#settings','aside'])
       assert.ok(apart(credit,await page.locator(selector).boundingBox()),'CityGML credit overlaps '+selector+' at '+width)
   }
   if(width===390)await shot('terrain-phone')
 }
 await page.click('[data-layer=overlay]')
 await page.setViewportSize({width:390,height:844})
 assert.equal(await page.getAttribute('[data-layer=overlay]','aria-pressed'),'true')
 await page.goto(base+'/#exterior/northeastcorner')
 await page.waitForSelector('#exteriorTools[data-preset=northeastcorner]')
 await shot('ne-phone')
 await page.click('#entryWalk')
 await page.waitForSelector('#spawn')
 await shot('ne-street-phone')
 await page.goto(url+'free/nwGate')
 await page.click('#exitRoam')
 assert.equal(page.url(),url+'exterior/northwest')
 assert.deepEqual(errors,[])
 console.log('North exterior, viewpoints, registration, ground picks and mobile passed')
}finally{await browser.close()}
