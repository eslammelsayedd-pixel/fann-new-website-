import { READINESS_PAGES } from '../data/briefReadiness.js';
const KEY='fann_readiness_intent_v1';
const MAX_AGE=30*60*1000;
function browserStorage(){try{return typeof window!=='undefined'?window.sessionStorage:null;}catch{return null;}}
export function recordReadinessIntent(path,count,storage=browserStorage(),now=Date.now()) {
  try { const page=READINESS_PAGES[path]; if (!page || !Number.isInteger(count) || count<0 || count>page.items.length || !storage) return false;
    storage.setItem(KEY,JSON.stringify({path,count,at:now})); return true;
  } catch { return false; }
}
export function getReadinessIntent(formType,storage=browserStorage(),now=Date.now()) {
  try { const value=JSON.parse(storage?.getItem(KEY)||'null'); const page=value&&READINESS_PAGES[value.path];
    if(!page||!Number.isFinite(value.at)||now-value.at<0||now-value.at>MAX_AGE||!Number.isInteger(value.count)||value.count<0||value.count>page.items.length) return undefined;
    const type=String(formType||'');
    if(page.kind==='exhibition'&&!/Google Ads exhibition landing|Exhibition Studio design request/i.test(type))return undefined;
    if(page.kind==='fitout'&&!/Contact form|Service page enquiry|Interior Studio design request/i.test(type))return undefined;
    if(page.kind==='event'&&!/Service page enquiry|Contact form|Event Studio concept request/i.test(type))return undefined;
    return `${page.kind} | source=${value.path} | details_ready=${value.count}/${page.items.length}`;
  } catch { return undefined; }
}
export function clearReadinessIntent(storage=browserStorage()) { try{storage?.removeItem(KEY);}catch{} }
