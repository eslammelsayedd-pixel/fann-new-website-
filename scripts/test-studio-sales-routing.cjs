const fs=require('fs'),ts=require('typescript'),assert=require('assert/strict'),Module=require('module');
(async()=>{
 const source=fs.readFileSync('api/index.ts','utf8');
 const c=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
 const file='node_modules/.cache/fann-studio-sales-routing.cjs';fs.mkdirSync('node_modules/.cache',{recursive:true});fs.writeFileSync(file,c);
 const saved=Module._load;const sent=[];Module._load=function(id,...rest){if(id==='nodemailer')return {createTransport(){return {sendMail:async options=>{sent.push(options);return{messageId:'mock'}}}}};return saved.call(this,id,...rest)};
 process.env.GEMINI_API_KEY='mock-placeholder';process.env.SMTP_HOST='localhost';process.env.SMTP_USER='test@example.com';process.env.SMTP_PASS='mock-placeholder';process.env.LEAD_TO_EMAIL='default@example.com';process.env.FANN_OPENAI_LEAD_RECEIPTS_ENABLED='false';
 const handler=require('../'+file).default;
 const cases=['Exhibition Studio design request','Event Studio concept request','Interior Studio design request','Contact'];
 for(const formType of cases){let r={statusCode:200,status(n){this.statusCode=n;return this},json(o){this.payload=o;return this},setHeader(){}};await handler({method:'POST',url:'/api/lead',headers:{'x-forwarded-for':'qa-'+formType},body:{name:'Internal QA',email:'qa@example.com',phone:'+971505667502',company:'Synthetic internal QA',formType,details:{brief:'Do not send; mock routing test'}}},r);assert.equal(r.statusCode,200);assert.equal(r.payload.success,true)}
 assert.deepEqual(sent.map(x=>x.to),['sales@fann.ae','sales@fann.ae','sales@fann.ae','default@example.com']);assert.equal(sent.length,4);assert(sent.every(x=>x.replyTo==='qa@example.com'));
 const ui=fs.readFileSync('lib/submitLead.ts','utf8');assert(!ui.includes('These two Studio routes belong to Business'));assert(ui.includes('All three Studio enquiries use the existing Sales provider'));assert(ui.includes("submitViaServer(body)"));console.log('PASS 3 Studio enquiries route to Sales, generic recipient preserved; mock SMTP only, no external delivery');
 Module._load=saved;
})().catch(e=>{console.error(e);process.exit(1)});
