const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path')
const pos=process.argv[2]==='pos'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 try{
 const page=await browser.newPage()
 const root=fs.realpathSync('.')
 let errors=0
 page.on('pageerror',()=>errors++)
 await page.route('**/*',route=>{
 const url=new URL(route.request().url())
 if(url.origin!=='https://local.test')return route.abort()
 if(pos&&url.pathname==='/api')return route.fulfill({json:{login:true,users:[{name:'Test',id:1}]}})
 if(pos&&url.pathname==='/qr.js')return route.fulfill({body:''})
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?(pos?'/pos/index.html':'/index.html'):url.pathname))
 if(!fs.existsSync(file)||!fs.realpathSync(file).startsWith(root+path.sep)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''})
 return route.fulfill({path:file})
 })
 await page.goto('https://local.test/')
 await page.locator(pos?'#auth':'body').waitFor()
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
 for(const width of [390,1366]){
 await page.setViewportSize({width,height:820})
 const data=await page.evaluate(async()=>{
 const {violations,passes}=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})
 return {passes:passes.length,issues:violations.map(v=>[v.id,v.impact,v.nodes.length])}
 })
 console.log(width,JSON.stringify(data))
 if(!data.passes||data.issues.some(v=>v[1]==='critical'))process.exitCode=1
 }
 if(errors)throw Error('Uncaught page errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
