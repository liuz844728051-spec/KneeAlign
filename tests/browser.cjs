const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const target=process.argv[2]||'index.html';
const html=fs.readFileSync(target,'utf8');
const mockModule=`export const FilesetResolver={forVisionTasks:()=>Promise.resolve({})};export const PoseLandmarker={createFromOptions:()=>Promise.resolve({detect:()=>({landmarks:[Array.from({length:33},(_,i)=>({x:[23,25,27].includes(i)?0.32:0.68,y:[23,24].includes(i)?.22:[25,26].includes(i)?.50:.78,visibility:1}))]})})};`;
async function context(browser,mode,device){const c=await browser.newContext(device?{...devices['iPhone 13'],acceptDownloads:true}:{viewport:{width:1440,height:900},acceptDownloads:true});
 await c.route('**/*',async r=>{const u=r.request().url();if(u==='http://knee.test/')await r.fulfill({contentType:'text/html',body:html});else if(u.includes('vision_bundle.mjs')&&mode==='mock')await r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:mockModule});else await r.abort();});
 return c;
}
async function start(p){await p.goto('http://knee.test/');await p.getByText('开始评估').click({timeout:2000});}
async function img(p){let data=await p.evaluate(()=>{let c=document.createElement('canvas');c.width=400;c.height=600;let x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,400,600);x.fillStyle='gray';x.fillRect(120,150,40,300);x.fillRect(240,150,40,300);return c.toDataURL()});return{name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(data.split(',')[1],'base64')};}
async function upload(p){await p.locator('input[type=file]').last().setInputFiles(await img(p)); await p.getByText('患儿信息').waitFor();}
async function age(p,n='6',m='0'){await p.locator('input[type=number]').nth(0).fill(n);await p.locator('input[type=number]').nth(1).fill(m);}
async function mark(p,coords=[[.32,.22],[.32,.50],[.32,.78],[.68,.22],[.68,.50],[.68,.78]]){await p.getByText('✋ 手动',{exact:true}).click();for(let [x,y]of coords){let ia=p.locator('#ia');await ia.waitFor();await p.waitForTimeout(80);let b=await ia.boundingBox();await p.mouse.click(b.x+b.width*x,b.y+b.height*y);} }
async function overflow(p){return p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1);}
async function run(){
 const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),headless:true,args:['--no-sandbox']});const results=[];async function test(label,fn){try{await fn();results.push({label,status:'PASS'});}catch(e){results.push({label,status:'FAIL',error:String(e).slice(0,350)})}}
 let c=await context(browser,'offline',false),p=await c.newPage();
 await test('offline startup/manual fallback',async()=>{await start(p);await upload(p);await age(p);await p.getByText('🔍 AI检测').click();await p.getByText('点击: 左髋').waitFor({timeout:4000});});
 await c.close();
 c=await context(browser,'mock',false);p=await c.newPage();let pageErrors=[];p.on('pageerror',e=>pageErrors.push(String(e)));p.on('dialog',d=>d.accept());
 await test('desktop startup, upload and invalid age blocked',async()=>{await start(p);assert(await overflow(p));await upload(p);await age(p,'99','0');assert(await p.getByText('✋ 手动',{exact:true}).isDisabled());assert(await p.getByText('患儿信息').isVisible());});
 await p.goto('http://knee.test/');await p.getByText('开始评估').click();await upload(p);await age(p);await p.locator('input[placeholder=选填]').fill('=SUM(1,2) <img src=x onerror="window.evil=1">'); 
 await test('manual six-point result, neutral and report XSS',async()=>{await mark(p);await p.getByText('生成评估报告').click();assert.equal(await p.evaluate(()=>window.evil),undefined);assert((await p.locator('body').innerText()).includes('=SUM(1,2) <img src=x onerror="window.evil=1">'));});
 await test('PNG report downloads',async()=>{let [download]=await Promise.all([p.waitForEvent('download',{timeout:6000}),p.getByText('保存报告图片').click()]);let path=await download.path();assert(fs.statSync(path).size>2000);assert(fs.readFileSync(path).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));});
 await test('Save record persists',async()=>{await p.getByText('💾 保存',{exact:true}).click();assert(await p.getByText('✓ 已保存').isVisible());let records=await p.evaluate(()=>JSON.parse(localStorage.getItem('kr3')));assert.equal(records.length,1);assert.equal(records[0].lt,0);assert.equal(records[0].rt,0);});
 await test('admin search preserves typing focus',async()=>{await p.getByText('医生后台',{exact:false}).first().click();let search=p.locator('input[placeholder="🔍 搜索…"]');await search.click();await search.pressSequentially('SUM');assert.equal(await search.inputValue(),'SUM');});
 await test('CSV escaped and formula-safe',async()=>{let [d]=await Promise.all([p.waitForEvent('download'),p.getByText('CSV',{exact:false}).click()]);let s=fs.readFileSync(await d.path(),'utf8');assert(s.includes(`"'=SUM(1,2) <img src=x onerror=""window.evil=1"">"`));});
 await test('X-ray comparison returns to single and delete',async()=>{if(await p.locator('input[placeholder="🔍 搜索…"]').count())await p.locator('input[placeholder="🔍 搜索…"]').fill('');await p.locator('div.cd').last().click();await p.locator('input[type=file]').setInputFiles(await img(p));await p.getByText('并排',{exact:true}).click();await p.getByText('单独',{exact:true}).click();await p.getByText('🗑 删除').click();assert(await p.getByText('暂无记录').isVisible());});
 await test('new exam not carrying patient data',async()=>{await p.getByText('力线检测',{exact:false}).click();await p.getByText('🔄 新检测').click();await upload(p);assert.equal(await p.locator('input[placeholder=选填]').inputValue(),'');assert.equal(await p.locator('input[type=number]').nth(0).inputValue(),'');});
 await c.close();
 c=await context(browser,'mock',true);p=await c.newPage();
 await test('mobile layout + mocked AI workflow',async()=>{await start(p);assert(await overflow(p));await upload(p);await age(p);assert(await overflow(p));await p.getByText('🔍 AI检测').click();await p.getByText('生成评估报告').waitFor({timeout:4000});assert(await overflow(p));await p.getByText('生成评估报告').click();assert(await overflow(p));if(process.env.SCREENSHOT_PATH)await p.screenshot({path:process.env.SCREENSHOT_PATH,fullPage:true});});
 await c.close();await browser.close();console.log(JSON.stringify({target,results,pageErrors},null,2));if(results.some(x=>x.status!=='PASS')||pageErrors.length)process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exit(1)});
