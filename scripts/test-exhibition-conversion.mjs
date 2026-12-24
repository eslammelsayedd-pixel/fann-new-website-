import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=fs.readFileSync('lib/exhibitionConversion.ts','utf8');
const module={exports:{}};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports});
const {EXHIBITION_QUOTE_PATH,isExhibitionConversionPath}=module.exports;
assert.equal(EXHIBITION_QUOTE_PATH,'/exhibition-stand-quote');
for(const route of ['/','/exhibition-stand-quote','/services/custom-exhibition-stands-dubai','/intersec-exhibition-stand-design-dubai','/exhibitions/intersec','/events-calendar'])assert.ok(isExhibitionConversionPath(route),route);
for(const route of ['/contact','/event-setup-dubai','/fit-out-company-dubai','/services/interior-fitout-exhibition-spaces-dubai','/restaurant-fit-out-dubai','/services/exhibition-stand-fabrication-dubai','/fann-studio/exhibition','/portfolio/interior'])assert.ok(!isExhibitionConversionPath(route),route);
const home=fs.readFileSync('pages/HomePage.tsx','utf8');
assert.match(home,/<Link to="\/exhibition-stand-quote"[^>]*>\s*Get 3 Free Stand Designs/);
const quote=fs.readFileSync('pages/ExhibitionAdsLandingPage.tsx','utf8');
assert.match(quote,/name="brief"/);assert.match(quote,/message: form\.brief\.trim\(\)/);
assert.match(quote,/portfolioReference:/);assert.match(quote,/Remove optional floor plan/);
assert.match(quote,/validateLeadPhone/);assert.match(quote,/isWorkEmail/);
assert.match(quote,/get.*within 24 hours/i);
console.log('PASS: targeted exhibition routes; existing non-exhibition routing protected; direct home CTA; optional brief and portfolio attribution; upload recovery; lead qualification and site offer unchanged');

const dock=fs.readFileSync('components/MobileActionBar.tsx','utf8');
const chatCSS=fs.readFileSync('components/WhatsAppButton.css','utf8');
assert.match(dock,/grid-cols-\[22%_42%_18%_18%\]/);
assert.match(chatCSS,/left: 82%;[\s\S]*?width: 18%;/);
assert.match(chatCSS,/left: 64% !important;[\s\S]*?width: 18% !important;/);
for(const width of [320,360,390,414,767]){const ranges=[[0,.22],[.22,.64],[.64,.82],[.82,1]].map(([l,r])=>[l*width,r*width]);assert.ok(ranges.every(([l,r])=>r-l>=44));assert.ok(ranges.every(([l,r],i)=>i===0||Math.abs(l-ranges[i-1][1])<.0001));}
console.log('PASS: mobile dock reserves disjoint call, quote, chat and WhatsApp hit areas at 320–767px (layout math; rendered screenshot verification separate).');
