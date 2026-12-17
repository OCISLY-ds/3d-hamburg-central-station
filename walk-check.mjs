import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {journey} from './journey.js'
import {paths} from './model.js'

for(const a in paths.places)for(const b in paths.places)for(const mode of ['walk','lift']){
 const ids=paths.route(a,b,mode)
 if(ids.length<2)continue
 const path=journey(ids)
 assert.ok(path.length>0)
 for(const d of [0,...path.legs.map(l=>l.until)]){
   const {eye,pitch,yaw}=path.pose(d)
   assert.ok([...eye.toArray(),pitch,yaw].every(Number.isFinite))
 }
 assert.ok(path.point(0).toArray().every((v,i)=>Math.abs(v-paths.nodes[a][i])<.001))
 assert.ok(path.point(path.length).toArray().every((v,i)=>Math.abs(v-paths.nodes[b][i])<.001))
}

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:980,height:660}})
 await page.addInitScript(()=>localStorage.setItem('hbf.language','en'))
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.log(err.stack)})
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
 await page.goto('http://localhost:5173/#walk/p7/u3b')
 await page.waitForSelector('#distance',{timeout:8000})
 for(const route of process.argv.slice(2)){
   const [key,...stops]=route.split(':')
   await page.goto('http://localhost:5173/#walk/'+key)
   await page.waitForSelector('#distance')
   console.log(key,await page.innerText('#walkEnds'),await page.getAttribute('#distance','max'))
   for(const at of stops){
     await page.locator('#distance').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},at)
     await page.screenshot({path:'/tmp/test-'+key.replaceAll('/','-')+'-'+at+'.jpg'})
   }
 }
 await page.goto('http://localhost:5173/#walk/p7/u3b')
 await page.waitForFunction(()=>document.querySelector('#walkEnds').innerText.includes('U3')&&document.querySelector('#walkEnds').innerText.includes('Gleis 7'))
 const distance=async()=>Number(await page.inputValue('#distance'))
 await page.click('#previousStop')
 await page.selectOption('#speed','4')
 await page.click('#play')
 await page.waitForFunction(()=>Number(document.querySelector('#distance').value)>0)
 await page.click('#play')
 assert.equal(await page.innerText('#play'),'Play')
 await page.click('#nextStop')
 assert.ok(Math.abs(await distance()-journey(paths.route('p7','sfoot7')).length)<.1)
 await page.click('#previousStop')
 assert.equal(await distance(),0)
 await page.keyboard.press('w')
 assert.equal(await distance(),1)
 await page.mouse.move(400,300)
 await page.mouse.down()
 await page.mouse.move(530,250)
 await page.mouse.up()
 await page.click('#recenter')
 assert.ok(await page.isHidden('#recenter'))
 await page.locator('#distance').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
 assert.match(await page.innerText('#walkNow'),/Arrived/)
 await page.click('#play')
 assert.ok(await distance()<20)
 await page.click('#exitWalk')
 assert.equal(await page.inputValue('#from'),'p7')
 assert.equal(await page.inputValue('#to'),'u3b')
 await page.setViewportSize({width:375,height:720})
 await page.selectOption('#to','p1')
 await page.click('#lift')
 await page.click('#follow')
 assert.ok(page.url().endsWith('#walk/p7/p1/lift'))
 await page.click('#nextStop')
 assert.match(await page.innerText('#walkNow'),/Lift up/)
 await page.screenshot({path:'/tmp/walk-phone.jpg'})
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.walkTop,.walkBottom,.playback>*')].every(e=>e.getBoundingClientRect().right<=innerWidth)))
 await page.keyboard.press('Escape')
 await page.selectOption('#to','tunnel')
 assert.ok(await page.isDisabled('#follow'))
 assert.deepEqual(errors,[])
 console.log('Walkthrough checks passed')
}finally{await browser.close()}
