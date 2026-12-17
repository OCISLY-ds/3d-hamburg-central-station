import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1160,height:720}})
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const shot=async label=>{
   await page.waitForTimeout(200)
   await page.screenshot({path:'/tmp/east-'+label+'.jpg',quality:94,style:'#roam {visibility:hidden}'})
 }
 await page.goto('http://localhost:5173/#exterior/east')
 await page.waitForSelector('#exteriorTools[data-preset=east]')
 await shot('roof')
 await page.click('#entryWalk')
 assert.equal(await page.inputValue('#spawn'),'eastfront')
 for(const id of ['eastfront','eastlift','eastshops','eastbays','eastworks']){
   await page.selectOption('#spawn',id)
   assert.ok(page.url().endsWith('#free/'+id))
   await shot(id)
 }
 await page.click('#exitRoam')
 assert.ok(page.url().endsWith('#exterior/east'))
 await page.click('#settings')
 await page.uncheck('#works')
 await page.click('#settings')
 await shot('clear')
 await page.goto('http://localhost:5173/#free/eastbays')
 await page.waitForSelector('#spawn')
 await shot('clear-bays')
 await page.click('#exitRoam')
 await page.setViewportSize({width:390,height:844})
 await page.click('#settings')
 await page.check('#works')
 await page.click('#settings')
 await shot('phone')
 await page.goto('http://localhost:5173/#exterior/northeast')
 await page.waitForSelector('#exteriorTools[data-preset=northeast]')
 await page.goto('http://localhost:5173/#exterior/east')
 await page.waitForSelector('#exteriorTools[data-preset=east]')
 await page.click('#entryWalk')
 assert.equal(await page.inputValue('#spawn'),'eastfront')
 await shot('mobile')
 assert.deepEqual(errors,[])
 console.log('East elevation and street-level checks passed')
}finally{await browser.close()}
