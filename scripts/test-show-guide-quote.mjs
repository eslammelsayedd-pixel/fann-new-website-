import assert from 'node:assert/strict';
import {SHOW_GUIDES, quotePathForShowGuide, readShowGuide} from '../data/showGuideQuote.js';
for (const [route,show] of Object.entries(SHOW_GUIDES)) {
  const url = new URL(quotePathForShowGuide(route), 'https://fann.ae');
  assert.equal(url.pathname, '/exhibition-stand-quote');
  assert.deepEqual(readShowGuide(url.search), { route, show });
  assert.equal(url.searchParams.has('utm_source'), false);
}
assert.equal(quotePathForShowGuide('/anything'), '/exhibition-stand-quote');
assert.equal(quotePathForShowGuide('/steelfab-exhibition-stand-design-sharjah'), '/exhibition-stand-quote');
assert.equal(quotePathForShowGuide('/intersec-exhibition-stand-design-dubai', '/contact'), '/contact');
assert.equal(readShowGuide('?guide=https://example.com'), null);
assert.equal(readShowGuide('?guide=__proto__'), null);
assert.equal(readShowGuide('?utm_source=google'), null);
console.log('Show guide quote: '+Object.keys(SHOW_GUIDES).length+' allowlisted routes, default and invalid query checks passed');
