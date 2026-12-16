/*
 * Node-only regression checks of actual app script with controlled DOM and
 * MediaPipe mocks. This is NOT a real browser, real AI inference or clinical
 * validation. Run: node tests/unit.cjs [index.html]
 */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=process.argv[2]||'index.html';
let js=fs.readFileSync(file,'utf8').split('<script type="module">')[1].split('</script>')[0];
const results=[];let mockAI={};let failedStore=false;let lastBlob;let alerts=[];
let elements=new Map();
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.events={};this.style={};this._inner='';this.className='';this.focused=false;}
 append(...c){this.children.push(...c);}
 setAttribute(k,v){this.attributes[k]=String(v);if(k==='id')elements.set(v,this);if(k==='value')this.value=v;}
 get innerHTML(){return this._inner} set innerHTML(v){this._inner=String(v);this.children=[]}
 addEventListener(k,v){this.events[k]=v}
 insertAdjacentHTML(pos,v){this._inner+=v;}
 focus(){this.focused=true;}setSelectionRange(a,b){this.cursor=[a,b]}
 click(){this.events.click?.({target:this});}
}
const storage=new Map();
let getItem=k=>storage.get(k)??null;
const document={addEventListener(){},createElement(tag){return new Element(tag)},getElementById(id){return elements.get(id)||null},querySelector(sel){return elements.get('search')||null}};
const sandbox={document,window:{addEventListener(){}},localStorage:{getItem,setItem(k,v){if(failedStore)throw Error('full');storage.set(k,v)}},alert:m=>alerts.push(m),console:{warn(){},error(){},log(){}},Date,Math,JSON,Number,String,Promise,URL:{createObjectURL(b){lastBlob=b;return'blob:test'},revokeObjectURL(){}},Blob,confirm:()=>true,setTimeout:(f,ms)=>ms===0?setTimeout(f,0):0,clearTimeout,requestAnimationFrame(){},Image:class{set src(v){queueMicrotask(()=>this.onload?.())}},FileReader:class{readAsDataURL(f){this.result='data:image/png;base64,test';queueMicrotask(()=>this.onload?.({target:{result:this.result}}))}},mockImport:async()=>{if(mockAI.reject)throw Error('offline');return {FilesetResolver:{forVisionTasks:async()=>({})},PoseLandmarker:{createFromOptions:async()=>({detect:()=>({landmarks:mockAI.landmarks?[mockAI.landmarks]:[]})})}}}};
sandbox.Image.prototype.naturalWidth=400;sandbox.Image.prototype.naturalHeight=600;
sandbox.Image.prototype.width=400;sandbox.Image.prototype.height=600;
// The same app logic is used, with a mock for external AI import.
const staticImport=/import\{PoseLandmarker,FilesetResolver\}from"[^"]+";/;
js=js.replace(staticImport,'const PoseLandmarker={createFromOptions:async()=>{const m=await mockImport();return m.PoseLandmarker.createFromOptions()}};const FilesetResolver={forVisionTasks:async()=>({})};')
 .replace(/await import\("https:[^"]+"\)/g,'await mockImport()')
 .replace(/\nR\(\);[\s\S]*$/,'\nR=()=>{};');
js+='\n globalThis.api={S,LS,rst,comp,calcTFA,gn,dg,gtx,gAM,doSave,exCSV,onFile,rRpt,rAdmin,rAD,E,runAI,updAge,validAge:typeof validAge==="function"?validAge:null,validPoints:typeof validPoints==="function"?validPoints:null,esc:typeof esc==="function"?esc:null};';
vm.createContext(sandbox);vm.runInContext(js,sandbox);const a=sandbox.api,S=a.S;
const pts={leftHip:{x:120,y:120},leftKnee:{x:120,y:300},leftAnkle:{x:120,y:480},rightHip:{x:280,y:120},rightKnee:{x:280,y:300},rightAnkle:{x:280,y:480}};
const payload='=SUM(1,2) <img src=x onerror="window.evil=1">';
function init(){Object.assign(S,{step:'age',name:payload,ay:'6',am:'0',sex:'F',img:'data:image/png;base64,test',iw:400,ih:600,pts,res:null,saved:false,recs:[],as:'',asel:null,xray:null});S.res=a.comp(pts);storage.clear();alerts=[];failedStore=false;elements.clear();}
async function test(label,fn){try{init();await fn();results.push({label,status:'PASS'})}catch(e){results.push({label,status:'FAIL',e:String(e).slice(0,180)})}}
function allHtml(e){return e.innerHTML+e.children.map(x=>typeof x==='string'?x:allHtml(x)).join('')}
function find(e,p){if(!e||typeof e==='string')return null;if(p(e))return e;for(const child of e.children){const f=find(child,p);if(f)return f}return null}
(async()=>{
 await test('pure math neutral points and mirrored angle sign unchanged',()=>{assert.equal(a.calcTFA(pts.leftHip,pts.leftKnee,pts.leftAnkle,'left'),0);let lk={x:140,y:300},rk={x:260,y:300};assert.equal(a.calcTFA(pts.leftHip,lk,pts.leftAnkle,'left'),a.calcTFA(pts.rightHip,rk,pts.rightAnkle,'right'));assert.equal(a.gn(72).u,8);});
 await test('age validation: 1m-216m inclusive, no decimal/overflow',()=>{assert(a.validAge);for(const [ay,am,expected] of [['','',false],['0','1',true],['18','0',true],['18','1',false],['99','0',false],['3.5','0',false],['1','12',false],['1','-1',false],['1','','true']]){S.ay=ay;S.am=am;assert.equal(a.validAge(),expected===true||expected==='true')}});
 await test('invalid coincident / out-of-bounds landmarks rejected',()=>{assert(a.validPoints(pts));assert(!a.validPoints({...pts,leftKnee:pts.leftHip}));assert(!a.validPoints({...pts,leftKnee:{x:-1,y:200}}));});
 await test('new exam clears patient identity and result',()=>{a.rst();assert.equal(S.name,'');assert.equal(S.ay,'');assert.equal(S.am,'');assert.equal(S.res,null);assert.equal(S.img,null);assert.equal(S.sex,'M')});
 await test('report and saved record name encoded, no injected HTML',()=>{let w=new Element('div');a.rRpt(w);assert(!allHtml(w).includes('<img src=x onerror'));assert(allHtml(w).includes('&lt;img'));a.doSave();let admin=new Element('div');a.rAdmin(admin);assert(!allHtml(admin).includes('<img src=x onerror'));assert(allHtml(admin).includes('&lt;img'));S.asel=S.recs[0];let detail=new Element('div');a.rAD(detail);assert(!allHtml(detail).includes('<img src=x onerror'));});
 await test('CSV escaping and spreadsheet formula protection',async()=>{a.doSave();a.exCSV();let txt=await lastBlob.text();assert(txt.includes(`"'=SUM(1,2) <img src=x onerror=""window.evil=1"">"`));assert(txt.includes('\r\n'));});
 await test('saving on storage error does not claim saved',()=>{failedStore=true;a.doSave();assert.equal(S.saved,false);assert.equal(S.recs.length,0);assert(alerts.some(m=>m.includes('保存失败')));});
 await test('saved record survives reload and de-duplicates save clicks',()=>{a.doSave();a.doSave();assert.equal(S.recs.length,1);assert.equal(a.LS.get().length,1);assert.equal(a.LS.get()[0].nm,payload);});
 await test('old valid storage survives a new save',()=>{const old={id:'legacy',nm:'synthetic',lt:1,rt:2,am:72};storage.set('kr3',JSON.stringify([old]));S.recs=a.LS.get();a.doSave();const saved=JSON.parse(storage.get('kr3'));assert.equal(saved.length,2);assert.deepEqual(saved[1],old);});
 await test('malformed or mixed legacy storage is never overwritten',()=>{for(const raw of ['{invalid json',JSON.stringify([{id:'legacy',nm:'synthetic',lt:'1',rt:'2',am:72},{id:'valid',lt:1,rt:2,am:72}])]){S.saved=false;storage.set('kr3',raw);S.recs=a.LS.get();a.doSave();assert.equal(storage.get('kr3'),raw);assert.equal(S.saved,false);assert(alerts.some(m=>m.includes('原始存储不会被覆盖')));}});
 await test('backend search restores focus and cursor on rerender',()=>{const w=new Element('div');const after=new Element('input');elements.set('search',after);a.rAdmin(w);const input=find(w,e=>e.tagName==='input');assert(input);input.events.input({target:{value:'SUM',selectionStart:3}});assert.equal(S.as,'SUM');assert(after.focused);assert.equal(after.cursor[0],3);});
 await test('X-ray side-by-side preserves upload and switch listeners',()=>{a.doSave();S.asel=S.recs[0];S.xray='data:image/png;base64,test';S.xcomp=true;const w=new Element('div');a.rAD(w);const single=find(w,e=>e.children.includes('单独'));assert(single);assert(single.events.click);single.click();assert.equal(S.xcomp,false);});
 await test('invalid nonimage input provides error feedback',async()=>{let e={target:{files:[{type:'text/plain'}],value:'test'}};await a.onFile(e);assert(alerts.some(m=>m.includes('图片')));assert.equal(e.target.value,'');});
 await test('AI import rejection gracefully falls back to manual',async()=>{mockAI.reject=true;await a.runAI();assert.equal(S.step,'result');assert.equal(S.man,true);assert.equal(S.aiErr,true);mockAI.reject=false;});
 await test('mock successful AI six points and state consistency',async()=>{mockAI.reject=false;mockAI.landmarks=Array.from({length:33},(_,i)=>({x:[23,25,27].includes(i)?.3:.7,y:[23,24].includes(i)?.2:[25,26].includes(i)?.5:.8,visibility:1}));await a.runAI();assert.equal(S.step,'result');assert.equal(S.man,false);assert.equal(S.res.lT,0);assert.equal(S.res.rT,0);});
 await test('AI async completion cannot restore a reset patient',async()=>{const pending=a.runAI();a.rst();await pending;assert.equal(S.step,'upload');assert.equal(S.img,null);});
 console.log(JSON.stringify({file,results},null,2));if(results.some(x=>x.status!=='PASS'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
