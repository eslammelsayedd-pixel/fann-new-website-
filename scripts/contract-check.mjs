#!/usr/bin/env node
/**
 * API contract check - guards against frontend/backend response-shape drift.
 *
 * Bug class this prevents (4 production crashes, Sep 2026): the React pages
 * consume a fixed JSON shape from each /api/* endpoint, and the Vercel
 * function returned a different shape (ROI scenarios, stand-cost breakdown,
 * studio image prefixes). The pages blank-screened on render.
 *
 * This script runs the REAL handlers from api/index.ts with mock req/res and
 * asserts every response carries the keys the frontend consumes.
 *
 * - Deterministic endpoints (calculate-roi, calculate-stand-cost) always run.
 * - Live Gemini calls require an explicit FANN_RUN_REAL_AI_CONTRACTS=true and a key.
 *   Routine builds validate all three Studio handlers with local mock responses in
 *   test-studio-model-upgrade.cjs; no billable image calls during SEO-only deploys.
 *
 * When you change an endpoint response OR the keys a page consumes, update
 * CONTRACTS below in the same PR. A red build means one side moved without
 * the other.
 */
import { createRequire } from 'module';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
// Deterministic endpoints don't call Gemini; a placeholder key just silences the SDK's load-time warning.
const AI_KEYS_SET = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_CLOUD_API_KEY);
const RUN_REAL_AI = process.env.FANN_RUN_REAL_AI_CONTRACTS === 'true';
if (RUN_REAL_AI && !AI_KEYS_SET) { console.error('FAIL: live AI contract check explicitly requested but no Gemini key configured'); process.exit(1); }
if (!AI_KEYS_SET) process.env.GEMINI_API_KEY = 'contract-check-placeholder';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');


// Conversion regression guard: selected local regions must match real numbering-plan metadata.
// These are library-authored example numbers, used locally only (no form submission).
const phoneInputSrc = readFileSync(join(root, 'components', 'PhoneInput.tsx'), 'utf8');
const phoneRegions = [...phoneInputSrc.matchAll(/\{ code: '([A-Z]{2})', name: '[^']+', dial: '\+(\d+)' \}/g)];
const { getCountryCallingCode: callingCode, parsePhoneNumberFromString: parsePhone, getExampleNumber } = require('libphonenumber-js/min');
const examples = require('libphonenumber-js/mobile/examples');
const newRegions = ["CN","JP","KR","HK","TW","SG","MY","ID","TH","VN","BD","PL","SE","NO","ZA","BR"];
const phoneMap = new Map(phoneRegions.map(m=>[m[1],m[2]]));
if (phoneMap.size !== phoneRegions.length) throw new Error('Duplicate selector region');
for (const [region, dial] of phoneMap) {
  if (callingCode(region) !== dial) throw new Error('Phone country dial mismatch: '+region);
}
for (const region of ['AE', ...newRegions]) {
  const example = getExampleNumber(region, examples);
  if (!example || !phoneMap.has(region)) throw new Error('Missing region fixture: '+region);
  const fromLocal = parsePhone(example.formatNational(), region);
  const fromInternational = parsePhone(example.number, 'AE');
  if (!fromLocal?.isValid() || fromLocal.number !== example.number || !fromInternational?.isValid() || fromInternational.number !== example.number) throw new Error('Phone country local/international validation regression: '+region);
}
if (!phoneInputSrc.includes('placeholder={phonePlaceholder}') || !phoneInputSrc.includes("country === 'OTHER' ? 'Enter + country code and number'")) throw new Error('Country-aware placeholder regression');
console.log('PASS phone selector: '+phoneMap.size+' region codes and '+(newRegions.length+1)+' local/international examples');

// 1. Transpile api/index.ts to CJS (no type-check) and load the router.
const ts = require('typescript');
const src = readFileSync(join(root, 'api', 'index.ts'), 'utf8');
const { outputText } = ts.transpileModule(src, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
  },
  fileName: 'index.ts',
});
// Bundle lives inside the project so require('@google/genai') resolves from node_modules.
import { mkdirSync } from 'fs';
mkdirSync(join(root, 'node_modules', '.cache'), { recursive: true });
const bundlePath = join(root, 'node_modules', '.cache', `fann-api-contract-${process.pid}.cjs`);
writeFileSync(bundlePath, outputText);
const mod = require(bundlePath);
const handler = mod.default || mod;
if (typeof handler !== 'function') {
  console.error('FAIL: api/index.ts has no callable default export');
  process.exit(1);
}

// 2. Minimal Vercel req/res mocks.
const mockReq = (route, body) => ({ method: 'POST', url: `/api/${route}`, body, headers: {} });
const mockRes = () => ({
  statusCode: 200,
  payload: undefined,
  status(code) { this.statusCode = code; return this; },
  json(obj) { this.payload = obj; return this; },
  send(obj) { this.payload = obj; return this; },
  setHeader() { return this; },
});
const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

// A live-check quota rejection is service unavailability, never a passed contract.
const isQuotaBlock = (text) => /429/.test(text) && /RESOURCE_EXHAUSTED|spending cap|quota/i.test(text);


// 3. Contracts: exactly the keys each consuming page reads.
const AI = AI_KEYS_SET && RUN_REAL_AI;
// Handlers deliberately return real local FANN photographs when image generation
// times out. Validate that fallback instead of rejecting a valid root-relative URL.
const validImage = value => typeof value === 'string' && (
  /^(data:image\/|https?:\/\/)/.test(value) ||
  (/^\/images\/(?:stands|projects)\/[A-Za-z0-9_/-]+\.(?:webp|png|jpe?g)$/.test(value) &&
   !value.includes('..') && existsSync(join(root, 'public', value.slice(1))))
);
for (const [value, expected] of [
  ['/images/stands/1-trevos-light-middle-east.webp', true],
  ['/images/stands/missing-contract-test.webp', false],
  ['data:data:image/png;base64,abc', false],
  ['/images/stands/../secrets.webp', false],
  ['garbage', false], ['data:image/png;base64,abc', true]
]) {
  if (validImage(value) !== expected) throw new Error('Image contract validator regression');
}

const CONTRACTS = [
  {
    route: 'calculate-roi', // consumed by pages/ROICalculatorPage.tsx
    body: { total_investment: 100000, visitors_expected: 500, leads_expected: 150, close_rate_percent: 10, avg_deal_value: 25000, sales_cycle_months: 3 },
    expect: [
      'scenarios.conservative.metrics.cash_roi.roi_percentage',
      'scenarios.realistic.metrics.cash_roi.net_profit',
      'scenarios.optimistic.metrics.cash_roi.roi_percentage',
      'benchmarks',
      'strategic_advice',
    ],
  },
  {
    route: 'calculate-stand-cost', // consumed by pages/resources/CostCalculatorPage.tsx
    body: { size: 36, type: 'custom', features: ['LED Video Wall', 'Bar / Lounge Area'] },
    expect: [
      'estimatedCost.min',
      'estimatedCost.max',
      'breakdown.0.category',
      'breakdown.0.amount',
      'hiddenCosts.0',
      'total',
    ],
  },
  {
    route: 'chat', ai: true, // consumed by components/Chatbot.tsx
    body: { history: [{ role: 'user', parts: [{ text: 'Say OK' }] }] },
    expect: ['content'],
  },
  {
    route: 'generate-insights', // retired public article generator must never invoke AI
    body: { prompt: 'Disabled route contract check.' },
    status: 410,
    expect: ['error'],
  },
  {
    route: 'generate-exhibition-design', ai: true, // consumed by pages/ExhibitionStudioPage.tsx -> DesignResultPage.tsx
    body: { companyName: 'FANN Internal QA', boothSize: 32, standWidth: 8, standLength: 4, standHeight: 3, boothType: 'Corner', openSides: ['front','right'], brief: '8m front x 4m depth, 3m max height; front and right open; back and left closed; reception front-right; storage back-left; no rigging' },
    expect: ['industry', 'conceptA.conceptName', 'conceptA.image', 'conceptD.image'],
    patterns: Object.fromEntries(['conceptA','conceptB','conceptC','conceptD'].map(k=>[k+'.image',v=>typeof v==='string'&&v.startsWith('data:image/jpeg;base64,')])),
  },
  {
    route: 'generate-event-design', ai: true, // consumed by pages/EventStudioPage.tsx -> EventResultPage.tsx
    body: { companyName: 'FANN Internal QA', eventType: 'Product Launch', guestCount: 80, location: '18m x 12m ballroom', brief: '80 theatre seats, stage on right short wall, no rigging' },
    expect: ['industry', 'conceptA.conceptName', 'conceptA.image', 'conceptD.image'],
    patterns: Object.fromEntries(['conceptA','conceptB','conceptC','conceptD'].map(k=>[k+'.image',v=>typeof v==='string'&&v.startsWith('data:image/jpeg;base64,')])),
  },
  {
    route: 'generate-interior-design', ai: true, // consumed by pages/InteriorResultPage.tsx
    body: { clientName: 'FANN Internal QA', projectName: 'Internal QA office', spaceType: 'Corporate Office', spaceArea: 72, location: '12m x 6m office', brief: 'Entrance left, windows right, six workstations and reception' },
    expect: ['designConcept.conceptName', 'image'],
    patterns: { 'image': v=>typeof v==='string'&&v.startsWith('data:image/jpeg;base64,') },
  },
];

// 4. Run.
let failures = 0, skips = 0;
for (const c of CONTRACTS) {
  if (c.ai && !AI) {
    console.log(`SKIP  ${c.route} (paid live check only on explicit request; mock handler checks run in the build)`);
    skips++;
    continue;
  }
  const res = mockRes();
  let capturedLogs = '';
  const origError = console.error, origWarn = console.warn;
  console.error = (...a) => { capturedLogs += a.map(String).join(' ') + '\n'; origError(...a); };
  console.warn = (...a) => { capturedLogs += a.map(String).join(' ') + '\n'; origWarn(...a); };
  try {
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout after 270s')), 270000));
    await Promise.race([handler(mockReq(c.route, c.body), res), timeout]);
  } catch (e) {
    console.error = origError; console.warn = origWarn;
    if (c.ai && isQuotaBlock(String((e && e.message) || e))) {
      console.error(`FAIL  ${c.route}: live Gemini quota/billing rejected (HTTP 429); service unavailable`);
      failures++; continue;
    }
    console.error(`FAIL  ${c.route}: handler threw - ${e.message}`);
    failures++;
    continue;
  }
  console.error = origError; console.warn = origWarn;
  if (c.ai && (isQuotaBlock(capturedLogs) || (c.route === 'chat' && /offline mode/i.test(String(res.payload?.content || ''))))) { console.error(`FAIL  ${c.route}: live AI is unavailable or returned offline fallback`); failures++; continue; }
  if (c.status) {
    const ok = res.statusCode === c.status && c.expect.every(p => get(res.payload, p) !== undefined);
    console[ok ? 'log' : 'error'](`${ok ? 'PASS' : 'FAIL'}  ${c.route} (retired endpoint status ${res.statusCode})`);
    if (!ok) failures++;
    continue;
  }
  if (res.statusCode !== 200 || res.payload == null || res.payload.error) {
    if (c.ai && isQuotaBlock(capturedLogs)) {
      console.error(`FAIL  ${c.route}: live Gemini quota/billing rejected (HTTP 429); service unavailable`);
      failures++; continue;
    }
    console.error(`FAIL  ${c.route}: status ${res.statusCode}, payload: ${JSON.stringify(res.payload)?.slice(0, 160)}`);
    failures++;
    continue;
  }
  const missing = c.expect.filter((p) => get(res.payload, p) === undefined);
  const badPattern = Object.entries(c.patterns || {})
    .filter(([p, re]) => { const v = get(res.payload, p); return v !== undefined && !(typeof re === 'function' ? re(v) : re.test(String(v))); })
    .map(([p]) => p);
  if (missing.length || badPattern.length) {
    if (missing.length) console.error(`FAIL  ${c.route}: missing keys -> ${missing.join(', ')}`);
    if (badPattern.length) console.error(`FAIL  ${c.route}: value pattern mismatch -> ${badPattern.join(', ')}`);
    failures++;
  } else {
    console.log(`PASS  ${c.route} (${c.expect.length} contract keys)`);
  }
}

console.log(`\n${CONTRACTS.length - failures - skips} passed, ${skips} skipped, ${failures} failed`);
process.exit(failures ? 1 : 0);
