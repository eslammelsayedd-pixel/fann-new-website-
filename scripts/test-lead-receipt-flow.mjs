// All HTTP calls mocked. No emails, database rows, or live conversions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source = fs.readFileSync('lib/submitLead.ts','utf8').replace('(import.meta as any).env?.VITE_WEB3FORMS_ACCESS_KEY', '"mock-key"');
const js = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const token='5b419a73-6413-4be1-9f8c-3c1f857e492e', receiptID='6b419a73-6413-4be1-9f8c-3c1f857e492e';
async function run({providerOk=true,serverOk=false,receiptOk=true,receiptThrows=false,test=false}={}) {
 const requests=[],measured=[],ads=[]; const module={exports:{}};
 const window={location:{pathname:'/exhibition-stand-quote',search:'',hostname:'fann.ae'},crypto:{randomUUID:()=>token},fannOpenAIConversion:{measurePersistedLead:d=>measured.push(d)},gtag:(...a)=>ads.push(a),fbq:(...a)=>ads.push(a),dataLayer:[]};
 vm.runInNewContext(js,{module,exports:module.exports,window,document:{referrer:'',cookie:''},URL,URLSearchParams,AbortController,setTimeout,clearTimeout,console:{warn(){}},fetch:async(url,opt)=>{
   const body=JSON.parse(opt.body);requests.push({url,body});
   if(url==='/api/lead-receipt'){
     if(receiptThrows) throw Error('mock outage');
     return {ok:receiptOk,status:receiptOk?200:502,json:async()=>({persisted:receiptOk,submissionId:receiptID})};
   }
   if(url==='https://api.web3forms.com/submit') return {ok:providerOk,status:providerOk?200:403,json:async()=>({success:providerOk})};
   if(url==='/api/lead') return {ok:serverOk,status:serverOk?200:502,json:async()=>({success:serverOk,error:serverOk?undefined:'Delivery unconfirmed'})};
   throw Error('Unexpected URL '+url);
 }});
 let error,result;try{result=await module.exports.submitLead({formType:'Quote',name:test?'FANN QA':'Mock buyer',email:'mock@example.invalid',phone:'+971501234567',message:'Need product display and two meeting tables',details:{showName:'Example show',portfolioReference:'example-project'}});}catch(e){error=e;}
 return {requests,measured,ads,error,result,window};
}
let r=await run();
assert.deepEqual(r.requests.map(x=>x.url),['/api/lead-receipt','https://api.web3forms.com/submit','/api/lead-receipt']);
assert.equal(r.requests[0].body.deliveryState,'pending');assert.equal(r.requests[2].body.deliveryConfirmed,true);
assert.equal(r.requests[0].body.requestToken,token);assert.equal(r.requests[2].body.requestToken,token);
assert.match(r.requests[1].body.message,/Need product display and two meeting tables/);assert.match(r.requests[1].body.message,/example-project/);
assert.equal(r.error,undefined);assert.equal(r.measured.length,1);assert.equal(r.measured[0].submissionId,receiptID);assert.equal(r.ads.length,2);assert.equal(r.window.dataLayer.length,1);
for(const opts of [{receiptOk:false},{receiptThrows:true}]){r=await run(opts);assert.equal(r.error,undefined);assert.equal(r.measured.length,0);assert.equal(r.ads.length,2);}
r=await run({providerOk:false,serverOk:true});assert.equal(r.error,undefined);assert.equal(r.requests[2].url,'/api/lead');assert.equal(r.requests[3].body.deliveryConfirmed,true);assert.equal(r.measured.length,1);
r=await run({providerOk:false});assert.ok(r.error);assert.equal(r.requests.at(-1).body.deliveryConfirmed,false);assert.equal(r.measured.length,0);assert.equal(r.ads.length,0);
r=await run({test:true});assert.equal(r.result.internalTest,true);assert.equal(r.measured.length,0);assert.equal(r.ads.length,0);
console.log('PASS: pending capture; browser success; fallback success; confirmed receipt; optional brief and portfolio reference delivered; failures never count as conversion; FANN QA suppressed');
