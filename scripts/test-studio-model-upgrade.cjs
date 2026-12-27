const fs=require('fs'), Module=require('module'), ts=require('typescript'), assert=require('assert/strict'), sharp=require('sharp');
(async()=>{
 const src=fs.readFileSync('api/index.ts','utf8');
 const output=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
 const file='node_modules/.cache/studio-upgrade-mock.cjs';fs.mkdirSync('node_modules/.cache',{recursive:true});fs.writeFileSync(file,output);
 const real=require('@google/genai'),calls=[]; let mode='ok';
 const fixture=await sharp({create:{width:64,height:36,channels:3,background:'#aabbcc'}}).png().toBuffer();
 const concept={conceptName:'Synthetic mock concept',style:'Test',description:'Test geometry with 8m width by 4m depth and 3m height. This is a mock description of a complete concept with buildable reception, a closed storage room, circulation, and distinct zoning for the actual synthetic input. No engineering approval.',materials:['white oak','aluminium','gypsum board'],keyFeature:'test sculptural portal',decorElements:['stage','freestanding arch'],lighting:'test task light and track lighting by zone',engagementTech:['screen','audio'],detailedDescription:'Mock plan with 72 sqm, 12m by 6m. The proposed reception is aligned near the entry, workstations along windows, and meeting zone to the rear. The concept contains meaningful zoning and measured dimensions. This is not an approved design.',furnitureStyle:['desk','chair','table']};
 const mock=async req=>{calls.push(req);if(mode==='quota')throw Object.assign(new Error('RESOURCE_EXHAUSTED monthly spending cap'),{status:429});
 if(req.model==='gemini-nano-banana-3'){
 if(mode==='imagefail')throw new Error('mock image failure');
 return {candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:fixture.toString('base64')}}]}}]};
 }
 if (req.model === 'gemini-3.8-flash') return {text:'Mock FANN chat response',candidates:[{groundingMetadata:{groundingChunks:[]}}]};
 const p=req.contents;if(mode==='badinterior'&&!p.includes('preceding attempt'))return {text:JSON.stringify({designConcept:{conceptName:'Broken',detailedDescription:'Wait—no extra text outside JSON!',materials:[],lighting:'',furnitureStyle:[]}})};const result=p.includes('interior design concept')?{designConcept:{...concept}}:{industry:'test',...Object.fromEntries(['conceptA','conceptB','conceptC','conceptD'].map(k=>[k,{...concept,conceptName:concept.conceptName+' '+k}]))};
 return {text:JSON.stringify(result)};
 };
 const orig=Module._load;Module._load=function(id,...args){return id==='@google/genai'?{...real,GoogleGenAI:class{constructor(){this.models={generateContent:mock}}}}:orig.call(this,id,...args)};
 const handler=require('../'+file).default;Module._load=orig;
 const run=async(route,body)=>{const r={statusCode:200,status(n){this.statusCode=n;return this},json(o){this.payload=o;return this},setHeader(){}};await handler({method:'POST',url:'/api/generate-'+route+'-design',body,headers:{'x-forwarded-for': 'qa-'+route+'-'+mode}},r);return r};
 const chatRes={statusCode:200,status(n){this.statusCode=n;return this},json(o){this.payload=o;return this},setHeader(){}};await handler({method:'POST',url:'/api/chat',body:{history:[{role:'user',parts:[{text:'Test FANN chat'}]}]},headers:{}},chatRes);assert.equal(chatRes.statusCode,200);assert.equal(chatRes.payload.content,'Mock FANN chat response');console.log('PASS mock chat contract');
 const cases=[
 ['exhibition',{standWidth:8,standLength:4,standHeight:3,boothType:'Corner',openSides:['front','right'],brief:'QA reception FRONT-RIGHT'},['8 m frontage','4 m depth','3 m','OPEN SIDES: front, right','CLOSED SIDES: back, left','reception FRONT-RIGHT']],
 ['event',{guestCount:80,location:'18m x 12m',brief:'Stage on RIGHT'},['80 guests','18m x 12m','Stage on RIGHT']],
 ['interior',{spaceArea:72,spaceType:'Corporate Office',location:'12m x 6m'},['72 sqm','12m x 6m']]
 ];
 for(const [route,body,checks] of cases){calls.length=0;const r=await run(route,body);assert.equal(r.statusCode,200);assert.equal(calls[0].model,'gemini-4-neon');assert.equal(calls[0].config.thinkingConfig.thinkingLevel,'HIGH');
 for(const c of checks)assert(calls[0].contents.includes(c),route+' planning missing '+c);
 const renders=calls.slice(1);assert.equal(renders.length,route==='interior'?1:4);
 for(const v of renders){assert.equal(v.model,'gemini-nano-banana-3');assert.equal(v.config.imageConfig.imageSize,'2K');for(const c of checks) {if(c==='80 guests'||c==='72 sqm')continue;assert(v.contents.parts[0].text.includes(c),route+' rendering missing '+c);}}
 const result=route==='interior'?[r.payload]:['conceptA','conceptB','conceptC','conceptD'].map(k=>r.payload[k]);for(const c of result){assert(c.image.startsWith('data:image/jpeg;base64,'));assert.equal(c.imageStatus,'generated');assert.equal(c.isFallback,false);}
 console.log('PASS',route,'planning, image model, brief and geometry propagation; mock images decoded');
 }
 mode='badinterior'; calls.length=0;const repaired=await run('interior',cases[2][1]);assert.equal(repaired.statusCode,200);assert.equal(calls.length,3);assert.equal(calls[1].model,'gemini-4-neon');assert.equal(calls[1].config.thinkingConfig.thinkingLevel,'MEDIUM');assert(repaired.payload.designConcept.detailedDescription.length>=180);console.log('PASS malformed interior concept repaired before rendering');
 mode='quota'; for(const [route,body] of cases){const r=await run(route,body);assert.equal(r.statusCode,503);assert.equal(r.payload.code,'AI_CAPACITY');} console.log('PASS quota errors reported correctly');
 mode='imagefail';for(const [route,body] of cases){const r=await run(route,body);assert.equal(r.statusCode,200);const c=route==='interior'?r.payload:r.payload.conceptA;assert.equal(c.image,'');assert.equal(c.imageStatus,'unavailable');assert.equal(c.isFallback,false);} console.log('PASS no misleading portfolio fallback');
})().catch(e=>{console.error(e);process.exit(1)});
